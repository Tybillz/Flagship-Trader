import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import {
  clientMinWalletUsd,
  activationShortfallMessage,
} from "@/lib/wallet/minimum";
import { clearBufferDepletedIfEligible } from "@/lib/payments/applyBufferTopup";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(request);
  if ("errorResponse" in auth) return auth.errorResponse;

  const { id } = await context.params;
  const body = await request.json();

  const admin = getSupabaseAdmin();
  const updatePayload: Record<string, unknown> = {};

  const ALLOWED_REJECTION_REASONS: Record<string, string> = {
    WRONG_PASSWORD: "Wrong password",
    WRONG_ACCOUNT_NUMBER: "Wrong account number",
    WRONG_SERVER: "Wrong server",
    READ_ONLY_PASSWORD: "Read-only (investor) password",
  };

  if (body.action !== undefined) {
    const action = String(body.action).toUpperCase();
    if (action === "APPROVE") {
      updatePayload.status = "ACTIVE";
      updatePayload.verification_status = "APPROVED";
      updatePayload.rejection_reason = null;
      updatePayload.password_reset_allowed = false;
      updatePayload.paused_by = null;
      updatePayload.paused_at = null;
      updatePayload.pause_reason = "NONE";
      updatePayload.grace_started_at = null;
    } else if (action === "REJECT") {
      const reasonKey = String(body.rejection_reason ?? "").toUpperCase();
      if (!ALLOWED_REJECTION_REASONS[reasonKey]) {
        return NextResponse.json(
          { error: "Please select a valid rejection reason." },
          { status: 400 }
        );
      }
      updatePayload.status = "PAUSED";
      updatePayload.verification_status = "REJECTED";
      updatePayload.rejection_reason = ALLOWED_REJECTION_REASONS[reasonKey];
      updatePayload.password_reset_allowed = true;
      updatePayload.paused_by = "ADMIN";
      updatePayload.paused_at = new Date().toISOString();
      updatePayload.pause_reason = "ADMIN_HOLD";
    } else if (action === "REQUEST_NEW_PASSWORD") {
      updatePayload.password_reset_allowed = true;
    } else if (action === "MARK_HFM_CREDIT_ADDED") {
      const { data: claimSub, error: claimErr } = await admin
        .from("copy_subscriptions")
        .select("id, user_id, hfm_credit_claimed, hfm_credit_marked_at")
        .eq("id", id)
        .single();

      if (claimErr || !claimSub) {
        return NextResponse.json(
          { error: "Subscription not found." },
          { status: 404 }
        );
      }

      if (!claimSub.hfm_credit_claimed) {
        return NextResponse.json(
          { error: "Client did not claim HFM credit on this subscription." },
          { status: 400 }
        );
      }

      const { data: alreadyMarked } = await admin
        .from("copy_subscriptions")
        .select("id, hfm_credit_marked_at")
        .eq("user_id", claimSub.user_id)
        .not("hfm_credit_marked_at", "is", null)
        .limit(1)
        .maybeSingle();

      if (alreadyMarked) {
        return NextResponse.json(
          { error: "HFM credit has already been marked for this client." },
          { status: 409 }
        );
      }

      updatePayload.hfm_credit_marked_at = new Date().toISOString();
    } else {
      return NextResponse.json(
        { error: "Invalid admin action." },
        { status: 400 }
      );
    }
  }

  if (body.status !== undefined) {
    const nextStatus = String(body.status).toUpperCase();
    updatePayload.status = nextStatus;
    if (nextStatus === "PAUSED") {
      const requestedReason = String(
        body.pause_reason ?? "ADMIN_HOLD"
      ).toUpperCase();
      updatePayload.paused_by = "ADMIN";
      updatePayload.paused_at = new Date().toISOString();
      updatePayload.pause_reason =
        requestedReason === "CLIENT_PAUSED" || requestedReason === "NONE"
          ? "ADMIN_HOLD"
          : requestedReason;
    } else if (nextStatus === "ACTIVE") {
      updatePayload.paused_by = null;
      updatePayload.paused_at = null;
      updatePayload.pause_reason = "NONE";
      updatePayload.grace_started_at = null;
    }
  }

  if (updatePayload.status === "ACTIVE") {
    const { data: targetSub } = await admin
      .from("copy_subscriptions")
      .select("user_id, status")
      .eq("id", id)
      .single();

    if (targetSub?.user_id && targetSub.status !== "ACTIVE") {
      const { data: wallet } = await admin
        .from("client_wallets")
        .select("balance_usd, owed_fees_usd")
        .eq("user_id", targetSub.user_id)
        .maybeSingle();

      const { data: clientSubs } = await admin
        .from("copy_subscriptions")
        .select("status, account_balance_usd")
        .eq("user_id", targetSub.user_id)
        .neq("status", "DISCONNECTED");

      const minRequiredUsd = clientMinWalletUsd(clientSubs ?? []);
      const check = activationShortfallMessage({
        balanceUsd: Number(wallet?.balance_usd ?? 0),
        owedFeesUsd: Number(wallet?.owed_fees_usd ?? 0),
        minRequiredUsd,
      });

      if (check.blocked) {
        return NextResponse.json(
          {
            error: check.message,
            needed_usd: check.neededUsd,
            min_required_usd: minRequiredUsd,
          },
          { status: 403 }
        );
      }
    }
  }

  if (body.pause_reason !== undefined && body.status === undefined) {
    updatePayload.pause_reason = String(body.pause_reason).toUpperCase();
  }

  if (body.metaapi_account_id !== undefined) {
    updatePayload.metaapi_account_id = body.metaapi_account_id || null;
  }

  if (body.risk_multiplier !== undefined) {
    const parsed = Number(body.risk_multiplier);
    if (!Number.isFinite(parsed)) {
      return NextResponse.json(
        { error: "Invalid risk_multiplier value." },
        { status: 400 }
      );
    }
    updatePayload.risk_multiplier = Math.min(5.0, Math.max(0.1, parsed));
  }

  let walletDelta: number | null = null;
  if (body.credit_buffer_usd !== undefined || body.credit_buffer_delta !== undefined) {
    return NextResponse.json(
      {
        error:
          "Per-strategy credit_buffer_usd and credit_buffer_delta are no longer supported. Use wallet_delta with a reference.",
      },
      { status: 400 }
    );
  }

  if (body.wallet_delta !== undefined) {
    const parsed = Number(body.wallet_delta);
    if (!Number.isFinite(parsed) || parsed === 0) {
      return NextResponse.json(
        { error: "Invalid wallet_delta value." },
        { status: 400 }
      );
    }
    if (typeof body.reference !== "string" || !body.reference.trim()) {
      return NextResponse.json(
        { error: "A unique reference is required for wallet adjustments." },
        { status: 400 }
      );
    }
    walletDelta = parsed;
  }

  let walletResult: Record<string, unknown> | null = null;
  if (walletDelta !== null) {
    const { data: subRow, error: subErr } = await admin
      .from("copy_subscriptions")
      .select("user_id")
      .eq("id", id)
      .single();

    if (subErr || !subRow?.user_id) {
      return NextResponse.json(
        { error: "Subscription not found." },
        { status: 404 }
      );
    }

    const ref = `admin:${String(body.reference).trim()}`;

    const { data: rpcData, error: rpcErr } = await admin.rpc(
      "apply_wallet_admin_adjust",
      {
        p_user_id: subRow.user_id,
        p_delta: walletDelta,
        p_reference: ref,
        p_subscription_id: id,
      }
    );

    if (rpcErr || !rpcData) {
      return NextResponse.json(
        { error: "Failed to adjust shared client wallet." },
        { status: 500 }
      );
    }

    walletResult = rpcData as Record<string, unknown>;

    if (walletDelta > 0) {
      await clearBufferDepletedIfEligible(
        admin,
        subRow.user_id,
        Number(rpcData.balance_after ?? 0),
        Number(rpcData.owed_after ?? 0)
      );
    }
  }

  if (Object.keys(updatePayload).length === 0) {
    const { data: existing, error: existingErr } = await admin
      .from("copy_subscriptions")
      .select("*")
      .eq("id", id)
      .single();
    if (existingErr || !existing) {
      return NextResponse.json(
        { error: "Subscription not found." },
        { status: 404 }
      );
    }
    return NextResponse.json({ subscription: existing, wallet: walletResult });
  }

  const { data, error } = await admin
    .from("copy_subscriptions")
    .update(updatePayload)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return NextResponse.json(
      {
        error: error.message || "Failed to update copytrading subscription.",
        code: error.code ?? null,
        details: error.details ?? null,
        hint: error.hint ?? null,
      },
      { status: 500 }
    );
  }

  return NextResponse.json({ subscription: data, wallet: walletResult });
}
