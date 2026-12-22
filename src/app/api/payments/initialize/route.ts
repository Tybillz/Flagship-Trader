import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getPaymentProvider } from "@/lib/payments/providers";

const ACCOUNT_NUMBER_REGEX = /^\d{4,20}$/;

export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get("authorization") ?? "";
    const token = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : "";

    if (!token) {
      return NextResponse.json(
        { error: "Sign-in is required to initialize a payment." },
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
    const email = (authData.user.email ?? "").trim().toLowerCase();
    if (!email) {
      return NextResponse.json(
        { error: "Your account does not have a verified email address." },
        { status: 400 }
      );
    }

    const body = (await req.json()) as {
      provider?: string;
      payment_type?: string;
      subscription_id?: string;
      product_id?: string;
      productId?: string;
      product_slug?: string;
      license_type?: string;
      licenseType?: string;
      license_tier?: string;
      platform?: string;
      bound_account_number?: string;
      confirm_account_number?: string;
      account_warning_acknowledged?: boolean;
      currency?: string;
      amount_usd?: number;
    };

    if (body.provider?.trim().toLowerCase() === "paystack") {
      return NextResponse.json(
        {
          error:
            "Paystack is disabled. Please use Manual Bank Transfer (manual_bank) or USDT (crypto_usdt).",
        },
        { status: 400 }
      );
    }

    const provider = getPaymentProvider(body.provider);
    if (!provider || provider.id === "paystack") {
      return NextResponse.json(
        {
          error:
            "Unsupported payment provider. Please use manual_bank or crypto_usdt.",
        },
        { status: 400 }
      );
    }

    const paymentType = body.payment_type ?? "BUFFER_TOPUP";
    if (paymentType !== "BUFFER_TOPUP" && paymentType !== "LICENSE_PURCHASE") {
      return NextResponse.json(
        { error: "Unsupported payment_type. Use BUFFER_TOPUP or LICENSE_PURCHASE." },
        { status: 400 }
      );
    }

    if (paymentType === "LICENSE_PURCHASE") {
      const productId = (body.product_id ?? body.productId ?? "").trim();
      const boundAccount = String(body.bound_account_number ?? "").trim();
      const confirmAccount = String(body.confirm_account_number ?? "").trim();
      const rawLicenseType = String(
        body.license_tier ?? body.license_type ?? body.licenseType ?? "PURCHASE"
      )
        .trim()
        .toUpperCase();
      const isMonthly =
        rawLicenseType === "RENT" ||
        rawLicenseType === "RENTAL" ||
        rawLicenseType === "MONTHLY";
      const licenseType = isMonthly ? "RENT" : "PURCHASE";
      const licenseTier = isMonthly ? "MONTHLY" : "LIFETIME";

      if (!productId) {
        return NextResponse.json(
          { error: "Valid product_id is required." },
          { status: 400 }
        );
      }

      if (!boundAccount || !confirmAccount) {
        return NextResponse.json(
          { error: "MT4/MT5 account number and confirmation are required." },
          { status: 400 }
        );
      }

      if (!ACCOUNT_NUMBER_REGEX.test(boundAccount)) {
        return NextResponse.json(
          { error: "MT4/MT5 account number must be 4 to 20 digits." },
          { status: 400 }
        );
      }

      if (boundAccount !== confirmAccount) {
        return NextResponse.json(
          { error: "Account numbers do not match. Please double-check carefully." },
          { status: 400 }
        );
      }

      if (body.account_warning_acknowledged !== true) {
        return NextResponse.json(
          {
            error:
              "You must acknowledge the account-number warning before creating a license order.",
          },
          { status: 400 }
        );
      }

      const { data: product, error: productError } = await supabaseAdmin
        .from("products")
        .select("*")
        .eq("id", productId)
        .eq("is_active", true)
        .single();

      if (productError || !product) {
        return NextResponse.json(
          { error: "Selected software product was not found." },
          { status: 404 }
        );
      }

      const rawNgn =
        licenseType === "RENT"
          ? (product.rent_monthly_ngn ?? product.ngn_monthly)
          : (product.buy_price_ngn ?? product.ngn_lifetime);
      const amountNgn = Number(rawNgn);
      if (!Number.isFinite(amountNgn) || amountNgn <= 0) {
        return NextResponse.json(
          { error: "This product does not have a valid NGN price configured." },
          { status: 400 }
        );
      }

      const usdToNgnRate = Number(process.env.PAYSTACK_USD_TO_NGN_RATE ?? 1600);
      if (!Number.isFinite(usdToNgnRate) || usdToNgnRate <= 0) {
        return NextResponse.json(
          { error: "USD to NGN exchange rate is not configured." },
          { status: 500 }
        );
      }

      const amountUsd = Math.round((amountNgn / usdToNgnRate) * 100) / 100;

      // Prevent duplicate PENDING license orders for the same user + product + tier + bound account
      const { data: existingPending } = await supabaseAdmin
        .from("payments")
        .select("reference, provider, status, amount_usd, amount_ngn, metadata")
        .eq("payment_type", "LICENSE_PURCHASE")
        .eq("user_id", userId)
        .eq("status", "PENDING")
        .eq("provider", provider.id)
        .contains("metadata", {
          product_id: productId,
          license_type: licenseType,
          bound_account_number: boundAccount,
        })
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (existingPending) {
        const meta = (existingPending.metadata ?? {}) as Record<string, unknown>;
        const existingRate = Number(meta.usd_to_ngn_rate);
        const existingUsd = Number(existingPending.amount_usd);
        const existingNgn =
          existingPending.amount_ngn != null
            ? Number(existingPending.amount_ngn)
            : NaN;
        const amountsMatch =
          existingNgn === amountNgn &&
          existingUsd === amountUsd &&
          existingRate === usdToNgnRate;

        if (amountsMatch) {
          return NextResponse.json({
            provider: existingPending.provider,
            reference: existingPending.reference,
            status: "PENDING",
            duplicate: true,
            instructions:
              existingPending.provider === "manual_bank"
                ? {
                    title: "Manual Bank Transfer Instructions",
                    amount_usd: existingUsd,
                    amount_ngn: existingNgn,
                    usd_to_ngn_rate: existingRate,
                    bank_account_number: String(
                      meta.bank_account_number ??
                        process.env.BANK_ACCOUNT_NUMBER ??
                        "Not configured"
                    ),
                    lines: [
                      `Bank: ${String(meta.bank_name ?? process.env.BANK_NAME ?? "Not configured")}`,
                      `Account Name: ${String(meta.bank_account_name ?? process.env.BANK_ACCOUNT_NAME ?? "Not configured")}`,
                      `Account Number: ${String(meta.bank_account_number ?? process.env.BANK_ACCOUNT_NUMBER ?? "Not configured")}`,
                      `Amount to Transfer: ₦${existingNgn.toLocaleString("en-NG")} ($${existingUsd.toFixed(2)} @ ₦${existingRate}/$)`,
                      `Reference / Narration: ${existingPending.reference}`,
                    ],
                    note: "You already have a pending transfer for this license. Include the exact reference in your transfer narration.",
                  }
                : {
                    title: "USDT Wallet Transfer Instructions",
                    amount_usd: existingUsd,
                    usd_to_ngn_rate: existingRate,
                    usdt_trc20_address: String(
                      meta.usdt_trc20_address ??
                        process.env.USDT_TRC20_ADDRESS ??
                        "Not configured"
                    ),
                    usdt_bep20_address: String(
                      meta.usdt_bep20_address ??
                        process.env.USDT_BEP20_ADDRESS ??
                        "Not configured"
                    ),
                    lines: [
                      `Amount: ${existingUsd.toFixed(2)} USDT`,
                      `TRC20 Wallet: ${String(meta.usdt_trc20_address ?? process.env.USDT_TRC20_ADDRESS ?? "Not configured")}`,
                      `BEP20 Wallet: ${String(meta.usdt_bep20_address ?? process.env.USDT_BEP20_ADDRESS ?? "Not configured")}`,
                      `Payment Reference: ${existingPending.reference}`,
                    ],
                    note: "You already have a pending USDT order for this license. Keep your TxID for admin verification.",
                  },
            authorization_url: null,
          });
        }
      }

      const productSlug = String(
        body.product_slug ?? product.slug ?? product.id
      ).trim();
      const platform = String(
        body.platform ?? product.platform ?? "MT5"
      ).trim();

      const result = await provider.initialize({
        payment_type: "LICENSE_PURCHASE",
        subscription_id: null,
        amount_usd: amountUsd,
        amount_ngn: amountNgn,
        email,
        user_id: userId,
        metadata: {
          product_id: productId,
          product_slug: productSlug,
          product_name: product.title ?? product.name ?? "Software License",
          license_type: licenseType,
          license_tier: licenseTier,
          platform,
          bound_account_number: boundAccount,
          currency: body.currency === "USD" ? "USD" : "NGN",
          usd_to_ngn_rate: usdToNgnRate,
        },
      });

      return NextResponse.json({
        ...result,
        authorization_url: result.redirect_url ?? null,
      });
    }

    const amountUsd = Number(body.amount_usd);
    if (
      !body.subscription_id ||
      !Number.isFinite(amountUsd) ||
      amountUsd < 20
    ) {
      return NextResponse.json(
        {
          error:
            "Valid subscription_id and amount_usd (minimum $20) are required.",
        },
        { status: 400 }
      );
    }

    const { data: sub, error: subError } = await supabaseAdmin
      .from("copy_subscriptions")
      .select("id, user_id")
      .eq("id", body.subscription_id)
      .single();

    if (subError || !sub) {
      return NextResponse.json(
        { error: "Copytrading subscription not found." },
        { status: 404 }
      );
    }

    if (sub.user_id !== userId) {
      return NextResponse.json(
        { error: "You do not have permission to top up this subscription." },
        { status: 403 }
      );
    }

    const normalizedAmountUsd = Number(amountUsd.toFixed(2));
    // Reuse existing PENDING BUFFER_TOPUP for same user + subscription + provider + amount
    const { data: existingTopup } = await supabaseAdmin
      .from("payments")
      .select("reference, provider, status, amount_usd, amount_ngn, metadata")
      .eq("payment_type", "BUFFER_TOPUP")
      .eq("user_id", userId)
      .eq("subscription_id", sub.id)
      .eq("provider", provider.id)
      .eq("status", "PENDING")
      .eq("amount_usd", normalizedAmountUsd)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existingTopup) {
      const meta = (existingTopup.metadata ?? {}) as Record<string, unknown>;
      const rate = Number(meta.usd_to_ngn_rate ?? process.env.PAYSTACK_USD_TO_NGN_RATE ?? 1600);
      const existingUsd = Number(existingTopup.amount_usd);
      const existingNgn = existingTopup.amount_ngn != null ? Number(existingTopup.amount_ngn) : undefined;
      return NextResponse.json({
        provider: existingTopup.provider,
        reference: existingTopup.reference,
        status: "PENDING",
        duplicate: true,
        client_marked_sent_at:
          typeof meta.client_marked_sent_at === "string"
            ? meta.client_marked_sent_at
            : null,
        client_proof:
          typeof meta.client_proof === "string" ? meta.client_proof : null,
        instructions:
          existingTopup.provider === "manual_bank"
            ? {
                title: "Manual Bank Transfer Instructions",
                amount_usd: existingUsd,
                amount_ngn: existingNgn,
                usd_to_ngn_rate: rate,
                lines: [
                  `Bank: ${String(meta.bank_name ?? process.env.BANK_NAME ?? "Not configured")}`,
                  `Account Name: ${String(meta.bank_account_name ?? process.env.BANK_ACCOUNT_NAME ?? "Not configured")}`,
                  `Account Number: ${String(meta.bank_account_number ?? process.env.BANK_ACCOUNT_NUMBER ?? "Not configured")}`,
                  `Amount to Transfer: ₦${(existingNgn ?? Math.round(existingUsd * rate)).toLocaleString("en-NG")} ($${existingUsd.toFixed(2)} @ ₦${rate}/$)`,
                  `Reference / Narration: ${existingTopup.reference}`,
                ],
                note: "You already have a pending transfer for this top-up. Include the exact reference in your transfer narration.",
              }
            : {
                title: "USDT Wallet Transfer Instructions",
                amount_usd: existingUsd,
                lines: [
                  `Amount: ${existingUsd.toFixed(2)} USDT`,
                  `TRC20 Wallet: ${String(meta.usdt_trc20_address ?? process.env.USDT_TRC20_ADDRESS ?? "Not configured")}`,
                  `BEP20 Wallet: ${String(meta.usdt_bep20_address ?? process.env.USDT_BEP20_ADDRESS ?? "Not configured")}`,
                  `Payment Reference: ${existingTopup.reference}`,
                ],
                note: "You already have a pending USDT order for this top-up. Keep your TxID for admin verification.",
              },
        authorization_url: null,
      });
    }

    const result = await provider.initialize({
      payment_type: "BUFFER_TOPUP",
      subscription_id: sub.id,
      amount_usd: normalizedAmountUsd,
      email,
      user_id: userId,
    });

    return NextResponse.json({
      ...result,
      // Backward-compatible alias for callers expecting Paystack's field name
      authorization_url: result.redirect_url ?? null,
    });
  } catch (err) {
    console.error("Unified payment initialize error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Unexpected payment initialization error.",
      },
      { status: 500 }
    );
  }
}
