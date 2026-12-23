"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { AUTOMATION_TIERS } from "@/lib/data";
import { supabase } from "@/lib/supabase/client";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { Button } from "@/components/ui/Button";
import { DataTable } from "@/components/ui/Table";
import { FormField, Input, Select, Textarea } from "@/components/ui/FormField";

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
      setErrorMsg(
        "Please sign in through the Member Area before submitting a request."
      );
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
    <div className="bg-[#FFFDF8] text-[#0D0F14]">
      <PageHeader
        title="Bot Studio"
        description="Turn your discretionary trading rules into a disciplined, automated MT4/MT5 Expert Advisor or custom indicator."
      />

      {/* Intake Form */}
      <Section>
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 className="text-2xl font-bold tracking-tight text-[#0D0F14]">
              Submit custom bot specification
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#525763]">
              Share your strategy parameters and track engineering progress in
              your{" "}
              <Link
                href="/member-area"
                className="font-semibold text-[#9A6F09] underline underline-offset-4 hover:text-[#0D0F14] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C59B27]"
              >
                Member Area
              </Link>
              .
            </p>

            <ol className="mt-8 space-y-5 border-l-2 border-[#C59B27] pl-5">
              {WORKFLOW_STEPS.map((w) => (
                <li key={w.step}>
                  <p className="font-mono text-xs font-semibold text-[#9A6F09]">
                    Step {w.step}
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-[#0D0F14]">
                    {w.title}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#525763]">
                    {w.desc}
                  </p>
                </li>
              ))}
            </ol>
          </div>

          <div className="lg:col-span-8">
            {errorMsg && (
              <div className="mb-6 rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
                {errorMsg}
              </div>
            )}

            {submitted ? (
              <div className="rounded-md border border-emerald-300 bg-emerald-50 p-6 text-sm text-emerald-950">
                <div className="flex items-center gap-2 font-semibold">
                  <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                  Specification Submitted
                </div>
                <p className="mt-2">
                  Your request <span className="font-semibold">{title}</span> (
                  {platform} · {timeframe}) is now{" "}
                  <span className="font-mono font-semibold">SUBMITTED</span>.{" "}
                  <Link href="/member-area" className="font-semibold underline">
                    View in Member Area →
                  </Link>
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-8">
                {/* Group 1: Project & Platform */}
                <fieldset className="space-y-4 border-t border-[#E6E0D3] pt-6">
                  <legend className="text-base font-bold text-[#0D0F14]">
                    Project &amp; platform
                  </legend>
                  <FormField label="Project title" htmlFor="bot-title">
                    <Input
                      id="bot-title"
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. V75 London Session Breakout EA"
                    />
                  </FormField>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField label="Target platform" htmlFor="bot-platform">
                      <Select
                        id="bot-platform"
                        value={platform}
                        onChange={(e) =>
                          setPlatform(e.target.value as "MT4" | "MT5" | "BOTH")
                        }
                      >
                        <option value="MT5">MetaTrader 5 (MT5)</option>
                        <option value="MT4">MetaTrader 4 (MT4)</option>
                        <option value="BOTH">Both MT4 &amp; MT5</option>
                      </Select>
                    </FormField>
                    <FormField label="Engineering tier" htmlFor="bot-tier">
                      <Select
                        id="bot-tier"
                        value={budgetTier}
                        onChange={(e) => setBudgetTier(e.target.value)}
                      >
                        <option value="Level 1">
                          Level 1 — Indicator &amp; Alert
                        </option>
                        <option value="Level 2">
                          Level 2 — Full Expert Advisor
                        </option>
                        <option value="Level 3">
                          Level 3 — Institutional Multi-Asset
                        </option>
                      </Select>
                    </FormField>
                  </div>
                </fieldset>

                {/* Group 2: Market & Rules */}
                <fieldset className="space-y-4 border-t border-[#E6E0D3] pt-6">
                  <legend className="text-base font-bold text-[#0D0F14]">
                    Market &amp; rules
                  </legend>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField
                      label="Market pairs / indices"
                      htmlFor="bot-markets"
                    >
                      <Input
                        id="bot-markets"
                        type="text"
                        required
                        value={marketPairs}
                        onChange={(e) => setMarketPairs(e.target.value)}
                        placeholder="e.g. Volatility 75, XAUUSD, EURUSD"
                      />
                    </FormField>
                    <FormField
                      label="Primary timeframe"
                      htmlFor="bot-timeframe"
                    >
                      <Input
                        id="bot-timeframe"
                        type="text"
                        required
                        value={timeframe}
                        onChange={(e) => setTimeframe(e.target.value)}
                        placeholder="e.g. M15, H1"
                        className="font-mono"
                      />
                    </FormField>
                  </div>
                  <FormField
                    label="Strategy rules & risk parameters"
                    htmlFor="bot-rules"
                  >
                    <Textarea
                      id="bot-rules"
                      rows={5}
                      required
                      value={rules}
                      onChange={(e) => setRules(e.target.value)}
                      placeholder="Describe entry triggers, stop loss, take profit, max daily drawdown, and session filters..."
                    />
                  </FormField>
                </fieldset>

                <div className="border-t border-[#E6E0D3] pt-6">
                  <Button type="submit" variant="gold" disabled={submitting}>
                    {submitting
                      ? "Submitting..."
                      : "Submit Engineering Request"}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      </Section>

      {/* Engineering Tiers Table */}
      <Section bordered={false}>
        <h2 className="text-2xl font-bold tracking-tight text-[#0D0F14]">
          Engineering tiers
        </h2>
        <div className="mt-6 divide-y divide-[#E6E0D3] border-y border-[#E6E0D3] md:hidden">
          {AUTOMATION_TIERS.map((t) => (
            <div key={t.level} className="py-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-[#9A6F09]">
                  {t.level}
                </span>
                <span className="font-mono text-sm font-bold text-[#0D0F14]">
                  {t.price}
                </span>
              </div>
              <p className="mt-1 text-base font-bold text-[#0D0F14]">{t.name}</p>
              <p className="mt-1 text-xs text-[#525763]">
                Turnaround: {t.turnaround}
              </p>
              <ul className="mt-3 space-y-1.5 text-sm text-[#525763]">
                {t.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-6 hidden md:block">
          <DataTable minWidth="640px">
            <thead>
              <tr className="border-b-2 border-[#0D0F14]">
                <th className="py-4 pr-6 font-semibold text-[#0D0F14]">Tier</th>
                <th className="py-4 pr-6 font-semibold text-[#0D0F14]">Scope</th>
                <th className="py-4 pr-6 font-semibold text-[#0D0F14]">
                  Turnaround
                </th>
                <th className="py-4 pr-6 font-semibold text-[#0D0F14]">Price</th>
                <th className="py-4 font-semibold text-[#0D0F14]">Included</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E0D3]">
              {AUTOMATION_TIERS.map((t) => (
                <tr key={t.level} className="align-top">
                  <td className="py-4 pr-6 font-mono text-xs font-semibold text-[#9A6F09]">
                    {t.level}
                  </td>
                  <td className="py-4 pr-6 font-semibold text-[#0D0F14]">
                    {t.name}
                  </td>
                  <td className="py-4 pr-6 text-[#525763]">{t.turnaround}</td>
                  <td className="py-4 pr-6 font-mono font-bold text-[#0D0F14]">
                    {t.price}
                  </td>
                  <td className="py-4">
                    <ul className="space-y-1.5 text-sm text-[#525763]">
                      {t.features.map((f) => (
                        <li key={f}>{f}</li>
                      ))}
                    </ul>
                  </td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        </div>
      </Section>
    </div>
  );
}
