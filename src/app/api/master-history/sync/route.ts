import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { STRATEGIES } from "@/lib/data";

const VALID_STRATEGY_IDS = new Set(STRATEGIES.map((s) => s.id));
const USC_STRATEGY_IDS = new Set([
  "echobeat-multi-currency-aggregator",
  "gold-volatility-accelerator",
]);

interface IncomingDeal {
  deal_ticket: number;
  position_id?: number | null;
  deal_type: string;
  entry_type: string;
  symbol?: string | null;
  volume?: number;
  open_time?: string | null;
  close_time: string;
  open_price?: number | null;
  close_price?: number | null;
  profit_usd?: number;
  swap_usd?: number;
  commission_usd?: number;
}

export async function POST(request: Request) {
  const apiKey = process.env.MASTER_HISTORY_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "MASTER_HISTORY_API_KEY is not configured." },
      { status: 500 }
    );
  }

  const providedKey = request.headers.get("x-master-history-key");
  if (!providedKey || providedKey !== apiKey) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const strategyId =
      typeof body.strategy_id === "string" ? body.strategy_id.trim() : "";
    if (!strategyId) {
      return NextResponse.json(
        { error: "Missing required field: strategy_id" },
        { status: 400 }
      );
    }
    if (!VALID_STRATEGY_IDS.has(strategyId)) {
      return NextResponse.json(
        { error: `Unknown strategy_id: ${strategyId}` },
        { status: 400 }
      );
    }

    const accountKey =
      typeof body.account_key === "string" ? body.account_key.trim() : "";
    if (!accountKey) {
      return NextResponse.json(
        { error: "Missing required field: account_key" },
        { status: 400 }
      );
    }
    const broker =
      typeof body.broker === "string" && body.broker.trim()
        ? body.broker.trim()
        : null;

    const admin = getSupabaseAdmin();
    let dealsUpserted = 0;

    if (Array.isArray(body.deals) && body.deals.length > 0) {
      const rows = (body.deals as IncomingDeal[])
        .filter((d) => Number.isFinite(Number(d.deal_ticket)) && d.close_time)
        .map((d) => {
          const profit = Number(d.profit_usd ?? 0);
          const swap = Number(d.swap_usd ?? 0);
          const commission = Number(d.commission_usd ?? 0);
          const netPnl = Math.round((profit + swap + commission) * 100) / 100;

          return {
            strategy_id: strategyId,
            account_key: accountKey,
            broker,
            deal_ticket: Math.trunc(Number(d.deal_ticket)),
            position_id:
              d.position_id !== null && d.position_id !== undefined
                ? Math.trunc(Number(d.position_id))
                : null,
            deal_type: String(d.deal_type ?? "BUY").toUpperCase(),
            entry_type: String(d.entry_type ?? "OUT").toUpperCase(),
            symbol:
              typeof d.symbol === "string" && d.symbol.trim()
                ? d.symbol.trim()
                : null,
            volume: Number.isFinite(Number(d.volume)) ? Number(d.volume) : 0,
            open_time: d.open_time || null,
            close_time: d.close_time,
            open_price:
              d.open_price !== null &&
              d.open_price !== undefined &&
              Number.isFinite(Number(d.open_price))
                ? Number(d.open_price)
                : null,
            close_price:
              d.close_price !== null &&
              d.close_price !== undefined &&
              Number.isFinite(Number(d.close_price))
                ? Number(d.close_price)
                : null,
            profit_usd: Math.round(profit * 100) / 100,
            swap_usd: Math.round(swap * 100) / 100,
            commission_usd: Math.round(commission * 100) / 100,
            net_pnl_usd: netPnl,
          };
        });

      if (rows.length > 0) {
        const { error: dealErr } = await admin
          .from("master_deals")
          .upsert(rows, { onConflict: "strategy_id,account_key,deal_ticket" });

        if (dealErr) {
          return NextResponse.json(
            { error: "Failed to upsert master deals." },
            { status: 500 }
          );
        }
        dealsUpserted = rows.length;
      }
    }

    let snapshotSaved = false;
    if (body.snapshot && typeof body.snapshot === "object") {
      const s = body.snapshot;
      const snapshotDate =
        typeof s.snapshot_date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s.snapshot_date)
          ? s.snapshot_date
          : new Date().toISOString().slice(0, 10);
      const accountMode =
        String(s.account_mode ?? "DEMO").toUpperCase() === "LIVE"
          ? "LIVE"
          : "DEMO";
      const accountCurrency = USC_STRATEGY_IDS.has(strategyId)
        ? "USC"
        : typeof s.account_currency === "string" && s.account_currency.trim()
          ? s.account_currency.trim().toUpperCase()
          : "USD";
      const balanceUsd = Number(s.balance_usd);
      const equityUsd = Number(s.equity_usd);

      if (!Number.isFinite(balanceUsd) || !Number.isFinite(equityUsd)) {
        return NextResponse.json(
          { error: "snapshot.balance_usd and snapshot.equity_usd must be valid numbers." },
          { status: 400 }
        );
      }

      const { error: snapErr } = await admin
        .from("master_account_daily_snapshots")
        .upsert(
          {
            strategy_id: strategyId,
            account_key: accountKey,
            broker,
            snapshot_date: snapshotDate,
            account_mode: accountMode,
            account_currency: accountCurrency,
            balance_usd: Math.round(balanceUsd * 100) / 100,
            equity_usd: Math.round(equityUsd * 100) / 100,
            floating_pnl_usd: Math.round(Number(s.floating_pnl_usd ?? 0) * 100) / 100,
            peak_equity_usd: Math.round(Number(s.peak_equity_usd ?? equityUsd) * 100) / 100,
            lowest_equity_usd: Math.round(Number(s.lowest_equity_usd ?? equityUsd) * 100) / 100,
            max_drawdown_pct: Math.round(Number(s.max_drawdown_pct ?? 0) * 100) / 100,
            total_deposits_usd: Math.round(Number(s.total_deposits_usd ?? 0) * 100) / 100,
            total_withdrawals_usd: Math.round(Number(s.total_withdrawals_usd ?? 0) * 100) / 100,
            daily_cashflow_usd: Math.round(Number(s.daily_cashflow_usd ?? 0) * 100) / 100,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "strategy_id,account_key,snapshot_date" }
        );

      if (snapErr) {
        return NextResponse.json(
          { error: "Failed to save daily snapshot." },
          { status: 500 }
        );
      }
      snapshotSaved = true;
    }

    return NextResponse.json({
      ok: true,
      strategy_id: strategyId,
      deals_upserted: dealsUpserted,
      snapshot_saved: snapshotSaved,
    });
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }
}
