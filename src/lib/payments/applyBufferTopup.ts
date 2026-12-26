import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type { NormalizedTopupEvent } from "./types";

export interface ApplyBufferTopupResult {
  ok: boolean;
  status: number;
  duplicate?: boolean;
  error?: string;
  subscription_id?: string;
  wallet_balance_usd?: number;
  credit_buffer_usd?: number;
  owed_fees_usd?: number;
  paid_owed_usd?: number;
  hold_cleared?: boolean;
}

export async function clearBufferDepletedIfEligible(
  supabaseAdmin: ReturnType<typeof getSupabaseAdmin>,
  userId: string,
  balanceAfter: number,
  owedAfter: number
): Promise<{ holdCleared: boolean; error?: string }> {
  if (owedAfter > 0) {
    return { holdCleared: false };
  }

  const { data: approvedSubs, error: queryError } = await supabaseAdmin
    .from("copy_subscriptions")
    .select("id, account_balance_usd")
    .eq("user_id", userId)
    .eq("verification_status", "APPROVED")
    .in("status", ["ACTIVE", "PAUSED"]);

  if (queryError) {
    console.error("Failed to query approved subscriptions for unpause:", queryError);
    return { holdCleared: false, error: "Failed to check unpause eligibility." };
  }

  const approvedList = approvedSubs ?? [];
  const highestSingleMin = approvedList.reduce((maxMin, row) => {
    const accountBalance = Number(row.account_balance_usd ?? 500);
    const minReq = Math.max(
      10,
      Math.ceil(Math.max(500, accountBalance) / 500) * 10
    );
    return Math.max(maxMin, minReq);
  }, 10);

  if (balanceAfter < highestSingleMin) {
    return { holdCleared: false };
  }

  // NEVER clear CLIENT_PAUSED, ADMIN_HOLD, or BILLING_HOLD.
  const { data: clearedRows, error: clearError } = await supabaseAdmin
    .from("copy_subscriptions")
    .update({
      status: "ACTIVE",
      pause_reason: "NONE",
      paused_by: null,
      paused_at: null,
      grace_started_at: null,
    })
    .eq("user_id", userId)
    .eq("verification_status", "APPROVED")
    .eq("status", "PAUSED")
    .eq("pause_reason", "BUFFER_DEPLETED")
    .select("id");

  if (clearError) {
    console.error("Failed to clear BUFFER_DEPLETED hold:", clearError);
    return { holdCleared: false, error: "Failed to clear buffer hold." };
  }

  return { holdCleared: Boolean(clearedRows && clearedRows.length > 0) };
}

export async function applyBufferTopup(
  event: NormalizedTopupEvent
): Promise<ApplyBufferTopupResult> {
  const { reference, subscription_id, amount_usd } = event;
  const creditedUsd = Number(amount_usd);

  if (!subscription_id || !reference) {
    return {
      ok: false,
      status: 400,
      error: "Missing subscription_id or reference for buffer top-up.",
    };
  }

  if (!Number.isFinite(creditedUsd) || creditedUsd <= 0) {
    return {
      ok: false,
      status: 400,
      error: "Invalid amount_usd for buffer top-up (must be > 0).",
    };
  }

  const supabaseAdmin = getSupabaseAdmin();
  const { data: sub, error: fetchError } = await supabaseAdmin
    .from("copy_subscriptions")
    .select("id, user_id")
    .eq("id", subscription_id)
    .single();

  if (fetchError || !sub || !sub.user_id) {
    console.error("Buffer top-up subscription not found:", fetchError);
    return {
      ok: false,
      status: 404,
      error: "Subscription not found for buffer top-up.",
    };
  }

  // Atomic RPC: applies top-up to owed_fees_usd first, then credits balance_usd,
  // and enforces idempotency on `reference`.
  const { data: rpcResult, error: rpcError } = await supabaseAdmin.rpc(
    "apply_wallet_topup",
    {
      p_user_id: sub.user_id,
      p_amount: creditedUsd,
      p_reference: `topup:${reference}`,
      p_subscription_id: subscription_id,
    }
  );

  if (rpcError || !rpcResult) {
    console.error("Wallet top-up RPC error:", rpcError);
    return {
      ok: false,
      status: 500,
      error: "Failed to credit shared client wallet.",
    };
  }

  const duplicate = Boolean(rpcResult.duplicate);
  const balanceAfter = Number(rpcResult.balance_after ?? 0);
  const owedAfter = Number(rpcResult.owed_after ?? 0);
  const paidOwed = duplicate ? 0 : Number(rpcResult.paid_owed ?? 0);

  // Run the unpause check on BOTH new and duplicate top-ups so a retry
  // after a transient unpause failure still clears BUFFER_DEPLETED.
  const { holdCleared } = await clearBufferDepletedIfEligible(
    supabaseAdmin,
    sub.user_id,
    balanceAfter,
    owedAfter
  );

  return {
    ok: true,
    status: 200,
    duplicate,
    subscription_id,
    wallet_balance_usd: balanceAfter,
    credit_buffer_usd: balanceAfter,
    owed_fees_usd: owedAfter,
    paid_owed_usd: paidOwed,
    hold_cleared: holdCleared,
  };
}
