import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { applyBufferTopup } from "@/lib/payments/applyBufferTopup";
import type { PaymentProviderId } from "@/lib/payments/types";

export async function POST(
  request: Request,
  context: { params: Promise<{ reference: string }> }
) {
  const auth = await requireAdmin(request);
  if ("errorResponse" in auth) return auth.errorResponse;

  const { reference } = await context.params;
  if (!reference) {
    return NextResponse.json(
      { error: "Payment reference is required." },
      { status: 400 }
    );
  }

  const supabaseAdmin = getSupabaseAdmin();
  const { data: payment, error: fetchError } = await supabaseAdmin
    .from("payments")
    .select("*")
    .eq("reference", reference)
    .single();

  if (fetchError || !payment) {
    return NextResponse.json(
      { error: "Payment record not found." },
      { status: 404 }
    );
  }

  if (payment.status === "APPROVED") {
    return NextResponse.json({
      ok: true,
      duplicate: true,
      reference: payment.reference,
      status: "APPROVED",
    });
  }

  if (payment.status !== "PENDING") {
    return NextResponse.json(
      { error: `Cannot approve payment in status '${payment.status}'.` },
      { status: 409 }
    );
  }

  const settlement = await applyBufferTopup({
    reference: String(payment.reference),
    provider: payment.provider as PaymentProviderId,
    subscription_id: String(payment.subscription_id),
    user_id: payment.user_id ? String(payment.user_id) : null,
    amount_usd: Number(payment.amount_usd),
  });

  if (!settlement.ok) {
    return NextResponse.json(
      { error: settlement.error || "Failed to apply buffer top-up." },
      { status: settlement.status }
    );
  }

  const { error: updateError } = await supabaseAdmin
    .from("payments")
    .update({
      status: "APPROVED",
      approved_at: new Date().toISOString(),
      approved_by: auth.user.id,
    })
    .eq("reference", reference);

  if (updateError) {
    console.error("Failed to mark payment APPROVED:", updateError);
    return NextResponse.json(
      { error: "Buffer credited, but failed to update payment status." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    reference: payment.reference,
    status: "APPROVED",
    credit_buffer_usd: settlement.credit_buffer_usd,
    hold_cleared: Boolean(settlement.hold_cleared),
  });
}
