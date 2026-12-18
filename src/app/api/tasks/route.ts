import { NextRequest, NextResponse } from "next/server";
import { dbAll, dbGet, dbRun, logAudit, uid } from "@/lib/db-adapter";
import { jsonError, requirePermission } from "@/lib/api-helpers";

export async function GET() {
  const auth = await requirePermission("tasks", "view");
  if (auth.error) return auth.error;

    const sql =
    auth.user.role === "employee"
      ? `SELECT t.*, u.full_name as assigned_name, u.full_name as assigned_to_name
         FROM employee_tasks t
         LEFT JOIN users u ON u.id = t.assigned_to
         WHERE t.assigned_to = ? OR t.assigned_to IS NULL
         ORDER BY t.created_at DESC`
      : `SELECT t.*, u.full_name as assigned_name, u.full_name as assigned_to_name
         FROM employee_tasks t
         LEFT JOIN users u ON u.id = t.assigned_to
         ORDER BY t.created_at DESC`;

  const tasks =
    auth.user.role === "employee" ? await dbAll(sql, [auth.user.id]) : await dbAll(sql);
  return NextResponse.json({ tasks });
}

export async function POST(req: NextRequest) {
  const auth = await requirePermission("tasks", "create");
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const title = String(body.title || "").trim();
    if (!title) return jsonError("Task title is required", 400);

    const priority = ["high", "medium", "low"].includes(String(body.priority))
      ? String(body.priority)
      : "medium";
    const id = uid();

    const targetAssignee = body.assigned_to || body.assigned_to_user_id || null;
    await dbRun(
      `INSERT INTO employee_tasks (id, title, description, priority, due_time, status, assigned_to, created_by)
       VALUES (?, ?, ?, ?, ?, 'pending', ?, ?)`,
      [
        id,
        title,
        String(body.description || "").trim() || null,
        priority,
        String(body.due_time || "").trim() || null,
        targetAssignee,
        auth.user.id,
      ]
    );
    await logAudit(auth.user, "CREATE", "task", `Assigned task: ${title}`);
    const created = await dbGet("SELECT * FROM employee_tasks WHERE id = ?", [id]);
    return NextResponse.json({ task: created }, { status: 201 });
  } catch {
    return jsonError("Failed to create task", 500);
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requirePermission("tasks", "edit");
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const id = String(body.id || "").trim();
    if (!id) return jsonError("Task id is required", 400);

    const existing = await dbGet<{ status: string; remarks: string | null; title: string; assigned_to: string | null }>(
      "SELECT status, remarks, title, assigned_to FROM employee_tasks WHERE id = ?",
      [id]
    );
    if (!existing) return jsonError("Task not found", 404);

    const nextStatus = body.status ? String(body.status) : existing.status;
    if (!["pending", "in_progress", "paused", "completed", "issue"].includes(nextStatus)) {
      return jsonError("Invalid task status", 400);
    }

    const nextAssigned =
      body.assigned_to !== undefined
        ? body.assigned_to || null
        : body.assigned_to_user_id !== undefined
        ? body.assigned_to_user_id || null
        : existing.assigned_to;

    await dbRun(
      `UPDATE employee_tasks SET status = ?, remarks = ?, assigned_to = ?, updated_at = ? WHERE id = ?`,
      [
        nextStatus,
        body.remarks !== undefined ? String(body.remarks).trim() || null : existing.remarks,
        nextAssigned,
        new Date().toISOString(),
        id,
      ]
    );
    await logAudit(auth.user, "UPDATE", "task", `${existing.title} → ${nextStatus}`);
    const updated = await dbGet("SELECT * FROM employee_tasks WHERE id = ?", [id]);
    return NextResponse.json({ task: updated });
  } catch {
    return jsonError("Failed to update task", 500);
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requirePermission("tasks", "delete");
  if (auth.error) return auth.error;

  const id = req.nextUrl.searchParams.get("id")?.trim();
  if (!id) return jsonError("Task id is required", 400);
  await dbRun("DELETE FROM employee_tasks WHERE id = ?", [id]);
  return NextResponse.json({ ok: true });
}
