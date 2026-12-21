import crypto from "crypto";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { applyBufferTopup } from "@/lib/payments/applyBufferTopup";
import type { PaymentProviderId } from "@/lib/payments/types";

function generateLicenseKey() {
  const seg = () => crypto.randomBytes(2).toString("hex").toUpperCase();
  return `FT-${seg()}-${seg()}-${seg()}`;
}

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

  if (payment.payment_type === "LICENSE_PURCHASE") {
    const metadata = (payment.metadata ?? {}) as Record<string, unknown>;
    const productId = String(metadata.product_id ?? "").trim();
    const boundAccountNumber = String(metadata.bound_account_number ?? "").trim() || null;
    const rawType = String(
      metadata.license_tier ?? metadata.license_type ?? "PURCHASE"
    )
      .trim()
      .toUpperCase();
    const licenseType =
      rawType === "RENT" || rawType === "RENTAL" || rawType === "MONTHLY"
        ? "RENT"
        : "PURCHASE";

    if (!productId) {
      return NextResponse.json(
        { error: "License payment is missing metadata.product_id." },
        { status: 400 }
      );
    }

    const expiresAt =
      licenseType === "RENT"
        ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
        : null;

    // Idempotent license issuance keyed by paystack_reference = payment.reference
    // Strictly never calls applyBufferTopup or touches copy_subscriptions.credit_buffer_usd
    const { data: license, error: licenseError } = await supabaseAdmin
      .from("licenses")
      .upsert(
        {
          license_key: generateLicenseKey(),
          product_id: productId,
          user_id: payment.user_id ?? null,
          access_type: licenseType,
          status: "ACTIVE",
          bound_account_number: boundAccountNumber,
          expires_at: expiresAt,
          paystack_reference: payment.reference,
          amount_paid_ngn:
            payment.amount_ngn != null ? Math.round(Number(payment.amount_ngn)) : null,
        },
        { onConflict: "paystack_reference" }
      )
      .select("license_key, status, access_type, bound_account_number, expires_at")
      .single();

    if (licenseError) {
      console.error("Failed to issue license on approval:", licenseError);
      return NextResponse.json(
        { error: "Failed to issue software license." },
        { status: 500 }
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
      console.error("Failed to mark license payment APPROVED:", updateError);
      return NextResponse.json(
        { error: "License issued, but failed to update payment status." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      payment_type: "LICENSE_PURCHASE",
      reference: payment.reference,
      status: "APPROVED",
      license,
    });
  }

  if (payment.payment_type !== "BUFFER_TOPUP") {
    return NextResponse.json(
      { error: `Unsupported payment_type '${payment.payment_type}'.` },
      { status: 400 }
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
