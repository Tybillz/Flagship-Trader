"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase/client";

export function AdminWalletPanel({
  subscriptionId,
  clientLabel,
}: {
  subscriptionId: string;
  clientLabel: string;
}) {
  const [deltaInput, setDeltaInput] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [pendingRef, setPendingRef] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const parsedDelta = Number(deltaInput);
  const isValid = Number.isFinite(parsedDelta) && parsedDelta !== 0;

  const startConfirm = () => {
    setError(null);
    setStatusMsg(null);
    if (!isValid) {
      setError("Enter a non-zero USD amount (use negative to deduct).");
      return;
    }
    setPendingRef(
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`
    );
    setConfirming(true);
  };

  const applyAdjustment = async () => {
    if (!pendingRef || !isValid || busy) return;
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
          body: JSON.stringify({
            wallet_delta: Number(parsedDelta.toFixed(2)),
            reference: pendingRef,
          }),
        }
      );

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Failed to adjust wallet.");
        return;
      }

      const newBal = Number(data.wallet?.balance_after ?? 0);
      const owed = Number(data.wallet?.owed_after ?? 0);
      setStatusMsg(
        `Wallet updated: $${newBal.toFixed(2)}${owed > 0 ? ` (Owed: $${owed.toFixed(2)})` : ""}`
      );
      setDeltaInput("");
      setConfirming(false);
      setPendingRef(null);
    } catch {
      setError("Network error while adjusting wallet.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-2 flex flex-wrap items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
      <span className="font-medium text-slate-700">
        Shared Wallet ({clientLabel})
      </span>
      <input
        type="number"
        step={0.01}
        value={deltaInput}
        disabled={busy || confirming}
        onChange={(e) => {
          setDeltaInput(e.target.value);
          setError(null);
          setStatusMsg(null);
        }}
        placeholder="+/- USD"
        className="w-28 rounded border border-slate-300 bg-white px-2 py-1 font-mono text-xs"
      />
      {!confirming ? (
        <button
          type="button"
          onClick={startConfirm}
          className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 hover:bg-slate-100"
        >
          Add or deduct credit
        </button>
      ) : (
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-medium text-amber-800">
            Apply {parsedDelta > 0 ? "+" : ""}${parsedDelta.toFixed(2)}?
          </span>
          <button
            type="button"
            disabled={busy}
            onClick={applyAdjustment}
            className="rounded bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {busy ? "Applying..." : "Confirm"}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setConfirming(false);
              setPendingRef(null);
            }}
            className="rounded border border-slate-300 bg-white px-2 py-1 text-[11px] text-slate-700 hover:bg-slate-100"
          >
            Cancel
          </button>
        </div>
      )}
      {statusMsg && (
        <span className="font-mono text-[11px] font-medium text-emerald-700">
          {statusMsg}
        </span>
      )}
      {error && <span className="text-[11px] text-red-700">{error}</span>}
    </div>
  );
}
