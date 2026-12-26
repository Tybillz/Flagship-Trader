import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  try {
    const authHeader = request.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const token = authHeader.slice(7);
    const admin = getSupabaseAdmin();
    const { data: userData, error: authError } = await admin.auth.getUser(token);

    if (authError || !userData.user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const userId = userData.user.id;

    const [{ data: wallet, error: walletErr }, { data: ledger, error: ledgerErr }] =
      await Promise.all([
        admin
          .from("client_wallets")
          .select("balance_usd, owed_fees_usd, updated_at")
          .eq("user_id", userId)
          .maybeSingle(),
        admin
          .from("client_wallet_ledger")
          .select(
            "id, entry_type, amount_usd, unpaid_amount_usd, balance_before, balance_after, owed_before, owed_after, reference, created_at"
          )
          .eq("user_id", userId)
          .order("created_at", { ascending: false })
          .limit(20),
      ]);

    if (walletErr || ledgerErr) {
      return NextResponse.json(
        { error: "Failed to load wallet data." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      balance_usd: Number(wallet?.balance_usd ?? 0),
      owed_fees_usd: Number(wallet?.owed_fees_usd ?? 0),
      updated_at: wallet?.updated_at ?? null,
      ledger: ledger ?? [],
    });
  } catch {
    return NextResponse.json(
      { error: "Unexpected server error." },
      { status: 500 }
    );
  }
}
