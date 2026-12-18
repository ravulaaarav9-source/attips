"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Eye, EyeOff, Plus, Trash2 } from "lucide-react";
import { useStore } from "@/context/StoreContext";

export interface ExtraTabDef {
  id: string;
  label: string;
}

export function getExtraRoleTabs(
  hasPermission: (mod: string, action?: "view" | "create" | "edit" | "delete") => boolean,
  excludeModules: string[]
): ExtraTabDef[] {
  const catalog: Array<{ id: string; mod: string; label: string }> = [
    { id: "extra:analytics", mod: "analytics", label: "Analytics & Top Items" },
    { id: "extra:orders", mod: "orders", label: "All Orders" },
    { id: "extra:products", mod: "products", label: "Products Catalog" },
    { id: "extra:categories", mod: "categories", label: "Categories" },
    { id: "extra:inventory", mod: "inventory", label: "Stock & Visibility" },
    { id: "extra:cabs", mod: "cabs", label: "Cab Dispatch" },
    { id: "extra:staff", mod: "staff", label: "Staff Directory" },
    { id: "extra:customers", mod: "customers", label: "Customers" },
    { id: "extra:suppliers", mod: "suppliers", label: "Vendors & Suppliers" },
    { id: "extra:complaints", mod: "complaints", label: "Customer Requests" },
    { id: "extra:tasks", mod: "tasks", label: "Assigned Tasks" },
    { id: "extra:offers_banners", mod: "offers_banners", label: "Offers & Reviews" },
    { id: "extra:settings", mod: "settings", label: "Store Settings" },
  ];

  return catalog
    .filter((c) => !excludeModules.includes(c.mod) && hasPermission(c.mod, "view"))
    .map(({ id, label }) => ({ id, label }));
}

export function RoleExtraModules({
  activeTab,
  refreshSignal,
}: {
  activeTab: string;
  refreshSignal?: number;
}) {
  const { hasPermission, showToast, refreshStorefront } = useStore();
  const [analytics, setAnalytics] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [inventory, setInventory] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [cabs, setCabs] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [offers, setOffers] = useState<any[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [stockDraft, setStockDraft] = useState<Record<string, number>>({});
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [complaints, setComplaints] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [newSupplier, setNewSupplier] = useState({ name: "", contact_person: "", phone: "", gstin: "" });

  const [newProd, setNewProd] = useState({
    name: "",
    category_id: "",
    price: "",
    unit: "1 kg",
    description: "",
    quantity_available: "20",
  });
  const [newCat, setNewCat] = useState({ name: "", description: "" });

  const loadModuleData = useCallback(async () => {
    const mod = activeTab.replace("extra:", "");
    if (mod === "analytics" && hasPermission("analytics", "view")) {
      const r = await fetch("/api/analytics", { cache: "no-store" });
      if (r.ok) setAnalytics(await r.json());
    } else if (mod === "products" && hasPermission("products", "view")) {
      const [pRes, cRes] = await Promise.all([
        fetch("/api/products?includeInactive=1", { cache: "no-store" }),
        fetch("/api/categories?includeInactive=1", { cache: "no-store" }),
      ]);
      if (pRes.ok) {
        const list = (await pRes.json()).products || [];
        setProducts(list);
        const d: Record<string, number> = {};
        for (const p of list) d[p.id] = p.quantity_available;
        setStockDraft(d);
      }
      if (cRes.ok) {
        const cats = (await cRes.json()).categories || [];
        setCategories(cats);
        if (cats[0]?.id) setNewProd((prev) => (prev.category_id ? prev : { ...prev, category_id: cats[0].id }));
      }
    } else if (mod === "categories" && hasPermission("categories", "view")) {
      const r = await fetch("/api/categories?includeInactive=1", { cache: "no-store" });
      if (r.ok) setCategories((await r.json()).categories || []);
    } else if (mod === "inventory" && hasPermission("inventory", "view")) {
      const r = await fetch("/api/inventory", { cache: "no-store" });
      if (r.ok) {
        const list = (await r.json()).inventory || [];
        setInventory(list);
        const d: Record<string, number> = {};
        for (const i of list) d[i.product_id] = i.quantity_available;
        setStockDraft(d);
      }
    } else if (mod === "orders" && hasPermission("orders", "view")) {
      const r = await fetch("/api/orders", { cache: "no-store" });
      if (r.ok) setOrders((await r.json()).orders || []);
    } else if (mod === "cabs" && hasPermission("cabs", "view")) {
      const r = await fetch("/api/cabs", { cache: "no-store" });
      if (r.ok) setCabs((await r.json()).bookings || []);
    } else if (mod === "staff" && hasPermission("staff", "view")) {
      const r = await fetch("/api/admin/staff", { cache: "no-store" });
      if (r.ok) setStaff((await r.json()).staff || []);
    } else if (mod === "customers" && hasPermission("customers", "view")) {
      const r = await fetch("/api/admin/customers", { cache: "no-store" });
      if (r.ok) setCustomers((await r.json()).customers || []);
    } else if (mod === "suppliers" && hasPermission("suppliers", "view")) {
      const r = await fetch("/api/admin/suppliers", { cache: "no-store" });
      if (r.ok) setSuppliers((await r.json()).suppliers || []);
    } else if (mod === "complaints" && hasPermission("complaints", "view")) {
      const r = await fetch("/api/complaints", { cache: "no-store" });
      if (r.ok) setComplaints((await r.json()).complaints || []);
    } else if (mod === "tasks" && hasPermission("tasks", "view")) {
      const r = await fetch("/api/tasks", { cache: "no-store" });
      if (r.ok) setTasks((await r.json()).tasks || []);
    } else if (mod === "offers_banners" && hasPermission("offers_banners", "view")) {
      const r = await fetch("/api/admin/offers", { cache: "no-store" });
      if (r.ok) setOffers((await r.json()).offers || []);
    } else if (mod === "settings" && hasPermission("settings", "view")) {
      const r = await fetch("/api/admin/settings", { cache: "no-store" });
      if (r.ok) setSettings((await r.json()).settings || {});
    }
  }, [activeTab, hasPermission]);

  useEffect(() => {
    if (activeTab.startsWith("extra:")) {
      loadModuleData();
    }
  }, [activeTab, loadModuleData, refreshSignal]);

  if (!activeTab.startsWith("extra:")) return null;
  const mod = activeTab.replace("extra:", "");

  if (mod === "analytics" && analytics) {
    return (
      <div className="space-y-6">
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="bg-white border border-[#E5E8F0] rounded-2xl p-5">
            <div className="text-xs text-[#64748B]">Daily Revenue</div>
            <div className="text-2xl font-black text-[#3B006B]">₹{Number(analytics.revenue?.daily?.revenue || 0).toFixed(0)}</div>
          </div>
          <div className="bg-white border border-[#E5E8F0] rounded-2xl p-5">
            <div className="text-xs text-[#64748B]">Weekly Revenue</div>
            <div className="text-2xl font-black text-[#3B006B]">₹{Number(analytics.revenue?.weekly?.revenue || 0).toFixed(0)}</div>
          </div>
          <div className="bg-white border border-[#E5E8F0] rounded-2xl p-5">
            <div className="text-xs text-[#64748B]">Monthly Revenue</div>
            <div className="text-2xl font-black text-[#3B006B]">₹{Number(analytics.revenue?.monthly?.revenue || 0).toFixed(0)}</div>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-white border border-[#E5E8F0] rounded-2xl p-5 space-y-3">
            <h3 className="text-lg font-bold text-[#3B006B]">Most Bought Categories</h3>
            {(analytics.categoryBreakdown || []).map((c: any) => (
              <div key={c.category_name} className="p-3 rounded-xl border border-[#E5E8F0] flex justify-between text-xs">
                <div>
                  <div className="font-bold text-[#3B006B]">{c.category_name}</div>
                  <div className="text-[#64748B]">{c.units} units sold</div>
                </div>
                <div className="font-bold text-[#3B006B]">₹{Number(c.revenue).toFixed(0)}</div>
              </div>
            ))}
          </div>
          <div className="bg-white border border-[#E5E8F0] rounded-2xl p-5 space-y-3">
            <h3 className="text-lg font-bold text-[#3B006B]">Most Bought Items</h3>
            {(analytics.topProducts || []).map((item: any, idx: number) => (
              <div key={item.product_name} className="p-3 rounded-xl border border-[#E5E8F0] flex justify-between text-xs">
                <div>
                  <div className="font-bold text-[#1A1D21]">
                    #{idx + 1} {item.product_name} {item.unit ? `(${item.unit})` : ""}
                  </div>
                  <div className="text-[#64748B]">{item.units} units bought</div>
                </div>
                <div className="font-bold text-[#0C831F]">₹{Number(item.revenue).toFixed(0)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (mod === "products") {
    const canCreate = hasPermission("products", "create");
    const canEdit = hasPermission("products", "edit") || hasPermission("inventory", "edit");
    const canDelete = hasPermission("products", "delete");
    return (
      <div className="space-y-5">
        {canCreate && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await fetch("/api/products", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  ...newProd,
                  price: Number(newProd.price),
                  quantity_available: Number(newProd.quantity_available),
                }),
              });
              if (res.ok) {
                showToast("Product created");
                setNewProd((p) => ({ ...p, name: "", price: "", description: "" }));
                loadModuleData();
                refreshStorefront(true);
              } else {
                showToast((await res.json()).error || "Failed to create product");
              }
            }}
            className="bg-white border border-[#E5E8F0] rounded-2xl p-5 grid sm:grid-cols-3 gap-3 text-xs"
          >
            <input
              required
              value={newProd.name}
              onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
              placeholder="Product Name"
              className="px-3 py-2 rounded-xl border border-[#E5E8F0]"
            />
            <select
              value={newProd.category_id}
              onChange={(e) => setNewProd({ ...newProd, category_id: e.target.value })}
              className="px-3 py-2 rounded-xl border border-[#E5E8F0]"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <input
              required
              type="number"
              value={newProd.price}
              onChange={(e) => setNewProd({ ...newProd, price: e.target.value })}
              placeholder="Price (₹)"
              className="px-3 py-2 rounded-xl border border-[#E5E8F0]"
            />
            <input
              required
              value={newProd.unit}
              onChange={(e) => setNewProd({ ...newProd, unit: e.target.value })}
              placeholder="Unit (e.g. 1 kg)"
              className="px-3 py-2 rounded-xl border border-[#E5E8F0]"
            />
            <input
              required
              value={newProd.description}
              onChange={(e) => setNewProd({ ...newProd, description: e.target.value })}
              placeholder="Description"
              className="px-3 py-2 rounded-xl border border-[#E5E8F0]"
            />
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#3B006B] text-white font-bold cursor-pointer inline-flex items-center justify-center gap-1">
              <Plus className="w-3.5 h-3.5" /> Add Product
            </button>
          </form>
        )}

        <div className="bg-white border border-[#E5E8F0] rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F4F6FB] text-[#3B006B] uppercase">
              <tr>
                <th className="p-3.5">Product</th>
                <th className="p-3.5">Price</th>
                <th className="p-3.5">Visibility</th>
                <th className="p-3.5">Stock</th>
                {canDelete && <th className="p-3.5">Delete</th>}
              </tr>
            </thead>
            <tbody>
              {products.map((p) => {
                const isPublic = Boolean(p.is_active);
                return (
                  <tr key={p.id} className="border-t border-[#E5E8F0]">
                    <td className="p-3.5 font-semibold">{p.name} ({p.unit})</td>
                    <td className="p-3.5 font-bold text-[#3B006B]">₹{p.price}</td>
                    <td className="p-3.5">
                      <button
                        disabled={!canEdit}
                        onClick={async () => {
                          const res = await fetch(`/api/products/${p.id}`, {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ is_active: !isPublic }),
                          });
                          if (res.ok) {
                            showToast(isPublic ? "Stock hidden from store" : "Product is now public");
                            loadModuleData();
                            refreshStorefront(true);
                          }
                        }}
                        className={`inline-flex items-center gap-1 px-3 py-1 rounded-full font-bold ${
                          isPublic ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                        } ${canEdit ? "cursor-pointer" : "opacity-60"}`}
                      >
                        {isPublic ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                        <span>{isPublic ? "Public • Click to Hide" : "Hidden • Click to Go Public"}</span>
                      </button>
                    </td>
                    <td className="p-3.5 flex items-center gap-2">
                      <input
                        type="number"
                        min={0}
                        disabled={!canEdit}
                        value={stockDraft[p.id] ?? p.quantity_available}
                        onChange={(e) => setStockDraft((prev) => ({ ...prev, [p.id]: Number(e.target.value) }))}
                        className="w-20 px-2 py-1 rounded-lg border border-[#E5E8F0]"
                      />
                      {canEdit && (
                        <button
                          onClick={async () => {
                            const res = await fetch(`/api/products/${p.id}`, {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ quantity_available: stockDraft[p.id] }),
                            });
                            if (res.ok) {
                              showToast("Stock saved");
                              loadModuleData();
                            }
                          }}
                          className="px-2.5 py-1 rounded-full bg-[#3B006B] text-white font-semibold cursor-pointer"
                        >
                          Save
                        </button>
                      )}
                    </td>
                    {canDelete && (
                      <td className="p-3.5">
                        <button
                          onClick={async () => {
                            const res = await fetch(`/api/products/${p.id}`, { method: "DELETE" });
                            if (res.ok) {
                              showToast("Product removed");
                              loadModuleData();
                              refreshStorefront(true);
                            }
                          }}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-full cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (mod === "categories") {
    const canCreate = hasPermission("categories", "create");
    const canDelete = hasPermission("categories", "delete");
    return (
      <div className="space-y-4">
        {canCreate && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await fetch("/api/categories", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(newCat),
              });
              if (res.ok) {
                showToast("Category added");
                setNewCat({ name: "", description: "" });
                loadModuleData();
                refreshStorefront(true);
              } else {
                showToast((await res.json()).error || "Failed to add category");
              }
            }}
            className="bg-white border border-[#E5E8F0] rounded-2xl p-4 flex flex-wrap gap-3 text-xs"
          >
            <input
              required
              value={newCat.name}
              onChange={(e) => setNewCat({ ...newCat, name: e.target.value })}
              placeholder="Category Name"
              className="flex-1 min-w-[160px] px-3 py-2 rounded-xl border border-[#E5E8F0]"
            />
            <input
              value={newCat.description}
              onChange={(e) => setNewCat({ ...newCat, description: e.target.value })}
              placeholder="Description"
              className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-[#E5E8F0]"
            />
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#3B006B] text-white font-bold cursor-pointer">
              Add Category
            </button>
          </form>
        )}
        <div className="grid sm:grid-cols-2 gap-3">
          {categories.map((c) => (
            <div key={c.id} className="bg-white border border-[#E5E8F0] rounded-2xl p-4 flex items-center justify-between text-xs">
              <div>
                <div className="font-bold text-[#3B006B]">{c.name}</div>
                <div className="text-[#64748B]">{c.description}</div>
              </div>
              {canDelete && (
                <button
                  onClick={async () => {
                    const res = await fetch(`/api/categories/${c.id}`, { method: "DELETE" });
                    if (res.ok) {
                      showToast("Category updated");
                      loadModuleData();
                      refreshStorefront(true);
                    }
                  }}
                  className="p-1.5 text-red-600 hover:bg-red-50 rounded-full cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (mod === "inventory") {
    const canEdit = hasPermission("inventory", "edit");
    return (
      <div className="bg-white border border-[#E5E8F0] rounded-2xl overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F4F6FB] text-[#3B006B] uppercase">
            <tr>
              <th className="p-4">Product</th>
              <th className="p-4">Visibility</th>
              <th className="p-4">Stock</th>
              {canEdit && <th className="p-4">Save</th>}
            </tr>
          </thead>
          <tbody>
            {inventory.map((it) => {
              const isPublic = Boolean(it.is_active);
              return (
                <tr key={it.product_id} className="border-t border-[#E5E8F0]">
                  <td className="p-4 font-semibold">{it.name} ({it.unit})</td>
                  <td className="p-4">
                    <button
                      disabled={!canEdit}
                      onClick={async () => {
                        const res = await fetch("/api/inventory", {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ product_id: it.product_id, is_active: !isPublic }),
                        });
                        if (res.ok) {
                          showToast(isPublic ? "Stock hidden from store" : "Product is now public");
                          loadModuleData();
                          refreshStorefront(true);
                        }
                      }}
                      className={`inline-flex items-center gap-1 px-3 py-1 rounded-full font-bold ${
                        isPublic ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                      } ${canEdit ? "cursor-pointer" : "opacity-60"}`}
                    >
                      {isPublic ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      <span>{isPublic ? "Public • Click to Hide" : "Hidden • Click to Go Public"}</span>
                    </button>
                  </td>
                  <td className="p-4">
                    <input
                      type="number"
                      min={0}
                      disabled={!canEdit}
                      value={stockDraft[it.product_id] ?? it.quantity_available}
                      onChange={(e) => setStockDraft((prev) => ({ ...prev, [it.product_id]: Number(e.target.value) }))}
                      className="w-24 px-2.5 py-1.5 rounded-lg border border-[#E5E8F0]"
                    />
                  </td>
                  {canEdit && (
                    <td className="p-4">
                      <button
                        onClick={async () => {
                          const res = await fetch("/api/inventory", {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              product_id: it.product_id,
                              quantity_available: stockDraft[it.product_id],
                            }),
                          });
                          if (res.ok) {
                            showToast("Stock updated");
                            loadModuleData();
                          }
                        }}
                        className="px-3.5 py-1.5 rounded-full bg-[#3B006B] text-white font-semibold cursor-pointer"
                      >
                        Save
                      </button>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  if (mod === "orders") {
    return (
      <div className="space-y-3">
        {orders.map((o) => (
          <div key={o.id} className="bg-white border border-[#E5E8F0] rounded-2xl p-4 flex flex-wrap justify-between gap-2 text-xs">
            <div>
              <div className="font-bold text-sm text-[#3B006B]">{o.order_number}</div>
              <div className="text-[#64748B]">{o.customer_name} • {o.delivery_address}</div>
            </div>
            <div className="text-right">
              <div className="font-bold text-[#3B006B]">₹{o.total_amount}</div>
              <span className="px-2 py-0.5 rounded-full bg-[#F4F6FB] font-bold uppercase">{o.order_status}</span>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (mod === "cabs") {
    const canEdit = hasPermission("cabs", "edit");
    return (
      <div className="space-y-3">
        {cabs.map((c) => (
          <div key={c.id} className="bg-white border border-[#E5E8F0] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <div className="font-bold text-[#3B006B]">{c.booking_code} • {c.customer_name} ({c.customer_phone})</div>
              <div className="text-[#64748B]">{c.pickup_location} → {c.destination}</div>
            </div>
            <select
              disabled={!canEdit}
              value={c.status}
              onChange={async (e) => {
                const res = await fetch(`/api/cabs/${c.id}`, {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ status: e.target.value }),
                });
                if (res.ok) {
                  showToast("Cab updated");
                  loadModuleData();
                }
              }}
              className="px-3 py-1.5 rounded-xl border border-[#E5E8F0]"
            >
              <option value="requested">Requested</option>
              <option value="confirmed">Confirmed</option>
              <option value="driver_assigned">Driver Assigned</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        ))}
      </div>
    );
  }

  if (mod === "staff") {
    return (
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {staff.map((s) => (
          <div key={s.user_id} className="bg-white border border-[#E5E8F0] rounded-2xl p-4 text-xs space-y-1">
            <div className="font-bold text-[#3B006B]">{s.full_name}</div>
            <div className="text-[#64748B]">{s.role.toUpperCase()} • {s.employee_code}</div>
            <div className="text-[#64748B]">{s.department} • {s.shift}</div>
          </div>
        ))}
      </div>
    );
  }

  if (mod === "customers") {
    const canDelete = hasPermission("customers", "delete");
    return (
      <div className="grid sm:grid-cols-2 gap-3">
        {customers.map((c) => (
          <div key={c.id} className="bg-white border border-[#E5E8F0] rounded-2xl p-4 text-xs flex items-center justify-between gap-2">
            <div>
              <div className="font-bold text-[#3B006B]">{c.name}</div>
              <div className="text-[#64748B]">{c.phone} • {c.total_orders} orders</div>
            </div>
            {canDelete && (
              <button
                onClick={async () => {
                  const res = await fetch(`/api/admin/customers?id=${encodeURIComponent(c.id)}`, { method: "DELETE" });
                  if (res.ok) {
                    showToast("Customer removed");
                    loadModuleData();
                  }
                }}
                className="p-1.5 text-red-600 hover:bg-red-50 rounded-full cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        ))}
      </div>
    );
  }

  if (mod === "offers_banners") {
    return (
      <div className="grid sm:grid-cols-2 gap-3">
        {offers.map((o) => (
          <div key={o.id} className="bg-white border border-[#E5E8F0] rounded-2xl p-4 text-xs space-y-1">
            <div className="font-bold text-[#3B006B]">{o.code} — {o.title}</div>
            <div className="text-[#64748B]">{o.description}</div>
          </div>
        ))}
      </div>
    );
  }

  if (mod === "settings") {
    const canEdit = hasPermission("settings", "edit");
    return (
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const res = await fetch("/api/admin/settings", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(settings),
          });
          if (res.ok) {
            showToast("Settings saved");
            refreshStorefront(true);
          }
        }}
        className="bg-white border border-[#E5E8F0] rounded-2xl p-5 space-y-3 text-xs max-w-xl"
      >
        <label className="block font-semibold">
          WhatsApp Number
          <input
            disabled={!canEdit}
            value={settings.whatsapp_number || ""}
            onChange={(e) => setSettings({ ...settings, whatsapp_number: e.target.value })}
            className="mt-1 w-full px-3 py-2 rounded-xl border border-[#E5E8F0]"
          />
        </label>
        <label className="block font-semibold">
          Store Email
          <input
            disabled={!canEdit}
            value={settings.store_email || ""}
            onChange={(e) => setSettings({ ...settings, store_email: e.target.value })}
            className="mt-1 w-full px-3 py-2 rounded-xl border border-[#E5E8F0]"
          />
        </label>
        {canEdit && (
          <button type="submit" className="px-4 py-2 rounded-xl bg-[#3B006B] text-white font-bold cursor-pointer">
            Save Settings
          </button>
        )}
      </form>
    );
  }

  if (mod === "suppliers") {
    const canCreate = hasPermission("suppliers", "create");
    const canDelete = hasPermission("suppliers", "delete");
    return (
      <div className="space-y-4">
        {canCreate && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const r = await fetch("/api/admin/suppliers", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(newSupplier),
              });
              if (r.ok) {
                showToast("Vendor saved");
                setNewSupplier({ name: "", contact_person: "", phone: "", gstin: "" });
                loadModuleData();
              }
            }}
            className="bg-white border border-[#E5E8F0] rounded-2xl p-4 grid sm:grid-cols-5 gap-2 text-xs"
          >
            <input required value={newSupplier.name} onChange={(e) => setNewSupplier({ ...newSupplier, name: e.target.value })} placeholder="Vendor Name *" className="px-3 py-2 rounded-xl border border-[#E5E8F0]" />
            <input value={newSupplier.contact_person} onChange={(e) => setNewSupplier({ ...newSupplier, contact_person: e.target.value })} placeholder="Contact Person" className="px-3 py-2 rounded-xl border border-[#E5E8F0]" />
            <input value={newSupplier.phone} onChange={(e) => setNewSupplier({ ...newSupplier, phone: e.target.value })} placeholder="Phone" className="px-3 py-2 rounded-xl border border-[#E5E8F0]" />
            <input value={newSupplier.gstin} onChange={(e) => setNewSupplier({ ...newSupplier, gstin: e.target.value })} placeholder="GSTIN" className="px-3 py-2 rounded-xl border border-[#E5E8F0]" />
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#3B006B] text-white font-bold cursor-pointer">Add Vendor</button>
          </form>
        )}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {suppliers.map((s) => (
            <div key={s.id} className="bg-white border border-[#E5E8F0] rounded-2xl p-4 flex justify-between items-start gap-2">
              <div>
                <div className="font-bold text-[#3B006B]">{s.name}</div>
                <div className="text-[#64748B]">{s.contact_person} • {s.phone}</div>
                {s.gstin && <div className="text-[11px] text-[#64748B]">GSTIN: {s.gstin}</div>}
              </div>
              {canDelete && (
                <button
                  onClick={async () => {
                    await fetch(`/api/admin/suppliers?id=${s.id}`, { method: "DELETE" });
                    loadModuleData();
                  }}
                  className="text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (mod === "complaints") {
    const canEdit = hasPermission("complaints", "edit");
    return (
      <div className="space-y-3">
        {complaints.map((c) => (
          <div key={c.id} className="bg-white border border-[#E5E8F0] rounded-2xl p-4 flex flex-wrap justify-between gap-3 text-xs">
            <div>
              <div className="font-bold text-[#3B006B]">
                {c.customer_name} ({c.customer_phone}) • {c.category}
              </div>
              <p className="text-[#475569] mt-0.5">{c.message}</p>
            </div>
            <select
              disabled={!canEdit}
              value={c.status}
              onChange={async (e) => {
                const r = await fetch("/api/complaints", {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ id: c.id, status: e.target.value, resolution_notes: "Updated by staff" }),
                });
                if (r.ok) {
                  showToast("Request updated");
                  loadModuleData();
                }
              }}
              className="px-3 py-1.5 rounded-xl border border-[#E5E8F0] bg-white font-bold"
            >
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
          </div>
        ))}
        {complaints.length === 0 && <p className="text-xs text-[#64748B]">No customer requests found.</p>}
      </div>
    );
  }

  if (mod === "tasks") {
    const canEdit = hasPermission("tasks", "edit");
    const canManageTasks = hasPermission("tasks", "create");
    return (
      <div className="space-y-3">
        {tasks.map((t) => (
          <div key={t.id} className="bg-white border border-[#E5E8F0] rounded-2xl p-4 flex flex-wrap justify-between items-center gap-3 text-xs">
            <div>
              <div className="font-bold text-[#1A1D21]">{t.title}</div>
              <div className="text-[#64748B]">
                Assigned to: {t.assigned_to_name || t.assigned_name || "Unassigned"} • Priority: {t.priority}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {canManageTasks && (t.assigned_to || t.assigned_to_name) && (
                <button
                  type="button"
                  onClick={async () => {
                    const r = await fetch("/api/tasks", {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ id: t.id, assigned_to: null, status: "pending" }),
                    });
                    if (r.ok) {
                      showToast("Pulled back task from employee");
                      loadModuleData();
                    }
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-amber-100 text-amber-800 font-extrabold cursor-pointer"
                >
                  Pull Back
                </button>
              )}
              <select
                disabled={!canEdit}
                value={t.status}
                onChange={async (e) => {
                  const r = await fetch("/api/tasks", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ id: t.id, status: e.target.value }),
                  });
                  if (r.ok) {
                    showToast("Task updated");
                    loadModuleData();
                  }
                }}
                className="px-3 py-1.5 rounded-xl border border-[#E5E8F0] bg-white font-bold"
              >
                <option value="pending">Pending</option>
                <option value="in_progress">In Progress</option>
                <option value="paused">Paused</option>
                <option value="completed">Completed</option>
                <option value="issue">Report Issue</option>
              </select>
            </div>
          </div>
        ))}
        {tasks.length === 0 && <p className="text-xs text-[#64748B]">No tasks assigned.</p>}
      </div>
    );
  }

  return null;
}
