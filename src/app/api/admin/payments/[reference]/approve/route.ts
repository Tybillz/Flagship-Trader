import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

interface ApprovePaymentResult {
  ok?: boolean;
  status?: number;
  error?: string;
  [key: string]: unknown;
}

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
  const { data, error } = await supabaseAdmin.rpc("approve_payment", {
    p_reference: reference,
    p_approved_by: auth.user.id,
  });

  if (error) {
    console.error("approve_payment RPC failed:", error);
    return NextResponse.json(
      { error: "Failed to approve payment." },
      { status: 500 }
    );
  }

  const result = (data ?? {}) as ApprovePaymentResult;
  if (!result.ok) {
    const statusCode =
      typeof result.status === "number" && result.status >= 400 && result.status < 600
        ? result.status
        : 500;
    return NextResponse.json(
      { error: result.error || "Failed to approve payment." },
      { status: statusCode }
    );
  }

  return NextResponse.json(result);
}
