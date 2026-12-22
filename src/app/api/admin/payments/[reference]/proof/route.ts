import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

const BUCKET = "payment-proofs";

export async function GET(
  request: Request,
  context: { params: Promise<{ reference: string }> }
) {
  const auth = await requireAdmin(request);
  if ("errorResponse" in auth) return auth.errorResponse;

  try {
    const { reference: rawRef } = await context.params;
    const reference = String(rawRef ?? "").trim();
    if (!reference) {
      return NextResponse.json(
        { error: "Payment reference is required." },
        { status: 400 }
      );
    }

    const admin = getSupabaseAdmin();
    const { data: payment, error: payError } = await admin
      .from("payments")
      .select("reference, metadata")
      .eq("reference", reference)
      .maybeSingle();

    if (payError) {
      console.error("Failed to fetch payment for admin proof view:", payError);
      return NextResponse.json(
        { error: "Failed to load payment." },
        { status: 500 }
      );
    }

    const meta = (payment?.metadata ?? {}) as Record<string, unknown>;
    const proofPath =
      typeof meta.proof_path === "string" ? meta.proof_path.trim() : "";
    if (!payment || !proofPath) {
      return NextResponse.json(
        { error: "No receipt uploaded for this payment." },
        { status: 404 }
      );
    }

    const { data: signed, error: signError } = await admin.storage
      .from(BUCKET)
      .createSignedUrl(proofPath, 60);

    if (signError || !signed?.signedUrl) {
      console.error("Failed to sign payment proof URL:", signError);
      return NextResponse.json(
        { error: "Receipt file not found." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { url: signed.signedUrl, expires_in: 60 },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err) {
    console.error("GET /api/admin/payments/[reference]/proof error:", err);
    return NextResponse.json(
      { error: "Unexpected error while loading receipt." },
      { status: 500 }
    );
  }
}
