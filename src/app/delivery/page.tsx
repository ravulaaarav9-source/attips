"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, MapPin, MessageCircle, Phone, Truck } from "lucide-react";
import { PortalGate } from "@/components/PortalGate";
import { getExtraRoleTabs, RoleExtraModules } from "@/components/RoleExtraModules";
import { StaffPortalShell, type PortalNavItem } from "@/components/StaffPortalShell";
import { useStore, type AuthUser } from "@/context/StoreContext";

interface DeliveryOrder {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  delivery_instructions: string | null;
  total_amount: number;
  order_status: string;
  delivery_assignment_status: string | null;
  items: Array<{ product_name: string; unit: string; quantity: number; line_total: number }>;
}

function DeliveryWorkspace({ user }: { user: AuthUser }) {
  const { showToast, waLink, hasPermission, refreshUser } = useStore();
  const [tab, setTab] = useState<string>("active");
  const [orders, setOrders] = useState<DeliveryOrder[]>([]);
  const [proofNotes, setProofNotes] = useState<Record<string, string>>({});
  const [refreshTick, setRefreshTick] = useState(0);

  const canViewDeliveries = hasPermission("deliveries", "view") || hasPermission("orders", "view");
  const canEditDeliveries = hasPermission("deliveries", "edit") || hasPermission("orders", "edit");

  const loadDeliveries = useCallback(async () => {
    await refreshUser();
    setRefreshTick((t) => t + 1);
    if (!canViewDeliveries) return;
    const res = await fetch("/api/orders", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setOrders(data.orders || []);
    }
  }, [canViewDeliveries, refreshUser]);

  useEffect(() => {
    loadDeliveries();
  }, [loadDeliveries]);

  const updateStage = async (
    orderId: string,
    stage: "accepted" | "picked_up" | "out_for_delivery" | "delivered"
  ) => {
    const res = await fetch(`/api/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        delivery_status: stage,
        proof_notes: proofNotes[orderId] || "",
      }),
    });
    if (res.ok) {
      showToast(`Delivery marked as ${stage.replace(/_/g, " ")}`);
      loadDeliveries();
    } else {
      const d = await res.json();
      showToast(d.error || "Could not update delivery");
    }
  };

  const activeDeliveries = orders.filter((o) => o.order_status !== "delivered" && o.order_status !== "cancelled");
  const historyDeliveries = orders.filter((o) => o.order_status === "delivered");

  const extraTabs = getExtraRoleTabs(hasPermission, ["deliveries", "orders"]);
  const baseTabs: PortalNavItem[] = canViewDeliveries
    ? [
        { id: "active", label: `Assigned Deliveries (${activeDeliveries.length})`, icon: Truck },
        { id: "history", label: `Delivery History (${historyDeliveries.length})`, icon: CheckCircle2 },
      ]
    : [];
  const availableTabs: PortalNavItem[] = [...baseTabs, ...extraTabs];

  useEffect(() => {
    if (availableTabs.length > 0 && !availableTabs.some((t) => t.id === tab)) {
      setTab(availableTabs[0].id);
    }
  }, [availableTabs, tab]);

  return (
    <StaffPortalShell
      user={user}
      portalTitle="Delivery Partner Portal"
      portalSubtitle="Welcome to attips Delivery Hub • Track assigned dispatches, navigate & update delivery status"
      navItems={availableTabs}
      activeTab={tab}
      onSelectTab={setTab}
      onRefresh={loadDeliveries}
    >

      {availableTabs.length === 0 && (
        <div className="p-10 rounded-3xl bg-white border border-[#E5E8F0] text-center text-sm text-[#64748B]">
          No modules are currently enabled for your role in the Role Permissions Matrix.
        </div>
      )}

      {tab === "active" && (
        <div className="grid md:grid-cols-2 gap-4">
          {activeDeliveries.length === 0 ? (
            <div className="md:col-span-2 p-10 rounded-3xl bg-[#FFFFFF] border border-[#E5E8F0] text-center space-y-2">
              <Truck className="w-8 h-8 text-[#3B006B] mx-auto" />
              <p className="text-sm text-[#64748B]">No active deliveries assigned to you right now.</p>
            </div>
          ) : (
            activeDeliveries.map((ord) => {
              const customerWa = `https://wa.me/${ord.customer_phone.replace(/\D/g, "")}?text=${encodeURIComponent(
                `Hello ${ord.customer_name}, I am your ATTIPS delivery partner with order ${ord.order_number}.`
              )}`;
              return (
                <div
                  key={ord.id}
                  className="bg-[#FFFFFF] border border-[#E5E8F0] rounded-2xl p-5 space-y-4 luxury-shadow"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-lg text-[#3B006B]">{ord.order_number}</div>
                      <div className="text-xs text-[#64748B]">
                        {ord.customer_name} •{" "}
                        <a href={`tel:${ord.customer_phone}`} className="underline">
                          {ord.customer_phone}
                        </a>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-base text-[#3B006B]">₹{ord.total_amount}</div>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#F4F6FB] border border-[#0C831F] text-[10px] font-bold uppercase text-[#3B006B]">
                        {(ord.delivery_assignment_status || ord.order_status).replace(/_/g, " ")}
                      </span>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-[#F4F6FB] border border-[#E5E8F0] text-xs space-y-1">
                    <div className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-[#3B006B] shrink-0 mt-0.5" />
                      <span className="font-medium">{ord.delivery_address}</span>
                    </div>
                    {ord.delivery_instructions && (
                      <div className="text-amber-800 pl-6">
                        <strong>Instructions:</strong> {ord.delivery_instructions}
                      </div>
                    )}
                  </div>

                  <div className="text-xs text-[#64748B] space-y-1">
                    {ord.items.map((it, i) => (
                      <div key={i} className="flex justify-between">
                        <span>
                          {it.product_name} ({it.unit}) × {it.quantity}
                        </span>
                        <span>₹{it.line_total}</span>
                      </div>
                    ))}
                  </div>

                  {canEditDeliveries && (
                    <>
                      <input
                        value={proofNotes[ord.id] || ""}
                        onChange={(e) => setProofNotes((p) => ({ ...p, [ord.id]: e.target.value }))}
                        placeholder="Optional delivery note (e.g. Handed to customer at gate)"
                        className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs"
                      />

                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => updateStage(ord.id, "accepted")}
                          className="px-3.5 py-2 rounded-full bg-[#F4F6FB] border border-[#0C831F] text-xs font-bold text-[#3B006B] cursor-pointer"
                        >
                          Accept
                        </button>
                        <button
                          onClick={() => updateStage(ord.id, "picked_up")}
                          className="px-3.5 py-2 rounded-full bg-[#F4F6FB] border border-[#3B006B] text-xs font-bold text-[#3B006B] cursor-pointer"
                        >
                          Picked Up
                        </button>
                        <button
                          onClick={() => updateStage(ord.id, "out_for_delivery")}
                          className="px-3.5 py-2 rounded-full bg-[#0C831F] text-white text-xs font-bold cursor-pointer"
                        >
                          Out for Delivery
                        </button>
                        <button
                          onClick={() => updateStage(ord.id, "delivered")}
                          className="px-3.5 py-2 rounded-full bg-[#3B006B] text-[#FFFFFF] text-xs font-bold cursor-pointer"
                        >
                          Mark Delivered
                        </button>
                      </div>
                    </>
                  )}

                  <div className="flex flex-wrap gap-2 pt-2 border-t border-[#E5E8F0]">
                    <a
                      href={`https://maps.google.com/?q=${encodeURIComponent(ord.delivery_address)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F3E8FF] text-[#3B006B] text-xs font-bold"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      <span>Navigate Maps</span>
                    </a>
                    <a
                      href={customerWa}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#25D366] text-white text-xs font-bold"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp Customer</span>
                    </a>
                    <a
                      href={waLink(`ATTIPS Rider update for ${ord.order_number}: `)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F4F6FB] text-[#3B006B] text-xs font-semibold"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>Hub Support</span>
                    </a>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === "history" && (
        <div className="space-y-3">
          {historyDeliveries.map((ord) => (
            <div
              key={ord.id}
              className="bg-[#FFFFFF] border border-[#E5E8F0] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                <div>
                  <div className="font-bold text-sm text-[#3B006B]">
                    {ord.order_number} • {ord.customer_name}
                  </div>
                  <div className="text-xs text-[#64748B]">{ord.delivery_address}</div>
                </div>
              </div>
              <div className="text-right">
                <div className="font-bold text-sm text-[#3B006B]">₹{ord.total_amount}</div>
                <span className="text-[11px] font-bold text-emerald-700 uppercase">Delivered</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <RoleExtraModules activeTab={tab} refreshSignal={refreshTick} />
    </StaffPortalShell>
  );
}

export default function DeliveryPage() {
  return (
    <PortalGate
      bare
      allowedRoles={["delivery", "admin"]}
      title="Delivery Partner Portal"
      subtitle="Assigned deliveries, WhatsApp customer contact, and delivery status updates"
    >
      {(u) => <DeliveryWorkspace user={u} />}
    </PortalGate>
  );
}
