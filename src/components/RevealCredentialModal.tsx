"use client";

import { useState } from "react";
import { KeyRound, X } from "lucide-react";
import { supabase } from "@/lib/supabase/client";

export function RevealCredentialButton({
  subscriptionId,
  accountNumber,
}: {
  subscriptionId: string;
  accountNumber: string;
}) {
  const [open, setOpen] = useState(false);
  const [adminPassword, setAdminPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<string | null>(null);

  const close = () => {
    setOpen(false);
    setAdminPassword("");
    setError(null);
    setRevealed(null);
  };

  const handleReveal = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) {
        setError("Session expired. Please sign in again.");
        return;
      }

      const res = await fetch(
        `/api/admin/copy-subscriptions/${encodeURIComponent(subscriptionId)}/reveal-credential`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ admin_password: adminPassword }),
        }
      );

      const data = await res.json().catch(() => ({}));
      setAdminPassword("");

      if (!res.ok) {
        setError(data.error || "Unable to reveal credential.");
        return;
      }

      setRevealed(typeof data.password === "string" ? data.password : null);
    } catch {
      setAdminPassword("");
      setError("Network error while verifying admin password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
      >
        <KeyRound className="h-3.5 w-3.5" />
        Reveal Password
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-lg border border-slate-200 bg-white p-5 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Reveal MT5 Password
                </h3>
                <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                  Account: {accountNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={close}
                aria-label="Close"
                className="rounded p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {error && (
              <div className="mt-3 rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                {error}
              </div>
            )}

            {revealed !== null ? (
              <div className="mt-4 space-y-3">
                <p className="text-[11px] text-slate-600">
                  This reveal has been logged. Hide or close when finished.
                </p>
                <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 select-all">
                  {revealed}
                </div>
                <button
                  type="button"
                  onClick={close}
                  className="w-full rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                >
                  Hide &amp; Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleReveal} className="mt-4 space-y-3">
                <p className="text-xs text-slate-600">
                  Re-enter your admin password to reveal this trading password.
                  Every reveal is recorded in the audit log.
                </p>
                <input
                  type="password"
                  autoComplete="current-password"
                  required
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder="Your admin password"
                  className="w-full rounded-md border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={close}
                    className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    {loading ? "Verifying..." : "Verify & Reveal"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
