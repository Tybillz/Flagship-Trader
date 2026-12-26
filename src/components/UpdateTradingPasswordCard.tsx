"use client";

import { useState } from "react";
import { KeyRound } from "lucide-react";
import { supabase } from "@/lib/supabase/client";

export function UpdateTradingPasswordCard({
  subscriptionId,
}: {
  subscriptionId: string;
}) {
  const [open, setOpen] = useState(false);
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

      const res = await fetch(
        `/api/copytrading/${encodeURIComponent(subscriptionId)}/credential`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            trading_password: password,
            password_consent: consent,
          }),
        }
      );

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Unable to update MT5 trading password.");
        return;
      }

      setPassword("");
      setConsent(false);
      setSaved(true);
      setOpen(false);
    } catch {
      setError("Network error while updating MT5 trading password.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-md border border-[#E5E7EB] bg-[#FAFAFA] p-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-slate-700">
          <KeyRound className="h-3.5 w-3.5 text-[#1644C4]" />
          <span className="font-medium">MT5 master (trading) password</span>
        </div>
        <div className="flex items-center gap-2">
          {saved && (
            <span className="font-medium text-emerald-700">Updated</span>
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
            {open ? "Cancel" : "Add / Update"}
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
          <div>
            <label className="block text-[11px] font-medium text-slate-600">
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
            {saving ? "Saving..." : "Save Encrypted Password"}
          </button>
        </form>
      )}
    </div>
  );
}
