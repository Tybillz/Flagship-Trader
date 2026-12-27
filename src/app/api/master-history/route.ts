import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

function computeTimeWeightedGainPct(
  snapshots: Array<{
    snapshot_date: string;
    equity_usd: number;
    daily_cashflow_usd: number;
  }>
): { gainPct: number; curve: Array<{ date: string; equity: number; gain_pct: number }> } {
  if (snapshots.length === 0) {
    return { gainPct: 0, curve: [] };
  }

  let twr = 1.0;
  const curve: Array<{ date: string; equity: number; gain_pct: number }> = [];

  for (let i = 0; i < snapshots.length; i++) {
    const cur = snapshots[i];
    if (i > 0) {
      const prevEquity = Number(snapshots[i - 1].equity_usd);
      const curEquity = Number(cur.equity_usd);
      const cashflow = Number(cur.daily_cashflow_usd ?? 0);
      const base = prevEquity + (cashflow > 0 ? cashflow : 0);
      if (base > 0) {
        const subReturn = (curEquity - prevEquity - cashflow) / base;
        twr *= 1 + subReturn;
      }
    }
    curve.push({
      date: cur.snapshot_date,
      equity: Number(cur.equity_usd),
      gain_pct: Math.round((twr - 1) * 10000) / 100,
    });
  }

  return {
    gainPct: Math.round((twr - 1) * 10000) / 100,
    curve,
  };
}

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
            "snapshot_date, account_mode, account_currency, balance_usd, equity_usd, floating_pnl_usd, peak_equity_usd, lowest_equity_usd, max_drawdown_pct, total_deposits_usd, total_withdrawals_usd, daily_cashflow_usd, updated_at"
          )
          .eq("strategy_id", strategyId)
          .order("snapshot_date", { ascending: true })
          .range(from, to)
      ),
      fetchAllRows((from, to) =>
        admin
          .from("master_deals")
          .select(
            "deal_ticket, position_id, deal_type, entry_type, symbol, volume, open_time, close_time, open_price, close_price, profit_usd, swap_usd, commission_usd, net_pnl_usd"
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
    const netClosedPnl = closedTrades.reduce(
      (sum, d) => sum + Number(d.net_pnl_usd),
      0
    );

    const winRatePct =
      closedTrades.length > 0
        ? Math.round((wins.length / closedTrades.length) * 1000) / 10
        : null;
    const profitFactor =
      grossLossAbs > 0
        ? Math.round((grossProfit / grossLossAbs) * 100) / 100
        : null;

    const depositsFromDeals = cashflows
      .filter((d) => Number(d.net_pnl_usd) > 0)
      .reduce((s, d) => s + Number(d.net_pnl_usd), 0);
    const withdrawalsFromDeals = Math.abs(
      cashflows
        .filter((d) => Number(d.net_pnl_usd) < 0)
        .reduce((s, d) => s + Number(d.net_pnl_usd), 0)
    );

    const { gainPct, curve } = computeTimeWeightedGainPct(
      snapList.map((s) => ({
        snapshot_date: String(s.snapshot_date),
        equity_usd: Number(s.equity_usd),
        daily_cashflow_usd: Number(s.daily_cashflow_usd ?? 0),
      }))
    );

    const maxDrawdownPct = snapList.reduce(
      (max, s) => Math.max(max, Number(s.max_drawdown_pct ?? 0)),
      0
    );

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
          total_deposits_usd: latest
            ? Number(latest.total_deposits_usd ?? depositsFromDeals)
            : Math.round(depositsFromDeals * 100) / 100,
          total_withdrawals_usd: latest
            ? Number(latest.total_withdrawals_usd ?? withdrawalsFromDeals)
            : Math.round(withdrawalsFromDeals * 100) / 100,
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
        deals: closedTrades,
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
