import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    // Credit Buffer Top-Up flow
    if (body.payment_type === "BUFFER_TOPUP") {
      const { subscription_id, amount_usd, email, userId } = body as {
        subscription_id?: string;
        amount_usd?: number;
        email?: string;
        userId?: string;
      };

      const amountUsd = Number(amount_usd);
      if (!subscription_id || !email || !Number.isFinite(amountUsd) || amountUsd < 20) {
        return NextResponse.json(
          { error: "Valid subscription_id, email, and amount_usd (minimum $20) are required." },
          { status: 400 }
        );
      }

      const paystackSecret = process.env.PAYSTACK_SECRET_KEY;
      if (!paystackSecret) {
        return NextResponse.json(
          { error: "Payment gateway is not configured." },
          { status: 500 }
        );
      }

      const supabaseAdmin = getSupabaseAdmin();
      const { data: sub, error: subError } = await supabaseAdmin
        .from("copy_subscriptions")
        .select("id, user_id, account_number")
        .eq("id", subscription_id)
        .single();

      if (subError || !sub) {
        return NextResponse.json(
          { error: "Copytrading subscription not found." },
          { status: 404 }
        );
      }

      const usdToNgnRate = Number(process.env.PAYSTACK_USD_TO_NGN_RATE || 1600);
      if (!Number.isFinite(usdToNgnRate) || usdToNgnRate <= 0) {
        return NextResponse.json(
          { error: "Invalid PAYSTACK_USD_TO_NGN_RATE configuration." },
          { status: 500 }
        );
      }

      const amountNgn = Math.round(amountUsd * usdToNgnRate);
      const paystackRes = await fetch(
        "https://api.paystack.co/transaction/initialize",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${paystackSecret}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email,
            amount: amountNgn * 100, // Paystack expects kobo for NGN
            currency: "NGN",
            metadata: {
              payment_type: "BUFFER_TOPUP",
              subscription_id: sub.id,
              amount_usd: Number(amountUsd.toFixed(2)),
              amount_ngn: amountNgn,
              usd_to_ngn_rate: usdToNgnRate,
              user_id: userId ?? sub.user_id ?? null,
            },
          }),
        }
      );

      const paystackData = await paystackRes.json();
      if (!paystackRes.ok || !paystackData.status) {
        return NextResponse.json(
          { error: paystackData.message || "Unable to initialize buffer top-up." },
          { status: 502 }
        );
      }

      return NextResponse.json({
        authorization_url: paystackData.data.authorization_url,
        reference: paystackData.data.reference,
      });
    }

    const { productId, email, userId, licenseType, currency = "NGN" } = body as {
      productId: string;
      email: string;
      userId?: string;
      licenseType: "PURCHASE" | "RENT";
      currency?: "NGN" | "USD";
    };

    if (!productId || !email || !licenseType) {
      return NextResponse.json(
        { error: "Missing required checkout fields." },
        { status: 400 }
      );
    }

    const paystackSecret = process.env.PAYSTACK_SECRET_KEY;
    if (!paystackSecret) {
      return NextResponse.json(
        { error: "Payment gateway is not configured." },
        { status: 500 }
      );
    }

    const supabaseAdmin = getSupabaseAdmin();
    const { data: product, error: productError } = await supabaseAdmin
      .from("products")
      .select("*")
      .eq("id", productId)
      .single();

    if (productError || !product) {
      return NextResponse.json(
        { error: "Product not found." },
        { status: 404 }
      );
    }

    const isRent = licenseType === "RENT";
    const rawAmount =
      currency === "USD"
        ? isRent
          ? (product.rent_monthly_usd ?? product.usd_monthly ?? product.usdMonthly)
          : (product.buy_price_usd ?? product.usd_lifetime ?? product.usdLifetime)
        : isRent
          ? (product.rent_monthly_ngn ?? product.ngn_monthly ?? product.ngnMonthly)
          : (product.buy_price_ngn ?? product.ngn_lifetime ?? product.ngnLifetime);

    const unitAmount = Number(rawAmount);

    if (!Number.isFinite(unitAmount) || unitAmount <= 0) {
      return NextResponse.json(
        {
          error: `Missing or invalid ${currency} ${isRent ? "monthly rent" : "lifetime purchase"} price for this product.`,
        },
        { status: 400 }
      );
    }

    const paystackRes = await fetch(
      "https://api.paystack.co/transaction/initialize",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${paystackSecret}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          amount: Math.round(unitAmount * 100),
          currency,
          metadata: {
            product_id: product.id,
            user_id: userId ?? null,
            license_type: licenseType,
          },
        }),
      }
    );

    const paystackData = await paystackRes.json();
    if (!paystackRes.ok || !paystackData.status) {
      return NextResponse.json(
        { error: paystackData.message || "Unable to initialize payment." },
        { status: 502 }
      );
    }

    return NextResponse.json({
      authorization_url: paystackData.data.authorization_url,
      reference: paystackData.data.reference,
    });
  } catch (err) {
    console.error("Paystack initialize error:", err);
    return NextResponse.json(
      { error: "Unexpected checkout error." },
      { status: 500 }
    );
  }
}
