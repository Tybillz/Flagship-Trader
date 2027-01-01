export interface DealRecord {
  deal_ticket?: number | string;
  account_key?: string | null;
  broker?: string | null;
  deal_type: string;
  entry_type: string;
  close_time: string;
  profit_usd?: number | null;
  swap_usd?: number | null;
  commission_usd?: number | null;
  net_pnl_usd?: number | null;
}

export interface SnapshotRecord {
  snapshot_date: string;
  account_key?: string | null;
  broker?: string | null;
  account_mode?: string | null;
  account_currency?: string | null;
  balance_usd: number;
  equity_usd: number;
  floating_pnl_usd?: number | null;
  peak_equity_usd?: number | null;
  lowest_equity_usd?: number | null;
  max_drawdown_pct?: number | null;
  total_deposits_usd?: number | null;
  total_withdrawals_usd?: number | null;
  daily_cashflow_usd?: number | null;
  updated_at?: string | null;
}

export interface AccountPerformance {
  account_key: string;
  broker: string | null;
  first_time: string;
  last_time: string;
  deposits_usd: number;
  withdrawals_usd: number;
  net_closed_pnl_usd: number;
  gain_pct: number;
  twr_factor: number;
  max_drawdown_pct: number;
  ending_balance_usd: number | null;
  curve: Array<{ date: string; equity: number; gain_pct: number; account_key: string }>;
}

export interface CombinedPerformance {
  gain_pct: number;
  max_drawdown_pct: number;
  net_closed_pnl_usd: number;
  total_deposits_usd: number;
  total_withdrawals_usd: number;
  accounts: AccountPerformance[];
  curve: Array<{ date: string; equity: number; gain_pct: number; account_key: string }>;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function isCashflowDeal(d: DealRecord): boolean {
  const t = String(d.deal_type ?? "").toUpperCase();
  return t === "BALANCE" || t === "CREDIT";
}

export function isClosedTradeDeal(d: DealRecord): boolean {
  const e = String(d.entry_type ?? "").toUpperCase();
  return e === "OUT" || e === "OUT_BY" || e === "INOUT";
}

export function isEntryCostDeal(d: DealRecord): boolean {
  const e = String(d.entry_type ?? "").toUpperCase();
  return e === "IN" && (Number(d.commission_usd ?? 0) !== 0 || Number(d.swap_usd ?? 0) !== 0);
}

/**
 * Computes cash-flow-adjusted Time-Weighted Return (TWR) and max drawdown
 * for a single MT5 account by splitting into sub-periods at every BALANCE/CREDIT event.
 *
 * - Deposits and withdrawals never count as profit or loss.
 * - Handles balance/equity reaching zero before a new deposit.
 * - Includes entry (IN) commissions and swaps in net closed P&L.
 */
export function computeAccountPerformance(
  accountKey: string,
  deals: DealRecord[],
  snapshots: SnapshotRecord[]
): AccountPerformance {
  const sortedDeals = [...deals].sort((a, b) =>
    String(a.close_time).localeCompare(String(b.close_time))
  );
  const sortedSnaps = [...snapshots].sort((a, b) =>
    String(a.snapshot_date).localeCompare(String(b.snapshot_date))
  );

  const broker =
    sortedDeals.find((d) => d.broker)?.broker ??
    sortedSnaps.find((s) => s.broker)?.broker ??
    null;

  let deposits = 0;
  let withdrawals = 0;
  let netClosedPnl = 0;

  // Build chronological ledger events for exact cash-flow-split TWR & drawdown
  let runningBalance = 0;
  let twr = 1.0;
  let twrPeak = 1.0;
  let maxDdPct = 0;

  const curve: Array<{ date: string; equity: number; gain_pct: number; account_key: string }> = [];

  for (const d of sortedDeals) {
    const amount = Number(
      d.net_pnl_usd != null
        ? d.net_pnl_usd
        : Number(d.profit_usd ?? 0) + Number(d.swap_usd ?? 0) + Number(d.commission_usd ?? 0)
    );

    if (isCashflowDeal(d)) {
      if (amount > 0) deposits += amount;
      else withdrawals += Math.abs(amount);
      // Cash flow shifts running balance WITHOUT changing TWR factor
      runningBalance = Math.max(0, runningBalance + amount);
    } else if (isClosedTradeDeal(d) || isEntryCostDeal(d)) {
      netClosedPnl += amount;
      if (runningBalance > 0) {
        const subReturn = amount / runningBalance;
        const nextTwr = twr * (1 + subReturn);
        twr = nextTwr > 0 ? nextTwr : 0;
      }
      runningBalance = Math.max(0, runningBalance + amount);
      if (twr > twrPeak) twrPeak = twr;
      if (twrPeak > 0) {
        const dd = ((twrPeak - twr) / twrPeak) * 100;
        if (dd > maxDdPct) maxDdPct = dd;
      }
      curve.push({
        date: String(d.close_time).slice(0, 10),
        equity: round2(runningBalance),
        gain_pct: round2((twr - 1) * 100),
        account_key: accountKey,
      });
    }
  }

  // Also inspect daily snapshots for floating drawdown where cashflow-free equity is lower
  for (let i = 0; i < sortedSnaps.length; i++) {
    const s = sortedSnaps[i];
    const floating = Number(s.floating_pnl_usd ?? 0);
    const bal = Number(s.balance_usd ?? 0);
    if (bal > 0 && floating < 0) {
      const floatDdPct = (Math.abs(floating) / bal) * 100;
      if (floatDdPct > maxDdPct) maxDdPct = floatDdPct;
    }
  }

  const latestSnap = sortedSnaps.length > 0 ? sortedSnaps[sortedSnaps.length - 1] : null;
  const firstTime =
    sortedDeals[0]?.close_time ??
    sortedSnaps[0]?.snapshot_date ??
    "";
  const lastTime =
    sortedDeals[sortedDeals.length - 1]?.close_time ??
    sortedSnaps[sortedSnaps.length - 1]?.snapshot_date ??
    "";

  return {
    account_key: accountKey,
    broker,
    first_time: firstTime,
    last_time: lastTime,
    deposits_usd: round2(deposits),
    withdrawals_usd: round2(withdrawals),
    net_closed_pnl_usd: round2(netClosedPnl),
    gain_pct: round2((twr - 1) * 100),
    twr_factor: twr,
    max_drawdown_pct: round2(maxDdPct),
    ending_balance_usd: latestSnap ? round2(Number(latestSnap.balance_usd)) : round2(runningBalance),
    curve,
  };
}

/**
 * Links multiple MT5 accounts in chronological order so moving brokers
 * never counts as profit or loss.
 */
export function computeCombinedPerformance(
  deals: DealRecord[],
  snapshots: SnapshotRecord[]
): CombinedPerformance {
  const keys = new Set<string>();
  for (const d of deals) {
    keys.add(String(d.account_key || "unassigned"));
  }
  for (const s of snapshots) {
    keys.add(String(s.account_key || "unassigned"));
  }

  const perAccount = [...keys].map((key) =>
    computeAccountPerformance(
      key,
      deals.filter((d) => String(d.account_key || "unassigned") === key),
      snapshots.filter((s) => String(s.account_key || "unassigned") === key)
    )
  );

  // Order accounts chronologically by their first recorded activity
  perAccount.sort((a, b) => String(a.first_time).localeCompare(String(b.first_time)));

  let linkedTwr = 1.0;
  let maxDd = 0;
  let totalDeposits = 0;
  let totalWithdrawals = 0;
  let totalNetClosedPnl = 0;
  const combinedCurve: Array<{ date: string; equity: number; gain_pct: number; account_key: string }> = [];

  for (const acc of perAccount) {
    const baseFactor = linkedTwr;
    linkedTwr *= acc.twr_factor;
    if (acc.max_drawdown_pct > maxDd) maxDd = acc.max_drawdown_pct;
    totalDeposits += acc.deposits_usd;
    totalWithdrawals += acc.withdrawals_usd;
    totalNetClosedPnl += acc.net_closed_pnl_usd;

    for (const pt of acc.curve) {
      const localFactor = 1 + pt.gain_pct / 100;
      combinedCurve.push({
        ...pt,
        gain_pct: round2((baseFactor * localFactor - 1) * 100),
      });
    }
  }

  return {
    gain_pct: round2((linkedTwr - 1) * 100),
    max_drawdown_pct: round2(maxDd),
    net_closed_pnl_usd: round2(totalNetClosedPnl),
    total_deposits_usd: round2(totalDeposits),
    total_withdrawals_usd: round2(totalWithdrawals),
    accounts: perAccount,
    curve: combinedCurve,
  };
}
