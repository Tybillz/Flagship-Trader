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
  if (body.metaapi_account_id !== undefined) {
    updatePayload.metaapi_account_id = body.metaapi_account_id || null;
  }

  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from("copy_subscriptions")
    .update(updatePayload)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return NextResponse.json(
      { error: "Failed to update copytrading subscription." },
      { status: 500 }
    );
  }

  return NextResponse.json({ subscription: data });
}
