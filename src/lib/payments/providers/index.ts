import type {
  BufferTopupProviderId,
  PaymentProviderAdapter,
  PaymentProviderId,
} from "../types";
import { paystackProvider } from "./paystack";
import { manualBankProvider } from "./manual-bank";
import { cryptoUsdtProvider } from "./crypto-usdt";

const PROVIDERS: Record<PaymentProviderId, PaymentProviderAdapter> = {
  paystack: paystackProvider,
  manual_bank: manualBankProvider,
  crypto_usdt: cryptoUsdtProvider,
};

export const ENABLED_BUFFER_TOPUP_PROVIDERS: readonly BufferTopupProviderId[] = [
  "manual_bank",
  "crypto_usdt",
];

export function isPaymentProviderId(value: string): value is PaymentProviderId {
  return value in PROVIDERS;
}

export function isBufferTopupProviderId(
  value: string
): value is BufferTopupProviderId {
  return (ENABLED_BUFFER_TOPUP_PROVIDERS as readonly string[]).includes(value);
}

export function getDefaultPaymentProvider(): BufferTopupProviderId {
  const configured = (process.env.DEFAULT_PAYMENT_PROVIDER ?? "manual_bank")
    .trim()
    .toLowerCase();
  return isBufferTopupProviderId(configured) ? configured : "manual_bank";
}

export function getPaymentProvider(
  id?: string | null
): PaymentProviderAdapter | null {
  if (!id) return PROVIDERS[getDefaultPaymentProvider()];
  const normalized = id.trim().toLowerCase();
  if (!isPaymentProviderId(normalized)) return null;
  return PROVIDERS[normalized];
}
