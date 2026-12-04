"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
} from "lucide-react";
import { useStore, type ProductItem } from "@/context/StoreContext";
import { ProductCard } from "@/components/ProductCard";

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const { addToCart, waLink, wishlist, toggleWishlist, recordViewedProduct } = useStore();
  const [product, setProduct] = useState<ProductItem | null>(null);
  const [related, setRelated] = useState<ProductItem[]>([]);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!params?.slug) return;
    setLoading(true);
    fetch(`/api/products/${params.slug}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.product) {
          setProduct(d.product);
          setRelated(d.related || []);
          recordViewedProduct(d.product);
        }
      })
      .finally(() => setLoading(false));
  }, [params?.slug, recordViewedProduct]);

  if (loading) {
    return <div className="max-w-6xl mx-auto px-6 py-16">Loading item...</div>;
  }

  if (!product) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-20 text-center space-y-4">
        <h1 className="text-2xl font-black text-[#1A1D21]">Product Not Found</h1>
        <Link href="/products" className="inline-block px-5 py-2.5 rounded-xl bg-[#3B006B] text-white text-sm font-bold">
          Back to Shop
        </Link>
      </div>
    );
  }

  const outOfStock = product.quantity_available <= 0;
  const savings = product.mrp && product.mrp > product.price ? product.mrp - product.price : 0;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-12">
      <Link
        href={`/products?category=${product.category_slug}`}
        className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#3B006B] hover:underline"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to {product.category_name}</span>
      </Link>

      <div className="bg-white border border-[#E5E8F0] rounded-3xl p-5 sm:p-8 grid lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-6 rounded-2xl overflow-hidden bg-[#F6F8FC]">
          <img
            src={product.image_url}
            alt={product.name}
            className="w-full aspect-[4/3] object-cover"
          />
        </div>

        <div className="lg:col-span-6 space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-1 rounded-lg bg-[#F3E8FF] text-[#3B006B] text-xs font-extrabold">
              {product.category_name}
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-black text-[#1A1D21] leading-tight">
            {product.name}
          </h1>

          <div className="text-sm font-bold text-[#64748B]">Pack Size: {product.unit}</div>

          <p className="text-sm text-[#475569] leading-relaxed">{product.description}</p>

          <div className="flex items-center justify-between p-4 rounded-2xl bg-[#F4F6FB]">
            <div>
              <div className="flex items-baseline gap-2.5">
                <span className="text-3xl font-black text-[#1A1D21]">₹{product.price}</span>
                {product.mrp && product.mrp > product.price && (
                  <span className="text-sm text-[#94A3B8] line-through">₹{product.mrp}</span>
                )}
                {savings > 0 && (
                  <span className="px-2 py-0.5 rounded-md bg-[#FF3269] text-white text-xs font-extrabold">
                    SAVE ₹{savings}
                  </span>
                )}
              </div>
              <div className="text-[11px] text-[#64748B]">
                {product.gst_rate && Number(product.gst_rate) > 0
                  ? `Inclusive of ${product.gst_rate}% GST`
                  : "Inclusive of all taxes"}
                {product.sku ? ` • SKU: ${product.sku}` : ""}
                {product.brand ? ` • Brand: ${product.brand}` : ""}
              </div>
              {(product.batch_no || product.expiry_date || product.specifications) && (
                <div className="mt-2 p-2.5 rounded-xl bg-[#F4F6FB] border border-[#E5E8F0] text-[11px] text-[#475569] space-y-0.5">
                  {product.specifications && <div>{product.specifications}</div>}
                  {(product.batch_no || product.expiry_date) && (
                    <div>
                      {product.batch_no ? `Batch: ${product.batch_no}` : ""}
                      {product.batch_no && product.expiry_date ? " • " : ""}
                      {product.expiry_date ? `Best Before: ${product.expiry_date}` : ""}
                    </div>
                  )}
                </div>
              )}
            </div>

            <span
              className={`inline-flex items-center gap-1 text-xs font-extrabold px-3 py-1.5 rounded-xl ${
                outOfStock ? "bg-red-100 text-red-700" : "bg-[#DCFCE7] text-[#166534]"
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {outOfStock ? "Sold Out" : `${product.quantity_available} in stock`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[#F4F6FB] border border-[#E5E8F0]">
              <button
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="p-1 text-[#1A1D21] cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-7 text-center font-extrabold text-sm">{qty}</span>
              <button
                onClick={() => setQty((q) => Math.min(product.quantity_available || 1, q + 1))}
                className="p-1 text-[#1A1D21] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              onClick={() => addToCart(product, qty)}
              disabled={outOfStock}
              className="flex-1 min-w-[170px] py-3.5 px-5 rounded-xl bg-[#0C831F] text-white font-extrabold text-sm flex items-center justify-center gap-2 hover:bg-[#0A6E1A] disabled:opacity-45 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Add to Cart • ₹{(product.price * qty).toFixed(0)}</span>
            </button>

            <button
              type="button"
              onClick={() => toggleWishlist(product.id, product.name)}
              className={`py-3.5 px-4 rounded-xl border font-extrabold text-sm inline-flex items-center gap-1.5 cursor-pointer ${
                wishlist.includes(product.id)
                  ? "bg-pink-50 border-[#FF3269] text-[#FF3269]"
                  : "bg-white border-[#E5E8F0] text-[#475569]"
              }`}
            >
              <Heart className={`w-4 h-4 ${wishlist.includes(product.id) ? "fill-[#FF3269]" : ""}`} />
              <span>Save</span>
            </button>

            <a
              href={waLink(
                `Hello attips! I want to check/order ${qty}x ${product.name} (${product.unit}) at ₹${product.price}.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="py-3.5 px-4 rounded-xl bg-[#25D366] text-white font-extrabold text-sm inline-flex items-center gap-1.5"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl sm:text-2xl font-black text-[#1A1D21]">Frequently Bought Together</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
