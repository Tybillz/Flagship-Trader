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
    .select(
      "id, status, hwm_usd, cumulative_net_pnl_usd, credit_buffer_usd, pause_reason"
    )
    .in("status", ["ACTIVE", "PAUSED"]);

  if (fetchErr) {
    return NextResponse.json(
      { error: "Failed to load subscriptions for settlement." },
      { status: 500 }
    );
  }

  const { data: existingLogs } = await admin
    .from("hwm_settlement_logs")
    .select("subscription_id")
    .eq("settlement_date", settlementDate);

  const settledSet = new Set(
    (existingLogs ?? []).map((l) => l.subscription_id as string)
  );

  let processed = 0;
  let skipped = 0;
  let pausedForBuffer = 0;

  for (const sub of subs ?? []) {
    if (settledSet.has(sub.id)) {
      skipped++;
      continue;
    }

    const prevHwm = Number(sub.hwm_usd ?? 0);
    const netRealizedPnl = Number(sub.cumulative_net_pnl_usd ?? 0);
    const bufferBefore = Number(sub.credit_buffer_usd ?? 0);

    const deltaAboveHwm = Math.max(0, netRealizedPnl - prevHwm);
    const fee =
      deltaAboveHwm > 0 ? Math.round(deltaAboveHwm * 0.3 * 100) / 100 : 0;
    const newHwm = deltaAboveHwm > 0 ? netRealizedPnl : prevHwm;
    const bufferAfter = Math.max(
      0,
      Math.round((bufferBefore - fee) * 100) / 100
    );

    const shouldPause = bufferAfter <= 0;
    const statusAfter = shouldPause ? "PAUSED" : sub.status;
    const pauseReason = shouldPause ? "BUFFER_DEPLETED" : sub.pause_reason;

    const { error: logErr } = await admin.from("hwm_settlement_logs").insert({
      subscription_id: sub.id,
      settlement_date: settlementDate,
      realized_pnl_delta: Math.round(deltaAboveHwm * 100) / 100,
      prev_hwm: prevHwm,
      new_hwm: newHwm,
      deduction_usd: fee,
      buffer_before: bufferBefore,
      buffer_after: bufferAfter,
      status_after: statusAfter,
    });

    if (logErr) {
      continue;
    }

    await admin
      .from("copy_subscriptions")
      .update({
        hwm_usd: newHwm,
        credit_buffer_usd: bufferAfter,
        status: statusAfter,
        pause_reason: pauseReason,
      })
      .eq("id", sub.id);

    processed++;
    if (shouldPause) pausedForBuffer++;
  }

  return NextResponse.json({
    settlement_date: settlementDate,
    processed,
    skipped,
    paused_for_buffer: pausedForBuffer,
  });
}

export async function GET(request: Request) {
  return handleSettlement(request);
}

export async function POST(request: Request) {
  return handleSettlement(request);
}
