"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, MessageCircle, Package, Search, Truck } from "lucide-react";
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
  const { user, waLink, showToast } = useStore();

  const [trackNumber, setTrackNumber] = useState(searchParams.get("track") || "");
  const [trackPhone, setTrackPhone] = useState("");
  const [trackedOrder, setTrackedOrder] = useState<OrderRecord | null>(null);
  const [myOrders, setMyOrders] = useState<OrderRecord[]>([]);
  const [loadingMy, setLoadingMy] = useState(false);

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
      return;
    }
    setLoadingMy(true);
    fetch("/api/orders", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { orders: [] }))
      .then((d) => setMyOrders(d.orders || []))
      .finally(() => setLoadingMy(false));
  }, [user]);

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
                  <div className="flex items-center gap-3">
                    <span className="font-extrabold text-[#1A1D21]">₹{ord.total_amount}</span>
                    <a
                      href={waLink(`Hello ATTIPS! Checking status of order ${ord.order_number}.`)}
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
