"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Shield, Wrench, Activity, CheckCircle2 } from "lucide-react";
import { supabase } from "@/lib/supabase/client";

interface BotRequest {
  id: string;
  title: string;
  platform: string;
  market_pairs: string;
  timeframe: string;
  budget_tier: string;
  status: string;
  quote_amount_ngn: number | null;
  admin_notes: string | null;
  delivery_file_url: string | null;
}

interface CopySubscription {
  id: string;
  strategy_name: string;
  platform: string;
  broker_server: string;
  account_number: string;
  risk_multiplier: number;
  status: string;
  metaapi_account_id: string | null;
}

export default function AdminDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [authState, setAuthState] = useState<"ok" | "unauth" | "forbidden">("ok");
  const [botRequests, setBotRequests] = useState<BotRequest[]>([]);
  const [copySubs, setCopySubs] = useState<CopySubscription[]>([]);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;

    if (!token) {
      setAuthState("unauth");
      setLoading(false);
      return;
    }

    const res = await fetch("/api/admin/overview", {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (res.status === 401) {
      setAuthState("unauth");
      setLoading(false);
      return;
    }
    if (res.status === 403) {
      setAuthState("forbidden");
      setLoading(false);
      return;
    }

    if (res.ok) {
      const data = await res.json();
      setBotRequests(data.botRequests ?? []);
      setCopySubs(data.copySubscriptions ?? []);
      setAuthState("ok");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const saveBotRequest = async (req: BotRequest) => {
    setSavingId(req.id);
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) return;

    const res = await fetch(`/api/admin/bot-requests/${req.id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        status: req.status,
        quote_amount_ngn: req.quote_amount_ngn,
        admin_notes: req.admin_notes,
        delivery_file_url: req.delivery_file_url,
      }),
    });

    setSavingId(null);
    if (res.ok) {
      setSavedId(req.id);
      setTimeout(() => setSavedId(null), 2500);
    }
  };

  const saveCopySub = async (sub: CopySubscription) => {
    setSavingId(sub.id);
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) return;

    const res = await fetch(`/api/admin/copy-subscriptions/${sub.id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        status: sub.status,
        metaapi_account_id: sub.metaapi_account_id,
        risk_multiplier: sub.risk_multiplier,
      }),
    });

    setSavingId(null);
    if (res.ok) {
      setSavedId(sub.id);
      setTimeout(() => setSavedId(null), 2500);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-sm text-slate-500 sm:px-6 lg:px-8">
        Loading Admin Console...
      </div>
    );
  }

  if (authState === "unauth") {
    return (
      <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
        <div className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-6 text-center">
          <Shield className="mx-auto h-8 w-8 text-[#B8860B]" />
          <h1 className="mt-3 text-xl font-semibold text-slate-900">
            Admin Sign-In Required
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Please sign in with an authorized administrator account.
          </p>
          <Link
            href="/portal"
            className="mt-5 inline-block rounded-md bg-[#B8860B] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#9A6F09]"
          >
            Sign In at Portal
          </Link>
        </div>
      </div>
    );
  }

  if (authState === "forbidden") {
    return (
      <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
          <Shield className="mx-auto h-8 w-8 text-red-700" />
          <h1 className="mt-3 text-xl font-semibold text-red-900">
            Access Denied
          </h1>
          <p className="mt-1 text-sm text-red-800">
            Your account does not have administrator permissions.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#B8860B]">
          Operations Console
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
          Admin Dashboard
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Manage custom bot quotes, engineering deliveries, and copytrading
          account activations.
        </p>
      </div>

      {/* Custom Bot Requests */}
      <section className="mt-10 rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-6">
        <div className="flex items-center gap-2">
          <Wrench className="h-5 w-5 text-[#B8860B]" />
          <h2 className="text-lg font-semibold text-slate-900">
            Custom Bot Requests ({botRequests.length})
          </h2>
        </div>

        <div className="mt-5 space-y-4">
          {botRequests.map((req) => (
            <div
              key={req.id}
              className="rounded-lg border border-[#E5E7EB] bg-white p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    {req.title}
                  </h3>
                  <p className="font-mono text-xs text-slate-500">
                    {req.platform} · {req.timeframe} · {req.market_pairs} ·{" "}
                    {req.budget_tier}
                  </p>
                </div>
                {savedId === req.id && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    Saved
                  </span>
                )}
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-4">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600">
                    Status
                  </label>
                  <select
                    value={req.status}
                    onChange={(e) =>
                      setBotRequests((prev) =>
                        prev.map((r) =>
                          r.id === req.id ? { ...r, status: e.target.value } : r
                        )
                      )
                    }
                    className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-[#FAFAFA] px-2.5 py-1.5 font-mono text-xs"
                  >
                    {[
                      "SUBMITTED",
                      "SCOPING",
                      "QUOTED",
                      "IN_DEVELOPMENT",
                      "DELIVERED",
                      "CANCELLED",
                    ].map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600">
                    Quote (NGN)
                  </label>
                  <input
                    type="number"
                    value={req.quote_amount_ngn ?? ""}
                    onChange={(e) =>
                      setBotRequests((prev) =>
                        prev.map((r) =>
                          r.id === req.id
                            ? {
                                ...r,
                                quote_amount_ngn: e.target.value
                                  ? Number(e.target.value)
                                  : null,
                              }
                            : r
                        )
                      )
                    }
                    placeholder="e.g. 250000"
                    className="mt-1 w-full rounded-md border border-[#E5E7EB] px-2.5 py-1.5 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600">
                    Delivery File URL
                  </label>
                  <input
                    type="text"
                    value={req.delivery_file_url ?? ""}
                    onChange={(e) =>
                      setBotRequests((prev) =>
                        prev.map((r) =>
                          r.id === req.id
                            ? { ...r, delivery_file_url: e.target.value }
                            : r
                        )
                      )
                    }
                    placeholder="https://..."
                    className="mt-1 w-full rounded-md border border-[#E5E7EB] px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600">
                    Admin Notes
                  </label>
                  <input
                    type="text"
                    value={req.admin_notes ?? ""}
                    onChange={(e) =>
                      setBotRequests((prev) =>
                        prev.map((r) =>
                          r.id === req.id
                            ? { ...r, admin_notes: e.target.value }
                            : r
                        )
                      )
                    }
                    placeholder="Internal or client note"
                    className="mt-1 w-full rounded-md border border-[#E5E7EB] px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>

              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  disabled={savingId === req.id}
                  onClick={() => saveBotRequest(req)}
                  className="rounded-md bg-[#B8860B] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#9A6F09] disabled:opacity-50"
                >
                  {savingId === req.id ? "Saving..." : "Save Request"}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Copytrading Subscriptions */}
      <section className="mt-10 rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-6">
        <div className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-[#B8860B]" />
          <h2 className="text-lg font-semibold text-slate-900">
            Copytrading Subscriptions ({copySubs.length})
          </h2>
        </div>

        <div className="mt-5 space-y-4">
          {copySubs.map((sub) => (
            <div
              key={sub.id}
              className="rounded-lg border border-[#E5E7EB] bg-white p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    {sub.strategy_name}
                  </h3>
                  <p className="font-mono text-xs text-slate-500">
                    {sub.platform} · {sub.account_number} · {sub.broker_server}{" "}
                    · {sub.risk_multiplier}x Risk
                  </p>
                </div>
                {savedId === sub.id && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    Saved
                  </span>
                )}
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-4">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600">
                    Status
                  </label>
                  <select
                    value={sub.status}
                    onChange={(e) =>
                      setCopySubs((prev) =>
                        prev.map((s) =>
                          s.id === sub.id ? { ...s, status: e.target.value } : s
                        )
                      )
                    }
                    className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-[#FAFAFA] px-2.5 py-1.5 font-mono text-xs"
                  >
                    {["CONNECTING", "ACTIVE", "PAUSED", "DISCONNECTED"].map(
                      (s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600">
                    VPS Terminal ID
                  </label>
                  <input
                    type="text"
                    value={sub.metaapi_account_id ?? ""}
                    onChange={(e) =>
                      setCopySubs((prev) =>
                        prev.map((s) =>
                          s.id === sub.id
                            ? { ...s, metaapi_account_id: e.target.value }
                            : s
                        )
                      )
                    }
                    placeholder="VPS Terminal ID"
                    className="mt-1 w-full rounded-md border border-[#E5E7EB] px-2.5 py-1.5 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600">
                    Risk Multiplier (0.1 - 5.0)
                  </label>
                  <input
                    type="number"
                    min={0.1}
                    max={5.0}
                    step={0.1}
                    value={sub.risk_multiplier ?? 1.0}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setCopySubs((prev) =>
                        prev.map((s) =>
                          s.id === sub.id
                            ? {
                                ...s,
                                risk_multiplier: Number.isFinite(val) ? val : 1.0,
                              }
                            : s
                        )
                      );
                    }}
                    className="mt-1 w-full rounded-md border border-[#E5E7EB] px-2.5 py-1.5 font-mono text-xs"
                  />
                </div>
                <div className="flex items-end justify-end">
                  <button
                    type="button"
                    disabled={savingId === sub.id}
                    onClick={() => saveCopySub(sub)}
                    className="rounded-md bg-[#B8860B] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#9A6F09] disabled:opacity-50"
                  >
                    {savingId === sub.id ? "Saving..." : "Save Subscription"}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
