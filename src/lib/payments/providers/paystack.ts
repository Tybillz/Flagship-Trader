import crypto from "crypto";
import type {
  InitPaymentInput,
  InitPaymentResult,
  NormalizedTopupEvent,
  PaymentProviderAdapter,
} from "../types";

export function verifyPaystackSignature(
  rawBody: string,
  signature: string | null,
  secret: string
): boolean {
  if (!signature) return false;
  const expectedHash = crypto
    .createHmac("sha512", secret)
    .update(rawBody)
    .digest("hex");
  return expectedHash === signature;
}

export function normalizePaystackBufferTopupEvent(
  event: Record<string, unknown>
): NormalizedTopupEvent | null {
  if (event.event !== "charge.success") return null;

  const data = (event.data ?? {}) as Record<string, unknown>;
  const metadata = (data.metadata ?? {}) as Record<string, unknown>;
  const reference = typeof data.reference === "string" ? data.reference : null;

  if (
    metadata.payment_type !== "BUFFER_TOPUP" ||
    !metadata.subscription_id ||
    !reference
  ) {
    return null;
  }

  return {
    reference,
    provider: "paystack",
    subscription_id: String(metadata.subscription_id),
    user_id: metadata.user_id ? String(metadata.user_id) : null,
    amount_usd: Number(metadata.amount_usd),
  };
}

export const paystackProvider: PaymentProviderAdapter = {
  id: "paystack",

  async initialize(input: InitPaymentInput): Promise<InitPaymentResult> {
    const paystackSecret = process.env.PAYSTACK_SECRET_KEY;
    if (!paystackSecret) {
      throw new Error("Payment gateway is not configured.");
    }

    const usdToNgnRate = Number(process.env.PAYSTACK_USD_TO_NGN_RATE || 1600);
    if (!Number.isFinite(usdToNgnRate) || usdToNgnRate <= 0) {
      throw new Error("Invalid PAYSTACK_USD_TO_NGN_RATE configuration.");
    }

    const amountNgn = Math.round(input.amount_usd * usdToNgnRate);
    const paystackRes = await fetch(
      "https://api.paystack.co/transaction/initialize",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${paystackSecret}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: input.email,
          amount: amountNgn * 100, // Paystack expects kobo for NGN
          currency: "NGN",
          metadata: {
            payment_type: "BUFFER_TOPUP",
            subscription_id: input.subscription_id,
            amount_usd: Number(input.amount_usd.toFixed(2)),
            amount_ngn: amountNgn,
            usd_to_ngn_rate: usdToNgnRate,
            user_id: input.user_id ?? null,
          },
        }),
      }
    );

    const paystackData = await paystackRes.json();
    if (!paystackRes.ok || !paystackData.status) {
      throw new Error(
        paystackData.message || "Unable to initialize buffer top-up."
      );
    }

    return {
      provider: "paystack",
      reference: String(paystackData.data.reference),
      status: "REDIRECT",
      redirect_url: String(paystackData.data.authorization_url),
    };
  },

  async verifyAndNormalizeWebhook(req: Request, rawBody: string) {
    const paystackSecret = process.env.PAYSTACK_SECRET_KEY;
    if (!paystackSecret) {
      return {
        ok: false,
        status: 500,
        error: "Payment gateway is not configured.",
      };
    }

    const signature = req.headers.get("x-paystack-signature");
    if (!signature) {
      return { ok: false, status: 401, error: "Missing signature." };
    }

    if (!verifyPaystackSignature(rawBody, signature, paystackSecret)) {
      return { ok: false, status: 401, error: "Invalid signature." };
    }

    const parsed = JSON.parse(rawBody) as Record<string, unknown>;
    const normalized = normalizePaystackBufferTopupEvent(parsed);
    return { ok: true, event: normalized };
  },
};
