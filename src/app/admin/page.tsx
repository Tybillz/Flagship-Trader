"use client";

import { useEffect, useState, useCallback } from "react";
import { RevealCredentialButton } from "@/components/RevealCredentialModal";
import { AdminVerificationControls } from "@/components/AdminVerificationControls";
import { AdminWalletPanel } from "@/components/AdminWalletPanel";
import {
  AdminReporterKeyButtons,
  AdminHwmDraftsPanel,
} from "@/components/AdminReporterAndDrafts";
import Link from "next/link";
import { Shield, Wrench, Activity, CheckCircle2 } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import {
  InactivityGuard,
  isInactivityExpired,
  clearInactivityTimer,
} from "@/components/InactivityGuard";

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
  user_id?: string | null;
  client_email?: string | null;
  strategy_name: string;
  platform: string;
  broker_server: string;
  account_number: string;
  risk_multiplier: number;
  credit_buffer_usd?: number | null;
  status: string;
  verification_status?: string | null;
  rejection_reason?: string | null;
  password_reset_allowed?: boolean | null;
  pause_reason?: string | null;
  hfm_credit_claimed?: boolean | null;
  hfm_credit_marked_at?: string | null;
  metaapi_account_id: string | null;
}

interface PendingPayment {
  id: string;
  reference: string;
  provider: string;
  payment_type?: string;
  subscription_id: string | null;
  email: string | null;
  amount_usd: number;
  amount_ngn: number | null;
  status: string;
  tx_hash?: string | null;
  metadata?: Record<string, unknown> | null;
  created_at: string;
}

const COPY_STATUS_FILTERS = [
  "ALL",
  "CONNECTING",
  "ACTIVE",
  "PAUSED",
  "DISCONNECTED",
] as const;

const STATUS_BADGE_STYLES: Record<string, string> = {
  CONNECTING: "bg-amber-50 text-amber-800 ring-amber-200",
  ACTIVE: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  PAUSED: "bg-red-50 text-red-700 ring-red-200",
  DISCONNECTED: "bg-slate-100 text-slate-600 ring-slate-200",
};

export default function AdminDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [authState, setAuthState] = useState<"ok" | "unauth" | "forbidden">("ok");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [botRequests, setBotRequests] = useState<BotRequest[]>([]);
  const [copySubs, setCopySubs] = useState<CopySubscription[]>([]);
  const [pendingPayments, setPendingPayments] = useState<PendingPayment[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [approvingRef, setApprovingRef] = useState<string | null>(null);
  const [rejectingRef, setRejectingRef] = useState<string | null>(null);

  const clearAdminData = useCallback(() => {
    setBotRequests([]);
    setCopySubs([]);
    setPendingPayments([]);
    setAuthState("unauth");
  }, []);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;

    if (!token) {
      setAuthState("unauth");
      setLoading(false);
      return;
    }

    if (isInactivityExpired()) {
      clearInactivityTimer();
      await supabase.auth.signOut({ scope: "local" });
      setAuthState("unauth");
      setLoading(false);
      window.location.href = "/member-area?reason=inactivity";
      return;
    }

    const res = await fetch("/api/admin/overview", {
      cache: "no-store",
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
      setPendingPayments(data.pendingPayments ?? []);
      setAuthState("ok");
    } else {
      const errBody = await res.json().catch(() => ({}));
      setLoadError(
        errBody.error || `Failed to load admin overview (HTTP ${res.status}).`
      );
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

  const saveCopySub = async (
    sub: CopySubscription,
    override?: Partial<CopySubscription> & { action?: string }
  ) => {
    setSavingId(sub.id);
    setLoadError(null);
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) {
      setSavingId(null);
      setLoadError("Session expired. Please sign in again.");
      return;
    }

    const payload: Record<string, unknown> = {
      status: override?.status ?? sub.status,
      metaapi_account_id:
        override?.metaapi_account_id !== undefined
          ? override.metaapi_account_id
          : sub.metaapi_account_id,
      risk_multiplier: override?.risk_multiplier ?? sub.risk_multiplier,
    };

    if (override?.pause_reason !== undefined) {
      payload.pause_reason = override.pause_reason;
    }

    const res = await fetch(`/api/admin/copy-subscriptions/${sub.id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });

    setSavingId(null);
    if (res.ok) {
      const data = await res.json();
      if (data.subscription) {
        setCopySubs((prev) =>
          prev.map((s) =>
            s.id === sub.id
              ? { ...data.subscription, client_email: s.client_email }
              : s
          )
        );
      }
      setSavedId(sub.id);
      setTimeout(() => setSavedId(null), 2500);
    } else {
      const errBody = await res.json().catch(() => ({}));
      const msg =
        errBody.error ||
        `Failed to update subscription ${sub.account_number} (HTTP ${res.status}).`;
      setLoadError(msg);
    }
  };

  const filteredCopySubs =
    statusFilter === "ALL"
      ? copySubs
      : copySubs.filter((s) => s.status === statusFilter);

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
          <Shield className="mx-auto h-8 w-8 text-[#1644C4]" />
          <h1 className="mt-3 text-xl font-semibold text-slate-900">
            Admin Sign-In Required
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Please sign in with an authorized administrator account.
          </p>
          <Link
            href="/member-area"
            className="mt-5 inline-block rounded-md bg-[#0A1633] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1644C4]"
          >
            Sign In at Member Area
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
      <InactivityGuard
        active={authState === "ok" && !loading}
        onTimeout={clearAdminData}
      />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1644C4]">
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
        <button
          type="button"
          onClick={() => loadOverview()}
          className="rounded-md border border-[#E5E7EB] bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:border-[#1F5BFF]/40 hover:text-[#1644C4]"
        >
          Refresh Data
        </button>
      </div>

      {loadError && (
        <div className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {loadError}
        </div>
      )}

      {/* Custom Bot Requests */}
      <section className="mt-10 rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-6">
        <div className="flex items-center gap-2">
          <Wrench className="h-5 w-5 text-[#1644C4]" />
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
                  className="rounded-md bg-[#0A1633] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#1644C4] disabled:opacity-50"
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
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-[#1644C4]" />
            <h2 className="text-lg font-semibold text-slate-900">
              Copytrading Subscriptions ({copySubs.length})
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {COPY_STATUS_FILTERS.map((st) => {
              const count =
                st === "ALL"
                  ? copySubs.length
                  : copySubs.filter((s) => s.status === st).length;
              const active = statusFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-md px-2.5 py-1 font-mono text-[11px] font-medium transition ${
                    active
                      ? "bg-[#0A1633] text-white"
                      : "border border-[#E5E7EB] bg-white text-slate-600 hover:border-[#1F5BFF]/40 hover:text-[#1644C4]"
                  }`}
                >
                  {st} ({count})
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5 space-y-4">
          {copySubs.length > 0 && (
            <div className="mb-4 space-y-2">
              {Array.from(
                new Map(
                  copySubs.map((s) => [s.user_id ?? s.id, s])
                ).values()
              ).map((clientSub) => (
                <AdminWalletPanel
                  key={clientSub.user_id ?? clientSub.id}
                  subscriptionId={clientSub.id}
                  clientLabel={
                    clientSub.client_email ||
                    (clientSub.user_id
                      ? `User: ${clientSub.user_id.slice(0, 8)}…`
                      : clientSub.account_number)
                  }
                />
              ))}
            </div>
          )}

          {filteredCopySubs.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#E5E7EB] bg-white p-8 text-center text-sm text-slate-500">
              No copytrading subscriptions in{" "}
              <span className="font-mono font-semibold">{statusFilter}</span>{" "}
              status.
            </div>
          ) : (
            filteredCopySubs.map((sub) => {
              const badgeStyle =
                STATUS_BADGE_STYLES[sub.status] ??
                "bg-slate-100 text-slate-700 ring-slate-200";
              const vpsReady = Boolean(sub.metaapi_account_id?.trim());
              return (
                <div
                  key={sub.id}
                  className="rounded-lg border border-[#E5E7EB] bg-white p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold text-slate-900">
                          {sub.strategy_name}
                        </h3>
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ring-1 ring-inset ${badgeStyle}`}
                        >
                          {sub.status}
                        </span>
                        {sub.status === "PAUSED" &&
                          sub.pause_reason &&
                          sub.pause_reason !== "NONE" && (
                            <span className="rounded bg-red-50 px-2 py-0.5 font-mono text-[10px] font-medium text-red-700 ring-1 ring-inset ring-red-200">
                              {sub.pause_reason}
                            </span>
                          )}
                        <span
                          className={`rounded px-2 py-0.5 font-mono text-[10px] font-medium ring-1 ring-inset ${
                            vpsReady
                              ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                              : "bg-amber-50 text-amber-800 ring-amber-200"
                          }`}
                        >
                          {vpsReady ? "VPS Ready" : "VPS Pending"}
                        </span>
                      </div>
                      <p className="mt-1 font-mono text-xs text-slate-600">
                        {sub.client_email ||
                          (sub.user_id
                            ? `User: ${sub.user_id.slice(0, 8)}…`
                            : "Unknown client")}{" "}
                        · {sub.platform} {sub.account_number} ·{" "}
                        {sub.broker_server} · {sub.risk_multiplier}x Risk
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {savedId === sub.id && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                          <CheckCircle2 className="h-4 w-4" />
                          Saved
                        </span>
                      )}
                      {(sub.status === "CONNECTING" ||
                        sub.status === "DISCONNECTED") && (
                        <button
                          type="button"
                          disabled={savingId === sub.id}
                          onClick={() => saveCopySub(sub, { status: "ACTIVE" })}
                          className="rounded-md bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
                        >
                          Approve / Activate
                        </button>
                      )}
                      {sub.status === "ACTIVE" && (
                        <>
                          <button
                            type="button"
                            disabled={savingId === sub.id}
                            onClick={() =>
                              saveCopySub(sub, {
                                status: "PAUSED",
                                pause_reason: "ADMIN_HOLD",
                              })
                            }
                            className="rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
                          >
                            Pause (Admin Hold)
                          </button>
                          <button
                            type="button"
                            disabled={savingId === sub.id}
                            onClick={() =>
                              saveCopySub(sub, {
                                status: "PAUSED",
                                pause_reason: "BILLING_HOLD",
                              })
                            }
                            className="rounded-md border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                          >
                            Billing Hold
                          </button>
                        </>
                      )}
                      {sub.status !== "DISCONNECTED" && (
                        <>
                          <AdminVerificationControls
                            subscriptionId={sub.id}
                            verificationStatus={sub.verification_status}
                            passwordResetAllowed={sub.password_reset_allowed}
                            onUpdated={(updated) =>
                              setCopySubs((prev) =>
                                prev.map((s) =>
                                  s.id === sub.id ? { ...s, ...updated } : s
                                )
                              )
                            }
                          />
                          <RevealCredentialButton
                            subscriptionId={sub.id}
                            accountNumber={sub.account_number}
                          />
                          <AdminReporterKeyButtons subscriptionId={sub.id} />
                          {sub.hfm_credit_claimed && (
                            <div className="flex flex-wrap items-center gap-2">
                              {sub.hfm_credit_marked_at ? (
                                <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-800">
                                  HFM credit added:{" "}
                                  {new Date(
                                    sub.hfm_credit_marked_at
                                  ).toLocaleDateString()}
                                </span>
                              ) : (
                                <>
                                  <span className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-900">
                                    HFM credit claimed: verify
                                  </span>
                                  <button
                                    type="button"
                                    disabled={savingId === sub.id}
                                    onClick={() =>
                                      saveCopySub(sub, {
                                        action: "MARK_HFM_CREDIT_ADDED",
                                      })
                                    }
                                    className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                                  >
                                    Mark credit added
                                  </button>
                                </>
                              )}
                            </div>
                          )}
                        </>
                      )}
                      {sub.status === "PAUSED" && (
                        <button
                          type="button"
                          disabled={savingId === sub.id}
                          onClick={() =>
                            saveCopySub(sub, {
                              status: "ACTIVE",
                              pause_reason: "NONE",
                            })
                          }
                          className="rounded-md bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
                        >
                          Resume (Clear Hold)
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-5">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600">
                        Status
                      </label>
                      <select
                        value={sub.status}
                        onChange={(e) =>
                          setCopySubs((prev) =>
                            prev.map((s) =>
                              s.id === sub.id
                                ? { ...s, status: e.target.value }
                                : s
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
                                    risk_multiplier: Number.isFinite(val)
                                      ? val
                                      : 1.0,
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
                        className="w-full rounded-md bg-[#0A1633] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#1644C4] disabled:opacity-50"
                      >
                        {savingId === sub.id ? "Saving..." : "Save Changes"}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Pending Manual / Crypto Payments */}
      <section className="mt-12">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-slate-900">
            Pending Manual / Crypto Payments ({pendingPayments.length})
          </h2>
        </div>

        {pendingPayments.length === 0 ? (
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-6 text-sm text-slate-500">
            No pending bank transfer or USDT payments awaiting approval.
          </div>
        ) : (
          <div className="space-y-3">
            {[...pendingPayments]
              .sort((a, b) => {
                const aSent = a.metadata?.client_marked_sent_at ? 1 : 0;
                const bSent = b.metadata?.client_marked_sent_at ? 1 : 0;
                if (aSent !== bSent) return bSent - aSent;
                return (
                  new Date(b.created_at).getTime() -
                  new Date(a.created_at).getTime()
                );
              })
              .map((p) => {
                const isLicense = p.payment_type === "LICENSE_PURCHASE";
                const meta = (p.metadata ?? {}) as Record<string, unknown>;
                const productLabel = String(
                  meta.product_name ?? meta.product_id ?? "Unknown product"
                );
                const platformLabel = String(meta.platform ?? "—");
                const tierLabel = String(
                  meta.license_tier ?? meta.license_type ?? "PURCHASE"
                );
                const accountLabel = String(meta.bound_account_number ?? "—");
                const markedSentAt =
                  typeof meta.client_marked_sent_at === "string"
                    ? meta.client_marked_sent_at
                    : null;
                const clientProof =
                  typeof meta.client_proof === "string" && meta.client_proof.trim()
                    ? meta.client_proof.trim()
                    : p.tx_hash || null;
                const hasReceipt =
                  typeof meta.proof_path === "string" &&
                  meta.proof_path.trim().length > 0;

                return (
                  <div
                    key={p.reference}
                    className="border border-[#DCE3F0] bg-[#FFFFFF] flex flex-wrap items-center justify-between gap-4 rounded-xl p-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-[#1644C4]">
                          {p.reference}
                        </span>
                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase text-amber-800 ring-1 ring-amber-200">
                          {p.provider.replace("_", " ")}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ring-1 ${
                            isLicense
                              ? "bg-indigo-50 text-indigo-800 ring-indigo-200"
                              : "bg-slate-100 text-slate-700 ring-slate-200"
                          }`}
                        >
                          {(p.payment_type || "BUFFER_TOPUP").replace("_", " ")}
                        </span>
                        {markedSentAt ? (
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800 ring-1 ring-emerald-200">
                            Client says paid
                          </span>
                        ) : (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200">
                            Awaiting payment
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600">
                        ${Number(p.amount_usd).toFixed(2)}
                        {p.amount_ngn
                          ? ` (₦${Number(p.amount_ngn).toLocaleString("en-NG")})`
                          : ""}{" "}
                        · {p.email || "Unknown email"}
                        {isLicense
                          ? ` · ${productLabel} · ${platformLabel} · ${tierLabel} · Acct: ${accountLabel}`
                          : ` · Sub: ${p.subscription_id ?? "—"}`}
                      </p>
                      {markedSentAt && (
                        <p className="text-[11px] font-medium text-emerald-800">
                          Marked paid:{" "}
                          {new Date(markedSentAt).toLocaleString()}
                          {clientProof
                            ? ` · ${p.provider === "crypto_usdt" ? "TxID" : "Sender"}: ${clientProof}`
                            : ""}
                        </p>
                      )}
                    </div>
                  <div className="flex items-center gap-2">
                    {hasReceipt && (
                      <button
                        type="button"
                        onClick={async () => {
                          setLoadError(null);
                          const { data: sessionData } =
                            await supabase.auth.getSession();
                          const token = sessionData.session?.access_token;
                          if (!token) {
                            setLoadError("Session expired. Please sign in again.");
                            return;
                          }
                          const res = await fetch(
                            `/api/admin/payments/${encodeURIComponent(p.reference)}/proof`,
                            {
                              headers: { Authorization: `Bearer ${token}` },
                            }
                          );
                          const data = await res.json().catch(() => ({}));
                          if (!res.ok || !data?.url) {
                            setLoadError(
                              data?.error ||
                                `Failed to load receipt for ${p.reference}.`
                            );
                            return;
                          }
                          window.open(data.url, "_blank", "noopener,noreferrer");
                        }}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                      >
                        View receipt
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={
                        approvingRef === p.reference ||
                        rejectingRef === p.reference
                      }
                      onClick={async () => {
                        setApprovingRef(p.reference);
                        setLoadError(null);
                        const { data: sessionData } = await supabase.auth.getSession();
                        const token = sessionData.session?.access_token;
                        if (!token) {
                          setApprovingRef(null);
                          setLoadError("Session expired. Please sign in again.");
                          return;
                        }
                        const res = await fetch(
                          `/api/admin/payments/${encodeURIComponent(p.reference)}/approve`,
                          {
                            method: "POST",
                            headers: { Authorization: `Bearer ${token}` },
                          }
                        );
                        setApprovingRef(null);
                        if (res.ok) {
                          await loadOverview();
                        } else {
                          const errBody = await res.json().catch(() => ({}));
                          setLoadError(
                            errBody.error ||
                              `Failed to approve ${p.reference} (HTTP ${res.status}).`
                          );
                        }
                      }}
                      className="rounded-md bg-emerald-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                    >
                      {approvingRef === p.reference
                        ? "Approving..."
                        : isLicense
                          ? "Approve & Issue License"
                          : "Approve & Credit"}
                    </button>
                    <button
                      type="button"
                      disabled={
                        approvingRef === p.reference ||
                        rejectingRef === p.reference
                      }
                      onClick={async () => {
                        const rejectPrompt = isLicense
                          ? `Reject pending license payment ${p.reference}? No license will be issued.`
                          : `Reject pending top-up payment ${p.reference}? This will NOT credit the client's buffer.`;
                        if (!window.confirm(rejectPrompt)) {
                          return;
                        }
                        setRejectingRef(p.reference);
                        setLoadError(null);
                        const { data: sessionData } = await supabase.auth.getSession();
                        const token = sessionData.session?.access_token;
                        if (!token) {
                          setRejectingRef(null);
                          setLoadError("Session expired. Please sign in again.");
                          return;
                        }
                        const res = await fetch(
                          `/api/admin/payments/${encodeURIComponent(p.reference)}/reject`,
                          {
                            method: "POST",
                            headers: { Authorization: `Bearer ${token}` },
                          }
                        );
                        setRejectingRef(null);
                        if (res.ok) {
                          setPendingPayments((prev) =>
                            prev.filter((item) => item.reference !== p.reference)
                          );
                        } else {
                          const errBody = await res.json().catch(() => ({}));
                          setLoadError(
                            errBody.error ||
                              `Failed to reject ${p.reference} (HTTP ${res.status}).`
                          );
                        }
                      }}
                      className="rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                    >
                      {rejectingRef === p.reference ? "Rejecting..." : "Reject"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <AdminHwmDraftsPanel />
    </div>
  );
}
