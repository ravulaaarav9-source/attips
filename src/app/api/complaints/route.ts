import { NextRequest, NextResponse } from "next/server";
import { dbAll, dbGet, dbRun, logAudit, uid } from "@/lib/db-adapter";
import { getSessionUser } from "@/lib/auth";
import { checkRolePermission, jsonError, requirePermission } from "@/lib/api-helpers";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function GET(req: NextRequest) {
  const session = await getSessionUser();
  const phone = req.nextUrl.searchParams.get("phone")?.trim();

  if (session && session.role !== "customer") {
    if (!(await checkRolePermission(session.role, "complaints", "view"))) {
      return jsonError("Permission denied to view customer requests", 403);
    }
    const complaints = await dbAll("SELECT * FROM complaints ORDER BY created_at DESC");
    return NextResponse.json({ complaints });
  }

  if (session?.role === "customer") {
    const complaints = await dbAll(
      "SELECT * FROM complaints WHERE customer_phone = ? ORDER BY created_at DESC",
      [session.phone || ""]
    );
    return NextResponse.json({ complaints });
  }

  if (phone) {
    const complaints = await dbAll(
      "SELECT * FROM complaints WHERE customer_phone LIKE ? ORDER BY created_at DESC",
      [`%${phone.replace(/\D/g, "").slice(-6)}%`]
    );
    return NextResponse.json({ complaints });
  }

  return jsonError("Sign in or provide phone number to view requests", 401);
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const limit = checkRateLimit(`complaint:${ip}`, 15, 10 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json({ error: "Too many support requests submitted. Please wait." }, { status: 429 });
    }

    const body = await req.json();
    const customerName = String(body.customer_name || "").trim();
    const customerPhone = String(body.customer_phone || "").trim();
    const orderNumber = String(body.order_number || "").trim() || null;
    const category = String(body.category || "order").trim();
    const message = String(body.message || "").trim();

    if (!customerName || !customerPhone || !message) {
      return jsonError("Name, phone number, and request message are required", 400);
    }

    const validCat = ["order", "damaged", "missing", "wrong_item", "delivery", "other"].includes(category)
      ? category
      : "other";
    const id = uid();
    const ticketNumber = `TKT-${Math.floor(1000 + Math.random() * 8999)}`;

    await dbRun(
      `INSERT INTO complaints (id, ticket_number, customer_name, customer_phone, order_number, category, message, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'open')`,
      [id, ticketNumber, customerName, customerPhone, orderNumber, validCat, message]
    );

    const created = await dbGet("SELECT * FROM complaints WHERE id = ?", [id]);
    return NextResponse.json({ complaint: created }, { status: 201 });
  } catch {
    return jsonError("Failed to submit customer request", 500);
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requirePermission("complaints", "edit");
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const id = String(body.id || "").trim();
    if (!id) return jsonError("Complaint id is required", 400);

    const existing = await dbGet<{
      ticket_number: string;
      status: string;
      resolution_notes: string | null;
      assigned_to: string | null;
    }>("SELECT ticket_number, status, resolution_notes, assigned_to FROM complaints WHERE id = ?", [id]);
    if (!existing) return jsonError("Request not found", 404);

    const nextStatus = body.status ? String(body.status) : existing.status;
    if (!["open", "in_progress", "resolved", "escalated"].includes(nextStatus)) {
      return jsonError("Invalid complaint status", 400);
    }

    await dbRun(
      `UPDATE complaints
       SET status = ?, resolution_notes = ?, assigned_to = ?, updated_at = ?
       WHERE id = ?`,
      [
        nextStatus,
        body.resolution_notes !== undefined ? String(body.resolution_notes).trim() || null : existing.resolution_notes,
        body.assigned_to !== undefined ? body.assigned_to || null : existing.assigned_to,
        new Date().toISOString(),
        id,
      ]
    );

    await logAudit(auth.user, "UPDATE", "complaint", `Updated ${existing.ticket_number} → ${nextStatus}`);
    const updated = await dbGet("SELECT * FROM complaints WHERE id = ?", [id]);
    return NextResponse.json({ complaint: updated });
  } catch {
    return jsonError("Failed to update complaint", 500);
  }
}
