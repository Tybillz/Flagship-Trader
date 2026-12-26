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
  const admin = getSupabaseAdmin();

  const { data: result, error } = await admin.rpc("approve_hwm_fee_draft", {
    p_draft_id: id,
    p_admin_user_id: auth.user.id,
  });

  if (error || !result) {
    return NextResponse.json(
      { error: "Failed to approve fee draft." },
      { status: 500 }
    );
  }

  if (!result.ok) {
    return NextResponse.json(
      { error: result.reason || "Unable to approve draft.", result },
      { status: 409 }
    );
  }

  return NextResponse.json(result);
}
