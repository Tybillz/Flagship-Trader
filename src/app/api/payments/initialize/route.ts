import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getPaymentProvider } from "@/lib/payments/providers";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      provider?: string;
      payment_type?: string;
      subscription_id?: string;
      amount_usd?: number;
      email?: string;
      userId?: string;
      user_id?: string;
    };

    if (body.provider?.trim().toLowerCase() === "paystack") {
      return NextResponse.json(
        {
          error:
            "Paystack is disabled for credit buffer top-ups. Please use Manual Bank Transfer (manual_bank) or USDT (crypto_usdt).",
        },
        { status: 400 }
      );
    }

    const provider = getPaymentProvider(body.provider);
    if (!provider || provider.id === "paystack") {
      return NextResponse.json(
        {
          error:
            "Unsupported buffer top-up provider. Please use manual_bank or crypto_usdt.",
        },
        { status: 400 }
      );
    }

    const paymentType = body.payment_type ?? "BUFFER_TOPUP";
    if (paymentType !== "BUFFER_TOPUP") {
      return NextResponse.json(
        { error: "Only BUFFER_TOPUP is currently supported on this endpoint." },
        { status: 400 }
      );
    }

    const amountUsd = Number(body.amount_usd);
    if (
      !body.subscription_id ||
      !body.email ||
      !Number.isFinite(amountUsd) ||
      amountUsd < 20
    ) {
      return NextResponse.json(
        {
          error:
            "Valid subscription_id, email, and amount_usd (minimum $20) are required.",
        },
        { status: 400 }
      );
    }

    const supabaseAdmin = getSupabaseAdmin();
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

    const result = await provider.initialize({
      payment_type: "BUFFER_TOPUP",
      subscription_id: sub.id,
      amount_usd: amountUsd,
      email: body.email,
      user_id: body.userId ?? body.user_id ?? sub.user_id ?? null,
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
