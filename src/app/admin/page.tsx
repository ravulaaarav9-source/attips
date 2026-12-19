"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BarChart3,
  Boxes,
  Building2,
  Car,
  ClipboardList,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareWarning,
  Package,
  Plus,
  Printer,
  RefreshCw,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Tag,
  Trash2,
  Truck,
  Undo2,
  Upload,
  Users,
  X,
} from "lucide-react";
import { PortalGate } from "@/components/PortalGate";
import { useStore, type AuthUser } from "@/context/StoreContext";

type AdminTab =
  | "dashboard"
  | "products"
  | "offers"
  | "new_order"
  | "customers"
  | "orders"
  | "requests"
  | "delivery"
  | "suppliers"
  | "packing"
  | "employees"
  | "stock"
  | "reports"
  | "settings";

const SIDEBAR_ITEMS: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "products", label: "Products", icon: Package },
  { id: "offers", label: "Offers & Promotions", icon: Tag },
  { id: "new_order", label: "New Order / Billing", icon: ShoppingCart },
  { id: "customers", label: "Customers", icon: Users },
  { id: "orders", label: "Orders", icon: ClipboardList },
  { id: "requests", label: "Customer Requests", icon: MessageSquareWarning },
  { id: "delivery", label: "Delivery Partners", icon: Truck },
  { id: "suppliers", label: "Vendors / Suppliers", icon: Building2 },
  { id: "packing", label: "Packing List", icon: Boxes },
  { id: "employees", label: "Employees", icon: ShieldCheck },
  { id: "stock", label: "Stock Management", icon: RefreshCw },
  { id: "reports", label: "Reports & Analytics", icon: BarChart3 },
  { id: "settings", label: "Website & Security", icon: Settings },
];

const MODULE_LABELS: Record<string, string> = {
  analytics: "Revenue & Sales Analytics",
  orders: "Orders Queue & Assignment",
  inventory: "Inventory & Stock",
  products: "Product Catalog",
  categories: "Departments / Categories",
  cabs: "Cab Bookings",
  staff: "Staff Directory",
  customers: "Customers List",
  offers_banners: "Offers, Banners & Reviews",
  settings: "Store Settings",
  suppliers: "Vendors & Suppliers",
  complaints: "Customer Requests",
  tasks: "Employee Tasks",
};

function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number | null | undefined>>) {
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = [headers.map(esc).join(","), ...rows.map((r) => r.map(esc).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function AdminWorkspace({ currentUser }: { currentUser: AuthUser }) {
  const { showToast, refreshStorefront, refreshUser, logout } = useStore();
  const [tab, setTab] = useState<AdminTab>("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);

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
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [complaints, setComplaints] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [movements, setMovements] = useState<any[]>([]);

  // Filters & search (across all Admin tabs)
  const [prodSearch, setProdSearch] = useState("");
  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");
  const [customerSearch, setCustomerSearch] = useState("");
  const [resetPwdCustId, setResetPwdCustId] = useState<string | null>(null);
  const [resetPwdValue, setResetPwdValue] = useState("");
  const [offerSearch, setOfferSearch] = useState("");
  const [posSearch, setPosSearch] = useState("");
  const [requestSearch, setRequestSearch] = useState("");
  const [requestStatusFilter, setRequestStatusFilter] = useState("all");
  const [deliverySearch, setDeliverySearch] = useState("");
  const [cabStatusFilter, setCabStatusFilter] = useState("all");
  const [supplierSearch, setSupplierSearch] = useState("");
  const [packingSearch, setPackingSearch] = useState("");
  const [staffSearch, setStaffSearch] = useState("");
  const [taskSearch, setTaskSearch] = useState("");
  const [attSearch, setAttSearch] = useState("");
  const [permSearch, setPermSearch] = useState("");
  const [stockSearch, setStockSearch] = useState("");
  const [stockMoveTypeFilter, setStockMoveTypeFilter] = useState("all");
  const [catSearch, setCatSearch] = useState("");
  const [logSearch, setLogSearch] = useState("");

  // Product Form
  const [editingProdId, setEditingProdId] = useState<string | null>(null);
  const [prodForm, setProdForm] = useState({
    name: "",
    category_id: "",
    description: "",
    price: "",
    mrp: "",
    purchase_price: "",
    unit: "1 kg",
    sku: "",
    brand: "",
    subcategory: "",
    hsn_code: "",
    gst_rate: "0",
    batch_no: "",
    expiry_date: "",
    specifications: "",
    image_url: "/assets/prod-basmati.svg",
    quantity_available: "25",
    is_featured: true,
  });
  const [uploadingImg, setUploadingImg] = useState(false);

  // Bulk Import & Bulk Pricing
  const [csvText, setCsvText] = useState("");
  const [bulkPricing, setBulkPricing] = useState({
    category_id: "all",
    mode: "percent_inc",
    value: "5",
    reason: "Market rate update",
  });
  const [bulkPreview, setBulkPreview] = useState<any[] | null>(null);

  // Category Form
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catForm, setCatForm] = useState({
    name: "",
    description: "",
    image_url: "/assets/cat-general.jpg",
    display_order: "5",
  });

  // POS / New Order
  const [posCustomerName, setPosCustomerName] = useState("");
  const [posCustomerPhone, setPosCustomerPhone] = useState("");
  const [posAddress, setPosAddress] = useState("Walk-in Store Pickup");
  const [posSlot, setPosSlot] = useState("express");
  const [posCart, setPosCart] = useState<Array<{ product_id: string; name: string; price: number; quantity: number }>>([]);
  const [posProductId, setPosProductId] = useState("");

  // Supplier Form
  const [supplierForm, setSupplierForm] = useState({
    name: "",
    contact_person: "",
    phone: "",
    email: "",
    gstin: "",
    address: "",
    notes: "",
  });

  // Stock Movement Form
  const [stockMoveForm, setStockMoveForm] = useState({
    product_id: "",
    movement_type: "in",
    quantity: "10",
    supplier_id: "",
    unit_cost: "",
    batch_no: "",
    expiry_date: "",
    notes: "",
  });

  // Staff / Tasks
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
  const [taskForm, setTaskForm] = useState({
    assigned_to_user_id: "",
    title: "",
    description: "",
    priority: "medium",
    due_date: "",
  });

  // Offers, Banners, Reviews
  const [offerForm, setOfferForm] = useState({
    code: "",
    title: "",
    description: "",
    discount_type: "percent",
    discount_value: "10",
    min_order_amount: "299",
    starts_at: "",
    expires_at: "",
    usage_limit: "",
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
    const [aR, pR, cR, oR, cbR, stR, cuR, ofR, bnR, tmR, seR, supR, compR, tskR, attR, invR] =
      await Promise.all([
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
        fetch("/api/admin/suppliers", { cache: "no-store" }),
        fetch("/api/complaints", { cache: "no-store" }),
        fetch("/api/tasks", { cache: "no-store" }),
        fetch("/api/attendance", { cache: "no-store" }),
        fetch("/api/inventory", { cache: "no-store" }),
      ]);

    if (aR.ok) setAnalytics(await aR.json());
    if (pR.ok) {
      const pList = (await pR.json()).products || [];
      setProducts(pList);
      setPosProductId((prev) => prev || pList[0]?.id || "");
      setStockMoveForm((prev) => ({ ...prev, product_id: prev.product_id || pList[0]?.id || "" }));
    }
    if (cR.ok) {
      const cats = (await cR.json()).categories || [];
      setCategories(cats);
      setProdForm((prev) => ({ ...prev, category_id: prev.category_id || cats[0]?.id || "" }));
    }
    if (oR.ok) setOrders((await oR.json()).orders || []);
    if (cbR.ok) setCabs((await cbR.json()).bookings || []);
    if (stR.ok) {
      const sd = await stR.json();
      const sList = (sd.staff || []).map((s: any) => ({
        ...s,
        id: s.user_id || s.id,
      }));
      setStaff(sList);
      setPermissions(sd.permissions || []);
      const nonAdmin = sList.find((s: any) => s.role === "employee") || sList[0];
      if (nonAdmin) {
        setTaskForm((prev) => ({ ...prev, assigned_to_user_id: prev.assigned_to_user_id || nonAdmin.id }));
      }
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
    if (supR.ok) setSuppliers((await supR.json()).suppliers || []);
    if (compR.ok) setComplaints((await compR.json()).complaints || []);
    if (tskR.ok) setTasks((await tskR.json()).tasks || []);
    if (attR.ok) setAttendance((await attR.json()).logs || []);
    if (invR.ok) setMovements((await invR.json()).movements || []);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const deliveryRiders = useMemo(() => staff.filter((s) => s.role === "delivery" && s.is_active), [staff]);
  const employeesList = useMemo(() => staff.filter((s) => s.role === "employee" && s.is_active), [staff]);
  const getEmpBusyCount = (empId: string) =>
    orders.filter(
      (o) =>
        o.assigned_employee_id === empId &&
        ["pending", "approved", "preparing"].includes(o.order_status)
    ).length;

  const totalProductsCount = analytics?.counts?.total_products ?? products.length;
  const activeProductsCount =
    analytics?.counts?.active_products ?? products.filter((p) => Number(p.is_active) === 1).length;
  const inactiveProductsCount =
    analytics?.counts?.inactive_products ?? products.filter((p) => Number(p.is_active) === 0).length;
  const totalStockQty =
    analytics?.counts?.total_stock_qty ??
    products.reduce((acc, p) => acc + Number(p.quantity_available || 0), 0);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) return showToast(data.error || "Upload failed");
      setProdForm((p) => ({ ...p, image_url: data.url }));
      showToast("Image uploaded");
    } finally {
      setUploadingImg(false);
    }
  };

  const resetProdForm = () => {
    setEditingProdId(null);
    setProdForm({
      name: "",
      category_id: categories[0]?.id || "",
      description: "",
      price: "",
      mrp: "",
      purchase_price: "",
      unit: "1 kg",
      sku: "",
      brand: "",
      subcategory: "",
      hsn_code: "",
      gst_rate: "0",
      batch_no: "",
      expiry_date: "",
      specifications: "",
      image_url: "/assets/prod-basmati.svg",
      quantity_available: "25",
      is_featured: true,
    });
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...prodForm,
      price: Number(prodForm.price),
      mrp: prodForm.mrp ? Number(prodForm.mrp) : null,
      purchase_price: prodForm.purchase_price ? Number(prodForm.purchase_price) : 0,
      gst_rate: prodForm.gst_rate ? Number(prodForm.gst_rate) : 0,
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
      resetProdForm();
      await loadAll();
      await refreshStorefront(true);
    } else {
      showToast((await res.json()).error || "Failed to save product");
    }
  };

  const toggleProductVisibility = async (prod: any) => {
    const currentlyActive = Boolean(prod.is_active);
    const res = await fetch(`/api/products/${prod.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !currentlyActive }),
    });
    if (res.ok) {
      showToast(currentlyActive ? `${prod.name} hidden from storefront` : `${prod.name} is now live`);
      await loadAll();
      await refreshStorefront(true);
    } else {
      showToast("Failed to update visibility");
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

  const handleBulkCsvImport = async () => {
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return showToast("Paste CSV lines first (Name,Category,Price,Unit,Stock,SKU,Brand)");
    const rows = lines
      .filter((l, idx) => !(idx === 0 && l.toLowerCase().startsWith("name,")))
      .map((line) => {
        const cols = line.split(",").map((c) => c.trim());
        return {
          name: cols[0] || "",
          category: cols[1] || "General Store",
          price: Number(cols[2] || 0),
          unit: cols[3] || "1 unit",
          quantity_available: Number(cols[4] || 0),
          sku: cols[5] || "",
          brand: cols[6] || "",
          mrp: cols[7] ? Number(cols[7]) : null,
          purchase_price: cols[8] ? Number(cols[8]) : 0,
        };
      });
    const res = await fetch("/api/products/bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rows }),
    });
    const d = await res.json();
    if (!res.ok) return showToast(d.error || "Import failed");
    showToast(`Imported ${d.created} product(s)`);
    setCsvText("");
    await loadAll();
    await refreshStorefront(true);
  };

  const runBulkPricing = async (preview: boolean) => {
    const res = await fetch("/api/products/bulk", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        category_id: bulkPricing.category_id,
        mode: bulkPricing.mode,
        value: Number(bulkPricing.value),
        reason: bulkPricing.reason,
        preview,
      }),
    });
    const data = await res.json();
    if (!res.ok) return showToast(data.error || "Bulk pricing error");
    if (preview) {
      setBulkPreview(data.changes || []);
    } else {
      setBulkPreview(null);
      showToast(`Updated pricing for ${data.updatedCount} item(s)`);
      await loadAll();
      await refreshStorefront(true);
    }
  };

  const undoPriceChange = async (historyId: string) => {
    const res = await fetch("/api/products/bulk", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ undo_history_id: historyId }),
    });
    if (res.ok) {
      showToast("Reverted price change");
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
      showToast("Order updated");
      loadAll();
    }
  };

  const printInvoice = (ord: any) => {
    const win = window.open("", "_blank", "width=760,height=900");
    if (!win) return;
    const rows = (ord.items || [])
      .map(
        (it: any) =>
          `<tr><td style="padding:8px;border-bottom:1px solid #e5e8f0">${it.product_name} (${it.unit})</td><td style="padding:8px;border-bottom:1px solid #e5e8f0;text-align:center">${it.quantity}</td><td style="padding:8px;border-bottom:1px solid #e5e8f0;text-align:right">₹${it.unit_price}</td><td style="padding:8px;border-bottom:1px solid #e5e8f0;text-align:right">₹${it.line_total}</td></tr>`
      )
      .join("");
    win.document.write(
      `<!doctype html><html><head><title>Invoice ${ord.order_number}</title></head><body style="font-family:Arial,sans-serif;padding:28px;color:#1A1D21"><div style="display:flex;justify-content:space-between;border-bottom:2px solid #3B006B;padding-bottom:14px"><div><h1 style="margin:0;text-transform:lowercase;color:#3B006B">${settings.store_name || "attips"}</h1><div style="font-size:12px;color:#64748B">${settings.tagline || "Everything at your Fingertips"}</div></div><div style="text-align:right;font-size:12px"><strong>TAX INVOICE / BILL</strong><br/>Order: ${ord.order_number}<br/>Date: ${ord.created_at}</div></div><p style="font-size:13px;margin:16px 0"><strong>Customer:</strong> ${ord.customer_name} (${ord.customer_phone})<br/><strong>Address:</strong> ${ord.delivery_address}</p><table style="width:100%;border-collapse:collapse;font-size:13px"><thead><tr style="background:#F4F6FB;color:#3B006B"><th style="padding:8px;text-align:left">Item</th><th style="padding:8px">Qty</th><th style="padding:8px;text-align:right">Rate</th><th style="padding:8px;text-align:right">Amount</th></tr></thead><tbody>${rows}</tbody></table><div style="text-align:right;margin-top:16px;font-size:18px;font-weight:bold;color:#3B006B">Total: ₹${ord.total_amount}</div><p style="font-size:11px;color:#64748B;margin-top:24px">${settings.store_address || "Ground Floor, Bus Stand Rd, Usha Bala Nagar, Nuzividu, Andhra Pradesh 521201"}<br/>Phones: ${settings.whatsapp_display || "+91 7780339449"} / ${settings.secondary_phone || "+91 7780339559"} • ${settings.store_email || "attipsproducts@gmail.com"}</p><script>window.print();</script></body></html>`
    );
    win.document.close();
  };

  const togglePermission = async (
    role: string,
    moduleName: string,
    field: "can_view" | "can_create" | "can_edit" | "can_delete",
    currentValue: number | boolean
  ) => {
    const existing = permissions.find((p) => p.role === role && (p.module || p.module_name) === moduleName);
    if (!existing) return;
    const payload = {
      permission_id: existing.id,
      can_view: Boolean(field === "can_view" ? !currentValue : existing.can_view),
      can_create: Boolean(field === "can_create" ? !currentValue : existing.can_create),
      can_edit: Boolean(field === "can_edit" ? !currentValue : existing.can_edit),
      can_delete: Boolean(field === "can_delete" ? !currentValue : existing.can_delete),
    };
    const res = await fetch("/api/admin/staff", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      showToast(`Updated ${role} permission`);
      await loadAll();
      await refreshUser();
    } else {
      const err = await res.json().catch(() => ({}));
      showToast(err.error || "Could not update permission");
    }
  };

  const filteredProducts = products.filter((p) => {
    const q = prodSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      String(p.name || "").toLowerCase().includes(q) ||
      String(p.sku || "").toLowerCase().includes(q) ||
      String(p.brand || "").toLowerCase().includes(q) ||
      String(p.category_name || "").toLowerCase().includes(q)
    );
  });

  const filteredOrders = orders.filter((o) => {
    if (orderStatusFilter !== "all" && o.order_status !== orderStatusFilter) return false;
    const q = orderSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      String(o.order_number || "").toLowerCase().includes(q) ||
      String(o.customer_name || "").toLowerCase().includes(q) ||
      String(o.customer_phone || "").toLowerCase().includes(q)
    );
  });

  const activePackingOrders = orders.filter((o) => o.order_status === "pending" || o.order_status === "approved" || o.order_status === "preparing");
  const consolidatedPacking = useMemo(() => {
    const map = new Map<string, { name: string; unit: string; qty: number }>();
    for (const o of activePackingOrders) {
      for (const it of o.items || []) {
        const key = `${it.product_name}__${it.unit}`;
        const cur = map.get(key) || { name: it.product_name, unit: it.unit, qty: 0 };
        cur.qty += Number(it.quantity || 0);
        map.set(key, cur);
      }
    }
    return Array.from(map.values());
  }, [activePackingOrders]);

  const currentTabTitle = SIDEBAR_ITEMS.find((s) => s.id === tab)?.label || "Dashboard";

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6FB] text-[#1A1D21]">
      {/* Main Website Gradient Header */}
      <header className="sticky top-0 z-40 h-18 bg-gradient-to-r from-[#3B006B] via-[#530F8C] to-[#FF3269] text-white px-4 sm:px-6 flex items-center justify-between border-b border-white/15 shadow-md">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSidebarOpen((s) => !s)}
            className="sm:hidden p-2 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
            aria-label="Toggle admin sidebar"
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <div className="bg-white rounded-xl px-3 py-1 shadow-xs">
            <img
              src="/assets/attips-logo.jpg"
              alt="attips — Everything at your Fingertips"
              className="h-11 sm:h-12 w-auto object-contain"
            />
          </div>
        </div>

        <div className="flex items-center gap-3 sm:gap-4">
          <Link
            href="/"
            className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold text-white/90 hover:text-[#F8CB46]"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Storefront</span>
          </Link>
          <div className="hidden md:block text-xs text-white/90">
            Signed in: <strong>{currentUser.full_name}</strong> ({currentUser.role}) • Business Management System
          </div>
          <button
            type="button"
            onClick={logout}
            className="px-4 py-1.5 rounded-xl bg-white text-[#3B006B] text-xs font-extrabold hover:bg-[#F8CB46] hover:text-[#1A1D21] inline-flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </header>

      <div className="flex-1 flex relative">
        {/* Persistent Admin Sidebar Block */}
        <aside
          className={`${
            sidebarOpen ? "fixed inset-y-18 left-0 z-30 block" : "hidden"
          } sm:block sm:sticky sm:top-18 sm:h-[calc(100vh-4.5rem)] w-56 lg:w-64 shrink-0 bg-gradient-to-b from-[#3B006B] via-[#450778] to-[#240042] text-white/85 border-r border-white/10 overflow-y-auto shadow-lg`}
        >
          <nav className="p-3 space-y-1">
            {SIDEBAR_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTab(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-[13px] font-semibold transition-all cursor-pointer text-left ${
                    active
                      ? "bg-gradient-to-r from-[#FF3269] to-[#530F8C] text-white border-l-4 border-[#F8CB46] shadow-sm"
                      : "hover:bg-white/10 text-white/80 hover:text-white"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0 opacity-90" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Workspace Canvas */}
        <main className="flex-1 min-w-0 p-5 sm:p-8 flex flex-col justify-between gap-8">
          <div className="space-y-6">
            {/* Page Header + Website Gradient Add Product CTA */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-black text-[#3B006B]">{currentTabTitle}</h1>
                <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
                  Welcome to attips Business Management System • Ground Floor, Bus Stand Rd, Usha Bala Nagar, Nuzividu, Andhra Pradesh 521201
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    resetProdForm();
                    setTab("products");
                  }}
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#3B006B] via-[#530F8C] to-[#FF3269] text-white text-xs sm:text-sm font-extrabold hover:brightness-105 inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <Plus className="w-4 h-4 text-[#F8CB46]" />
                  <span>Add Product</span>
                </button>
              </div>
            </div>

            {/* 1. DASHBOARD */}
            {tab === "dashboard" && (
              <div className="space-y-6">
                {/* Primary 4 KPI Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                  <div className="bg-white border border-[#E5E8F0] rounded-2xl p-5 shadow-2xs">
                    <div className="text-xs font-semibold text-[#64748B]">Total Products</div>
                    <div className="text-3xl font-black text-[#3B006B] mt-2">{totalProductsCount}</div>
                  </div>
                  <div className="bg-white border border-[#E5E8F0] rounded-2xl p-5 shadow-2xs">
                    <div className="text-xs font-semibold text-[#64748B]">Active Products</div>
                    <div className="text-3xl font-black text-[#0C831F] mt-2">{activeProductsCount}</div>
                  </div>
                  <div className="bg-white border border-[#E5E8F0] rounded-2xl p-5 shadow-2xs">
                    <div className="text-xs font-semibold text-[#64748B]">Total Stock Quantity</div>
                    <div className="text-3xl font-black text-[#3B006B] mt-2">{totalStockQty}</div>
                  </div>
                  <div className="bg-white border border-[#E5E8F0] rounded-2xl p-5 shadow-2xs">
                    <div className="text-xs font-semibold text-[#64748B]">Inactive Products</div>
                    <div className="text-3xl font-black text-[#FF3269] mt-2">{inactiveProductsCount}</div>
                  </div>
                </div>

                {/* Quick Actions Bar */}
                <div className="bg-white border border-[#E5E8F0] rounded-2xl p-5 shadow-2xs space-y-4">
                  <h2 className="text-base font-extrabold text-[#3B006B]">Quick Actions</h2>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => setTab("products")}
                      className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#3B006B] to-[#FF3269] text-white text-xs sm:text-sm font-extrabold hover:brightness-105 cursor-pointer"
                    >
                      Manage Products
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab("customers")}
                      className="px-4 py-2.5 rounded-xl bg-[#F3E8FF] text-[#3B006B] text-xs sm:text-sm font-bold hover:bg-[#E9D5FF] cursor-pointer"
                    >
                      Manage Customers
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab("new_order")}
                      className="px-4 py-2.5 rounded-xl bg-[#F3E8FF] text-[#3B006B] text-xs sm:text-sm font-bold hover:bg-[#E9D5FF] cursor-pointer"
                    >
                      Create New Order
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab("stock")}
                      className="px-4 py-2.5 rounded-xl bg-[#F3E8FF] text-[#3B006B] text-xs sm:text-sm font-bold hover:bg-[#E9D5FF] cursor-pointer"
                    >
                      Stock Management
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab("packing")}
                      className="px-4 py-2.5 rounded-xl bg-[#F3E8FF] text-[#3B006B] text-xs sm:text-sm font-bold hover:bg-[#E9D5FF] cursor-pointer"
                    >
                      Packing List ({activePackingOrders.length})
                    </button>
                  </div>
                </div>

                {/* Business Summary & Alerts Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                    <div className="text-xs text-[#64748B]">Daily / Monthly Sales</div>
                    <div className="text-xl font-extrabold text-[#3B006B] mt-1">
                      ₹{Number(analytics?.revenue?.daily?.revenue || 0).toFixed(0)} / ₹
                      {Number(analytics?.revenue?.monthly?.revenue || 0).toFixed(0)}
                    </div>
                  </div>
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                    <div className="text-xs text-[#64748B]">Estimated Profit (30d)</div>
                    <div className="text-xl font-extrabold text-[#0C831F] mt-1">
                      ₹{Number(analytics?.profitSummary?.estimated_profit || 0).toFixed(0)}
                    </div>
                  </div>
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                    <div className="text-xs text-[#64748B]">Low / Out-of-Stock Alerts</div>
                    <div className="text-xl font-extrabold text-amber-600 mt-1">
                      {analytics?.counts?.low_stock_count ?? 0} low • {analytics?.counts?.out_of_stock_count ?? 0} out
                    </div>
                  </div>
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                    <div className="text-xs text-[#64748B]">Open Customer Requests</div>
                    <div className="text-xl font-extrabold text-[#3B006B] mt-1">
                      {analytics?.counts?.open_complaints ?? complaints.filter((c) => c.status === "open").length}
                    </div>
                  </div>
                </div>

                {/* Most Bought Categories + Most Bought Items + Alerts */}
                <div className="grid lg:grid-cols-2 gap-6">
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
                    <h3 className="text-base font-extrabold text-[#3B006B]">Most Bought Categories</h3>
                    {(analytics?.categoryBreakdown || []).length === 0 ? (
                      <p className="text-xs text-[#64748B]">No completed order data yet.</p>
                    ) : (
                      <div className="space-y-2">
                        {(analytics?.categoryBreakdown || []).map((c: any) => (
                          <div
                            key={c.category_name}
                            className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex justify-between text-xs"
                          >
                            <div>
                              <div className="font-bold text-[#3B006B]">{c.category_name}</div>
                              <div className="text-[#64748B]">{c.units} units sold</div>
                            </div>
                            <div className="font-extrabold text-[#0C831F]">₹{Number(c.revenue).toFixed(0)}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
                    <h3 className="text-base font-extrabold text-[#3B006B]">Most Bought Items</h3>
                    {(analytics?.topProducts || []).length === 0 ? (
                      <p className="text-xs text-[#64748B]">No completed order items yet.</p>
                    ) : (
                      <div className="space-y-2">
                        {(analytics?.topProducts || []).slice(0, 6).map((item: any, idx: number) => (
                          <div
                            key={item.product_name}
                            className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex justify-between text-xs"
                          >
                            <div>
                              <div className="font-bold text-[#3B006B]">
                                #{idx + 1} {item.product_name} {item.unit ? `(${item.unit})` : ""}
                              </div>
                              <div className="text-[#64748B]">{item.units} units bought</div>
                            </div>
                            <div className="font-extrabold text-[#0C831F]">₹{Number(item.revenue).toFixed(0)}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 2. PRODUCTS (CRUD + Hide/Go Public + Bulk Import + Bulk Category Pricing) */}
            {tab === "products" && (
              <div className="space-y-6">
                <div className="grid lg:grid-cols-12 gap-6 items-start">
                  <form
                    onSubmit={saveProduct}
                    className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3"
                  >
                    <h2 className="text-base font-extrabold text-[#3B006B]">
                      {editingProdId ? "Edit Product" : "Add / Update Product"}
                    </h2>
                    <div className="grid grid-cols-2 gap-2.5 text-xs">
                      <input
                        required
                        value={prodForm.name}
                        onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                        placeholder="Product Name *"
                        className="col-span-2 px-3 py-2 rounded-lg border border-[#E2E8F0]"
                      />
                      <select
                        value={prodForm.category_id}
                        onChange={(e) => setProdForm({ ...prodForm, category_id: e.target.value })}
                        className="px-3 py-2 rounded-lg border border-[#E2E8F0]"
                      >
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                      <input
                        value={prodForm.subcategory}
                        onChange={(e) => setProdForm({ ...prodForm, subcategory: e.target.value })}
                        placeholder="Subcategory"
                        className="px-3 py-2 rounded-lg border border-[#E2E8F0]"
                      />
                      <input
                        value={prodForm.sku}
                        onChange={(e) => setProdForm({ ...prodForm, sku: e.target.value })}
                        placeholder="SKU Code"
                        className="px-3 py-2 rounded-lg border border-[#E2E8F0]"
                      />
                      <input
                        value={prodForm.brand}
                        onChange={(e) => setProdForm({ ...prodForm, brand: e.target.value })}
                        placeholder="Brand"
                        className="px-3 py-2 rounded-lg border border-[#E2E8F0]"
                      />
                      <input
                        required
                        type="number"
                        step="0.01"
                        value={prodForm.price}
                        onChange={(e) => setProdForm({ ...prodForm, price: e.target.value })}
                        placeholder="Selling Price (₹) *"
                        className="px-3 py-2 rounded-lg border border-[#E2E8F0]"
                      />
                      <input
                        type="number"
                        step="0.01"
                        value={prodForm.mrp}
                        onChange={(e) => setProdForm({ ...prodForm, mrp: e.target.value })}
                        placeholder="MRP (₹)"
                        className="px-3 py-2 rounded-lg border border-[#E2E8F0]"
                      />
                      <input
                        type="number"
                        step="0.01"
                        value={prodForm.purchase_price}
                        onChange={(e) => setProdForm({ ...prodForm, purchase_price: e.target.value })}
                        placeholder="Cost / Purchase ₹"
                        className="px-3 py-2 rounded-lg border border-[#E2E8F0]"
                      />
                      <input
                        required
                        value={prodForm.unit}
                        onChange={(e) => setProdForm({ ...prodForm, unit: e.target.value })}
                        placeholder="Unit (1 kg, 500 g)"
                        className="px-3 py-2 rounded-lg border border-[#E2E8F0]"
                      />
                      <input
                        value={prodForm.hsn_code}
                        onChange={(e) => setProdForm({ ...prodForm, hsn_code: e.target.value })}
                        placeholder="HSN Code"
                        className="px-3 py-2 rounded-lg border border-[#E2E8F0]"
                      />
                      <input
                        type="number"
                        step="0.5"
                        value={prodForm.gst_rate}
                        onChange={(e) => setProdForm({ ...prodForm, gst_rate: e.target.value })}
                        placeholder="GST %"
                        className="px-3 py-2 rounded-lg border border-[#E2E8F0]"
                      />
                      <input
                        value={prodForm.batch_no}
                        onChange={(e) => setProdForm({ ...prodForm, batch_no: e.target.value })}
                        placeholder="Batch No."
                        className="px-3 py-2 rounded-lg border border-[#E2E8F0]"
                      />
                      <input
                        type="date"
                        value={prodForm.expiry_date}
                        onChange={(e) => setProdForm({ ...prodForm, expiry_date: e.target.value })}
                        className="px-3 py-2 rounded-lg border border-[#E2E8F0]"
                        title="Expiry Date"
                      />
                      <input
                        required
                        type="number"
                        value={prodForm.quantity_available}
                        onChange={(e) => setProdForm({ ...prodForm, quantity_available: e.target.value })}
                        placeholder="Initial Stock Qty"
                        className="px-3 py-2 rounded-lg border border-[#E2E8F0]"
                      />
                      <label className="flex items-center gap-2 text-xs font-semibold px-2">
                        <input
                          type="checkbox"
                          checked={prodForm.is_featured}
                          onChange={(e) => setProdForm({ ...prodForm, is_featured: e.target.checked })}
                          className="accent-[#0C831F]"
                        />
                        Featured Item
                      </label>
                      <textarea
                        required
                        rows={2}
                        value={prodForm.description}
                        onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })}
                        placeholder="Product Description *"
                        className="col-span-2 px-3 py-2 rounded-lg border border-[#E2E8F0]"
                      />
                      <input
                        value={prodForm.specifications}
                        onChange={(e) => setProdForm({ ...prodForm, specifications: e.target.value })}
                        placeholder="Specifications (e.g. Organic, Cold-pressed)"
                        className="col-span-2 px-3 py-2 rounded-lg border border-[#E2E8F0]"
                      />
                      <div className="col-span-2 flex gap-2 items-center">
                        <input
                          value={prodForm.image_url}
                          onChange={(e) => setProdForm({ ...prodForm, image_url: e.target.value })}
                          placeholder="Image URL"
                          className="flex-1 px-3 py-2 rounded-lg border border-[#E2E8F0]"
                        />
                        <label className="px-3 py-2 rounded-lg bg-[#F3E8FF] text-[#3B006B] text-[#3B006B] font-bold cursor-pointer inline-flex items-center gap-1">
                          <Upload className="w-3.5 h-3.5" />
                          <span>{uploadingImg ? "..." : "Upload"}</span>
                          <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                        </label>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        className="flex-1 py-2.5 rounded-lg bg-[#0C831F] text-white text-xs font-bold cursor-pointer"
                      >
                        {editingProdId ? "Update Product" : "Save Product"}
                      </button>
                      {editingProdId && (
                        <button
                          type="button"
                          onClick={resetProdForm}
                          className="px-4 py-2.5 rounded-lg bg-[#F3E8FF] text-[#3B006B] text-xs font-bold cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </form>

                  <div className="lg:col-span-7 space-y-5">
                    {/* Bulk CSV Product Import */}
                    <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-extrabold text-[#3B006B]">Bulk CSV Product Import</h3>
                        <span className="text-[11px] text-[#64748B]">
                          Columns: Name,Category,Price,Unit,Stock,SKU,Brand,MRP,Cost
                        </span>
                      </div>
                      <textarea
                        rows={3}
                        value={csvText}
                        onChange={(e) => setCsvText(e.target.value)}
                        placeholder={"Name,Category,Price,Unit,Stock,SKU,Brand,MRP,Cost\nOrganic Jaggery,Groceries,120,1 kg,40,SKU-JAG-1,attips,145,85"}
                        className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-xs font-mono"
                      />
                      <button
                        type="button"
                        onClick={handleBulkCsvImport}
                        className="px-4 py-2 rounded-lg bg-[#3B006B] text-white text-xs font-bold cursor-pointer"
                      >
                        Import CSV Rows
                      </button>
                    </div>

                    {/* Bulk Pricing Manager */}
                    <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
                      <h3 className="text-sm font-extrabold text-[#3B006B]">Category & Bulk Pricing Manager</h3>
                      <div className="grid sm:grid-cols-4 gap-2 text-xs">
                        <select
                          value={bulkPricing.category_id}
                          onChange={(e) => setBulkPricing({ ...bulkPricing, category_id: e.target.value })}
                          className="px-3 py-2 rounded-lg border border-[#E2E8F0]"
                        >
                          <option value="all">All Categories</option>
                          {categories.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                        <select
                          value={bulkPricing.mode}
                          onChange={(e) => setBulkPricing({ ...bulkPricing, mode: e.target.value })}
                          className="px-3 py-2 rounded-lg border border-[#E2E8F0]"
                        >
                          <option value="percent_inc">+ Percentage (%)</option>
                          <option value="percent_dec">- Discount (%)</option>
                          <option value="fixed_inc">+ Fixed (₹)</option>
                          <option value="fixed_dec">- Fixed (₹)</option>
                          <option value="margin_markup">Margin % over Cost</option>
                        </select>
                        <input
                          type="number"
                          value={bulkPricing.value}
                          onChange={(e) => setBulkPricing({ ...bulkPricing, value: e.target.value })}
                          placeholder="Value"
                          className="px-3 py-2 rounded-lg border border-[#E2E8F0]"
                        />
                        <input
                          value={bulkPricing.reason}
                          onChange={(e) => setBulkPricing({ ...bulkPricing, reason: e.target.value })}
                          placeholder="Reason"
                          className="px-3 py-2 rounded-lg border border-[#E2E8F0]"
                        />
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => runBulkPricing(true)}
                          className="px-3.5 py-2 rounded-lg bg-[#F3E8FF] text-[#3B006B] text-xs font-bold cursor-pointer"
                        >
                          Preview Changes
                        </button>
                        <button
                          type="button"
                          onClick={() => runBulkPricing(false)}
                          className="px-3.5 py-2 rounded-lg bg-[#0C831F] text-white text-xs font-bold cursor-pointer"
                        >
                          Apply Bulk Pricing
                        </button>
                      </div>
                      {bulkPreview && (
                        <div className="max-h-40 overflow-y-auto border border-[#E2E8F0] rounded-lg p-2 text-xs space-y-1">
                          {bulkPreview.slice(0, 15).map((ch: any) => (
                            <div key={ch.product_id} className="flex justify-between">
                              <span>
                                {ch.name} {ch.below_cost && <strong className="text-red-600">(Below Cost!)</strong>}
                              </span>
                              <span>
                                ₹{ch.old_price} → <strong>₹{ch.new_price}</strong>
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                      {(analytics?.priceHistory || []).length > 0 && (
                        <div className="pt-2 border-t border-[#E2E8F0] space-y-1">
                          <div className="text-[11px] font-bold text-[#64748B]">Recent Price Changes (Undoable)</div>
                          {(analytics?.priceHistory || []).slice(0, 4).map((h: any) => (
                            <div key={h.id} className="flex items-center justify-between text-xs">
                              <span>
                                {h.product_name}: ₹{h.old_price} → ₹{h.new_price} ({h.reason})
                              </span>
                              <button
                                type="button"
                                onClick={() => undoPriceChange(h.id)}
                                className="inline-flex items-center gap-1 text-[#3B006B] font-bold hover:underline cursor-pointer"
                              >
                                <Undo2 className="w-3 h-3" /> Undo
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Product Catalog Table */}
                <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
                  <div className="p-4 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
                    <input
                      value={prodSearch}
                      onChange={(e) => setProdSearch(e.target.value)}
                      placeholder="Search products by name, SKU, brand..."
                      className="px-3.5 py-2 rounded-lg border border-[#E2E8F0] text-xs w-full sm:w-72"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        downloadCsv(
                          "attips-products.csv",
                          ["Name", "SKU", "Brand", "Category", "Price", "MRP", "Cost", "Stock", "Public"],
                          filteredProducts.map((p) => [
                            p.name,
                            p.sku,
                            p.brand,
                            p.category_name,
                            p.price,
                            p.mrp,
                            p.purchase_price,
                            p.quantity_available,
                            p.is_active ? "Yes" : "Hidden",
                          ])
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#F3E8FF] text-[#3B006B] text-xs font-bold cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" /> Export CSV
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#F8FAFC] text-[#475569] uppercase">
                        <tr>
                          <th className="p-3.5">Product</th>
                          <th className="p-3.5">SKU / Brand</th>
                          <th className="p-3.5">Price / Cost</th>
                          <th className="p-3.5">Stock</th>
                          <th className="p-3.5">Visibility</th>
                          <th className="p-3.5">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredProducts.map((p) => {
                          const isPublic = Boolean(p.is_active);
                          return (
                            <tr key={p.id} className="border-t border-[#E2E8F0]">
                              <td className="p-3.5">
                                <div className="font-bold text-[#3B006B]">{p.name}</div>
                                <div className="text-[11px] text-[#64748B]">
                                  {p.category_name} • {p.unit}
                                </div>
                              </td>
                              <td className="p-3.5 text-[#475569]">
                                {p.sku || "—"} / {p.brand || "—"}
                              </td>
                              <td className="p-3.5">
                                <span className="font-bold text-[#3B006B]">₹{p.price}</span>
                                {p.purchase_price > 0 && (
                                  <span className="text-[11px] text-[#64748B] block">Cost ₹{p.purchase_price}</span>
                                )}
                              </td>
                              <td className="p-3.5 font-bold">{p.quantity_available}</td>
                              <td className="p-3.5">
                                <button
                                  type="button"
                                  onClick={() => toggleProductVisibility(p)}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-bold cursor-pointer ${
                                    isPublic ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                                  }`}
                                >
                                  {isPublic ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                                  <span>{isPublic ? "Public" : "Hidden"}</span>
                                </button>
                              </td>
                              <td className="p-3.5 flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingProdId(p.id);
                                    setProdForm({
                                      name: p.name || "",
                                      category_id: p.category_id || "",
                                      description: p.description || "",
                                      price: String(p.price ?? ""),
                                      mrp: p.mrp ? String(p.mrp) : "",
                                      purchase_price: p.purchase_price ? String(p.purchase_price) : "",
                                      unit: p.unit || "1 kg",
                                      sku: p.sku || "",
                                      brand: p.brand || "",
                                      subcategory: p.subcategory || "",
                                      hsn_code: p.hsn_code || "",
                                      gst_rate: String(p.gst_rate ?? "0"),
                                      batch_no: p.batch_no || "",
                                      expiry_date: p.expiry_date || "",
                                      specifications: p.specifications || "",
                                      image_url: p.image_url || "/assets/prod-basmati.svg",
                                      quantity_available: String(p.quantity_available ?? 0),
                                      is_featured: Boolean(p.is_featured),
                                    });
                                    window.scrollTo({ top: 0, behavior: "smooth" });
                                  }}
                                  className="text-[#3B006B] hover:text-[#0C831F] cursor-pointer"
                                >
                                  <Edit3 className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteProduct(p.id)}
                                  className="text-red-600 cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* 3. OFFERS & PROMOTIONS */}
            {tab === "offers" && (
              <div className="grid lg:grid-cols-2 gap-6">
                <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
                  <h2 className="text-base font-extrabold text-[#3B006B]">Coupons & Promo Codes</h2>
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
                          starts_at: "",
                          expires_at: "",
                          usage_limit: "",
                        });
                        await loadAll();
                        await refreshStorefront(true);
                      }
                    }}
                    className="grid grid-cols-2 gap-2.5 text-xs"
                  >
                    <input
                      required
                      value={offerForm.code}
                      onChange={(e) => setOfferForm({ ...offerForm, code: e.target.value })}
                      placeholder="CODE (ATTIPS10)"
                      className="px-3 py-2 rounded-lg border border-[#E2E8F0] uppercase"
                    />
                    <input
                      required
                      value={offerForm.title}
                      onChange={(e) => setOfferForm({ ...offerForm, title: e.target.value })}
                      placeholder="Offer Title"
                      className="px-3 py-2 rounded-lg border border-[#E2E8F0]"
                    />
                    <select
                      value={offerForm.discount_type}
                      onChange={(e) => setOfferForm({ ...offerForm, discount_type: e.target.value })}
                      className="px-3 py-2 rounded-lg border border-[#E2E8F0]"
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
                      className="px-3 py-2 rounded-lg border border-[#E2E8F0]"
                    />
                    <input
                      type="number"
                      value={offerForm.min_order_amount}
                      onChange={(e) => setOfferForm({ ...offerForm, min_order_amount: e.target.value })}
                      placeholder="Min Order ₹"
                      className="px-3 py-2 rounded-lg border border-[#E2E8F0]"
                    />
                    <input
                      type="number"
                      value={offerForm.usage_limit}
                      onChange={(e) => setOfferForm({ ...offerForm, usage_limit: e.target.value })}
                      placeholder="Usage limit (opt)"
                      className="px-3 py-2 rounded-lg border border-[#E2E8F0]"
                    />
                    <button
                      type="submit"
                      className="col-span-2 py-2.5 rounded-lg bg-[#0C831F] text-white font-bold cursor-pointer"
                    >
                      Create Offer
                    </button>
                  </form>
                  <div className="space-y-2">
                    <input
                      value={offerSearch}
                      onChange={(e) => setOfferSearch(e.target.value)}
                      placeholder="Search offers, banners, reviews..."
                      className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-xs"
                    />
                    {offers
                      .filter((o) => {
                        const q = offerSearch.trim().toLowerCase();
                        return !q || String(o.code).toLowerCase().includes(q) || String(o.title).toLowerCase().includes(q);
                      })
                      .map((o) => (
                      <div key={o.id} className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex justify-between items-center text-xs">
                        <div>
                          <strong>{o.code}</strong> — {o.title}
                        </div>
                        <button
                          type="button"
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

                <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
                  <h2 className="text-base font-extrabold text-[#3B006B]">Homepage Banners & Reviews</h2>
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
                    className="space-y-2 text-xs"
                  >
                    <input
                      required
                      value={bannerForm.title}
                      onChange={(e) => setBannerForm({ ...bannerForm, title: e.target.value })}
                      placeholder="Banner Headline"
                      className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0]"
                    />
                    <input
                      value={bannerForm.subtitle}
                      onChange={(e) => setBannerForm({ ...bannerForm, subtitle: e.target.value })}
                      placeholder="Banner Subtitle"
                      className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0]"
                    />
                    <button type="submit" className="w-full py-2 rounded-lg bg-[#3B006B] text-white font-bold cursor-pointer">
                      Publish Banner
                    </button>
                  </form>
                  <div className="space-y-2">
                    {banners
                      .filter((b) => {
                        const q = offerSearch.trim().toLowerCase();
                        return !q || String(b.title).toLowerCase().includes(q);
                      })
                      .map((b) => (
                      <div key={b.id} className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex justify-between text-xs">
                        <strong>{b.title}</strong>
                        <button
                          type="button"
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

                  {/* Testimonials quick CRUD */}
                  <div className="pt-3 border-t border-[#E2E8F0] space-y-2">
                    <h3 className="text-xs font-extrabold uppercase text-[#64748B]">Customer Reviews</h3>
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const res = await fetch("/api/admin/testimonials", {
                          method: editingReviewId ? "PATCH" : "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify(
                            editingReviewId
                              ? { ...reviewForm, id: editingReviewId, rating: Number(reviewForm.rating) }
                              : { ...reviewForm, rating: Number(reviewForm.rating) }
                          ),
                        });
                        if (res.ok) {
                          showToast("Review saved");
                          setEditingReviewId(null);
                          setReviewForm({ customer_name: "", neighborhood: "", rating: "5", quote: "", is_active: true });
                          await loadAll();
                          await refreshStorefront(true);
                        }
                      }}
                      className="grid grid-cols-2 gap-2 text-xs"
                    >
                      <input
                        required
                        value={reviewForm.customer_name}
                        onChange={(e) => setReviewForm({ ...reviewForm, customer_name: e.target.value })}
                        placeholder="Customer Name"
                        className="px-2.5 py-2 rounded-lg border border-[#E2E8F0]"
                      />
                      <input
                        required
                        value={reviewForm.neighborhood}
                        onChange={(e) => setReviewForm({ ...reviewForm, neighborhood: e.target.value })}
                        placeholder="Area / Neighborhood"
                        className="px-2.5 py-2 rounded-lg border border-[#E2E8F0]"
                      />
                      <input
                        required
                        value={reviewForm.quote}
                        onChange={(e) => setReviewForm({ ...reviewForm, quote: e.target.value })}
                        placeholder="Quote..."
                        className="col-span-2 px-2.5 py-2 rounded-lg border border-[#E2E8F0]"
                      />
                      <button type="submit" className="col-span-2 py-2 rounded-lg bg-[#0C831F] text-white font-bold cursor-pointer">
                        {editingReviewId ? "Update Review" : "Add Review"}
                      </button>
                    </form>
                    <div className="space-y-1.5 max-h-40 overflow-y-auto">
                      {testimonials
                        .filter((t) => {
                          const q = offerSearch.trim().toLowerCase();
                          return !q || String(t.customer_name).toLowerCase().includes(q) || String(t.quote).toLowerCase().includes(q);
                        })
                        .map((t) => (
                        <div key={t.id} className="p-2 rounded-lg bg-[#F8FAFC] flex justify-between items-center text-xs">
                          <span className="truncate">{t.customer_name}: {t.quote}</span>
                          <button
                            type="button"
                            onClick={async () => {
                              await fetch(`/api/admin/testimonials?id=${t.id}`, { method: "DELETE" });
                              await loadAll();
                              await refreshStorefront(true);
                            }}
                            className="text-red-600 cursor-pointer ml-2"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 4. NEW ORDER / POS BILLING */}
            {tab === "new_order" && (
              <div className="grid lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
                  <h2 className="text-base font-extrabold text-[#3B006B]">Create Store / WhatsApp Order</h2>
                  <input
                    value={posSearch}
                    onChange={(e) => setPosSearch(e.target.value)}
                    placeholder="Search items for quick POS billing..."
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] text-xs"
                  />
                  <div className="flex flex-wrap gap-2 text-xs">
                    <select
                      value={posProductId}
                      onChange={(e) => setPosProductId(e.target.value)}
                      className="flex-1 min-w-[200px] px-3 py-2 rounded-lg border border-[#E2E8F0]"
                    >
                      {products
                        .filter((p) => {
                          if (p.quantity_available <= 0) return false;
                          const q = posSearch.trim().toLowerCase();
                          return !q || String(p.name).toLowerCase().includes(q) || String(p.sku || "").toLowerCase().includes(q);
                        })
                        .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.unit}) — ₹{p.price} (Stock: {p.quantity_available})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        const p = products.find((x) => x.id === posProductId);
                        if (!p) return;
                        setPosCart((prev) => {
                          const idx = prev.findIndex((i) => i.product_id === p.id);
                          if (idx >= 0) {
                            const next = [...prev];
                            next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
                            return next;
                          }
                          return [...prev, { product_id: p.id, name: p.name, price: Number(p.price), quantity: 1 }];
                        });
                      }}
                      className="px-4 py-2 rounded-lg bg-[#0C831F] text-white font-bold cursor-pointer"
                    >
                      + Add Item
                    </button>
                  </div>

                  <div className="space-y-2">
                    {posCart.map((it) => (
                      <div key={it.product_id} className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between text-xs">
                        <span className="font-bold">{it.name} × {it.quantity}</span>
                        <div className="flex items-center gap-3">
                          <span className="font-bold">₹{(it.price * it.quantity).toFixed(0)}</span>
                          <button
                            type="button"
                            onClick={() => setPosCart((prev) => prev.filter((x) => x.product_id !== it.product_id))}
                            className="text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                    {posCart.length === 0 && <p className="text-xs text-[#64748B]">Add products to build a bill.</p>}
                  </div>
                </div>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (posCart.length === 0) return showToast("Add at least 1 item");
                    const res = await fetch("/api/orders", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        customer_name: posCustomerName,
                        customer_phone: posCustomerPhone,
                        delivery_address: posAddress,
                        delivery_slot: posSlot,
                        payment_method: "cod",
                        order_source: "admin_pos",
                        items: posCart.map((i) => ({ product_id: i.product_id, quantity: i.quantity })),
                      }),
                    });
                    const d = await res.json();
                    if (!res.ok) return showToast(d.error || "Could not create order");
                    showToast(`Order ${d.order?.order_number} created`);
                    setPosCart([]);
                    setPosCustomerName("");
                    setPosCustomerPhone("");
                    loadAll();
                    setTab("orders");
                  }}
                  className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3 text-xs"
                >
                  <h3 className="text-base font-extrabold text-[#3B006B]">Customer & Dispatch</h3>
                  <input
                    required
                    value={posCustomerName}
                    onChange={(e) => setPosCustomerName(e.target.value)}
                    placeholder="Customer Name *"
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0]"
                  />
                  <input
                    required
                    value={posCustomerPhone}
                    onChange={(e) => setPosCustomerPhone(e.target.value)}
                    placeholder="Customer WhatsApp / Phone *"
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0]"
                  />
                  <textarea
                    required
                    rows={2}
                    value={posAddress}
                    onChange={(e) => setPosAddress(e.target.value)}
                    placeholder="Delivery Address *"
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0]"
                  />
                  <select
                    value={posSlot}
                    onChange={(e) => setPosSlot(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0]"
                  >
                    <option value="express">Express Delivery / Store Pickup</option>
                    <option value="morning">Morning (7–10 AM)</option>
                    <option value="afternoon">Afternoon (12–3 PM)</option>
                    <option value="evening">Evening (5–8 PM)</option>
                  </select>
                  <div className="p-3 rounded-lg bg-[#F8FAFC] flex justify-between font-extrabold text-sm">
                    <span>Subtotal</span>
                    <span>₹{posCart.reduce((s, i) => s + i.price * i.quantity, 0).toFixed(0)}</span>
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-lg bg-[#0C831F] text-white font-bold cursor-pointer"
                  >
                    Create Order & Generate WhatsApp Summary
                  </button>
                </form>
              </div>
            )}

            {/* 5. CUSTOMERS */}
            {tab === "customers" && (
              <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
                <div className="p-4 border-b border-[#E2E8F0] flex flex-wrap justify-between gap-2">
                  <input
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    placeholder="Search customers by name, phone, email..."
                    className="px-3.5 py-2 rounded-lg border border-[#E2E8F0] text-xs w-full sm:w-72"
                  />
                  <span className="text-xs font-bold text-[#64748B] self-center">
                    {customers.length} Customers
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F8FAFC] text-[#475569] uppercase">
                      <tr>
                        <th className="p-3.5">Customer</th>
                        <th className="p-3.5">Phone / Email</th>
                        <th className="p-3.5">Orders</th>
                        <th className="p-3.5">Total Spend</th>
                        <th className="p-3.5">Status</th>
                        <th className="p-3.5">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {customers
                        .filter((c) => {
                          const q = customerSearch.trim().toLowerCase();
                          if (!q) return true;
                          return (
                            String(c.name || c.full_name || "").toLowerCase().includes(q) ||
                            String(c.phone || "").toLowerCase().includes(q) ||
                            String(c.email || "").toLowerCase().includes(q)
                          );
                        })
                        .map((c) => (
                          <tr key={c.id} className="border-t border-[#E2E8F0]">
                            <td className="p-3.5 font-bold text-[#3B006B]">{c.name || c.full_name}</td>
                            <td className="p-3.5 text-[#475569]">
                              {c.phone} {c.email ? `• ${c.email}` : ""}
                            </td>
                            <td className="p-3.5">{c.total_orders ?? c.order_count ?? 0}</td>
                            <td className="p-3.5 font-bold text-[#0C831F]">₹{Number(c.total_spend || 0).toFixed(0)}</td>
                            <td className="p-3.5">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                                  c.is_blocked ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-700"
                                }`}
                              >
                                {c.is_blocked ? "Blocked" : "Active"}
                              </span>
                            </td>
                            <td className="p-3.5 space-y-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (resetPwdCustId === c.id) {
                                      setResetPwdCustId(null);
                                      setResetPwdValue("");
                                    } else {
                                      setResetPwdCustId(c.id);
                                      setResetPwdValue("");
                                    }
                                  }}
                                  className="px-2.5 py-1 rounded-md bg-amber-100 text-amber-900 font-bold cursor-pointer"
                                >
                                  Reset Password
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const res = await fetch("/api/admin/customers", {
                                      method: "PATCH",
                                      headers: { "Content-Type": "application/json" },
                                      body: JSON.stringify({ id: c.id, is_blocked: !c.is_blocked }),
                                    });
                                    if (res.ok) {
                                      showToast(c.is_blocked ? "Customer unblocked" : "Customer blocked");
                                      loadAll();
                                    }
                                  }}
                                  className="px-2.5 py-1 rounded-md bg-[#F3E8FF] text-[#3B006B] font-bold cursor-pointer"
                                >
                                  {c.is_blocked ? "Unblock" : "Block"}
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const res = await fetch(`/api/admin/customers?id=${c.id}`, { method: "DELETE" });
                                    if (res.ok) {
                                      showToast("Customer deleted");
                                      loadAll();
                                    }
                                  }}
                                  className="text-red-600 cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                              {resetPwdCustId === c.id && (
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="text"
                                    value={resetPwdValue}
                                    onChange={(e) => setResetPwdValue(e.target.value)}
                                    placeholder="New password (6+ chars)"
                                    className="px-2.5 py-1 rounded border border-[#E2E8F0] text-xs w-40"
                                  />
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      if (resetPwdValue.length < 6) {
                                        return showToast("Password must be 6+ characters");
                                      }
                                      const res = await fetch("/api/admin/customers", {
                                        method: "PATCH",
                                        headers: { "Content-Type": "application/json" },
                                        body: JSON.stringify({ id: c.id, new_password: resetPwdValue }),
                                      });
                                      const d = await res.json().catch(() => ({}));
                                      if (res.ok) {
                                        showToast(d.message || "Customer password reset");
                                        setResetPwdCustId(null);
                                        setResetPwdValue("");
                                        loadAll();
                                      } else {
                                        showToast(d.error || "Could not reset password");
                                      }
                                    }}
                                    className="px-2.5 py-1 rounded bg-[#0C831F] text-white font-bold cursor-pointer"
                                  >
                                    Save
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 6. ORDERS */}
            {tab === "orders" && (
              <div className="space-y-4">
                <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-2">
                    <input
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      placeholder="Search order #, name, phone..."
                      className="px-3 py-2 rounded-lg border border-[#E2E8F0] text-xs w-60"
                    />
                    <select
                      value={orderStatusFilter}
                      onChange={(e) => setOrderStatusFilter(e.target.value)}
                      className="px-3 py-2 rounded-lg border border-[#E2E8F0] text-xs font-semibold"
                    >
                      <option value="all">All Statuses</option>
                      {["pending", "approved", "preparing", "ready_for_pickup", "out_for_delivery", "delivered", "cancelled"].map(
                        (st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      downloadCsv(
                        "attips-orders.csv",
                        ["Order #", "Customer", "Phone", "Address", "Total", "Status", "Created"],
                        filteredOrders.map((o) => [
                          o.order_number,
                          o.customer_name,
                          o.customer_phone,
                          o.delivery_address,
                          o.total_amount,
                          o.order_status,
                          o.created_at,
                        ])
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#F3E8FF] text-[#3B006B] text-xs font-bold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Export Orders CSV
                  </button>
                </div>

                <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F8FAFC] text-[#475569] uppercase">
                      <tr>
                        <th className="p-3.5">Order #</th>
                        <th className="p-3.5">Customer & Slot</th>
                        <th className="p-3.5">Items</th>
                        <th className="p-3.5">Total</th>
                        <th className="p-3.5">Status</th>
                        <th className="p-3.5">Assign Employee</th>
                        <th className="p-3.5">Delivery Partner</th>
                        <th className="p-3.5">Invoice</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredOrders.map((o) => (
                        <tr key={o.id} className="border-t border-[#E2E8F0]">
                          <td className="p-3.5 font-bold text-[#3B006B]">{o.order_number}</td>
                          <td className="p-3.5">
                            <div className="font-bold">{o.customer_name}</div>
                            <div className="text-[11px] text-[#64748B]">
                              {o.customer_phone} • {o.delivery_slot || "express"}
                            </div>
                          </td>
                          <td className="p-3.5 max-w-[200px] text-[#475569]">
                            {(o.items || []).map((i: any) => `${i.product_name} ×${i.quantity}`).join(", ")}
                          </td>
                          <td className="p-3.5 font-extrabold">₹{o.total_amount}</td>
                          <td className="p-3.5">
                            <select
                              value={o.order_status}
                              onChange={(e) => updateOrder(o.id, { order_status: e.target.value })}
                              className="px-2 py-1 rounded-lg border border-[#E2E8F0] text-xs"
                            >
                              {["pending", "approved", "preparing", "ready_for_pickup", "out_for_delivery", "delivered", "cancelled"].map(
                                (st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                )
                              )}
                            </select>
                          </td>
                          <td className="p-3.5">
                            <div className="flex items-center gap-1.5">
                              <select
                                value={o.assigned_employee_id || ""}
                                onChange={(e) =>
                                  updateOrder(o.id, {
                                    assigned_employee_id: e.target.value || null,
                                    order_status:
                                      e.target.value && o.order_status === "pending" ? "approved" : o.order_status,
                                  })
                                }
                                className="px-2 py-1 rounded-lg border border-[#E2E8F0] text-xs"
                              >
                                <option value="">Unassigned</option>
                                {employeesList.map((emp) => {
                                  const busy = getEmpBusyCount(emp.id);
                                  return (
                                    <option key={emp.id} value={emp.id}>
                                      {emp.full_name} {busy > 0 ? `(Busy: ${busy})` : "(Free)"}
                                    </option>
                                  );
                                })}
                              </select>
                              {o.assigned_employee_id && (
                                <button
                                  type="button"
                                  title="Pull back employee allotment if busy"
                                  onClick={() =>
                                    updateOrder(o.id, {
                                      assigned_employee_id: null,
                                      order_status: o.order_status === "preparing" ? "approved" : o.order_status,
                                    })
                                  }
                                  className="px-2 py-1 rounded bg-amber-100 text-amber-800 text-[10px] font-extrabold cursor-pointer whitespace-nowrap"
                                >
                                  Pull Back
                                </button>
                              )}
                            </div>
                          </td>
                          <td className="p-3.5">
                            <select
                              value={o.assigned_delivery_id || ""}
                              onChange={(e) =>
                                updateOrder(o.id, { assigned_delivery_id: e.target.value || null })
                              }
                              className="px-2 py-1 rounded-lg border border-[#E2E8F0] text-xs"
                            >
                              <option value="">Unassigned</option>
                              {deliveryRiders.map((r) => (
                                <option key={r.id} value={r.id}>
                                  {r.full_name}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="p-3.5">
                            <button
                              type="button"
                              onClick={() => printInvoice(o)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F3E8FF] text-[#3B006B] font-bold cursor-pointer"
                            >
                              <Printer className="w-3.5 h-3.5" /> Bill
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 7. CUSTOMER REQUESTS */}
            {tab === "requests" && (
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-base font-extrabold text-[#3B006B]">Customer Requests & Complaints</h2>
                  <div className="flex flex-wrap gap-2">
                    <input
                      value={requestSearch}
                      onChange={(e) => setRequestSearch(e.target.value)}
                      placeholder="Search requests by name, phone, message..."
                      className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-xs w-60"
                    />
                    <select
                      value={requestStatusFilter}
                      onChange={(e) => setRequestStatusFilter(e.target.value)}
                      className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-semibold"
                    >
                      <option value="all">All Status</option>
                      <option value="open">Open</option>
                      <option value="in_progress">In Progress</option>
                      <option value="resolved">Resolved</option>
                      <option value="closed">Closed</option>
                    </select>
                  </div>
                </div>
                {complaints.length === 0 ? (
                  <p className="text-xs text-[#64748B]">No customer support requests logged yet.</p>
                ) : (
                  <div className="space-y-3">
                    {complaints
                      .filter((c) => {
                        if (requestStatusFilter !== "all" && c.status !== requestStatusFilter) return false;
                        const q = requestSearch.trim().toLowerCase();
                        return (
                          !q ||
                          String(c.customer_name || "").toLowerCase().includes(q) ||
                          String(c.customer_phone || "").toLowerCase().includes(q) ||
                          String(c.message || "").toLowerCase().includes(q) ||
                          String(c.order_number || "").toLowerCase().includes(q)
                        );
                      })
                      .map((c) => (
                      <div key={c.id} className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex flex-wrap justify-between gap-4 text-xs">
                        <div className="space-y-1 max-w-xl">
                          <div className="font-extrabold text-[#3B006B]">
                            {c.customer_name} ({c.customer_phone}) • <span className="uppercase">{c.category}</span>
                            {c.order_number && <span className="ml-2 text-[#0C831F]">#{c.order_number}</span>}
                          </div>
                          <p className="text-[#334155]">{c.message}</p>
                          {c.resolution_notes && (
                            <p className="text-[#0C831F] font-semibold">Resolution: {c.resolution_notes}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <select
                            value={c.status}
                            onChange={async (e) => {
                              const res = await fetch("/api/complaints", {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ id: c.id, status: e.target.value, resolution_notes: c.resolution_notes || "Handled by admin" }),
                              });
                              if (res.ok) {
                                showToast("Request updated");
                                loadAll();
                              }
                            }}
                            className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white font-bold"
                          >
                            <option value="open">Open</option>
                            <option value="in_progress">In Progress</option>
                            <option value="resolved">Resolved</option>
                            <option value="closed">Closed</option>
                          </select>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 8. DELIVERY PARTNERS + CAB BOOKINGS */}
            {tab === "delivery" && (
              <div className="space-y-6">
                <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-wrap items-center justify-between gap-2">
                  <input
                    value={deliverySearch}
                    onChange={(e) => setDeliverySearch(e.target.value)}
                    placeholder="Search riders or cab bookings (name, phone, route, booking #)..."
                    className="px-3 py-2 rounded-lg border border-[#E2E8F0] text-xs w-full sm:w-80"
                  />
                  <select
                    value={cabStatusFilter}
                    onChange={(e) => setCabStatusFilter(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-[#E2E8F0] text-xs font-semibold"
                  >
                    <option value="all">All Cab Statuses</option>
                    {["requested", "confirmed", "driver_assigned", "on_trip", "completed", "cancelled"].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {deliveryRiders
                    .filter((rider) => {
                      const q = deliverySearch.trim().toLowerCase();
                      return (
                        !q ||
                        String(rider.full_name || "").toLowerCase().includes(q) ||
                        String(rider.phone || "").toLowerCase().includes(q) ||
                        String(rider.vehicle_info || "").toLowerCase().includes(q)
                      );
                    })
                    .map((rider) => {
                    const activeAssigned = orders.filter(
                      (o) =>
                        o.assigned_delivery_id === rider.id &&
                        o.order_status !== "delivered" &&
                        o.order_status !== "cancelled"
                    ).length;
                    const completedCount = orders.filter(
                      (o) => o.assigned_delivery_id === rider.id && o.order_status === "delivered"
                    ).length;
                    return (
                      <div key={rider.id} className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-2 text-xs">
                        <div className="font-extrabold text-sm text-[#3B006B]">{rider.full_name}</div>
                        <div className="text-[#64748B]">
                          {rider.phone} • {rider.vehicle_info || "Fleet Rider"}
                        </div>
                        <div className="flex gap-3 pt-1 font-bold">
                          <span className="text-amber-600">{activeAssigned} active</span>
                          <span className="text-[#0C831F]">{completedCount} delivered</span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-x-auto">
                  <div className="p-4 border-b border-[#E2E8F0] flex items-center gap-2 font-extrabold text-sm">
                    <Car className="w-4 h-4 text-[#0C831F]" /> Cab Dispatch Queue
                  </div>
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F8FAFC] text-[#475569] uppercase">
                      <tr>
                        <th className="p-3.5">Booking #</th>
                        <th className="p-3.5">Passenger</th>
                        <th className="p-3.5">Route</th>
                        <th className="p-3.5">Status</th>
                        <th className="p-3.5">Assign Driver</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cabs
                        .filter((c) => {
                          if (cabStatusFilter !== "all" && c.status !== cabStatusFilter) return false;
                          const q = deliverySearch.trim().toLowerCase();
                          return (
                            !q ||
                            String(c.booking_number || c.booking_code || "").toLowerCase().includes(q) ||
                            String(c.customer_name || "").toLowerCase().includes(q) ||
                            String(c.customer_phone || "").toLowerCase().includes(q) ||
                            String(c.pickup_location || "").toLowerCase().includes(q) ||
                            String(c.drop_location || c.destination || "").toLowerCase().includes(q)
                          );
                        })
                        .map((c) => (
                        <tr key={c.id} className="border-t border-[#E2E8F0]">
                          <td className="p-3.5 font-bold">{c.booking_code || c.booking_number}</td>
                          <td className="p-3.5">{c.customer_name} ({c.customer_phone})</td>
                          <td className="p-3.5">{c.pickup_location} → {c.destination || c.drop_location}</td>
                          <td className="p-3.5">
                            <select
                              value={c.status}
                              onChange={async (e) => {
                                await fetch(`/api/cabs/${c.id}`, {
                                  method: "PATCH",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ status: e.target.value }),
                                });
                                loadAll();
                              }}
                              className="px-2 py-1 rounded-lg border border-[#E2E8F0]"
                            >
                              {["requested", "confirmed", "driver_assigned", "on_trip", "completed", "cancelled"].map((s) => (
                                <option key={s} value={s}>{s}</option>
                              ))}
                            </select>
                          </td>
                          <td className="p-3.5">
                            <select
                              value={deliveryRiders.find((d) => d.full_name === c.driver_name)?.id || ""}
                              onChange={async (e) => {
                                const rider = deliveryRiders.find((d) => d.id === e.target.value);
                                await fetch(`/api/cabs/${c.id}`, {
                                  method: "PATCH",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({
                                    driver_name: rider?.full_name || null,
                                    driver_phone: rider?.phone || null,
                                    status: rider ? "driver_assigned" : "requested",
                                  }),
                                });
                                loadAll();
                              }}
                              className="px-2 py-1 rounded-lg border border-[#E2E8F0]"
                            >
                              <option value="">Unassigned</option>
                              {deliveryRiders.map((d) => (
                                <option key={d.id} value={d.id}>{d.full_name}</option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 9. VENDORS / SUPPLIERS */}
            {tab === "suppliers" && (
              <div className="grid lg:grid-cols-12 gap-6 items-start">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const res = await fetch("/api/admin/suppliers", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify(supplierForm),
                    });
                    if (res.ok) {
                      showToast("Supplier saved");
                      setSupplierForm({ name: "", contact_person: "", phone: "", email: "", gstin: "", address: "", notes: "" });
                      loadAll();
                    }
                  }}
                  className="lg:col-span-4 bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-2.5 text-xs"
                >
                  <h2 className="text-base font-extrabold text-[#3B006B]">Add Vendor / Supplier</h2>
                  <input required value={supplierForm.name} onChange={(e) => setSupplierForm({ ...supplierForm, name: e.target.value })} placeholder="Company / Vendor Name *" className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0]" />
                  <input value={supplierForm.contact_person} onChange={(e) => setSupplierForm({ ...supplierForm, contact_person: e.target.value })} placeholder="Contact Person" className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0]" />
                  <input value={supplierForm.phone} onChange={(e) => setSupplierForm({ ...supplierForm, phone: e.target.value })} placeholder="Phone Number" className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0]" />
                  <input value={supplierForm.email} onChange={(e) => setSupplierForm({ ...supplierForm, email: e.target.value })} placeholder="Email" className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0]" />
                  <input value={supplierForm.gstin} onChange={(e) => setSupplierForm({ ...supplierForm, gstin: e.target.value })} placeholder="GSTIN" className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0]" />
                  <input value={supplierForm.address} onChange={(e) => setSupplierForm({ ...supplierForm, address: e.target.value })} placeholder="Address" className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0]" />
                  <button type="submit" className="w-full py-2.5 rounded-lg bg-[#0C831F] text-white font-bold cursor-pointer">
                    Save Supplier
                  </button>
                </form>

                <div className="lg:col-span-8 bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
                  <div className="p-3.5 border-b border-[#E2E8F0]">
                    <input
                      value={supplierSearch}
                      onChange={(e) => setSupplierSearch(e.target.value)}
                      placeholder="Search vendors by name, contact, phone, GSTIN..."
                      className="px-3 py-2 rounded-lg border border-[#E2E8F0] text-xs w-full sm:w-80"
                    />
                  </div>
                  <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F8FAFC] text-[#475569] uppercase">
                      <tr>
                        <th className="p-3.5">Vendor</th>
                        <th className="p-3.5">Contact</th>
                        <th className="p-3.5">GSTIN</th>
                        <th className="p-3.5">Delete</th>
                      </tr>
                    </thead>
                    <tbody>
                      {suppliers
                        .filter((s) => {
                          const q = supplierSearch.trim().toLowerCase();
                          return (
                            !q ||
                            String(s.name || "").toLowerCase().includes(q) ||
                            String(s.contact_person || "").toLowerCase().includes(q) ||
                            String(s.phone || "").toLowerCase().includes(q) ||
                            String(s.gstin || "").toLowerCase().includes(q)
                          );
                        })
                        .map((s) => (
                        <tr key={s.id} className="border-t border-[#E2E8F0]">
                          <td className="p-3.5">
                            <div className="font-bold text-[#3B006B]">{s.name}</div>
                            <div className="text-[11px] text-[#64748B]">{s.address}</div>
                          </td>
                          <td className="p-3.5">{s.contact_person} • {s.phone}</td>
                          <td className="p-3.5">{s.gstin || "—"}</td>
                          <td className="p-3.5">
                            <button
                              type="button"
                              onClick={async () => {
                                await fetch(`/api/admin/suppliers?id=${s.id}`, { method: "DELETE" });
                                loadAll();
                              }}
                              className="text-red-600 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  </div>
                </div>
              </div>
            )}

            {/* 10. PACKING LIST */}
            {tab === "packing" && (
              <div className="space-y-4">
                <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                  <input
                    value={packingSearch}
                    onChange={(e) => setPackingSearch(e.target.value)}
                    placeholder="Search packing items, order #, or customer name..."
                    className="px-3 py-2 rounded-lg border border-[#E2E8F0] text-xs w-full sm:w-80"
                  />
                </div>
              <div className="grid lg:grid-cols-12 gap-6">
                <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
                  <div className="flex justify-between items-center">
                    <h2 className="text-base font-extrabold text-[#3B006B]">Consolidated Picking List</h2>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#F3E8FF] text-[#3B006B] text-xs font-bold cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" /> Print
                    </button>
                  </div>
                  {consolidatedPacking.length === 0 ? (
                    <p className="text-xs text-[#64748B]">All open orders are packed!</p>
                  ) : (
                    <div className="space-y-2">
                      {consolidatedPacking
                        .filter((it) => {
                          const q = packingSearch.trim().toLowerCase();
                          return !q || it.name.toLowerCase().includes(q);
                        })
                        .map((it) => (
                        <div key={`${it.name}-${it.unit}`} className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex justify-between text-xs">
                          <span className="font-bold">{it.name} ({it.unit})</span>
                          <span className="font-extrabold text-[#0C831F]">× {it.qty}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
                  <h2 className="text-base font-extrabold text-[#3B006B]">Orders Pending Packing ({activePackingOrders.length})</h2>
                  {activePackingOrders
                    .filter((o) => {
                      const q = packingSearch.trim().toLowerCase();
                      return (
                        !q ||
                        String(o.order_number || "").toLowerCase().includes(q) ||
                        String(o.customer_name || "").toLowerCase().includes(q) ||
                        (o.items || []).some((i: any) => String(i.product_name).toLowerCase().includes(q))
                      );
                    })
                    .map((o) => (
                    <div key={o.id} className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div>
                        <div className="font-extrabold">{o.order_number} — {o.customer_name}</div>
                        <div className="text-[#475569] mt-0.5">
                          {(o.items || []).map((i: any) => `${i.product_name} ×${i.quantity}`).join(" • ")}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => updateOrder(o.id, { order_status: "ready_for_pickup" })}
                        className="px-3.5 py-2 rounded-lg bg-[#0C831F] text-white font-bold cursor-pointer"
                      >
                        Mark Ready
                      </button>
                    </div>
                  ))}
                </div>
              </div>
              </div>
            )}

            {/* 11. EMPLOYEES (Staff + Assign Tasks + Attendance + Permissions Matrix) */}
            {tab === "employees" && (
              <div className="space-y-6">
                <div className="grid lg:grid-cols-12 gap-6 items-start">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const res = await fetch("/api/admin/staff", {
                        method: editingStaffId ? "PATCH" : "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify(editingStaffId ? { ...staffForm, user_id: editingStaffId } : staffForm),
                      });
                      if (res.ok) {
                        showToast(editingStaffId ? "Staff updated" : "Staff added");
                        setEditingStaffId(null);
                        setStaffForm({ full_name: "", email: "", phone: "", password: "", role: "employee", department: "Operations", vehicle_info: "" });
                        loadAll();
                      } else {
                        showToast((await res.json()).error || "Failed to save staff");
                      }
                    }}
                    className="lg:col-span-4 bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-2.5 text-xs"
                  >
                    <h2 className="text-base font-extrabold text-[#3B006B]">
                      {editingStaffId ? "Edit Staff Member" : "Add Staff Account"}
                    </h2>
                    <input required value={staffForm.full_name} onChange={(e) => setStaffForm({ ...staffForm, full_name: e.target.value })} placeholder="Full Name *" className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0]" />
                    <input required type="email" value={staffForm.email} onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })} placeholder="Email *" className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0]" />
                    <input value={staffForm.phone} onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })} placeholder="Phone" className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0]" />
                    <input required={!editingStaffId} type="password" value={staffForm.password} onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })} placeholder={editingStaffId ? "New Password (optional)" : "Initial Password *"} className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0]" />
                    <select value={staffForm.role} onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0]">
                      <option value="manager">Manager</option>
                      <option value="employee">Employee</option>
                      <option value="delivery">Delivery Rider / Driver</option>
                      <option value="admin">Admin</option>
                    </select>
                    <input value={staffForm.vehicle_info} onChange={(e) => setStaffForm({ ...staffForm, vehicle_info: e.target.value })} placeholder="Department / Vehicle Info" className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0]" />
                    <button type="submit" className="w-full py-2.5 rounded-lg bg-[#0C831F] text-white font-bold cursor-pointer">
                      {editingStaffId ? "Save Changes" : "Create Account"}
                    </button>
                  </form>

                  <div className="lg:col-span-8 bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-base font-extrabold text-[#3B006B]">Staff Directory ({staff.length})</h2>
                      <input
                        value={staffSearch}
                        onChange={(e) => setStaffSearch(e.target.value)}
                        placeholder="Search staff by name, email, role..."
                        className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-xs w-full sm:w-60"
                      />
                    </div>
                    <div className="space-y-2 max-h-72 overflow-y-auto">
                      {staff
                        .filter((s) => {
                          const q = staffSearch.trim().toLowerCase();
                          return (
                            !q ||
                            String(s.full_name || "").toLowerCase().includes(q) ||
                            String(s.email || "").toLowerCase().includes(q) ||
                            String(s.role || "").toLowerCase().includes(q) ||
                            String(s.phone || "").toLowerCase().includes(q)
                          );
                        })
                        .map((s) => (
                        <div key={s.id} className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex flex-wrap justify-between items-center gap-2 text-xs">
                          <div>
                            <div className="font-bold text-[#3B006B]">
                              {s.full_name} <span className="uppercase text-[10px] px-2 py-0.5 rounded bg-[#E2E8F0] ml-1">{s.role}</span>
                            </div>
                            <div className="text-[#64748B]">{s.email} • {s.phone}</div>
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingStaffId(s.id);
                                setStaffForm({
                                  full_name: s.full_name || "",
                                  email: s.email || "",
                                  phone: s.phone || "",
                                  password: "",
                                  role: s.role || "employee",
                                  department: s.department || "Operations",
                                  vehicle_info: s.vehicle_info || "",
                                });
                              }}
                              className="px-2.5 py-1 rounded-md bg-white border border-[#E2E8F0] font-bold cursor-pointer"
                            >
                              Edit
                            </button>
                            {s.id !== currentUser.id && (
                              <button
                                type="button"
                                onClick={async () => {
                                  await fetch(`/api/admin/staff?user_id=${s.id}`, { method: "DELETE" });
                                  loadAll();
                                }}
                                className="text-red-600 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Assign Tasks & Attendance */}
                <div className="grid lg:grid-cols-2 gap-6">
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3 text-xs">
                    <h3 className="text-base font-extrabold text-[#3B006B]">Assign Employee Tasks</h3>
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const res = await fetch("/api/tasks", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify(taskForm),
                        });
                        if (res.ok) {
                          showToast("Task assigned");
                          setTaskForm((p) => ({ ...p, title: "", description: "" }));
                          loadAll();
                        }
                      }}
                      className="grid grid-cols-2 gap-2"
                    >
                      <select
                        value={taskForm.assigned_to_user_id}
                        onChange={(e) => setTaskForm({ ...taskForm, assigned_to_user_id: e.target.value })}
                        className="px-3 py-2 rounded-lg border border-[#E2E8F0]"
                      >
                        {staff.map((s) => (
                          <option key={s.id} value={s.id}>{s.full_name} ({s.role})</option>
                        ))}
                      </select>
                      <select
                        value={taskForm.priority}
                        onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}
                        className="px-3 py-2 rounded-lg border border-[#E2E8F0]"
                      >
                        <option value="medium">Normal Priority</option>
                        <option value="high">High Priority</option>
                        <option value="low">Low Priority</option>
                      </select>
                      <input
                        required
                        value={taskForm.title}
                        onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                        placeholder="Task Title *"
                        className="col-span-2 px-3 py-2 rounded-lg border border-[#E2E8F0]"
                      />
                      <button type="submit" className="col-span-2 py-2 rounded-lg bg-[#3B006B] text-white font-bold cursor-pointer">
                        Assign Task
                      </button>
                    </form>
                    <input
                      value={taskSearch}
                      onChange={(e) => setTaskSearch(e.target.value)}
                      placeholder="Search tasks by title or staff name..."
                      className="w-full px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-xs"
                    />
                    <div className="space-y-1.5 max-h-48 overflow-y-auto">
                      {tasks
                        .filter((t) => {
                          const q = taskSearch.trim().toLowerCase();
                          return (
                            !q ||
                            String(t.title || "").toLowerCase().includes(q) ||
                            String(t.assigned_to_name || t.assigned_name || "").toLowerCase().includes(q)
                          );
                        })
                        .map((t) => (
                        <div key={t.id} className="p-2.5 rounded-lg bg-[#F8FAFC] flex flex-wrap justify-between items-center gap-2">
                          <div>
                            <strong>{t.title}</strong> → {t.assigned_to_name || t.assigned_name || "Unassigned"}
                          </div>
                          <div className="flex items-center gap-1.5">
                            {(t.assigned_to || t.assigned_to_name || t.assigned_name) && (
                              <button
                                type="button"
                                onClick={async () => {
                                  const res = await fetch("/api/tasks", {
                                    method: "PATCH",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({ id: t.id, assigned_to: null, status: "pending" }),
                                  });
                                  if (res.ok) {
                                    showToast("Pulled back task from employee");
                                    loadAll();
                                  }
                                }}
                                className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-extrabold text-[10px] cursor-pointer"
                              >
                                Pull Back
                              </button>
                            )}
                            <span className="px-2 py-0.5 rounded bg-white border border-[#E2E8F0] uppercase font-bold text-[10px]">
                              {t.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-base font-extrabold text-[#3B006B]">Staff Attendance & Leave Logs</h3>
                      <input
                        value={attSearch}
                        onChange={(e) => setAttSearch(e.target.value)}
                        placeholder="Search staff or punch..."
                        className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] text-xs w-44"
                      />
                    </div>
                    <div className="space-y-2 max-h-72 overflow-y-auto">
                      {attendance
                        .filter((a) => {
                          const q = attSearch.trim().toLowerCase();
                          return (
                            !q ||
                            String(a.user_name || "").toLowerCase().includes(q) ||
                            String(a.action_type || "").toLowerCase().includes(q)
                          );
                        })
                        .map((a) => (
                        <div key={a.id} className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex justify-between items-center">
                          <div>
                            <div className="font-bold">{a.user_name} ({a.user_role})</div>
                            <div className="text-[#64748B]">{a.action_type} • {a.created_at}</div>
                          </div>
                          {a.action_type === "leave_request" && a.status === "pending" ? (
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                onClick={async () => {
                                  await fetch("/api/attendance", {
                                    method: "PATCH",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({ id: a.id, status: "approved" }),
                                  });
                                  loadAll();
                                }}
                                className="px-2 py-1 rounded bg-[#0C831F] text-white font-bold cursor-pointer"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await fetch("/api/attendance", {
                                    method: "PATCH",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({ id: a.id, status: "rejected" }),
                                  });
                                  loadAll();
                                }}
                                className="px-2 py-1 rounded bg-red-100 text-red-700 font-bold cursor-pointer"
                              >
                                Reject
                              </button>
                            </div>
                          ) : (
                            <span className="uppercase font-bold text-[10px] px-2 py-0.5 rounded bg-white border">
                              {a.status}
                            </span>
                          )}
                        </div>
                      ))}
                      {attendance.length === 0 && <p className="text-[#64748B]">No attendance punches logged yet.</p>}
                    </div>
                  </div>
                </div>

                {/* Role Permissions Matrix */}
                <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-base font-extrabold text-[#3B006B]">Role Permissions Matrix</h3>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <input
                        value={permSearch}
                        onChange={(e) => setPermSearch(e.target.value)}
                        placeholder="Filter module..."
                        className="px-3 py-1 rounded-full border border-[#E2E8F0] text-xs w-40"
                      />
                      {(["all", "manager", "employee", "delivery", "admin"] as const).map((rf) => (
                        <button
                          key={rf}
                          type="button"
                          onClick={() => setPermRoleFilter(rf)}
                          className={`px-3 py-1 rounded-full text-xs font-bold capitalize cursor-pointer ${
                            permRoleFilter === rf ? "bg-[#3B006B] text-white" : "bg-[#F3E8FF] text-[#3B006B]"
                          }`}
                        >
                          {rf === "all" ? "All Roles" : rf}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#F8FAFC] text-[#475569] uppercase">
                        <tr>
                          <th className="p-3">Role</th>
                          <th className="p-3">Module</th>
                          <th className="p-3">View</th>
                          <th className="p-3">Create</th>
                          <th className="p-3">Edit</th>
                          <th className="p-3">Delete</th>
                        </tr>
                      </thead>
                      <tbody>
                        {permissions
                          .filter((p) => {
                            if (permRoleFilter !== "all" && p.role !== permRoleFilter) return false;
                            const q = permSearch.trim().toLowerCase();
                            const modKey = String(p.module || p.module_name || "");
                            const label = String(MODULE_LABELS[modKey] || modKey).toLowerCase();
                            return !q || label.includes(q) || String(p.role || "").toLowerCase().includes(q);
                          })
                          .map((p) => {
                            const modKey = String(p.module || p.module_name || "");
                            return (
                              <tr key={`${p.role}-${modKey}`} className="border-t border-[#E2E8F0]">
                                <td className="p-3 font-bold uppercase text-[#3B006B]">{p.role}</td>
                                <td className="p-3 font-semibold">{MODULE_LABELS[modKey] || modKey}</td>
                                {(["can_view", "can_create", "can_edit", "can_delete"] as const).map((field) => (
                                  <td key={field} className="p-3">
                                    <button
                                      type="button"
                                      onClick={() => togglePermission(p.role, modKey, field, p[field])}
                                      className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                                        p[field] ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-500"
                                      }`}
                                    >
                                      {p[field] ? "YES" : "NO"}
                                    </button>
                                  </td>
                                ))}
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* 12. STOCK MANAGEMENT */}
            {tab === "stock" && (
              <div className="grid lg:grid-cols-12 gap-6 items-start">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const res = await fetch("/api/inventory", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        ...stockMoveForm,
                        quantity: Number(stockMoveForm.quantity),
                        unit_cost: stockMoveForm.unit_cost ? Number(stockMoveForm.unit_cost) : 0,
                      }),
                    });
                    if (res.ok) {
                      showToast("Stock movement recorded");
                      setStockMoveForm((p) => ({ ...p, quantity: "10", notes: "" }));
                      await loadAll();
                      await refreshStorefront(true);
                    } else {
                      showToast((await res.json()).error || "Failed to record movement");
                    }
                  }}
                  className="lg:col-span-4 bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-2.5 text-xs"
                >
                  <h2 className="text-base font-extrabold text-[#3B006B]">Log Stock Movement</h2>
                  <select
                    value={stockMoveForm.product_id}
                    onChange={(e) => setStockMoveForm({ ...stockMoveForm, product_id: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0]"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} (Current: {p.quantity_available})
                      </option>
                    ))}
                  </select>
                  <select
                    value={stockMoveForm.movement_type}
                    onChange={(e) => setStockMoveForm({ ...stockMoveForm, movement_type: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0]"
                  >
                    <option value="in">Stock IN (Purchase Receipt)</option>
                    <option value="out">Stock OUT</option>
                    <option value="damaged">Damaged Loss</option>
                    <option value="wasted">Wasted / Expired Loss</option>
                    <option value="adjustment">Audit Adjustment (+/-)</option>
                  </select>
                  <input
                    required
                    type="number"
                    value={stockMoveForm.quantity}
                    onChange={(e) => setStockMoveForm({ ...stockMoveForm, quantity: e.target.value })}
                    placeholder="Quantity *"
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0]"
                  />
                  <select
                    value={stockMoveForm.supplier_id}
                    onChange={(e) => setStockMoveForm({ ...stockMoveForm, supplier_id: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0]"
                  >
                    <option value="">Supplier (Optional)</option>
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                  <input
                    value={stockMoveForm.batch_no}
                    onChange={(e) => setStockMoveForm({ ...stockMoveForm, batch_no: e.target.value })}
                    placeholder="Batch No."
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0]"
                  />
                  <input
                    type="date"
                    value={stockMoveForm.expiry_date}
                    onChange={(e) => setStockMoveForm({ ...stockMoveForm, expiry_date: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0]"
                  />
                  <input
                    value={stockMoveForm.notes}
                    onChange={(e) => setStockMoveForm({ ...stockMoveForm, notes: e.target.value })}
                    placeholder="Reason / Notes"
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0]"
                  />
                  <button type="submit" className="w-full py-2.5 rounded-lg bg-[#0C831F] text-white font-bold cursor-pointer">
                    Record Stock Movement
                  </button>
                </form>

                <div className="lg:col-span-8 space-y-4">
                  {(analytics?.expiringProducts || []).length > 0 && (
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs space-y-1">
                      <div className="font-extrabold text-amber-800 flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4" /> Expiring / Batch Alerts
                      </div>
                      {(analytics?.expiringProducts || []).map((ep: any) => (
                        <div key={ep.id}>
                          {ep.name} — Exp: <strong>{ep.expiry_date}</strong> (Qty: {ep.quantity_available})
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-base font-extrabold text-[#3B006B]">Recent Stock Ledger</h3>
                      <div className="flex flex-wrap gap-2">
                        <input
                          value={stockSearch}
                          onChange={(e) => setStockSearch(e.target.value)}
                          placeholder="Search stock item or note..."
                          className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-xs w-48"
                        />
                        <select
                          value={stockMoveTypeFilter}
                          onChange={(e) => setStockMoveTypeFilter(e.target.value)}
                          className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-semibold"
                        >
                          <option value="all">All Types</option>
                          <option value="in">Stock IN</option>
                          <option value="out">Stock OUT</option>
                          <option value="damaged">Damaged</option>
                          <option value="wasted">Wasted</option>
                          <option value="adjustment">Adjustment</option>
                        </select>
                      </div>
                    </div>
                    <div className="space-y-2 max-h-96 overflow-y-auto text-xs">
                      {movements
                        .filter((m) => {
                          if (stockMoveTypeFilter !== "all" && m.movement_type !== stockMoveTypeFilter) return false;
                          const q = stockSearch.trim().toLowerCase();
                          return (
                            !q ||
                            String(m.product_name || "").toLowerCase().includes(q) ||
                            String(m.supplier_name || "").toLowerCase().includes(q) ||
                            String(m.notes || "").toLowerCase().includes(q)
                          );
                        })
                        .map((m) => (
                        <div key={m.id} className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex justify-between">
                          <div>
                            <strong>{m.product_name}</strong> •{" "}
                            <span className="uppercase font-bold">{m.movement_type}</span> ({m.quantity})
                            {m.supplier_name ? ` • Vendor: ${m.supplier_name}` : ""}
                            {m.notes ? ` — ${m.notes}` : ""}
                          </div>
                          <span className="text-[#64748B]">{m.created_at}</span>
                        </div>
                      ))}
                      {movements.length === 0 && <p className="text-xs text-[#64748B]">No movements logged yet.</p>}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 13. REPORTS & ANALYTICS */}
            {tab === "reports" && (
              <div className="space-y-6">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#3B006B] text-white text-xs font-bold cursor-pointer"
                  >
                    <Printer className="w-4 h-4" /> Print / Save PDF Report
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadCsv(
                        "attips-sales-report.csv",
                        ["Period", "Orders", "Revenue"],
                        [
                          ["Daily", analytics?.revenue?.daily?.orders || 0, analytics?.revenue?.daily?.revenue || 0],
                          ["Weekly", analytics?.revenue?.weekly?.orders || 0, analytics?.revenue?.weekly?.revenue || 0],
                          ["Monthly", analytics?.revenue?.monthly?.orders || 0, analytics?.revenue?.monthly?.revenue || 0],
                        ]
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0C831F] text-white text-xs font-bold cursor-pointer"
                  >
                    <FileText className="w-4 h-4" /> Export Sales CSV
                  </button>
                </div>

                <div className="grid sm:grid-cols-4 gap-4">
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                    <div className="text-xs text-[#64748B]">Gross Sales (30d)</div>
                    <div className="text-2xl font-extrabold mt-1">₹{Number(analytics?.profitSummary?.gross_sales || 0).toFixed(0)}</div>
                  </div>
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                    <div className="text-xs text-[#64748B]">Estimated COGS</div>
                    <div className="text-2xl font-extrabold mt-1">₹{Number(analytics?.profitSummary?.estimated_cost || 0).toFixed(0)}</div>
                  </div>
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                    <div className="text-xs text-[#64748B]">Estimated Net Profit</div>
                    <div className="text-2xl font-extrabold text-[#0C831F] mt-1">₹{Number(analytics?.profitSummary?.estimated_profit || 0).toFixed(0)}</div>
                  </div>
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
                    <div className="text-xs text-[#64748B]">Estimated GST Collected</div>
                    <div className="text-2xl font-extrabold mt-1">₹{Number(analytics?.profitSummary?.gst_collected || 0).toFixed(0)}</div>
                  </div>
                </div>

                <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
                  <h3 className="text-base font-extrabold text-[#3B006B]">Daily Revenue Trend</h3>
                  <div className="space-y-2 text-xs">
                    {(analytics?.revenueSeries || []).map((r: any) => (
                      <div key={r.day} className="flex justify-between p-2.5 rounded-lg bg-[#F8FAFC]">
                        <span className="font-bold">{r.day}</span>
                        <span>{r.orders} order(s) • <strong>₹{Number(r.revenue).toFixed(0)}</strong></span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 14. WEBSITE & SECURITY */}
            {tab === "settings" && (
              <div className="grid lg:grid-cols-12 gap-6 items-start">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const res = await fetch("/api/admin/settings", {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify(settings),
                    });
                    if (res.ok) {
                      showToast("Store settings updated");
                      await refreshStorefront(true);
                    }
                  }}
                  className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3 text-xs"
                >
                  <h2 className="text-base font-extrabold text-[#3B006B]">Storefront, Contact & Security Settings</h2>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <label className="block font-semibold">
                      Primary WhatsApp (digits)
                      <input value={settings.whatsapp_number || "917780339449"} onChange={(e) => setSettings({ ...settings, whatsapp_number: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-lg border border-[#E2E8F0]" />
                    </label>
                    <label className="block font-semibold">
                      Primary Display Phone
                      <input value={settings.whatsapp_display || "+91 7780339449"} onChange={(e) => setSettings({ ...settings, whatsapp_display: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-lg border border-[#E2E8F0]" />
                    </label>
                    <label className="block font-semibold">
                      Secondary Phone
                      <input value={settings.secondary_phone || "+91 7780339559"} onChange={(e) => setSettings({ ...settings, secondary_phone: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-lg border border-[#E2E8F0]" />
                    </label>
                    <label className="block font-semibold">
                      Store Email
                      <input value={settings.store_email || "attipsproducts@gmail.com"} onChange={(e) => setSettings({ ...settings, store_email: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-lg border border-[#E2E8F0]" />
                    </label>
                    <label className="block font-semibold">
                      Delivery Charge (₹)
                      <input type="number" value={settings.delivery_charge || "40"} onChange={(e) => setSettings({ ...settings, delivery_charge: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-lg border border-[#E2E8F0]" />
                    </label>
                    <label className="block font-semibold">
                      Minimum Order Amount (₹)
                      <input type="number" value={settings.min_order_amount || "0"} onChange={(e) => setSettings({ ...settings, min_order_amount: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-lg border border-[#E2E8F0]" />
                    </label>
                  </div>
                  <label className="block font-semibold">
                    Serviceable Delivery Areas (comma separated)
                    <input value={settings.serviceable_areas || ""} onChange={(e) => setSettings({ ...settings, serviceable_areas: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-lg border border-[#E2E8F0]" />
                  </label>
                  <label className="block font-semibold">
                    Hero Title
                    <input value={settings.hero_title || ""} onChange={(e) => setSettings({ ...settings, hero_title: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-lg border border-[#E2E8F0]" />
                  </label>
                  <label className="block font-semibold">
                    Store Address
                    <input value={settings.store_address || "Ground Floor, Bus Stand Rd, Usha Bala Nagar, Nuzividu, Andhra Pradesh 521201"} onChange={(e) => setSettings({ ...settings, store_address: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-lg border border-[#E2E8F0]" />
                  </label>
                  <label className="flex items-center gap-2 font-bold py-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.maintenance_mode === "true" || settings.maintenance_mode === "1"}
                      onChange={(e) => setSettings({ ...settings, maintenance_mode: e.target.checked ? "true" : "false" })}
                      className="accent-[#0C831F]"
                    />
                    <span>Enable Storefront Maintenance Notice Banner</span>
                  </label>
                  <button type="submit" className="px-5 py-2.5 rounded-lg bg-[#0C831F] text-white font-bold cursor-pointer">
                    Save All Settings
                  </button>
                </form>

                <div className="lg:col-span-5 space-y-4">
                  {/* Category quick manager */}
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3 text-xs">
                    <h3 className="text-sm font-extrabold text-[#3B006B]">Departments / Categories</h3>
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const res = await fetch(editingCatId ? `/api/categories/${editingCatId}` : "/api/categories", {
                          method: editingCatId ? "PATCH" : "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify(catForm),
                        });
                        if (res.ok) {
                          showToast("Category saved");
                          setEditingCatId(null);
                          setCatForm({ name: "", description: "", image_url: "/assets/cat-general.jpg", display_order: "5" });
                          await loadAll();
                          await refreshStorefront(true);
                        }
                      }}
                      className="flex gap-2"
                    >
                      <input required value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} placeholder="Category Name" className="flex-1 px-3 py-2 rounded-lg border border-[#E2E8F0]" />
                      <button type="submit" className="px-3.5 py-2 rounded-lg bg-[#3B006B] text-white font-bold cursor-pointer">
                        {editingCatId ? "Save" : "Add"}
                      </button>
                    </form>
                    <input
                      value={catSearch}
                      onChange={(e) => setCatSearch(e.target.value)}
                      placeholder="Search categories..."
                      className="w-full px-3 py-1.5 rounded-lg border border-[#E2E8F0]"
                    />
                    <div className="space-y-1.5">
                      {categories
                        .filter((c) => !catSearch.trim() || String(c.name).toLowerCase().includes(catSearch.trim().toLowerCase()))
                        .map((c) => (
                        <div key={c.id} className="p-2 rounded-lg bg-[#F8FAFC] flex justify-between items-center">
                          <span className="font-bold">{c.name}</span>
                          <button
                            type="button"
                            onClick={async () => {
                              await fetch(`/api/categories/${c.id}`, { method: "DELETE" });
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

                  {/* Audit & WhatsApp Logs */}
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-extrabold text-[#3B006B]">Security Audit & WhatsApp Logs</h3>
                      <input
                        value={logSearch}
                        onChange={(e) => setLogSearch(e.target.value)}
                        placeholder="Search logs..."
                        className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] text-xs w-40"
                      />
                    </div>
                    <div className="space-y-1.5 max-h-60 overflow-y-auto">
                      {(analytics?.auditLogs || [])
                        .filter((a: any) => {
                          const q = logSearch.trim().toLowerCase();
                          return !q || String(a.action).toLowerCase().includes(q) || String(a.entity_type).toLowerCase().includes(q) || String(a.user_email || "").toLowerCase().includes(q);
                        })
                        .map((a: any) => (
                        <div key={a.id} className="p-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                          <strong>{a.action}</strong> ({a.entity_type}) — {a.user_email || "system"}
                        </div>
                      ))}
                      {waLogs
                        .filter((log) => {
                          const q = logSearch.trim().toLowerCase();
                          return !q || String(log.context).toLowerCase().includes(q) || String(log.status).toLowerCase().includes(q);
                        })
                        .map((log) => (
                        <div key={log.id} className="p-2 rounded-lg bg-emerald-50 border border-emerald-200">
                          <strong>WA: {log.context}</strong> — {log.status}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <footer className="text-center text-xs text-[#94A3B8] pt-4 border-t border-[#E2E8F0]">
            attips — Everything at your Fingertips
          </footer>
        </main>
      </div>
    </div>
  );
}

export default function AdminPage() {
  return (
    <PortalGate
      bare
      allowedRoles={["admin"]}
      title="attips Business Management System"
      subtitle="Sign in with an administrator account"
    >
      {(u) => <AdminWorkspace currentUser={u} />}
    </PortalGate>
  );
}
