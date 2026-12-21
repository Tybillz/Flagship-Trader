import crypto from "crypto";
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { paystackProvider } from "@/lib/payments/providers/paystack";
import { applyBufferTopup } from "@/lib/payments/applyBufferTopup";

function generateLicenseKey(): string {
  const part = () =>
    crypto.randomBytes(2).toString("hex").toUpperCase();
  return `FT-${part()}-${part()}`;
}

export async function POST(req: Request) {
  try {
    const rawBody = await req.text();
    const verified = await paystackProvider.verifyAndNormalizeWebhook!(
      req,
      rawBody
    );

    if (!verified.ok) {
      return NextResponse.json(
        { error: verified.error },
        { status: verified.status }
      );
    }

    // Credit Buffer Top-Up settlement (shared adapter + helper)
    if (verified.event) {
      const result = await applyBufferTopup(verified.event);
      if (!result.ok) {
        return NextResponse.json(
          { error: result.error },
          { status: result.status }
        );
      }
      return NextResponse.json({
        received: true,
        duplicate: Boolean(result.duplicate),
      });
    }

    // Existing license provisioning flow
    const event = JSON.parse(rawBody);
    if (event.event === "charge.success") {
      const metadata = event.data?.metadata ?? {};
      const reference = event.data?.reference ?? null;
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
