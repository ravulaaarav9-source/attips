"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Search, SlidersHorizontal } from "lucide-react";
import { useStore, type ProductItem } from "@/context/StoreContext";
import { ProductCard } from "@/components/ProductCard";

function ProductsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { categories, products: cachedProducts } = useStore();

  const initialCat = searchParams.get("category") || "all";
  const initialSearch = searchParams.get("search") || "";

  const [selectedCat, setSelectedCat] = useState(initialCat);
  const [search, setSearch] = useState(initialSearch);
  const [sort, setSort] = useState("featured");
  const [brandFilter, setBrandFilter] = useState("all");
  const [maxPrice, setMaxPrice] = useState("");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [fetchedProducts, setFetchedProducts] = useState<ProductItem[] | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setSelectedCat(searchParams.get("category") || "all");
    setSearch(searchParams.get("search") || "");
  }, [searchParams]);

  useEffect(() => {
    if (selectedCat === "all" && !search.trim() && sort === "featured" && cachedProducts.length > 0) {
      setFetchedProducts(null);
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(cachedProducts.length === 0);
    const params = new URLSearchParams();
    if (selectedCat !== "all") params.set("category", selectedCat);
    if (search.trim()) params.set("search", search.trim());
    if (sort !== "featured") params.set("sort", sort);

    fetch(`/api/products?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        if (active) setFetchedProducts(d.products || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedCat, search, sort, cachedProducts.length]);

  const products = fetchedProducts ?? cachedProducts;

  const handleCategoryChange = (slug: string) => {
    setSelectedCat(slug);
    const params = new URLSearchParams();
    if (slug !== "all") params.set("category", slug);
    if (search.trim()) params.set("search", search.trim());
    router.replace(`/products${params.toString() ? `?${params.toString()}` : ""}`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#1A1D21]">
            {selectedCat === "all"
              ? "All Products"
              : categories.find((c) => c.slug === selectedCat)?.name || "Department"}
          </h1>
          <p className="text-xs text-[#64748B]">{products.length} items available</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-56">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by name or SKU..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-[#E5E8F0] text-sm focus:outline-none focus:border-[#3B006B]"
            />
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          </div>

          <input
            type="text"
            value={brandFilter === "all" ? "" : brandFilter}
            onChange={(e) => setBrandFilter(e.target.value.trim() || "all")}
            placeholder="Brand filter..."
            className="w-28 sm:w-32 px-3 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs font-semibold focus:outline-none focus:border-[#3B006B]"
          />

          <input
            type="number"
            min={0}
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="Max ₹"
            className="w-24 px-3 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs font-semibold focus:outline-none focus:border-[#3B006B]"
          />

          <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#E5E8F0] text-xs font-bold text-[#1A1D21] cursor-pointer">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="accent-[#0C831F]"
            />
            <span>In Stock</span>
          </label>

          <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#E5E8F0]">
            <SlidersHorizontal className="w-4 h-4 text-[#3B006B]" />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="text-xs font-bold bg-transparent focus:outline-none text-[#1A1D21]"
            >
              <option value="featured">Recommended</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="newest">Newest</option>
            </select>
          </div>
        </div>
      </div>

      {/* Category Filter Chips */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => handleCategoryChange("all")}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
            selectedCat === "all"
              ? "bg-[#3B006B] text-white"
              : "bg-white border border-[#E5E8F0] text-[#1A1D21] hover:border-[#3B006B]"
          }`}
        >
          All Items
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => handleCategoryChange(cat.slug)}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
              selectedCat === cat.slug
                ? "bg-[#3B006B] text-white"
                : "bg-white border border-[#E5E8F0] text-[#1A1D21] hover:border-[#3B006B]"
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-72 rounded-2xl bg-white animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-14 bg-white border border-[#E5E8F0] rounded-2xl space-y-2">
          <h2 className="text-xl font-extrabold text-[#1A1D21]">No matching items found</h2>
          <p className="text-sm text-[#64748B]">Try another search or ask us on WhatsApp.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
          {products
            .filter((p) => {
              if (brandFilter !== "all" && !(p.brand || "").toLowerCase().includes(brandFilter.toLowerCase())) return false;
              if (maxPrice && Number(p.price) > Number(maxPrice)) return false;
              if (inStockOnly && Number(p.quantity_available) <= 0) return false;
              return true;
            })
            .map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
        </div>
      )}
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="max-w-7xl mx-auto px-6 py-12">Loading shop...</div>}>
      <ProductsContent />
    </Suspense>
  );
}
