"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { KeyRound, Link2, Activity, Wrench, LogOut, Download } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase/client";
import { CopyButton } from "@/components/CopyButton";
import { UpdateTradingPasswordCard } from "@/components/UpdateTradingPasswordCard";
import { MemberWalletCard } from "@/components/MemberWalletCard";
import {
  InactivityGuard,
  INACTIVITY_MESSAGE,
  isInactivityExpired,
  resetInactivityTimer,
  clearInactivityTimer,
} from "@/components/InactivityGuard";

interface MemberOrderRow {
  reference: string;
  payment_type: string;
  provider: string;
  amount_usd: number;
  amount_ngn: number | null;
  status: string;
  created_at: string;
  subscription_id: string | null;
  product_name: string | null;
  bound_account_number: string | null;
  platform: string | null;
  license_tier: string | null;
  client_marked_sent_at: string | null;
  client_proof: string | null;
  instructions: {
    title: string;
    lines: string[];
    note?: string;
    bank_account_number?: string;
    usdt_trc20_address?: string;
    usdt_bep20_address?: string;
  };
}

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
  verification_status?: string | null;
  rejection_reason?: string | null;
  password_reset_allowed?: boolean | null;
  hwm_usd?: number | null;
  cumulative_net_pnl_usd?: number | null;
  credit_buffer_usd?: number | null;
  account_balance_usd?: number | null;
  pause_reason?: string | null;
  paused_by?: string | null;
  paused_at?: string | null;
  grace_started_at?: string | null;
  vps_status?: string | null;
}

const GRACE_PERIOD_MS = 1 * 60 * 60 * 1000; // 1 hour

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
  CONNECTING: "bg-amber-50 text-[#1644C4] ring-[#181a4a]/40",
  ACTIVE: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  PAUSED: "bg-slate-100 text-slate-700 ring-slate-200",
  DISCONNECTED: "bg-red-50 text-red-700 ring-red-200",
};

const STATUS_BADGE: Record<string, string> = {
  SUBMITTED: "bg-slate-100 text-slate-700 ring-slate-200",
  SCOPING: "bg-amber-50 text-[#1644C4] ring-[#181a4a]/40",
  QUOTED: "bg-amber-50 text-[#1644C4] ring-[#181a4a]/50",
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
  const [activeTab, setActiveTab] = useState<
    "licenses" | "copytrading" | "orders" | "custom-bots"
  >("licenses");
  const [disconnectError, setDisconnectError] = useState<string | null>(null);
  const [subActionError, setSubActionError] = useState<string | null>(null);

  const [selectedLicenseId, setSelectedLicenseId] = useState("");
  const [bindingInput, setBindingInput] = useState("");
  const [bindingLoading, setBindingLoading] = useState(false);
  const [bindError, setBindError] = useState<string | null>(null);
  const [bindSuccess, setBindSuccess] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadMsgById, setDownloadMsgById] = useState<Record<string, string>>(
    {}
  );

  const handleDownloadEA = async (licenseId: string) => {
    setDownloadingId(licenseId);
    setDownloadMsgById((prev) => ({ ...prev, [licenseId]: "" }));
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) {
        setDownloadMsgById((prev) => ({
          ...prev,
          [licenseId]: "Session expired. Please sign in again.",
        }));
        return;
      }
      const res = await fetch(`/api/licenses/${licenseId}/download`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 404) {
        setDownloadMsgById((prev) => ({
          ...prev,
          [licenseId]: "Download not available yet",
        }));
        return;
      }
      if (!res.ok || !data?.url) {
        setDownloadMsgById((prev) => ({
          ...prev,
          [licenseId]: data?.error || "Unable to prepare download.",
        }));
        return;
      }
      window.location.assign(data.url);
    } catch {
      setDownloadMsgById((prev) => ({
        ...prev,
        [licenseId]: "Network error while preparing download.",
      }));
    } finally {
      setDownloadingId(null);
    }
  };
  const [updatingSubId, setUpdatingSubId] = useState<string | null>(null);
  const [selectedProvider, setSelectedProvider] = useState<
    "manual_bank" | "crypto_usdt"
  >("manual_bank");
  const [pendingTopup, setPendingTopup] = useState<{
    subId: string;
    provider: "manual_bank" | "crypto_usdt";
    reference: string;
    title: string;
    lines: string[];
    note?: string;
    clientMarkedSentAt?: string | null;
    clientProof?: string | null;
  } | null>(null);
  const [clientProofInput, setClientProofInput] = useState("");
  const [uploadingReceiptRef, setUploadingReceiptRef] = useState<string | null>(
    null
  );
  const [receiptMsgByRef, setReceiptMsgByRef] = useState<
    Record<string, { ok: boolean; text: string }>
  >({});
  const [sharedWallet, setSharedWallet] = useState<{
    balanceUsd: number;
    owedFeesUsd: number;
  } | null>(null);

  const handleUploadReceipt = async (reference: string, file: File) => {
    setUploadingReceiptRef(reference);
    setReceiptMsgByRef((prev) => ({
      ...prev,
      [reference]: { ok: true, text: "Uploading receipt..." },
    }));
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) {
        setReceiptMsgByRef((prev) => ({
          ...prev,
          [reference]: {
            ok: false,
            text: "Session expired. Please sign in again.",
          },
        }));
        return;
      }
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(
        `/api/payments/${encodeURIComponent(reference)}/proof`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: fd,
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setReceiptMsgByRef((prev) => ({
          ...prev,
          [reference]: {
            ok: false,
            text: data?.error || "Receipt upload failed.",
          },
        }));
        return;
      }
      setReceiptMsgByRef((prev) => ({
        ...prev,
        [reference]: { ok: true, text: "Receipt attached successfully." },
      }));
    } catch {
      setReceiptMsgByRef((prev) => ({
        ...prev,
        [reference]: {
          ok: false,
          text: "Network error while uploading receipt.",
        },
      }));
    } finally {
      setUploadingReceiptRef(null);
    }
  };
  const [markingSentRef, setMarkingSentRef] = useState<string | null>(null);
  const [submittedTopupSubIds, setSubmittedTopupSubIds] = useState<string[]>([]);
  const [orders, setOrders] = useState<MemberOrderRow[]>([]);
  const [openOrderRef, setOpenOrderRef] = useState<string | null>(null);
  const [orderProofInputs, setOrderProofInputs] = useState<Record<string, string>>({});
  const [orderActionError, setOrderActionError] = useState<string | null>(null);

  const loadPortalData = useCallback(async (uid: string) => {
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;

    const [licRes, subRes, botRes, prodRes, ordersRes] = await Promise.all([
      supabase.from("licenses").select("*").eq("user_id", uid),
      supabase.from("copy_subscriptions").select("*").eq("user_id", uid),
      supabase
        .from("custom_bot_requests")
        .select("*")
        .eq("user_id", uid)
        .order("created_at", { ascending: false }),
      supabase.from("products").select("id, title, name, platform"),
      token
        ? fetch("/api/payments/mine", {
            cache: "no-store",
            headers: { Authorization: `Bearer ${token}` },
          })
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null)
        : Promise.resolve(null),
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

    if (ordersRes?.licenseProducts) {
      for (const [pid, info] of Object.entries(
        ordersRes.licenseProducts as Record<
          string,
          { name: string; platform: string }
        >
      )) {
        if (!productMap.has(pid)) {
          productMap.set(pid, info);
        }
      }
    }

    if (Array.isArray(ordersRes?.orders)) {
      setOrders(ordersRes.orders as MemberOrderRow[]);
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
    const params = new URLSearchParams(window.location.search);
    if (params.get("reason") === "inactivity") {
      setAuthMessage(INACTIVITY_MESSAGE);
    }

    supabase.auth.getUser().then(async ({ data }) => {
      if (data.user && isInactivityExpired()) {
        clearInactivityTimer();
        await supabase.auth.signOut({ scope: "local" });
        setUser(null);
        setAuthMessage(INACTIVITY_MESSAGE);
        setLoading(false);
        return;
      }
      setUser(data.user ?? null);
      if (data.user) loadPortalData(data.user.id);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        const currentUser = session?.user ?? null;
        if (currentUser && isInactivityExpired()) {
          clearInactivityTimer();
          void supabase.auth.signOut({ scope: "local" });
          setUser(null);
          setAuthMessage(INACTIVITY_MESSAGE);
          return;
        }
        setUser(currentUser);
        if (currentUser) loadPortalData(currentUser.id);
      }
    );

    return () => {
      listener.subscription.unsubscribe();
    };
  }, [loadPortalData]);

  const clearPrivateData = useCallback(() => {
    setUser(null);
    setLicenses([]);
    setCopySubs([]);
    setBotRequests([]);
    setDisconnectTarget(null);
    setSelectedLicenseId("");
  }, []);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthMessage(null);

    if (authMode === "login") {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) {
        setAuthError(error.message);
      } else {
        resetInactivityTimer();
      }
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
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1644C4]">
            Client Workspace
          </p>
          <h1 className="mt-2 text-2xl font-semibold text-slate-900">
            {authMode === "login" ? "Sign In to Member Area" : "Create Client Account"}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Access your active licenses, MT5 bindings, and copytrading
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
              className="w-full rounded-md bg-[#0A1633] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1644C4]"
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
            className="mt-4 w-full text-center text-xs font-medium text-[#1644C4] hover:underline"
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
      <InactivityGuard active={Boolean(user)} onTimeout={clearPrivateData} />
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1644C4]">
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
          onClick={() => {
            clearInactivityTimer();
            void supabase.auth.signOut({ scope: "local" });
          }}
          className="inline-flex w-fit items-center gap-2 rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-[#FAFAFA]"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>

      {/* Top Summary Strip */}
      <div className="mt-8 grid grid-cols-3 divide-x divide-[#DCE3F0] rounded-lg border border-[#DCE3F0] bg-[#0A1633] text-[#FFFFFF]">
        <div className="px-4 py-3.5 sm:px-6">
          <p className="text-xs text-[#B6C3E0]">Active licenses</p>
          <p className="mt-1 font-mono text-xl font-bold text-[#FFFFFF]">
            {licenses.filter((l) => l.status === "ACTIVE").length}
          </p>
        </div>
        <div className="px-4 py-3.5 sm:px-6">
          <p className="text-xs text-[#B6C3E0]">Pending orders</p>
          <p className="mt-1 font-mono text-xl font-bold text-[#1F5BFF]">
            {orders.filter((o) => o.status === "PENDING").length}
          </p>
        </div>
        <div className="px-4 py-3.5 sm:px-6">
          <p className="text-xs text-[#B6C3E0]">On hold / paused</p>
          <p className="mt-1 font-mono text-xl font-bold text-[#FFFFFF]">
            {
              copySubs.filter(
                (s) =>
                  s.status !== "DISCONNECTED" &&
                  (s.status === "PAUSED" ||
                    s.pause_reason === "ADMIN_HOLD" ||
                    s.pause_reason === "BILLING_HOLD" ||
                    s.pause_reason === "BUFFER_DEPLETED" ||
                    s.paused_by === "ADMIN")
              ).length
            }
          </p>
        </div>
      </div>

      {/* 4-Tab Bar */}
      <div
        role="tablist"
        aria-label="Member Area sections"
        className="mt-6 flex gap-1 overflow-x-auto border-b border-[#DCE3F0]"
      >
        {(
          [
            { id: "licenses", label: "Licenses", count: licenses.length },
            { id: "copytrading", label: "Copytrading", count: copySubs.length },
            { id: "orders", label: "Orders", count: orders.length },
            { id: "custom-bots", label: "Custom bots", count: botRequests.length },
          ] as const
        ).map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`shrink-0 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1F5BFF] ${
                isActive
                  ? "border-[#1F5BFF] text-[#0A1633]"
                  : "border-transparent text-[#475569] hover:text-[#0A1633]"
              }`}
            >
              {tab.label}{" "}
              <span className="ml-1 font-mono text-xs text-[#1644C4]">
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        {/* Active Licenses */}
        <div
          className={`rounded-xl border border-[#DCE3F0] bg-[#FFFFFF] p-6 lg:col-span-2 ${
            activeTab === "licenses" ? "block" : "hidden"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-[#1644C4]" />
              <h2 className="text-lg font-semibold text-slate-900">
                Active Licenses
              </h2>
            </div>
            <Link
              href="/software"
              className="text-xs font-medium text-[#1644C4] hover:underline"
            >
              + Buy Software
            </Link>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Standalone MT5 software licenses (separate from Copytrading
            credit buffers).
          </p>

          <div className="mt-4 space-y-3">
            {licenses.length === 0 ? (
              <p className="text-sm text-slate-500">
                No active licenses found for this account yet.
              </p>
            ) : (
              licenses.map((lic) => {
                const isActive =
                  String(lic.status ?? "").toUpperCase() === "ACTIVE";
                const isExpired = Boolean(
                  lic.expires_at &&
                    new Date(lic.expires_at).getTime() <= Date.now()
                );
                const isBound = Boolean(
                  lic.bound_account_number &&
                    lic.bound_account_number.trim().length > 0
                );
                const canDownload = isActive && !isExpired && isBound;
                const dlMsg = downloadMsgById[lic.id];

                return (
                <div
                  key={lic.id}
                  className="flex flex-col gap-3 rounded-lg border border-[#E5E7EB] bg-white p-4"
                >
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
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
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <p className="font-mono text-xs font-semibold text-[#1644C4]">
                          Key: {lic.license_key}
                        </p>
                        <CopyButton value={lic.license_key} label="Copy Key" />
                      </div>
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
                    <div className="flex flex-wrap items-center gap-2">
                      {canDownload && (
                        <button
                          type="button"
                          onClick={() => handleDownloadEA(lic.id)}
                          disabled={downloadingId === lic.id}
                          className="rounded-lg bg-[#0A1633] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[#0A1633]/90 disabled:opacity-60"
                        >
                          {downloadingId === lic.id
                            ? "Preparing..."
                            : "Download EA"}
                        </button>
                      )}
                      <span className="inline-flex w-fit rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200">
                        {lic.status}
                      </span>
                    </div>
                  </div>
                  {dlMsg && (
                    <p className="text-xs font-medium text-amber-700">{dlMsg}</p>
                  )}
                  {canDownload && (
                    <p className="rounded-md bg-slate-50 px-3 py-2 text-[11px] leading-relaxed text-slate-600">
                      <span className="font-semibold text-slate-800">
                        Setup:
                      </span>{" "}
                      Copy the file to <code className="font-mono">MQL5/Experts</code>, allow
                      WebRequest for{" "}
                      <code className="font-mono">https://flagship-trader.vercel.app</code>{" "}
                      in MT5 Options, attach the EA to your chart, and enter your
                      license key.
                    </p>
                  )}
                </div>
                );
              })
            )}
          </div>
        </div>

        {/* MT5 Account Binding */}
        <div
          className={`rounded-xl border border-[#DCE3F0] bg-[#FFFFFF] p-6 ${
            activeTab === "licenses" ? "block" : "hidden"
          }`}
        >
          <div className="flex items-center gap-2">
            <Link2 className="h-5 w-5 text-[#1644C4]" />
            <h2 className="text-lg font-semibold text-slate-900">
              MT5 Binding
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-600">
            Bind once only — once linked to an MT5 account number, a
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
                MT5 Account Number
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
              className="w-full rounded-md bg-[#0A1633] px-4 py-2 text-sm font-medium text-white hover:bg-[#1644C4] disabled:cursor-not-allowed disabled:opacity-50"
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
        <div
          className={`rounded-xl border border-[#DCE3F0] bg-[#FFFFFF] p-6 lg:col-span-3 ${
            activeTab === "copytrading" ? "block" : "hidden"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-[#1644C4]" />
              <h2 className="text-lg font-semibold text-slate-900">
                Copytrading Subscriptions
              </h2>
            </div>
            <Link
              href="/systems"
              className="text-xs font-medium text-[#1644C4] hover:underline"
            >
              + Add Strategy
            </Link>
          </div>
          {subActionError && (
            <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
              {subActionError}
            </div>
          )}
          <MemberWalletCard
            onWalletLoaded={setSharedWallet}
            minRequiredUsd={copySubs
              .filter((s) => s.status !== "DISCONNECTED")
              .reduce((maxMin, s) => {
                const m = Math.max(
                  10,
                  Math.ceil(Math.max(500, s.account_balance_usd ?? 500) / 500) *
                    10
                );
                return Math.max(maxMin, m);
              }, 10)}
            selectedProvider={selectedProvider}
            onProviderChange={setSelectedProvider}
            topUpDisabled={updatingSubId === "wallet-topup"}
            onTopUp={
              copySubs.find((s) => s.status !== "DISCONNECTED")
                ? async (currentBalance) => {
                    const targetSub = copySubs.find(
                      (s) => s.status !== "DISCONNECTED"
                    );
                    if (!targetSub || !user?.email) {
                      setSubActionError(
                        "Please sign in again to top up your shared wallet."
                      );
                      return;
                    }
                    const highestMin = copySubs
                      .filter((s) => s.status !== "DISCONNECTED")
                      .reduce((maxMin, s) => {
                        const m = Math.max(
                          20,
                          Math.ceil(
                            Math.max(500, s.account_balance_usd ?? 500) / 500
                          ) * 20
                        );
                        return Math.max(maxMin, m);
                      }, 20);
                    const shortfall = Math.max(
                      20,
                      Math.ceil(highestMin - currentBalance)
                    );
                    setSubActionError(null);
                    setUpdatingSubId("wallet-topup");
                    try {
                      const { data: sessionData } =
                        await supabase.auth.getSession();
                      const token = sessionData.session?.access_token;
                      if (!token) {
                        setSubActionError(
                          "Please sign in again to top up your shared wallet."
                        );
                        return;
                      }
                      const res = await fetch("/api/payments/initialize", {
                        method: "POST",
                        headers: {
                          "Content-Type": "application/json",
                          Authorization: `Bearer ${token}`,
                        },
                        body: JSON.stringify({
                          payment_type: "BUFFER_TOPUP",
                          provider: selectedProvider,
                          subscription_id: targetSub.id,
                          amount_usd: shortfall,
                          email: user.email,
                        }),
                      });
                      const data = await res.json().catch(() => ({}));
                      if (!res.ok) {
                        setSubActionError(
                          data.error || "Unable to start wallet top-up."
                        );
                        return;
                      }
                      if (data.checkout_url) {
                        window.location.href = data.checkout_url;
                      } else {
                        setActiveTab("orders");
                        void loadPortalData(user.id);
                      }
                    } catch {
                      setSubActionError(
                        "Network error while starting wallet top-up."
                      );
                    } finally {
                      setUpdatingSubId(null);
                    }
                  }
                : undefined
            }
          />
          <div className="mt-4 space-y-3">
            {copySubs.length === 0 ? (
              <p className="text-sm text-slate-500">
                No active copytrading subscriptions yet.
              </p>
            ) : (
              copySubs.map((sub) => {
                const minRequiredBuffer = Math.max(
                  10,
                  Math.ceil(Math.max(500, sub.account_balance_usd ?? 500) / 500) *
                    10
                );
                const currentBuffer = sub.credit_buffer_usd ?? 0;
                const pauseReason = String(
                  sub.pause_reason ?? "NONE"
                ).toUpperCase();
                const isBufferDepleted = pauseReason === "BUFFER_DEPLETED";
                const graceStartMs = sub.grace_started_at
                  ? Date.parse(sub.grace_started_at)
                  : NaN;
                const graceExpiresMs = Number.isFinite(graceStartMs)
                  ? graceStartMs + GRACE_PERIOD_MS
                  : NaN;
                const inBufferGrace =
                  isBufferDepleted &&
                  Number.isFinite(graceExpiresMs) &&
                  Date.now() < graceExpiresMs;
                const graceExpiryTime = inBufferGrace
                  ? new Date(graceExpiresMs).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : null;
                const isUnapproved =
                  String(
                    sub.verification_status ?? "PENDING_VERIFICATION"
                  ).toUpperCase() !== "APPROVED";
                const isAdminOrBillingLocked =
                  sub.paused_by === "ADMIN" ||
                  ["BILLING_HOLD", "BUFFER_DEPLETED", "ADMIN_HOLD"].includes(
                    pauseReason
                  );
                const clientHighestMin = copySubs
                  .filter((s) => s.status !== "DISCONNECTED")
                  .reduce(
                    (maxMin, s) =>
                      Math.max(
                        maxMin,
                        Math.max(
                          10,
                          Math.ceil(
                            Math.max(500, s.account_balance_usd ?? 500) / 500
                          ) * 10
                        )
                      ),
                    10
                  );
                const walletBlocksResume =
                  sharedWallet !== null &&
                  (sharedWallet.owedFeesUsd > 0 ||
                    sharedWallet.balanceUsd < clientHighestMin);
                const resumeLocked =
                  sub.status === "PAUSED" &&
                  !inBufferGrace &&
                  (isUnapproved ||
                    isAdminOrBillingLocked ||
                    walletBlocksResume);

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
                            {sub.status === "CONNECTING" ||
                            sub.verification_status === "PENDING_VERIFICATION"
                              ? "Pending verification"
                              : sub.verification_status === "REJECTED"
                                ? "Rejected"
                                : sub.status}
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
                        {(sub.status === "ACTIVE" ||
                          (sub.status === "PAUSED" && inBufferGrace)) && (
                          <button
                            type="button"
                            disabled={updatingSubId === sub.id}
                            onClick={() => handleCopyStatus(sub.id, "PAUSED")}
                            className="rounded border border-[#E5E7EB] bg-[#FAFAFA] px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                          >
                            Pause
                          </button>
                        )}
                        {sub.status === "PAUSED" && !inBufferGrace && (
                          <button
                            type="button"
                            disabled={updatingSubId === sub.id || resumeLocked}
                            onClick={() => handleCopyStatus(sub.id, "ACTIVE")}
                            className="rounded border border-[#1F5BFF]/40 bg-amber-50 px-2.5 py-1 text-xs font-medium text-[#1644C4] hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50"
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

                    {/* Strategy HWM Summary Strip */}
                    <div className="grid grid-cols-2 gap-3 rounded-md border border-[#E5E7EB] bg-[#FAFAFA] p-3 text-xs">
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
                      const gainCents = Math.max(
                        0,
                        Math.round((netPnl - hwm) * 100)
                      );
                      const accruedFee = inDrawdown
                        ? 0
                        : Math.floor((gainCents * 3 + 5) / 10) / 100;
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

                    {sub.status !== "DISCONNECTED" && (
                      <UpdateTradingPasswordCard
                        subscriptionId={sub.id}
                        accountNumber={sub.account_number}
                        brokerServer={sub.broker_server}
                        verificationStatus={sub.verification_status}
                        rejectionReason={sub.rejection_reason}
                        passwordResetAllowed={sub.password_reset_allowed}
                        onUpdated={() => {
                          if (user) {
                            void loadPortalData(user.id);
                          }
                        }}
                      />
                    )}

                    {/* Lock Banner */}
                    {isAdminOrBillingLocked && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                        <span>
                          {inBufferGrace
                            ? `Credit used up. New trades can still open until ${graceExpiryTime}. Top up your shared wallet to continue, or pause now.`
                            : isBufferDepleted
                              ? "Credit used up. Top up your shared wallet to resume copying."
                              : `Locked (${pauseReason.replace("_", " ")}): Resume is disabled until billing/admin clearance. Any open position sequence completes normally before new cycles pause.`}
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
                            disabled={updatingSubId === sub.id}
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
                                const walletBalance =
                                  sharedWallet?.balanceUsd ?? 0;
                                const owedFees = sharedWallet?.owedFeesUsd ?? 0;
                                const shortfall = Math.max(
                                  20,
                                  Math.ceil(
                                    minRequiredBuffer - walletBalance + owedFees
                                  )
                                );
                                const res = await fetch("/api/payments/initialize", {
                                  method: "POST",
                                  headers: {
                                    "Content-Type": "application/json",
                                    Authorization: `Bearer ${token}`,
                                  },
                                  body: JSON.stringify({
                                    provider: selectedProvider,
                                    payment_type: "BUFFER_TOPUP",
                                    subscription_id: sub.id,
                                    amount_usd: shortfall,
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
                                    provider: (data.provider === "crypto_usdt"
                                      ? "crypto_usdt"
                                      : "manual_bank"),
                                    reference: data.reference,
                                    title: data.instructions.title,
                                    lines: data.instructions.lines ?? [],
                                    note: data.instructions.note,
                                    clientMarkedSentAt: data.client_marked_sent_at ?? null,
                                    clientProof: data.client_proof ?? null,
                                  });
                                  setClientProofInput(data.client_proof ?? "");
                                  setSubmittedTopupSubIds((prev) =>
                                    prev.includes(sub.id) ? prev : [...prev, sub.id]
                                  );
                                } else {
                                  setSubActionError("Unexpected response from payment initializer.");
                                }
                              } catch {
                                setSubActionError("Network error while initializing buffer top-up.");
                              } finally {
                                setUpdatingSubId(null);
                              }
                            }}
                            className="shrink-0 rounded bg-[#0A1633] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#1644C4] disabled:opacity-50"
                          >
                            {updatingSubId === sub.id
                              ? "Generating..."
                              : submittedTopupSubIds.includes(sub.id)
                                ? "View Payment Details"
                                : "Top Up Buffer"}
                          </button>
                        </div>
                      </div>
                    )}
                    {pendingTopup && pendingTopup.subId === sub.id && (
                      <div className="mt-2 rounded border border-indigo-200 bg-indigo-50 p-3 text-[11px] text-slate-800">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-semibold text-[#1644C4]">
                            {pendingTopup.title}
                          </p>
                          <span className="rounded bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-[#1644C4] ring-1 ring-indigo-200">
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
                        <p className="mt-1.5 font-medium text-[#1644C4]">
                          Send the exact amount shown above, keep your receipt or TxID, and your buffer will be credited after admin approval.
                        </p>
                        {pendingTopup.clientMarkedSentAt ? (
                          <div className="mt-3 rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-medium text-emerald-800">
                            Payment submitted, awaiting admin verification.
                            {pendingTopup.clientProof && (
                              <span className="mt-0.5 block font-mono text-[10px] text-emerald-700">
                                {pendingTopup.provider === "crypto_usdt"
                                  ? `TxID: ${pendingTopup.clientProof}`
                                  : `Sender: ${pendingTopup.clientProof}`}
                              </span>
                            )}
                          </div>
                        ) : (
                          <div className="mt-3 space-y-2 border-t border-indigo-200/70 pt-2.5">
                            <input
                              type="text"
                              maxLength={100}
                              value={clientProofInput}
                              onChange={(e) => setClientProofInput(e.target.value)}
                              placeholder={
                                pendingTopup.provider === "crypto_usdt"
                                  ? "Optional: paste USDT TxID"
                                  : "Optional: sender name on bank transfer"
                              }
                              className="w-full rounded border border-indigo-200 bg-white px-2.5 py-1.5 text-[11px] text-slate-800 placeholder:text-slate-400"
                            />
                            {pendingTopup.provider === "manual_bank" && (
                              <div className="space-y-1">
                                <label className="block text-[11px] font-medium text-slate-700">
                                  Attach receipt (optional, JPG/PNG, max 4 MB)
                                </label>
                                <input
                                  type="file"
                                  accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                                  disabled={
                                    uploadingReceiptRef ===
                                    pendingTopup.reference
                                  }
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) {
                                      handleUploadReceipt(
                                        pendingTopup.reference,
                                        file
                                      );
                                    }
                                  }}
                                  className="block w-full text-[11px] text-slate-600 file:mr-2 file:rounded file:border-0 file:bg-[#0A1633] file:px-2.5 file:py-1 file:text-[11px] file:font-medium file:text-white hover:file:bg-[#0A1633]/90 disabled:opacity-60"
                                />
                                {receiptMsgByRef[pendingTopup.reference] && (
                                  <p
                                    className={`text-[11px] font-medium ${
                                      receiptMsgByRef[pendingTopup.reference].ok
                                        ? "text-emerald-700"
                                        : "text-red-700"
                                    }`}
                                  >
                                    {
                                      receiptMsgByRef[pendingTopup.reference]
                                        .text
                                    }
                                  </p>
                                )}
                              </div>
                            )}
                            <button
                              type="button"
                              disabled={markingSentRef === pendingTopup.reference}
                              onClick={async () => {
                                setSubActionError(null);
                                setMarkingSentRef(pendingTopup.reference);
                                try {
                                  const { data: sessionData } =
                                    await supabase.auth.getSession();
                                  const token = sessionData.session?.access_token;
                                  if (!token) {
                                    setSubActionError(
                                      "Please sign in again to confirm your payment."
                                    );
                                    return;
                                  }
                                  const res = await fetch(
                                    `/api/payments/${encodeURIComponent(pendingTopup.reference)}/mark-sent`,
                                    {
                                      method: "POST",
                                      headers: {
                                        "Content-Type": "application/json",
                                        Authorization: `Bearer ${token}`,
                                      },
                                      body: JSON.stringify({
                                        client_proof: clientProofInput.trim(),
                                      }),
                                    }
                                  );
                                  const data = await res.json().catch(() => ({}));
                                  if (!res.ok) {
                                    setSubActionError(
                                      data.error ||
                                        "Unable to confirm payment right now."
                                    );
                                    return;
                                  }
                                  setPendingTopup((prev) =>
                                    prev && prev.reference === pendingTopup.reference
                                      ? {
                                          ...prev,
                                          clientMarkedSentAt:
                                            data.client_marked_sent_at ||
                                            new Date().toISOString(),
                                          clientProof: data.client_proof ?? null,
                                        }
                                      : prev
                                  );
                                } catch {
                                  setSubActionError(
                                    "Network error while confirming payment."
                                  );
                                } finally {
                                  setMarkingSentRef(null);
                                }
                              }}
                              className="rounded bg-emerald-700 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                            >
                              {markingSentRef === pendingTopup.reference
                                ? "Submitting..."
                                : "I have made the payment"}
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Custom Bot Request Tracker */}
        <div
          className={`rounded-xl border border-[#DCE3F0] bg-[#FFFFFF] p-6 lg:col-span-3 ${
            activeTab === "custom-bots" ? "block" : "hidden"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Wrench className="h-5 w-5 text-[#1644C4]" />
              <h2 className="text-lg font-semibold text-slate-900">
                Custom Bot Tracker
              </h2>
            </div>
            <Link
              href="/bot-studio"
              className="text-xs font-medium text-[#1644C4] hover:underline"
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
                    <p className="mt-2 font-mono text-xs font-semibold text-[#1644C4]">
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

      {/* My Orders */}
      <section
        className={`mt-8 rounded-xl border border-[#DCE3F0] bg-[#FFFFFF] p-6 ${
          activeTab === "orders" ? "block" : "hidden"
        }`}
      >
        <h2 className="text-lg font-semibold text-slate-900">
          My Orders ({orders.length})
        </h2>
        <p className="mt-1 text-xs text-slate-600">
          Track your pending, approved, and rejected license and buffer top-up
          orders.
        </p>
        {orderActionError && (
          <div className="mt-3 rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {orderActionError}
          </div>
        )}
        {orders.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">
            You have no orders yet.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {orders.map((order) => {
              const isPending = order.status === "PENDING";
              const isOpen = openOrderRef === order.reference;
              const isLicense = order.payment_type === "LICENSE_PURCHASE";
              const proofVal =
                orderProofInputs[order.reference] ?? order.client_proof ?? "";

              return (
                <div
                  key={order.reference}
                  className="rounded-lg border border-[#E5E7EB] bg-white p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-[#1644C4]">
                          {order.reference}
                        </span>
                        <CopyButton value={order.reference} label="Copy Ref" />
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ring-1 ${
                            order.status === "APPROVED"
                              ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                              : order.status === "REJECTED"
                                ? "bg-red-50 text-red-700 ring-red-200"
                                : "bg-amber-50 text-amber-800 ring-amber-200"
                          }`}
                        >
                          {order.status}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium uppercase text-slate-600 ring-1 ring-slate-200">
                          {order.payment_type.replace("_", " ")}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">
                        ${order.amount_usd.toFixed(2)}
                        {order.amount_ngn != null
                          ? ` (₦${order.amount_ngn.toLocaleString("en-NG")})`
                          : ""}{" "}
                        · {order.provider.replace("_", " ")} ·{" "}
                        {new Date(order.created_at).toLocaleString()}
                        {isLicense && order.product_name
                          ? ` · ${order.product_name}`
                          : ""}
                        {isLicense && order.bound_account_number
                          ? ` · Acct: ${order.bound_account_number}`
                          : ""}
                      </p>
                    </div>
                    {isPending && (
                      <button
                        type="button"
                        onClick={() =>
                          setOpenOrderRef(isOpen ? null : order.reference)
                        }
                        className="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        {isOpen ? "Hide Details" : "View Instructions"}
                      </button>
                    )}
                  </div>

                  {isPending && isOpen && (
                    <div className="mt-3 rounded border border-indigo-200 bg-indigo-50 p-3 text-[11px] text-slate-800">
                      <p className="font-semibold text-[#1644C4]">
                        {order.instructions.title}
                      </p>
                      <ul className="mt-2 space-y-1 font-mono text-[11px]">
                        {order.instructions.lines.map((line) => (
                          <li key={line}>{line}</li>
                        ))}
                      </ul>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <CopyButton
                          value={order.reference}
                          label="Copy Reference"
                        />
                        {order.instructions.bank_account_number &&
                          order.instructions.bank_account_number !==
                            "Not configured" && (
                            <CopyButton
                              value={order.instructions.bank_account_number}
                              label="Copy Bank Account"
                            />
                          )}
                        {order.instructions.usdt_trc20_address &&
                          order.instructions.usdt_trc20_address !==
                            "Not configured" && (
                            <CopyButton
                              value={order.instructions.usdt_trc20_address}
                              label="Copy TRC20"
                            />
                          )}
                        {order.instructions.usdt_bep20_address &&
                          order.instructions.usdt_bep20_address !==
                            "Not configured" && (
                            <CopyButton
                              value={order.instructions.usdt_bep20_address}
                              label="Copy BEP20"
                            />
                          )}
                      </div>
                      {order.client_marked_sent_at ? (
                        <div className="mt-3 rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-medium text-emerald-800">
                          Payment submitted, awaiting admin verification.
                          {order.client_proof && (
                            <span className="mt-0.5 block font-mono text-[10px] text-emerald-700">
                              {order.provider === "crypto_usdt"
                                ? `TxID: ${order.client_proof}`
                                : `Sender: ${order.client_proof}`}
                            </span>
                          )}
                        </div>
                      ) : (
                        <div className="mt-3 space-y-2 border-t border-indigo-200/70 pt-2.5">
                          <input
                            type="text"
                            maxLength={100}
                            value={proofVal}
                            onChange={(e) =>
                              setOrderProofInputs((prev) => ({
                                ...prev,
                                [order.reference]: e.target.value,
                              }))
                            }
                            placeholder={
                              order.provider === "crypto_usdt"
                                ? "Optional: paste USDT TxID"
                                : "Optional: sender name on bank transfer"
                            }
                            className="w-full rounded border border-indigo-200 bg-white px-2.5 py-1.5 text-[11px] text-slate-800 placeholder:text-slate-400"
                          />
                          {order.provider === "manual_bank" && (
                            <div className="space-y-1">
                              <label className="block text-[11px] font-medium text-slate-700">
                                Attach receipt (optional, JPG/PNG, max 4 MB)
                              </label>
                              <input
                                type="file"
                                accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                                disabled={
                                  uploadingReceiptRef === order.reference
                                }
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    handleUploadReceipt(order.reference, file);
                                  }
                                }}
                                className="block w-full text-[11px] text-slate-600 file:mr-2 file:rounded file:border-0 file:bg-[#0A1633] file:px-2.5 file:py-1 file:text-[11px] file:font-medium file:text-white hover:file:bg-[#0A1633]/90 disabled:opacity-60"
                              />
                              {receiptMsgByRef[order.reference] && (
                                <p
                                  className={`text-[11px] font-medium ${
                                    receiptMsgByRef[order.reference].ok
                                      ? "text-emerald-700"
                                      : "text-red-700"
                                  }`}
                                >
                                  {receiptMsgByRef[order.reference].text}
                                </p>
                              )}
                            </div>
                          )}
                          <button
                            type="button"
                            disabled={markingSentRef === order.reference}
                            onClick={async () => {
                              setOrderActionError(null);
                              setMarkingSentRef(order.reference);
                              try {
                                const { data: sessionData } =
                                  await supabase.auth.getSession();
                                const token = sessionData.session?.access_token;
                                if (!token) {
                                  setOrderActionError(
                                    "Please sign in again to confirm your payment."
                                  );
                                  return;
                                }
                                const res = await fetch(
                                  `/api/payments/${encodeURIComponent(order.reference)}/mark-sent`,
                                  {
                                    method: "POST",
                                    headers: {
                                      "Content-Type": "application/json",
                                      Authorization: `Bearer ${token}`,
                                    },
                                    body: JSON.stringify({
                                      client_proof: proofVal.trim(),
                                    }),
                                  }
                                );
                                const data = await res.json().catch(() => ({}));
                                if (!res.ok) {
                                  setOrderActionError(
                                    data.error ||
                                      "Unable to confirm payment right now."
                                  );
                                  return;
                                }
                                setOrders((prev) =>
                                  prev.map((o) =>
                                    o.reference === order.reference
                                      ? {
                                          ...o,
                                          client_marked_sent_at:
                                            data.client_marked_sent_at ||
                                            new Date().toISOString(),
                                          client_proof:
                                            data.client_proof ?? null,
                                        }
                                      : o
                                  )
                                );
                              } catch {
                                setOrderActionError(
                                  "Network error while confirming payment."
                                );
                              } finally {
                                setMarkingSentRef(null);
                              }
                            }}
                            className="rounded bg-emerald-700 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                          >
                            {markingSentRef === order.reference
                              ? "Submitting..."
                              : "I have made the payment"}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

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
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1644C4]">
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
