import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  let body: {
    license_key?: unknown;
    account_number?: unknown;
    product_id?: unknown;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { valid: false, reason: "INVALID_JSON" },
      { status: 400 }
    );
  }

  const licenseKey = String(body.license_key ?? "").trim();
  const accountNumber = String(body.account_number ?? "").trim();
  const productId = String(body.product_id ?? "").trim();

  if (!licenseKey || !accountNumber) {
    return NextResponse.json(
      { valid: false, reason: "MISSING_LICENSE_KEY_OR_ACCOUNT" },
      { status: 400 }
    );
  }

  if (!productId) {
    return NextResponse.json(
      { valid: false, reason: "MISSING_PRODUCT_ID" },
      { status: 400 }
    );
  }

  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from("licenses")
    .select(
      "license_key, product_id, status, access_type, expires_at, bound_account_number"
    )
    .eq("license_key", licenseKey)
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { valid: false, reason: "SERVER_ERROR" },
      { status: 500 }
    );
  }

  if (!data) {
    return NextResponse.json(
      { valid: false, reason: "LICENSE_NOT_FOUND" },
      { status: 404 }
    );
  }

  const status = String(data.status ?? "").toUpperCase();
  if (status !== "ACTIVE") {
    return NextResponse.json(
      { valid: false, reason: "LICENSE_INACTIVE", status },
      { status: 403 }
    );
  }

  if (data.expires_at) {
    const expiryMs = new Date(data.expires_at).getTime();
    if (Number.isFinite(expiryMs) && expiryMs <= Date.now()) {
      return NextResponse.json(
        {
          valid: false,
          reason: "LICENSE_EXPIRED",
          expires_at: data.expires_at,
        },
        { status: 403 }
      );
    }
  }

  const boundAccount = String(data.bound_account_number ?? "").trim();
  if (!boundAccount) {
    return NextResponse.json(
      { valid: false, reason: "ACCOUNT_NOT_BOUND" },
      { status: 403 }
    );
  }

  if (boundAccount !== accountNumber) {
    return NextResponse.json(
      { valid: false, reason: "ACCOUNT_MISMATCH" },
      { status: 403 }
    );
  }

  const licenseProductId = String(data.product_id ?? "").trim();
  if (!licenseProductId || licenseProductId !== productId) {
    return NextResponse.json(
      { valid: false, reason: "PRODUCT_MISMATCH" },
      { status: 403 }
    );
  }

  return NextResponse.json({
    valid: true,
    status: "ACTIVE",
    product_id: licenseProductId,
    access_type: data.access_type ?? null,
    expires_at: data.expires_at ?? null,
    bound_account_number: boundAccount,
  });
}
