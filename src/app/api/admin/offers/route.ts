import { NextRequest, NextResponse } from "next/server";
import { dbAll, dbGet, dbRun, uid } from "@/lib/db-adapter";
import { jsonError, requirePermission } from "@/lib/api-helpers";

export async function GET() {
  const auth = await requirePermission("offers_banners", "view");
  if (auth.error) return auth.error;

  const offers = await dbAll("SELECT * FROM offers ORDER BY created_at DESC");
  return NextResponse.json({ offers });
}

export async function POST(req: NextRequest) {
  const auth = await requirePermission("offers_banners", "create");
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const code = String(body.code || "").trim().toUpperCase();
    const title = String(body.title || "").trim();
    const discountType = body.discount_type === "flat" ? "flat" : "percent";
    const discountValue = Number(body.discount_value || 0);
    const minOrder = Number(body.min_order_amount || 0);

    if (!code || !title || discountValue <= 0) {
      return jsonError("Code, title, and valid discount value are required", 400);
    }

    const id = uid();
    await dbRun(
      `INSERT INTO offers (id, code, title, description, discount_type, discount_value, min_order_amount, banner_badge, is_active, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, TRUE, ?)`,
      [
        id,
        code,
        title,
        String(body.description || "").trim(),
        discountType,
        discountValue,
        minOrder,
        String(body.banner_badge || code).trim(),
        String(body.expires_at || "2026-12-31T23:59:59Z"),
      ]
    );

    const created = await dbGet("SELECT * FROM offers WHERE id = ?", [id]);
    return NextResponse.json({ offer: created }, { status: 201 });
  } catch {
    return jsonError("Could not create offer (code may already exist)", 400);
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requirePermission("offers_banners", "delete");
  if (auth.error) return auth.error;

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return jsonError("Offer id is required", 400);

  await dbRun("DELETE FROM offers WHERE id = ?", [id]);
  return NextResponse.json({ ok: true });
}
