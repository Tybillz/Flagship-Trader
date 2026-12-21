"use client";

import { useEffect, useState } from "react";
import { Product } from "@/lib/data";
import { supabase } from "@/lib/supabase/client";

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [currency, setCurrency] = useState<"USD" | "NGN">("NGN");
  const [billing, setBilling] = useState<"lifetime" | "monthly">("lifetime");
  const [checkoutProduct, setCheckoutProduct] = useState<Product | null>(null);
  const [email, setEmail] = useState("");
  const [userId, setUserId] = useState<string | undefined>(undefined);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      const [{ data: userRes }, { data: dbProducts }] = await Promise.all([
        supabase.auth.getUser(),
        supabase.from("products").select("*").eq("is_active", true),
      ]);

      if (!active) return;

      if (userRes?.user) {
        setEmail(userRes.user.email ?? "");
        setUserId(userRes.user.id);
      }

      if (dbProducts && dbProducts.length > 0) {
        setProducts(
          dbProducts.map((p) => {
            const rawWin = p.win_rate != null ? String(p.win_rate) : "72.0";
            const winRate = rawWin.endsWith("%") ? rawWin : `${rawWin}%`;
            const rawDd = p.max_dd != null ? String(p.max_dd) : "4.5";
            const maxDD = rawDd.endsWith("%") ? rawDd : `${rawDd}%`;

            return {
              id: p.id,
              name: p.title ?? p.name ?? "Untitled Product",
              category: p.category ?? "Expert Advisor",
              platform: p.platform ?? "MT5",
              winRate,
              maxDD,
              usdLifetime: Number(p.buy_price_usd ?? p.usd_lifetime ?? 450),
              usdMonthly: Number(p.rent_monthly_usd ?? p.usd_monthly ?? 85),
              ngnLifetime: Number(p.buy_price_ngn ?? p.ngn_lifetime ?? 720000),
              ngnMonthly: Number(p.rent_monthly_ngn ?? p.ngn_monthly ?? 136000),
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

  const startCheckout = async (product: Product, customerEmail: string) => {
    setErrorMsg(null);
    setLoadingId(product.id);
    try {
      const res = await fetch("/api/paystack/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          email: customerEmail,
          userId,
          licenseType: billing === "lifetime" ? "PURCHASE" : "RENT",
          currency,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.authorization_url) {
        setErrorMsg(data.error || "Unable to start checkout.");
        return;
      }
      window.location.href = data.authorization_url;
    } catch {
      setErrorMsg("Network error while initializing checkout.");
    } finally {
      setLoadingId(null);
    }
  };

  const handleActionClick = (product: Product) => {
    if (email) {
      startCheckout(product, email);
    } else {
      setCheckoutProduct(product);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#181a4a]">
            Software Catalog
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
            EAs &amp; Institutional Indicators
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Standalone MT4/MT5 software engineered for XAUUSD and major Forex
            pairs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] p-1">
            {(["USD", "NGN"] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCurrency(c)}
                className={`rounded-md px-3 py-1.5 font-mono text-xs font-medium transition ${
                  currency === c
                    ? "bg-white text-[#181a4a] shadow-xs ring-1 ring-[#181a4a]/40"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-lg border border-[#E5E7EB] bg-[#FAFAFA] p-1">
            <button
              type="button"
              onClick={() => setBilling("lifetime")}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                billing === "lifetime"
                  ? "bg-white text-[#181a4a] shadow-xs ring-1 ring-[#181a4a]/40"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Buy Lifetime
            </button>
            <button
              type="button"
              onClick={() => setBilling("monthly")}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                billing === "monthly"
                  ? "bg-white text-[#181a4a] shadow-xs ring-1 ring-[#181a4a]/40"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Rent Monthly
            </button>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {errorMsg}
        </div>
      )}

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {loadingProducts ? (
          [0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-64 animate-pulse rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-6"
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
              className="flex flex-col justify-between rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-6"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#181a4a]">
                    {product.category}
                  </span>
                  <span className="rounded border border-[#E5E7EB] bg-white px-2 py-0.5 font-mono text-xs text-slate-600">
                    {product.platform}
                  </span>
                </div>
                <h2 className="mt-3 text-xl font-semibold text-slate-900">
                  {product.name}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {product.summary}
                </p>

                <div className="mt-5 flex items-center gap-6 border-t border-[#E5E7EB] pt-4">
                  <div>
                    <p className="text-xs text-slate-500">Win Rate</p>
                    <p className="font-mono text-sm font-semibold text-slate-900">
                      {product.winRate}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Max DD</p>
                    <p className="font-mono text-sm font-semibold text-slate-900">
                      {product.maxDD}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-[#E5E7EB] pt-4">
                <div>
                  <p className="text-xs text-slate-500">
                    {billing === "lifetime" ? "Lifetime License" : "Monthly"}
                  </p>
                  <p className="font-mono text-2xl font-semibold text-slate-900">
                    {price}
                    {billing === "monthly" && (
                      <span className="text-xs font-normal text-slate-500">
                        /mo
                      </span>
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={loadingId === product.id}
                  onClick={() => handleActionClick(product)}
                  className="rounded-md bg-[#181a4a] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#9A6F09] disabled:opacity-60"
                >
                  {loadingId === product.id
                    ? "Redirecting..."
                    : billing === "lifetime"
                      ? "Purchase License"
                      : "Start Rental"}
                </button>
              </div>
            </div>
          );
        })
        )}
      </div>

      {checkoutProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-slate-900">
              Complete Checkout
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Enter your email to receive your license key for{" "}
              <span className="font-semibold">{checkoutProduct.name}</span>.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                startCheckout(checkoutProduct, email);
              }}
              className="mt-4 space-y-4"
            >
              <input
                type="email"
                required
                placeholder="you@domain.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-md border border-[#E5E7EB] px-3 py-2 text-sm"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setCheckoutProduct(null)}
                  className="w-1/2 rounded-md border border-[#E5E7EB] px-4 py-2 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-1/2 rounded-md bg-[#181a4a] px-4 py-2 text-sm font-medium text-white hover:bg-[#9A6F09]"
                >
                  Continue
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
