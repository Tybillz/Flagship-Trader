import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import {
  clientMinWalletUsd,
  activationShortfallMessage,
} from "@/lib/wallet/minimum";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const authHeader = req.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const token = authHeader.slice(7);
    const admin = getSupabaseAdmin();
    const { data: userData, error: authError } = await admin.auth.getUser(token);

    if (authError || !userData.user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await req.json();
    const nextStatus = String(body.status ?? "").toUpperCase();

    if (!["ACTIVE", "PAUSED", "DISCONNECTED"].includes(nextStatus)) {
      return NextResponse.json(
        { error: "Invalid subscription status." },
        { status: 400 }
      );
    }

    const { data: existing, error: fetchError } = await admin
      .from("copy_subscriptions")
      .select("*")
      .eq("id", id)
      .eq("user_id", userData.user.id)
      .single();

    if (fetchError || !existing) {
      return NextResponse.json(
        { error: "Subscription not found." },
        { status: 404 }
      );
    }

    const LOCKED_REASONS = new Set([
      "BILLING_HOLD",
      "BUFFER_DEPLETED",
      "ADMIN_HOLD",
    ]);
    const currentPauseReason = String(
      existing.pause_reason ?? "NONE"
    ).toUpperCase();

    if (nextStatus === "ACTIVE") {
      if (
        String(existing.verification_status ?? "PENDING_VERIFICATION").toUpperCase() !==
        "APPROVED"
      ) {
        return NextResponse.json(
          {
            error:
              "This subscription is pending verification or rejected and cannot be activated until approved by an admin.",
          },
          { status: 403 }
        );
      }

      if (
        existing.paused_by === "ADMIN" ||
        LOCKED_REASONS.has(currentPauseReason)
      ) {
        return NextResponse.json(
          {
            error:
              "This subscription is locked by billing or admin hold. Top up your credit buffer or contact support to clear the hold before resuming.",
          },
          { status: 403 }
        );
      }

      const { data: wallet } = await admin
        .from("client_wallets")
        .select("balance_usd, owed_fees_usd")
        .eq("user_id", userData.user.id)
        .maybeSingle();
      const walletBalance = Number(wallet?.balance_usd ?? 0);
      const owedFees = Number(wallet?.owed_fees_usd ?? 0);

      const { data: clientSubs } = await admin
        .from("copy_subscriptions")
        .select("status, account_balance_usd")
        .eq("user_id", userData.user.id)
        .neq("status", "DISCONNECTED");

      const minRequiredUsd = clientMinWalletUsd(clientSubs ?? []);
      const check = activationShortfallMessage({
        balanceUsd: walletBalance,
        owedFeesUsd: owedFees,
        minRequiredUsd,
      });

      if (check.blocked) {
        return NextResponse.json(
          { error: check.message, needed_usd: check.neededUsd, min_required_usd: minRequiredUsd },
          { status: 403 }
        );
      }
    }

    const statusUpdate: Record<string, unknown> = { status: nextStatus };
    const isHardLocked =
      existing.paused_by === "ADMIN" ||
      currentPauseReason === "BILLING_HOLD" ||
      currentPauseReason === "ADMIN_HOLD";

    if (nextStatus === "PAUSED") {
      if (isHardLocked) {
        return NextResponse.json(
          {
            error:
              "This subscription is already locked by billing or admin hold and cannot be overwritten with a client pause.",
          },
          { status: 403 }
        );
      }
      statusUpdate.paused_by = "CLIENT";
      statusUpdate.pause_reason = "CLIENT_PAUSED";
      statusUpdate.paused_at = new Date().toISOString();
      statusUpdate.grace_started_at = null;
    } else if (nextStatus === "ACTIVE") {
      statusUpdate.paused_by = null;
      statusUpdate.pause_reason = "NONE";
      statusUpdate.paused_at = null;
      statusUpdate.grace_started_at = null;
    }

    // Optional MetaApi CopyFactory sync when METAAPI_TOKEN is configured
    const metaApiToken = process.env.METAAPI_TOKEN;
    if (metaApiToken && existing.metaapi_account_id) {
      try {
        await fetch(
          `https://copyfactory-api-v1.new-york.agiliumtrade.ai/users/current/configuration/subscribers/${existing.metaapi_account_id}`,
          {
            method: nextStatus === "DISCONNECTED" ? "DELETE" : "PUT",
            headers: {
              "auth-token": metaApiToken,
              "Content-Type": "application/json",
            },
            body:
              nextStatus === "DISCONNECTED"
                ? undefined
                : JSON.stringify({
                    name: existing.strategy_name,
                    subscriptions: [
                      {
                        strategyId: existing.strategy_id,
                        multiplier: existing.risk_multiplier,
                        skipPendingOrders: nextStatus === "PAUSED",
                      },
                    ],
                  }),
          }
        );
      } catch (metaErr) {
        console.error("MetaApi sync warning:", metaErr);
      }
    }

    const { data: updated, error: updateError } = await admin
      .from("copy_subscriptions")
      .update(statusUpdate)
      .eq("id", id)
      .eq("user_id", userData.user.id)
      .select()
      .single();

    if (updateError) {
      return NextResponse.json(
        { error: "Failed to update subscription status." },
        { status: 500 }
      );
    }

    if (nextStatus === "DISCONNECTED") {
      const { error: credDeleteError } = await admin
        .from("copy_subscription_credentials")
        .delete()
        .eq("subscription_id", id)
        .eq("user_id", userData.user.id);

      if (credDeleteError) {
        return NextResponse.json(
          {
            error:
              "Subscription disconnected, but failed to delete stored trading credentials.",
          },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({ subscription: updated });
  } catch {
    return NextResponse.json(
      { error: "Unexpected server error." },
      { status: 500 }
    );
  }
}
