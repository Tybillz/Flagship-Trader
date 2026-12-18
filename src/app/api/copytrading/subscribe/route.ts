import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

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
    } = body as {
      strategy_id?: string;
      strategy_name?: string;
      platform?: string;
      broker_server?: string;
      account_number?: string;
      risk_multiplier?: number | string;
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

    const normalizedPlatform = platform.toUpperCase();
    if (!["MT4", "MT5"].includes(normalizedPlatform)) {
      return NextResponse.json(
        { error: "Platform must be MT4 or MT5." },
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

    const { data, error } = await admin
      .from("copy_subscriptions")
      .insert({
        user_id: userData.user.id,
        strategy_id: strategy_id.trim(),
        strategy_name: strategy_name.trim(),
        platform: normalizedPlatform,
        broker_server: broker_server.trim(),
        account_number: account_number.trim(),
        risk_multiplier: multiplier,
        status: "CONNECTING",
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json(
        {
          error: "Failed to create copytrading subscription.",
          details: error.message,
          code: error.code,
          hint: error.hint,
        },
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
