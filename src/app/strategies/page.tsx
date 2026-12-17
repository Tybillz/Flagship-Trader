"use client";

import { useState } from "react";
import { X, CheckCircle2 } from "lucide-react";
import { STRATEGIES, Strategy } from "@/lib/data";

export default function StrategiesPage() {
  const [selected, setSelected] = useState<Strategy | null>(null);
  const [broker, setBroker] = useState("Deriv MT5");
  const [accountId, setAccountId] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleCopySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  const closeModal = () => {
    setSelected(null);
    setSubmitted(false);
    setAccountId("");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#B8860B]">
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
                <span className="text-xs font-medium text-[#B8860B]">
                  {strategy.market}
                </span>
                <span className="rounded border border-[#E5E7EB] bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700">
                  {strategy.riskProfile}
                </span>
              </div>
              <h2 className="mt-3 text-xl font-semibold text-slate-900">
                {strategy.name}
              </h2>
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
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelected(strategy)}
              className="mt-6 w-full rounded-md bg-[#B8860B] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#9A6F09]"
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
                <p className="text-xs font-medium text-[#B8860B]">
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

            {submitted ? (
              <div className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                <div className="flex items-center gap-2 font-medium">
                  <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                  Copy Request Queued
                </div>
                <p className="mt-2 text-emerald-800">
                  Your MT5 account{" "}
                  <span className="font-mono font-semibold">{accountId}</span>{" "}
                  ({broker}) is queued for{" "}
                  <span className="font-semibold">{selected.name}</span>.
                  Manage active bindings in your Client Portal.
                </p>
                <button
                  type="button"
                  onClick={closeModal}
                  className="mt-4 w-full rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleCopySubmit} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Broker Server
                  </label>
                  <select
                    value={broker}
                    onChange={(e) => setBroker(e.target.value)}
                    className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-[#FAFAFA] px-3 py-2 text-sm text-slate-900"
                  >
                    <option>Deriv MT5</option>
                    <option>IC Markets Raw</option>
                    <option>Exness Pro</option>
                  </select>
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
                  className="w-full rounded-md bg-[#B8860B] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#9A6F09]"
                >
                  Confirm Copy Binding
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
