import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

const ACCOUNT_NUMBER_RE = /^\d{4,20}$/;

export async function POST(request: Request) {
  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  if (!token) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }

  const supabaseAdmin = getSupabaseAdmin();
  const {
    data: { user },
    error: authError,
  } = await supabaseAdmin.auth.getUser(token);

  if (authError || !user) {
    return NextResponse.json(
      { error: "Invalid or expired session." },
      { status: 401 }
    );
  }

  let body: { license_id?: unknown; account_number?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const licenseId = String(body.license_id ?? "").trim();
  const accountNumber = String(body.account_number ?? "").trim();

  if (!licenseId) {
    return NextResponse.json(
      { error: "license_id is required." },
      { status: 400 }
    );
  }

  if (!ACCOUNT_NUMBER_RE.test(accountNumber)) {
    return NextResponse.json(
      { error: "Enter a valid numeric MT4/MT5 account number (4–20 digits)." },
      { status: 400 }
    );
  }

  const { data: existing, error: fetchError } = await supabaseAdmin
    .from("licenses")
    .select("id, user_id, status, bound_account_number")
    .eq("id", licenseId)
    .maybeSingle();

  if (fetchError) {
    return NextResponse.json(
      { error: "Failed to verify license." },
      { status: 500 }
    );
  }

  if (!existing) {
    return NextResponse.json(
      { error: "License not found." },
      { status: 404 }
    );
  }

  if (existing.user_id !== user.id) {
    return NextResponse.json(
      { error: "You do not own this license." },
      { status: 403 }
    );
  }

  const currentBound = String(existing.bound_account_number ?? "").trim();
  if (currentBound.length > 0) {
    return NextResponse.json(
      {
        error: `This license is already permanently bound to account #${currentBound}.`,
      },
      { status: 409 }
    );
  }

  // Single conditional update: succeeds only if bound_account_number is null or empty
  const { data: updated, error: updateError } = await supabaseAdmin
    .from("licenses")
    .update({ bound_account_number: accountNumber })
    .eq("id", licenseId)
    .eq("user_id", user.id)
    .or("bound_account_number.is.null,bound_account_number.eq.")
    .select("id, license_key, status, bound_account_number")
    .maybeSingle();

  if (updateError) {
    return NextResponse.json(
      { error: "Failed to bind account number." },
      { status: 500 }
    );
  }

  if (!updated) {
    return NextResponse.json(
      {
        error:
          "This license has already been bound to an account. Rebinding is not permitted.",
      },
      { status: 409 }
    );
  }

  return NextResponse.json({
    ok: true,
    license: updated,
  });
}
