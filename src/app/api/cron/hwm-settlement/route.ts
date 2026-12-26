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

async function handleDrafts(request: Request) {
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
      { error: "Failed to load subscriptions for draft generation." },
      { status: 500 }
    );
  }

  let drafted = 0;
  let skipped = 0;
  let failed = 0;

  for (const sub of subs ?? []) {
    // Draft-only: never charges client_wallets or updates hwm_usd.
    const { data: result, error: rpcErr } = await admin.rpc(
      "create_hwm_fee_draft",
      {
        p_subscription_id: sub.id,
        p_settlement_date: settlementDate,
      }
    );

    if (rpcErr || !result) {
      failed++;
      continue;
    }

    if (result.skipped) {
      skipped++;
      continue;
    }

    drafted++;
  }

  return NextResponse.json({
    settlement_date: settlementDate,
    mode: "DRAFT_ONLY",
    drafted,
    skipped,
    failed,
  });
}

export async function GET(request: Request) {
  return handleDrafts(request);
}

export async function POST(request: Request) {
  return handleDrafts(request);
}
