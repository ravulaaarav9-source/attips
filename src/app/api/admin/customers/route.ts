import { NextRequest, NextResponse } from "next/server";
import { dbAll, dbGet, dbTransaction } from "@/lib/db-adapter";
import { jsonError, requirePermission } from "@/lib/api-helpers";

export async function GET() {
  const auth = await requirePermission("customers", "view");
  if (auth.error) return auth.error;

  const customers = await dbAll(
    `SELECT c.*, u.is_active
     FROM customers c
     LEFT JOIN users u ON u.id = c.user_id
     ORDER BY c.created_at DESC`
  );

  return NextResponse.json({ customers });
}

export async function DELETE(req: NextRequest) {
  const auth = await requirePermission("customers", "delete");
  if (auth.error) return auth.error;

  const customerId = req.nextUrl.searchParams.get("id")?.trim();
  if (!customerId) return jsonError("Customer id is required", 400);

  const customer = await dbGet<{ id: string; user_id: string | null }>(
    "SELECT id, user_id FROM customers WHERE id = ?",
    [customerId]
  );
  if (!customer) return jsonError("Customer account not found", 404);

  try {
    await dbTransaction(async (tx) => {
      await tx.run("UPDATE orders SET customer_id = NULL WHERE customer_id = ?", [customerId]);
      if (customer.user_id) {
        await tx.run("UPDATE orders SET user_id = NULL WHERE user_id = ?", [customer.user_id]);
        await tx.run("DELETE FROM users WHERE id = ? AND role = 'customer'", [customer.user_id]);
      }
      await tx.run("DELETE FROM customers WHERE id = ?", [customerId]);
    });
    return NextResponse.json({ ok: true });
  } catch {
    return jsonError("Failed to remove customer account", 500);
  }
}
