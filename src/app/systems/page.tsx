"use client";

import { useState } from "react";
import Link from "next/link";
import { X, CheckCircle2, ArrowRight } from "lucide-react";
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
  const [platform, setPlatform] = useState<"MT4" | "MT5">("MT5");
  const [broker, setBroker] = useState("");
  const [accountId, setAccountId] = useState("");
  const [riskMultiplier, setRiskMultiplier] = useState("1.0");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Unable to create subscription.");
        return;
      }
      setSubmitted(true);
    } catch {
      setErrorMsg("Network error while connecting account.");
    } finally {
      setSubmitting(false);
    }
  };

  const closeModal = () => {
    setSelected(null);
    setSubmitted(false);
    setErrorMsg(null);
    setAccountId("");
  };

  return (
    <div className="bg-[#FFFDF8] text-[#0D0F14]">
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
        <div className="divide-y divide-[#E6E0D3] border-y border-[#E6E0D3] md:hidden">
          {STRATEGIES.map((strategy) => (
            <div key={strategy.id} className="py-6">
              <Link
                href={`/systems/${strategy.slug}`}
                className="text-lg font-bold text-[#0D0F14] underline-offset-4 hover:text-[#9A6F09] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C59B27]"
              >
                {strategy.name}
              </Link>
              <p className="mt-2 text-sm leading-relaxed text-[#525763]">
                {strategy.description}
              </p>

              <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
                <div>
                  <dt className="text-[#525763]">Market</dt>
                  <dd className="mt-0.5 font-mono text-[#0D0F14]">
                    {strategy.market}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#525763]">Risk profile</dt>
                  <dd className="mt-0.5 font-medium text-[#9A6F09]">
                    {strategy.riskProfile}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#525763]">30-Day gain</dt>
                  <dd className="mt-0.5 font-mono font-semibold text-[#0D0F14]">
                    {strategy.gain30d}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#525763]">Max DD</dt>
                  <dd className="mt-0.5 font-mono text-[#0D0F14]">
                    {strategy.maxDD}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#525763]">Win rate</dt>
                  <dd className="mt-0.5 font-mono text-[#0D0F14]">
                    {strategy.winRate}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#525763]">Min deposit</dt>
                  <dd className="mt-0.5 font-mono text-[#0D0F14]">
                    {strategy.minDeposit}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#525763]">Max hard stop</dt>
                  <dd className="mt-0.5 font-mono text-[#0D0F14]">
                    {strategy.maxHardStop ?? "—"}
                  </dd>
                </div>
              </dl>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  variant="obsidian"
                  className="px-4 py-2 text-xs"
                  onClick={() => setSelected(strategy)}
                >
                  Copy Strategy
                </Button>
                <Link
                  href={`/systems/${strategy.slug}`}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#9A6F09] hover:text-[#0D0F14] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C59B27]"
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
            <tr className="border-b-2 border-[#0D0F14] text-sm">
              <th className="py-4 pr-6 font-semibold text-[#0D0F14]">Strategy</th>
              <th className="py-4 pr-6 font-semibold text-[#0D0F14]">Market</th>
              <th className="py-4 pr-6 font-semibold text-[#0D0F14]">Risk profile</th>
              <th className="py-4 pr-6 font-semibold text-[#0D0F14]">30-Day gain</th>
              <th className="py-4 pr-6 font-semibold text-[#0D0F14]">Max DD</th>
              <th className="py-4 pr-6 font-semibold text-[#0D0F14]">Win rate</th>
              <th className="py-4 pr-6 font-semibold text-[#0D0F14]">Min deposit</th>
              <th className="py-4 pr-6 font-semibold text-[#0D0F14]">Max hard stop</th>
              <th className="py-4 text-right font-semibold text-[#0D0F14]">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E6E0D3]">
            {STRATEGIES.map((strategy) => (
              <tr key={strategy.id} className="align-top">
                <td className="py-5 pr-6">
                  <Link
                    href={`/systems/${strategy.slug}`}
                    className="font-semibold text-[#0D0F14] underline-offset-4 hover:text-[#9A6F09] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C59B27]"
                  >
                    {strategy.name}
                  </Link>
                  <p className="mt-1 max-w-xs text-xs leading-relaxed text-[#525763]">
                    {strategy.description}
                  </p>
                </td>
                <td className="py-5 pr-6 font-mono text-xs text-[#0D0F14]">
                  {strategy.market}
                </td>
                <td className="py-5 pr-6 text-sm font-medium text-[#9A6F09]">
                  {strategy.riskProfile}
                </td>
                <td className="py-5 pr-6 font-mono text-sm font-semibold text-[#0D0F14]">
                  {strategy.gain30d}
                </td>
                <td className="py-5 pr-6 font-mono text-sm text-[#0D0F14]">
                  {strategy.maxDD}
                </td>
                <td className="py-5 pr-6 font-mono text-sm text-[#0D0F14]">
                  {strategy.winRate}
                </td>
                <td className="py-5 pr-6 font-mono text-sm text-[#0D0F14]">
                  {strategy.minDeposit}
                </td>
                <td className="py-5 pr-6 font-mono text-sm text-[#0D0F14]">
                  {strategy.maxHardStop ?? "—"}
                </td>
                <td className="py-5 text-right">
                  <div className="flex flex-col items-end gap-2">
                    <Button
                      type="button"
                      variant="obsidian"
                      className="px-3.5 py-2 text-xs whitespace-nowrap"
                      onClick={() => setSelected(strategy)}
                    >
                      Copy Strategy
                    </Button>
                    <Link
                      href={`/systems/${strategy.slug}`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#9A6F09] hover:text-[#0D0F14] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C59B27]"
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

        <p className="mt-6 text-xs text-[#525763]">
          Listed figures reflect the strategy specifications configured in
          Flagshiptrader. Trading leveraged derivatives involves risk; past
          performance does not guarantee future results.
        </p>
      </Section>

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0F14]/70 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="copy-modal-title"
        >
          <div className="w-full max-w-md rounded-lg border border-[#E6E0D3] bg-[#FFFDF8] p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#9A6F09]">
                  {selected.market}
                </p>
                <h2
                  id="copy-modal-title"
                  className="mt-1 text-xl font-bold text-[#0D0F14]"
                >
                  Copy {selected.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close modal"
                className="rounded-md p-1.5 text-[#525763] hover:bg-[#F5F0E4] hover:text-[#0D0F14] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C59B27]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {errorMsg && (
              <div className="mt-4 rounded-md border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-900">
                {errorMsg}{" "}
                <Link href="/member-area" className="font-semibold underline">
                  Go to Portal →
                </Link>
              </div>
            )}

            {submitted ? (
              <div className="mt-6 rounded-md border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-950">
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
              <form onSubmit={handleCopySubmit} className="mt-5 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormField label="Platform" htmlFor="copy-platform">
                    <Select
                      id="copy-platform"
                      value={platform}
                      onChange={(e) =>
                        setPlatform(e.target.value as "MT4" | "MT5")
                      }
                    >
                      <option value="MT5">MT5</option>
                      <option value="MT4">MT4</option>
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

                <FormField label="MT4 / MT5 account number" htmlFor="copy-account">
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

                <p className="text-xs text-[#525763]">
                  Minimum recommended equity:{" "}
                  <span className="font-mono font-semibold text-[#0D0F14]">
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
      )}
    </div>
  );
}
