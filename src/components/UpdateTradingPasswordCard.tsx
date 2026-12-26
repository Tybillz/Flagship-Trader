"use client";

import { useState } from "react";
import { KeyRound, AlertTriangle } from "lucide-react";
import { supabase } from "@/lib/supabase/client";

export function UpdateTradingPasswordCard({
  subscriptionId,
  accountNumber,
  brokerServer,
  verificationStatus,
  rejectionReason,
  passwordResetAllowed,
  onUpdated,
}: {
  subscriptionId: string;
  accountNumber: string;
  brokerServer: string;
  verificationStatus?: string | null;
  rejectionReason?: string | null;
  passwordResetAllowed?: boolean | null;
  onUpdated?: () => void;
}) {
  const status = String(verificationStatus ?? "PENDING_VERIFICATION").toUpperCase();
  const isRejected = status === "REJECTED";
  const canUpdatePassword = isRejected || Boolean(passwordResetAllowed);

  const [open, setOpen] = useState(isRejected);
  const [account, setAccount] = useState(accountNumber);
  const [server, setServer] = useState(brokerServer);
  const [password, setPassword] = useState("");
  const [consent, setConsent] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) {
        setError("Session expired. Please sign in again.");
        return;
      }

      const url = isRejected
        ? `/api/copytrading/${encodeURIComponent(subscriptionId)}/resubmit`
        : `/api/copytrading/${encodeURIComponent(subscriptionId)}/credential`;
      const method = isRejected ? "POST" : "PUT";
      const payload = isRejected
        ? {
            account_number: account.trim(),
            broker_server: server.trim(),
            trading_password: password,
            password_consent: consent,
          }
        : {
            trading_password: password,
            password_consent: consent,
          };

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Unable to submit trading credentials.");
        return;
      }

      setPassword("");
      setConsent(false);
      setSaved(true);
      setOpen(false);
      onUpdated?.();
    } catch {
      setError("Network error while submitting trading credentials.");
    } finally {
      setSaving(false);
    }
  };

  if (!canUpdatePassword) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#E5E7EB] bg-[#FAFAFA] px-3 py-2 text-xs text-slate-600">
        <div className="flex items-center gap-1.5">
          <KeyRound className="h-3.5 w-3.5 text-slate-500" />
          <span>
            MT5 master (trading) password saved and locked. Contact an admin to
            request a new password if it needs to be changed.
          </span>
        </div>
        {saved && (
          <span className="font-medium text-emerald-700">Submitted</span>
        )}
      </div>
    );
  }

  return (
    <div
      className={`rounded-md border p-3 text-xs ${
        isRejected
          ? "border-red-200 bg-red-50/70"
          : "border-[#E5E7EB] bg-[#FAFAFA]"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-slate-800">
          {isRejected ? (
            <AlertTriangle className="h-3.5 w-3.5 text-red-700" />
          ) : (
            <KeyRound className="h-3.5 w-3.5 text-[#1644C4]" />
          )}
          <span className="font-medium">
            {isRejected
              ? `Verification rejected${rejectionReason ? `: ${rejectionReason}` : ""}`
              : "Admin requested a new MT5 trading password"}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {saved && (
            <span className="font-medium text-emerald-700">Submitted</span>
          )}
          <button
            type="button"
            onClick={() => {
              setOpen((v) => !v);
              setError(null);
              setSaved(false);
              setPassword("");
              setConsent(false);
            }}
            className="rounded border border-[#E5E7EB] bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
          >
            {open ? "Cancel" : isRejected ? "Correct & Resubmit" : "Submit New Password"}
          </button>
        </div>
      </div>

      {open && (
        <form onSubmit={handleSave} className="mt-3 space-y-2.5">
          {error && (
            <div className="rounded border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] text-red-800">
              {error}
            </div>
          )}

          {isRejected && (
            <div className="grid gap-2.5 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] font-medium text-slate-700">
                  MT5 account number
                </label>
                <input
                  type="text"
                  required
                  value={account}
                  onChange={(e) => setAccount(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-700">
                  Broker server
                </label>
                <input
                  type="text"
                  required
                  value={server}
                  onChange={(e) => setServer(e.target.value)}
                  className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs text-slate-900"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-medium text-slate-700">
              New MT5 master (trading) password
            </label>
            <input
              type="password"
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter MT5 trading password"
              className="mt-1 w-full rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs text-slate-900"
            />
          </div>
          <label className="flex items-start gap-2 text-[11px] leading-relaxed text-slate-600">
            <input
              type="checkbox"
              required
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded border-slate-300"
            />
            <span>
              I understand this password allows trading on my MT5 account. I
              confirm this is not my broker portal password (which must never be
              shared).
            </span>
          </label>
          <button
            type="submit"
            disabled={saving}
            className="rounded-md bg-[#0A1633] px-3 py-1.5 text-[11px] font-medium text-white hover:bg-[#1644C4] disabled:opacity-50"
          >
            {saving
              ? "Submitting..."
              : isRejected
                ? "Resubmit for Verification"
                : "Submit Encrypted Password"}
          </button>
        </form>
      )}
    </div>
  );
}
