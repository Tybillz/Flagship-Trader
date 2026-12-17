"use client";

import { useState } from "react";
import { PRODUCTS } from "@/lib/data";

export default function ProductsPage() {
  const [currency, setCurrency] = useState<"USD" | "NGN">("USD");
  const [billing, setBilling] = useState<"lifetime" | "monthly">("lifetime");
  const [selectedProduct, setSelectedProduct] = useState<string | null>(null);

  const formatPrice = (usd: number, ngn: number) => {
    if (currency === "USD") {
      return `$${usd.toLocaleString()}`;
    }
    return `₦${ngn.toLocaleString()}`;
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#B8860B]">
            Software Catalog
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
            EAs &amp; Institutional Indicators
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Standalone MT4/MT5 software engineered for synthetic indices and
            major FX pairs.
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
                    ? "bg-white text-[#B8860B] shadow-xs ring-1 ring-[#D4AF37]/40"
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
                  ? "bg-white text-[#B8860B] shadow-xs ring-1 ring-[#D4AF37]/40"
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
                  ? "bg-white text-[#B8860B] shadow-xs ring-1 ring-[#D4AF37]/40"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Rent Monthly
            </button>
          </div>
        </div>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {PRODUCTS.map((product) => {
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
                  <span className="text-xs font-medium text-[#B8860B]">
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
                  onClick={() => setSelectedProduct(product.name)}
                  className="rounded-md bg-[#B8860B] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#9A6F09]"
                >
                  {billing === "lifetime" ? "Purchase License" : "Start Rental"}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {selectedProduct && (
        <div className="mt-8 rounded-xl border border-[#D4AF37]/50 bg-[#FAFAFA] p-5 text-sm text-slate-800">
          Selected <span className="font-semibold">{selectedProduct}</span> (
          <span className="font-mono">{currency}</span> ·{" "}
          {billing === "lifetime" ? "Lifetime" : "Monthly"}). License
          provisioning and MT4/MT5 account binding are managed in your{" "}
          <a href="/portal" className="font-medium text-[#B8860B] underline">
            Client Portal
          </a>
          .
        </div>
      )}
    </div>
  );
}
