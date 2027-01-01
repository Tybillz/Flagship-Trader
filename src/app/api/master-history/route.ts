import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import {
  computeCombinedPerformance,
  type DealRecord,
  type SnapshotRecord,
} from "@/lib/master-history/performance";

const PAGE_SIZE = 1000;

async function fetchAllRows<T>(
  queryFactory: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>
): Promise<{ rows: T[]; error: unknown }> {
  const all: T[] = [];
  let from = 0;
  while (true) {
    const to = from + PAGE_SIZE - 1;
    const { data, error } = await queryFactory(from, to);
    if (error) return { rows: all, error };
    const chunk = data ?? [];
    all.push(...chunk);
    if (chunk.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }
  return { rows: all, error: null };
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const strategyId = searchParams.get("strategy_id")?.trim();
    if (!strategyId) {
      return NextResponse.json(
        { error: "Missing required query parameter: strategy_id" },
        { status: 400 }
      );
    }

    const admin = getSupabaseAdmin();

    const [snapRes, dealRes] = await Promise.all([
      fetchAllRows((from, to) =>
        admin
          .from("master_account_daily_snapshots")
          .select(
            "snapshot_date, account_key, broker, account_mode, account_currency, balance_usd, equity_usd, floating_pnl_usd, peak_equity_usd, lowest_equity_usd, max_drawdown_pct, total_deposits_usd, total_withdrawals_usd, daily_cashflow_usd, updated_at"
          )
          .eq("strategy_id", strategyId)
          .order("snapshot_date", { ascending: true })
          .range(from, to)
      ),
      fetchAllRows((from, to) =>
        admin
          .from("master_deals")
          .select(
            "deal_ticket, position_id, account_key, broker, deal_type, entry_type, symbol, volume, open_time, close_time, open_price, close_price, profit_usd, swap_usd, commission_usd, net_pnl_usd"
          )
          .eq("strategy_id", strategyId)
          .order("close_time", { ascending: false })
          .range(from, to)
      ),
    ]);

    if (snapRes.error || dealRes.error) {
      return NextResponse.json(
        { has_data: false, summary: null, curve: [], deals: [], last_updated: null },
        { status: 200 }
      );
    }

    const snapList = snapRes.rows as Array<Record<string, unknown>>;
    const dealList = dealRes.rows as Array<Record<string, unknown>>;

    if (snapList.length === 0 && dealList.length === 0) {
      return NextResponse.json(
        { has_data: false, summary: null, curve: [], deals: [], last_updated: null },
        {
          status: 200,
          headers: {
            "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
          },
        }
      );
    }

    const latest = snapList.length > 0 ? snapList[snapList.length - 1] : null;
    const closedTrades = dealList.filter((d) =>
      ["OUT", "OUT_BY", "INOUT"].includes(String(d.entry_type).toUpperCase())
    );
    const openingCosts = dealList
      .filter(
        (d) =>
          String(d.entry_type).toUpperCase() === "IN" &&
          (Number(d.commission_usd ?? 0) !== 0 || Number(d.swap_usd ?? 0) !== 0)
      )
      .map((d) => ({
        deal_ticket: d.deal_ticket,
        close_time: d.close_time,
        commission_usd: Number(d.commission_usd ?? 0),
        swap_usd: Number(d.swap_usd ?? 0),
      }));
    const cashflows = dealList.filter((d) =>
      ["BALANCE", "CREDIT"].includes(String(d.deal_type).toUpperCase())
    );
    const cashflowEvents = cashflows.map((d) => ({
      deal_ticket: d.deal_ticket,
      close_time: d.close_time,
      amount_usd: Number(d.net_pnl_usd ?? 0),
    }));

    const wins = closedTrades.filter((d) => Number(d.net_pnl_usd) > 0);
    const losses = closedTrades.filter((d) => Number(d.net_pnl_usd) < 0);
    const grossProfit = wins.reduce((sum, d) => sum + Number(d.net_pnl_usd), 0);
    const grossLossAbs = Math.abs(
      losses.reduce((sum, d) => sum + Number(d.net_pnl_usd), 0)
    );

    const winRatePct =
      closedTrades.length > 0
        ? Math.round((wins.length / closedTrades.length) * 1000) / 10
        : null;
    const profitFactor =
      grossLossAbs > 0
        ? Math.round((grossProfit / grossLossAbs) * 100) / 100
        : null;

    const combined = computeCombinedPerformance(
      dealList as unknown as DealRecord[],
      snapList as unknown as SnapshotRecord[]
    );
    const gainPct = combined.gain_pct;
    const curve = combined.curve.map(({ date, equity, gain_pct }) => ({
      date,
      equity,
      gain_pct,
    }));
    const publicClosedTrades = closedTrades.map((d) => ({
      deal_ticket: d.deal_ticket,
      position_id: d.position_id,
      deal_type: d.deal_type,
      entry_type: d.entry_type,
      symbol: d.symbol,
      volume: d.volume,
      open_time: d.open_time,
      close_time: d.close_time,
      open_price: d.open_price,
      close_price: d.close_price,
      profit_usd: d.profit_usd,
      swap_usd: d.swap_usd,
      commission_usd: d.commission_usd,
      net_pnl_usd: d.net_pnl_usd,
    }));
    const maxDrawdownPct = combined.max_drawdown_pct;
    const netClosedPnl = combined.net_closed_pnl_usd;
    const depositsFromDeals = combined.total_deposits_usd;
    const withdrawalsFromDeals = combined.total_withdrawals_usd;

    return NextResponse.json(
      {
        has_data: true,
        account_mode: latest ? String(latest.account_mode) : "DEMO",
        account_currency: latest ? String(latest.account_currency ?? "USD").toUpperCase() : "USD",
        last_updated: latest ? latest.updated_at : null,
        summary: {
          balance_usd: latest ? Number(latest.balance_usd) : null,
          equity_usd: latest ? Number(latest.equity_usd) : null,
          floating_pnl_usd: latest ? Number(latest.floating_pnl_usd ?? 0) : 0,
          lowest_equity_usd: latest ? Number(latest.lowest_equity_usd ?? 0) : null,
          peak_equity_usd: latest ? Number(latest.peak_equity_usd ?? 0) : null,
          gain_pct: gainPct,
          max_drawdown_pct: Math.round(maxDrawdownPct * 100) / 100,
          net_closed_pnl_usd: Math.round(netClosedPnl * 100) / 100,
          total_deposits_usd: Math.round(depositsFromDeals * 100) / 100,
          total_withdrawals_usd: Math.round(withdrawalsFromDeals * 100) / 100,
          deposits_label: "All accounts combined",
          closed_trades_count: closedTrades.length,
          win_rate_pct: winRatePct,
          profit_factor: profitFactor,
        },
        curve,
        snapshots: snapList.map((s) => ({
          snapshot_date: String(s.snapshot_date),
          balance_usd: Number(s.balance_usd),
          daily_cashflow_usd: Number(s.daily_cashflow_usd ?? 0),
        })),
        deals: publicClosedTrades,
        opening_costs: openingCosts,
        cashflows: cashflowEvents,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
        },
      }
    );
  } catch {
    return NextResponse.json(
      { has_data: false, summary: null, curve: [], deals: [], last_updated: null },
      { status: 200 }
    );
  }
}
