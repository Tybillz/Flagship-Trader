"use client";

import { useState } from "react";
import { KeyRound, Link2, Activity, Wrench } from "lucide-react";

const INITIAL_LICENSES = [
  {
    key: "FT-V75-9941-882A",
    product: "V75 Institutional Scalper EA",
    type: "Lifetime",
    boundAccount: "50294811 (Deriv MT5)",
    status: "Active",
  },
  {
    key: "FT-SPK-4410-109C",
    product: "Crash & Boom Spike Detector Pro",
    type: "Monthly",
    boundAccount: "Unbound",
    status: "Pending Binding",
  },
];

export default function PortalPage() {
  const [licenses, setLicenses] = useState(INITIAL_LICENSES);
  const [bindingInput, setBindingInput] = useState("");
  const [selectedKey, setSelectedKey] = useState(INITIAL_LICENSES[1].key);

  const handleBind = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bindingInput.trim()) return;
    setLicenses((prev) =>
      prev.map((l) =>
        l.key === selectedKey
          ? { ...l, boundAccount: bindingInput.trim(), status: "Active" }
          : l
      )
    );
    setBindingInput("");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#B8860B]">
          Client Workspace
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
          Client Portal
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          Manage your active software licenses, MT4/MT5 account bindings,
          copytrading allocations, and custom bot engineering requests.
        </p>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-3">
        {/* Active Licenses */}
        <div className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-6 lg:col-span-2">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-[#B8860B]" />
            <h2 className="text-lg font-semibold text-slate-900">
              Active Licenses
            </h2>
          </div>

          <div className="mt-4 space-y-3">
            {licenses.map((lic) => (
              <div
                key={lic.key}
                className="flex flex-col justify-between gap-3 rounded-lg border border-[#E5E7EB] bg-white p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="font-mono text-sm font-semibold text-slate-900">
                    {lic.key}
                  </p>
                  <p className="text-sm text-slate-700">{lic.product}</p>
                  <p className="mt-0.5 font-mono text-xs text-slate-500">
                    Account: {lic.boundAccount}
                  </p>
                </div>
                <span
                  className={`inline-flex w-fit rounded-full px-2.5 py-1 text-xs font-medium ${
                    lic.status === "Active"
                      ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                      : "bg-amber-50 text-[#B8860B] ring-1 ring-[#D4AF37]/40"
                  }`}
                >
                  {lic.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* MT4/MT5 Account Binding */}
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-6">
          <div className="flex items-center gap-2">
            <Link2 className="h-5 w-5 text-[#B8860B]" />
            <h2 className="text-lg font-semibold text-slate-900">
              MT4 / MT5 Binding
            </h2>
          </div>
          <form onSubmit={handleBind} className="mt-4 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Select License Key
              </label>
              <select
                value={selectedKey}
                onChange={(e) => setSelectedKey(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-[#FAFAFA] px-3 py-2 font-mono text-xs text-slate-900"
              >
                {licenses.map((l) => (
                  <option key={l.key} value={l.key}>
                    {l.key}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                MT4 / MT5 Account &amp; Broker
              </label>
              <input
                type="text"
                required
                placeholder="e.g. 61029384 (Deriv MT5)"
                value={bindingInput}
                onChange={(e) => setBindingInput(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 font-mono text-xs text-slate-900"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-md bg-[#B8860B] px-4 py-2 text-sm font-medium text-white hover:bg-[#9A6F09]"
            >
              Bind Account
            </button>
          </form>
        </div>

        {/* Copytrading Accounts */}
        <div className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-6 lg:col-span-2">
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-[#B8860B]" />
            <h2 className="text-lg font-semibold text-slate-900">
              Copytrading Accounts
            </h2>
          </div>
          <div className="mt-4 rounded-lg border border-[#E5E7EB] bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  VolHunter 75 Alpha
                </p>
                <p className="font-mono text-xs text-slate-500">
                  Account: 50294811 · Deriv MT5
                </p>
              </div>
              <div className="text-right">
                <p className="font-mono text-sm font-semibold text-emerald-700">
                  +18.4% (30D)
                </p>
                <p className="font-mono text-xs text-slate-500">
                  HWM: $5,920.00
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Custom Bot Request Tracker */}
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-6">
          <div className="flex items-center gap-2">
            <Wrench className="h-5 w-5 text-[#B8860B]" />
            <h2 className="text-lg font-semibold text-slate-900">
              Custom Bot Tracker
            </h2>
          </div>
          <div className="mt-4 rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] p-4">
            <p className="font-mono text-xs text-[#B8860B]">REQ-2026-041</p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              Level 2 — V75 Session Breakout EA
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Status: Quantitative Architecture Review
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
