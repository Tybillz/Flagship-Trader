import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(request);
  if ("errorResponse" in auth) return auth.errorResponse;

  const { id } = await context.params;
  const body = await request.json();

  const updatePayload: Record<string, unknown> = {};
  if (body.status !== undefined) updatePayload.status = body.status;
  if (body.quote_amount_ngn !== undefined) {
    updatePayload.quote_amount_ngn =
      body.quote_amount_ngn === "" || body.quote_amount_ngn === null
        ? null
        : Number(body.quote_amount_ngn);
  }
  if (body.admin_notes !== undefined) {
    updatePayload.admin_notes = body.admin_notes || null;
  }
  if (body.delivery_file_url !== undefined) {
    updatePayload.delivery_file_url = body.delivery_file_url || null;
  }

  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from("custom_bot_requests")
    .update(updatePayload)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return NextResponse.json(
      { error: "Failed to update bot request." },
      { status: 500 }
    );
  }

  return NextResponse.json({ request: data });
}
