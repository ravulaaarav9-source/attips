"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  BarChart3,
  Car,
  Eye,
  EyeOff,
  FolderPlus,
  ImagePlus,
  Layers,
  Package,
  Plus,
  RefreshCw,
  Settings,
  Shield,
  Tag,
  Trash2,
  Users,
} from "lucide-react";
import { PortalGate } from "@/components/PortalGate";
import { useStore } from "@/context/StoreContext";

type AdminTab =
  | "overview"
  | "products"
  | "categories"
  | "orders"
  | "cabs"
  | "staff"
  | "marketing"
  | "settings";

function AdminWorkspace({ currentUserId }: { currentUserId: string }) {
  const { showToast, refreshStorefront, refreshUser } = useStore();
  const [tab, setTab] = useState<AdminTab>("overview");

  // Core datasets
  const [analytics, setAnalytics] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [cabs, setCabs] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [permissions, setPermissions] = useState<any[]>([]);
  const [permRoleFilter, setPermRoleFilter] = useState<"all" | "manager" | "employee" | "delivery" | "admin">("all");
  const [customers, setCustomers] = useState<any[]>([]);
  const [offers, setOffers] = useState<any[]>([]);
  const [banners, setBanners] = useState<any[]>([]);
  const [testimonials, setTestimonials] = useState<any[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [waLogs, setWaLogs] = useState<any[]>([]);

  // Forms
  const [editingProdId, setEditingProdId] = useState<string | null>(null);
  const [prodForm, setProdForm] = useState({
    name: "",
    category_id: "",
    description: "",
    price: "",
    mrp: "",
    unit: "1 kg",
    image_url: "/assets/prod-basmati.svg",
    quantity_available: "25",
    is_featured: true,
  });
  const [uploadingImg, setUploadingImg] = useState(false);

  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catForm, setCatForm] = useState({
    name: "",
    description: "",
    image_url: "/assets/cat-general.jpg",
    display_order: "5",
  });

  const [editingStaffId, setEditingStaffId] = useState<string | null>(null);
  const [staffForm, setStaffForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    password: "",
    role: "employee",
    department: "Operations",
    vehicle_info: "",
  });

  const [offerForm, setOfferForm] = useState({
    code: "",
    title: "",
    description: "",
    discount_type: "percent",
    discount_value: "10",
    min_order_amount: "299",
  });

  const [bannerForm, setBannerForm] = useState({
    title: "",
    subtitle: "",
    badge: "SEASONAL",
    cta_text: "Shop Now",
    cta_link: "/products",
    image_url: "/assets/hero-harvest.jpg",
  });

  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [reviewForm, setReviewForm] = useState({
    customer_name: "",
    neighborhood: "",
    rating: "5",
    quote: "",
    is_active: true,
  });

  const loadAll = useCallback(async () => {
    const [aR, pR, cR, oR, cbR, stR, cuR, ofR, bnR, tmR, seR] = await Promise.all([
      fetch("/api/analytics", { cache: "no-store" }),
      fetch("/api/products?includeInactive=1", { cache: "no-store" }),
      fetch("/api/categories?includeInactive=1", { cache: "no-store" }),
      fetch("/api/orders", { cache: "no-store" }),
      fetch("/api/cabs", { cache: "no-store" }),
      fetch("/api/admin/staff", { cache: "no-store" }),
      fetch("/api/admin/customers", { cache: "no-store" }),
      fetch("/api/admin/offers", { cache: "no-store" }),
      fetch("/api/admin/banners", { cache: "no-store" }),
      fetch("/api/admin/testimonials", { cache: "no-store" }),
      fetch("/api/admin/settings", { cache: "no-store" }),
    ]);

    if (aR.ok) setAnalytics(await aR.json());
    if (pR.ok) setProducts((await pR.json()).products || []);
    if (cR.ok) {
      const cats = (await cR.json()).categories || [];
      setCategories(cats);
      setProdForm((prev) => ({ ...prev, category_id: prev.category_id || cats[0]?.id || "" }));
    }
    if (oR.ok) setOrders((await oR.json()).orders || []);
    if (cbR.ok) setCabs((await cbR.json()).bookings || []);
    if (stR.ok) {
      const sd = await stR.json();
      setStaff(sd.staff || []);
      setPermissions(sd.permissions || []);
    }
    if (cuR.ok) setCustomers((await cuR.json()).customers || []);
    if (ofR.ok) setOffers((await ofR.json()).offers || []);
    if (bnR.ok) setBanners((await bnR.json()).banners || []);
    if (tmR.ok) setTestimonials((await tmR.json()).testimonials || []);
    if (seR.ok) {
      const sed = await seR.json();
      setSettings(sed.settings || {});
      setWaLogs(sed.whatsappLogs || []);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Upload failed");
        return;
      }
      setProdForm((p) => ({ ...p, image_url: data.url }));
      showToast("Product image uploaded");
    } finally {
      setUploadingImg(false);
    }
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...prodForm,
      price: Number(prodForm.price),
      mrp: prodForm.mrp ? Number(prodForm.mrp) : null,
      quantity_available: Number(prodForm.quantity_available),
    };
    const url = editingProdId ? `/api/products/${editingProdId}` : "/api/products";
    const method = editingProdId ? "PATCH" : "POST";
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      showToast(editingProdId ? "Product updated" : "Product created");
      setEditingProdId(null);
      setProdForm({
        name: "",
        category_id: categories[0]?.id || "",
        description: "",
        price: "",
        mrp: "",
        unit: "1 kg",
        image_url: "/assets/prod-basmati.svg",
        quantity_available: "25",
        is_featured: true,
      });
      await loadAll();
      await refreshStorefront(true);
    } else {
      showToast((await res.json()).error || "Failed to save product");
    }
  };

  const deleteProduct = async (id: string) => {
    const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
    if (res.ok) {
      showToast("Product deleted");
      await loadAll();
      await refreshStorefront(true);
    }
  };

  const handleCategoryImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Upload failed");
        return;
      }
      setCatForm((c) => ({ ...c, image_url: data.url }));
      showToast("Category image uploaded");
    } finally {
      setUploadingImg(false);
    }
  };

  const createCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editingCatId ? `/api/categories/${editingCatId}` : "/api/categories";
    const method = editingCatId ? "PATCH" : "POST";
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(catForm),
    });
    if (res.ok) {
      showToast(editingCatId ? "Category updated" : "Category created");
      setEditingCatId(null);
      setCatForm({ name: "", description: "", image_url: "/assets/cat-general.jpg", display_order: "5" });
      await loadAll();
      await refreshStorefront(true);
    } else {
      const err = await res.json().catch(() => ({}));
      showToast(err.error || "Could not save category");
      if (res.status === 401 || res.status === 403) {
        await refreshUser();
      }
    }
  };

  const deleteCategory = async (id: string) => {
    const res = await fetch(`/api/categories/${id}`, { method: "DELETE" });
    if (res.ok) {
      showToast("Category updated");
      await loadAll();
      await refreshStorefront(true);
    }
  };

  const updateOrder = async (orderId: string, patch: Record<string, unknown>) => {
    const res = await fetch(`/api/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      showToast("Order synchronized");
      loadAll();
    }
  };

  const updateCab = async (cabId: string, patch: Record<string, unknown>) => {
    const res = await fetch(`/api/cabs/${cabId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      showToast("Cab booking updated");
      loadAll();
    }
  };

  const createStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingStaffId) {
      const payload: Record<string, unknown> = {
        user_id: editingStaffId,
        full_name: staffForm.full_name,
        email: staffForm.email,
        phone: staffForm.phone,
        role: staffForm.role,
        department: staffForm.department,
        vehicle_info: staffForm.vehicle_info,
      };
      if (staffForm.password.trim()) {
        payload.password = staffForm.password;
      }
      const res = await fetch("/api/admin/staff", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        showToast("Staff details updated");
        setEditingStaffId(null);
        setStaffForm({
          full_name: "",
          email: "",
          phone: "",
          password: "",
          role: "employee",
          department: "Operations",
          vehicle_info: "",
        });
        loadAll();
      } else {
        showToast((await res.json()).error || "Failed to update staff");
      }
      return;
    }

    const res = await fetch("/api/admin/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(staffForm),
    });
    if (res.ok) {
      showToast("Staff account created");
      setStaffForm({
        full_name: "",
        email: "",
        phone: "",
        password: "",
        role: "employee",
        department: "Operations",
        vehicle_info: "",
      });
      loadAll();
    } else {
      showToast((await res.json()).error || "Failed to add staff");
    }
  };

  const toggleStaffActive = async (userId: string, active: number) => {
    const res = await fetch("/api/admin/staff", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: userId, is_active: !active }),
    });
    if (res.ok) {
      showToast(active ? "Staff member suspended" : "Staff member activated");
      loadAll();
    } else {
      showToast((await res.json()).error || "Could not update staff status");
    }
  };

  const deleteStaff = async (userId: string, fullName: string) => {
    const res = await fetch(`/api/admin/staff?user_id=${encodeURIComponent(userId)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      showToast(`Removed ${fullName} from staff`);
      loadAll();
    } else {
      showToast((await res.json()).error || "Could not remove staff member");
    }
  };

  const deleteCustomer = async (customerId: string, name: string) => {
    const res = await fetch(`/api/admin/customers?id=${encodeURIComponent(customerId)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      showToast(`Removed customer ${name}`);
      loadAll();
    } else {
      showToast((await res.json()).error || "Could not remove customer");
    }
  };

  const togglePermission = async (perm: any, field: "can_view" | "can_create" | "can_edit" | "can_delete") => {
    const nextVal = !Boolean(perm[field]);
    setPermissions((prev) =>
      prev.map((p) => (p.id === perm.id ? { ...p, [field]: nextVal } : p))
    );
    const res = await fetch("/api/admin/staff", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        permission_id: perm.id,
        can_view: field === "can_view" ? nextVal : Boolean(perm.can_view),
        can_create: field === "can_create" ? nextVal : Boolean(perm.can_create),
        can_edit: field === "can_edit" ? nextVal : Boolean(perm.can_edit),
        can_delete: field === "can_delete" ? nextVal : Boolean(perm.can_delete),
      }),
    });
    if (res.ok) {
      showToast(`Updated ${perm.role.toUpperCase()} → ${perm.module} permissions`);
      await Promise.all([loadAll(), refreshUser()]);
    } else {
      loadAll();
      showToast((await res.json()).error || "Could not update permission");
    }
  };

  const toggleProductVisibility = async (productId: string, currentlyActive: boolean) => {
    const res = await fetch(`/api/products/${productId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !currentlyActive }),
    });
    if (res.ok) {
      showToast(currentlyActive ? "Product stock hidden from website" : "Product is now public on store");
      await loadAll();
      await refreshStorefront(true);
    } else {
      showToast((await res.json()).error || "Could not update visibility");
    }
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    if (res.ok) {
      showToast("Store & WhatsApp settings saved sitewide");
      await loadAll();
      await refreshStorefront(true);
    }
  };

  const riders = staff.filter((s) => s.role === "delivery");

  const tabs: Array<{ id: AdminTab; label: string; icon: any }> = [
    { id: "overview", label: "Overview & Reports", icon: BarChart3 },
    { id: "products", label: "Products & Stock", icon: Package },
    { id: "categories", label: "Categories", icon: Layers },
    { id: "orders", label: "Orders", icon: Tag },
    { id: "cabs", label: "Cab Bookings", icon: Car },
    { id: "staff", label: "Staff & Customers", icon: Users },
    { id: "marketing", label: "Offers, Banners & Reviews", icon: FolderPlus },
    { id: "settings", label: "Store & WhatsApp", icon: Settings },
  ];

  const maxRev = Math.max(
    1,
    ...(analytics?.revenueSeries || []).map((d: any) => Number(d.revenue || 0))
  );

  return (
    <div className="space-y-6">
      {/* Nav Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                  tab === t.id
                    ? "bg-[#3B006B] text-[#FFFFFF]"
                    : "bg-white border border-[#E5E8F0] text-[#1A1D21] hover:border-[#3B006B]"
                }`}
              >
                <Icon className="w-3.5 h-3.5 text-[#0C831F]" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
        <button
          onClick={loadAll}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-[#E5E8F0] text-xs font-semibold cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      {/* OVERVIEW */}
      {tab === "overview" && analytics && (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#FFFFFF] border border-[#E5E8F0] rounded-2xl p-5">
              <div className="text-xs text-[#64748B]">Daily Revenue</div>
              <div className="text-3xl font-bold text-[#3B006B] mt-1">
                ₹{Number(analytics.revenue.daily.revenue).toFixed(0)}
              </div>
              <div className="text-xs text-[#3B006B] mt-1">{analytics.revenue.daily.orders} order(s) today</div>
            </div>
            <div className="bg-[#FFFFFF] border border-[#E5E8F0] rounded-2xl p-5">
              <div className="text-xs text-[#64748B]">Weekly Revenue (7d)</div>
              <div className="text-3xl font-bold text-[#3B006B] mt-1">
                ₹{Number(analytics.revenue.weekly.revenue).toFixed(0)}
              </div>
              <div className="text-xs text-[#3B006B] mt-1">{analytics.revenue.weekly.orders} order(s)</div>
            </div>
            <div className="bg-[#FFFFFF] border border-[#E5E8F0] rounded-2xl p-5">
              <div className="text-xs text-[#64748B]">Monthly Revenue (30d)</div>
              <div className="text-3xl font-bold text-[#3B006B] mt-1">
                ₹{Number(analytics.revenue.monthly.revenue).toFixed(0)}
              </div>
              <div className="text-xs text-[#3B006B] mt-1">{analytics.revenue.monthly.orders} order(s)</div>
            </div>
            <div className="bg-[#FFFFFF] border border-[#E5E8F0] rounded-2xl p-5">
              <div className="text-xs text-[#64748B]">Active Catalog & Customers</div>
              <div className="text-3xl font-bold text-[#3B006B] mt-1">
                {analytics.counts.active_products} / {analytics.counts.total_customers}
              </div>
              <div className="text-xs text-[#3B006B] mt-1">
                {analytics.counts.active_cabs} active cab(s) • {analytics.counts.low_stock_count} low-stock
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#E5E8F0] rounded-3xl p-6 space-y-4">
              <h2 className="text-2xl font-bold text-[#3B006B]">
                Sales Revenue Trend
              </h2>
              <div className="space-y-3">
                {(analytics.revenueSeries || []).map((row: any) => (
                  <div key={row.day} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-[#1A1D21]">{row.day}</span>
                      <span className="font-bold text-[#3B006B]">
                        ₹{Number(row.revenue).toFixed(0)} ({row.orders} orders)
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-[#F4F6FB] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#3B006B]"
                        style={{ width: `${Math.round((Number(row.revenue) / maxRev) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#FFFFFF] border border-[#E5E8F0] rounded-3xl p-6 space-y-4">
              <h2 className="text-2xl font-bold text-[#3B006B]">
                Most Bought Categories
              </h2>
              <div className="space-y-3">
                {(analytics.categoryBreakdown || []).map((c: any) => (
                  <div
                    key={c.category_name}
                    className="p-3 rounded-2xl bg-white border border-[#E5E8F0] flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-bold text-[#3B006B]">{c.category_name}</div>
                      <div className="text-[#64748B]">{c.units} units sold</div>
                    </div>
                    <div className="font-bold text-sm text-[#3B006B]">₹{Number(c.revenue).toFixed(0)}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-[#FFFFFF] border border-[#E5E8F0] rounded-3xl p-6 space-y-4">
            <h2 className="text-2xl font-bold text-[#3B006B]">
              Most Bought Items
            </h2>
            {(analytics.topProducts || []).length === 0 ? (
              <p className="text-xs text-[#64748B]">No completed order items yet.</p>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {(analytics.topProducts || []).map((item: any, idx: number) => (
                  <div
                    key={item.product_name}
                    className="p-3.5 rounded-2xl bg-[#F4F6FB] border border-[#E5E8F0] flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-[#1A1D21] truncate">
                        #{idx + 1} {item.product_name}
                      </div>
                      <div className="text-[#64748B]">
                        {item.units} units bought {item.unit ? `• ${item.unit}` : ""}
                      </div>
                    </div>
                    <div className="font-extrabold text-sm text-[#0C831F] shrink-0">
                      ₹{Number(item.revenue).toFixed(0)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* PRODUCTS & INVENTORY */}
      {tab === "products" && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={saveProduct}
            className="lg:col-span-4 bg-[#FFFFFF] border border-[#E5E8F0] rounded-3xl p-6 space-y-3.5"
          >
            <h2 className="text-2xl font-bold text-[#3B006B]">
              {editingProdId ? "Edit Product" : "Add New Product"}
            </h2>
            <input
              required
              value={prodForm.name}
              onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
              placeholder="Product Name"
              className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs"
            />
            <select
              value={prodForm.category_id}
              onChange={(e) => setProdForm({ ...prodForm, category_id: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <textarea
              required
              rows={3}
              value={prodForm.description}
              onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })}
              placeholder="Product Description"
              className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                required
                type="number"
                step="0.01"
                value={prodForm.price}
                onChange={(e) => setProdForm({ ...prodForm, price: e.target.value })}
                placeholder="Price ₹"
                className="px-3 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs"
              />
              <input
                type="number"
                step="0.01"
                value={prodForm.mrp}
                onChange={(e) => setProdForm({ ...prodForm, mrp: e.target.value })}
                placeholder="MRP ₹"
                className="px-3 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs"
              />
              <input
                required
                type="number"
                value={prodForm.quantity_available}
                onChange={(e) => setProdForm({ ...prodForm, quantity_available: e.target.value })}
                placeholder="Stock"
                className="px-3 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs"
              />
            </div>
            <input
              required
              value={prodForm.unit}
              onChange={(e) => setProdForm({ ...prodForm, unit: e.target.value })}
              placeholder="Unit (e.g. 1 kg, 500 ml, 1 packet)"
              className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs"
            />
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold block">Product Image (Upload or Path)</label>
              <input
                value={prodForm.image_url}
                onChange={(e) => setProdForm({ ...prodForm, image_url: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs"
              />
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F4F6FB] border border-[#0C831F] text-[11px] font-bold text-[#3B006B] cursor-pointer">
                <ImagePlus className="w-3.5 h-3.5" />
                <span>{uploadingImg ? "Uploading..." : "Upload Image File"}</span>
                <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
              </label>
            </div>
            <label className="flex items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={prodForm.is_featured}
                onChange={(e) => setProdForm({ ...prodForm, is_featured: e.target.checked })}
              />
              <span>Feature on Homepage</span>
            </label>
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-full bg-[#3B006B] text-[#FFFFFF] text-xs font-bold cursor-pointer"
              >
                {editingProdId ? "Save Changes" : "Create Product"}
              </button>
              {editingProdId && (
                <button
                  type="button"
                  onClick={() => setEditingProdId(null)}
                  className="px-4 py-2.5 rounded-full border border-[#E5E8F0] text-xs cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-8 bg-[#FFFFFF] border border-[#E5E8F0] rounded-3xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F4F6FB] text-[#3B006B] uppercase">
                <tr>
                  <th className="p-4">Product</th>
                  <th className="p-4">Category</th>
                  <th className="p-4">Price</th>
                  <th className="p-4">Stock</th>
                  <th className="p-4">Store Visibility</th>
                  <th className="p-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id} className="border-t border-[#E5E8F0]">
                    <td className="p-4 flex items-center gap-2.5">
                      <img src={p.image_url} alt={p.name} className="w-10 h-10 rounded-lg object-cover" />
                      <div>
                        <div className="font-bold text-[#1A1D21]">{p.name}</div>
                        <div className="text-[11px] text-[#64748B]">{p.unit}</div>
                      </div>
                    </td>
                    <td className="p-4">{p.category_name}</td>
                    <td className="p-4 font-bold text-[#3B006B]">₹{p.price}</td>
                    <td className="p-4">{p.quantity_available}</td>
                    <td className="p-4">
                      <button
                        type="button"
                        onClick={() => toggleProductVisibility(p.id, Boolean(p.is_active))}
                        className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                          p.is_active
                            ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                            : "bg-amber-100 text-amber-800 hover:bg-amber-200"
                        }`}
                      >
                        {p.is_active ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                        <span>{p.is_active ? "Public • Hide" : "Hidden • Go Public"}</span>
                      </button>
                    </td>
                    <td className="p-4 flex items-center gap-2">
                      <button
                        onClick={() => {
                          setEditingProdId(p.id);
                          setProdForm({
                            name: p.name,
                            category_id: p.category_id,
                            description: p.description,
                            price: String(p.price),
                            mrp: p.mrp ? String(p.mrp) : "",
                            unit: p.unit,
                            image_url: p.image_url,
                            quantity_available: String(p.quantity_available),
                            is_featured: Boolean(p.is_featured),
                          });
                        }}
                        className="px-3 py-1 rounded-full bg-[#F4F6FB] font-semibold text-[#3B006B] cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => deleteProduct(p.id)}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded-full cursor-pointer"
                        aria-label="Delete product"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CATEGORIES */}
      {tab === "categories" && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={createCategory}
            className="lg:col-span-4 bg-[#FFFFFF] border border-[#E5E8F0] rounded-3xl p-6 space-y-3.5"
          >
            <h2 className="text-2xl font-bold text-[#3B006B]">
              {editingCatId ? "Edit Category" : "New Category"}
            </h2>
            <input
              required
              value={catForm.name}
              onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
              placeholder="Category Name"
              className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs"
            />
            <textarea
              rows={2}
              value={catForm.description}
              onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
              placeholder="Description"
              className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs"
            />
            <div className="space-y-1.5">
              <input
                value={catForm.image_url}
                onChange={(e) => setCatForm({ ...catForm, image_url: e.target.value })}
                placeholder="Image URL"
                className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs"
              />
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F4F6FB] border border-[#0C831F] text-[11px] font-bold text-[#3B006B] cursor-pointer">
                <ImagePlus className="w-3.5 h-3.5" />
                <span>{uploadingImg ? "Uploading..." : "Upload Category Image"}</span>
                <input type="file" accept="image/*" onChange={handleCategoryImageUpload} className="hidden" />
              </label>
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-full bg-[#3B006B] text-[#FFFFFF] text-xs font-bold cursor-pointer"
              >
                {editingCatId ? "Save Category" : "Add Category"}
              </button>
              {editingCatId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCatId(null);
                    setCatForm({ name: "", description: "", image_url: "/assets/cat-general.jpg", display_order: "5" });
                  }}
                  className="px-4 py-2.5 rounded-full border border-[#E5E8F0] text-xs cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
          <div className="lg:col-span-8 grid sm:grid-cols-2 gap-4">
            {categories.map((c) => (
              <div key={c.id} className="bg-[#FFFFFF] border border-[#E5E8F0] rounded-2xl p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img src={c.image_url} alt={c.name} className="w-14 h-14 rounded-xl object-cover" />
                  <div>
                    <div className="font-bold text-sm text-[#3B006B]">{c.name}</div>
                    <div className="text-[11px] text-[#64748B]">{c.product_count ?? 0} products</div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => {
                      setEditingCatId(c.id);
                      setCatForm({
                        name: c.name,
                        description: c.description || "",
                        image_url: c.image_url,
                        display_order: String(c.display_order || 5),
                      });
                    }}
                    className="px-3 py-1 rounded-full bg-[#F4F6FB] font-semibold text-xs text-[#3B006B] cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => deleteCategory(c.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-full cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ORDERS */}
      {tab === "orders" && (
        <div className="space-y-4">
          {orders.map((ord) => (
            <div key={ord.id} className="bg-[#FFFFFF] border border-[#E5E8F0] rounded-2xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-lg text-[#3B006B]">{ord.order_number}</div>
                  <div className="text-xs text-[#64748B]">
                    {ord.customer_name} ({ord.customer_phone}) • {ord.delivery_address}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-lg text-[#3B006B]">₹{ord.total_amount}</div>
                  <div className="text-[11px] uppercase font-bold text-[#3B006B]">
                    {ord.order_status.replace(/_/g, " ")}
                  </div>
                </div>
              </div>
              <div className="text-xs text-[#64748B]">
                {ord.items.map((i: any) => `${i.product_name} ×${i.quantity}`).join(" • ")}
              </div>
              <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-[#E5E8F0]">
                <select
                  value={ord.order_status}
                  onChange={(e) => updateOrder(ord.id, { order_status: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs"
                >
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="preparing">Preparing</option>
                  <option value="ready_for_pickup">Ready for Pickup</option>
                  <option value="out_for_delivery">Out for Delivery</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                </select>
                <select
                  value={ord.assigned_delivery_id || ""}
                  onChange={(e) => updateOrder(ord.id, { assigned_delivery_id: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs"
                >
                  <option value="">Assign Delivery Partner...</option>
                  {riders.map((r) => (
                    <option key={r.user_id} value={r.user_id}>
                      {r.full_name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* CABS */}
      {tab === "cabs" && (
        <div className="space-y-3">
          {cabs.map((c) => (
            <div key={c.id} className="bg-[#FFFFFF] border border-[#E5E8F0] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="font-bold text-sm text-[#3B006B]">
                  {c.booking_code} • {c.customer_name} ({c.customer_phone})
                </div>
                <div className="text-xs text-[#64748B]">
                  {c.pickup_location} → {c.destination} • {c.ride_type} (Est. ₹{c.estimated_fare})
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <select
                  value={c.status}
                  onChange={(e) =>
                    updateCab(c.id, {
                      status: e.target.value,
                      driver_name: c.driver_name || "Ramesh Goud",
                      driver_phone: c.driver_phone || "+919848055112",
                    })
                  }
                  className="px-3 py-1.5 rounded-xl bg-white border border-[#E5E8F0] text-xs"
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

      {/* STAFF, CUSTOMERS & PERMISSIONS */}
      {tab === "staff" && (
        <div className="space-y-8">
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={createStaff}
              className="lg:col-span-4 bg-[#FFFFFF] border border-[#E5E8F0] rounded-3xl p-6 space-y-3"
            >
              <h2 className="text-2xl font-bold text-[#3B006B]">
                {editingStaffId ? "Edit Staff Member" : "Create Staff Account"}
              </h2>
              <input
                required
                value={staffForm.full_name}
                onChange={(e) => setStaffForm({ ...staffForm, full_name: e.target.value })}
                placeholder="Full Name"
                className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs"
              />
              <input
                required
                type="email"
                value={staffForm.email}
                onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
                placeholder="Email"
                className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs"
              />
              <input
                value={staffForm.phone}
                onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })}
                placeholder="Phone"
                className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs"
              />
              <select
                value={staffForm.role}
                onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs"
              >
                <option value="manager">Manager</option>
                <option value="employee">Employee</option>
                <option value="delivery">Delivery Personnel</option>
                <option value="admin">Admin</option>
              </select>
              <input
                value={staffForm.department}
                onChange={(e) => setStaffForm({ ...staffForm, department: e.target.value })}
                placeholder="Department"
                className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs"
              />
              <input
                required={!editingStaffId}
                minLength={editingStaffId ? undefined : 6}
                type="password"
                value={staffForm.password}
                onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })}
                placeholder={editingStaffId ? "New Password (leave blank to keep)" : "Initial Password (6+ chars)"}
                className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-full bg-[#3B006B] text-[#FFFFFF] text-xs font-bold cursor-pointer"
                >
                  {editingStaffId ? "Save Changes" : (
                    <>
                      <Plus className="w-3.5 h-3.5 inline mr-1" />
                      Add Staff Member
                    </>
                  )}
                </button>
                {editingStaffId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingStaffId(null);
                      setStaffForm({
                        full_name: "",
                        email: "",
                        phone: "",
                        password: "",
                        role: "employee",
                        department: "Operations",
                        vehicle_info: "",
                      });
                    }}
                    className="px-4 py-2.5 rounded-full border border-[#E5E8F0] text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="lg:col-span-8 space-y-4">
              <div className="bg-[#FFFFFF] border border-[#E5E8F0] rounded-3xl overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F4F6FB] text-[#3B006B] uppercase">
                    <tr>
                      <th className="p-3.5">Staff Member</th>
                      <th className="p-3.5">Role</th>
                      <th className="p-3.5">Code</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {staff.map((s) => (
                      <tr key={s.user_id} className="border-t border-[#E5E8F0]">
                        <td className="p-3.5">
                          <div className="font-bold">{s.full_name}</div>
                          <div className="text-[11px] text-[#64748B]">{s.email}</div>
                        </td>
                        <td className="p-3.5 uppercase font-bold text-[#3B006B]">{s.role}</td>
                        <td className="p-3.5">{s.employee_code}</td>
                        <td className="p-3.5">
                          <button
                            onClick={() => toggleStaffActive(s.user_id, s.is_active)}
                            className={`px-3 py-1 rounded-full font-bold cursor-pointer ${
                              s.is_active ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-700"
                            }`}
                          >
                            {s.is_active ? "Active" : "Suspended"}
                          </button>
                        </td>
                        <td className="p-3.5 flex items-center gap-1.5">
                          <button
                            onClick={() => {
                              setEditingStaffId(s.user_id);
                              setStaffForm({
                                full_name: s.full_name,
                                email: s.email,
                                phone: s.phone || "",
                                password: "",
                                role: s.role,
                                department: s.department || "Operations",
                                vehicle_info: s.vehicle_info || "",
                              });
                            }}
                            className="px-3 py-1 rounded-full bg-[#F4F6FB] font-semibold text-[#3B006B] cursor-pointer"
                          >
                            Edit
                          </button>
                          {s.user_id !== currentUserId && (
                            <button
                              onClick={() => deleteStaff(s.user_id, s.full_name)}
                              title={`Remove ${s.full_name}`}
                              className="p-1.5 text-red-600 hover:bg-red-50 rounded-full cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Role Permissions Matrix */}
              <div className="bg-[#FFFFFF] border border-[#E5E8F0] rounded-3xl p-5 space-y-3 overflow-x-auto">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-[#3B006B]">
                    <Shield className="w-4 h-4 text-[#0C831F]" />
                    <h3 className="text-xl font-bold">Role Permissions Matrix</h3>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(["all", "manager", "employee", "delivery", "admin"] as const).map((rf) => (
                      <button
                        key={rf}
                        type="button"
                        onClick={() => setPermRoleFilter(rf)}
                        className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase cursor-pointer ${
                          permRoleFilter === rf
                            ? "bg-[#3B006B] text-white"
                            : "bg-[#F4F6FB] text-[#3B006B]"
                        }`}
                      >
                        {rf}
                      </button>
                    ))}
                  </div>
                </div>
                <table className="w-full text-left text-xs">
                  <thead className="text-[#64748B] border-b border-[#E5E8F0]">
                    <tr>
                      <th className="py-2">Role</th>
                      <th className="py-2">Module</th>
                      <th className="py-2">View</th>
                      <th className="py-2">Create</th>
                      <th className="py-2">Edit</th>
                      <th className="py-2">Delete</th>
                    </tr>
                  </thead>
                  <tbody>
                    {permissions
                      .filter((perm) => permRoleFilter === "all" || perm.role === permRoleFilter)
                      .map((perm) => {
                      const locked = perm.role === "admin" && (perm.module === "staff" || perm.module === "settings");
                      return (
                        <tr key={perm.id} className="border-b border-[#F2EDE2]">
                          <td className="py-2 font-bold uppercase text-[#3B006B]">{perm.role}</td>
                          <td className="py-2">{perm.module}</td>
                          {(["can_view", "can_create", "can_edit", "can_delete"] as const).map((field) => (
                            <td key={field} className="py-2">
                              <input
                                type="checkbox"
                                disabled={locked}
                                checked={Boolean(perm[field])}
                                onChange={() => togglePermission(perm, field)}
                                className={locked ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
                              />
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Customers Directory */}
              <div className="bg-[#FFFFFF] border border-[#E5E8F0] rounded-3xl p-5 space-y-3">
                <h3 className="text-xl font-bold text-[#3B006B]">
                  Customer Accounts ({customers.length})
                </h3>
                <div className="grid sm:grid-cols-2 gap-3">
                  {customers.map((c) => (
                    <div
                      key={c.id}
                      className="p-3 rounded-xl bg-white border border-[#E5E8F0] text-xs flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-[#3B006B]">{c.name}</div>
                        <div className="text-[#64748B]">{c.phone} • {c.total_orders} order(s)</div>
                        <div className="text-[#64748B] truncate">{c.default_address}</div>
                      </div>
                      <button
                        onClick={() => deleteCustomer(c.id, c.name)}
                        title={`Delete ${c.name}`}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded-full shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* OFFERS & BANNERS */}
      {tab === "marketing" && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-[#FFFFFF] border border-[#E5E8F0] rounded-3xl p-6 space-y-4">
            <h2 className="text-2xl font-bold text-[#3B006B]">
              Offers & Promo Codes
            </h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await fetch("/api/admin/offers", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(offerForm),
                });
                if (res.ok) {
                  showToast("Offer published");
                  setOfferForm({
                    code: "",
                    title: "",
                    description: "",
                    discount_type: "percent",
                    discount_value: "10",
                    min_order_amount: "299",
                  });
                  await loadAll();
                  await refreshStorefront(true);
                }
              }}
              className="grid grid-cols-2 gap-2.5"
            >
              <input
                required
                value={offerForm.code}
                onChange={(e) => setOfferForm({ ...offerForm, code: e.target.value })}
                placeholder="CODE (e.g. SAVE20)"
                className="px-3 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs uppercase"
              />
              <input
                required
                value={offerForm.title}
                onChange={(e) => setOfferForm({ ...offerForm, title: e.target.value })}
                placeholder="Offer Title"
                className="px-3 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs"
              />
              <select
                value={offerForm.discount_type}
                onChange={(e) => setOfferForm({ ...offerForm, discount_type: e.target.value })}
                className="px-3 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs"
              >
                <option value="percent">Percent (%)</option>
                <option value="flat">Flat (₹)</option>
              </select>
              <input
                required
                type="number"
                value={offerForm.discount_value}
                onChange={(e) => setOfferForm({ ...offerForm, discount_value: e.target.value })}
                placeholder="Value"
                className="px-3 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs"
              />
              <button
                type="submit"
                className="col-span-2 py-2.5 rounded-full bg-[#3B006B] text-[#FFFFFF] text-xs font-bold cursor-pointer"
              >
                Create Offer
              </button>
            </form>
            <div className="space-y-2">
              {offers.map((o) => (
                <div key={o.id} className="p-3 rounded-xl bg-white border border-[#E5E8F0] flex justify-between items-center text-xs">
                  <div>
                    <strong className="text-[#3B006B]">{o.code}</strong> — {o.title}
                  </div>
                  <button
                    onClick={async () => {
                      await fetch(`/api/admin/offers?id=${o.id}`, { method: "DELETE" });
                      await loadAll();
                      await refreshStorefront(true);
                    }}
                    className="text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[#FFFFFF] border border-[#E5E8F0] rounded-3xl p-6 space-y-4">
            <h2 className="text-2xl font-bold text-[#3B006B]">
              Homepage Promotional Banners
            </h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await fetch("/api/admin/banners", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(bannerForm),
                });
                if (res.ok) {
                  showToast("Banner added");
                  setBannerForm({
                    title: "",
                    subtitle: "",
                    badge: "SEASONAL",
                    cta_text: "Shop Now",
                    cta_link: "/products",
                    image_url: "/assets/hero-harvest.jpg",
                  });
                  await loadAll();
                  await refreshStorefront(true);
                }
              }}
              className="space-y-2.5"
            >
              <input
                required
                value={bannerForm.title}
                onChange={(e) => setBannerForm({ ...bannerForm, title: e.target.value })}
                placeholder="Banner Headline"
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs"
              />
              <input
                value={bannerForm.subtitle}
                onChange={(e) => setBannerForm({ ...bannerForm, subtitle: e.target.value })}
                placeholder="Banner Subtitle"
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-full bg-[#3B006B] text-[#FFFFFF] text-xs font-bold cursor-pointer"
              >
                Publish Homepage Banner
              </button>
            </form>
            <div className="space-y-2">
              {banners.map((b) => (
                <div key={b.id} className="p-3 rounded-xl bg-white border border-[#E5E8F0] flex justify-between items-center text-xs">
                  <div>
                    <strong className="text-[#3B006B]">{b.title}</strong>
                  </div>
                  <button
                    onClick={async () => {
                      await fetch(`/api/admin/banners?id=${b.id}`, { method: "DELETE" });
                      await loadAll();
                      await refreshStorefront(true);
                    }}
                    className="text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Customer Reviews (Loved by Locals) */}
          <div className="lg:col-span-2 bg-[#FFFFFF] border border-[#E5E8F0] rounded-3xl p-6 space-y-5">
            <h2 className="text-2xl font-bold text-[#3B006B]">
              Customer Reviews (Homepage &ldquo;Loved by Locals&rdquo;)
            </h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const method = editingReviewId ? "PATCH" : "POST";
                const payload = editingReviewId
                  ? { ...reviewForm, id: editingReviewId, rating: Number(reviewForm.rating) }
                  : { ...reviewForm, rating: Number(reviewForm.rating) };
                const res = await fetch("/api/admin/testimonials", {
                  method,
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(payload),
                });
                if (res.ok) {
                  showToast(editingReviewId ? "Customer review updated" : "Customer review added");
                  setEditingReviewId(null);
                  setReviewForm({
                    customer_name: "",
                    neighborhood: "",
                    rating: "5",
                    quote: "",
                    is_active: true,
                  });
                  await loadAll();
                  await refreshStorefront(true);
                } else {
                  showToast((await res.json()).error || "Could not save review");
                }
              }}
              className="grid sm:grid-cols-12 gap-3"
            >
              <input
                required
                value={reviewForm.customer_name}
                onChange={(e) => setReviewForm({ ...reviewForm, customer_name: e.target.value })}
                placeholder="Customer Name"
                className="sm:col-span-4 px-3 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs"
              />
              <input
                required
                value={reviewForm.neighborhood}
                onChange={(e) => setReviewForm({ ...reviewForm, neighborhood: e.target.value })}
                placeholder="Area / Neighborhood"
                className="sm:col-span-3 px-3 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs"
              />
              <select
                value={reviewForm.rating}
                onChange={(e) => setReviewForm({ ...reviewForm, rating: e.target.value })}
                className="sm:col-span-2 px-3 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs"
              >
                <option value="5">5 Stars</option>
                <option value="4">4 Stars</option>
                <option value="3">3 Stars</option>
                <option value="2">2 Stars</option>
                <option value="1">1 Star</option>
              </select>
              <label className="sm:col-span-3 flex items-center gap-2 text-xs font-semibold px-2">
                <input
                  type="checkbox"
                  checked={reviewForm.is_active}
                  onChange={(e) => setReviewForm({ ...reviewForm, is_active: e.target.checked })}
                />
                <span>Visible on Homepage</span>
              </label>
              <textarea
                required
                rows={2}
                value={reviewForm.quote}
                onChange={(e) => setReviewForm({ ...reviewForm, quote: e.target.value })}
                placeholder="Customer review quote..."
                className="sm:col-span-9 px-3 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs"
              />
              <div className="sm:col-span-3 flex gap-2 items-center">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-full bg-[#3B006B] text-[#FFFFFF] text-xs font-bold cursor-pointer"
                >
                  {editingReviewId ? "Save Review" : "Add Review"}
                </button>
                {editingReviewId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingReviewId(null);
                      setReviewForm({
                        customer_name: "",
                        neighborhood: "",
                        rating: "5",
                        quote: "",
                        is_active: true,
                      });
                    }}
                    className="px-3 py-2.5 rounded-full border border-[#E5E8F0] text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="grid sm:grid-cols-2 gap-3">
              {testimonials.map((t) => (
                <div
                  key={t.id}
                  className="p-4 rounded-2xl bg-[#F4F6FB] border border-[#E5E8F0] flex justify-between items-start gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="font-bold text-[#3B006B]">
                      {t.customer_name}{" "}
                      <span className="font-normal text-[#64748B]">• {t.neighborhood} ({t.rating}★)</span>
                    </div>
                    <p className="text-[#1A1D21] italic">“{t.quote}”</p>
                    {!t.is_active && (
                      <span className="inline-block px-2 py-0.5 rounded bg-red-100 text-red-700 text-[10px] font-bold">
                        Hidden
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => {
                        setEditingReviewId(t.id);
                        setReviewForm({
                          customer_name: t.customer_name,
                          neighborhood: t.neighborhood,
                          rating: String(t.rating),
                          quote: t.quote,
                          is_active: Boolean(t.is_active),
                        });
                      }}
                      className="px-3 py-1 rounded-full bg-white font-semibold text-[#3B006B] cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      onClick={async () => {
                        await fetch(`/api/admin/testimonials?id=${t.id}`, { method: "DELETE" });
                        showToast("Customer review removed");
                        await loadAll();
                        await refreshStorefront(true);
                      }}
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded-full cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* STORE & WHATSAPP SETTINGS */}
      {tab === "settings" && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={saveSettings}
            className="lg:col-span-7 bg-[#FFFFFF] border border-[#E5E8F0] rounded-3xl p-6 space-y-4"
          >
            <h2 className="text-2xl font-bold text-[#3B006B]">
              Store, Delivery & WhatsApp Settings
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Official WhatsApp Number (digits with country code)
                </label>
                <input
                  value={settings.whatsapp_number || ""}
                  onChange={(e) => setSettings({ ...settings, whatsapp_number: e.target.value })}
                  placeholder="918977355455"
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Store Name</label>
                <input
                  value={settings.store_name || ""}
                  onChange={(e) => setSettings({ ...settings, store_name: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Delivery Charge (₹)</label>
                <input
                  type="number"
                  value={settings.delivery_charge || "40"}
                  onChange={(e) => setSettings({ ...settings, delivery_charge: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Free Delivery Threshold (₹)</label>
                <input
                  type="number"
                  value={settings.free_delivery_threshold || "499"}
                  onChange={(e) =>
                    setSettings({ ...settings, free_delivery_threshold: e.target.value })
                  }
                  className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Homepage Hero Headline</label>
              <input
                value={settings.hero_title || ""}
                onChange={(e) => setSettings({ ...settings, hero_title: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Homepage Hero Subtitle</label>
              <textarea
                rows={2}
                value={settings.hero_subtitle || ""}
                onChange={(e) => setSettings({ ...settings, hero_subtitle: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Store Address</label>
              <input
                value={settings.store_address || ""}
                onChange={(e) => setSettings({ ...settings, store_address: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">About Page Narrative</label>
              <textarea
                rows={3}
                value={settings.about_text || ""}
                onChange={(e) => setSettings({ ...settings, about_text: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-3 rounded-full bg-[#3B006B] text-[#FFFFFF] text-xs font-bold cursor-pointer"
            >
              Save All Website Settings
            </button>
          </form>

          <div className="lg:col-span-5 bg-[#FFFFFF] border border-[#E5E8F0] rounded-3xl p-6 space-y-3">
            <h3 className="text-2xl font-bold text-[#3B006B]">
              Recent WhatsApp Dispatch Log
            </h3>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {waLogs.map((log) => (
                <div key={log.id} className="p-3 rounded-xl bg-white border border-[#E5E8F0] text-xs space-y-1">
                  <div className="flex justify-between font-bold text-[#3B006B]">
                    <span>{log.context}</span>
                    <span className="uppercase text-[10px] text-[#3B006B]">{log.status}</span>
                  </div>
                  <p className="text-[#64748B] whitespace-pre-line line-clamp-3">{log.message}</p>
                </div>
              ))}
              {waLogs.length === 0 && (
                <p className="text-xs text-[#64748B]">New order & cab WhatsApp dispatches appear here.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminPage() {
  return (
    <PortalGate
      allowedRoles={["admin"]}
      title="Executive Admin Dashboard"
      subtitle="Complete control over catalog, orders, cabs, staff permissions, banners, and WhatsApp settings"
    >
      {(u) => <AdminWorkspace currentUserId={u.id} />}
    </PortalGate>
  );
}
