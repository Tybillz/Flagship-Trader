"use client";

import { useState } from "react";
import Link from "next/link";
import { X, CheckCircle2 } from "lucide-react";
import { STRATEGIES, Strategy } from "@/lib/data";
import { supabase } from "@/lib/supabase/client";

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
      setErrorMsg("Please sign in through the Client Portal to connect an account.");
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
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#181a4a]">
          Managed Copytrading
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
          Algorithmic Strategies
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          Select a strategy to mirror directly in your broker account. All
          strategies operate under a 70/30 High-Water Mark profit-share
          structure.
        </p>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-3">
        {STRATEGIES.map((strategy) => (
          <div
            key={strategy.id}
            className="flex flex-col justify-between rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-6"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#181a4a]">
                  {strategy.market}
                </span>
                <span className="rounded border border-[#E5E7EB] bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700">
                  {strategy.riskProfile}
                </span>
              </div>
              <Link href={`/systems/${strategy.slug}`} className="block">
                <h2 className="mt-3 text-xl font-semibold text-slate-900 transition hover:text-[#181a4a]">
                  {strategy.name}
                </h2>
              </Link>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {strategy.description}
              </p>

              <div className="mt-6 grid grid-cols-2 gap-4 rounded-lg border border-[#E5E7EB] bg-white p-4">
                <div>
                  <p className="text-xs text-slate-500">30-Day Gain</p>
                  <p className="mt-0.5 font-mono text-base font-semibold text-emerald-700">
                    {strategy.gain30d}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Max Drawdown</p>
                  <p className="mt-0.5 font-mono text-base font-semibold text-slate-900">
                    {strategy.maxDD}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Win Rate</p>
                  <p className="mt-0.5 font-mono text-base font-semibold text-slate-900">
                    {strategy.winRate}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Min Deposit</p>
                  <p className="mt-0.5 font-mono text-base font-semibold text-slate-900">
                    {strategy.minDeposit}
                  </p>
                </div>
                {strategy.maxHardStop && (
                  <div>
                    <p className="text-xs text-slate-500">Max Hard Stop</p>
                    <p className="mt-0.5 font-mono text-base font-semibold text-slate-900">
                      {strategy.maxHardStop}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelected(strategy)}
              className="mt-6 w-full rounded-md bg-[#181a4a] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#9A6F09]"
            >
              Copy Strategy
            </button>
          </div>
        ))}
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-[#181a4a]">
                  {selected.market}
                </p>
                <h3 className="mt-1 text-lg font-semibold text-slate-900">
                  Copy {selected.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="rounded-md p-1 text-slate-400 hover:bg-[#FAFAFA] hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {errorMsg && (
              <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                {errorMsg}{" "}
                <Link href="/member-area" className="font-semibold underline">
                  Go to Portal →
                </Link>
              </div>
            )}

            {submitted ? (
              <div className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                <div className="flex items-center gap-2 font-medium">
                  <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                  Subscription Queued
                </div>
                <p className="mt-2 text-emerald-800">
                  Your {platform} account{" "}
                  <span className="font-mono font-semibold">{accountId}</span>{" "}
                  ({broker} · {riskMultiplier}x risk) is now{" "}
                  <span className="font-mono font-semibold">CONNECTING</span>.
                </p>
                <Link
                  href="/member-area"
                  className="mt-4 block w-full rounded-md bg-slate-900 px-4 py-2 text-center text-sm font-medium text-white"
                >
                  Manage in Client Portal
                </Link>
              </div>
            ) : (
              <form onSubmit={handleCopySubmit} className="mt-5 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Platform
                    </label>
                    <select
                      value={platform}
                      onChange={(e) =>
                        setPlatform(e.target.value as "MT4" | "MT5")
                      }
                      className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-[#FAFAFA] px-3 py-2 text-sm text-slate-900"
                    >
                      <option value="MT5">MT5</option>
                      <option value="MT4">MT4</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Risk Multiplier
                    </label>
                    <select
                      value={riskMultiplier}
                      onChange={(e) => setRiskMultiplier(e.target.value)}
                      className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-[#FAFAFA] px-3 py-2 font-mono text-sm text-slate-900"
                    >
                      <option value="0.5">0.5x (Conservative)</option>
                      <option value="1.0">1.0x (Standard)</option>
                      <option value="2.0">2.0x (Aggressive)</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Broker Server
                  </label>
                  <input
                    type="text"
                    name="broker_server"
                    list="broker-server-examples"
                    required
                    placeholder="e.g. HFMarketsGlobal-Live12 or Exness-MT5Real37"
                    value={broker}
                    onChange={(e) => setBroker(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-slate-900"
                  />
                  <datalist id="broker-server-examples">
                    {BROKER_EXAMPLES.map((b) => (
                      <option key={b} value={b} />
                    ))}
                  </datalist>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Enter the exact server name shown in your MT5 terminal
                    (Navigator → Accounts) or broker dashboard.
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    MT4 / MT5 Account Number
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 50294811"
                    value={accountId}
                    onChange={(e) => setAccountId(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 font-mono text-sm text-slate-900"
                  />
                </div>
                <p className="text-xs text-slate-500">
                  Minimum recommended equity:{" "}
                  <span className="font-mono font-semibold text-slate-800">
                    {selected.minDeposit}
                  </span>
                  . 70/30 High-Water Mark applies.
                </p>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-md bg-[#181a4a] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#9A6F09] disabled:opacity-60"
                >
                  {submitting ? "Connecting..." : "Confirm Copy Binding"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
