import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

const FAIL_LIMIT = 20;
const FAIL_WINDOW_SECONDS = 600;

function getClientIp(request: Request): string {
  const xff = request.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}

async function handleFailure(
  admin: ReturnType<typeof getSupabaseAdmin>,
  clientIp: string,
  reason: string,
  status: number
) {
  try {
    const { data: failCount, error: rpcError } = await admin.rpc(
      "record_license_verify_failure",
      {
        p_ip: clientIp,
        p_window_seconds: FAIL_WINDOW_SECONDS,
      }
    );
    if (rpcError) {
      console.error("record_license_verify_failure error:", rpcError);
    } else if (typeof failCount === "number" && failCount > FAIL_LIMIT) {
      return NextResponse.json(
        { error: "Too many failed verification attempts. Try again later." },
        { status: 429, headers: { "Retry-After": String(FAIL_WINDOW_SECONDS) } }
      );
    }
  } catch (err) {
    console.error("Rate limiter unexpected error:", err);
  }

  return NextResponse.json({ valid: false, reason }, { status });
}

export async function POST(request: Request) {
  const clientIp = getClientIp(request);
  const admin = getSupabaseAdmin();

  let body: {
    license_key?: unknown;
    account_number?: unknown;
    product_id?: unknown;
  };
  try {
    body = await request.json();
  } catch {
    return handleFailure(admin, clientIp, "INVALID_JSON", 400);
  }

  const licenseKey = String(body.license_key ?? "").trim();
  const accountNumber = String(body.account_number ?? "").trim();
  const productId = String(body.product_id ?? "").trim();

  if (!licenseKey || !accountNumber) {
    return handleFailure(admin, clientIp, "MISSING_PARAMETERS", 400);
  }

  if (!productId) {
    return handleFailure(admin, clientIp, "MISSING_PRODUCT_ID", 400);
  }

  const { data, error } = await admin
    .from("licenses")
    .select(
      "license_key, product_id, status, access_type, expires_at, bound_account_number"
    )
    .eq("license_key", licenseKey)
    .maybeSingle();

  if (error) {
    console.error("License verify error:", error);
    return NextResponse.json(
      { error: "Database error" },
      { status: 500 }
    );
  }

  if (!data) {
    return handleFailure(admin, clientIp, "LICENSE_NOT_FOUND", 404);
  }

  if (String(data.status ?? "").toUpperCase() !== "ACTIVE") {
    return handleFailure(admin, clientIp, "LICENSE_INACTIVE", 403);
  }

  if (data.expires_at && new Date(data.expires_at).getTime() <= Date.now()) {
    return handleFailure(admin, clientIp, "LICENSE_EXPIRED", 403);
  }

  const boundAccount = String(data.bound_account_number ?? "").trim();
  if (!boundAccount) {
    return handleFailure(admin, clientIp, "ACCOUNT_NOT_BOUND", 403);
  }

  if (boundAccount !== accountNumber) {
    return handleFailure(admin, clientIp, "ACCOUNT_MISMATCH", 403);
  }

  const licenseProductId = String(data.product_id ?? "").trim();
  if (!licenseProductId || licenseProductId !== productId) {
    return handleFailure(admin, clientIp, "PRODUCT_MISMATCH", 403);
  }

  // Successful checks are never counted against the rate limit.
  return NextResponse.json({
    valid: true,
    status: "ACTIVE",
    product_id: licenseProductId,
    access_type: data.access_type ?? null,
    expires_at: data.expires_at ?? null,
    bound_account_number: boundAccount,
  });
}
