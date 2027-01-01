"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { X, CheckCircle2, ArrowRight, Users } from "lucide-react";
import { STRATEGIES, Strategy } from "@/lib/data";
import { supabase } from "@/lib/supabase/client";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { Button, ButtonLink } from "@/components/ui/Button";
import { DataTable } from "@/components/ui/Table";
import { FormField, Input, Select } from "@/components/ui/FormField";

const BROKER_EXAMPLES = [
  "Deriv-Demo",
  "Deriv-Server",
  "HFMarketsGlobal-Live1",
  "HFMarketsSC-Live1",
  "Exness-MT5Real8",
  "Exness-MT5Trial9",
  "ICMarketsSC-MT5",
  "XMGlobal-MT5",
  "Pepperstone-MT5",
];

export default function StrategiesPage() {
  const [selected, setSelected] = useState<Strategy | null>(null);
  const [platform, setPlatform] = useState<"MT5">("MT5");
  const [broker, setBroker] = useState("");
  const [accountId, setAccountId] = useState("");
  const [tradingPassword, setTradingPassword] = useState("");
  const [passwordConsent, setPasswordConsent] = useState(false);
  const [hfmCreditClaimed, setHfmCreditClaimed] = useState(false);
  const [riskMultiplier, setRiskMultiplier] = useState("1.0");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copierCounts, setCopierCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    let active = true;
    supabase
      .from("strategies")
      .select("id, copier_count")
      .then(({ data }) => {
        if (!active || !data) return;
        const next: Record<string, number> = {};
        for (const row of data) {
          const n = Number(row.copier_count);
          next[String(row.id)] = Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
        }
        setCopierCounts(next);
      });
    return () => {
      active = false;
    };
  }, []);

  const formatCopiers = (count: number) =>
    count === 1 ? "1 copier" : `${count} copiers`;

  useEffect(() => {
    if (!selected) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [selected]);

  const handleCopySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;

    setSubmitting(true);
    setErrorMsg(null);

    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;

    if (!token) {
      setSubmitting(false);
      setErrorMsg("Please sign in through the Member Area to connect an account.");
      return;
    }

    try {
      const res = await fetch("/api/copytrading/subscribe", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          strategy_id: selected.id,
          strategy_name: selected.name,
          platform,
          broker_server: broker.trim(),
          account_number: accountId,
          risk_multiplier: Number(riskMultiplier),
          trading_password: tradingPassword,
          password_consent: passwordConsent,
          hfm_credit_claimed: hfmCreditClaimed,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Unable to create subscription.");
        return;
      }
      setTradingPassword("");
      setPasswordConsent(false);
      setSubmitted(true);
    } catch {
      setErrorMsg("Network error while connecting account.");
    } finally {
      setSubmitting(false);
    }
  };

  const closeModal = () => {
    setSelected(null);
    setHfmCreditClaimed(false);
    setSubmitted(false);
    setErrorMsg(null);
    setAccountId("");
    setTradingPassword("");
    setPasswordConsent(false);
  };

  return (
    <div className="bg-[#FFFFFF] text-[#0A1633]">
      <PageHeader
        title="Algorithmic systems"
        description="Compare strategies side by side and select one to mirror directly in your broker account. All strategies operate under a 70/30 High-Water Mark profit-share structure."
        actions={
          <ButtonLink href="/pricing" variant="outlineDark">
            View fee structure
          </ButtonLink>
        }
      />

      <Section>
        {/* Mobile stacked blocks (< 768px) */}
        <div className="divide-y divide-[#DCE3F0] border-y border-[#DCE3F0] md:hidden">
          {STRATEGIES.map((strategy) => (
            <div key={strategy.id} className="py-6">
              <Link
                href={`/systems/${strategy.slug}`}
                className="text-lg font-bold text-[#0A1633] underline-offset-4 hover:text-[#1644C4] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5BFF]"
              >
                {strategy.name}
              </Link>
              <div className="mt-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#1F5BFF] to-[#7C3AED] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-white">
                  <Users className="h-3 w-3 shrink-0" aria-hidden="true" />
                  {formatCopiers(copierCounts[strategy.id] ?? 0)}
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                {strategy.description}
              </p>

              <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
                <div>
                  <dt className="text-[#475569]">Market</dt>
                  <dd className="mt-0.5 font-mono text-[#0A1633]">
                    {strategy.market}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#475569]">Risk profile</dt>
                  <dd className="mt-0.5 font-medium text-[#1644C4]">
                    {strategy.riskProfile}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#475569]">30-Day gain</dt>
                  <dd className="mt-0.5 font-mono font-semibold text-[#0A1633]">
                    {strategy.gain30d}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#475569]">Max DD</dt>
                  <dd className="mt-0.5 font-mono text-[#0A1633]">
                    {strategy.maxDD}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#475569]">Win rate</dt>
                  <dd className="mt-0.5 font-mono text-[#0A1633]">
                    {strategy.winRate}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#475569]">Min deposit</dt>
                  <dd className="mt-0.5 font-mono text-[#0A1633]">
                    {strategy.minDeposit}
                  </dd>
                </div>
              </dl>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                {strategy.id === "gold-capital-shield" ? (
                  <span className="inline-flex items-center rounded-md border border-[#CBD5E1] bg-[#F1F5F9] px-4 py-2 text-xs font-semibold text-[#475569]">
                    Not yet trading
                  </span>
                ) : (
                  <Button
                    type="button"
                    variant="obsidian"
                    className="px-4 py-2 text-xs"
                    onClick={() => setSelected(strategy)}
                  >
                    Copy Strategy
                  </Button>
                )}
                <Link
                  href={`/systems/${strategy.slug}`}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#1644C4] hover:text-[#0A1633] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5BFF]"
                >
                  Details
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop table (>= 768px) */}
        <div className="hidden md:block">
        <DataTable minWidth="760px">
          <thead>
            <tr className="border-b-2 border-[#0A1633] text-sm">
              <th className="py-4 pr-6 font-semibold text-[#0A1633]">Strategy</th>
              <th className="py-4 pr-6 font-semibold text-[#0A1633]">Market</th>
              <th className="py-4 pr-6 font-semibold text-[#0A1633]">Risk profile</th>
              <th className="py-4 pr-6 font-semibold text-[#0A1633]">30-Day gain</th>
              <th className="py-4 pr-6 font-semibold text-[#0A1633]">Max DD</th>
              <th className="py-4 pr-6 font-semibold text-[#0A1633]">Win rate</th>
              <th className="py-4 pr-6 font-semibold text-[#0A1633]">Min deposit</th>
              <th className="py-4 text-right font-semibold text-[#0A1633]">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#DCE3F0]">
            {STRATEGIES.map((strategy) => (
              <tr key={strategy.id} className="align-top">
                <td className="py-5 pr-6">
                  <Link
                    href={`/systems/${strategy.slug}`}
                    className="font-semibold text-[#0A1633] underline-offset-4 hover:text-[#1644C4] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5BFF]"
                  >
                    {strategy.name}
                  </Link>
                  <div className="mt-1">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#1F5BFF] to-[#7C3AED] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-white">
                      <Users className="h-3 w-3 shrink-0" aria-hidden="true" />
                      {formatCopiers(copierCounts[strategy.id] ?? 0)}
                    </span>
                  </div>
                  <p className="mt-1 max-w-xs text-xs leading-relaxed text-[#475569]">
                    {strategy.description}
                  </p>
                </td>
                <td className="py-5 pr-6 font-mono text-xs text-[#0A1633]">
                  {strategy.market}
                </td>
                <td className="py-5 pr-6 text-sm font-medium text-[#1644C4]">
                  {strategy.riskProfile}
                </td>
                <td className="py-5 pr-6 font-mono text-sm font-semibold text-[#0A1633]">
                  {strategy.gain30d}
                </td>
                <td className="py-5 pr-6 font-mono text-sm text-[#0A1633]">
                  {strategy.maxDD}
                </td>
                <td className="py-5 pr-6 font-mono text-sm text-[#0A1633]">
                  {strategy.winRate}
                </td>
                <td className="py-5 pr-6 font-mono text-sm text-[#0A1633]">
                  {strategy.minDeposit}
                </td>
                <td className="py-5 text-right">
                  <div className="flex flex-col items-end gap-2">
                    {strategy.id === "gold-capital-shield" ? (
                      <span className="inline-flex items-center rounded-md border border-[#CBD5E1] bg-[#F1F5F9] px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-[#475569]">
                        Not yet trading
                      </span>
                    ) : (
                      <Button
                        type="button"
                        variant="obsidian"
                        className="px-3.5 py-2 text-xs whitespace-nowrap"
                        onClick={() => setSelected(strategy)}
                      >
                        Copy Strategy
                      </Button>
                    )}
                    <Link
                      href={`/systems/${strategy.slug}`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#1644C4] hover:text-[#0A1633] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5BFF]"
                    >
                      Details
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </DataTable>
        </div>

        <p className="mt-6 text-xs text-[#475569]">
          Listed figures reflect the strategy specifications configured in
          Flagshiptrader. Trading leveraged derivatives involves risk; past
          performance does not guarantee future results.
        </p>
      </Section>

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A1633]/70 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="copy-modal-title"
        >
          <div className="flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-lg border border-[#DCE3F0] bg-[#FFFFFF] shadow-xl">
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[#DCE3F0] px-6 py-4">
              <div>
                <p className="text-xs font-medium text-[#1644C4]">
                  {selected.market}
                </p>
                <h2
                  id="copy-modal-title"
                  className="mt-1 text-xl font-bold text-[#0A1633]"
                >
                  Copy {selected.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close modal"
                className="rounded-md p-1.5 text-[#475569] hover:bg-[#F5F7FB] hover:text-[#0A1633] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5BFF]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
            {errorMsg && (
              <div className="mb-4 rounded-md border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-900">
                {errorMsg}{" "}
                <Link href="/member-area" className="font-semibold underline">
                  Go to Portal →
                </Link>
              </div>
            )}

            {submitted ? (
              <div className="mt-2 rounded-md border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-950">
                <div className="flex items-center gap-2 font-semibold">
                  <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                  Subscription Queued
                </div>
                <p className="mt-2 text-emerald-900">
                  Your {platform} account{" "}
                  <span className="font-mono font-semibold">{accountId}</span>{" "}
                  ({broker} · {riskMultiplier}x risk) is now{" "}
                  <span className="font-mono font-semibold">CONNECTING</span>.
                </p>
                <ButtonLink
                  href="/member-area"
                  variant="obsidian"
                  className="mt-4 w-full"
                >
                  Manage in Member Area
                </ButtonLink>
              </div>
            ) : (
              <form onSubmit={handleCopySubmit} className="space-y-3.5">
                <div className="rounded-lg border border-[#DCE3F0] bg-[#F5F7FB] px-3 py-2 text-xs leading-snug text-[#334155]">
                  <p>
                    {selected.id === "gold-momentum-engine"
                      ? "Recommended: HFM Pro ECN account. Using the same broker helps your trades match ours more closely. Results can still differ."
                      : "Recommended broker: HFM. Using the same broker helps your trades match ours more closely. Results can still differ."}{" "}
                    Open your HFM account with our link and get $10 wallet credit
                    toward profit-share fees. Once per client, added after we
                    confirm your account and copying starts. Credit cannot be
                    withdrawn.
                  </p>
                  <a
                    href="https://www.hfm.com/sv/en/?refid=357521"
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    className="mt-2 inline-flex items-center justify-center rounded-md bg-[#0A1633] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#162752] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5BFF]"
                  >
                    Open an HFM account
                  </a>
                  <p className="mt-1 text-[11px] text-[#64748B]">
                    We may earn a commission from HFM if you use this link.
                  </p>
                </div>
                <label className="flex items-start gap-2.5 rounded-md border border-[#DCE3F0] bg-[#FFFFFF] px-3 py-2 text-xs text-[#334155]">
                  <input
                    type="checkbox"
                    checked={hfmCreditClaimed}
                    onChange={(e) => setHfmCreditClaimed(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#CBD5E1]"
                  />
                  <span>I opened this HFM account using your link.</span>
                </label>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormField label="Platform" htmlFor="copy-platform">
                    <Select
                      id="copy-platform"
                      value={platform}
                      onChange={(e) =>
                        setPlatform(e.target.value as "MT5")
                      }
                    >
                      <option value="MT5">MT5</option>
                    </Select>
                  </FormField>
                  <FormField label="Risk multiplier" htmlFor="copy-risk">
                    <Select
                      id="copy-risk"
                      value={riskMultiplier}
                      onChange={(e) => setRiskMultiplier(e.target.value)}
                      className="font-mono"
                    >
                      <option value="0.5">0.5x (Conservative)</option>
                      <option value="1.0">1.0x (Standard)</option>
                      <option value="2.0">2.0x (Aggressive)</option>
                    </Select>
                  </FormField>
                </div>

                <FormField
                  label="Broker server"
                  htmlFor="copy-broker"
                  helper="Enter the exact server name shown in your MT5 terminal (Navigator → Accounts) or broker dashboard."
                >
                  <Input
                    id="copy-broker"
                    type="text"
                    name="broker_server"
                    list="broker-server-examples"
                    required
                    placeholder="e.g. HFMarketsGlobal-Live12 or Exness-MT5Real37"
                    value={broker}
                    onChange={(e) => setBroker(e.target.value)}
                  />
                  <datalist id="broker-server-examples">
                    {BROKER_EXAMPLES.map((b) => (
                      <option key={b} value={b} />
                    ))}
                  </datalist>
                </FormField>

                <FormField label="MT5 account number" htmlFor="copy-account">
                  <Input
                    id="copy-account"
                    type="text"
                    required
                    placeholder="e.g. 50294811"
                    value={accountId}
                    onChange={(e) => setAccountId(e.target.value)}
                    className="font-mono"
                  />
                </FormField>

                <FormField
                  label="MT5 master (trading) password"
                  htmlFor="copy-trading-password"
                  helper="Encrypted on our server with AES-256-GCM. Never share your broker portal password."
                >
                  <Input
                    id="copy-trading-password"
                    type="password"
                    autoComplete="new-password"
                    required
                    placeholder="Enter MT5 trading password"
                    value={tradingPassword}
                    onChange={(e) => setTradingPassword(e.target.value)}
                  />
                </FormField>

                <label className="flex items-start gap-2.5 rounded-md border border-[#DCE3F0] bg-[#F5F7FB] p-3 text-xs leading-relaxed text-[#334155]">
                  <input
                    type="checkbox"
                    required
                    checked={passwordConsent}
                    onChange={(e) => setPasswordConsent(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#CBD5E1]"
                  />
                  <span>
                    I understand this MT5 master (trading) password allows trade
                    execution on my trading account. I confirm this is not my
                    broker portal password (which must never be shared).
                  </span>
                </label>

                <p className="text-xs text-[#475569]">
                  Minimum recommended equity:{" "}
                  <span className="font-mono font-semibold text-[#0A1633]">
                    {selected.minDeposit}
                  </span>
                  . 70/30 High-Water Mark applies.
                </p>

                <Button
                  type="submit"
                  variant="gold"
                  disabled={submitting}
                  className="w-full"
                >
                  {submitting ? "Connecting..." : "Confirm Copy Binding"}
                </Button>
              </form>
            )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
