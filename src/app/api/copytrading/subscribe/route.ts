import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { encryptBrokerPassword } from "@/lib/credentials";

export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Please sign in to subscribe to a strategy." },
        { status: 401 }
      );
    }

    const token = authHeader.slice(7);
    const admin = getSupabaseAdmin();
    const { data: userData, error: authError } = await admin.auth.getUser(token);

    if (authError || !userData.user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const body = await req.json();
    const {
      strategy_id,
      strategy_name,
      platform,
      broker_server,
      account_number,
      risk_multiplier,
      trading_password,
      password_consent,
    } = body as {
      strategy_id?: string;
      strategy_name?: string;
      platform?: string;
      broker_server?: string;
      account_number?: string;
      risk_multiplier?: number | string;
      trading_password?: string;
      password_consent?: boolean;
    };

    if (
      !strategy_id?.trim() ||
      !strategy_name?.trim() ||
      !platform ||
      !broker_server?.trim() ||
      !account_number?.trim()
    ) {
      return NextResponse.json(
        { error: "All copytrading connection fields are required." },
        { status: 400 }
      );
    }

    if (strategy_id.trim() === "gold-capital-shield") {
      return NextResponse.json(
        { error: "Gold Capital Shield is not yet trading." },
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

    const normalizedPlatform = platform.toUpperCase();
    if (normalizedPlatform !== "MT5") {
      return NextResponse.json(
        { error: "Only MT5 is supported." },
        { status: 400 }
      );
    }

    const multiplier = Number(risk_multiplier ?? 1.0);
    if (!Number.isFinite(multiplier) || multiplier <= 0) {
      return NextResponse.json(
        { error: "Invalid risk multiplier." },
        { status: 400 }
      );
    }

    const trimmedAccount = account_number.trim();

    const { data: existingAccount, error: lookupError } = await admin
      .from("copy_subscriptions")
      .select("id")
      .eq("account_number", trimmedAccount)
      .limit(1)
      .maybeSingle();

    if (lookupError) {
      return NextResponse.json(
        { error: "Failed to verify trading account." },
        { status: 500 }
      );
    }

    if (existingAccount) {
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

    const { data, error } = await admin
      .from("copy_subscriptions")
      .insert({
        user_id: userData.user.id,
        strategy_id: strategy_id.trim(),
        strategy_name: strategy_name.trim(),
        platform: normalizedPlatform,
        broker: broker_server.trim(),
        broker_server: broker_server.trim(),
        account_number: trimmedAccount,
        risk_multiplier: multiplier,
        status: "CONNECTING",
        verification_status: "PENDING_VERIFICATION",
        rejection_reason: null,
        password_reset_allowed: false,
        hfm_credit_claimed: Boolean(body.hfm_credit_claimed),
      })
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json(
          { error: "This trading account number is already registered." },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { error: "Failed to create copytrading subscription." },
        { status: 500 }
      );
    }

    const { error: credError } = await admin
      .from("copy_subscription_credentials")
      .insert({
        subscription_id: data.id,
        user_id: userData.user.id,
        encrypted_password: encryptedPassword,
        key_version: "v1",
        consent_accepted_at: new Date().toISOString(),
      });

    if (credError) {
      await admin.from("copy_subscriptions").delete().eq("id", data.id);
      return NextResponse.json(
        { error: "Failed to store encrypted trading credentials." },
        { status: 500 }
      );
    }

    return NextResponse.json({ subscription: data }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unexpected server error." },
      { status: 500 }
    );
  }
}
