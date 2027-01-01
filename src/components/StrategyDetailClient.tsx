"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Check, Share2 } from "lucide-react";
import { Strategy } from "@/lib/data";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { Button, ButtonLink } from "@/components/ui/Button";
import DailyPnlCalendar from "@/components/DailyPnlCalendar";

interface HistorySummary {
  balance_usd: number | null;
  equity_usd: number | null;
  floating_pnl_usd: number;
  lowest_equity_usd: number | null;
  peak_equity_usd: number | null;
  gain_pct: number;
  max_drawdown_pct: number;
  net_closed_pnl_usd: number;
  total_deposits_usd: number;
  total_withdrawals_usd: number;
  closed_trades_count: number;
  win_rate_pct: number | null;
  profit_factor: number | null;
}

interface CurvePoint {
  date: string;
  equity: number;
  gain_pct: number;
}

interface ClosedDeal {
  deal_ticket: number;
  symbol: string | null;
  deal_type: string;
  volume: number;
  open_time: string | null;
  close_time: string;
  open_price: number | null;
  close_price: number | null;
  profit_usd: number;
  swap_usd: number;
  commission_usd: number;
  net_pnl_usd: number;
}

interface OpeningCost {
  deal_ticket: number;
  close_time: string;
  commission_usd: number;
  swap_usd: number;
}

interface CashflowEvent {
  deal_ticket: number;
  close_time: string;
  amount_usd: number;
}

interface MasterHistoryResponse {
  has_data: boolean;
  account_mode?: "LIVE" | "DEMO";
  account_currency?: string;
  last_updated: string | null;
  summary: HistorySummary | null;
  curve: CurvePoint[];
  deals: ClosedDeal[];
  opening_costs?: OpeningCost[];
  cashflows?: CashflowEvent[];
}

function fmtMoney(
  val: number | null | undefined,
  currency: string
): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return "—";
  const isCent = currency.toUpperCase() === "USC";
  const sign = val < 0 ? "-" : "";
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

function fmtDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const PAGE_SIZE_OPTIONS = [10, 20, 50, 100, 200] as const;

export default function StrategyDetailClient({
  strategy,
}: {
  strategy: Strategy;
}) {
  const isNotYetTrading = strategy.id === "gold-capital-shield";
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(!isNotYetTrading);
  const [history, setHistory] = useState<MasterHistoryResponse | null>(null);
  const [pageSize, setPageSize] = useState<number>(20);
  const [currentPage, setCurrentPage] = useState<number>(1);

  useEffect(() => {
    if (isNotYetTrading) {
      setHistory(null);
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    fetch(`/api/master-history?strategy_id=${encodeURIComponent(strategy.id)}`)
      .then((res) => res.json())
      .then((data: MasterHistoryResponse) => {
        if (active) setHistory(data);
      })
      .catch(() => {
        if (active) setHistory(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [strategy.id, isNotYetTrading]);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const hasData = Boolean(history?.has_data && history.summary);
  const isCentLiveDisplay =
    strategy.id === "echobeat-multi-currency-aggregator" ||
    strategy.id === "gold-volatility-accelerator";
  const currency = isCentLiveDisplay
    ? "USC"
    : (history?.account_currency ?? "USD").toUpperCase();
  const displayAccountMode = isCentLiveDisplay
    ? "LIVE"
    : history?.account_mode;
  const summary = history?.summary ?? null;
  const curve = history?.curve ?? [];
  const deals = history?.deals ?? [];
  const totalPages = Math.max(1, Math.ceil(deals.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const endIdx = Math.min(startIdx + pageSize, deals.length);
  const visibleDeals = deals.slice(startIdx, endIdx);

  const equitySeries = curve.map((c) => c.equity);
  const minVal = equitySeries.length > 0 ? Math.min(...equitySeries) * 0.99 : 0;
  const maxVal = equitySeries.length > 0 ? Math.max(...equitySeries) * 1.01 : 1;
  const span = maxVal - minVal || 1;
  const points =
    curve.length > 1
      ? curve
          .map((pt, idx) => {
            const x = (idx / (curve.length - 1)) * 600;
            const y = 180 - ((pt.equity - minVal) / span) * 150;
            return `${x.toFixed(1)},${y.toFixed(1)}`;
          })
          .join(" ")
      : "";

  return (
    <div className="bg-[#FFFFFF] pb-24 text-[#0A1633]">
      <PageHeader
        meta={
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#B6C3E0]">
            <Link
              href="/systems"
              className="inline-flex items-center gap-1.5 font-medium text-[#1F5BFF] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5BFF]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              All systems
            </Link>
            <span>/</span>
            <span>{strategy.market}</span>
            <span>/</span>
            <span className="text-[#FFFFFF]">{strategy.riskProfile}</span>
            {hasData && displayAccountMode && (
              <span
                className={`ml-2 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide ${
                  displayAccountMode === "LIVE"
                    ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40"
                    : "bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/40"
                }`}
              >
                {displayAccountMode}
              </span>
            )}
          </div>
        }
        title={strategy.name}
        description={strategy.description}
        actions={
          <>
            {isNotYetTrading ? (
              <span className="inline-flex items-center rounded-md border border-[#CBD5E1] bg-[#F1F5F9] px-4 py-2.5 text-sm font-semibold text-[#475569]">
                Not yet trading
              </span>
            ) : (
              <ButtonLink href="/systems" variant="gold">
                Start Copying
                <ArrowUpRight className="h-4 w-4" />
              </ButtonLink>
            )}
            <Button type="button" variant="outlineDark" onClick={handleShare}>
              {copied ? (
                <>
                  <Check className="h-4 w-4" />
                  Copied
                </>
              ) : (
                <>
                  <Share2 className="h-4 w-4" />
                  Share
                </>
              )}
            </Button>
          </>
        }
      />

      {/* 1. Verified Key Facts */}
      <Section>
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-2xl font-bold tracking-tight text-[#0A1633]">
                Verified performance summary
              </h2>
              {hasData && history?.last_updated && (
                <span className="font-mono text-xs text-[#475569]">
                  Last updated: {fmtDateTime(history.last_updated)}
                </span>
              )}
            </div>

            {isCentLiveDisplay && (
              <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-900">
                Live account. Amounts are shown as cent-account equivalents.
              </p>
            )}

            <div className="mt-3 rounded-lg border border-[#DCE3F0] bg-[#F5F7FB] px-3.5 py-2.5 text-xs text-[#334155]">
              <p>
                {strategy.id === "gold-momentum-engine"
                  ? "Recommended: HFM Pro ECN account. Using the same broker helps your trades match ours more closely. Results can still differ."
                  : "Recommended broker: HFM. Using the same broker helps your trades match ours more closely. Results can still differ."}{" "}
                Open your HFM account with our link and get $10 wallet credit
                toward profit-share fees. Once per client, added after we confirm
                your account and copying starts. Credit cannot be withdrawn.
              </p>
              <a
                href="https://www.hfm.com/sv/en/?refid=357521"
                target="_blank"
                rel="noopener noreferrer sponsored"
                className="mt-2.5 inline-flex items-center justify-center rounded-md bg-[#0A1633] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#162752] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5BFF]"
              >
                Open an HFM account
              </a>
              <p className="mt-1.5 text-[11px] text-[#64748B]">
                We may earn a commission from HFM if you use this link.
              </p>
            </div>

            {isNotYetTrading ? (
              <div className="mt-6 rounded-lg border border-[#DCE3F0] bg-[#F5F7FB] p-6 text-sm text-[#475569]">
                Not yet trading. Performance data will appear here once live trading begins.
              </div>
            ) : loading ? (
              <p className="mt-6 text-sm text-[#475569]">Loading verified data…</p>
            ) : !hasData || !summary ? (
              <div className="mt-6 rounded-lg border border-[#DCE3F0] bg-[#F5F7FB] p-6 text-sm text-[#475569]">
                No verified data yet.
              </div>
            ) : (
              <dl className="mt-6 grid grid-cols-2 gap-x-8 gap-y-6 border-y border-[#DCE3F0] py-6 sm:grid-cols-3">
                <div>
                  <dt className="text-xs text-[#475569]">Time-weighted gain</dt>
                  <dd className="mt-1 font-mono text-base font-bold text-[#0A1633]">
                    {summary.gain_pct >= 0 ? "+" : ""}
                    {summary.gain_pct.toFixed(2)}%
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#475569]">Max drawdown</dt>
                  <dd className="mt-1 font-mono text-base font-bold text-[#0A1633]">
                    {summary.max_drawdown_pct.toFixed(2)}%
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#475569]">Lowest equity</dt>
                  <dd className="mt-1 font-mono text-base font-bold text-[#0A1633]">
                    {fmtMoney(summary.lowest_equity_usd, currency)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#475569]">Balance</dt>
                  <dd className="mt-1 font-mono text-base font-bold text-[#0A1633]">
                    {fmtMoney(summary.balance_usd, currency)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#475569]">Equity</dt>
                  <dd className="mt-1 font-mono text-base font-bold text-[#0A1633]">
                    {fmtMoney(summary.equity_usd, currency)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#475569]">Open floating P&amp;L</dt>
                  <dd
                    className={`mt-1 font-mono text-base font-bold ${
                      summary.floating_pnl_usd < 0
                        ? "text-red-700"
                        : "text-emerald-700"
                    }`}
                  >
                    {fmtMoney(summary.floating_pnl_usd, currency)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#475569]">Deposits</dt>
                  <dd className="mt-1 font-mono text-base font-bold text-[#0A1633]">
                    {fmtMoney(summary.total_deposits_usd, currency)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#475569]">Withdrawals</dt>
                  <dd className="mt-1 font-mono text-base font-bold text-[#0A1633]">
                    {fmtMoney(summary.total_withdrawals_usd, currency)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#475569]">Win rate / PF</dt>
                  <dd className="mt-1 font-mono text-base font-bold text-[#0A1633]">
                    {summary.win_rate_pct !== null
                      ? `${summary.win_rate_pct.toFixed(1)}%`
                      : "—"}{" "}
                    /{" "}
                    {summary.profit_factor !== null
                      ? summary.profit_factor.toFixed(2)
                      : "—"}
                  </dd>
                </div>
              </dl>
            )}
          </div>

          <div className="border-t border-[#DCE3F0] pt-8 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
            <h2 className="text-2xl font-bold tracking-tight text-[#0A1633]">
              Risk disclosure
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#475569]">
              Trading XAUUSD and Forex pairs on margin carries a high level of
              risk and may not be suitable for all investors. Execution results
              can be affected by broker spreads, slippage, and network latency.
              Flagshiptrader provides non-custodial copytrading software and
              does not hold client funds.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              {isNotYetTrading ? (
                <span className="inline-flex items-center rounded-md border border-[#CBD5E1] bg-[#F1F5F9] px-4 py-2.5 text-sm font-semibold text-[#475569]">
                  Not yet trading
                </span>
              ) : (
                <ButtonLink href="/systems" variant="gold">
                  Configure &amp; Start Copying
                  <ArrowUpRight className="h-4 w-4" />
                </ButtonLink>
              )}
              <ButtonLink href="/member-area" variant="outline">
                Member Area
              </ButtonLink>
            </div>
          </div>
        </div>
      </Section>

      {/* 2. Verified Balance / Equity Growth */}
      <Section>
        <h2 className="text-2xl font-bold tracking-tight text-[#0A1633]">
          Equity growth curve
        </h2>
        {isNotYetTrading ? (
          <div className="mt-4 rounded-lg border border-[#DCE3F0] bg-[#F5F7FB] p-6 text-sm text-[#475569]">
            Not yet trading.
          </div>
        ) : !hasData || curve.length < 2 ? (
          <div className="mt-4 rounded-lg border border-[#DCE3F0] bg-[#F5F7FB] p-6 text-sm text-[#475569]">
            No verified data yet.
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-[#DCE3F0] bg-[#FFFFFF] p-6">
            <svg viewBox="0 0 600 200" className="h-52 w-full">
              <polyline
                fill="none"
                stroke="#1F5BFF"
                strokeWidth="2.5"
                points={points}
              />
            </svg>
            <div className="mt-2 flex justify-between font-mono text-[11px] text-[#475569]">
              <span>{curve[0].date}</span>
              <span>{curve[curve.length - 1].date}</span>
            </div>
          </div>
        )}
      </Section>

      {/* 3. Daily P&L Calendar */}
      <Section>
        <h2 className="text-2xl font-bold tracking-tight text-[#0A1633]">
          Daily P&amp;L
        </h2>
        {isNotYetTrading ? (
          <div className="mt-4 rounded-lg border border-[#DCE3F0] bg-[#F5F7FB] p-6 text-sm text-[#475569]">
            Not yet trading.
          </div>
        ) : !hasData || deals.length === 0 ? (
          <div className="mt-4 rounded-lg border border-[#DCE3F0] bg-[#F5F7FB] p-6 text-sm text-[#475569]">
            No verified data yet.
          </div>
        ) : (
          <DailyPnlCalendar
            deals={deals}
            openingCosts={history?.opening_costs ?? []}
            cashflows={history?.cashflows ?? []}
            currency={currency}
          />
        )}
      </Section>

      {/* 4. Verified Closed Trades */}
      <Section>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-bold tracking-tight text-[#0A1633]">
            Closed trade history
          </h2>
          {hasData && deals.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#475569]">
              <span className="font-mono">
                Showing {startIdx + 1}–{endIdx} of {deals.length}
              </span>
              <label className="inline-flex items-center gap-1.5">
                <span>Rows:</span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="rounded-md border border-[#DCE3F0] bg-[#FFFFFF] px-2 py-1 font-mono text-xs font-medium text-[#0A1633] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5BFF]"
                >
                  {PAGE_SIZE_OPTIONS.map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
        </div>
        {isNotYetTrading ? (
          <div className="mt-4 rounded-lg border border-[#DCE3F0] bg-[#F5F7FB] p-6 text-sm text-[#475569]">
            Not yet trading.
          </div>
        ) : !hasData || deals.length === 0 ? (
          <div className="mt-4 rounded-lg border border-[#DCE3F0] bg-[#F5F7FB] p-6 text-sm text-[#475569]">
            No verified data yet.
          </div>
        ) : (
          <>
            <div className="mt-4 overflow-x-auto rounded-xl border border-[#DCE3F0] bg-[#FFFFFF]">
              <table className="w-full min-w-[780px] text-left text-xs">
                <thead className="border-b border-[#DCE3F0] bg-[#F5F7FB] font-mono text-[11px] uppercase text-[#475569]">
                  <tr>
                    <th className="px-3 py-2.5">Symbol</th>
                    <th className="px-3 py-2.5">Type</th>
                    <th className="px-3 py-2.5">Lots</th>
                    <th className="px-3 py-2.5">Open Time</th>
                    <th className="px-3 py-2.5">Open Price</th>
                    <th className="px-3 py-2.5">Close Time</th>
                    <th className="px-3 py-2.5">Close Price</th>
                    <th className="px-3 py-2.5 text-right">Comm.</th>
                    <th className="px-3 py-2.5 text-right">Swap</th>
                    <th className="px-3 py-2.5 text-right">Net P&amp;L</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE3F0] font-mono">
                  {visibleDeals.map((d) => (
                    <tr key={d.deal_ticket} className="hover:bg-[#F5F7FB]/60">
                      <td className="px-3 py-2 font-semibold text-[#0A1633]">
                        {d.symbol ?? "—"}
                      </td>
                      <td className="px-3 py-2">{d.deal_type}</td>
                      <td className="px-3 py-2">{Number(d.volume).toFixed(2)}</td>
                      <td className="px-3 py-2 text-[#475569]">
                        {fmtDateTime(d.open_time)}
                      </td>
                      <td className="px-3 py-2">
                        {d.open_price !== null ? d.open_price : "—"}
                      </td>
                      <td className="px-3 py-2 text-[#475569]">
                        {fmtDateTime(d.close_time)}
                      </td>
                      <td className="px-3 py-2">
                        {d.close_price !== null ? d.close_price : "—"}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {fmtMoney(d.commission_usd, currency)}
                      </td>
                      <td className="px-3 py-2 text-right">
                        {fmtMoney(d.swap_usd, currency)}
                      </td>
                      <td
                        className={`px-3 py-2 text-right font-semibold ${
                          Number(d.net_pnl_usd) < 0
                            ? "text-red-700"
                            : "text-emerald-700"
                        }`}
                      >
                        {fmtMoney(d.net_pnl_usd, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#475569]">
                <span className="font-mono">
                  Page {safePage} of {totalPages}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="rounded-md border border-[#DCE3F0] bg-[#FFFFFF] px-3 py-1.5 font-medium text-[#0A1633] transition-colors hover:bg-[#F5F7FB] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() =>
                      setCurrentPage((p) => Math.min(totalPages, p + 1))
                    }
                    className="rounded-md border border-[#DCE3F0] bg-[#FFFFFF] px-3 py-1.5 font-medium text-[#0A1633] transition-colors hover:bg-[#F5F7FB] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </Section>
    </div>
  );
}
