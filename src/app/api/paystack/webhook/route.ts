import crypto from "crypto";
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

function generateLicenseKey(): string {
  const part = () =>
    crypto.randomBytes(2).toString("hex").toUpperCase();
  return `FT-${part()}-${part()}`;
}

export async function POST(req: Request) {
  try {
    const paystackSecret = process.env.PAYSTACK_SECRET_KEY;
    if (!paystackSecret) {
      return NextResponse.json(
        { error: "Payment gateway is not configured." },
        { status: 500 }
      );
    }

    const rawBody = await req.text();
    const signature = req.headers.get("x-paystack-signature");

    if (!signature) {
      return NextResponse.json({ error: "Missing signature." }, { status: 401 });
    }

    const expectedHash = crypto
      .createHmac("sha512", paystackSecret)
      .update(rawBody)
      .digest("hex");

    if (expectedHash !== signature) {
      return NextResponse.json({ error: "Invalid signature." }, { status: 401 });
    }

    const event = JSON.parse(rawBody);

    if (event.event === "charge.success") {
      const metadata = event.data?.metadata ?? {};
      const reference = event.data?.reference ?? null;

      // Credit Buffer Top-Up settlement
      if (
        metadata.payment_type === "BUFFER_TOPUP" &&
        metadata.subscription_id &&
        reference
      ) {
        const supabaseAdmin = getSupabaseAdmin();
        const subscriptionId = String(metadata.subscription_id);
        const creditedUsd = Number(metadata.amount_usd);
        if (!Number.isFinite(creditedUsd) || creditedUsd <= 0) {
          console.error("Buffer top-up missing valid metadata.amount_usd:", metadata);
          return NextResponse.json(
            { error: "Missing valid amount_usd in buffer top-up metadata." },
            { status: 400 }
          );
        }

        if (Number.isFinite(creditedUsd) && creditedUsd > 0) {
          const { data: sub, error: fetchError } = await supabaseAdmin
            .from("copy_subscriptions")
            .select("*")
            .eq("id", subscriptionId)
            .single();

          if (fetchError || !sub) {
            console.error("Buffer top-up subscription not found:", fetchError);
            return NextResponse.json(
              { error: "Subscription not found for buffer top-up." },
              { status: 404 }
            );
          }

          // Idempotency guard: skip if this reference was already applied
          const appliedRefs = Array.isArray(sub.applied_topup_refs)
            ? (sub.applied_topup_refs as string[])
            : [];
          if (
            sub.last_topup_reference === reference ||
            appliedRefs.includes(reference)
          ) {
            return NextResponse.json({ received: true, duplicate: true });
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
          };

          // Clear BUFFER_DEPLETED / BILLING_HOLD only when tier minimum is met.
          // Never clear an explicit ADMIN_HOLD.
          const pauseReason = String(sub.pause_reason ?? "").toUpperCase();
          if (
            sub.status === "PAUSED" &&
            (pauseReason === "BUFFER_DEPLETED" ||
              pauseReason === "BILLING_HOLD") &&
            nextBuffer >= minRequiredBuffer
          ) {
            updatePayload.status = "ACTIVE";
            updatePayload.pause_reason = "NONE";
            updatePayload.paused_by = null;
            updatePayload.paused_at = null;
          }

          const { error: updateError } = await supabaseAdmin
            .from("copy_subscriptions")
            .update(updatePayload)
            .eq("id", subscriptionId);

          if (updateError) {
            console.error("Buffer top-up update error:", updateError);
            return NextResponse.json(
              { error: "Failed to credit buffer." },
              { status: 500 }
            );
          }
        }

        return NextResponse.json({ received: true });
      }

      const productId = metadata.product_id;
      const userId = metadata.user_id ?? null;
      const rawType = String(metadata.license_type ?? "").trim().toUpperCase();
      const licenseType =
        rawType === "RENT" || rawType === "RENTAL" || rawType === "MONTHLY"
          ? "RENT"
          : "PURCHASE";
      const amountPaidNgn = Math.round(Number(event.data?.amount ?? 0) / 100);

      if (productId && reference) {
        const supabaseAdmin = getSupabaseAdmin();
        const expiresAt =
          licenseType === "RENT"
            ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
            : null;

        const { error } = await supabaseAdmin.from("licenses").upsert(
          {
            license_key: generateLicenseKey(),
            product_id: productId,
            user_id: userId,
            access_type: licenseType,
            status: "ACTIVE",
            expires_at: expiresAt,
            paystack_reference: reference,
            amount_paid_ngn: amountPaidNgn,
          },
          { onConflict: "paystack_reference" }
        );

        if (error) {
          console.error("License upsert error:", error);
          return NextResponse.json(
            { error: "Failed to provision license." },
            { status: 500 }
          );
        }
      }
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("Paystack webhook error:", err);
    return NextResponse.json({ error: "Webhook error." }, { status: 500 });
  }
}
