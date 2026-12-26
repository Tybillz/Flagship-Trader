import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type { NormalizedTopupEvent } from "./types";

export interface ApplyBufferTopupResult {
  ok: boolean;
  status: number;
  duplicate?: boolean;
  error?: string;
  subscription_id?: string;
  credit_buffer_usd?: number;
  hold_cleared?: boolean;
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
    .select("*")
    .eq("id", subscription_id)
    .single();

  if (fetchError || !sub) {
    console.error("Buffer top-up subscription not found:", fetchError);
    return {
      ok: false,
      status: 404,
      error: "Subscription not found for buffer top-up.",
    };
  }

  // Strict idempotency guard: skip if this reference was already applied
  const appliedRefs = Array.isArray(sub.applied_topup_refs)
    ? (sub.applied_topup_refs as string[])
    : [];
  if (
    sub.last_topup_reference === reference ||
    appliedRefs.includes(reference)
  ) {
    return {
      ok: true,
      status: 200,
      duplicate: true,
      subscription_id,
      credit_buffer_usd: Number(sub.credit_buffer_usd ?? 0),
    };
  }

  const currentBuffer = Number(sub.credit_buffer_usd ?? 0);
  const nextBuffer = Number((currentBuffer + creditedUsd).toFixed(2));
  const accountBalance = Number(
    sub.account_balance_usd ?? sub.starting_balance_usd ?? 500
  );
  const minRequiredBuffer = Math.max(
    20,
    Math.ceil(Math.max(500, accountBalance) / 500) * 20
  );

  const updatePayload: Record<string, unknown> = {
    credit_buffer_usd: nextBuffer,
    last_topup_reference: reference,
    applied_topup_refs: [...appliedRefs, reference],
  };

  // Clear BUFFER_DEPLETED only when tier minimum is met.
  // NEVER clear CLIENT_PAUSED, ADMIN_HOLD, or BILLING_HOLD.
  let holdCleared = false;
  const pauseReason = String(sub.pause_reason ?? "").toUpperCase();
  const isApproved =
    String(sub.verification_status ?? "PENDING_VERIFICATION").toUpperCase() ===
    "APPROVED";
  if (
    isApproved &&
    sub.status === "PAUSED" &&
    pauseReason === "BUFFER_DEPLETED" &&
    nextBuffer >= minRequiredBuffer
  ) {
    updatePayload.status = "ACTIVE";
    updatePayload.pause_reason = "NONE";
    updatePayload.paused_by = null;
    updatePayload.paused_at = null;
    updatePayload.grace_started_at = null;
    holdCleared = true;
  }

  const { error: updateError } = await supabaseAdmin
    .from("copy_subscriptions")
    .update(updatePayload)
    .eq("id", subscription_id);

  if (updateError) {
    console.error("Buffer top-up update error:", updateError);
    return {
      ok: false,
      status: 500,
      error: "Failed to credit buffer.",
    };
  }

  return {
    ok: true,
    status: 200,
    duplicate: false,
    subscription_id,
    credit_buffer_usd: nextBuffer,
    hold_cleared: holdCleared,
  };
}
