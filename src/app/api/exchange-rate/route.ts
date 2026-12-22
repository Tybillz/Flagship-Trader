import { NextResponse } from "next/server";

export async function GET() {
  const rate = Number(process.env.PAYSTACK_USD_TO_NGN_RATE ?? 1600);
  if (!Number.isFinite(rate) || rate <= 0) {
    return NextResponse.json(
      { error: "Exchange rate is not configured." },
      { status: 500 }
    );
  }
  return NextResponse.json(
    { usd_to_ngn_rate: rate },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}
