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

  const admin = getSupabaseAdmin();
  const updatePayload: Record<string, unknown> = {};

  if (body.status !== undefined) {
    const nextStatus = String(body.status).toUpperCase();
    updatePayload.status = nextStatus;
    if (nextStatus === "PAUSED") {
      const requestedReason = String(
        body.pause_reason ?? "ADMIN_HOLD"
      ).toUpperCase();
      updatePayload.paused_by = "ADMIN";
      updatePayload.paused_at = new Date().toISOString();
      updatePayload.pause_reason =
        requestedReason === "CLIENT_PAUSED" || requestedReason === "NONE"
          ? "ADMIN_HOLD"
          : requestedReason;
    } else if (nextStatus === "ACTIVE") {
      updatePayload.paused_by = null;
      updatePayload.paused_at = null;
      updatePayload.pause_reason = "NONE";
      updatePayload.grace_started_at = null;
    }
  }

  if (body.pause_reason !== undefined && body.status === undefined) {
    updatePayload.pause_reason = String(body.pause_reason).toUpperCase();
  }

  if (body.metaapi_account_id !== undefined) {
    updatePayload.metaapi_account_id = body.metaapi_account_id || null;
  }

  if (body.risk_multiplier !== undefined) {
    const parsed = Number(body.risk_multiplier);
    if (!Number.isFinite(parsed)) {
      return NextResponse.json(
        { error: "Invalid risk_multiplier value." },
        { status: 400 }
      );
    }
    updatePayload.risk_multiplier = Math.min(5.0, Math.max(0.1, parsed));
  }

  if (body.credit_buffer_usd !== undefined) {
    const parsed = Number(body.credit_buffer_usd);
    if (!Number.isFinite(parsed) || parsed < 0) {
      return NextResponse.json(
        { error: "Invalid credit_buffer_usd value." },
        { status: 400 }
      );
    }
    updatePayload.credit_buffer_usd = Number(parsed.toFixed(2));
    if (parsed > 0) {
      updatePayload.grace_started_at = null;
    }
  }

  if (body.credit_buffer_delta !== undefined) {
    const delta = Number(body.credit_buffer_delta);
    if (!Number.isFinite(delta)) {
      return NextResponse.json(
        { error: "Invalid credit_buffer_delta value." },
        { status: 400 }
      );
    }
    const { data: current, error: fetchError } = await admin
      .from("copy_subscriptions")
      .select("credit_buffer_usd")
      .eq("id", id)
      .single();

    if (fetchError || !current) {
      return NextResponse.json(
        { error: "Subscription not found." },
        { status: 404 }
      );
    }

    const base = Number(current.credit_buffer_usd ?? 0);
    updatePayload.credit_buffer_usd = Number(Math.max(0, base + delta).toFixed(2));
    if (delta > 0) {
      updatePayload.grace_started_at = null;
    }
  }

  const { data, error } = await admin
    .from("copy_subscriptions")
    .update(updatePayload)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return NextResponse.json(
      {
        error: error.message || "Failed to update copytrading subscription.",
        code: error.code ?? null,
        details: error.details ?? null,
        hint: error.hint ?? null,
      },
      { status: 500 }
    );
  }

  return NextResponse.json({ subscription: data });
}
