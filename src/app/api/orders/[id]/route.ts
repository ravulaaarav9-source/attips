import { NextRequest, NextResponse } from "next/server";
import { dbGet, dbRun, uid } from "@/lib/db-adapter";
import { checkRolePermission, jsonError, requireUser } from "@/lib/api-helpers";

const VALID_STATUSES = [
  "pending",
  "approved",
  "preparing",
  "ready_for_pickup",
  "out_for_delivery",
  "delivered",
  "cancelled",
] as const;

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireUser();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const order = await dbGet<{
    id: string;
    user_id: string | null;
    customer_phone: string;
    order_status: string;
    assigned_employee_id: string | null;
    assigned_delivery_id: string | null;
    approved_by: string | null;
    payment_status: string;
    delivery_instructions: string | null;
  }>("SELECT * FROM orders WHERE id = ?", [id]);
  if (!order) return jsonError("Order not found", 404);

  const body = await req.json();
  const { user } = auth;
  const nowIso = new Date().toISOString();

  if (user.role === "customer") {
    const ownsOrder = order.user_id === user.id || (user.phone && order.customer_phone === user.phone);
    if (!ownsOrder) return jsonError("Not authorized for this order", 403);
    if (body.order_status !== "cancelled" || !["pending", "approved"].includes(order.order_status)) {
      return jsonError("Customers can only cancel pending or newly confirmed orders", 400);
    }
    await dbRun("UPDATE orders SET order_status = 'cancelled', cancel_reason = ?, updated_at = ? WHERE id = ?", [
      String(body.cancel_reason || "Cancelled by customer").trim(),
      nowIso,
      id,
    ]);
    const updated = await dbGet("SELECT * FROM orders WHERE id = ?", [id]);
    return NextResponse.json({ order: updated });
  }

  const canEditOrders = await checkRolePermission(user.role, "orders", "edit");
  const canEditDeliveries = await checkRolePermission(user.role, "deliveries", "edit");
  if (!canEditOrders && !canEditDeliveries) {
    return jsonError("Permission denied: no edit access on orders or deliveries", 403);
  }

  if (user.role === "employee") {
    if (!canEditOrders) {
      return jsonError("Permission denied: Employee order edit disabled", 403);
    }
    if (order.assigned_employee_id && order.assigned_employee_id !== user.id) {
      return jsonError("You can only update orders assigned to you or unassigned store orders", 403);
    }
    const nextStatus = String(body.order_status || "");
    if (!["preparing", "ready_for_pickup"].includes(nextStatus)) {
      return jsonError("Employees may only mark orders as Preparing or Ready for Pickup", 403);
    }
    await dbRun(
      "UPDATE orders SET order_status = ?, assigned_employee_id = COALESCE(assigned_employee_id, ?), updated_at = ? WHERE id = ?",
      [nextStatus, user.id, nowIso, id]
    );
  } else if (user.role === "delivery") {
    if (order.assigned_delivery_id !== user.id) {
      return jsonError("You can only update deliveries assigned to you", 403);
    }
    const deliveryAction = String(body.delivery_status || body.order_status || "");
    const proofNotes = body.proof_notes ? String(body.proof_notes).trim() : null;

    const existingAssign = await dbGet<{ id: string; proof_notes: string | null }>(
      "SELECT id, proof_notes FROM delivery_assignments WHERE order_id = ?",
      [id]
    );

    if (!existingAssign) {
      await dbRun(
        "INSERT INTO delivery_assignments (id, order_id, delivery_staff_id, status) VALUES (?, ?, ?, 'assigned')",
        [uid(), id, user.id]
      );
    }

    if (deliveryAction === "accepted") {
      await dbRun(
        "UPDATE delivery_assignments SET status = 'accepted', accepted_at = ?, updated_at = ? WHERE order_id = ?",
        [nowIso, nowIso, id]
      );
    } else if (deliveryAction === "picked_up") {
      await dbRun(
        "UPDATE delivery_assignments SET status = 'picked_up', picked_up_at = ?, updated_at = ? WHERE order_id = ?",
        [nowIso, nowIso, id]
      );
    } else if (deliveryAction === "out_for_delivery") {
      await dbRun(
        "UPDATE delivery_assignments SET status = 'out_for_delivery', out_for_delivery_at = ?, updated_at = ? WHERE order_id = ?",
        [nowIso, nowIso, id]
      );
      await dbRun("UPDATE orders SET order_status = 'out_for_delivery', updated_at = ? WHERE id = ?", [
        nowIso,
        id,
      ]);
    } else if (deliveryAction === "delivered") {
      await dbRun(
        "UPDATE delivery_assignments SET status = 'delivered', delivered_at = ?, proof_notes = ?, updated_at = ? WHERE order_id = ?",
        [nowIso, proofNotes ?? existingAssign?.proof_notes ?? null, nowIso, id]
      );
      await dbRun(
        `UPDATE orders
         SET order_status = 'delivered',
             payment_status = CASE WHEN payment_method = 'cod' THEN 'paid' ELSE payment_status END,
             updated_at = ?
         WHERE id = ?`,
        [nowIso, id]
      );
    } else {
      return jsonError("Unsupported delivery status transition", 400);
    }
  } else {
    const nextStatus = body.order_status ? String(body.order_status) : String(order.order_status);
    if (!VALID_STATUSES.includes(nextStatus as (typeof VALID_STATUSES)[number])) {
      return jsonError("Invalid order status", 400);
    }

    const assignedEmp =
      body.assigned_employee_id !== undefined
        ? body.assigned_employee_id || null
        : order.assigned_employee_id;
    const assignedDel =
      body.assigned_delivery_id !== undefined
        ? body.assigned_delivery_id || null
        : order.assigned_delivery_id;
    const paymentStatus =
      body.payment_status !== undefined ? String(body.payment_status) : String(order.payment_status);
    const approvedBy = nextStatus === "approved" ? user.id : order.approved_by;

    await dbRun(
      `UPDATE orders
       SET order_status = ?,
           assigned_employee_id = ?,
           assigned_delivery_id = ?,
           payment_status = ?,
           approved_by = ?,
           updated_at = ?
       WHERE id = ?`,
      [nextStatus, assignedEmp, assignedDel, paymentStatus, approvedBy, nowIso, id]
    );

    if (assignedDel) {
      const existingAssign = await dbGet<{ id: string }>(
        "SELECT id FROM delivery_assignments WHERE order_id = ?",
        [id]
      );
      if (existingAssign) {
        await dbRun(
          "UPDATE delivery_assignments SET delivery_staff_id = ?, updated_at = ? WHERE order_id = ?",
          [String(assignedDel), nowIso, id]
        );
      } else {
        await dbRun(
          "INSERT INTO delivery_assignments (id, order_id, delivery_staff_id, status, pickup_notes) VALUES (?, ?, ?, 'assigned', ?)",
          [uid(), id, String(assignedDel), String(order.delivery_instructions || "")]
        );
      }
    }
  }

  const updated = await dbGet(
    `SELECT o.*,
            eu.full_name as assigned_employee_name,
            du.full_name as assigned_delivery_name,
            da.status as delivery_assignment_status
     FROM orders o
     LEFT JOIN users eu ON eu.id = o.assigned_employee_id
     LEFT JOIN users du ON du.id = o.assigned_delivery_id
     LEFT JOIN delivery_assignments da ON da.order_id = o.id
     WHERE o.id = ?`,
    [id]
  );

  return NextResponse.json({ order: updated });
}
