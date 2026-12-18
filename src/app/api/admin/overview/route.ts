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

  return NextResponse.json({
    botRequests: botRes.data ?? [],
    copySubscriptions: copyRes.data ?? [],
  });
}
