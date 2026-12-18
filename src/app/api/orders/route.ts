import { NextRequest, NextResponse } from "next/server";
import { asBool, asNum, dbAll, dbRun, dbTransaction, uid, type SqlValue } from "@/lib/db-adapter";
import { getSessionUser, signRazorpayPayload } from "@/lib/auth";
import { checkRolePermission, getStoreSettingsMap, jsonError, requireUser } from "@/lib/api-helpers";
import { buildWhatsAppLink, dispatchWhatsAppCloudMessage, formatWhatsAppDigits } from "@/lib/whatsapp";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function GET(req: NextRequest) {
  const auth = await requireUser();
  if (auth.error) return auth.error;

  const statusFilter = req.nextUrl.searchParams.get("status");
  const { user } = auth;

  const conditions: string[] = [];
  const params: SqlValue[] = [];

  if (user.role === "customer") {
    conditions.push("(o.user_id = ? OR o.customer_phone = ?)");
    params.push(user.id, user.phone || "");
  } else if (user.role === "employee") {
    if (!(await checkRolePermission("employee", "orders", "view"))) {
      return jsonError("Permission denied: Employee order access disabled", 403);
    }
    conditions.push("(o.assigned_employee_id = ? OR o.assigned_employee_id IS NULL)");
    params.push(user.id);
  } else if (user.role === "delivery") {
    const canDel = await checkRolePermission("delivery", "deliveries", "view");
    const canOrd = await checkRolePermission("delivery", "orders", "view");
    if (!canDel && !canOrd) {
      return jsonError("Permission denied: Delivery access disabled", 403);
    }
    conditions.push("o.assigned_delivery_id = ?");
    params.push(user.id);
  } else if (!(await checkRolePermission(user.role, "orders", "view"))) {
    return jsonError(`Permission denied: ${user.role.toUpperCase()} lacks view permission on orders`, 403);
  }

  if (statusFilter && statusFilter !== "all") {
    conditions.push("o.order_status = ?");
    params.push(statusFilter);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const orders = await dbAll<Record<string, unknown>>(
    `SELECT o.*,
            eu.full_name as assigned_employee_name,
            du.full_name as assigned_delivery_name,
            du.phone as assigned_delivery_phone,
            da.status as delivery_assignment_status,
            da.accepted_at, da.picked_up_at, da.out_for_delivery_at, da.delivered_at, da.proof_notes
     FROM orders o
     LEFT JOIN users eu ON eu.id = o.assigned_employee_id
     LEFT JOIN users du ON du.id = o.assigned_delivery_id
     LEFT JOIN delivery_assignments da ON da.order_id = o.id
     ${where}
     ORDER BY o.created_at DESC`,
    params
  );

  const enriched = await Promise.all(
    orders.map(async (order) => ({
      ...order,
      items: await dbAll("SELECT * FROM order_items WHERE order_id = ?", [String(order.id)]),
    }))
  );

  return NextResponse.json({ orders: enriched });
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const limit = checkRateLimit(`order_create:${ip}`, 25, 10 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many orders placed recently. Please wait a moment." },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
      );
    }

    const body = await req.json();
    const customerName = String(body.customer_name || "").trim();
    const customerPhone = String(body.customer_phone || "").trim();
    const deliveryAddress = String(body.delivery_address || "").trim();
    const deliveryInstructions = String(body.delivery_instructions || "").trim();
    const deliverySlot = String(body.delivery_slot || "").trim() || null;
    const orderSource = String(body.order_source || "website").trim();
    const paymentMethod = "cod";
    const promoCode = String(body.promo_code || "").trim().toUpperCase();
    const upiVpa = "";
    const deliveryLat = body.delivery_lat ? Number(body.delivery_lat) : 17.4326;
    const deliveryLng = body.delivery_lng ? Number(body.delivery_lng) : 78.4071;
    const itemsInput = Array.isArray(body.items) ? body.items : [];

    if (!customerName || !customerPhone || !deliveryAddress) {
      return jsonError("Customer name, phone number, and delivery address are required", 400);
    }
    if (itemsInput.length === 0) {
      return jsonError("Your cart is empty", 400);
    }

    const session = await getSessionUser();
    const settings = await getStoreSettingsMap();
    const minOrderAmt = Number(settings.min_order_amount ?? 0);

    const deliveryCharge = Number(settings.delivery_charge ?? 40);
    const nowIso = new Date().toISOString();

    let txResult: {
      orderId: string;
      orderNumber: string;
      subtotal: number;
      discountAmount: number;
      totalAmount: number;
      paymentStatus: string;
      rzpOrderId: string | null;
      validatedItems: Array<{
        productId: string;
        name: string;
        unit: string;
        price: number;
        quantity: number;
        lineTotal: number;
      }>;
    };

    try {
      txResult = await dbTransaction(async (tx) => {
        let subtotal = 0;
        const validatedItems: Array<{
          productId: string;
          name: string;
          unit: string;
          price: number;
          quantity: number;
          lineTotal: number;
        }> = [];

        for (const rawItem of itemsInput) {
          const productId = String(rawItem.product_id || "");
          const qty = Math.floor(Number(rawItem.quantity || 0));
          if (!productId || qty <= 0) {
            throw new Error("Invalid cart item quantity");
          }
          const prod = await tx.get<{
            id: string;
            name: string;
            unit: string;
            price: number | string;
            is_active: number | boolean;
            qty_avail: number | string;
          }>(
            `SELECT p.id, p.name, p.unit, p.price, p.is_active, COALESCE(i.quantity_available, 0) as qty_avail
             FROM products p
             LEFT JOIN inventory i ON i.product_id = p.id
             WHERE p.id = ?`,
            [productId]
          );

          if (!prod || !asBool(prod.is_active)) {
            throw new Error("One or more products are no longer available");
          }
          const qtyAvail = asNum(prod.qty_avail);
          const unitPrice = asNum(prod.price);
          if (qtyAvail < qty) {
            throw new Error(`Insufficient stock for ${prod.name} (Available: ${qtyAvail})`);
          }

          const lineTotal = Number((unitPrice * qty).toFixed(2));
          subtotal += lineTotal;
          validatedItems.push({
            productId: prod.id,
            name: prod.name,
            unit: prod.unit,
            price: unitPrice,
            quantity: qty,
            lineTotal,
          });

          await tx.run(
            "UPDATE inventory SET quantity_available = quantity_available - ?, updated_at = ? WHERE product_id = ?",
            [qty, nowIso, prod.id]
          );
        }

        let discountAmount = 0;
        let appliedPromo: string | null = null;
        if (promoCode) {
          const offer = await tx.get<{
            code: string;
            discount_type: "percent" | "flat";
            discount_value: number | string;
            min_order_amount: number | string;
          }>("SELECT * FROM offers WHERE upper(code) = ? AND is_active = TRUE", [promoCode]);
          if (offer && subtotal >= asNum(offer.min_order_amount)) {
            appliedPromo = offer.code;
            const dVal = asNum(offer.discount_value);
            discountAmount =
              offer.discount_type === "percent"
                ? Number(((subtotal * dVal) / 100).toFixed(2))
                : Math.min(subtotal, dVal);
          }
        }

        const totalAmount = Number(Math.max(0, subtotal - discountAmount + deliveryCharge).toFixed(2));
        if (minOrderAmt > 0 && subtotal < minOrderAmt) {
          throw new Error(`Minimum order amount is ₹${minOrderAmt}`);
        }

        const digits = customerPhone.replace(/\D/g, "");
        const last10 = digits.length >= 10 ? digits.slice(-10) : digits;
        const customerRecord = await tx.get<{ id: string; is_blocked: boolean | number; user_id: string | null }>(
          `SELECT id, is_blocked, user_id FROM customers
           WHERE REPLACE(REPLACE(REPLACE(REPLACE(COALESCE(phone, ''), ' ', ''), '-', ''), '+', ''), '(', '') LIKE ?
           LIMIT 1`,
          [`%${last10 || customerPhone}`]
        );
        if (customerRecord && asBool(customerRecord.is_blocked)) {
          throw new Error("This customer account is blocked. Please contact support.");
        }

        const customerId = customerRecord?.id || uid();
        if (!customerRecord) {
          await tx.run(
            `INSERT INTO customers (id, user_id, name, phone, default_address, latitude, longitude, total_orders)
             VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
            [customerId, session?.id || null, customerName, customerPhone, deliveryAddress, deliveryLat, deliveryLng]
          );
        } else {
          await tx.run(
            "UPDATE customers SET total_orders = total_orders + 1, default_address = ? WHERE id = ?",
            [deliveryAddress, customerId]
          );
        }

        const orderId = uid();
        const orderNumber = `ATP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
        const paymentStatus = "pending";

        await tx.run(
          `INSERT INTO orders (
            id, order_number, customer_id, user_id, customer_name, customer_phone,
            delivery_address, delivery_lat, delivery_lng, delivery_instructions, delivery_slot, order_source,
            subtotal, delivery_charge, discount_amount, total_amount, promo_code,
            payment_method, payment_status, order_status, whatsapp_notified
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', TRUE)`,
          [
            orderId,
            orderNumber,
            customerId,
            session?.id || null,
            customerName,
            customerPhone,
            deliveryAddress,
            deliveryLat,
            deliveryLng,
            deliveryInstructions || null,
            deliverySlot,
            orderSource,
            subtotal,
            deliveryCharge,
            discountAmount,
            totalAmount,
            appliedPromo,
            paymentMethod,
            paymentStatus,
          ]
        );

        for (const item of validatedItems) {
          await tx.run(
            `INSERT INTO order_items (id, order_id, product_id, product_name, unit, unit_price, quantity, line_total)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [uid(), orderId, item.productId, item.name, item.unit, item.price, item.quantity, item.lineTotal]
          );
        }

        const rzpOrderId = null;

        await tx.run(
          `INSERT INTO payments (id, order_id, gateway, razorpay_order_id, upi_vpa, amount, status)
           VALUES (?, ?, ?, ?, ?, ?, 'created')`,
          [uid(), orderId, paymentMethod, rzpOrderId, upiVpa || null, totalAmount]
        );

        return {
          orderId,
          orderNumber,
          subtotal,
          discountAmount,
          totalAmount,
          paymentStatus,
          rzpOrderId,
          validatedItems,
        };
      });
    } catch (innerErr) {
      return jsonError(
        innerErr instanceof Error ? innerErr.message : "Could not place order",
        400
      );
    }

    const { orderId, orderNumber, subtotal, discountAmount, totalAmount, paymentStatus, rzpOrderId, validatedItems } =
      txResult;

    const waDigits = formatWhatsAppDigits(settings.whatsapp_number);
    const itemSummary = validatedItems
      .map((i) => `• ${i.name} (${i.unit}) x${i.quantity} = ₹${i.lineTotal}`)
      .join("\n");
    const waMessage =
      `Hello ATTIPS! New Order *${orderNumber}*\n` +
      `Customer: ${customerName} (${customerPhone})\n` +
      `Address: ${deliveryAddress}\n` +
      `Items:\n${itemSummary}\n` +
      `Total: ₹${totalAmount} (${paymentMethod.toUpperCase()})\n` +
      `Please confirm my order.`;

    const dispatchResult = await dispatchWhatsAppCloudMessage({
      to: waDigits,
      message: waMessage,
    });

    await dbRun(
      `INSERT INTO whatsapp_logs (id, recipient, context, message, mode, status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        uid(),
        waDigits,
        `order:${orderNumber}`,
        waMessage,
        dispatchResult.mode,
        dispatchResult.dispatched ? "sent" : "failed",
      ]
    );

    const demoSignature = rzpOrderId
      ? signRazorpayPayload(rzpOrderId, `pay_${orderId.slice(0, 10)}`, process.env.RAZORPAY_KEY_SECRET || "attips_demo")
      : null;

    return NextResponse.json(
      {
        order: {
          id: orderId,
          order_number: orderNumber,
          subtotal,
          delivery_charge: deliveryCharge,
          discount_amount: discountAmount,
          total_amount: totalAmount,
          payment_method: paymentMethod,
          payment_status: paymentStatus,
          order_status: "pending",
          items: validatedItems,
        },
        razorpay: rzpOrderId
          ? {
              order_id: rzpOrderId,
              amount_paise: Math.round(totalAmount * 100),
              currency: "INR",
              key_id: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || null,
              demo_signature_hint: process.env.RAZORPAY_KEY_SECRET ? undefined : demoSignature,
            }
          : null,
        upi_deep_link: null,
        whatsapp_url: buildWhatsAppLink(waDigits, waMessage),
      },
      { status: 201 }
    );
  } catch {
    return jsonError("Invalid order request", 400);
  }
}
