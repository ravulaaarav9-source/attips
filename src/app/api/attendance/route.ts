import { NextRequest, NextResponse } from "next/server";
import { dbAll, dbRun, logAudit, uid } from "@/lib/db-adapter";
import { checkRolePermission, jsonError, requireUser } from "@/lib/api-helpers";

export async function GET() {
  const auth = await requireUser();
  if (auth.error) return auth.error;
  if (auth.user.role === "customer") return jsonError("Access restricted", 403);

  const canSeeAll =
    auth.user.role === "admin" ||
    auth.user.role === "manager" ||
    (await checkRolePermission(auth.user.role, "staff", "view"));

  const logs = canSeeAll
    ? await dbAll("SELECT * FROM attendance_logs ORDER BY created_at DESC LIMIT 80")
    : await dbAll("SELECT * FROM attendance_logs WHERE user_id = ? ORDER BY created_at DESC LIMIT 40", [
        auth.user.id,
      ]);

  return NextResponse.json({ logs });
}

export async function POST(req: NextRequest) {
  const auth = await requireUser();
  if (auth.error) return auth.error;
  if (auth.user.role === "customer") return jsonError("Staff access required", 403);

  try {
    const body = await req.json();
    const actionType = String(body.action_type || "").trim();
    if (!["check_in", "check_out", "break_start", "break_end", "leave_request"].includes(actionType)) {
      return jsonError("Invalid attendance action", 400);
    }

    const id = uid();
    await dbRun(
      `INSERT INTO attendance_logs (id, user_id, user_name, action_type, notes, status)
       VALUES (?, ?, ?, ?, ?, 'logged')`,
      [id, auth.user.id, auth.user.full_name, actionType, String(body.notes || "").trim() || null]
    );
    await logAudit(auth.user, "ATTENDANCE", "staff", `${auth.user.full_name} → ${actionType}`);
    return NextResponse.json({ ok: true, id }, { status: 201 });
  } catch {
    return jsonError("Failed to log attendance", 500);
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireUser();
  if (auth.error) return auth.error;
  const canApprove =
    auth.user.role === "admin" ||
    auth.user.role === "manager" ||
    (await checkRolePermission(auth.user.role, "staff", "edit"));
  if (!canApprove) return jsonError("Permission denied", 403);

  try {
    const body = await req.json();
    const id = String(body.id || "").trim();
    const status = String(body.status || "");
    if (!id || !["approved", "rejected", "logged"].includes(status)) {
      return jsonError("Valid attendance id and status are required", 400);
    }
    await dbRun("UPDATE attendance_logs SET status = ? WHERE id = ?", [status, id]);
    return NextResponse.json({ ok: true });
  } catch {
    return jsonError("Failed to update attendance log", 500);
  }
}
