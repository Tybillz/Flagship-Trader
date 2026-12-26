import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

const GRACE_PERIOD_MS = 1 * 60 * 60 * 1000; // 1 hour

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
  const { data: rows, error } = await admin
    .from("copy_subscriptions")
    .select(
      "id, user_id, account_number, status, verification_status, strategy_name, risk_multiplier, pause_reason, paused_by, grace_started_at, updated_at"
    )
    .eq("account_number", account)
    .order("updated_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: "Failed to query subscription status." },
      { status: 500 }
    );
  }

  if (!rows || rows.length === 0) {
    return NextResponse.json(
      { error: "Subscription not found" },
      { status: 404 }
    );
  }

  const data = rows[0];

  // Hard blocks with NO grace: BILLING_HOLD, ADMIN_HOLD, paused_by ADMIN, or CLIENT_PAUSED.
  const hardHeldRow = rows.find((row) => {
    const reason = String(row.pause_reason ?? "NONE").toUpperCase();
    return (
      reason === "ADMIN_HOLD" ||
      reason === "BILLING_HOLD" ||
      reason === "CLIENT_PAUSED" ||
      row.paused_by === "ADMIN"
    );
  });

  // Grace applies ONLY to BUFFER_DEPLETED, using grace_started_at set by the settlement job.
  const bufferDepletedRow = rows.find((row) => {
    const reason = String(row.pause_reason ?? "NONE").toUpperCase();
    return reason === "BUFFER_DEPLETED";
  });

  const heldRow = hardHeldRow ?? bufferDepletedRow;

  const rawMultiplier =
    data.risk_multiplier !== null && data.risk_multiplier !== undefined
      ? Number(data.risk_multiplier)
      : NaN;
  const riskMultiplier = Number.isFinite(rawMultiplier)
    ? Math.min(5.0, Math.max(0.1, rawMultiplier))
    : 1.0;

  const isHardHeld = Boolean(hardHeldRow);
  const pauseReason = heldRow
    ? String(heldRow.pause_reason ?? "NONE").toUpperCase()
    : String(data.pause_reason ?? "NONE").toUpperCase();
  const pausedBy = heldRow ? heldRow.paused_by ?? null : data.paused_by ?? null;

  let inGrace = false;
  let graceStartedAt: string | null = null;
  let graceExpiresAt: string | null = null;

  if (!isHardHeld && bufferDepletedRow) {
    const storedStart = bufferDepletedRow.grace_started_at as
      | string
      | null
      | undefined;
    if (storedStart) {
      graceStartedAt = storedStart;
      const startMs = Date.parse(storedStart);
      if (Number.isFinite(startMs)) {
        const expiresMs = startMs + GRACE_PERIOD_MS;
        graceExpiresAt = new Date(expiresMs).toISOString();
        inGrace = Date.now() < expiresMs;
      }
    }
  }

  const verificationStatus = String(
    data.verification_status ?? "PENDING_VERIFICATION"
  ).toUpperCase();
  const isApproved = verificationStatus === "APPROVED";

  // Check shared client wallet balance; block new trades when wallet is $0
  // except during the 1-hour BUFFER_DEPLETED grace window.
  let walletBalanceUsd = 0;
  if (data.user_id) {
    const { data: wallet } = await admin
      .from("client_wallets")
      .select("balance_usd")
      .eq("user_id", data.user_id)
      .maybeSingle();
    walletBalanceUsd = Number(wallet?.balance_usd ?? 0);
  }
  const hasWalletFunds = walletBalanceUsd > 0;

  const executionAllowed =
    isApproved &&
    ((!isHardHeld &&
      data.status === "ACTIVE" &&
      !bufferDepletedRow &&
      hasWalletFunds) ||
      (!isHardHeld && inGrace));

  // During grace (only when approved), return status "ACTIVE" as well as
  // execution_allowed true, because the MT5 receiver requires both.
  const responseStatus =
    isApproved && !isHardHeld && inGrace ? "ACTIVE" : data.status;

  return NextResponse.json({
    account: data.account_number,
    status: responseStatus,
    verification_status: verificationStatus,
    wallet_balance_usd: walletBalanceUsd,
    execution_allowed: executionAllowed,
    in_grace: inGrace,
    grace_started_at: graceStartedAt,
    grace_expires_at: graceExpiresAt,
    pause_reason: pauseReason,
    paused_by: pausedBy,
    strategy: data.strategy_name,
    risk_multiplier: riskMultiplier,
    updated_at: data.updated_at,
  });
}
