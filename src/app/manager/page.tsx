"use client";

import { useCallback, useEffect, useState } from "react";
import { BarChart3, Boxes, Car, ClipboardList, Download, Eye, EyeOff, TrendingUp, Users } from "lucide-react";
import { PortalGate } from "@/components/PortalGate";
import { getExtraRoleTabs, RoleExtraModules } from "@/components/RoleExtraModules";
import { StaffPortalShell, type PortalNavItem } from "@/components/StaffPortalShell";
import { useStore, type AuthUser } from "@/context/StoreContext";

interface StaffMember {
  user_id: string;
  full_name: string;
  role: string;
  employee_code: string;
  department: string;
  shift: string;
  vehicle_info: string | null;
  is_available: number;
}

interface ManagerOrder {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  total_amount: number;
  order_status: string;
  assigned_employee_id: string | null;
  assigned_delivery_id: string | null;
  delivery_assignment_status: string | null;
  created_at: string;
  items: Array<{ product_name: string; quantity: number }>;
}

interface ManagerProduct {
  id: string;
  name: string;
  category_name: string;
  price: number;
  unit: string;
  is_active: number;
  quantity_available: number;
}

interface CabRow {
  id: string;
  booking_code: string;
  customer_name: string;
  customer_phone: string;
  pickup_location: string;
  destination: string;
  ride_type: string;
  estimated_fare: number;
  status: string;
  driver_name: string | null;
  driver_phone: string | null;
}

function ManagerWorkspace({ user }: { user: AuthUser }) {
  const { showToast, hasPermission, refreshUser, refreshStorefront } = useStore();
  const [tab, setTab] = useState<string>("orders");
  const [orders, setOrders] = useState<ManagerOrder[]>([]);
  const [products, setProducts] = useState<ManagerProduct[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [cabs, setCabs] = useState<CabRow[]>([]);
  const [analyticsData, setAnalyticsData] = useState<any>(null);
  const [dailyStats, setDailyStats] = useState({ revenue: 0, orders: 0 });
  const [stockDraft, setStockDraft] = useState<Record<string, number>>({});
  const [orderSearch, setOrderSearch] = useState("");
  const [invSearch, setInvSearch] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);

  const canViewOrders = hasPermission("orders", "view");
  const canEditOrders = hasPermission("orders", "edit");
  const canViewInv = hasPermission("inventory", "view") || hasPermission("products", "view");
  const canEditInv = hasPermission("inventory", "edit") || hasPermission("products", "edit");
  const canViewStaff = hasPermission("staff", "view");
  const canViewCabs = hasPermission("cabs", "view");
  const canEditCabs = hasPermission("cabs", "edit");
  const canViewAnalytics = hasPermission("analytics", "view");

  const loadAll = useCallback(async () => {
    await refreshUser();
    setRefreshTick((t) => t + 1);
    const [oRes, pRes, sRes, aRes, cRes] = await Promise.all([
      canViewOrders ? fetch("/api/orders", { cache: "no-store" }) : Promise.resolve(null),
      canViewInv ? fetch("/api/products?includeInactive=1", { cache: "no-store" }) : Promise.resolve(null),
      canViewStaff ? fetch("/api/admin/staff", { cache: "no-store" }) : Promise.resolve(null),
      canViewAnalytics ? fetch("/api/analytics", { cache: "no-store" }) : Promise.resolve(null),
      canViewCabs ? fetch("/api/cabs", { cache: "no-store" }) : Promise.resolve(null),
    ]);

    if (oRes?.ok) setOrders((await oRes.json()).orders || []);
    if (pRes?.ok) {
      const list = (await pRes.json()).products || [];
      setProducts(list);
      const d: Record<string, number> = {};
      for (const p of list) d[p.id] = p.quantity_available;
      setStockDraft(d);
    }
    if (sRes?.ok) setStaff((await sRes.json()).staff || []);
    if (aRes?.ok) {
      const ad = await aRes.json();
      setAnalyticsData(ad);
      setDailyStats(ad.revenue?.daily || { revenue: 0, orders: 0 });
    }
    if (cRes?.ok) setCabs((await cRes.json()).bookings || []);
  }, [canViewAnalytics, canViewCabs, canViewInv, canViewOrders, canViewStaff, refreshUser]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const extraTabs = getExtraRoleTabs(hasPermission, ["orders", "inventory", "products", "staff", "cabs", "deliveries"]);
  const baseTabs: PortalNavItem[] = [
    ...(canViewAnalytics ? [{ id: "overview", label: "Overview & KPIs", icon: BarChart3 }] : []),
    ...(canViewOrders ? [{ id: "orders", label: `Orders & Dispatch (${orders.length})`, icon: ClipboardList }] : []),
    ...(canViewInv ? [{ id: "inventory", label: `Stock & Visibility (${products.length})`, icon: Boxes }] : []),
    ...(canViewStaff ? [{ id: "staff", label: `Team Monitor (${staff.length})`, icon: Users }] : []),
    ...(canViewCabs ? [{ id: "cabs", label: `Cab Dispatch (${cabs.length})`, icon: Car }] : []),
  ];
  const availableTabs: PortalNavItem[] = [...baseTabs, ...extraTabs];

  useEffect(() => {
    if (availableTabs.length > 0 && !availableTabs.some((t) => t.id === tab)) {
      setTab(availableTabs[0].id);
    }
  }, [availableTabs, tab]);

  const riders = staff.filter((s) => s.role === "delivery");
  const employees = staff.filter((s) => s.role === "employee");

  const getEmployeeActiveCount = (userId: string) =>
    orders.filter(
      (o) =>
        o.assigned_employee_id === userId &&
        ["pending", "approved", "preparing"].includes(o.order_status)
    ).length;

  const updateOrder = async (orderId: string, patch: Record<string, unknown>) => {
    const res = await fetch(`/api/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      showToast("Order updated");
      loadAll();
    } else {
      showToast((await res.json()).error || "Failed to update order");
    }
  };

  const updateAvailability = async (productId: string, isActive: number, qty: number) => {
    const res = await fetch(`/api/products/${productId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: Boolean(isActive), quantity_available: qty }),
    });
    if (res.ok) {
      showToast(isActive ? "Product is now public & stock updated" : "Stock hidden from public store");
      await loadAll();
      await refreshStorefront(true);
    } else {
      showToast((await res.json()).error || "Update failed");
    }
  };

  const updateCab = async (cabId: string, status: string, driverName: string, driverPhone: string) => {
    const res = await fetch(`/api/cabs/${cabId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, driver_name: driverName, driver_phone: driverPhone }),
    });
    if (res.ok) {
      showToast("Cab dispatch updated");
      loadAll();
    }
  };

  const exportCsvReport = () => {
    const header = "OrderNumber,Customer,Phone,Amount,Status,Date\n";
    const rows = orders
      .map(
        (o) =>
          `"${o.order_number}","${o.customer_name}","${o.customer_phone}",${o.total_amount},"${o.order_status}","${o.created_at}"`
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `attips-operations-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <StaffPortalShell
      user={user}
      portalTitle="Manager Operations Portal"
      portalSubtitle="Welcome to attips Manager Portal • Assign employees, pull back busy tasks & track store operations"
      navItems={availableTabs}
      activeTab={tab}
      onSelectTab={setTab}
      onRefresh={loadAll}
    >
      {/* Daily KPI Bar */}
      {canViewAnalytics && (tab === "overview" || tab === "orders") && (
        <div className="space-y-4">
          <div className="grid sm:grid-cols-4 gap-4">
            <div className="bg-[#FFFFFF] border border-[#E5E8F0] rounded-2xl p-5">
              <div className="text-xs text-[#64748B]">Today&apos;s Revenue</div>
              <div className="text-3xl font-bold text-[#3B006B] mt-1">
                ₹{Number(dailyStats.revenue || 0).toFixed(0)}
              </div>
            </div>
            <div className="bg-[#FFFFFF] border border-[#E5E8F0] rounded-2xl p-5">
              <div className="text-xs text-[#64748B]">Today&apos;s Orders</div>
              <div className="text-3xl font-bold text-[#3B006B] mt-1">
                {dailyStats.orders || 0}
              </div>
            </div>
            <div className="bg-[#FFFFFF] border border-[#E5E8F0] rounded-2xl p-5">
              <div className="text-xs text-[#64748B]">Pending / Active Orders</div>
              <div className="text-3xl font-bold text-[#3B006B] mt-1">
                {orders.filter((o) => !["delivered", "cancelled"].includes(o.order_status)).length}
              </div>
            </div>
            <div className="bg-[#FFFFFF] border border-[#E5E8F0] rounded-2xl p-5 flex flex-col justify-between">
              <div className="text-xs text-[#64748B] flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5 text-[#0C831F]" />
                <span>Operational Report</span>
              </div>
              <button
                onClick={exportCsvReport}
                className="mt-2 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-[#3B006B] text-[#FFFFFF] text-xs font-bold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#0C831F]" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          {analyticsData && (
            <div className="grid lg:grid-cols-2 gap-4">
              <div className="bg-white border border-[#E5E8F0] rounded-2xl p-4 space-y-2">
                <div className="text-sm font-bold text-[#3B006B]">Most Bought Categories</div>
                <div className="grid sm:grid-cols-2 gap-2">
                  {(analyticsData.categoryBreakdown || []).map((c: any) => (
                    <div key={c.category_name} className="p-2.5 rounded-xl bg-[#F4F6FB] flex justify-between text-xs">
                      <span className="font-semibold">{c.category_name} ({c.units})</span>
                      <span className="font-bold text-[#3B006B]">₹{Number(c.revenue).toFixed(0)}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-white border border-[#E5E8F0] rounded-2xl p-4 space-y-2">
                <div className="text-sm font-bold text-[#3B006B]">Most Bought Items</div>
                <div className="grid sm:grid-cols-2 gap-2">
                  {(analyticsData.topProducts || []).slice(0, 6).map((item: any, idx: number) => (
                    <div key={item.product_name} className="p-2.5 rounded-xl bg-[#F4F6FB] flex justify-between text-xs gap-2">
                      <span className="font-semibold truncate">#{idx + 1} {item.product_name} ({item.units})</span>
                      <span className="font-bold text-[#0C831F] shrink-0">₹{Number(item.revenue).toFixed(0)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {availableTabs.length === 0 && (
        <div className="p-10 rounded-3xl bg-white border border-[#E5E8F0] text-center text-sm text-[#64748B]">
          No modules are currently enabled for your role in the Role Permissions Matrix.
        </div>
      )}

      {tab === "orders" && (
        <div className="space-y-4">
          <div className="bg-white border border-[#E5E8F0] rounded-2xl p-3.5">
            <input
              value={orderSearch}
              onChange={(e) => setOrderSearch(e.target.value)}
              placeholder="Search orders by order #, customer name, phone..."
              className="w-full sm:w-80 px-3.5 py-2 rounded-xl border border-[#E5E8F0] text-xs"
            />
          </div>
          {orders
            .filter((ord) => {
              const q = orderSearch.trim().toLowerCase();
              return (
                !q ||
                String(ord.order_number || "").toLowerCase().includes(q) ||
                String(ord.customer_name || "").toLowerCase().includes(q) ||
                String(ord.customer_phone || "").toLowerCase().includes(q)
              );
            })
            .map((ord) => (
            <div key={ord.id} className="bg-[#FFFFFF] border border-[#E5E8F0] rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-lg text-[#3B006B]">{ord.order_number}</div>
                  <div className="text-xs text-[#64748B]">
                    {ord.customer_name} ({ord.customer_phone}) • {ord.delivery_address}
                  </div>
                </div>
                <div className="text-right space-y-1">
                  <div className="font-bold text-lg text-[#3B006B]">₹{ord.total_amount}</div>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const win = window.open("", "_blank", "width=760,height=900");
                        if (!win) return;
                        const rows = (ord.items || [])
                          .map(
                            (it: any) =>
                              `<tr><td style="padding:8px;border-bottom:1px solid #e5e8f0">${it.product_name}</td><td style="padding:8px;border-bottom:1px solid #e5e8f0;text-align:center">${it.quantity}</td><td style="padding:8px;border-bottom:1px solid #e5e8f0;text-align:right">₹${it.unit_price || ""}</td><td style="padding:8px;border-bottom:1px solid #e5e8f0;text-align:right">₹${it.line_total || ""}</td></tr>`
                          )
                          .join("");
                        win.document.write(
                          `<!doctype html><html><body style="font-family:Arial,sans-serif;padding:24px"><h2>attips Bill — ${ord.order_number}</h2><p>${ord.customer_name} • ${ord.customer_phone}<br/>${ord.delivery_address}</p><table style="width:100%;border-collapse:collapse"><tbody>${rows}</tbody></table><h3>Total: ₹${ord.total_amount}</h3><script>window.print();</script></body></html>`
                        );
                        win.document.close();
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#F4F6FB] border border-[#E5E8F0] text-[11px] font-bold text-[#1A1D21] cursor-pointer"
                    >
                      Print Bill
                    </button>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#F4F6FB] border border-[#0C831F] text-[10px] font-bold uppercase text-[#3B006B]">
                      {ord.order_status.replace(/_/g, " ")}
                      {ord.delivery_assignment_status ? ` • Rider: ${ord.delivery_assignment_status}` : ""}
                    </span>
                  </div>
                </div>
              </div>

              <div className="text-xs text-[#64748B]">
                Items: {ord.items.map((i) => `${i.product_name} ×${i.quantity}`).join(", ")}
              </div>

              <div className="grid sm:grid-cols-3 gap-3 pt-2 border-t border-[#E5E8F0]">
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Order Status</label>
                  <select
                    disabled={!canEditOrders}
                    value={ord.order_status}
                    onChange={(e) => updateOrder(ord.id, { order_status: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs disabled:opacity-50"
                  >
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="preparing">Preparing</option>
                    <option value="ready_for_pickup">Ready for Pickup</option>
                    <option value="out_for_delivery">Out for Delivery</option>
                    <option value="delivered">Delivered</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold mb-1">Assign Employee (Packing)</label>
                  <div className="flex gap-1.5">
                    <select
                      disabled={!canEditOrders}
                      value={ord.assigned_employee_id || ""}
                      onChange={(e) =>
                        updateOrder(ord.id, {
                          assigned_employee_id: e.target.value || null,
                          order_status:
                            e.target.value && ord.order_status === "pending" ? "approved" : ord.order_status,
                        })
                      }
                      className="flex-1 px-3 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs disabled:opacity-50"
                    >
                      <option value="">Unassigned</option>
                      {employees.map((emp) => {
                        const busyCount = getEmployeeActiveCount(emp.user_id);
                        return (
                          <option key={emp.user_id} value={emp.user_id}>
                            {emp.full_name} {busyCount > 0 ? `(Busy: ${busyCount})` : "(Free)"}
                          </option>
                        );
                      })}
                    </select>
                    {ord.assigned_employee_id && canEditOrders && (
                      <button
                        type="button"
                        title="Pull back employee allotment if busy"
                        onClick={() =>
                          updateOrder(ord.id, {
                            assigned_employee_id: null,
                            order_status: ord.order_status === "preparing" ? "approved" : ord.order_status,
                          })
                        }
                        className="px-2.5 py-2 rounded-xl bg-amber-100 text-amber-800 text-[11px] font-extrabold hover:bg-amber-200 whitespace-nowrap cursor-pointer"
                      >
                        Pull Back
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold mb-1">Assign Delivery Partner</label>
                  <select
                    disabled={!canEditOrders}
                    value={ord.assigned_delivery_id || ""}
                    onChange={(e) => updateOrder(ord.id, { assigned_delivery_id: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs disabled:opacity-50"
                  >
                    <option value="">Unassigned</option>
                    {riders.map((r) => (
                      <option key={r.user_id} value={r.user_id}>
                        {r.full_name} ({r.vehicle_info || r.employee_code})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "inventory" && (
        <div className="bg-[#FFFFFF] border border-[#E5E8F0] rounded-3xl overflow-hidden">
          <div className="p-4 border-b border-[#E5E8F0]">
            <input
              value={invSearch}
              onChange={(e) => setInvSearch(e.target.value)}
              placeholder="Search products or categories..."
              className="w-full sm:w-72 px-3.5 py-2 rounded-xl border border-[#E5E8F0] text-xs"
            />
          </div>
          <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F4F6FB] text-[#3B006B] uppercase">
              <tr>
                <th className="p-4">Product</th>
                <th className="p-4">Category</th>
                <th className="p-4">Price</th>
                <th className="p-4">Status</th>
                <th className="p-4">Stock Qty</th>
                <th className="p-4">Save</th>
              </tr>
            </thead>
            <tbody>
              {products
                .filter((p) => {
                  const q = invSearch.trim().toLowerCase();
                  return (
                    !q ||
                    String(p.name || "").toLowerCase().includes(q) ||
                    String(p.category_name || "").toLowerCase().includes(q)
                  );
                })
                .map((p) => (
                <tr key={p.id} className="border-t border-[#E5E8F0]">
                  <td className="p-4 font-semibold">
                    {p.name} ({p.unit})
                  </td>
                  <td className="p-4">{p.category_name}</td>
                  <td className="p-4">₹{p.price}</td>
                  <td className="p-4">
                    <button
                      disabled={!canEditInv}
                      onClick={() => updateAvailability(p.id, p.is_active ? 0 : 1, stockDraft[p.id] ?? p.quantity_available)}
                      className={`inline-flex items-center gap-1 px-3 py-1 rounded-full font-bold ${
                        p.is_active ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                      } ${canEditInv ? "cursor-pointer" : "opacity-50"}`}
                    >
                      {p.is_active ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      <span>{p.is_active ? "Public • Click to Hide" : "Hidden • Click to Go Public"}</span>
                    </button>
                  </td>
                  <td className="p-4">
                    <input
                      type="number"
                      min={0}
                      disabled={!canEditInv}
                      value={stockDraft[p.id] ?? p.quantity_available}
                      onChange={(e) => setStockDraft((prev) => ({ ...prev, [p.id]: Number(e.target.value) }))}
                      className="w-24 px-2.5 py-1.5 rounded-lg border border-[#E5E8F0] bg-white disabled:opacity-50"
                    />
                  </td>
                  <td className="p-4">
                    <button
                      disabled={!canEditInv}
                      onClick={() => updateAvailability(p.id, p.is_active, stockDraft[p.id] ?? p.quantity_available)}
                      className="px-3.5 py-1.5 rounded-full bg-[#3B006B] text-[#FFFFFF] font-semibold cursor-pointer disabled:opacity-50"
                    >
                      Save Stock
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      )}

      {tab === "staff" && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {staff
            .filter((s) => s.role === "employee" || s.role === "delivery")
            .map((s) => (
              <div key={s.user_id} className="bg-[#FFFFFF] border border-[#E5E8F0] rounded-2xl p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-[#3B006B]">{s.full_name}</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#F4F6FB] text-[10px] font-bold uppercase text-[#3B006B]">
                    {s.role}
                  </span>
                </div>
                <div className="text-xs text-[#64748B] flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[#3B006B]" />
                  <span>{s.employee_code} • {s.department}</span>
                </div>
                <div className="text-xs text-[#64748B]">Shift: {s.shift}</div>
                {s.vehicle_info && <div className="text-xs text-[#3B006B]">{s.vehicle_info}</div>}
              </div>
            ))}
        </div>
      )}

      {tab === "cabs" && (
        <div className="space-y-3">
          {cabs.map((cab) => (
            <div key={cab.id} className="bg-[#FFFFFF] border border-[#E5E8F0] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="font-bold text-sm text-[#3B006B]">
                  {cab.booking_code} • {cab.customer_name} ({cab.customer_phone})
                </div>
                <div className="text-xs text-[#64748B]">
                  {cab.pickup_location} → {cab.destination} ({cab.ride_type} • Est. ₹{cab.estimated_fare})
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  disabled={!canEditCabs}
                  value={cab.status}
                  onChange={(e) =>
                    updateCab(cab.id, e.target.value, cab.driver_name || "Assigned Chauffeur", cab.driver_phone || "+919848055112")
                  }
                  className="px-3 py-1.5 rounded-xl bg-white border border-[#E5E8F0] text-xs disabled:opacity-50"
                >
                  <option value="requested">Requested</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="driver_assigned">Driver Assigned</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            </div>
          ))}
        </div>
      )}

      <RoleExtraModules activeTab={tab} refreshSignal={refreshTick} />
    </StaffPortalShell>
  );
}

export default function ManagerPage() {
  return (
    <PortalGate
      bare
      allowedRoles={["manager", "admin"]}
      title="Manager Operations Dashboard"
      subtitle="Order approval, team assignment, delivery monitoring, and inventory control"
    >
      {(u) => <ManagerWorkspace user={u} />}
    </PortalGate>
  );
}
