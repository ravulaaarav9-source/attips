import { NextRequest, NextResponse } from "next/server";
import { asBool, asNum, dbAll, dbGet, dbRun, uid } from "@/lib/db-adapter";
import { jsonError, requirePermission } from "@/lib/api-helpers";

export async function GET() {
  const auth = await requirePermission("offers_banners", "view");
  if (auth.error) return auth.error;

  const testimonials = await dbAll("SELECT * FROM testimonials ORDER BY customer_name ASC");
  return NextResponse.json({ testimonials });
}

export async function POST(req: NextRequest) {
  const auth = await requirePermission("offers_banners", "create");
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const customerName = String(body.customer_name || "").trim();
    const neighborhood = String(body.neighborhood || "").trim();
    const quote = String(body.quote || "").trim();
    const rating = Math.min(5, Math.max(1, Math.floor(Number(body.rating || 5))));

    if (!customerName || !neighborhood || !quote) {
      return jsonError("Customer name, neighborhood, and review quote are required", 400);
    }

    const id = uid();
    await dbRun(
      `INSERT INTO testimonials (id, customer_name, neighborhood, rating, quote, is_active)
       VALUES (?, ?, ?, ?, ?, TRUE)`,
      [id, customerName, neighborhood, rating, quote]
    );

    const created = await dbGet("SELECT * FROM testimonials WHERE id = ?", [id]);
    return NextResponse.json({ testimonial: created }, { status: 201 });
  } catch {
    return jsonError("Failed to create customer review", 500);
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requirePermission("offers_banners", "edit");
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const id = String(body.id || "").trim();
    if (!id) return jsonError("Review id is required", 400);

    const existing = await dbGet<{
      customer_name: string;
      neighborhood: string;
      rating: number | string;
      quote: string;
      is_active: number | boolean;
    }>("SELECT * FROM testimonials WHERE id = ?", [id]);
    if (!existing) return jsonError("Review not found", 404);

    const rating =
      body.rating !== undefined
        ? Math.min(5, Math.max(1, Math.floor(Number(body.rating))))
        : asNum(existing.rating, 5);

    await dbRun(
      `UPDATE testimonials
       SET customer_name = ?, neighborhood = ?, rating = ?, quote = ?, is_active = ?
       WHERE id = ?`,
      [
        body.customer_name !== undefined ? String(body.customer_name).trim() : existing.customer_name,
        body.neighborhood !== undefined ? String(body.neighborhood).trim() : existing.neighborhood,
        rating,
        body.quote !== undefined ? String(body.quote).trim() : existing.quote,
        body.is_active !== undefined ? Boolean(body.is_active) : asBool(existing.is_active),
        id,
      ]
    );

    const updated = await dbGet("SELECT * FROM testimonials WHERE id = ?", [id]);
    return NextResponse.json({ testimonial: updated });
  } catch {
    return jsonError("Failed to update customer review", 500);
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requirePermission("offers_banners", "delete");
  if (auth.error) return auth.error;

  const id = req.nextUrl.searchParams.get("id")?.trim();
  if (!id) return jsonError("Review id is required", 400);

  await dbRun("DELETE FROM testimonials WHERE id = ?", [id]);
  return NextResponse.json({ ok: true });
}
