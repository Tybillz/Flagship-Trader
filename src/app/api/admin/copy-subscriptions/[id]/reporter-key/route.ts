import crypto from "crypto";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

function sha256Hex(value: string): string {
  return crypto.createHash("sha256").update(value, "utf8").digest("hex");
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(request);
  if ("errorResponse" in auth) return auth.errorResponse;

  const { id } = await context.params;
  const rawKey = `ftr_${crypto.randomBytes(24).toString("hex")}`;
  const keyHash = sha256Hex(rawKey);
  const keyPrefix = rawKey.slice(0, 10);

  const admin = getSupabaseAdmin();
  const { error } = await admin
    .from("copy_subscriptions")
    .update({
      reporter_key_hash: keyHash,
      reporter_key_prefix: keyPrefix,
      reporter_key_revoked_at: null,
    })
    .eq("id", id);

  if (error) {
    return NextResponse.json(
      { error: "Failed to generate reporter key." },
      { status: 500 }
    );
  }

  // Raw key is returned once and never stored.
  return NextResponse.json({
    ok: true,
    subscription_id: id,
    reporter_key: rawKey,
    reporter_key_prefix: keyPrefix,
  });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(request);
  if ("errorResponse" in auth) return auth.errorResponse;

  const { id } = await context.params;
  const admin = getSupabaseAdmin();
  const { error } = await admin
    .from("copy_subscriptions")
    .update({
      reporter_key_revoked_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) {
    return NextResponse.json(
      { error: "Failed to revoke reporter key." },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, subscription_id: id, revoked: true });
}
