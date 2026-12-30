"use client";

import { useEffect, useState } from "react";
import { Product } from "@/lib/data";
import { supabase } from "@/lib/supabase/client";
import { CopyButton } from "@/components/CopyButton";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { Button } from "@/components/ui/Button";
import type { BufferTopupProviderId, PaymentInstructions } from "@/lib/payments/types";

interface PendingResult {
  provider: BufferTopupProviderId;
  reference: string;
  duplicate?: boolean;
  instructions: PaymentInstructions & {
    bank_account_number?: string;
    usdt_trc20_address?: string;
    usdt_bep20_address?: string;
  };
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [currency, setCurrency] = useState<"USD" | "NGN">("NGN");
  const [billing, setBilling] = useState<"lifetime" | "monthly">("lifetime");
  const [checkoutProduct, setCheckoutProduct] = useState<Product | null>(null);
  const [provider, setProvider] = useState<BufferTopupProviderId>("manual_bank");
  const [boundAccount, setBoundAccount] = useState("");
  const [confirmAccount, setConfirmAccount] = useState("");
  const [confirmChecked, setConfirmChecked] = useState(false);
  const [email, setEmail] = useState("");
  const [userId, setUserId] = useState<string | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pendingResult, setPendingResult] = useState<PendingResult | null>(null);
  const [clientProofInput, setClientProofInput] = useState("");
  const [markingSent, setMarkingSent] = useState(false);
  const [uploadingReceipt, setUploadingReceipt] = useState(false);
  const [receiptMsgByRef, setReceiptMsgByRef] = useState<
    Record<string, { ok: boolean; text: string }>
  >({});
  const [markedSentByRef, setMarkedSentByRef] = useState<
    Record<string, { at: string; proof: string | null }>
  >({});

  const handleUploadReceipt = async (reference: string, file: File) => {
    setUploadingReceipt(true);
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
          [reference]: { ok: false, text: "Session expired. Please sign in again." },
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
          [reference]: { ok: false, text: data?.error || "Receipt upload failed." },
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
        [reference]: { ok: false, text: "Network error while uploading receipt." },
      }));
    } finally {
      setUploadingReceipt(false);
    }
  };

  const isValidUsdtAddress = (addr?: unknown): addr is string => {
    if (typeof addr !== "string") return false;
    const t = addr.trim();
    if (!t) return false;
    const lower = t.toLowerCase();
    return (
      !lower.includes("not configured") &&
      !lower.includes("coming soon") &&
      t.length >= 16
    );
  };

  useEffect(() => {
    let active = true;
    async function load() {
      const [{ data: userRes }, { data: dbProducts }, rateRes] = await Promise.all([
        supabase.auth.getUser(),
        supabase.from("products").select("*").eq("is_active", true),
        fetch("/api/exchange-rate").then((r) => r.json()).catch(() => null),
      ]);

      if (!active) return;

      const usdToNgnRate =
        rateRes && Number(rateRes.usd_to_ngn_rate) > 0
          ? Number(rateRes.usd_to_ngn_rate)
          : 0;

      if (userRes?.user) {
        setEmail(userRes.user.email ?? "");
        setUserId(userRes.user.id);
      }

      if (dbProducts && dbProducts.length > 0) {
        setProducts(
          dbProducts.map((p) => {
            const rawWin = p.win_rate != null ? String(p.win_rate).trim() : "";
            const winRate = rawWin
              ? rawWin.endsWith("%")
                ? rawWin
                : `${rawWin}%`
              : null;
            const dbMaxDd = p.max_drawdown ?? p.max_dd;
            const rawDd = dbMaxDd != null ? String(dbMaxDd).trim() : "";
            const maxDD = rawDd
              ? rawDd.endsWith("%")
                ? rawDd
                : `${rawDd}%`
              : null;

            const ngnLifetime = Number(p.buy_price_ngn ?? p.ngn_lifetime ?? 0);
            const ngnMonthly = Number(p.rent_monthly_ngn ?? p.ngn_monthly ?? 0);
            const usdLifetime =
              usdToNgnRate > 0 && ngnLifetime > 0
                ? Math.round((ngnLifetime / usdToNgnRate) * 100) / 100
                : 0;
            const usdMonthly =
              usdToNgnRate > 0 && ngnMonthly > 0
                ? Math.round((ngnMonthly / usdToNgnRate) * 100) / 100
                : 0;

            return {
              id: p.id,
              name: p.title ?? p.name ?? "Untitled Product",
              category: p.category ?? "Expert Advisor",
              platform: p.platform ?? "MT5",
              winRate,
              maxDD,
              usdLifetime,
              usdMonthly,
              ngnLifetime,
              ngnMonthly,
              summary: p.description ?? p.summary ?? "",
            };
          })
        );
      }
      setLoadingProducts(false);
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const formatPrice = (usd: number, ngn: number) => {
    if (currency === "USD") return `$${usd.toLocaleString()}`;
    return `₦${ngn.toLocaleString()}`;
  };

  const openCheckout = (product: Product) => {
    setErrorMsg(null);
    setPendingResult(null);
    setClientProofInput("");
    setProvider("manual_bank");
    setBoundAccount("");
    setConfirmAccount("");
    setConfirmChecked(false);
    setCheckoutProduct(product);
  };

  const closeCheckout = () => {
    if (submitting) return;
    setCheckoutProduct(null);
    setPendingResult(null);
    setClientProofInput("");
    setBoundAccount("");
    setConfirmAccount("");
    setConfirmChecked(false);
    setErrorMsg(null);
  };

  const trimmedBoundAccount = boundAccount.trim();
  const accountFormatValid = /^\d{4,20}$/.test(trimmedBoundAccount);
  const accountsMatch =
    trimmedBoundAccount.length > 0 &&
    trimmedBoundAccount === confirmAccount.trim();

  const submitManualOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutProduct || !accountsMatch || !accountFormatValid || !confirmChecked || submitting) return;

    setErrorMsg(null);
    setSubmitting(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) {
        setErrorMsg("Please sign in at the Member Area before placing a license order.");
        return;
      }

      const res = await fetch("/api/payments/initialize", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          provider,
          payment_type: "LICENSE_PURCHASE",
          product_id: checkoutProduct.id,
          product_slug: checkoutProduct.id,
          platform: checkoutProduct.platform,
          license_type: billing === "lifetime" ? "PURCHASE" : "RENT",
          license_tier: billing === "lifetime" ? "LIFETIME" : "MONTHLY",
          bound_account_number: trimmedBoundAccount,
          confirm_account_number: confirmAccount.trim(),
          account_warning_acknowledged: true,
          currency,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.reference || !data.instructions) {
        setErrorMsg(data.error || "Unable to initialize manual payment.");
        return;
      }
      setPendingResult({
        provider: data.provider,
        reference: data.reference,
        duplicate: Boolean(data.duplicate),
        instructions: data.instructions,
      });
      setClientProofInput("");
    } catch {
      setErrorMsg("Network error while creating payment request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#FFFFFF] text-[#0A1633]">
      <PageHeader
        title="EAs & Institutional Indicators"
        description="Standalone MT5 software engineered for XAUUSD and major Forex pairs. Licenses are issued after manual Bank Transfer or USDT verification."
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex rounded-md border border-[#2E4478] bg-[#161922] p-1">
              {(["USD", "NGN"] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCurrency(c)}
                  className={`rounded px-3 py-1.5 font-mono text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5BFF] ${
                    currency === c
                      ? "bg-[#1F5BFF] text-[#0A1633]"
                      : "text-[#B6C3E0] hover:text-[#FFFFFF]"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>

            <div className="inline-flex rounded-md border border-[#2E4478] bg-[#161922] p-1">
              <button
                type="button"
                onClick={() => setBilling("lifetime")}
                className={`rounded px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5BFF] ${
                  billing === "lifetime"
                    ? "bg-[#1F5BFF] text-[#0A1633]"
                    : "text-[#B6C3E0] hover:text-[#FFFFFF]"
                }`}
              >
                Buy Lifetime
              </button>
              <button
                type="button"
                onClick={() => setBilling("monthly")}
                className={`rounded px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5BFF] ${
                  billing === "monthly"
                    ? "bg-[#1F5BFF] text-[#0A1633]"
                    : "text-[#B6C3E0] hover:text-[#FFFFFF]"
                }`}
              >
                Rent Monthly
              </button>
            </div>
          </div>
        }
      />

      <Section bordered={false}>
        {errorMsg && !checkoutProduct && (
          <div className="mb-6 rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
            {errorMsg}
          </div>
        )}

        <div className="grid gap-8 md:grid-cols-2">
          {loadingProducts ? (
            [0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-64 animate-pulse rounded-lg border border-[#DCE3F0] bg-[#F5F7FB] p-6"
              />
            ))
          ) : (
            products.map((product) => {
              const price =
                billing === "lifetime"
                  ? formatPrice(product.usdLifetime, product.ngnLifetime)
                  : formatPrice(product.usdMonthly, product.ngnMonthly);

              return (
                <div
                  key={product.id}
                  className="flex flex-col justify-between border-t-2 border-[#0A1633] pt-6"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#1644C4]">
                        {product.category}
                      </span>
                      <span className="rounded border border-[#C6D1E6] px-2 py-0.5 font-mono text-xs text-[#0A1633]">
                        {product.platform}
                      </span>
                    </div>
                    <h2 className="mt-3 text-xl font-bold text-[#0A1633]">
                      {product.name}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-[#475569]">
                      {product.summary}
                    </p>

                    {(product.winRate || product.maxDD) && (
                      <div className="mt-5 flex items-center gap-6 border-t border-[#DCE3F0] pt-4">
                        {product.winRate && (
                          <div>
                            <p className="text-xs text-[#475569]">Win Rate</p>
                            <p className="font-mono text-sm font-semibold text-emerald-800">
                              {product.winRate}
                            </p>
                          </div>
                        )}
                        {product.maxDD && (
                          <div>
                            <p className="text-xs text-[#475569]">Max DD</p>
                            <p className="font-mono text-sm font-semibold text-[#0A1633]">
                              {product.maxDD}
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-[#DCE3F0] pt-4">
                    <div>
                      <p className="text-xs text-[#475569]">
                        {billing === "lifetime" ? "Lifetime License" : "Monthly"}
                      </p>
                      <p className="font-mono text-2xl font-bold text-[#0A1633]">
                        {price}
                        {billing === "monthly" && (
                          <span className="text-xs font-normal text-[#475569]">
                            /mo
                          </span>
                        )}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="gold"
                      onClick={() => openCheckout(product)}
                    >
                      {billing === "lifetime"
                        ? "Purchase License"
                        : "Start Rental"}
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </Section>

      {checkoutProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A1633]/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-xl border border-[#1F5BFF]/35 bg-[#FFFFFF] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#1644C4]">
                  {pendingResult
                    ? "Payment Reference Created"
                    : "Manual Verification Checkout"}
                </p>
                <h3 className="mt-1 text-lg font-semibold text-[#0A1633]">
                  {checkoutProduct.name}
                </h3>
                <p className="mt-0.5 text-xs text-slate-600">
                  {billing === "lifetime"
                    ? "Lifetime License"
                    : "Monthly Rental"}{" "}
                  •{" "}
                  <span className="font-mono font-semibold text-[#0A1633]">
                    {billing === "lifetime"
                      ? formatPrice(
                          checkoutProduct.usdLifetime,
                          checkoutProduct.ngnLifetime
                        )
                      : formatPrice(
                          checkoutProduct.usdMonthly,
                          checkoutProduct.ngnMonthly
                        )}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={closeCheckout}
                className="rounded px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                Close
              </button>
            </div>

            {errorMsg && (
              <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                {errorMsg}
              </div>
            )}

            {pendingResult ? (
              <div className="mt-5 space-y-4">
                {pendingResult.duplicate && (
                  <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    An existing pending request was found for this license and
                    reused to prevent duplicate orders.
                  </div>
                )}

                <div className="rounded-lg border border-[#1F5BFF]/35 bg-[#FBF5E6] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#1644C4]">
                    {pendingResult.instructions.title}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <p className="font-mono text-sm font-semibold text-[#0A1633]">
                      Reference: {pendingResult.reference}
                    </p>
                    <CopyButton value={pendingResult.reference} label="Copy Ref" />
                  </div>
                  <ul className="mt-3 space-y-1.5 text-xs text-slate-700">
                    {pendingResult.instructions.lines
                      .filter((line) => {
                        const l = line.toLowerCase();
                        if (
                          l.startsWith("trc20") &&
                          !isValidUsdtAddress(
                            pendingResult.instructions.usdt_trc20_address
                          )
                        ) {
                          return false;
                        }
                        if (
                          l.startsWith("bep20") &&
                          !isValidUsdtAddress(
                            pendingResult.instructions.usdt_bep20_address
                          )
                        ) {
                          return false;
                        }
                        return true;
                      })
                      .map((line, i) => (
                        <li key={i} className="font-mono">
                          {line}
                        </li>
                      ))}
                  </ul>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {pendingResult.instructions.bank_account_number &&
                      pendingResult.instructions.bank_account_number !==
                        "Not configured" && (
                        <CopyButton
                          value={pendingResult.instructions.bank_account_number}
                          label="Copy Account #"
                        />
                      )}
                    {isValidUsdtAddress(
                      pendingResult.instructions.usdt_trc20_address
                    ) && (
                      <CopyButton
                        value={pendingResult.instructions.usdt_trc20_address}
                        label="Copy TRC20"
                      />
                    )}
                    {isValidUsdtAddress(
                      pendingResult.instructions.usdt_bep20_address
                    ) && (
                      <CopyButton
                        value={pendingResult.instructions.usdt_bep20_address}
                        label="Copy BEP20"
                      />
                    )}
                  </div>
                  {pendingResult.instructions.note && (
                    <p className="mt-3 text-xs leading-relaxed text-slate-600">
                      {pendingResult.instructions.note}
                    </p>
                  )}
                  {markedSentByRef[pendingResult.reference] ? (
                    <div className="mt-3 rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                      Payment submitted, awaiting admin verification.
                      {markedSentByRef[pendingResult.reference].proof && (
                        <span className="mt-0.5 block font-mono text-[11px] text-emerald-700">
                          {pendingResult.provider === "crypto_usdt"
                            ? `TxID: ${markedSentByRef[pendingResult.reference].proof}`
                            : `Sender: ${markedSentByRef[pendingResult.reference].proof}`}
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="mt-3 space-y-2 border-t border-[#1F5BFF]/25 pt-3">
                      <input
                        type="text"
                        maxLength={100}
                        value={clientProofInput}
                        onChange={(e) => setClientProofInput(e.target.value)}
                        placeholder={
                          pendingResult.provider === "crypto_usdt"
                            ? "Optional: paste USDT TxID"
                            : "Optional: sender name on bank transfer"
                        }
                        className="w-full rounded-md border border-[#1F5BFF]/30 bg-white px-3 py-2 text-xs text-[#0A1633]"
                      />
                      {pendingResult.provider === "manual_bank" && (
                        <div className="space-y-1">
                          <label className="block text-[11px] font-medium text-slate-700">
                            Attach receipt (optional, JPG/PNG, max 4 MB)
                          </label>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                            disabled={uploadingReceipt}
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                handleUploadReceipt(pendingResult.reference, file);
                              }
                            }}
                            className="block w-full text-[11px] text-slate-600 file:mr-2 file:rounded file:border-0 file:bg-[#181a4a] file:px-2.5 file:py-1 file:text-[11px] file:font-medium file:text-white hover:file:bg-[#181a4a]/90 disabled:opacity-60"
                          />
                          {receiptMsgByRef[pendingResult.reference] && (
                            <p
                              className={`text-[11px] font-medium ${
                                receiptMsgByRef[pendingResult.reference].ok
                                  ? "text-emerald-700"
                                  : "text-red-700"
                              }`}
                            >
                              {receiptMsgByRef[pendingResult.reference].text}
                            </p>
                          )}
                        </div>
                      )}
                      <button
                        type="button"
                        disabled={markingSent}
                        onClick={async () => {
                          setErrorMsg(null);
                          setMarkingSent(true);
                          try {
                            const { data: sessionData } =
                              await supabase.auth.getSession();
                            const token = sessionData.session?.access_token;
                            if (!token) {
                              setErrorMsg(
                                "Please sign in again to confirm your payment."
                              );
                              return;
                            }
                            const res = await fetch(
                              `/api/payments/${encodeURIComponent(pendingResult.reference)}/mark-sent`,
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
                              setErrorMsg(
                                data.error ||
                                  "Unable to confirm payment right now."
                              );
                              return;
                            }
                            setMarkedSentByRef((prev) => ({
                              ...prev,
                              [pendingResult.reference]: {
                                at:
                                  data.client_marked_sent_at ||
                                  new Date().toISOString(),
                                proof: data.client_proof ?? null,
                              },
                            }));
                          } catch {
                            setErrorMsg(
                              "Network error while confirming payment."
                            );
                          } finally {
                            setMarkingSent(false);
                          }
                        }}
                        className="w-full rounded-md bg-emerald-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-50"
                      >
                        {markingSent
                          ? "Submitting..."
                          : "I have made the payment"}
                      </button>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={closeCheckout}
                  className="w-full rounded-md bg-[#1F5BFF] px-4 py-2.5 text-sm font-semibold text-[#0A1633] transition-colors hover:bg-[#1749CC]"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={submitManualOrder} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Payment Method
                  </label>
                  <div className="mt-1.5 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setProvider("manual_bank")}
                      className={`rounded-md border px-3 py-2 text-xs font-semibold transition ${
                        provider === "manual_bank"
                          ? "border-[#1F5BFF] bg-[#FBF5E6] text-[#0A1633]"
                          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                      }`}
                    >
                      Bank Transfer
                    </button>
                    <button
                      type="button"
                      onClick={() => setProvider("crypto_usdt")}
                      className={`rounded-md border px-3 py-2 text-xs font-semibold transition ${
                        provider === "crypto_usdt"
                          ? "border-[#1F5BFF] bg-[#FBF5E6] text-[#0A1633]"
                          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                      }`}
                    >
                      USDT (TRC20 / BEP20)
                    </button>
                  </div>
                </div>

                {!userId && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
                    <p className="font-semibold">Sign-in required</p>
                    <p className="mt-1">
                      Please{" "}
                      <a
                        href="/member-area"
                        className="font-semibold underline hover:text-amber-950"
                      >
                        sign in at the Member Area
                      </a>{" "}
                      to purchase or rent a license. Your license will be linked
                      to your verified account email.
                    </p>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Email for License Delivery
                  </label>
                  <input
                    type="email"
                    readOnly
                    placeholder="Sign in to use your account email"
                    value={email}
                    className="mt-1 w-full rounded-md border border-[#1F5BFF]/30 bg-slate-50 px-3 py-2 text-sm text-[#0A1633]"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      {checkoutProduct.platform} Account Number
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 61029384"
                      value={boundAccount}
                      onChange={(e) => setBoundAccount(e.target.value)}
                      className="mt-1 w-full rounded-md border border-[#1F5BFF]/30 bg-white px-3 py-2 font-mono text-sm text-[#0A1633]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Confirm Account Number
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Re-enter account #"
                      value={confirmAccount}
                      onChange={(e) => setConfirmAccount(e.target.value)}
                      className={`mt-1 w-full rounded-md border bg-white px-3 py-2 font-mono text-sm text-[#0A1633] ${
                        confirmAccount && !accountsMatch
                          ? "border-red-400 focus:outline-red-500"
                          : "border-[#1F5BFF]/30"
                      }`}
                    />
                  </div>
                </div>
                {boundAccount.trim() && !accountFormatValid && (
                  <p className="text-xs font-medium text-red-700">
                    Account number must be 4 to 20 digits.
                  </p>
                )}
                {confirmAccount && !accountsMatch && (
                  <p className="text-xs font-medium text-red-700">
                    Account numbers do not match. Please double-check carefully.
                  </p>
                )}

                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs leading-relaxed text-red-900">
                  <p className="font-semibold">
                    Important Account-Number Warning
                  </p>
                  <p className="mt-1">
                    Your license will be permanently locked to the{" "}
                    <span className="font-mono font-semibold">
                      {boundAccount.trim() || "entered"}
                    </span>{" "}
                    account number. Entering the wrong account number can be
                    costly — no second or replacement license will be issued for
                    mistakes on your end.
                  </p>
                </div>

                <label className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={confirmChecked}
                    onChange={(e) => setConfirmChecked(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-[#1F5BFF]/50 accent-[#1644C4]"
                  />
                  <span>
                    I confirm the account number above is exact and understand
                    that no second/replacement license will be issued for a
                    wrong account number.
                  </span>
                </label>

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={closeCheckout}
                    className="w-1/2 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={
                      !userId ||
                      !confirmChecked ||
                      !accountFormatValid ||
                      !accountsMatch ||
                      submitting
                    }
                    className="w-1/2 rounded-md bg-[#1F5BFF] px-4 py-2 text-sm font-semibold text-[#0A1633] transition-colors hover:bg-[#1749CC] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {submitting ? "Generating..." : "Confirm & Get Details"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
