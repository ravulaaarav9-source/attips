import { NextRequest, NextResponse } from "next/server";
import { dbGet, dbRun } from "@/lib/db-adapter";
import { jsonError, requirePermission } from "@/lib/api-helpers";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requirePermission("cabs", "edit");
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const existing = await dbGet<{
    status: string;
    driver_name: string | null;
    driver_phone: string | null;
  }>("SELECT * FROM cab_bookings WHERE id = ?", [id]);
  if (!existing) return jsonError("Cab booking not found", 404);

  const body = await req.json();
  await dbRun(
    `UPDATE cab_bookings
     SET status = ?, driver_name = ?, driver_phone = ?, updated_at = ?
     WHERE id = ?`,
    [
      body.status !== undefined ? String(body.status) : existing.status,
      body.driver_name !== undefined ? String(body.driver_name).trim() || null : existing.driver_name,
      body.driver_phone !== undefined ? String(body.driver_phone).trim() || null : existing.driver_phone,
      new Date().toISOString(),
      id,
    ]
  );

  const updated = await dbGet("SELECT * FROM cab_bookings WHERE id = ?", [id]);
  return NextResponse.json({ booking: updated });
}
