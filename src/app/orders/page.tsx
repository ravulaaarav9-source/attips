"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, Heart, HelpCircle, MessageCircle, Package, Printer, RotateCcw, Search, Truck, XCircle } from "lucide-react";
import { useStore } from "@/context/StoreContext";

interface OrderItemRow {
  product_name: string;
  unit: string;
  unit_price: number;
  quantity: number;
  line_total: number;
}

interface OrderRecord {
  id: string;
  order_number: string;
  customer_name: string;
  delivery_address: string;
  total_amount: number;
  order_status: string;
  assigned_delivery_name?: string | null;
  created_at: string;
  items: OrderItemRow[];
}

const STEPS = [
  { key: "pending", label: "Placed" },
  { key: "approved", label: "Approved" },
  { key: "preparing", label: "Packing" },
  { key: "ready_for_pickup", label: "Ready" },
  { key: "out_for_delivery", label: "On the Way" },
  { key: "delivered", label: "Delivered" },
];

function OrderTimeline({ status }: { status: string }) {
  if (status === "cancelled") {
    return (
      <div className="px-3 py-1.5 rounded-lg bg-red-100 text-red-700 text-xs font-extrabold inline-block">
        Order Cancelled
      </div>
    );
  }
  const activeIdx = Math.max(
    0,
    STEPS.findIndex((s) => s.key === status)
  );
  return (
    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-2">
      {STEPS.map((s, idx) => {
        const done = idx <= activeIdx;
        return (
          <div key={s.key} className="space-y-1">
            <div className={`h-1.5 rounded-full ${done ? "bg-[#0C831F]" : "bg-[#E5E8F0]"}`} />
            <div
              className={`text-[11px] font-bold flex items-center gap-1 ${
                done ? "text-[#0C831F]" : "text-[#94A3B8]"
              }`}
            >
              {done && <CheckCircle2 className="w-3 h-3 shrink-0" />}
              <span>{s.label}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function OrdersContent() {
  const searchParams = useSearchParams();
  const { user, settings, products, wishlist, toggleWishlist, addToCart, waLink, showToast } = useStore();

  const [trackNumber, setTrackNumber] = useState(searchParams.get("track") || "");
  const [trackPhone, setTrackPhone] = useState("");
  const [trackedOrder, setTrackedOrder] = useState<OrderRecord | null>(null);
  const [myOrders, setMyOrders] = useState<OrderRecord[]>([]);
  const [loadingMy, setLoadingMy] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [compForm, setCompForm] = useState({
    customer_name: "",
    customer_phone: "",
    order_number: "",
    category: "order_issue",
    message: "",
  });
  const [compSending, setCompSending] = useState(false);
  const [myComplaints, setMyComplaints] = useState<any[]>([]);

  const runTrack = async (num: string, phone?: string) => {
    if (!num.trim()) return;
    const params = new URLSearchParams({ orderNumber: num.trim() });
    if (phone?.trim()) params.set("phone", phone.trim());
    const res = await fetch(`/api/orders/track?${params.toString()}`, { cache: "no-store" });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Order not found");
      setTrackedOrder(null);
      return;
    }
    setTrackedOrder(data.order);
  };

  useEffect(() => {
    const initial = searchParams.get("track");
    if (initial) runTrack(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  useEffect(() => {
    if (!user) {
      setMyOrders([]);
      setMyComplaints([]);
      return;
    }
    setCompForm((p) => ({
      ...p,
      customer_name: p.customer_name || user.full_name || "",
      customer_phone: p.customer_phone || user.phone || "",
    }));
    setLoadingMy(true);
    fetch("/api/orders", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { orders: [] }))
      .then((d) => setMyOrders(d.orders || []))
      .finally(() => setLoadingMy(false));
    fetch("/api/complaints", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { complaints: [] }))
      .then((d) => setMyComplaints(d.complaints || []))
      .catch(() => {});
  }, [user]);

  const handleReorder = (ord: OrderRecord) => {
    let addedCount = 0;
    for (const item of ord.items || []) {
      const match = products.find((p) => p.name.toLowerCase() === item.product_name.toLowerCase());
      if (match && match.quantity_available > 0) {
        addToCart(match, Math.max(1, Number(item.quantity) || 1));
        addedCount++;
      }
    }
    if (addedCount > 0) {
      showToast(`Added ${addedCount} available item(s) to cart`);
    } else {
      showToast("Items from this order are currently unavailable — ask on WhatsApp");
    }
  };

  const handleCancelOrder = async (orderId: string, orderNumber: string) => {
    setCancellingId(orderId);
    const res = await fetch(`/api/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ order_status: "cancelled", cancel_reason: "Cancelled by customer" }),
    });
    setCancellingId(null);
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      showToast(d.error || "Unable to cancel order");
      return;
    }
    showToast(`Order ${orderNumber} cancelled`);
    setMyOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, order_status: "cancelled" } : o)));
  };

  const printInvoice = (ord: OrderRecord) => {
    const win = window.open("", "_blank", "width=760,height=900");
    if (!win) return;
    const rows = (ord.items || [])
      .map(
        (it) =>
          `<tr><td style="padding:8px;border-bottom:1px solid #e5e8f0">${it.product_name} (${it.unit})</td><td style="padding:8px;border-bottom:1px solid #e5e8f0;text-align:center">${it.quantity}</td><td style="padding:8px;border-bottom:1px solid #e5e8f0;text-align:right">₹${it.unit_price}</td><td style="padding:8px;border-bottom:1px solid #e5e8f0;text-align:right">₹${it.line_total}</td></tr>`
      )
      .join("");
    win.document.write(
      `<!doctype html><html><head><title>Invoice ${ord.order_number}</title></head><body style="font-family:Arial,sans-serif;padding:28px;color:#132238"><div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #132238;padding-bottom:14px"><div><h1 style="margin:0;text-transform:lowercase">${settings.store_name || "attips"}</h1><div style="font-size:12px;color:#64748B">${settings.tagline}</div></div><div style="text-align:right;font-size:12px"><strong>INVOICE</strong><br/>Order: ${ord.order_number}<br/>Date: ${ord.created_at}</div></div><p style="font-size:13px;margin:16px 0"><strong>Customer:</strong> ${ord.customer_name}<br/><strong>Address:</strong> ${ord.delivery_address}</p><table style="width:100%;border-collapse:collapse;font-size:13px"><thead><tr style="background:#f3f5f9"><th style="padding:8px;text-align:left">Item</th><th style="padding:8px">Qty</th><th style="padding:8px;text-align:right">Rate</th><th style="padding:8px;text-align:right">Amount</th></tr></thead><tbody>${rows}</tbody></table><div style="text-align:right;margin-top:16px;font-size:18px;font-weight:bold">Total: ₹${ord.total_amount}</div><p style="font-size:11px;color:#64748B;margin-top:24px">WhatsApp Support: ${settings.whatsapp_display || "+91 7780339449"} / ${settings.secondary_phone || "+91 7780339559"} • ${settings.store_email} • ${settings.store_address || "Ground Floor, Bus Stand Rd, Usha Bala Nagar, Nuzividu, Andhra Pradesh 521201"}</p><script>window.print();</script></body></html>`
    );
    win.document.close();
  };

  const handleSubmitComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    setCompSending(true);
    const res = await fetch("/api/complaints", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(compForm),
    });
    setCompSending(false);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(data.error || "Could not submit request");
      return;
    }
    showToast("Support ticket submitted — our team will contact you shortly");
    setCompForm((p) => ({ ...p, order_number: "", message: "" }));
    if (user) {
      const r = await fetch("/api/complaints", { cache: "no-store" });
      if (r.ok) setMyComplaints((await r.json()).complaints || []);
    }
  };

  const wishlistProducts = products.filter((p) => wishlist.includes(p.id));

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-[#1A1D21]">Track Your Order</h1>
        <p className="text-xs sm:text-sm text-[#64748B]">Real-time updates from packing to doorstep delivery</p>
      </div>

      <div className="bg-white border border-[#E5E8F0] rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-[#3B006B]">
          <Truck className="w-5 h-5" />
          <h2 className="text-lg font-extrabold">Live Order Tracker</h2>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runTrack(trackNumber, trackPhone);
          }}
          className="grid sm:grid-cols-12 gap-3"
        >
          <input
            value={trackNumber}
            onChange={(e) => setTrackNumber(e.target.value)}
            placeholder="Order Number (e.g. ATP-2026-1002)"
            className="sm:col-span-6 px-4 py-2.5 rounded-xl bg-[#F4F6FB] border border-[#E5E8F0] text-sm"
          />
          <input
            value={trackPhone}
            onChange={(e) => setTrackPhone(e.target.value)}
            placeholder="Last 4 digits of phone (optional)"
            className="sm:col-span-4 px-4 py-2.5 rounded-xl bg-[#F4F6FB] border border-[#E5E8F0] text-sm"
          />
          <button
            type="submit"
            className="sm:col-span-2 py-2.5 px-4 rounded-xl bg-[#3B006B] text-white text-sm font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Search className="w-4 h-4" />
            <span>Track</span>
          </button>
        </form>

        {trackedOrder && (
          <div className="p-5 rounded-2xl bg-[#F4F6FB] border border-[#E5E8F0] space-y-4 animate-fade-slide">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs text-[#64748B]">Order ID</div>
                <div className="text-xl font-black text-[#3B006B]">{trackedOrder.order_number}</div>
              </div>
              <div className="text-lg font-black text-[#1A1D21]">₹{trackedOrder.total_amount}</div>
            </div>

            <OrderTimeline status={trackedOrder.order_status} />

            <div className="text-xs text-[#475569] flex flex-wrap justify-between gap-2 pt-2 border-t border-[#E5E8F0]">
              <span>Address: {trackedOrder.delivery_address}</span>
              {trackedOrder.assigned_delivery_name && (
                <span className="font-bold text-[#0C831F]">Rider: {trackedOrder.assigned_delivery_name}</span>
              )}
            </div>

            <div className="space-y-1 text-xs">
              {trackedOrder.items.map((it, idx) => (
                <div key={idx} className="flex justify-between">
                  <span>{it.product_name} ({it.unit}) × {it.quantity}</span>
                  <span className="font-bold">₹{it.line_total}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-black text-[#1A1D21]">My Order History</h2>
        {!user ? (
          <div className="p-6 rounded-2xl bg-white border border-[#E5E8F0] flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-extrabold text-[#1A1D21]">Sign in to view past orders</h3>
              <p className="text-xs text-[#64748B]">Track deliveries and view order history in one place.</p>
            </div>
            <Link href="/login" className="px-5 py-2.5 rounded-xl bg-[#3B006B] text-white text-xs font-extrabold">
              Sign In
            </Link>
          </div>
        ) : loadingMy ? (
          <p className="text-sm text-[#64748B]">Loading orders...</p>
        ) : myOrders.length === 0 ? (
          <div className="p-8 rounded-2xl bg-white border border-[#E5E8F0] text-center space-y-2">
            <Package className="w-8 h-8 text-[#3B006B] mx-auto" />
            <p className="text-sm text-[#64748B]">No orders placed yet.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {myOrders.map((ord) => (
              <div key={ord.id} className="bg-white border border-[#E5E8F0] rounded-2xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-extrabold text-[#3B006B]">{ord.order_number}</div>
                    <div className="text-xs text-[#64748B]">{ord.created_at}</div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-extrabold text-[#1A1D21]">₹{ord.total_amount}</span>
                    <button
                      type="button"
                      onClick={() => handleReorder(ord)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#F3E8FF] text-[#3B006B] text-xs font-extrabold cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reorder</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => printInvoice(ord)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#F4F6FB] border border-[#E5E8F0] text-[#1A1D21] text-xs font-extrabold cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Bill</span>
                    </button>
                    {(ord.order_status === "pending" || ord.order_status === "approved") && (
                      <button
                        type="button"
                        disabled={cancellingId === ord.id}
                        onClick={() => handleCancelOrder(ord.id, ord.order_number)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-red-50 text-red-700 text-xs font-extrabold cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Cancel</span>
                      </button>
                    )}
                    <a
                      href={waLink(`Hello attips! Checking status of order ${ord.order_number}.`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#25D366] text-white text-xs font-extrabold"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  </div>
                </div>
                <OrderTimeline status={ord.order_status} />
                <div className="text-xs text-[#64748B] border-t border-[#E5E8F0] pt-2">
                  {ord.items.map((it) => `${it.product_name} ×${it.quantity}`).join(" • ")}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Saved Wishlist */}
      <div id="wishlist" className="bg-white border border-[#E5E8F0] rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[#FF3269]">
            <Heart className="w-5 h-5 fill-[#FF3269]" />
            <h2 className="text-lg font-extrabold text-[#1A1D21]">My Wishlist ({wishlistProducts.length})</h2>
          </div>
          <Link href="/products" className="text-xs font-extrabold text-[#3B006B] hover:underline">
            Browse Products →
          </Link>
        </div>
        {wishlistProducts.length === 0 ? (
          <p className="text-xs text-[#64748B]">Tap the heart icon on any product card to save favourites for fast ordering.</p>
        ) : (
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
            {wishlistProducts.map((item) => (
              <div key={item.id} className="p-3 rounded-xl bg-[#F4F6FB] border border-[#E5E8F0] flex items-center gap-3">
                <img src={item.image_url} alt={item.name} className="w-12 h-12 rounded-lg object-cover shrink-0" />
                <div className="flex-1 min-w-0">
                  <Link href={`/product/${item.slug}`} className="font-bold text-xs text-[#1A1D21] hover:underline block truncate">
                    {item.name}
                  </Link>
                  <div className="text-[11px] text-[#0C831F] font-extrabold">₹{item.price} • {item.unit}</div>
                </div>
                <button
                  type="button"
                  onClick={() => addToCart(item, 1)}
                  className="px-2.5 py-1.5 rounded-lg bg-[#0C831F] text-white text-[11px] font-extrabold cursor-pointer"
                >
                  Add
                </button>
                <button
                  type="button"
                  onClick={() => toggleWishlist(item.id, item.name)}
                  className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                  title="Remove"
                >
                  <XCircle className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Customer Requests / Support Ticket */}
      <div className="bg-white border border-[#E5E8F0] rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-[#3B006B]">
          <HelpCircle className="w-5 h-5" />
          <h2 className="text-lg font-extrabold">Customer Support & Requests</h2>
        </div>
        <form onSubmit={handleSubmitComplaint} className="grid sm:grid-cols-4 gap-3">
          <input
            required
            value={compForm.customer_name}
            onChange={(e) => setCompForm((p) => ({ ...p, customer_name: e.target.value }))}
            placeholder="Your Name *"
            className="px-3.5 py-2.5 rounded-xl bg-[#F4F6FB] border border-[#E5E8F0] text-sm"
          />
          <input
            required
            value={compForm.customer_phone}
            onChange={(e) => setCompForm((p) => ({ ...p, customer_phone: e.target.value }))}
            placeholder="Phone Number *"
            className="px-3.5 py-2.5 rounded-xl bg-[#F4F6FB] border border-[#E5E8F0] text-sm"
          />
          <input
            value={compForm.order_number}
            onChange={(e) => setCompForm((p) => ({ ...p, order_number: e.target.value }))}
            placeholder="Order # (optional)"
            className="px-3.5 py-2.5 rounded-xl bg-[#F4F6FB] border border-[#E5E8F0] text-sm"
          />
          <select
            value={compForm.category}
            onChange={(e) => setCompForm((p) => ({ ...p, category: e.target.value }))}
            className="px-3.5 py-2.5 rounded-xl bg-[#F4F6FB] border border-[#E5E8F0] text-sm font-semibold"
          >
            <option value="order_issue">Order Issue</option>
            <option value="product_quality">Product Quality / Freshness</option>
            <option value="product_request">Request New Product</option>
            <option value="delivery_feedback">Delivery Feedback</option>
          </select>
          <textarea
            required
            rows={2}
            value={compForm.message}
            onChange={(e) => setCompForm((p) => ({ ...p, message: e.target.value }))}
            placeholder="Describe your request, missing item, or product suggestion..."
            className="sm:col-span-3 px-3.5 py-2.5 rounded-xl bg-[#F4F6FB] border border-[#E5E8F0] text-sm"
          />
          <button
            type="submit"
            disabled={compSending}
            className="py-2.5 px-4 rounded-xl bg-[#3B006B] text-white text-sm font-extrabold cursor-pointer disabled:opacity-50"
          >
            {compSending ? "Sending..." : "Submit Request"}
          </button>
        </form>

        {myComplaints.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-[#E5E8F0]">
            <div className="text-xs font-extrabold text-[#64748B] uppercase">Recent Tickets</div>
            {myComplaints.map((c: any) => (
              <div key={c.id} className="p-3 rounded-xl bg-[#F4F6FB] text-xs flex flex-wrap justify-between gap-2">
                <div>
                  <span className="font-bold text-[#1A1D21]">{c.category}</span>
                  {c.order_number && <span className="ml-2 text-[#3B006B]">({c.order_number})</span>}
                  <p className="text-[#475569] mt-0.5">{c.message}</p>
                  {c.resolution_notes && (
                    <p className="text-[#0C831F] font-semibold mt-1">Reply: {c.resolution_notes}</p>
                  )}
                </div>
                <span className="px-2.5 py-1 h-fit rounded-full bg-white border border-[#E5E8F0] font-extrabold uppercase text-[10px]">
                  {c.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function OrdersPage() {
  return (
    <Suspense fallback={<div className="max-w-6xl mx-auto px-6 py-12">Loading orders...</div>}>
      <OrdersContent />
    </Suspense>
  );
}
