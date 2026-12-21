import { NextResponse } from "next/server";
import { getPaymentProvider } from "@/lib/payments/providers";
import { applyBufferTopup } from "@/lib/payments/applyBufferTopup";

export async function POST(
  req: Request,
  context: { params: Promise<{ provider: string }> }
) {
  try {
    const { provider: providerParam } = await context.params;
    if (providerParam.trim().toLowerCase() === "paystack") {
      return NextResponse.json(
        {
          error:
            "Paystack is disabled for credit buffer top-ups on this endpoint. Please use manual_bank or crypto_usdt.",
        },
        { status: 400 }
      );
    }

    const provider = getPaymentProvider(providerParam);
    if (!provider) {
      return NextResponse.json(
        { error: `Unknown payment provider: ${providerParam}` },
        { status: 404 }
      );
    }

    if (!provider.verifyAndNormalizeWebhook) {
      return NextResponse.json(
        { error: `Provider '${provider.id}' does not accept automated webhooks.` },
        { status: 400 }
      );
    }

    const rawBody = await req.text();
    const verified = await provider.verifyAndNormalizeWebhook(req, rawBody);
    if (!verified.ok) {
      return NextResponse.json(
        { error: verified.error },
        { status: verified.status }
      );
    }

    if (!verified.event) {
      return NextResponse.json({ received: true, ignored: true });
    }

    const result = await applyBufferTopup(verified.event);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json({
      received: true,
      duplicate: Boolean(result.duplicate),
      credit_buffer_usd: result.credit_buffer_usd,
      hold_cleared: Boolean(result.hold_cleared),
    });
  } catch (err) {
    console.error("Unified payment webhook error:", err);
    return NextResponse.json({ error: "Webhook error." }, { status: 500 });
  }
}
