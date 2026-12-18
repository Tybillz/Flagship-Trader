import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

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
      .update({ status: nextStatus })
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

    return NextResponse.json({ subscription: updated });
  } catch {
    return NextResponse.json(
      { error: "Unexpected server error." },
      { status: 500 }
    );
  }
}
