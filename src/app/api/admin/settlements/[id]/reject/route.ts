import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(request);
  if ("errorResponse" in auth) return auth.errorResponse;

  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));
  const note =
    typeof body.note === "string" && body.note.trim().length > 0
      ? body.note.trim()
      : null;

  const admin = getSupabaseAdmin();
  const { data: result, error } = await admin.rpc("reject_hwm_fee_draft", {
    p_draft_id: id,
    p_admin_user_id: auth.user.id,
    p_note: note,
  });

  if (error || !result) {
    return NextResponse.json(
      { error: "Failed to reject fee draft." },
      { status: 500 }
    );
  }

  if (!result.ok) {
    return NextResponse.json(
      { error: result.reason || "Unable to reject draft.", result },
      { status: 409 }
    );
  }

  return NextResponse.json(result);
}
