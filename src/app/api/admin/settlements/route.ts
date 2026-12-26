import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if ("errorResponse" in auth) return auth.errorResponse;

  const admin = getSupabaseAdmin();
  const { data: drafts, error } = await admin
    .from("hwm_fee_drafts")
    .select(
      "id, subscription_id, settlement_date, deal_count, cumulative_net_pnl_usd, prev_hwm_usd, new_hwm_usd, gain_usd, fee_usd, status, reviewed_at, review_note, created_at"
    )
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    return NextResponse.json(
      { error: "Failed to load HWM fee drafts." },
      { status: 500 }
    );
  }

  const subIds = Array.from(
    new Set((drafts ?? []).map((d) => d.subscription_id))
  );

  const subMap = new Map<
    string,
    { account_number: string; broker_server: string; strategy_name: string }
  >();
  if (subIds.length > 0) {
    const { data: subs } = await admin
      .from("copy_subscriptions")
      .select("id, account_number, broker_server, strategy_name")
      .in("id", subIds);
    for (const s of subs ?? []) {
      subMap.set(s.id, {
        account_number: s.account_number,
        broker_server: s.broker_server,
        strategy_name: s.strategy_name,
      });
    }
  }

  return NextResponse.json({
    drafts: (drafts ?? []).map((d) => ({
      ...d,
      subscription: subMap.get(d.subscription_id) ?? null,
    })),
  });
}
