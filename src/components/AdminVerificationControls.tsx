"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase/client";

const REJECTION_OPTIONS = [
  { value: "WRONG_PASSWORD", label: "Wrong password" },
  { value: "WRONG_ACCOUNT_NUMBER", label: "Wrong account number" },
  { value: "WRONG_SERVER", label: "Wrong server" },
  { value: "READ_ONLY_PASSWORD", label: "Read-only (investor) password" },
];

export function AdminVerificationControls({
  subscriptionId,
  verificationStatus,
  passwordResetAllowed,
  onUpdated,
}: {
  subscriptionId: string;
  verificationStatus?: string | null;
  passwordResetAllowed?: boolean | null;
  onUpdated: (updated: Record<string, unknown>) => void;
}) {
  const [rejectOpen, setRejectOpen] = useState(false);
  const [reason, setReason] = useState(REJECTION_OPTIONS[0].value);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runAction = async (payload: Record<string, unknown>) => {
    setBusy(true);
    setError(null);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) {
        setError("Session expired.");
        return;
      }

      const res = await fetch(
        `/api/admin/copy-subscriptions/${encodeURIComponent(subscriptionId)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Action failed.");
        return;
      }

      setRejectOpen(false);
      if (data.subscription) {
        onUpdated(data.subscription);
      }
    } catch {
      setError("Network error.");
    } finally {
      setBusy(false);
    }
  };

  const status = String(verificationStatus ?? "PENDING_VERIFICATION").toUpperCase();

  return (
    <div className="flex flex-col items-end gap-1.5">
      <div className="flex flex-wrap items-center gap-2">
        {status !== "APPROVED" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => runAction({ action: "APPROVE" })}
            className="rounded-md bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
          >
            Approve
          </button>
        )}
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setRejectOpen((v) => !v);
            setError(null);
          }}
          className="rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
        >
          Reject
        </button>
        <button
          type="button"
          disabled={busy || Boolean(passwordResetAllowed)}
          onClick={() => runAction({ action: "REQUEST_NEW_PASSWORD" })}
          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          {passwordResetAllowed ? "New Password Requested" : "Request new password"}
        </button>
      </div>

      {rejectOpen && (
        <div className="flex flex-wrap items-center gap-2 rounded-md border border-red-200 bg-red-50 p-2">
          <select
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="rounded border border-red-200 bg-white px-2 py-1 text-xs text-slate-900"
          >
            {REJECTION_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              runAction({ action: "REJECT", rejection_reason: reason })
            }
            className="rounded bg-red-700 px-2.5 py-1 text-xs font-medium text-white hover:bg-red-800 disabled:opacity-50"
          >
            Confirm Reject
          </button>
        </div>
      )}

      {error && <span className="text-[11px] text-red-700">{error}</span>}
    </div>
  );
}
