import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { encryptBrokerPassword } from "@/lib/credentials";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const authHeader = req.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const token = authHeader.slice(7);
    const admin = getSupabaseAdmin();
    const { data: userData, error: authError } = await admin.auth.getUser(token);

    if (authError || !userData.user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await req.json();
    const {
      account_number,
      broker_server,
      trading_password,
      password_consent,
    } = body as {
      account_number?: string;
      broker_server?: string;
      trading_password?: string;
      password_consent?: boolean;
    };

    if (!account_number?.trim() || !broker_server?.trim()) {
      return NextResponse.json(
        { error: "Account number and broker server are required." },
        { status: 400 }
      );
    }

    if (typeof trading_password !== "string" || !trading_password.trim()) {
      return NextResponse.json(
        { error: "MT5 master (trading) password is required." },
        { status: 400 }
      );
    }

    if (password_consent !== true) {
      return NextResponse.json(
        {
          error:
            "You must confirm consent for sharing your MT5 trading password.",
        },
        { status: 400 }
      );
    }

    const { data: sub, error: fetchError } = await admin
      .from("copy_subscriptions")
      .select("id, status, verification_status")
      .eq("id", id)
      .eq("user_id", userData.user.id)
      .single();

    if (fetchError || !sub) {
      return NextResponse.json(
        { error: "Subscription not found." },
        { status: 404 }
      );
    }

    if (String(sub.status).toUpperCase() === "DISCONNECTED") {
      return NextResponse.json(
        { error: "Disconnected subscriptions cannot be resubmitted." },
        { status: 400 }
      );
    }

    if (String(sub.verification_status ?? "").toUpperCase() !== "REJECTED") {
      return NextResponse.json(
        { error: "Only rejected subscriptions can be resubmitted." },
        { status: 403 }
      );
    }

    const trimmedAccount = account_number.trim();
    const trimmedServer = broker_server.trim();

    // Exclude this subscription's own ID so the rejected client is not blocked
    // as "already registered" when keeping or correcting their account number.
    const { data: duplicate, error: lookupError } = await admin
      .from("copy_subscriptions")
      .select("id")
      .eq("account_number", trimmedAccount)
      .neq("id", id)
      .limit(1)
      .maybeSingle();

    if (lookupError) {
      return NextResponse.json(
        { error: "Failed to verify trading account." },
        { status: 500 }
      );
    }

    if (duplicate) {
      return NextResponse.json(
        { error: "This trading account number is already registered." },
        { status: 409 }
      );
    }

    let encryptedPassword: string;
    try {
      encryptedPassword = encryptBrokerPassword(trading_password);
    } catch {
      return NextResponse.json(
        { error: "Server credential encryption is unavailable." },
        { status: 500 }
      );
    }

    const nowIso = new Date().toISOString();
    const { error: credError } = await admin
      .from("copy_subscription_credentials")
      .upsert(
        {
          subscription_id: id,
          user_id: userData.user.id,
          encrypted_password: encryptedPassword,
          key_version: "v1",
          consent_accepted_at: nowIso,
          updated_at: nowIso,
        },
        { onConflict: "subscription_id" }
      );

    if (credError) {
      return NextResponse.json(
        { error: "Failed to save encrypted trading credentials." },
        { status: 500 }
      );
    }

    const { data: updated, error: updateError } = await admin
      .from("copy_subscriptions")
      .update({
        account_number: trimmedAccount,
        broker: trimmedServer,
        broker_server: trimmedServer,
        status: "CONNECTING",
        verification_status: "PENDING_VERIFICATION",
        rejection_reason: null,
        password_reset_allowed: false,
      })
      .eq("id", id)
      .eq("user_id", userData.user.id)
      .select()
      .single();

    if (updateError) {
      return NextResponse.json(
        { error: "Failed to resubmit subscription for verification." },
        { status: 500 }
      );
    }

    return NextResponse.json({ subscription: updated });
  } catch {
    return NextResponse.json(
      { error: "Unexpected server error." },
      { status: 500 }
    );
  }
}
