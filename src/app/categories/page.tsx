"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useStore, type ProductItem } from "@/context/StoreContext";
import { ProductCard } from "@/components/ProductCard";

export default function CategoriesPage() {
  const { categories } = useStore();
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/products")
      .then((r) => r.json())
      .then((d) => setProducts(d.products || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      <div>
        <span className="text-xs font-extrabold uppercase tracking-wider text-[#FF3269]">
          Quick Departments
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-[#1A1D21] mt-1">
          Shop by Category
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {categories.map((cat) => (
          <Link
            key={cat.id}
            href={`/products?category=${cat.slug}`}
            className="group bg-white border border-[#E5E8F0] rounded-2xl overflow-hidden grid sm:grid-cols-5 items-center hover:border-[#3B006B] hover:shadow-md transition-all"
          >
            <div className="sm:col-span-2 h-44 sm:h-full overflow-hidden bg-[#F4F6FB]">
              <img
                src={cat.image_url}
                alt={cat.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
              />
            </div>
            <div className="sm:col-span-3 p-5 space-y-2">
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#F0FDF4] text-[#0C831F] text-[11px] font-extrabold">
                {cat.product_count ?? 0} Items Ready
              </span>
              <h2 className="text-2xl font-black text-[#1A1D21]">{cat.name}</h2>
              <p className="text-xs sm:text-sm text-[#64748B]">{cat.description}</p>
              <div className="inline-flex items-center gap-1 text-xs font-extrabold text-[#3B006B] pt-1">
                <span>Browse {cat.name}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </div>
          </Link>
        ))}
      </div>

      {!loading &&
        categories.map((cat) => {
          const catProducts = products.filter((p) => p.category_slug === cat.slug).slice(0, 4);
          if (catProducts.length === 0) return null;
          return (
            <section key={cat.id} className="space-y-4 pt-4 border-t border-[#E5E8F0]">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-xl sm:text-2xl font-black text-[#1A1D21]">{cat.name}</h2>
                <Link
                  href={`/products?category=${cat.slug}`}
                  className="text-xs sm:text-sm font-extrabold text-[#0C831F] hover:underline"
                >
                  See All →
                </Link>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
                {catProducts.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            </section>
          );
        })}
    </div>
  );
}
