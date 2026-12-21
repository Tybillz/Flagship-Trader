export type PaymentProviderId = "paystack" | "manual_bank" | "crypto_usdt";
export type BufferTopupProviderId = "manual_bank" | "crypto_usdt";

export interface InitPaymentInput {
  payment_type: "BUFFER_TOPUP";
  subscription_id: string;
  amount_usd: number;
  email: string;
  user_id?: string | null;
}

export interface PaymentInstructions {
  title: string;
  lines: string[];
  amount_usd: number;
  amount_ngn?: number;
  usd_to_ngn_rate?: number;
  note?: string;
}

export interface InitPaymentResult {
  provider: PaymentProviderId;
  reference: string;
  status: "REDIRECT" | "PENDING";
  redirect_url?: string;
  instructions?: PaymentInstructions;
}

export interface NormalizedTopupEvent {
  reference: string;
  provider: PaymentProviderId;
  subscription_id: string;
  user_id?: string | null;
  amount_usd: number;
}

export interface PaymentProviderAdapter {
  id: PaymentProviderId;
  initialize(input: InitPaymentInput): Promise<InitPaymentResult>;
  verifyAndNormalizeWebhook?(
    req: Request,
    rawBody: string
  ): Promise<
    | { ok: true; event: NormalizedTopupEvent | null }
    | { ok: false; status: number; error: string }
  >;
}
