import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

const MAX_PROOF_LENGTH = 100;

export async function POST(
  req: Request,
  context: { params: Promise<{ reference: string }> }
) {
  try {
    const authHeader = req.headers.get("authorization") ?? "";
    const token = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : "";

    if (!token) {
      return NextResponse.json(
        { error: "Sign-in is required." },
        { status: 401 }
      );
    }

    const supabaseAdmin = getSupabaseAdmin();
    const { data: authData, error: authError } =
      await supabaseAdmin.auth.getUser(token);

    if (authError || !authData?.user) {
      return NextResponse.json(
        { error: "Invalid or expired session. Please sign in again." },
        { status: 401 }
      );
    }

    const { reference } = await context.params;
    const trimmedRef = (reference ?? "").trim();
    if (!trimmedRef) {
      return NextResponse.json(
        { error: "Payment reference is required." },
        { status: 400 }
      );
    }

    const body = (await req.json().catch(() => ({}))) as {
      client_proof?: string;
      sender_name?: string;
      tx_hash?: string;
      proof?: string;
    };

    const rawProof =
      body.client_proof ?? body.proof ?? body.tx_hash ?? body.sender_name ?? "";
    const proof = String(rawProof ?? "").trim().slice(0, MAX_PROOF_LENGTH);

    const { data: payment, error: fetchError } = await supabaseAdmin
      .from("payments")
      .select("reference, user_id, provider, status, metadata, tx_hash")
      .eq("reference", trimmedRef)
      .single();

    if (fetchError || !payment) {
      return NextResponse.json(
        { error: "Payment record not found." },
        { status: 404 }
      );
    }

    if (payment.user_id !== authData.user.id) {
      return NextResponse.json(
        { error: "You do not have permission to update this payment." },
        { status: 403 }
      );
    }

    if (payment.status !== "PENDING") {
      return NextResponse.json(
        { error: `Cannot mark payment as sent in status '${payment.status}'.` },
        { status: 409 }
      );
    }

    const markedSentAt = new Date().toISOString();
    const existingMeta = (payment.metadata ?? {}) as Record<string, unknown>;
    const updatedMeta: Record<string, unknown> = {
      ...existingMeta,
      client_marked_sent_at: markedSentAt,
      client_proof: proof || null,
    };

    const updatePayload: Record<string, unknown> = {
      metadata: updatedMeta,
    };

    if (payment.provider === "crypto_usdt" && proof) {
      updatePayload.tx_hash = proof;
    }

    const { data: updated, error: updateError } = await supabaseAdmin
      .from("payments")
      .update(updatePayload)
      .eq("reference", trimmedRef)
      .eq("status", "PENDING")
      .select("reference, metadata, tx_hash")
      .maybeSingle();

    if (updateError) {
      console.error("Failed to mark payment as sent:", updateError);
      return NextResponse.json(
        { error: "Failed to record payment confirmation." },
        { status: 500 }
      );
    }

    if (!updated) {
      return NextResponse.json(
        { error: "Payment is no longer PENDING." },
        { status: 409 }
      );
    }

    return NextResponse.json({
      ok: true,
      reference: updated.reference,
      status: "PENDING",
      client_marked_sent_at: markedSentAt,
      client_proof: proof || null,
      tx_hash: updated.tx_hash ?? null,
    });
  } catch (err) {
    console.error("Mark-sent route error:", err);
    return NextResponse.json(
      { error: "Unexpected error while confirming payment." },
      { status: 500 }
    );
  }
}
