import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

async function getAuthenticatedUser(req: Request) {
  const authHeader = req.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return null;
  }
  const token = authHeader.slice(7);
  const admin = getSupabaseAdmin();
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) {
    return null;
  }
  return data.user;
}

export async function GET(req: Request) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const admin = getSupabaseAdmin();
    const { data, error } = await admin
      .from("custom_bot_requests")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json(
        { error: "Unable to load custom bot requests." },
        { status: 500 }
      );
    }

    return NextResponse.json({ requests: data ?? [] });
  } catch {
    return NextResponse.json(
      { error: "Unexpected server error." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in to submit a custom bot request." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const {
      title,
      platform,
      market_pairs,
      timeframe,
      strategy_rules,
      budget_tier,
    } = body as {
      title?: string;
      platform?: string;
      market_pairs?: string;
      timeframe?: string;
      strategy_rules?: string;
      budget_tier?: string;
    };

    if (
      !title?.trim() ||
      !platform ||
      !market_pairs?.trim() ||
      !timeframe?.trim() ||
      !strategy_rules?.trim() ||
      !budget_tier
    ) {
      return NextResponse.json(
        { error: "All specification fields are required." },
        { status: 400 }
      );
    }

    const normalizedPlatform = platform.toUpperCase();
    if (!["MT4", "MT5", "BOTH"].includes(normalizedPlatform)) {
      return NextResponse.json(
        { error: "Invalid platform selection." },
        { status: 400 }
      );
    }

    const admin = getSupabaseAdmin();
    const { data, error } = await admin
      .from("custom_bot_requests")
      .insert({
        user_id: user.id,
        title: title.trim(),
        platform: normalizedPlatform,
        market_pairs: market_pairs.trim(),
        timeframe: timeframe.trim(),
        strategy_rules: strategy_rules.trim(),
        budget_tier,
        status: "SUBMITTED",
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json(
        { error: "Failed to save custom bot request." },
        { status: 500 }
      );
    }

    return NextResponse.json({ request: data }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unexpected server error." },
      { status: 500 }
    );
  }
}
