import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  const copierKey = process.env.COPIER_API_KEY;
  if (!copierKey) {
    return NextResponse.json(
      { error: "Copier API key is not configured." },
      { status: 500 }
    );
  }

  const providedKey = request.headers.get("x-copier-key");
  if (!providedKey || providedKey !== copierKey) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const account = searchParams.get("account")?.trim();
  if (!account) {
    return NextResponse.json(
      { error: "Missing required query parameter: account" },
      { status: 400 }
    );
  }

  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from("copy_subscriptions")
    .select(
      "account_number, status, strategy_name, risk_multiplier, pause_reason, paused_by, updated_at"
    )
    .eq("account_number", account)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: "Failed to query subscription status." },
      { status: 500 }
    );
  }

  if (!data) {
    return NextResponse.json(
      { error: "Subscription not found" },
      { status: 404 }
    );
  }

  const rawMultiplier =
    data.risk_multiplier !== null && data.risk_multiplier !== undefined
      ? Number(data.risk_multiplier)
      : NaN;
  const riskMultiplier = Number.isFinite(rawMultiplier)
    ? Math.min(5.0, Math.max(0.1, rawMultiplier))
    : 1.0;

  const pauseReason = String(data.pause_reason ?? "NONE").toUpperCase();
  const isHeld = ["BILLING_HOLD", "ADMIN_HOLD", "BUFFER_DEPLETED"].includes(
    pauseReason
  );
  const executionAllowed = data.status === "ACTIVE" && !isHeld;

  return NextResponse.json({
    account: data.account_number,
    status: data.status,
    execution_allowed: executionAllowed,
    pause_reason: pauseReason,
    paused_by: data.paused_by ?? null,
    strategy: data.strategy_name,
    risk_multiplier: riskMultiplier,
    updated_at: data.updated_at,
  });
}
