import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const authHeader = req.headers.get("authorization") ?? "";
    const token = authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : "";
    if (!token) {
      return NextResponse.json(
        { error: "Sign-in is required." },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    const licenseId = String(id ?? "").trim();
    if (!licenseId) {
      return NextResponse.json(
        { error: "License ID is required." },
        { status: 400 }
      );
    }

    const admin = getSupabaseAdmin();
    const { data: authData, error: authError } =
      await admin.auth.getUser(token);
    if (authError || !authData?.user) {
      return NextResponse.json(
        { error: "Invalid or expired session. Please sign in again." },
        { status: 401 }
      );
    }

    const { data: license, error: licError } = await admin
      .from("licenses")
      .select("id, user_id, product_id, status, expires_at, bound_account_number")
      .eq("id", licenseId)
      .maybeSingle();

    if (licError) {
      console.error("Failed to fetch license for download:", licError);
      return NextResponse.json(
        { error: "Failed to verify license." },
        { status: 500 }
      );
    }

    if (!license || license.user_id !== authData.user.id) {
      return NextResponse.json(
        { error: "License not found." },
        { status: 404 }
      );
    }

    if (String(license.status ?? "").toUpperCase() !== "ACTIVE") {
      return NextResponse.json(
        { error: "License is not active." },
        { status: 403 }
      );
    }

    if (
      license.expires_at &&
      new Date(license.expires_at).getTime() <= Date.now()
    ) {
      return NextResponse.json(
        { error: "License has expired." },
        { status: 403 }
      );
    }

    const boundAccount = String(license.bound_account_number ?? "").trim();
    if (!boundAccount) {
      return NextResponse.json(
        { error: "Bind an MT4/MT5 account before downloading." },
        { status: 403 }
      );
    }

    const productId = String(license.product_id ?? "").trim();
    if (!productId) {
      return NextResponse.json(
        { error: "Download not available yet." },
        { status: 404 }
      );
    }

    const filePath = `${productId}.ex5`;

    const { data: product } = await admin
      .from("products")
      .select("title")
      .eq("id", productId)
      .maybeSingle();

    const rawTitle = String(product?.title ?? "").trim();
    const safeBase = rawTitle
      .replace(/[^a-zA-Z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "");
    const downloadName = safeBase ? `${safeBase}.ex5` : filePath;

    const { data: signed, error: signError } = await admin.storage
      .from("ea-files")
      .createSignedUrl(filePath, 60, { download: downloadName });

    if (signError || !signed?.signedUrl) {
      const msg = String(signError?.message ?? "").toLowerCase();
      if (
        msg.includes("not found") ||
        msg.includes("no such") ||
        (signError as { statusCode?: string | number } | null)?.statusCode === "404" ||
        (signError as { status?: number } | null)?.status === 404
      ) {
        return NextResponse.json(
          { error: "Download not available yet." },
          { status: 404 }
        );
      }
      console.error("Failed to create signed URL for EA file:", signError);
      return NextResponse.json(
        { error: "Download not available yet." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { url: signed.signedUrl, filename: downloadName, expires_in: 60 },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err) {
    console.error("GET /api/licenses/[id]/download error:", err);
    return NextResponse.json(
      { error: "Unexpected error while preparing download." },
      { status: 500 }
    );
  }
}
