import crypto from "crypto";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type {
  InitPaymentInput,
  InitPaymentResult,
  PaymentProviderAdapter,
} from "../types";

export const cryptoUsdtProvider: PaymentProviderAdapter = {
  id: "crypto_usdt",

  async initialize(input: InitPaymentInput): Promise<InitPaymentResult> {
    const shortId = crypto.randomBytes(4).toString("hex").toUpperCase();
    const reference = `FT-USDT-${shortId}`;
    const amountUsd = Number(input.amount_usd.toFixed(2));

    const trc20 =
      process.env.USDT_TRC20_ADDRESS ||
      "Not configured (set USDT_TRC20_ADDRESS)";
    const bep20 =
      process.env.USDT_BEP20_ADDRESS ||
      "Not configured (set USDT_BEP20_ADDRESS)";

    const supabaseAdmin = getSupabaseAdmin();
    const { error } = await supabaseAdmin.from("payments").insert({
      reference,
      provider: "crypto_usdt",
      payment_type: input.payment_type,
      subscription_id: input.subscription_id ?? null,
      user_id: input.user_id ?? null,
      email: input.email,
      amount_usd: amountUsd,
      amount_ngn: null,
      status: "PENDING",
      metadata: {
        ...(input.metadata ?? {}),
        usdt_trc20_address: trc20,
        usdt_bep20_address: bep20,
      },
    });

    if (error) {
      throw new Error(`Failed to create pending USDT payment: ${error.message}`);
    }

    const note =
      input.payment_type === "LICENSE_PURCHASE"
        ? "Send exact USDT via TRC20 or BEP20 and keep your transaction hash (TxID) for verification. Your license key will be issued in your Member Area once an admin approves the transfer."
        : "Send exact USDT via TRC20 or BEP20 and keep your transaction hash (TxID) for verification. Your buffer will be credited once an admin approves the transfer.";

    return {
      provider: "crypto_usdt",
      reference,
      status: "PENDING",
      instructions: {
        title: "USDT Wallet Transfer Instructions",
        amount_usd: amountUsd,
        lines: [
          `Amount: ${amountUsd.toFixed(2)} USDT`,
          `TRC20 Wallet: ${trc20}`,
          `BEP20 Wallet: ${bep20}`,
          `Payment Reference: ${reference}`,
        ],
        note,
      },
    };
  },
};
