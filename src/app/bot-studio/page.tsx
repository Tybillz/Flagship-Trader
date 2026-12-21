"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { AUTOMATION_TIERS } from "@/lib/data";
import { supabase } from "@/lib/supabase/client";

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Strategy Specification",
    desc: "Submit your entry, exit, risk, and session rules.",
  },
  {
    step: "02",
    title: "Quantitative Architecture",
    desc: "We map edge-cases, spread guards, and drawdown locks.",
  },
  {
    step: "03",
    title: "MQL4 / MQL5 Engineering",
    desc: "Clean, low-latency code compiled and stress-tested.",
  },
  {
    step: "04",
    title: "Delivery & License Binding",
    desc: "Receive your compiled binary, guide, and portal license.",
  },
];

export default function AutomationLabPage() {
  const [title, setTitle] = useState("");
  const [platform, setPlatform] = useState<"MT4" | "MT5" | "BOTH">("MT5");
  const [marketPairs, setMarketPairs] = useState("");
  const [timeframe, setTimeframe] = useState("M15");
  const [budgetTier, setBudgetTier] = useState("Level 2");
  const [rules, setRules] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);

    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;

    if (!token) {
      setSubmitting(false);
      setErrorMsg("Please sign in through the Client Portal before submitting a request.");
      return;
    }

    try {
      const res = await fetch("/api/custom-bot-requests", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title,
          platform,
          market_pairs: marketPairs,
          timeframe,
          strategy_rules: rules,
          budget_tier: budgetTier,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Unable to submit request.");
        return;
      }
      setSubmitted(true);
    } catch {
      setErrorMsg("Network error while submitting request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#181a4a]">
          Custom Bot Engineering
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
          Automation Lab
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          Turn your discretionary trading rules into a disciplined, automated
          MT4/MT5 Expert Advisor or custom indicator.
        </p>
      </div>

      {/* 4-Step Workflow */}
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {WORKFLOW_STEPS.map((w) => (
          <div
            key={w.step}
            className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-5"
          >
            <span className="font-mono text-xs font-semibold text-[#181a4a]">
              STEP {w.step}
            </span>
            <h2 className="mt-2 text-base font-semibold text-slate-900">
              {w.title}
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">{w.desc}</p>
          </div>
        ))}
      </div>

      {/* Tiers */}
      <div className="mt-14 grid gap-6 lg:grid-cols-3">
        {AUTOMATION_TIERS.map((t) => (
          <div
            key={t.level}
            className="flex flex-col justify-between rounded-xl border border-[#E5E7EB] bg-white p-6"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-[#181a4a]">
                  {t.level}
                </span>
                <span className="text-xs text-slate-500">{t.turnaround}</span>
              </div>
              <h3 className="mt-2 text-lg font-semibold text-slate-900">
                {t.name}
              </h3>
              <p className="mt-2 font-mono text-2xl font-semibold text-slate-900">
                {t.price}
              </p>
              <ul className="mt-4 space-y-2 text-sm text-slate-600">
                {t.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#181a4a]" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>

      {/* Intake Form */}
      <div className="mt-14 rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-6 sm:p-8">
        <h2 className="text-xl font-semibold text-slate-900">
          Submit Custom Bot Specification
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Share your strategy parameters and track engineering progress in your{" "}
          <Link href="/member-area" className="font-medium text-[#181a4a] underline">
            Client Portal
          </Link>
          .
        </p>

        {errorMsg && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {errorMsg}
          </div>
        )}

        {submitted ? (
          <div className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-5 w-5 text-emerald-700" />
              Specification Submitted
            </div>
            <p className="mt-1">
              Your request <span className="font-semibold">{title}</span> (
              {platform} · {timeframe}) is now{" "}
              <span className="font-mono font-semibold">SUBMITTED</span>.{" "}
              <Link href="/member-area" className="underline">
                View in Client Portal →
              </Link>
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">
                Project Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. V75 London Session Breakout EA"
                className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Target Platform
              </label>
              <select
                value={platform}
                onChange={(e) =>
                  setPlatform(e.target.value as "MT4" | "MT5" | "BOTH")
                }
                className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-sm"
              >
                <option value="MT5">MetaTrader 5 (MT5)</option>
                <option value="MT4">MetaTrader 4 (MT4)</option>
                <option value="BOTH">Both MT4 &amp; MT5</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Engineering Tier
              </label>
              <select
                value={budgetTier}
                onChange={(e) => setBudgetTier(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-sm"
              >
                <option value="Level 1">Level 1 — Indicator &amp; Alert</option>
                <option value="Level 2">Level 2 — Full Expert Advisor</option>
                <option value="Level 3">
                  Level 3 — Institutional Multi-Asset
                </option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Market Pairs / Indices
              </label>
              <input
                type="text"
                required
                value={marketPairs}
                onChange={(e) => setMarketPairs(e.target.value)}
                placeholder="e.g. Volatility 75, XAUUSD, EURUSD"
                className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Primary Timeframe
              </label>
              <input
                type="text"
                required
                value={timeframe}
                onChange={(e) => setTimeframe(e.target.value)}
                placeholder="e.g. M15, H1"
                className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 font-mono text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">
                Strategy Rules &amp; Risk Parameters
              </label>
              <textarea
                rows={4}
                required
                value={rules}
                onChange={(e) => setRules(e.target.value)}
                placeholder="Describe entry triggers, stop loss, take profit, max daily drawdown, and session filters..."
                className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={submitting}
                className="rounded-md bg-[#181a4a] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#9A6F09] disabled:opacity-60"
              >
                {submitting ? "Submitting..." : "Submit Engineering Request"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
