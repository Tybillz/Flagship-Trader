import crypto from "crypto";
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

interface DealPayload {
  deal_ticket: number;
  position_id: number;
  order_ticket?: number;
  symbol: string;
  entry_type: string;
  volume: number;
  profit: number;
  commission: number;
  swap: number;
  fee?: number;
  open_commission?: number;
  open_fee?: number;
  open_volume?: number;
  closed_at: string;
}

function sha256Hex(value: string): string {
  return crypto.createHash("sha256").update(value, "utf8").digest("hex");
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export async function POST(request: Request) {
  try {
    const headerKey =
      request.headers.get("x-reporter-key")?.trim() ||
      (request.headers.get("authorization")?.startsWith("Bearer ")
        ? request.headers.get("authorization")!.slice(7).trim()
        : "");

    if (!headerKey) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const keyHash = sha256Hex(headerKey);
    const admin = getSupabaseAdmin();

    const { data: sub, error: subErr } = await admin
      .from("copy_subscriptions")
      .select("id, account_number, broker_server, reporter_key_revoked_at")
      .eq("reporter_key_hash", keyHash)
      .maybeSingle();

    if (subErr || !sub || sub.reporter_key_revoked_at) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const body = await request.json();
    const accountNumber = String(body.account_number ?? "").trim();
    const brokerServer = String(body.broker_server ?? "").trim();
    const currency = String(body.account_currency ?? "").trim().toUpperCase();
    const rawBalance = Number(body.account_balance);
    const deals: DealPayload[] = Array.isArray(body.deals) ? body.deals : [];

    if (
      accountNumber !== String(sub.account_number ?? "").trim() ||
      brokerServer.toLowerCase() !== String(sub.broker_server ?? "").trim().toLowerCase()
    ) {
      return NextResponse.json(
        { error: "Reporter key does not match this account number and server." },
        { status: 403 }
      );
    }

    if (currency !== "USD" && currency !== "USC") {
      return NextResponse.json(
        { error: "Unsupported account currency. Only USD and USC are accepted." },
        { status: 400 }
      );
    }

    const divisor = currency === "USC" ? 100 : 1;
    const balanceUsd = Number.isFinite(rawBalance)
      ? round2(rawBalance / divisor)
      : null;

    if (deals.length > 0) {
      const rows = deals.map((d) => {
        const profit = Number(d.profit ?? 0);
        const commission = Number(d.commission ?? 0);
        const swap = Number(d.swap ?? 0);
        const fee = Number(d.fee ?? 0);
        const volume = Number(d.volume ?? 0);
        const openVolume = Number(d.open_volume ?? 0);
        const shareRatio =
          openVolume > 0 && volume > 0 ? Math.min(1, volume / openVolume) : 0;
        const openCommissionShare = round2(
          Number(d.open_commission ?? 0) * shareRatio
        );
        const openFeeShare = round2(Number(d.open_fee ?? 0) * shareRatio);
        const netPnlUsd = round2(
          (profit +
            commission +
            swap +
            fee +
            openCommissionShare +
            openFeeShare) /
            divisor
        );

        return {
          subscription_id: sub.id,
          deal_ticket: Number(d.deal_ticket),
          position_id: Number(d.position_id),
          order_ticket: d.order_ticket ? Number(d.order_ticket) : null,
          symbol: String(d.symbol ?? "").trim(),
          entry_type: String(d.entry_type ?? "OUT").trim().toUpperCase(),
          volume,
          raw_profit: round2(profit),
          raw_commission: round2(commission),
          raw_swap: round2(swap),
          raw_fee: round2(fee),
          raw_open_commission_share: openCommissionShare,
          raw_open_fee_share: openFeeShare,
          account_currency: currency,
          net_pnl_usd: netPnlUsd,
          closed_at: new Date(d.closed_at).toISOString(),
        };
      });

      const { error: insertErr } = await admin
        .from("copier_closed_deals")
        .upsert(rows, {
          onConflict: "subscription_id,deal_ticket",
          ignoreDuplicates: true,
        });

      if (insertErr) {
        return NextResponse.json(
          { error: "Failed to record closed deals." },
          { status: 500 }
        );
      }
    }

    const { data: sumRows } = await admin
      .from("copier_closed_deals")
      .select("net_pnl_usd")
      .eq("subscription_id", sub.id);

    const cumulativeNetPnlUsd = round2(
      (sumRows ?? []).reduce((acc, r) => acc + Number(r.net_pnl_usd ?? 0), 0)
    );

    const updatePayload: Record<string, unknown> = {
      cumulative_net_pnl_usd: cumulativeNetPnlUsd,
      reporter_last_synced_at: new Date().toISOString(),
    };
    if (balanceUsd !== null) {
      updatePayload.account_balance_usd = balanceUsd;
    }

    await admin
      .from("copy_subscriptions")
      .update(updatePayload)
      .eq("id", sub.id);

    return NextResponse.json({
      ok: true,
      received: deals.length,
      account_currency: currency,
      account_balance_usd: balanceUsd,
      cumulative_net_pnl_usd: cumulativeNetPnlUsd,
    });
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }
}
