import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { requireAdmin } from "@/lib/admin";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { decryptBrokerPassword } from "@/lib/credentials";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(request);
  if ("errorResponse" in auth) return auth.errorResponse;

  try {
    const body = await request.json();
    const adminPassword =
      typeof body?.admin_password === "string" ? body.admin_password : "";

    if (!adminPassword) {
      return NextResponse.json(
        { error: "Please re-enter your admin password to reveal credentials." },
        { status: 400 }
      );
    }

    const adminEmail = auth.user.email;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!adminEmail || !supabaseUrl || !supabaseAnonKey) {
      return NextResponse.json(
        { error: "Server authentication configuration unavailable." },
        { status: 500 }
      );
    }

    // Re-authenticate the admin with their own password before revealing.
    const verifier = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
    const { data: verifyData, error: verifyError } =
      await verifier.auth.signInWithPassword({
        email: adminEmail,
        password: adminPassword,
      });

    if (verifyError || !verifyData.user || verifyData.user.id !== auth.user.id) {
      return NextResponse.json(
        { error: "Admin password verification failed." },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const admin = getSupabaseAdmin();

    const { data: cred, error: credError } = await admin
      .from("copy_subscription_credentials")
      .select("encrypted_password")
      .eq("subscription_id", id)
      .single();

    if (credError || !cred?.encrypted_password) {
      return NextResponse.json(
        { error: "No stored trading password found for this subscription." },
        { status: 404 }
      );
    }

    // Fail-closed audit log: never return the password if logging fails.
    const forwardedFor = request.headers.get("x-forwarded-for");
    const ipAddress = forwardedFor
      ? forwardedFor.split(",")[0].trim()
      : null;
    const userAgent = request.headers.get("user-agent") ?? null;

    const { error: logError } = await admin
      .from("credential_reveal_logs")
      .insert({
        subscription_id: id,
        admin_user_id: auth.user.id,
        admin_email: adminEmail,
        ip_address: ipAddress,
        user_agent: userAgent,
      });

    if (logError) {
      return NextResponse.json(
        { error: "Unable to record reveal audit log." },
        { status: 500 }
      );
    }

    let password: string;
    try {
      password = decryptBrokerPassword(cred.encrypted_password);
    } catch {
      return NextResponse.json(
        { error: "Unable to decrypt stored credential." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { password },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
          Pragma: "no-cache",
        },
      }
    );
  } catch {
    return NextResponse.json(
      { error: "Unexpected server error." },
      { status: 500 }
    );
  }
}
