import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if ("errorResponse" in auth) return auth.errorResponse;

  const admin = getSupabaseAdmin();
  const [botRes, copyRes] = await Promise.all([
    admin
      .from("custom_bot_requests")
      .select("*")
      .order("created_at", { ascending: false }),
    admin
      .from("copy_subscriptions")
      .select("*")
      .order("created_at", { ascending: false }),
  ]);

  if (botRes.error || copyRes.error) {
    return NextResponse.json(
      { error: "Failed to load admin overview." },
      { status: 500 }
    );
  }

  // Enrich subscriptions with client email when available
  const emailByUserId = new Map<string, string>();
  try {
    const { data: usersData } = await admin.auth.admin.listUsers({
      perPage: 1000,
    });
    for (const u of usersData?.users ?? []) {
      if (u.id && u.email) {
        emailByUserId.set(u.id, u.email);
      }
    }
  } catch {
    // Non-fatal: table will fall back to user_id if email lookup fails
  }

  const copySubscriptions = (copyRes.data ?? []).map((sub) => ({
    ...sub,
    client_email: sub.user_id
      ? emailByUserId.get(sub.user_id) ?? null
      : null,
  }));

  // Pending manual bank / crypto top-ups (gracefully empty if table not migrated yet)
  let pendingPayments: Record<string, unknown>[] = [];
  try {
    const payRes = await admin
      .from("payments")
      .select("*")
      .eq("status", "PENDING")
      .order("created_at", { ascending: false });
    if (!payRes.error && Array.isArray(payRes.data)) {
      pendingPayments = payRes.data;
    }
  } catch {
    pendingPayments = [];
  }

  return NextResponse.json(
    {
      botRequests: botRes.data ?? [],
      copySubscriptions,
      pendingPayments,
    },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}
