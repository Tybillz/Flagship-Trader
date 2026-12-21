import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export async function POST(
  request: Request,
  context: { params: Promise<{ reference: string }> }
) {
  const auth = await requireAdmin(request);
  if ("errorResponse" in auth) return auth.errorResponse;

  const { reference } = await context.params;
  if (!reference) {
    return NextResponse.json(
      { error: "Payment reference is required." },
      { status: 400 }
    );
  }

  const supabaseAdmin = getSupabaseAdmin();
  const { data: payment, error: fetchError } = await supabaseAdmin
    .from("payments")
    .select("reference, status")
    .eq("reference", reference)
    .single();

  if (fetchError || !payment) {
    return NextResponse.json(
      { error: "Payment record not found." },
      { status: 404 }
    );
  }

  if (payment.status !== "PENDING") {
    return NextResponse.json(
      { error: `Cannot reject payment in status '${payment.status}'.` },
      { status: 409 }
    );
  }

  const { data: updated, error: updateError } = await supabaseAdmin
    .from("payments")
    .update({ status: "REJECTED" })
    .eq("reference", reference)
    .eq("status", "PENDING")
    .select("reference")
    .maybeSingle();

  if (updateError) {
    console.error("Failed to mark payment REJECTED:", updateError);
    return NextResponse.json(
      { error: "Failed to reject payment." },
      { status: 500 }
    );
  }

  if (!updated) {
    return NextResponse.json(
      { error: "Cannot reject payment: it is no longer PENDING." },
      { status: 409 }
    );
  }

  return NextResponse.json({
    ok: true,
    reference: updated.reference,
    status: "REJECTED",
  });
}
