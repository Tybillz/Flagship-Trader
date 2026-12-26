import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

function isAuthorizedCron(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;

  const authHeader = request.headers.get("authorization");
  const bearer = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : null;
  const headerSecret = request.headers.get("x-cron-secret")?.trim();

  return bearer === secret || headerSecret === secret;
}

async function handleSettlement(request: Request) {
  if (!process.env.CRON_SECRET) {
    return NextResponse.json(
      { error: "CRON_SECRET is not configured." },
      { status: 500 }
    );
  }

  if (!isAuthorizedCron(request)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const settlementDate = new Date().toISOString().slice(0, 10);
  const admin = getSupabaseAdmin();

  const { data: subs, error: fetchErr } = await admin
    .from("copy_subscriptions")
    .select("id")
    .in("status", ["ACTIVE", "PAUSED"]);

  if (fetchErr) {
    return NextResponse.json(
      { error: "Failed to load subscriptions for settlement." },
      { status: 500 }
    );
  }

  let processed = 0;
  let skipped = 0;
  let pausedForBuffer = 0;
  let failed = 0;

  for (const sub of subs ?? []) {
    // Single atomic DB transaction: idempotency check, fee deduction (or
    // unpaid owed_fees_usd recording), ledger entry, HWM settlement log,
    // HWM update, and shared 1-hour grace on wallet depletion.
    const { data: result, error: rpcErr } = await admin.rpc(
      "settle_subscription_hwm",
      {
        p_subscription_id: sub.id,
        p_settlement_date: settlementDate,
      }
    );

    if (rpcErr || !result) {
      console.error("HWM settlement RPC error:", rpcErr);
      failed++;
      continue;
    }

    if (result.skipped) {
      skipped++;
      continue;
    }

    processed++;
    pausedForBuffer += Number(result.paused_for_buffer ?? 0);
  }

  return NextResponse.json({
    settlement_date: settlementDate,
    processed,
    skipped,
    failed,
    paused_for_buffer: pausedForBuffer,
  });
}

export async function GET(request: Request) {
  return handleSettlement(request);
}

export async function POST(request: Request) {
  return handleSettlement(request);
}
