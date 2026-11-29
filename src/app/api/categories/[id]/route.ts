import { NextRequest, NextResponse } from "next/server";
import { asBool, asNum, dbGet, dbRun } from "@/lib/db-adapter";
import { jsonError, requirePermission } from "@/lib/api-helpers";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requirePermission("categories", "edit");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const existing = await dbGet<{
    name: string;
    description: string | null;
    image_url: string;
    display_order: number;
    is_active: number | boolean;
  }>("SELECT * FROM categories WHERE id = ?", [id]);
  if (!existing) return jsonError("Category not found", 404);

  const body = await req.json();
  await dbRun(
    `UPDATE categories
     SET name = ?, description = ?, image_url = ?, display_order = ?, is_active = ?
     WHERE id = ?`,
    [
      body.name !== undefined ? String(body.name).trim() : existing.name,
      body.description !== undefined ? String(body.description).trim() : existing.description,
      body.image_url !== undefined ? String(body.image_url).trim() : existing.image_url,
      body.display_order !== undefined ? Number(body.display_order) : asNum(existing.display_order),
      body.is_active !== undefined ? Boolean(body.is_active) : asBool(existing.is_active),
      id,
    ]
  );

  const updated = await dbGet("SELECT * FROM categories WHERE id = ?", [id]);
  return NextResponse.json({ category: updated });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requirePermission("categories", "delete");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const countRow = await dbGet<{ cnt: number | string }>(
    "SELECT COUNT(*) as cnt FROM products WHERE category_id = ?",
    [id]
  );
  if (asNum(countRow?.cnt) > 0) {
    await dbRun("UPDATE categories SET is_active = FALSE WHERE id = ?", [id]);
    return NextResponse.json({ ok: true, archived: true });
  }
  await dbRun("DELETE FROM categories WHERE id = ?", [id]);
  return NextResponse.json({ ok: true });
}
