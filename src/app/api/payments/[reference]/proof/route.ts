import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

const MAX_BYTES = 4 * 1024 * 1024; // 4 MB
const BUCKET = "payment-proofs";

function detectImageType(bytes: Uint8Array): { ext: string; contentType: string } | null {
  // JPEG magic bytes: FF D8 FF
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return { ext: "jpg", contentType: "image/jpeg" };
  }
  // PNG magic bytes: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { ext: "png", contentType: "image/png" };
  }
  return null;
}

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

    const { reference: rawRef } = await context.params;
    const reference = String(rawRef ?? "").trim();
    if (!reference) {
      return NextResponse.json(
        { error: "Payment reference is required." },
        { status: 400 }
      );
    }

    const admin = getSupabaseAdmin();
    const { data: authData, error: authError } =
      await admin.auth.getUser(token);
    if (authError || !authData?.user) {
      return NextResponse.json(
        { error: "Invalid or expired session. Please sign in again." },
        { status: 401 }
      );
    }

    const { data: payment, error: payError } = await admin
      .from("payments")
      .select("id, reference, user_id, provider, status, metadata")
      .eq("reference", reference)
      .maybeSingle();

    if (payError) {
      console.error("Failed to fetch payment for proof upload:", payError);
      return NextResponse.json(
        { error: "Failed to verify payment." },
        { status: 500 }
      );
    }

    if (!payment || payment.user_id !== authData.user.id) {
      return NextResponse.json(
        { error: "Payment not found." },
        { status: 404 }
      );
    }

    if (String(payment.status ?? "").toUpperCase() !== "PENDING") {
      return NextResponse.json(
        { error: "Only pending payments can accept a receipt." },
        { status: 400 }
      );
    }

    if (payment.provider !== "manual_bank") {
      return NextResponse.json(
        { error: "Receipt upload is only supported for bank transfers." },
        { status: 400 }
      );
    }

    const formData = await req.formData();
    const entry = formData.get("file");
    if (!(entry instanceof File)) {
      return NextResponse.json(
        { error: "Please select a JPG or PNG image file." },
        { status: 400 }
      );
    }

    if (entry.size <= 0) {
      return NextResponse.json(
        { error: "Uploaded file is empty." },
        { status: 400 }
      );
    }

    if (entry.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "File exceeds the 4 MB size limit." },
        { status: 400 }
      );
    }

    const buffer = new Uint8Array(await entry.arrayBuffer());
    const detected = detectImageType(buffer);
    if (!detected) {
      return NextResponse.json(
        { error: "Only valid JPG or PNG images are allowed." },
        { status: 400 }
      );
    }

    const safeRef = payment.reference.replace(/[^a-zA-Z0-9_-]/g, "_");
    const proofPath = `${safeRef}/receipt.${detected.ext}`;

    const existingMeta = (payment.metadata ?? {}) as Record<string, unknown>;
    const previousPath =
      typeof existingMeta.proof_path === "string"
        ? existingMeta.proof_path
        : null;

    const { error: uploadError } = await admin.storage
      .from(BUCKET)
      .upload(proofPath, buffer, {
        contentType: detected.contentType,
        upsert: true,
      });

    if (uploadError) {
      console.error("Failed to upload payment proof:", uploadError);
      return NextResponse.json(
        { error: "Failed to upload receipt. Please try again." },
        { status: 500 }
      );
    }

    if (previousPath && previousPath !== proofPath) {
      await admin.storage.from(BUCKET).remove([previousPath]);
    }

    const updatedMeta: Record<string, unknown> = {
      ...existingMeta,
      proof_path: proofPath,
    };

    const { error: updateError } = await admin
      .from("payments")
      .update({ metadata: updatedMeta })
      .eq("id", payment.id);

    if (updateError) {
      console.error("Failed to save proof_path in metadata:", updateError);
      return NextResponse.json(
        { error: "Uploaded receipt but failed to save reference." },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, proof_path: proofPath });
  } catch (err) {
    console.error("POST /api/payments/[reference]/proof error:", err);
    return NextResponse.json(
      { error: "Unexpected error while uploading receipt." },
      { status: 500 }
    );
  }
}
