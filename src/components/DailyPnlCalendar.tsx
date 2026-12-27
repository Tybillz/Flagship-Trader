"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface CalendarDeal {
  deal_ticket: number;
  deal_type?: string;
  close_time: string;
  profit_usd?: number;
  swap_usd?: number;
  commission_usd?: number;
  net_pnl_usd: number;
}

export interface CalendarOpeningCost {
  deal_ticket: number;
  close_time: string;
  commission_usd: number;
  swap_usd: number;
}

export interface CalendarCashflow {
  deal_ticket: number;
  close_time: string;
  amount_usd: number;
}

interface DailyPnlCalendarProps {
  deals: CalendarDeal[];
  openingCosts?: CalendarOpeningCost[];
  cashflows?: CalendarCashflow[];
  currency: string;
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function getUtcDateKey(iso: string): string | null {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function getDealNetPnl(deal: CalendarDeal): number {
  const hasComponents =
    deal.profit_usd !== undefined ||
    deal.commission_usd !== undefined ||
    deal.swap_usd !== undefined;
  if (hasComponents) {
    return (
      Number(deal.profit_usd ?? 0) +
      Number(deal.commission_usd ?? 0) +
      Number(deal.swap_usd ?? 0)
    );
  }
  return Number(deal.net_pnl_usd ?? 0);
}

function fmtSignedPct(val: number): string {
  const sign = val > 0 ? "+" : val < 0 ? "-" : "";
  return `${sign}${Math.abs(val).toFixed(2)}%`;
}

function fmtSignedMoney(val: number, currency: string): string {
  const isCent = currency.toUpperCase() === "USC";
  const sign = val > 0 ? "+" : val < 0 ? "-" : "";
  const abs = Math.abs(val);
  if (isCent) {
    const usd = abs / 100;
    return `${sign}${abs.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} USC (${sign}$${usd.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })})`;
  }
  return `${sign}$${abs.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function DailyPnlCalendar({
  deals,
  openingCosts = [],
  cashflows = [],
  currency,
}: DailyPnlCalendarProps) {
  const { dailyTotals, startBalanceByDay, defaultMonth } = useMemo(() => {
    const totals = new Map<string, { pnl: number; count: number }>();
    const cashflowByDay = new Map<string, number>();
    const positiveDepositByDay = new Map<string, number>();
    const allDates = new Set<string>();
    let latestKey: string | null = null;

    for (const deal of deals) {
      const dtype = String(deal.deal_type ?? "").toUpperCase();
      if (dtype === "BALANCE" || dtype === "CREDIT") continue;

      const key = getUtcDateKey(deal.close_time);
      if (!key) continue;

      allDates.add(key);
      const pnl = getDealNetPnl(deal);
      const prev = totals.get(key) ?? { pnl: 0, count: 0 };
      totals.set(key, {
        pnl: Math.round((prev.pnl + pnl) * 100) / 100,
        count: prev.count + 1,
      });

      if (!latestKey || key > latestKey) {
        latestKey = key;
      }
    }

    // Include commission and swap charged on opening (IN) deals
    for (const cost of openingCosts) {
      const key = getUtcDateKey(cost.close_time);
      if (!key) continue;
      const amt = Number(cost.commission_usd ?? 0) + Number(cost.swap_usd ?? 0);
      if (amt === 0) continue;
      allDates.add(key);
      const prev = totals.get(key) ?? { pnl: 0, count: 0 };
      totals.set(key, {
        pnl: Math.round((prev.pnl + amt) * 100) / 100,
        count: prev.count,
      });
    }

    // Track deposits and withdrawals (BALANCE / CREDIT) for running balance
    for (const cf of cashflows) {
      const key = getUtcDateKey(cf.close_time);
      if (!key) continue;
      const amt = Number(cf.amount_usd ?? 0);
      if (!Number.isFinite(amt) || amt === 0) continue;
      allDates.add(key);
      cashflowByDay.set(key, Math.round(((cashflowByDay.get(key) ?? 0) + amt) * 100) / 100);
      if (amt > 0) {
        positiveDepositByDay.set(
          key,
          Math.round(((positiveDepositByDay.get(key) ?? 0) + amt) * 100) / 100
        );
      }
    }

    // Compute exact start-of-day balance from the full deal history (UTC).
    // For each day D, startBalance = cumulative sum of (trades + IN comm/swap + cashflows) strictly before D,
    // plus any same-day deposits (> 0) so deposits do not inflate % return.
    const sortedDates = Array.from(allDates).sort();
    const startMap = new Map<string, number>();
    let runningBalance = 0;

    for (const dayKey of sortedDates) {
      const sameDayDeposits = positiveDepositByDay.get(dayKey) ?? 0;
      const base = Math.round((runningBalance + sameDayDeposits) * 100) / 100;
      if (Number.isFinite(base) && base > 0) {
        startMap.set(dayKey, base);
      }
      const dayPnl = totals.get(dayKey)?.pnl ?? 0;
      const dayCf = cashflowByDay.get(dayKey) ?? 0;
      runningBalance = Math.round((runningBalance + dayPnl + dayCf) * 100) / 100;
    }

    const now = new Date();
    const initial = latestKey
      ? {
          year: Number(latestKey.slice(0, 4)),
          month: Number(latestKey.slice(5, 7)) - 1,
        }
      : { year: now.getUTCFullYear(), month: now.getUTCMonth() };

    return {
      dailyTotals: totals,
      startBalanceByDay: startMap,
      defaultMonth: initial,
    };
  }, [deals, openingCosts, cashflows]);

  const [view, setView] = useState<{ year: number; month: number }>(
    defaultMonth
  );
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const handlePrevMonth = () => {
    setSelectedKey(null);
    setView((prev) =>
      prev.month === 0
        ? { year: prev.year - 1, month: 11 }
        : { year: prev.year, month: prev.month - 1 }
    );
  };

  const handleNextMonth = () => {
    setSelectedKey(null);
    setView((prev) =>
      prev.month === 11
        ? { year: prev.year + 1, month: 0 }
        : { year: prev.year, month: prev.month + 1 }
    );
  };

  const {
    cells,
    monthTotalPct,
    monthIncomplete,
    winningDays,
    losingDays,
  } = useMemo(() => {
    const firstDayUtc = new Date(Date.UTC(view.year, view.month, 1));
    // Monday=0..Sunday=6
    const startOffset = (firstDayUtc.getUTCDay() + 6) % 7;
    const daysInMonth = new Date(
      Date.UTC(view.year, view.month + 1, 0)
    ).getUTCDate();

    const gridCells: Array<{
      day: number | null;
      key: string;
      pnl: number | null;
      pct: number | null;
      startBalance: number | null;
      count: number;
    }> = [];

    for (let i = 0; i < startOffset; i++) {
      gridCells.push({
        day: null,
        key: `empty-start-${i}`,
        pnl: null,
        pct: null,
        startBalance: null,
        count: 0,
      });
    }

    let compound = 1.0;
    let incomplete = false;
    let wins = 0;
    let losses = 0;

    for (let day = 1; day <= daysInMonth; day++) {
      const m = String(view.month + 1).padStart(2, "0");
      const d = String(day).padStart(2, "0");
      const key = `${view.year}-${m}-${d}`;
      const entry = dailyTotals.get(key);

      if (entry) {
        const startBal = startBalanceByDay.get(key) ?? null;
        if (startBal && startBal > 0) {
          const r = entry.pnl / startBal;
          const pct = Math.round(r * 10000) / 100;
          compound *= 1 + r;
          if (entry.pnl > 0) wins += 1;
          else if (entry.pnl < 0) losses += 1;
          gridCells.push({
            day,
            key,
            pnl: entry.pnl,
            pct,
            startBalance: startBal,
            count: entry.count,
          });
        } else {
          incomplete = true;
          if (entry.pnl > 0) wins += 1;
          else if (entry.pnl < 0) losses += 1;
          gridCells.push({
            day,
            key,
            pnl: entry.pnl,
            pct: null,
            startBalance: null,
            count: entry.count,
          });
        }
      } else {
        gridCells.push({
          day,
          key,
          pnl: null,
          pct: null,
          startBalance: null,
          count: 0,
        });
      }
    }

    const trailing = (7 - (gridCells.length % 7)) % 7;
    for (let i = 0; i < trailing; i++) {
      gridCells.push({
        day: null,
        key: `empty-end-${i}`,
        pnl: null,
        pct: null,
        startBalance: null,
        count: 0,
      });
    }

    return {
      cells: gridCells,
      monthTotalPct: Math.round((compound - 1) * 10000) / 100,
      monthIncomplete: incomplete,
      winningDays: wins,
      losingDays: losses,
    };
  }, [view, dailyTotals, startBalanceByDay]);

  const selectedCell = selectedKey
    ? cells.find((c) => c.key === selectedKey) ?? null
    : null;

  const totalClass =
    monthTotalPct > 0
      ? "text-emerald-700"
      : monthTotalPct < 0
      ? "text-red-700"
      : "text-[#0A1633]";

  return (
    <div className="mt-4 rounded-xl border border-[#DCE3F0] bg-[#FFFFFF] p-3 sm:p-6">
      {/* Header: Month navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrevMonth}
            aria-label="Previous month"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#DCE3F0] bg-[#F5F7FB] text-[#0A1633] transition-colors hover:bg-[#E8EEF8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5BFF]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[132px] text-center text-sm font-bold text-[#0A1633] sm:min-w-[150px] sm:text-base">
            {MONTH_NAMES[view.month]} {view.year}
          </span>
          <button
            type="button"
            onClick={handleNextMonth}
            aria-label="Next month"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#DCE3F0] bg-[#F5F7FB] text-[#0A1633] transition-colors hover:bg-[#E8EEF8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5BFF]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <p className="text-[11px] text-[#64748B]">
          Days grouped by close time (UTC)
        </p>
      </div>

      {/* Month summary stats */}
      <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg border border-[#DCE3F0] bg-[#F5F7FB] p-3 sm:gap-4">
        <div className="min-w-0">
          <p className="text-[10px] font-medium uppercase tracking-wide text-[#64748B]">
            Month total
          </p>
          <p className={`mt-0.5 font-mono text-xs font-bold sm:text-sm ${totalClass}`}>
            {fmtSignedPct(monthTotalPct)}
            {monthIncomplete && (
              <span className="ml-1 font-sans text-[10px] font-normal text-amber-700">
                (incomplete)
              </span>
            )}
          </p>
        </div>
        <div className="min-w-0">
          <p className="text-[10px] font-medium uppercase tracking-wide text-[#64748B]">
            Winning days
          </p>
          <p className="mt-0.5 font-mono text-xs font-bold text-emerald-700 sm:text-sm">
            {winningDays}
          </p>
        </div>
        <div className="min-w-0">
          <p className="text-[10px] font-medium uppercase tracking-wide text-[#64748B]">
            Losing days
          </p>
          <p className="mt-0.5 font-mono text-xs font-bold text-red-700 sm:text-sm">
            {losingDays}
          </p>
        </div>
      </div>

      {/* Weekday headers */}
      <div className="mt-4 grid grid-cols-7 gap-1 text-center sm:gap-1.5">
        {WEEKDAYS.map((wd) => (
          <div
            key={wd}
            className="py-1 font-mono text-[10px] font-semibold uppercase text-[#64748B] sm:text-[11px]"
          >
            {wd}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
        {cells.map((cell) => {
          if (cell.day === null) {
            return (
              <div
                key={cell.key}
                className="min-h-[48px] rounded-md bg-[#F8FAFC] sm:min-h-[64px]"
                aria-hidden="true"
              />
            );
          }

          const hasTrades = cell.pnl !== null;
          const pnl = cell.pnl ?? 0;
          const isSelected = selectedKey === cell.key;

          let tone = "border-[#E2E8F0] bg-[#FFFFFF]";
          let textTone = "text-[#475569]";

          if (hasTrades) {
            if (cell.pct === null) {
              tone = "border-amber-200 bg-amber-50";
              textTone = "text-amber-800";
            } else if (pnl > 0) {
              tone = "border-emerald-200 bg-emerald-50";
              textTone = "text-emerald-800";
            } else if (pnl < 0) {
              tone = "border-red-200 bg-red-50";
              textTone = "text-red-800";
            } else {
              tone = "border-slate-300 bg-slate-100";
              textTone = "text-slate-700";
            }
          }

          const tooltip = hasTrades
            ? `${cell.key} UTC: ${
                cell.pct !== null ? fmtSignedPct(cell.pct) : "— (missing start balance)"
              } | ${fmtSignedMoney(pnl, currency)} (${cell.count} closed trade${
                cell.count === 1 ? "" : "s"
              })`
            : `${cell.key} UTC: No closed trades`;

          return (
            <button
              key={cell.key}
              type="button"
              onClick={() =>
                setSelectedKey((prev) => (prev === cell.key ? null : cell.key))
              }
              title={tooltip}
              className={`flex min-h-[48px] min-w-0 flex-col justify-between rounded-md border p-1 text-left transition-shadow sm:min-h-[64px] sm:p-2 ${tone} ${
                isSelected ? "ring-2 ring-[#1F5BFF]" : ""
              }`}
            >
              <span className="font-mono text-[10px] font-medium leading-none text-[#64748B] sm:text-[11px]">
                {cell.day}
              </span>

              {hasTrades && (
                <div
                  className={`min-w-0 text-right font-mono text-[10px] font-bold leading-tight sm:text-xs ${textTone}`}
                >
                  {cell.pct !== null ? fmtSignedPct(cell.pct) : "—"}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Tap-to-view money amount detail */}
      {selectedCell && selectedCell.pnl !== null && (
        <div className="mt-3 rounded-lg border border-[#DCE3F0] bg-[#F5F7FB] px-3 py-2 text-xs text-[#0A1633]">
          <span className="font-mono font-semibold">{selectedCell.key} UTC:</span>{" "}
          <span className="font-mono font-bold">
            {selectedCell.pct !== null
              ? fmtSignedPct(selectedCell.pct)
              : "— (missing starting balance)"}
          </span>{" "}
          · {fmtSignedMoney(selectedCell.pnl, currency)} ({selectedCell.count}{" "}
          closed trade{selectedCell.count === 1 ? "" : "s"})
        </div>
      )}

      {/* Footer notes */}
      <p className="mt-3 text-[11px] font-medium text-[#475569]">
        Closed trades only. Open positions are not included.
      </p>
      <p className="mt-1 text-[11px] text-[#64748B]">
        Daily % = net closed P&amp;L (including IN/OUT commission and swap) ÷
        start-of-day balance reconstructed from full deal history (UTC). Same-day
        deposits are added to the day&apos;s denominator so they do not count as
        profit. Month total compounds daily returns. Tap or hover a day to see
        money amounts.
      </p>
    </div>
  );
}
