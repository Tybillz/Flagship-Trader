"use client";

import { useEffect, useState } from "react";
import { Wallet } from "lucide-react";
import { supabase } from "@/lib/supabase/client";

interface LedgerEntry {
  id: string;
  entry_type: string;
  amount_usd: number;
  unpaid_amount_usd: number;
  balance_after: number;
  owed_after: number;
  reference: string;
  created_at: string;
}

export function MemberWalletCard({
  minRequiredUsd = 20,
  selectedProvider,
  onProviderChange,
  onTopUp,
  topUpDisabled = false,
  onWalletLoaded,
}: {
  minRequiredUsd?: number;
  selectedProvider: "manual_bank" | "crypto_usdt";
  onProviderChange: (provider: "manual_bank" | "crypto_usdt") => void;
  onTopUp?: (currentBalance: number) => void;
  topUpDisabled?: boolean;
  onWalletLoaded?: (wallet: { balanceUsd: number; owedFeesUsd: number }) => void;
}) {
  const [balance, setBalance] = useState<number>(0);
  const [owed, setOwed] = useState<number>(0);
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData.session?.access_token;
        if (!token) return;

        const res = await fetch("/api/wallet", {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          if (active) setError(data.error || "Unable to load wallet.");
          return;
        }
        if (active) {
          const nextBalance = Number(data.balance_usd ?? 0);
          const nextOwed = Number(data.owed_fees_usd ?? 0);
          setBalance(nextBalance);
          setOwed(nextOwed);
          setLedger(Array.isArray(data.ledger) ? data.ledger : []);
          onWalletLoaded?.({ balanceUsd: nextBalance, owedFeesUsd: nextOwed });
        }
      } catch {
        if (active) setError("Network error while loading wallet.");
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const isLowBalance = !loading && !error && (balance < minRequiredUsd || owed > 0);

  return (
    <div className="mt-4 rounded-lg border border-[#DCE3F0] bg-[#F5F7FB] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Wallet className="h-4 w-4 text-[#1644C4]" />
          <h3 className="text-sm font-semibold text-slate-900">
            Shared Credit Wallet
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-4 font-mono text-xs">
          <span>
            Balance:{" "}
            <strong
              className={
                isLowBalance ? "text-red-700" : "text-emerald-700"
              }
            >
              ${balance.toFixed(2)}
            </strong>
          </span>
          <span>
            Min. Required:{" "}
            <strong className="text-slate-900">
              ${minRequiredUsd.toFixed(2)}
            </strong>
          </span>
          {owed > 0 && (
            <span className="text-red-700">
              Owed Fees: <strong>${owed.toFixed(2)}</strong>
            </span>
          )}
        </div>
      </div>

      {isLowBalance && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          <span>
            {owed > 0
              ? `You have $${owed.toFixed(2)} in owed fees. Top up your shared wallet to resume copying.`
              : `Shared wallet balance is below the $${minRequiredUsd.toFixed(2)} minimum required for your account tier ($20 per $500).`}
          </span>
        </div>
      )}

      {onTopUp && (
        <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
          <select
            aria-label="Payment method"
            value={selectedProvider}
            onChange={(e) =>
              onProviderChange(
                e.target.value as "manual_bank" | "crypto_usdt"
              )
            }
            className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
          >
            <option value="manual_bank">Bank Transfer</option>
            <option value="crypto_usdt">USDT</option>
          </select>
          <button
            type="button"
            disabled={topUpDisabled}
            onClick={() => onTopUp(balance)}
            className="rounded-md bg-[#0A1633] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1644C4] disabled:opacity-50"
          >
            {topUpDisabled ? "Starting..." : "Top Up"}
          </button>
        </div>
      )}

      {loading ? (
        <p className="mt-2 text-xs text-slate-500">Loading wallet…</p>
      ) : error ? (
        <p className="mt-2 text-xs text-red-700">{error}</p>
      ) : ledger.length === 0 ? (
        <p className="mt-2 text-xs text-slate-500">No wallet transactions yet.</p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left font-mono text-[11px]">
            <thead className="border-b border-[#DCE3F0] text-slate-500">
              <tr>
                <th className="py-1.5 pr-3">Date</th>
                <th className="py-1.5 pr-3">Type</th>
                <th className="py-1.5 pr-3 text-right">Amount</th>
                <th className="py-1.5 pr-3 text-right">Unpaid</th>
                <th className="py-1.5 text-right">Balance After</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE3F0]">
              {ledger.slice(0, 8).map((entry) => (
                <tr key={entry.id}>
                  <td className="py-1.5 pr-3 text-slate-600">
                    {new Date(entry.created_at).toLocaleDateString()}
                  </td>
                  <td className="py-1.5 pr-3 text-slate-800">
                    {entry.entry_type}
                  </td>
                  <td
                    className={`py-1.5 pr-3 text-right ${
                      Number(entry.amount_usd) < 0
                        ? "text-red-700"
                        : "text-emerald-700"
                    }`}
                  >
                    {Number(entry.amount_usd) >= 0 ? "+" : ""}$
                    {Number(entry.amount_usd).toFixed(2)}
                  </td>
                  <td className="py-1.5 pr-3 text-right text-slate-600">
                    {Number(entry.unpaid_amount_usd) > 0
                      ? `$${Number(entry.unpaid_amount_usd).toFixed(2)}`
                      : "—"}
                  </td>
                  <td className="py-1.5 text-right font-semibold text-slate-900">
                    ${Number(entry.balance_after).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
