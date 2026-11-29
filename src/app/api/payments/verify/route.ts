import { NextRequest, NextResponse } from "next/server";
import { dbGet, dbRun } from "@/lib/db-adapter";
import { verifyRazorpaySignature } from "@/lib/auth";
import { jsonError } from "@/lib/api-helpers";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const orderId = String(body.order_id || "").trim();
    const gateway = String(body.gateway || "razorpay").trim();
    const razorpayOrderId = String(body.razorpay_order_id || "").trim();
    const razorpayPaymentId = String(body.razorpay_payment_id || "").trim();
    const razorpaySignature = String(body.razorpay_signature || "").trim();
    const upiRef = String(body.upi_ref || "").trim();
    const upiVpa = String(body.upi_vpa || "").trim();

    if (!orderId) return jsonError("order_id is required", 400);

    const order = await dbGet<Record<string, unknown>>("SELECT * FROM orders WHERE id = ?", [orderId]);
    if (!order) return jsonError("Order not found", 404);

    const nowIso = new Date().toISOString();

    if (gateway === "razorpay") {
      if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
        return jsonError("Incomplete Razorpay payment payload", 400);
      }
      const secret = process.env.RAZORPAY_KEY_SECRET || "attips_demo";
      const valid = verifyRazorpaySignature(razorpayOrderId, razorpayPaymentId, razorpaySignature, secret);
      if (!valid) {
        return jsonError("Invalid Razorpay payment signature", 400);
      }

      await dbRun(
        `UPDATE payments
         SET razorpay_payment_id = ?, razorpay_signature = ?, status = 'captured', verified_at = ?
         WHERE order_id = ?`,
        [razorpayPaymentId, razorpaySignature, nowIso, orderId]
      );
    } else if (gateway === "upi") {
      if (!upiRef || upiRef.length < 6) {
        return jsonError("Valid UPI transaction reference (6+ chars) is required", 400);
      }
      if (upiVpa) {
        await dbRun(
          `UPDATE payments
           SET razorpay_payment_id = ?, upi_vpa = ?, status = 'captured', verified_at = ?
           WHERE order_id = ?`,
          [upiRef, upiVpa, nowIso, orderId]
        );
      } else {
        await dbRun(
          `UPDATE payments
           SET razorpay_payment_id = ?, status = 'captured', verified_at = ?
           WHERE order_id = ?`,
          [upiRef, nowIso, orderId]
        );
      }
    } else {
      return jsonError("Unsupported payment verification gateway", 400);
    }

    await dbRun("UPDATE orders SET payment_status = 'paid', updated_at = ? WHERE id = ?", [
      nowIso,
      orderId,
    ]);

    return NextResponse.json({ ok: true, payment_status: "paid" });
  } catch {
    return jsonError("Payment verification error", 500);
  }
}
