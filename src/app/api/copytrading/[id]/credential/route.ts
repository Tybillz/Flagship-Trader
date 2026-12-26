import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { encryptBrokerPassword } from "@/lib/credentials";

export async function PUT(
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
    const { trading_password, password_consent } = body as {
      trading_password?: string;
      password_consent?: boolean;
    };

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
      .select("id, status, verification_status, password_reset_allowed")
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
        { error: "Cannot save credentials for a disconnected subscription." },
        { status: 400 }
      );
    }

    const { data: existingCred } = await admin
      .from("copy_subscription_credentials")
      .select("subscription_id")
      .eq("subscription_id", id)
      .maybeSingle();

    const verificationStatus = String(
      sub.verification_status ?? "PENDING_VERIFICATION"
    ).toUpperCase();
    const canSubmitNew =
      !existingCred ||
      sub.password_reset_allowed === true ||
      verificationStatus === "REJECTED";

    if (!canSubmitNew) {
      return NextResponse.json(
        {
          error:
            "A trading password is already saved. Ask an admin to request a new password before updating it.",
        },
        { status: 403 }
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
    const { error: upsertError } = await admin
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

    if (upsertError) {
      return NextResponse.json(
        { error: "Failed to save encrypted trading credentials." },
        { status: 500 }
      );
    }

    // Consume the one-time password reset permission after saving.
    await admin
      .from("copy_subscriptions")
      .update({ password_reset_allowed: false })
      .eq("id", id)
      .eq("user_id", userData.user.id);

    return NextResponse.json({ saved: true });
  } catch {
    return NextResponse.json(
      { error: "Unexpected server error." },
      { status: 500 }
    );
  }
}

export async function DELETE(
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

    const { data: sub, error: fetchError } = await admin
      .from("copy_subscriptions")
      .select("id")
      .eq("id", id)
      .eq("user_id", userData.user.id)
      .single();

    if (fetchError || !sub) {
      return NextResponse.json(
        { error: "Subscription not found." },
        { status: 404 }
      );
    }

    const { error: deleteError } = await admin
      .from("copy_subscription_credentials")
      .delete()
      .eq("subscription_id", id)
      .eq("user_id", userData.user.id);

    if (deleteError) {
      return NextResponse.json(
        { error: "Failed to delete trading credentials." },
        { status: 500 }
      );
    }

    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json(
      { error: "Unexpected server error." },
      { status: 500 }
    );
  }
}
