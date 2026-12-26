"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";

interface FeeDraft {
  id: string;
  subscription_id: string;
  settlement_date: string;
  deal_count: number;
  cumulative_net_pnl_usd: number;
  prev_hwm_usd: number;
  new_hwm_usd: number;
  gain_usd: number;
  fee_usd: number;
  status: "DRAFT" | "APPROVED" | "REJECTED";
  subscription: {
    account_number: string;
    broker_server: string;
    strategy_name: string;
  } | null;
}

export function AdminReporterKeyButtons({
  subscriptionId,
}: {
  subscriptionId: string;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [issuedKey, setIssuedKey] = useState<string | null>(null);

  const callApi = async (method: "POST" | "DELETE") => {
    setBusy(true);
    setMessage(null);
    setIssuedKey(null);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) {
        setMessage("Session expired.");
        return;
      }
      const res = await fetch(
        `/api/admin/copy-subscriptions/${subscriptionId}/reporter-key`,
        {
          method,
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage(data.error || "Request failed.");
        return;
      }
      if (method === "POST" && data.reporter_key) {
        setIssuedKey(data.reporter_key);
        setMessage(`Key prefix ${data.reporter_key_prefix} generated (copy once).`);
      } else {
        setMessage("Reporter key revoked.");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={busy}
        onClick={() => callApi("POST")}
        className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
      >
        Generate Reporter Key
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => callApi("DELETE")}
        className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
      >
        Revoke Key
      </button>
      {message && <span className="text-[11px] text-slate-600">{message}</span>}
      {issuedKey && (
        <input
          readOnly
          value={issuedKey}
          onFocus={(e) => e.currentTarget.select()}
          className="w-64 rounded border border-amber-300 bg-amber-50 px-2 py-1 font-mono text-[11px] text-amber-950"
          aria-label="Generated reporter key (shown once)"
        />
      )}
    </div>
  );
}

export function AdminHwmDraftsPanel() {
  const [drafts, setDrafts] = useState<FeeDraft[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) return;
      const res = await fetch("/api/admin/settlements", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Failed to load drafts.");
        return;
      }
      setDrafts(Array.isArray(data.drafts) ? data.drafts : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const act = async (draftId: string, action: "approve" | "reject") => {
    setBusyId(draftId);
    setError(null);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) return;
      const res = await fetch(`/api/admin/settlements/${draftId}/${action}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({}),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || `Failed to ${action} draft.`);
        return;
      }
      await load();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="mt-8 rounded-lg border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-slate-900">
          HWM Fee Drafts
        </h2>
        <button
          type="button"
          onClick={() => void load()}
          className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Refresh
        </button>
      </div>
      {error && (
        <p className="mt-2 rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </p>
      )}
      {loading ? (
        <p className="mt-3 text-xs text-slate-500">Loading drafts...</p>
      ) : drafts.length === 0 ? (
        <p className="mt-3 text-xs text-slate-500">No HWM fee drafts yet.</p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2 pr-3">Account / Strategy</th>
                <th className="py-2 pr-3">Deals</th>
                <th className="py-2 pr-3">Net Profit</th>
                <th className="py-2 pr-3">Old HWM</th>
                <th className="py-2 pr-3">New HWM</th>
                <th className="py-2 pr-3">Fee (30%)</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono">
              {drafts.map((d) => (
                <tr key={d.id}>
                  <td className="py-2 pr-3 font-sans">
                    <div className="font-medium text-slate-900">
                      {d.subscription?.strategy_name ?? d.subscription_id}
                    </div>
                    <div className="font-mono text-[11px] text-slate-500">
                      {d.subscription?.account_number} ·{" "}
                      {d.subscription?.broker_server}
                    </div>
                  </td>
                  <td className="py-2 pr-3">{d.deal_count}</td>
                  <td className="py-2 pr-3">
                    ${Number(d.cumulative_net_pnl_usd).toFixed(2)}
                  </td>
                  <td className="py-2 pr-3">
                    ${Number(d.prev_hwm_usd).toFixed(2)}
                  </td>
                  <td className="py-2 pr-3">
                    ${Number(d.new_hwm_usd).toFixed(2)}
                  </td>
                  <td className="py-2 pr-3 font-semibold text-slate-900">
                    ${Number(d.fee_usd).toFixed(2)}
                  </td>
                  <td className="py-2 pr-3 font-sans">{d.status}</td>
                  <td className="py-2 font-sans">
                    {d.status === "DRAFT" ? (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={busyId === d.id}
                          onClick={() => act(d.id, "approve")}
                          className="rounded bg-emerald-700 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={busyId === d.id}
                          onClick={() => act(d.id, "reject")}
                          className="rounded border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
                        >
                          Reject
                        </button>
                      </div>
                    ) : (
                      <span className="text-[11px] text-slate-400">
                        Reviewed
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
