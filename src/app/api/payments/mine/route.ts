import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

function buildInstructions(payment: {
  reference: string;
  provider: string;
  payment_type: string;
  amount_usd: number | string;
  amount_ngn: number | string | null;
  metadata: Record<string, unknown> | null;
}) {
  const meta = (payment.metadata ?? {}) as Record<string, unknown>;
  const rate = Number(
    meta.usd_to_ngn_rate ?? process.env.PAYSTACK_USD_TO_NGN_RATE ?? 1600
  );
  const amountUsd = Number(payment.amount_usd);
  const amountNgn =
    payment.amount_ngn != null ? Number(payment.amount_ngn) : undefined;
  const isLicense = payment.payment_type === "LICENSE_PURCHASE";

  if (payment.provider === "manual_bank") {
    const bankName = String(
      meta.bank_name ?? process.env.BANK_NAME ?? "Not configured"
    );
    const bankAccountName = String(
      meta.bank_account_name ??
        process.env.BANK_ACCOUNT_NAME ??
        "Not configured"
    );
    const bankAccountNumber = String(
      meta.bank_account_number ??
        process.env.BANK_ACCOUNT_NUMBER ??
        "Not configured"
    );
    return {
      title: "Manual Bank Transfer Instructions",
      amount_usd: amountUsd,
      amount_ngn: amountNgn,
      usd_to_ngn_rate: rate,
      bank_account_number: bankAccountNumber,
      lines: [
        `Bank: ${bankName}`,
        `Account Name: ${bankAccountName}`,
        `Account Number: ${bankAccountNumber}`,
        `Amount to Transfer: ₦${(amountNgn ?? Math.round(amountUsd * rate)).toLocaleString("en-NG")} ($${amountUsd.toFixed(2)} @ ₦${rate}/$)`,
        `Reference / Narration: ${payment.reference}`,
      ],
      note: isLicense
        ? "Include the exact reference in your transfer narration. Your license key will be issued in your Member Area once an admin confirms receipt."
        : "Include the exact reference in your transfer narration. Your credit buffer will be updated once an admin confirms receipt.",
    };
  }

  const trc20 = String(
    meta.usdt_trc20_address ??
      process.env.USDT_TRC20_ADDRESS ??
      "Not configured"
  );
  const bep20 = String(
    meta.usdt_bep20_address ??
      process.env.USDT_BEP20_ADDRESS ??
      "Not configured"
  );
  return {
    title: "USDT Wallet Transfer Instructions",
    amount_usd: amountUsd,
    usdt_trc20_address: trc20,
    usdt_bep20_address: bep20,
    lines: [
      `Amount: ${amountUsd.toFixed(2)} USDT`,
      `TRC20 Wallet: ${trc20}`,
      `BEP20 Wallet: ${bep20}`,
      `Payment Reference: ${payment.reference}`,
    ],
    note: isLicense
      ? "Send exact USDT via TRC20 or BEP20 and keep your transaction hash (TxID) for verification. Your license key will be issued in your Member Area once an admin approves the transfer."
      : "Send exact USDT via TRC20 or BEP20 and keep your transaction hash (TxID) for verification. Your buffer will be credited once an admin approves the transfer.",
  };
}

export async function GET(req: Request) {
  try {
    const authHeader = req.headers.get("authorization") ?? "";
    const token = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : "";

    if (!token) {
      return NextResponse.json(
        { error: "Sign-in is required." },
        { status: 401 }
      );
    }

    const supabaseAdmin = getSupabaseAdmin();
    const { data: authData, error: authError } =
      await supabaseAdmin.auth.getUser(token);

    if (authError || !authData?.user) {
      return NextResponse.json(
        { error: "Invalid or expired session. Please sign in again." },
        { status: 401 }
      );
    }

    const userId = authData.user.id;
    const { data: rows, error } = await supabaseAdmin
      .from("payments")
      .select(
        "reference, payment_type, provider, amount_usd, amount_ngn, status, created_at, subscription_id, metadata, tx_hash"
      )
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Failed to fetch user payments:", error);
      return NextResponse.json(
        { error: "Failed to load orders." },
        { status: 500 }
      );
    }

    const orders = (rows ?? []).map((p) => {
      const meta = (p.metadata ?? {}) as Record<string, unknown>;
      return {
        reference: p.reference,
        payment_type: p.payment_type,
        provider: p.provider,
        amount_usd: Number(p.amount_usd),
        amount_ngn: p.amount_ngn != null ? Number(p.amount_ngn) : null,
        status: p.status,
        created_at: p.created_at,
        subscription_id: p.subscription_id ?? null,
        product_name:
          typeof meta.product_name === "string" ? meta.product_name : null,
        bound_account_number:
          typeof meta.bound_account_number === "string"
            ? meta.bound_account_number
            : null,
        platform: typeof meta.platform === "string" ? meta.platform : null,
        license_tier:
          typeof meta.license_tier === "string"
            ? meta.license_tier
            : typeof meta.license_type === "string"
              ? meta.license_type
              : null,
        client_marked_sent_at:
          typeof meta.client_marked_sent_at === "string"
            ? meta.client_marked_sent_at
            : null,
        client_proof:
          typeof meta.client_proof === "string"
            ? meta.client_proof
            : p.tx_hash ?? null,
        instructions: buildInstructions({
          reference: p.reference,
          provider: p.provider,
          payment_type: p.payment_type,
          amount_usd: p.amount_usd,
          amount_ngn: p.amount_ngn,
          metadata: meta,
        }),
      };
    });

    // Also resolve product names & platforms for this user's licenses (including inactive products)
    const { data: userLicenses } = await supabaseAdmin
      .from("licenses")
      .select("product_id")
      .eq("user_id", userId);

    const productIds = Array.from(
      new Set(
        (userLicenses ?? [])
          .map((l) => l.product_id)
          .filter((id): id is string => typeof id === "string" && id.length > 0)
      )
    );

    const licenseProducts: Record<string, { name: string; platform: string }> =
      {};
    if (productIds.length > 0) {
      const { data: prods } = await supabaseAdmin
        .from("products")
        .select("id, title, platform")
        .in("id", productIds);

      for (const prod of prods ?? []) {
        licenseProducts[prod.id] = {
          name: prod.title ?? "Software License",
          platform: prod.platform ?? "MT5",
        };
      }
    }

    return NextResponse.json(
      { orders, licenseProducts },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err) {
    console.error("GET /api/payments/mine error:", err);
    return NextResponse.json(
      { error: "Unexpected error while loading orders." },
      { status: 500 }
    );
  }
}
