"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { KeyRound, Link2, Activity, Wrench, LogOut, Download } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase/client";

interface LicenseRow {
  id: string;
  license_key: string;
  product_id?: string | null;
  access_type: string;
  status: string;
  bound_account_number: string | null;
  expires_at: string | null;
  product_name?: string | null;
  platform?: string | null;
}

interface CopySubRow {
  id: string;
  strategy_name: string;
  platform: string;
  broker_server: string;
  account_number: string;
  risk_multiplier: number;
  status: string;
  hwm_usd?: number | null;
  cumulative_net_pnl_usd?: number | null;
  credit_buffer_usd?: number | null;
  account_balance_usd?: number | null;
  pause_reason?: string | null;
  paused_by?: string | null;
  paused_at?: string | null;
  vps_status?: string | null;
}

interface BotRequestRow {
  id: string;
  title: string;
  platform: string;
  market_pairs: string;
  timeframe: string;
  budget_tier: string;
  status: string;
  quote_amount_ngn: number | null;
  delivery_file_url: string | null;
}

const COPY_STATUS_BADGE: Record<string, string> = {
  CONNECTING: "bg-amber-50 text-[#181a4a] ring-[#181a4a]/40",
  ACTIVE: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  PAUSED: "bg-slate-100 text-slate-700 ring-slate-200",
  DISCONNECTED: "bg-red-50 text-red-700 ring-red-200",
};

const STATUS_BADGE: Record<string, string> = {
  SUBMITTED: "bg-slate-100 text-slate-700 ring-slate-200",
  SCOPING: "bg-amber-50 text-[#181a4a] ring-[#181a4a]/40",
  QUOTED: "bg-amber-50 text-[#181a4a] ring-[#181a4a]/50",
  IN_DEVELOPMENT: "bg-blue-50 text-blue-700 ring-blue-200",
  DELIVERED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  CANCELLED: "bg-red-50 text-red-700 ring-red-200",
};

export default function PortalPage() {
  const [user, setUser] = useState<User | null>(null);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [licenses, setLicenses] = useState<LicenseRow[]>([]);
  const [copySubs, setCopySubs] = useState<CopySubRow[]>([]);
  const [botRequests, setBotRequests] = useState<BotRequestRow[]>([]);
  const [disconnectTarget, setDisconnectTarget] = useState<CopySubRow | null>(null);
  const [disconnectError, setDisconnectError] = useState<string | null>(null);
  const [subActionError, setSubActionError] = useState<string | null>(null);

  const [selectedLicenseId, setSelectedLicenseId] = useState("");
  const [bindingInput, setBindingInput] = useState("");
  const [bindingLoading, setBindingLoading] = useState(false);
  const [bindError, setBindError] = useState<string | null>(null);
  const [bindSuccess, setBindSuccess] = useState<string | null>(null);
  const [updatingSubId, setUpdatingSubId] = useState<string | null>(null);
  const [selectedProvider, setSelectedProvider] = useState<
    "manual_bank" | "crypto_usdt"
  >("manual_bank");
  const [pendingTopup, setPendingTopup] = useState<{
    subId: string;
    reference: string;
    title: string;
    lines: string[];
    note?: string;
  } | null>(null);
  const [confirmTopup, setConfirmTopup] = useState<{
    subId: string;
    provider: "manual_bank" | "crypto_usdt";
    amountUsd: number;
  } | null>(null);
  const [hasConfirmedSent, setHasConfirmedSent] = useState(false);
  const [submittedTopupSubIds, setSubmittedTopupSubIds] = useState<string[]>([]);

  const loadPortalData = useCallback(async (uid: string) => {
    const [licRes, subRes, botRes, prodRes] = await Promise.all([
      supabase.from("licenses").select("*").eq("user_id", uid),
      supabase.from("copy_subscriptions").select("*").eq("user_id", uid),
      supabase
        .from("custom_bot_requests")
        .select("*")
        .eq("user_id", uid)
        .order("created_at", { ascending: false }),
      supabase.from("products").select("id, title, name, platform"),
    ]);

    const productMap = new Map<
      string,
      { name: string; platform: string }
    >();
    for (const p of (prodRes.data ?? []) as Array<{
      id: string;
      title?: string | null;
      name?: string | null;
      platform?: string | null;
    }>) {
      productMap.set(p.id, {
        name: p.title ?? p.name ?? "Software License",
        platform: p.platform ?? "MT5",
      });
    }

    const licData = ((licRes.data ?? []) as LicenseRow[]).map((l) => {
      const prod = l.product_id ? productMap.get(l.product_id) : undefined;
      return {
        ...l,
        product_name: prod?.name ?? null,
        platform: prod?.platform ?? null,
      };
    });
    setLicenses(licData);
    if (licData.length > 0) setSelectedLicenseId(licData[0].id);
    setCopySubs((subRes.data ?? []) as CopySubRow[]);
    setBotRequests((botRes.data ?? []) as BotRequestRow[]);
  }, []);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user ?? null);
      if (data.user) loadPortalData(data.user.id);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        const currentUser = session?.user ?? null;
        setUser(currentUser);
        if (currentUser) loadPortalData(currentUser.id);
      }
    );

    return () => {
      listener.subscription.unsubscribe();
    };
  }, [loadPortalData]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthMessage(null);

    if (authMode === "login") {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) setAuthError(error.message);
    } else {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) {
        setAuthError(error.message);
      } else {
        setAuthMessage(
          "Account created. Check your email to confirm, then sign in."
        );
      }
    }
  };

  const selectedLicense =
    licenses.find((l) => l.id === selectedLicenseId) ?? null;
  const isSelectedLicenseBound = Boolean(
    selectedLicense?.bound_account_number &&
      selectedLicense.bound_account_number.trim().length > 0
  );

  const handleBind = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLicenseId || !bindingInput.trim() || isSelectedLicenseBound) {
      return;
    }

    setBindError(null);
    setBindSuccess(null);
    setBindingLoading(true);

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) {
        setBindError("Session expired. Please sign in again.");
        return;
      }

      const res = await fetch("/api/licenses/bind", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          license_id: selectedLicenseId,
          account_number: bindingInput.trim(),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setBindError(data.error || "Unable to bind account number.");
        return;
      }

      setBindingInput("");
      setBindSuccess(
        `License permanently bound to account #${data.license?.bound_account_number ?? bindingInput.trim()}.`
      );
      if (user) await loadPortalData(user.id);
    } catch {
      setBindError("Network error while binding account.");
    } finally {
      setBindingLoading(false);
    }
  };

  const handleCopyStatus = async (
    subId: string,
    nextStatus: "ACTIVE" | "PAUSED" | "DISCONNECTED"
  ): Promise<boolean> => {
    setUpdatingSubId(subId);
    setSubActionError(null);
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) {
      setUpdatingSubId(null);
      if (nextStatus === "DISCONNECTED") {
        setDisconnectError("Session expired. Please sign in again.");
      } else {
        setSubActionError("Session expired. Please sign in again.");
      }
      return false;
    }

    try {
      const res = await fetch(`/api/copytrading/${subId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });

      if (res.ok && user) {
        await loadPortalData(user.id);
        setUpdatingSubId(null);
        return true;
      }

      const data = await res.json().catch(() => ({}));
      const msg = data.error || "Unable to update subscription status.";
      if (nextStatus === "DISCONNECTED") {
        setDisconnectError(msg);
      } else {
        setSubActionError(msg);
      }
    } catch {
      if (nextStatus === "DISCONNECTED") {
        setDisconnectError("Network error while disconnecting subscription.");
      } else {
        setSubActionError("Network error while updating subscription status.");
      }
    }
    setUpdatingSubId(null);
    return false;
  };

  useEffect(() => {
    if (!disconnectTarget) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && updatingSubId !== disconnectTarget.id) {
        setDisconnectTarget(null);
        setDisconnectError(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [disconnectTarget, updatingSubId]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-sm text-slate-500 sm:px-6 lg:px-8">
        Loading Member Area...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
        <div className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#181a4a]">
            Client Workspace
          </p>
          <h1 className="mt-2 text-2xl font-semibold text-slate-900">
            {authMode === "login" ? "Sign In to Member Area" : "Create Client Account"}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Access your active licenses, MT4/MT5 bindings, and copytrading
            allocations.
          </p>

          {authError && (
            <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
              {authError}
            </div>
          )}
          {authMessage && (
            <div className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
              {authMessage}
            </div>
          )}

          <form onSubmit={handleAuth} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-md bg-[#181a4a] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#9A6F09]"
            >
              {authMode === "login" ? "Sign In" : "Create Account"}
            </button>
          </form>

          <button
            type="button"
            onClick={() => {
              setAuthMode(authMode === "login" ? "signup" : "login");
              setAuthError(null);
              setAuthMessage(null);
            }}
            className="mt-4 w-full text-center text-xs font-medium text-[#181a4a] hover:underline"
          >
            {authMode === "login"
              ? "Need an account? Sign up"
              : "Already have an account? Sign in"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#181a4a]">
            Client Workspace
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
            Member Area
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Signed in as <span className="font-mono">{user.email}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => supabase.auth.signOut()}
          className="inline-flex w-fit items-center gap-2 rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-[#FAFAFA]"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-3">
        {/* Active Licenses */}
        <div className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-6 lg:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-[#181a4a]" />
              <h2 className="text-lg font-semibold text-slate-900">
                Active Licenses
              </h2>
            </div>
            <Link
              href="/software"
              className="text-xs font-medium text-[#9A6F09] hover:underline"
            >
              + Buy Software
            </Link>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Standalone MT4/MT5 software licenses (separate from Copytrading
            credit buffers).
          </p>

          <div className="mt-4 space-y-3">
            {licenses.length === 0 ? (
              <p className="text-sm text-slate-500">
                No active licenses found for this account yet.
              </p>
            ) : (
              licenses.map((lic) => (
                <div
                  key={lic.id}
                  className="flex flex-col justify-between gap-3 rounded-lg border border-[#E5E7EB] bg-white p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900">
                        {lic.product_name ?? "Software License"}
                      </p>
                      {lic.platform && (
                        <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-600">
                          {lic.platform}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 font-mono text-xs font-semibold text-[#181a4a]">
                      Key: {lic.license_key}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Tier: {lic.access_type === "RENT" ? "MONTHLY" : "LIFETIME"}
                      {lic.expires_at
                        ? ` • Expires ${new Date(lic.expires_at).toLocaleDateString()}`
                        : ""}
                    </p>
                    <p className="mt-0.5 font-mono text-xs text-slate-700">
                      Bound Account:{" "}
                      <span className="font-semibold">
                        {lic.bound_account_number ?? "Unbound"}
                      </span>
                    </p>
                  </div>
                  <span className="inline-flex w-fit rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200">
                    {lic.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* MT4/MT5 Account Binding */}
        <div className="ft-surface-card rounded-xl p-6">
          <div className="flex items-center gap-2">
            <Link2 className="h-5 w-5 text-[#181a4a]" />
            <h2 className="text-lg font-semibold text-slate-900">
              MT4 / MT5 Binding
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-600">
            Bind once only — once linked to an MT4/MT5 account number, a
            license cannot be rebound from the portal.
          </p>

          {bindError && (
            <div className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
              {bindError}
            </div>
          )}
          {bindSuccess && (
            <div className="mt-3 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
              {bindSuccess}
            </div>
          )}

          <form onSubmit={handleBind} className="mt-4 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Select License
              </label>
              <select
                value={selectedLicenseId}
                onChange={(e) => {
                  setSelectedLicenseId(e.target.value);
                  setBindError(null);
                  setBindSuccess(null);
                }}
                disabled={licenses.length === 0}
                className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-[#FAFAFA] px-3 py-2 font-mono text-xs text-slate-900"
              >
                {licenses.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.license_key}
                    {l.bound_account_number ? " (Bound)" : " (Unbound)"}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                MT4 / MT5 Account Number
              </label>
              <input
                type="text"
                required
                disabled={licenses.length === 0 || isSelectedLicenseBound}
                placeholder={
                  isSelectedLicenseBound
                    ? `Bound to #${selectedLicense?.bound_account_number}`
                    : "e.g. 61029384"
                }
                value={
                  isSelectedLicenseBound
                    ? selectedLicense?.bound_account_number ?? ""
                    : bindingInput
                }
                onChange={(e) => setBindingInput(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-white px-3 py-2 font-mono text-xs text-slate-900 disabled:bg-slate-100 disabled:text-slate-500"
              />
              {isSelectedLicenseBound && (
                <p className="mt-1 text-[11px] font-medium text-slate-500">
                  Locked: this license is already bound and cannot be edited.
                </p>
              )}
            </div>
            <button
              type="submit"
              disabled={
                licenses.length === 0 ||
                isSelectedLicenseBound ||
                bindingLoading
              }
              className="w-full rounded-md bg-[#181a4a] px-4 py-2 text-sm font-medium text-white hover:bg-[#9A6F09] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSelectedLicenseBound
                ? "Already Bound (Locked)"
                : bindingLoading
                  ? "Binding..."
                  : "Bind Account (One-Time)"}
            </button>
          </form>
        </div>

        {/* Copytrading Accounts */}
        <div className="rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-6 lg:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-[#181a4a]" />
              <h2 className="text-lg font-semibold text-slate-900">
                Copytrading Subscriptions
              </h2>
            </div>
            <Link
              href="/systems"
              className="text-xs font-medium text-[#181a4a] hover:underline"
            >
              + Add Strategy
            </Link>
          </div>
          {subActionError && (
            <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
              {subActionError}
            </div>
          )}
          <div className="mt-4 space-y-3">
            {copySubs.length === 0 ? (
              <p className="text-sm text-slate-500">
                No active copytrading subscriptions yet.
              </p>
            ) : (
              copySubs.map((sub) => {
                const minRequiredBuffer = Math.max(
                  20,
                  Math.ceil((sub.account_balance_usd ?? 500) / 500) * 20
                );
                const currentBuffer = sub.credit_buffer_usd ?? 0;
                const pauseReason = String(
                  sub.pause_reason ?? "NONE"
                ).toUpperCase();
                const isAdminOrBillingLocked =
                  sub.paused_by === "ADMIN" ||
                  ["BILLING_HOLD", "BUFFER_DEPLETED", "ADMIN_HOLD"].includes(
                    pauseReason
                  );
                const isBelowMinBuffer = currentBuffer < minRequiredBuffer;
                const resumeLocked =
                  sub.status === "PAUSED" &&
                  (isAdminOrBillingLocked || isBelowMinBuffer);

                return (
                  <div
                    key={sub.id}
                    className="flex flex-col gap-3 rounded-lg border border-[#E5E7EB] bg-white p-4"
                  >
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-slate-900">
                            {sub.strategy_name}
                          </p>
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 font-mono text-[10px] font-medium ring-1 ${
                              COPY_STATUS_BADGE[sub.status] ??
                              "bg-slate-100 text-slate-700 ring-slate-200"
                            }`}
                          >
                            {sub.status}
                          </span>
                          <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-medium text-slate-700 ring-1 ring-slate-200">
                            VPS ($8/mo): {sub.vps_status ?? "ACTIVE"}
                          </span>
                        </div>
                        <p className="mt-0.5 font-mono text-xs text-slate-500">
                          {sub.platform ?? "MT5"} · {sub.account_number} ·{" "}
                          {sub.broker_server} · {sub.risk_multiplier ?? 1}x Risk
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {sub.status === "ACTIVE" && (
                          <button
                            type="button"
                            disabled={updatingSubId === sub.id}
                            onClick={() => handleCopyStatus(sub.id, "PAUSED")}
                            className="rounded border border-[#E5E7EB] bg-[#FAFAFA] px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                          >
                            Pause
                          </button>
                        )}
                        {sub.status === "PAUSED" && (
                          <button
                            type="button"
                            disabled={updatingSubId === sub.id || resumeLocked}
                            onClick={() => handleCopyStatus(sub.id, "ACTIVE")}
                            className="rounded border border-[#181a4a]/40 bg-amber-50 px-2.5 py-1 text-xs font-medium text-[#181a4a] hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {resumeLocked ? "Resume Locked" : "Resume"}
                          </button>
                        )}
                        {sub.status !== "DISCONNECTED" && (
                          <button
                            type="button"
                            disabled={updatingSubId === sub.id}
                            onClick={() => {
                              setDisconnectError(null);
                              setDisconnectTarget(sub);
                            }}
                            className="rounded border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
                          >
                            Disconnect
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Balance & Buffer Summary Strip */}
                    <div className="grid grid-cols-2 gap-3 rounded-md border border-[#E5E7EB] bg-[#FAFAFA] p-3 text-xs sm:grid-cols-4">
                      <div>
                        <p className="text-[10px] text-slate-500">
                          Credit Buffer
                        </p>
                        <p
                          className={`mt-0.5 font-mono font-semibold ${
                            isBelowMinBuffer
                              ? "text-red-700"
                              : "text-emerald-700"
                          }`}
                        >
                          ${currentBuffer.toFixed(2)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-500">
                          Min. Required
                        </p>
                        <p className="mt-0.5 font-mono font-semibold text-slate-900">
                          ${minRequiredBuffer.toFixed(2)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-500">
                          High-Water Mark
                        </p>
                        <p className="mt-0.5 font-mono font-semibold text-slate-900">
                          ${(sub.hwm_usd ?? 0).toFixed(2)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-500">
                          Net Realized P&amp;L
                        </p>
                        <p className="mt-0.5 font-mono font-semibold text-slate-900">
                          ${(sub.cumulative_net_pnl_usd ?? 0).toFixed(2)}
                        </p>
                      </div>
                    </div>

                    {/* Explicit HWM Drawdown / Accrued Fee Status */}
                    {(() => {
                      const hwm = Number(sub.hwm_usd ?? 0);
                      const netPnl = Number(sub.cumulative_net_pnl_usd ?? 0);
                      const inDrawdown = netPnl < hwm;
                      const accruedFee = inDrawdown
                        ? 0
                        : Math.max(0, Math.round((netPnl - hwm) * 0.3 * 100) / 100);
                      return (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-[11px]">
                          <span
                            className={
                              inDrawdown
                                ? "font-medium text-slate-700"
                                : "font-medium text-emerald-700"
                            }
                          >
                            {inDrawdown
                              ? "HWM Status: In Drawdown (No Profit Share Charged)"
                              : "HWM Status: At / Above High-Water Mark"}
                          </span>
                          <span className="font-mono text-slate-700">
                            Accrued HWM Fee: ${accruedFee.toFixed(2)}
                          </span>
                        </div>
                      );
                    })()}

                    {/* Lock Banner & Top-Up Action */}
                    {(isAdminOrBillingLocked || isBelowMinBuffer) && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                        <span>
                          {isAdminOrBillingLocked
                            ? `Locked (${pauseReason.replace("_", " ")}): Resume is disabled until billing/admin clearance. Any open position sequence completes normally before new cycles pause.`
                            : `Credit buffer is below the $${minRequiredBuffer.toFixed(
                                2
                              )} minimum required for your account tier ($20 per $500).`}
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            aria-label="Payment method"
                            value={selectedProvider}
                            onChange={(e) =>
                              setSelectedProvider(
                                e.target.value as "manual_bank" | "crypto_usdt"
                              )
                            }
                            className="rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-medium text-slate-700"
                          >
                            <option value="manual_bank">Bank Transfer</option>
                            <option value="crypto_usdt">USDT</option>
                          </select>
                          <button
                            type="button"
                            disabled={
                              updatingSubId === sub.id ||
                              submittedTopupSubIds.includes(sub.id)
                            }
                            onClick={() => {
                              if (!user?.email) {
                                setSubActionError("Please sign in again to top up your credit buffer.");
                                return;
                              }
                              setSubActionError(null);
                              setPendingTopup(null);
                              setHasConfirmedSent(false);
                              const currentBuf = Number(sub.credit_buffer_usd ?? 0);
                              const shortfall = Math.max(20, Math.ceil(minRequiredBuffer - currentBuf));
                              setConfirmTopup({
                                subId: sub.id,
                                provider: selectedProvider,
                                amountUsd: shortfall,
                              });
                            }}
                            className="shrink-0 rounded bg-[#181a4a] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#9A6F09] disabled:opacity-50"
                          >
                            {submittedTopupSubIds.includes(sub.id)
                              ? "Pending Verification"
                              : "Top Up Buffer"}
                          </button>
                        </div>
                      </div>
                    )}
                    {confirmTopup && confirmTopup.subId === sub.id && (
                      <div className="mt-2 rounded border border-amber-200 bg-amber-50 p-3 text-[11px] text-slate-800">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-semibold text-[#181a4a]">
                            {confirmTopup.provider === "manual_bank"
                              ? "Confirm Manual Bank Transfer"
                              : "Confirm USDT Transfer"}
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmTopup(null);
                              setHasConfirmedSent(false);
                            }}
                            className="text-[11px] font-medium text-slate-500 hover:text-slate-800"
                          >
                            Cancel
                          </button>
                        </div>
                        <p className="mt-1.5 text-slate-700">
                          Amount due:{" "}
                          <span className="font-mono font-semibold text-[#181a4a]">
                            ${confirmTopup.amountUsd.toFixed(2)} USD
                          </span>{" "}
                          via{" "}
                          <span className="font-semibold">
                            {confirmTopup.provider === "manual_bank"
                              ? "Bank Transfer (NGN equivalent)"
                              : "USDT (TRC20 / BEP20)"}
                          </span>
                          .
                        </p>
                        <p className="mt-1 text-slate-600">
                          Click confirm only after you have sent the transfer. Your unique payment reference will be generated next so you can share it with your receipt.
                        </p>
                        <label className="mt-2.5 flex items-start gap-2 text-[11px] text-slate-800">
                          <input
                            type="checkbox"
                            checked={hasConfirmedSent}
                            onChange={(e) => setHasConfirmedSent(e.target.checked)}
                            className="mt-0.5 rounded border-slate-300"
                          />
                          <span>
                            I confirm that I have sent the payment above and will share my receipt with the reference.
                          </span>
                        </label>
                        <div className="mt-3 flex items-center gap-2">
                          <button
                            type="button"
                            disabled={!hasConfirmedSent || updatingSubId === sub.id}
                            onClick={async () => {
                              if (!user?.email) {
                                setSubActionError("Please sign in again to top up your credit buffer.");
                                return;
                              }
                              setSubActionError(null);
                              setUpdatingSubId(sub.id);
                              try {
                                const { data: sessionData } = await supabase.auth.getSession();
                                const token = sessionData.session?.access_token;
                                if (!token) {
                                  setSubActionError("Please sign in again to top up your credit buffer.");
                                  return;
                                }
                                const res = await fetch("/api/payments/initialize", {
                                  method: "POST",
                                  headers: {
                                    "Content-Type": "application/json",
                                    Authorization: `Bearer ${token}`,
                                  },
                                  body: JSON.stringify({
                                    provider: confirmTopup.provider,
                                    payment_type: "BUFFER_TOPUP",
                                    subscription_id: sub.id,
                                    amount_usd: confirmTopup.amountUsd,
                                  }),
                                });
                                const data = await res.json().catch(() => ({}));
                                if (!res.ok) {
                                  setSubActionError(
                                    data.error || "Unable to initialize buffer top-up."
                                  );
                                  return;
                                }
                                if (data.instructions && data.reference) {
                                  setPendingTopup({
                                    subId: sub.id,
                                    reference: data.reference,
                                    title: data.instructions.title,
                                    lines: data.instructions.lines ?? [],
                                    note: data.instructions.note,
                                  });
                                  setSubmittedTopupSubIds((prev) =>
                                    prev.includes(sub.id) ? prev : [...prev, sub.id]
                                  );
                                  setConfirmTopup(null);
                                  setHasConfirmedSent(false);
                                } else {
                                  setSubActionError("Unexpected response from payment initializer.");
                                }
                              } catch {
                                setSubActionError("Network error while initializing buffer top-up.");
                              } finally {
                                setUpdatingSubId(null);
                              }
                            }}
                            className="rounded bg-[#181a4a] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#9A6F09] disabled:opacity-50"
                          >
                            {updatingSubId === sub.id
                              ? "Submitting..."
                              : "Confirm Payment Sent"}
                          </button>
                        </div>
                      </div>
                    )}
                    {pendingTopup && pendingTopup.subId === sub.id && (
                      <div className="mt-2 rounded border border-indigo-200 bg-indigo-50 p-3 text-[11px] text-slate-800">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-semibold text-[#181a4a]">
                            {pendingTopup.title}
                          </p>
                          <span className="rounded bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-[#181a4a] ring-1 ring-indigo-200">
                            {pendingTopup.reference}
                          </span>
                        </div>
                        <ul className="mt-2 space-y-1 font-mono text-[11px]">
                          {pendingTopup.lines.map((line) => (
                            <li key={line}>{line}</li>
                          ))}
                        </ul>
                        {pendingTopup.note && (
                          <p className="mt-2 text-slate-600">{pendingTopup.note}</p>
                        )}
                        <p className="mt-1.5 font-medium text-[#181a4a]">
                          Include your payment reference and send your receipt for verification.
                        </p>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Custom Bot Request Tracker */}
        <div className="ft-surface-card rounded-xl p-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Wrench className="h-5 w-5 text-[#181a4a]" />
              <h2 className="text-lg font-semibold text-slate-900">
                Custom Bot Tracker
              </h2>
            </div>
            <Link
              href="/bot-studio"
              className="text-xs font-medium text-[#181a4a] hover:underline"
            >
              + New Request
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {botRequests.length === 0 ? (
              <p className="text-sm text-slate-500">
                No custom bot requests submitted.
              </p>
            ) : (
              botRequests.map((req) => (
                <div
                  key={req.id}
                  className="rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900">
                      {req.title}
                    </p>
                    <span
                      className={`inline-flex shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-medium ring-1 ${
                        STATUS_BADGE[req.status] ??
                        "bg-slate-100 text-slate-700 ring-slate-200"
                      }`}
                    >
                      {req.status}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-xs text-slate-500">
                    {req.platform} · {req.timeframe} · {req.market_pairs}
                  </p>
                  {req.status === "QUOTED" && req.quote_amount_ngn != null && (
                    <p className="mt-2 font-mono text-xs font-semibold text-[#181a4a]">
                      Quote: ₦{req.quote_amount_ngn.toLocaleString()}
                    </p>
                  )}
                  {req.status === "DELIVERED" && req.delivery_file_url && (
                    <a
                      href={req.delivery_file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 hover:underline"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download Compiled Bot
                    </a>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {disconnectTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="disconnect-dialog-title"
          onClick={() => {
            if (updatingSubId !== disconnectTarget.id) {
              setDisconnectTarget(null);
              setDisconnectError(null);
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-xl"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-[#181a4a]">
              Confirm Disconnection
            </p>
            <h3
              id="disconnect-dialog-title"
              className="mt-1 text-lg font-semibold text-slate-900"
            >
              Disconnect Copytrading Subscription?
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Disconnecting is final, permanently stops copytrading for this
              subscription, and cannot be undone.
            </p>

            <div className="mt-4 rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] p-3 text-xs">
              <p className="font-semibold text-slate-900">
                {disconnectTarget.strategy_name}
              </p>
              <p className="mt-0.5 font-mono text-slate-600">
                Account / Terminal ID: {disconnectTarget.account_number}
              </p>
            </div>

            {disconnectError && (
              <p className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {disconnectError}
              </p>
            )}

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={updatingSubId === disconnectTarget.id}
                onClick={() => {
                  setDisconnectTarget(null);
                  setDisconnectError(null);
                }}
                className="rounded-md border border-[#E5E7EB] bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={updatingSubId === disconnectTarget.id}
                onClick={async () => {
                  const ok = await handleCopyStatus(
                    disconnectTarget.id,
                    "DISCONNECTED"
                  );
                  if (ok) {
                    setDisconnectTarget(null);
                    setDisconnectError(null);
                  }
                }}
                className="rounded-md bg-red-600 px-4 py-2 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {updatingSubId === disconnectTarget.id
                  ? "Disconnecting..."
                  : "Disconnect"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
