"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, ClipboardList, Eye, EyeOff, Package, RefreshCw } from "lucide-react";
import { PortalGate } from "@/components/PortalGate";
import { getExtraRoleTabs, RoleExtraModules } from "@/components/RoleExtraModules";
import { useStore } from "@/context/StoreContext";

interface AssignedOrder {
  id: string;
  order_number: string;
  customer_name: string;
  delivery_instructions: string | null;
  order_status: string;
  created_at: string;
  items: Array<{ product_name: string; unit: string; quantity: number }>;
}

interface InvItem {
  product_id: string;
  name: string;
  unit: string;
  category_name: string;
  is_active: boolean | number;
  quantity_available: number;
  reorder_level: number;
  warehouse_aisle: string;
}

function EmployeeWorkspace() {
  const { showToast, hasPermission, refreshUser, refreshStorefront } = useStore();
  const [tab, setTab] = useState<string>("tasks");
  const [orders, setOrders] = useState<AssignedOrder[]>([]);
  const [inventory, setInventory] = useState<InvItem[]>([]);
  const [stockDraft, setStockDraft] = useState<Record<string, number>>({});
  const [refreshTick, setRefreshTick] = useState(0);

  const canViewOrders = hasPermission("orders", "view");
  const canEditOrders = hasPermission("orders", "edit");
  const canViewInv = hasPermission("inventory", "view");
  const canEditInv = hasPermission("inventory", "edit");

  const loadData = useCallback(async () => {
    await refreshUser();
    setRefreshTick((t) => t + 1);
    const [oRes, iRes] = await Promise.all([
      canViewOrders ? fetch("/api/orders", { cache: "no-store" }) : Promise.resolve(null),
      canViewInv ? fetch("/api/inventory", { cache: "no-store" }) : Promise.resolve(null),
    ]);
    if (oRes?.ok) {
      const od = await oRes.json();
      setOrders(od.orders || []);
    }
    if (iRes?.ok) {
      const id = await iRes.json();
      const list = id.inventory || [];
      setInventory(list);
      const drafts: Record<string, number> = {};
      for (const item of list) drafts[item.product_id] = item.quantity_available;
      setStockDraft(drafts);
    }
  }, [canViewInv, canViewOrders, refreshUser]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const updatePrepStatus = async (orderId: string, status: "preparing" | "ready_for_pickup") => {
    const res = await fetch(`/api/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ order_status: status }),
    });
    if (res.ok) {
      showToast(`Order marked as ${status.replace(/_/g, " ")}`);
      loadData();
    } else {
      const d = await res.json();
      showToast(d.error || "Update failed");
    }
  };

  const saveStock = async (productId: string) => {
    const res = await fetch("/api/inventory", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ product_id: productId, quantity_available: stockDraft[productId] }),
    });
    if (res.ok) {
      showToast("Stock quantity updated");
      loadData();
      refreshStorefront(true);
    } else {
      showToast((await res.json()).error || "Stock update failed");
    }
  };

  const toggleHideStock = async (productId: string, currentlyActive: boolean) => {
    const res = await fetch("/api/inventory", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ product_id: productId, is_active: !currentlyActive }),
    });
    if (res.ok) {
      showToast(currentlyActive ? "Stock hidden from store" : "Product is now public");
      loadData();
      refreshStorefront(true);
    } else {
      showToast((await res.json()).error || "Visibility update failed");
    }
  };

  const activeTasks = orders.filter((o) =>
    ["approved", "preparing", "pending"].includes(o.order_status)
  );
  const completedHistory = orders.filter((o) =>
    ["ready_for_pickup", "out_for_delivery", "delivered"].includes(o.order_status)
  );

  const extraTabs = getExtraRoleTabs(hasPermission, ["orders", "inventory"]);
  const baseTabs = [
    ...(canViewOrders ? [{ id: "tasks", label: `Assigned Orders (${activeTasks.length})` }] : []),
    ...(canViewInv ? [{ id: "inventory", label: `Stock & Availability (${inventory.length})` }] : []),
    ...(canViewOrders ? [{ id: "history", label: `Work History (${completedHistory.length})` }] : []),
  ];
  const availableTabs = [...baseTabs, ...extraTabs];

  useEffect(() => {
    if (availableTabs.length > 0 && !availableTabs.some((t) => t.id === tab)) {
      setTab(availableTabs[0].id);
    }
  }, [availableTabs, tab]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {availableTabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-full text-xs font-bold cursor-pointer ${
                tab === t.id
                  ? "bg-[#3B006B] text-[#FFFFFF]"
                  : "bg-white border border-[#E5E8F0] text-[#1A1D21]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <button
          onClick={loadData}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-[#E5E8F0] text-xs font-semibold cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      {availableTabs.length === 0 && (
        <div className="p-10 rounded-3xl bg-white border border-[#E5E8F0] text-center text-sm text-[#64748B]">
          No modules are currently enabled for your role in the Role Permissions Matrix.
        </div>
      )}

      {tab === "tasks" && (
        <div className="grid md:grid-cols-2 gap-5">
          {activeTasks.length === 0 ? (
            <div className="md:col-span-2 p-10 rounded-3xl bg-[#FFFFFF] border border-[#E5E8F0] text-center space-y-2">
              <ClipboardList className="w-8 h-8 text-[#3B006B] mx-auto" />
              <p className="text-sm text-[#64748B]">No pending preparation tasks assigned right now.</p>
            </div>
          ) : (
            activeTasks.map((ord) => (
              <div key={ord.id} className="bg-[#FFFFFF] border border-[#E5E8F0] rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-bold text-lg text-[#3B006B]">{ord.order_number}</div>
                    <div className="text-xs text-[#64748B]">Customer: {ord.customer_name}</div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-[#F4F6FB] border border-[#0C831F] text-[11px] font-bold uppercase text-[#3B006B]">
                    {ord.order_status.replace(/_/g, " ")}
                  </span>
                </div>

                {ord.delivery_instructions && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                    <strong>Note:</strong> {ord.delivery_instructions}
                  </div>
                )}

                <div className="space-y-1.5 border-t border-[#E5E8F0] pt-3">
                  {ord.items.map((it, idx) => (
                    <div key={idx} className="flex justify-between text-xs font-medium">
                      <span>{it.product_name}</span>
                      <span className="text-[#3B006B] font-bold">
                        {it.quantity} × {it.unit}
                      </span>
                    </div>
                  ))}
                </div>

                {canEditOrders && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    <button
                      onClick={() => updatePrepStatus(ord.id, "preparing")}
                      className="px-4 py-2 rounded-full bg-[#0C831F] text-white text-xs font-bold cursor-pointer"
                    >
                      Mark Preparing
                    </button>
                    <button
                      onClick={() => updatePrepStatus(ord.id, "ready_for_pickup")}
                      className="px-4 py-2 rounded-full bg-[#3B006B] text-[#FFFFFF] text-xs font-bold cursor-pointer"
                    >
                      Mark Ready for Pickup
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === "inventory" && (
        <div className="bg-[#FFFFFF] border border-[#E5E8F0] rounded-3xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F4F6FB] text-[#3B006B] uppercase tracking-wider">
              <tr>
                <th className="p-4">Product</th>
                <th className="p-4">Department</th>
                <th className="p-4">Store Visibility</th>
                <th className="p-4">Available Qty</th>
                {canEditInv && <th className="p-4">Action</th>}
              </tr>
            </thead>
            <tbody>
              {inventory.map((item) => {
                const isPublic = Boolean(item.is_active);
                return (
                  <tr key={item.product_id} className="border-t border-[#E5E8F0]">
                    <td className="p-4 font-semibold text-[#1A1D21]">
                      {item.name} <span className="text-[#64748B]">({item.unit})</span>
                    </td>
                    <td className="p-4">{item.category_name}</td>
                    <td className="p-4">
                      <button
                        disabled={!canEditInv}
                        onClick={() => toggleHideStock(item.product_id, isPublic)}
                        className={`inline-flex items-center gap-1 px-3 py-1 rounded-full font-bold ${
                          isPublic ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                        } ${canEditInv ? "cursor-pointer" : "opacity-50"}`}
                      >
                        {isPublic ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                        <span>{isPublic ? "Public • Click to Hide" : "Hidden • Click to Go Public"}</span>
                      </button>
                    </td>
                    <td className="p-4">
                      <input
                        type="number"
                        min={0}
                        disabled={!canEditInv}
                        value={stockDraft[item.product_id] ?? item.quantity_available}
                        onChange={(e) =>
                          setStockDraft((p) => ({ ...p, [item.product_id]: Number(e.target.value) }))
                        }
                        className="w-24 px-2.5 py-1.5 rounded-lg border border-[#E5E8F0] bg-white disabled:opacity-50"
                      />
                    </td>
                    {canEditInv && (
                      <td className="p-4">
                        <button
                          onClick={() => saveStock(item.product_id)}
                          className="px-3.5 py-1.5 rounded-full bg-[#3B006B] text-[#FFFFFF] font-semibold cursor-pointer"
                        >
                          Update Stock
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {tab === "history" && (
        <div className="space-y-3">
          {completedHistory.map((ord) => (
            <div
              key={ord.id}
              className="bg-[#FFFFFF] border border-[#E5E8F0] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                <div>
                  <div className="font-bold text-sm text-[#3B006B]">{ord.order_number}</div>
                  <div className="text-xs text-[#64748B]">
                    {ord.items.map((i) => `${i.product_name} ×${i.quantity}`).join(", ")}
                  </div>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold uppercase">
                {ord.order_status.replace(/_/g, " ")}
              </span>
            </div>
          ))}
          {completedHistory.length === 0 && (
            <div className="p-8 text-center text-sm text-[#64748B]">
              <Package className="w-6 h-6 mx-auto mb-2" />
              No completed packing history yet.
            </div>
          )}
        </div>
      )}

      <RoleExtraModules activeTab={tab} refreshSignal={refreshTick} />
    </div>
  );
}

export default function EmployeePage() {
  return (
    <PortalGate
      allowedRoles={["employee", "admin"]}
      title="Employee Fulfillment Dashboard"
      subtitle="Order preparation, packing status, and warehouse stock verification"
    >
      {() => <EmployeeWorkspace />}
    </PortalGate>
  );
}
