import crypto from "crypto";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type {
  InitPaymentInput,
  InitPaymentResult,
  PaymentProviderAdapter,
} from "../types";

export const manualBankProvider: PaymentProviderAdapter = {
  id: "manual_bank",

  async initialize(input: InitPaymentInput): Promise<InitPaymentResult> {
    const shortId = crypto.randomBytes(4).toString("hex").toUpperCase();
    const reference = `FT-BANK-${shortId}`;

    const usdToNgnRate = Number(process.env.PAYSTACK_USD_TO_NGN_RATE || 1600);
    const rate =
      Number.isFinite(usdToNgnRate) && usdToNgnRate > 0 ? usdToNgnRate : 1600;
    const amountUsd = Number(input.amount_usd.toFixed(2));
    const amountNgn =
      input.amount_ngn != null && Number.isFinite(Number(input.amount_ngn)) && Number(input.amount_ngn) > 0
        ? Math.round(Number(input.amount_ngn))
        : Math.round(amountUsd * rate);

    const bankName = process.env.BANK_NAME || "Not configured (set BANK_NAME)";
    const bankAccountName =
      process.env.BANK_ACCOUNT_NAME ||
      "Not configured (set BANK_ACCOUNT_NAME)";
    const bankAccountNumber =
      process.env.BANK_ACCOUNT_NUMBER ||
      "Not configured (set BANK_ACCOUNT_NUMBER)";

    const supabaseAdmin = getSupabaseAdmin();
    const { error } = await supabaseAdmin.from("payments").insert({
      reference,
      provider: "manual_bank",
      payment_type: input.payment_type,
      subscription_id: input.subscription_id ?? null,
      user_id: input.user_id ?? null,
      email: input.email,
      amount_usd: amountUsd,
      amount_ngn: amountNgn,
      status: "PENDING",
      metadata: {
        ...(input.metadata ?? {}),
        usd_to_ngn_rate: rate,
        bank_name: bankName,
        bank_account_name: bankAccountName,
        bank_account_number: bankAccountNumber,
      },
    });

    if (error) {
      throw new Error(`Failed to create pending bank transfer: ${error.message}`);
    }

    const note =
      input.payment_type === "LICENSE_PURCHASE"
        ? "Include the exact reference in your transfer narration. Your license key will be issued in your Member Area once an admin confirms receipt."
        : "Include the exact reference in your transfer narration. Your credit buffer will be updated once an admin confirms receipt.";

    return {
      provider: "manual_bank",
      reference,
      status: "PENDING",
      instructions: {
        title: "Manual Bank Transfer Instructions",
        amount_usd: amountUsd,
        amount_ngn: amountNgn,
        usd_to_ngn_rate: rate,
        lines: [
          `Bank: ${bankName}`,
          `Account Name: ${bankAccountName}`,
          `Account Number: ${bankAccountNumber}`,
          `Amount to Transfer: ₦${amountNgn.toLocaleString("en-NG")} ($${amountUsd.toFixed(2)} @ ₦${rate}/$)`,
          `Reference / Narration: ${reference}`,
        ],
        note,
      },
    };
  },
};
