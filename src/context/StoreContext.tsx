"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  image_url: string;
  display_order: number;
  product_count?: number;
}

export interface ProductItem {
  id: string;
  category_id: string;
  category_name: string;
  category_slug: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  mrp: number | null;
  unit: string;
  image_url: string;
  is_featured: number;
  is_active?: number;
  quantity_available: number;
}

export interface OfferItem {
  id: string;
  code: string;
  title: string;
  description: string;
  discount_type: "percent" | "flat";
  discount_value: number;
  min_order_amount: number;
  banner_badge: string;
}

export interface BannerItem {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  cta_text: string;
  cta_link: string;
  image_url: string;
}

export interface TestimonialItem {
  id: string;
  customer_name: string;
  neighborhood: string;
  rating: number;
  quote: string;
}

export interface StoreSettings {
  store_name: string;
  tagline: string;
  whatsapp_number: string;
  whatsapp_display: string;
  delivery_charge: number;
  free_delivery_threshold: number;
  upi_id: string;
  store_address: string;
  store_email: string;
  store_hours: string;
  hero_title: string;
  hero_subtitle: string;
  about_text: string;
  razorpay_enabled: boolean;
  razorpay_key_id: string | null;
  google_maps_key: string | null;
}

export interface AuthUser {
  id: string;
  email: string;
  phone: string | null;
  full_name: string;
  role: "admin" | "manager" | "employee" | "delivery" | "customer";
}

export type PermissionAction = "view" | "create" | "edit" | "delete";
export type RolePermissionsMap = Record<
  string,
  { view: boolean; create: boolean; edit: boolean; delete: boolean }
>;

export interface CartItem {
  product_id: string;
  name: string;
  slug: string;
  unit: string;
  price: number;
  image_url: string;
  quantity: number;
  max_qty: number;
}

interface StoreContextValue {
  settings: StoreSettings;
  categories: CategoryItem[];
  products: ProductItem[];
  featuredProducts: ProductItem[];
  offers: OfferItem[];
  banners: BannerItem[];
  testimonials: TestimonialItem[];
  user: AuthUser | null;
  permissions: RolePermissionsMap;
  hasPermission: (moduleName: string, action?: PermissionAction) => boolean;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (product: ProductItem, qty?: number) => void;
  updateCartQty: (productId: string, qty: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  refreshStorefront: (forceFresh?: boolean) => Promise<void>;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
  toast: string | null;
  showToast: (msg: string) => void;
  waLink: (message: string) => string;
}

const DEFAULT_SETTINGS: StoreSettings = {
  store_name: "attips",
  tagline: "Everything at Your Fingertips.",
  whatsapp_number: "918977355455",
  whatsapp_display: "+91 89773 55455",
  delivery_charge: 40,
  free_delivery_threshold: 499,
  upi_id: "attips@icici",
  store_address: "142 Heritage Promenade, Road No. 36, Jubilee Hills, Hyderabad 500033",
  store_email: "attipsproducts@gmail.com",
  store_hours: "",
  hero_title: "Everyday Elegance, Delivered at Dawn.",
  hero_subtitle:
    "From farm-crisp vegetables, aged basmati, and cold-chain meats to on-demand chauffeur cabs—ATTIPS brings curated daily living to your fingertips.",
  about_text:
    "Founded on the promise of Everything at Your Fingertips, ATTIPS unites neighborhood trust with boutique quality.",
  razorpay_enabled: false,
  razorpay_key_id: null,
  google_maps_key: null,
};

const StoreContext = createContext<StoreContextValue | null>(null);
const STOREFRONT_CACHE_KEY = "attips_sf_cache_v1";

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<ProductItem[]>([]);
  const [offers, setOffers] = useState<OfferItem[]>([]);
  const [banners, setBanners] = useState<BannerItem[]>([]);
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>([]);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [permissions, setPermissions] = useState<RolePermissionsMap>({});
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  }, []);

  const applyStorefrontData = useCallback((data: Record<string, unknown>) => {
    if (data.settings) setSettings(data.settings as StoreSettings);
    if (Array.isArray(data.categories)) setCategories(data.categories as CategoryItem[]);
    if (Array.isArray(data.products)) setProducts(data.products as ProductItem[]);
    if (Array.isArray(data.featuredProducts)) setFeaturedProducts(data.featuredProducts as ProductItem[]);
    if (Array.isArray(data.offers)) setOffers(data.offers as OfferItem[]);
    if (Array.isArray(data.banners)) setBanners(data.banners as BannerItem[]);
    if (Array.isArray(data.testimonials)) setTestimonials(data.testimonials as TestimonialItem[]);
  }, []);

  const refreshStorefront = useCallback(
    async (forceFresh = false) => {
      try {
        const url = forceFresh ? `/api/storefront?fresh=${Date.now()}` : "/api/storefront";
        const res = await fetch(url, forceFresh ? { cache: "no-store" } : undefined);
        if (!res.ok) return;
        const data = await res.json();
        applyStorefrontData(data);
        try {
          sessionStorage.setItem(STOREFRONT_CACHE_KEY, JSON.stringify(data));
        } catch {
          // Ignore quota issues
        }
      } catch {
        // Keep cached/default state on transient network issue
      }
    },
    [applyStorefrontData]
  );

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setUser(data.user || null);
      setPermissions(data.permissions || {});
    } catch {
      setUser(null);
      setPermissions({});
    }
  }, []);

  const hasPermission = useCallback(
    (moduleName: string, action: PermissionAction = "view") => {
      if (!user) return false;
      if (user.role === "admin") {
        const adminMod = permissions[moduleName];
        if (!adminMod) return true;
        return Boolean(adminMod[action]);
      }
      const mod = permissions[moduleName];
      return Boolean(mod?.[action]);
    },
    [permissions, user]
  );

  useEffect(() => {
    try {
      const cachedSf = sessionStorage.getItem(STOREFRONT_CACHE_KEY);
      if (cachedSf) applyStorefrontData(JSON.parse(cachedSf));
    } catch {
      // Ignore invalid cache
    }
    try {
      const saved = localStorage.getItem("attips_cart_v1");
      if (saved) setCart(JSON.parse(saved));
    } catch {
      // Ignore invalid localStorage
    }
    refreshStorefront();
    refreshUser();
  }, [applyStorefrontData, refreshStorefront, refreshUser]);

  useEffect(() => {
    try {
      localStorage.setItem("attips_cart_v1", JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  const addToCart = useCallback(
    (product: ProductItem, qty = 1) => {
      if (product.quantity_available <= 0) {
        showToast("Currently out of stock — enquire on WhatsApp");
        return;
      }
      setCart((prev) => {
        const idx = prev.findIndex((i) => i.product_id === product.id);
        if (idx >= 0) {
          const next = [...prev];
          const updatedQty = Math.min(product.quantity_available, next[idx].quantity + qty);
          next[idx] = { ...next[idx], quantity: updatedQty, price: product.price, max_qty: product.quantity_available };
          return next;
        }
        return [
          ...prev,
          {
            product_id: product.id,
            name: product.name,
            slug: product.slug,
            unit: product.unit,
            price: product.price,
            image_url: product.image_url,
            quantity: Math.min(product.quantity_available, qty),
            max_qty: product.quantity_available,
          },
        ];
      });
      showToast(`Added ${product.name} to your basket`);
    },
    [showToast]
  );

  const updateCartQty = useCallback((productId: string, qty: number) => {
    setCart((prev) => {
      if (qty <= 0) return prev.filter((i) => i.product_id !== productId);
      return prev.map((i) =>
        i.product_id === productId ? { ...i, quantity: Math.min(i.max_qty || 99, qty) } : i
      );
    });
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((i) => i.product_id !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setPermissions({});
    showToast("Signed out cleanly");
  }, [showToast]);

  const waLink = useCallback(
    (message: string) => {
      const clean = String(settings.whatsapp_number || "918977355455").replace(/\D/g, "");
      return `https://wa.me/${clean}?text=${encodeURIComponent(message)}`;
    },
    [settings.whatsapp_number]
  );

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const cartSubtotal = Number(cart.reduce((acc, item) => acc + item.price * item.quantity, 0).toFixed(2));

  const contextValue = useMemo<StoreContextValue>(
    () => ({
      settings,
      categories,
      products,
      featuredProducts,
      offers,
      banners,
      testimonials,
      user,
      permissions,
      hasPermission,
      cart,
      cartCount,
      cartSubtotal,
      cartOpen,
      setCartOpen,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      refreshStorefront,
      refreshUser,
      logout,
      toast,
      showToast,
      waLink,
    }),
    [
      settings,
      categories,
      products,
      featuredProducts,
      offers,
      banners,
      testimonials,
      user,
      permissions,
      hasPermission,
      cart,
      cartCount,
      cartSubtotal,
      cartOpen,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      refreshStorefront,
      refreshUser,
      logout,
      toast,
      showToast,
      waLink,
    ]
  );

  return (
    <StoreContext.Provider value={contextValue}>
      {children}
      {toast && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-xl bg-[#3B006B] text-white border border-[#F8CB46]/70 shadow-xl text-xs sm:text-sm font-bold animate-fade-slide">
          {toast}
        </div>
      )}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
