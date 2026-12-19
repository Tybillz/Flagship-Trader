import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

function isAuthorizedCron(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;

  const authHeader = request.headers.get("authorization");
  const bearer = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : null;
  const headerSecret = request.headers.get("x-cron-secret")?.trim();

  return bearer === secret || headerSecret === secret;
}

export async function GET() {
  try {
    const admin = getSupabaseAdmin();
    const { data, error } = await admin
      .from("master_account_snapshots")
      .select("strategy_name, equity_usd, daily_pnl_usd, status, updated_at")
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ snapshot: null }, { status: 200 });
    }

    return NextResponse.json(
      { snapshot: data ?? null },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
        },
      }
    );
  } catch {
    return NextResponse.json({ snapshot: null }, { status: 200 });
  }
}

export async function POST(request: Request) {
  if (!process.env.CRON_SECRET) {
    return NextResponse.json(
      { error: "CRON_SECRET is not configured." },
      { status: 500 }
    );
  }

  if (!isAuthorizedCron(request)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const strategyName =
      typeof body.strategy_name === "string" && body.strategy_name.trim()
        ? body.strategy_name.trim()
        : "Gold Capital Shield (XAUUSD)";
    const equityUsd = Number(body.equity_usd);
    const dailyPnlUsd = Number(body.daily_pnl_usd ?? 0);
    const status =
      typeof body.status === "string" && body.status.trim()
        ? body.status.trim().toUpperCase()
        : "ACTIVE";

    if (!Number.isFinite(equityUsd) || !Number.isFinite(dailyPnlUsd)) {
      return NextResponse.json(
        { error: "equity_usd and daily_pnl_usd must be valid numbers." },
        { status: 400 }
      );
    }

    const admin = getSupabaseAdmin();
    const { data, error } = await admin
      .from("master_account_snapshots")
      .insert({
        strategy_name: strategyName,
        equity_usd: Math.round(equityUsd * 100) / 100,
        daily_pnl_usd: Math.round(dailyPnlUsd * 100) / 100,
        status,
        updated_at: new Date().toISOString(),
      })
      .select("id, strategy_name, equity_usd, daily_pnl_usd, status, updated_at")
      .single();

    if (error) {
      return NextResponse.json(
        { error: "Failed to save master account snapshot." },
        { status: 500 }
      );
    }

    return NextResponse.json({ snapshot: data }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }
}
