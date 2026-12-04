import { NextRequest, NextResponse } from "next/server";
import { asBool, dbAll, dbGet, dbRun, logAudit, uid } from "@/lib/db-adapter";
import { jsonError, requirePermission } from "@/lib/api-helpers";

export async function GET() {
  const auth = await requirePermission("suppliers", "view");
  if (auth.error) return auth.error;

  const suppliers = await dbAll("SELECT * FROM suppliers ORDER BY created_at DESC");
  return NextResponse.json({ suppliers });
}

export async function POST(req: NextRequest) {
  const auth = await requirePermission("suppliers", "create");
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const phone = String(body.phone || "").trim();
    if (!name || !phone) return jsonError("Supplier name and phone are required", 400);

    const id = uid();
    await dbRun(
      `INSERT INTO suppliers (id, name, contact_person, phone, email, gstin, address, notes, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, TRUE)`,
      [
        id,
        name,
        String(body.contact_person || "").trim() || null,
        phone,
        String(body.email || "").trim() || null,
        String(body.gstin || "").trim() || null,
        String(body.address || "").trim() || null,
        String(body.notes || "").trim() || null,
      ]
    );
    await logAudit(auth.user, "CREATE", "supplier", `Added supplier ${name}`);
    const created = await dbGet("SELECT * FROM suppliers WHERE id = ?", [id]);
    return NextResponse.json({ supplier: created }, { status: 201 });
  } catch {
    return jsonError("Failed to create supplier", 500);
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requirePermission("suppliers", "edit");
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const id = String(body.id || "").trim();
    if (!id) return jsonError("Supplier id is required", 400);

    const existing = await dbGet<Record<string, unknown>>("SELECT * FROM suppliers WHERE id = ?", [id]);
    if (!existing) return jsonError("Supplier not found", 404);

    await dbRun(
      `UPDATE suppliers
       SET name = ?, contact_person = ?, phone = ?, email = ?, gstin = ?, address = ?, notes = ?, is_active = ?
       WHERE id = ?`,
      [
        body.name !== undefined ? String(body.name).trim() : String(existing.name),
        body.contact_person !== undefined ? String(body.contact_person).trim() || null : (existing.contact_person as string | null),
        body.phone !== undefined ? String(body.phone).trim() : String(existing.phone),
        body.email !== undefined ? String(body.email).trim() || null : (existing.email as string | null),
        body.gstin !== undefined ? String(body.gstin).trim() || null : (existing.gstin as string | null),
        body.address !== undefined ? String(body.address).trim() || null : (existing.address as string | null),
        body.notes !== undefined ? String(body.notes).trim() || null : (existing.notes as string | null),
        body.is_active !== undefined ? Boolean(body.is_active) : asBool(existing.is_active),
        id,
      ]
    );
    await logAudit(auth.user, "UPDATE", "supplier", `Updated supplier ${body.name || existing.name}`);
    const updated = await dbGet("SELECT * FROM suppliers WHERE id = ?", [id]);
    return NextResponse.json({ supplier: updated });
  } catch {
    return jsonError("Failed to update supplier", 500);
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requirePermission("suppliers", "delete");
  if (auth.error) return auth.error;

  const id = req.nextUrl.searchParams.get("id")?.trim();
  if (!id) return jsonError("Supplier id is required", 400);

  await dbRun("DELETE FROM suppliers WHERE id = ?", [id]);
  await logAudit(auth.user, "DELETE", "supplier", `Deleted supplier ${id}`);
  return NextResponse.json({ ok: true });
}
