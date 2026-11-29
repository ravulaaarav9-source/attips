import { NextRequest, NextResponse } from "next/server";
import { dbAll, dbGet, dbRun, dbTransaction, uid } from "@/lib/db-adapter";
import { hashPassword } from "@/lib/auth";
import { checkRolePermission, jsonError, requirePermission } from "@/lib/api-helpers";

export async function GET() {
  const auth = await requirePermission("staff", "view");
  if (auth.error) return auth.error;

  const staff = await dbAll(
    `SELECT u.id as user_id, u.email, u.phone, u.full_name, u.role, u.is_active, u.created_at,
            s.id as staff_id, s.employee_code, s.department, s.shift, s.vehicle_info, s.is_available
     FROM users u
     JOIN staff s ON s.user_id = u.id
     ORDER BY u.role ASC, u.full_name ASC`
  );

  const canManagePerms = await checkRolePermission(auth.user.role, "staff", "edit");
  const permissions = canManagePerms
    ? await dbAll("SELECT * FROM roles_permissions ORDER BY role ASC, module ASC")
    : [];

  return NextResponse.json({ staff, permissions });
}

export async function POST(req: NextRequest) {
  const auth = await requirePermission("staff", "create");
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const fullName = String(body.full_name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const phone = String(body.phone || "").trim();
    const password = String(body.password || "");
    const role = String(body.role || "employee");
    const department = String(body.department || "Operations").trim();
    const shift = String(body.shift || "Day Shift").trim();
    const vehicleInfo = String(body.vehicle_info || "").trim() || null;

    if (!fullName || !email || password.length < 6) {
      return jsonError("Full name, email, and password (6+ chars) are required", 400);
    }
    if (!["admin", "manager", "employee", "delivery"].includes(role)) {
      return jsonError("Invalid staff role", 400);
    }

    if (await dbGet("SELECT id FROM users WHERE lower(email) = ?", [email])) {
      return jsonError("Staff email already exists", 409);
    }

    const userId = uid();
    const code = `ATP-${role.slice(0, 3).toUpperCase()}-${Math.floor(10 + Math.random() * 89)}`;

    await dbTransaction(async (tx) => {
      await tx.run(
        `INSERT INTO users (id, email, phone, full_name, password_hash, role, is_active)
         VALUES (?, ?, ?, ?, ?, ?, TRUE)`,
        [userId, email, phone || null, fullName, hashPassword(password), role]
      );

      await tx.run(
        `INSERT INTO staff (id, user_id, employee_code, department, role_type, shift, vehicle_info, is_available)
         VALUES (?, ?, ?, ?, ?, ?, ?, TRUE)`,
        [uid(), userId, code, department, role, shift, vehicleInfo]
      );
    });

    return NextResponse.json({ ok: true, user_id: userId, employee_code: code }, { status: 201 });
  } catch {
    return jsonError("Failed to create staff member", 500);
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requirePermission("staff", "edit");
  if (auth.error) return auth.error;

  try {
    const body = await req.json();

    if (body.permission_id) {
      const target = await dbGet<{ role: string; module: string }>(
        "SELECT role, module FROM roles_permissions WHERE id = ?",
        [String(body.permission_id)]
      );
      if (target && target.role === "admin" && (target.module === "staff" || target.module === "settings")) {
        return jsonError("Admin staff & settings permissions stay enabled to prevent lockout", 400);
      }

      await dbRun(
        `UPDATE roles_permissions
         SET can_view = ?, can_create = ?, can_edit = ?, can_delete = ?
         WHERE id = ?`,
        [
          Boolean(body.can_view),
          Boolean(body.can_create),
          Boolean(body.can_edit),
          Boolean(body.can_delete),
          String(body.permission_id),
        ]
      );
      return NextResponse.json({ ok: true });
    }

    const userId = String(body.user_id || "").trim();
    if (!userId) return jsonError("user_id is required", 400);

    const existingUser = await dbGet<{
      id: string;
      email: string;
      phone: string | null;
      full_name: string;
      role: string;
      is_active: number | boolean;
    }>("SELECT id, email, phone, full_name, role, is_active FROM users WHERE id = ?", [userId]);
    if (!existingUser) return jsonError("Staff member not found", 404);

    if (body.full_name !== undefined && String(body.full_name).trim()) {
      await dbRun("UPDATE users SET full_name = ? WHERE id = ?", [String(body.full_name).trim(), userId]);
    }
    if (body.email !== undefined && String(body.email).trim()) {
      const nextEmail = String(body.email).trim().toLowerCase();
      const dup = await dbGet("SELECT id FROM users WHERE lower(email) = ? AND id != ?", [
        nextEmail,
        userId,
      ]);
      if (dup) return jsonError("Another account already uses this email", 409);
      await dbRun("UPDATE users SET email = ? WHERE id = ?", [nextEmail, userId]);
    }
    if (body.phone !== undefined) {
      await dbRun("UPDATE users SET phone = ? WHERE id = ?", [String(body.phone).trim() || null, userId]);
    }
    if (body.password !== undefined && String(body.password).length > 0) {
      if (String(body.password).length < 6) {
        return jsonError("Password must be at least 6 characters", 400);
      }
      await dbRun("UPDATE users SET password_hash = ? WHERE id = ?", [
        hashPassword(String(body.password)),
        userId,
      ]);
    }
    if (body.is_active !== undefined) {
      await dbRun("UPDATE users SET is_active = ? WHERE id = ?", [Boolean(body.is_active), userId]);
    }
    if (body.role !== undefined && ["admin", "manager", "employee", "delivery"].includes(String(body.role))) {
      await dbRun("UPDATE users SET role = ? WHERE id = ?", [String(body.role), userId]);
      await dbRun("UPDATE staff SET role_type = ? WHERE user_id = ?", [String(body.role), userId]);
    }
    if (body.department !== undefined && String(body.department).trim()) {
      await dbRun("UPDATE staff SET department = ? WHERE user_id = ?", [String(body.department).trim(), userId]);
    }
    if (body.shift !== undefined) {
      await dbRun("UPDATE staff SET shift = ? WHERE user_id = ?", [String(body.shift).trim(), userId]);
    }
    if (body.vehicle_info !== undefined) {
      await dbRun("UPDATE staff SET vehicle_info = ? WHERE user_id = ?", [
        String(body.vehicle_info).trim() || null,
        userId,
      ]);
    }
    if (body.is_available !== undefined) {
      await dbRun("UPDATE staff SET is_available = ? WHERE user_id = ?", [Boolean(body.is_available), userId]);
    }

    return NextResponse.json({ ok: true });
  } catch {
    return jsonError("Failed to update staff", 500);
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requirePermission("staff", "delete");
  if (auth.error) return auth.error;

  const userId = req.nextUrl.searchParams.get("user_id")?.trim();
  if (!userId) return jsonError("user_id is required", 400);
  if (userId === auth.user.id) {
    return jsonError("You cannot remove your own currently signed-in account", 400);
  }

  const target = await dbGet<{ id: string; role: string }>("SELECT id, role FROM users WHERE id = ?", [
    userId,
  ]);
  if (!target) return jsonError("Staff member not found", 404);

  try {
    await dbTransaction(async (tx) => {
      await tx.run("UPDATE orders SET assigned_employee_id = NULL WHERE assigned_employee_id = ?", [userId]);
      await tx.run("UPDATE orders SET assigned_delivery_id = NULL WHERE assigned_delivery_id = ?", [userId]);
      await tx.run("UPDATE orders SET approved_by = NULL WHERE approved_by = ?", [userId]);
      await tx.run("UPDATE inventory SET updated_by = NULL WHERE updated_by = ?", [userId]);
      await tx.run("UPDATE store_settings SET updated_by = NULL WHERE updated_by = ?", [userId]);
      await tx.run("DELETE FROM delivery_assignments WHERE delivery_staff_id = ?", [userId]);
      await tx.run("DELETE FROM staff WHERE user_id = ?", [userId]);
      await tx.run("DELETE FROM users WHERE id = ?", [userId]);
    });
    return NextResponse.json({ ok: true });
  } catch {
    return jsonError("Failed to remove staff member", 500);
  }
}
