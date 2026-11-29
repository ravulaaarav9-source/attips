import { NextRequest, NextResponse } from "next/server";
import { dbAll, dbGet } from "@/lib/db-adapter";
import { jsonError } from "@/lib/api-helpers";

export async function GET(req: NextRequest) {
  const orderNumber = req.nextUrl.searchParams.get("orderNumber")?.trim().toUpperCase();
  const phone = req.nextUrl.searchParams.get("phone")?.trim();

  if (!orderNumber) {
    return jsonError("Order number is required", 400);
  }

  const order = await dbGet<Record<string, unknown>>(
    `SELECT o.id, o.order_number, o.customer_name, o.customer_phone, o.delivery_address,
            o.subtotal, o.delivery_charge, o.discount_amount, o.total_amount,
            o.payment_method, o.payment_status, o.order_status, o.created_at, o.updated_at,
            du.full_name as assigned_delivery_name, da.status as delivery_assignment_status
     FROM orders o
     LEFT JOIN users du ON du.id = o.assigned_delivery_id
     LEFT JOIN delivery_assignments da ON da.order_id = o.id
     WHERE upper(o.order_number) = ?`,
    [orderNumber]
  );

  if (!order) {
    return jsonError("No order found with that order number", 404);
  }

  if (phone) {
    const cleanInput = phone.replace(/\D/g, "").slice(-4);
    const cleanStored = String(order.customer_phone).replace(/\D/g, "").slice(-4);
    if (cleanInput && cleanInput !== cleanStored) {
      return jsonError("Phone number does not match this order", 403);
    }
  }

  const items = await dbAll(
    "SELECT product_name, unit, unit_price, quantity, line_total FROM order_items WHERE order_id = ?",
    [String(order.id)]
  );

  return NextResponse.json({
    order: {
      ...order,
      customer_phone_masked: `••••••${String(order.customer_phone).slice(-4)}`,
      items,
    },
  });
}
