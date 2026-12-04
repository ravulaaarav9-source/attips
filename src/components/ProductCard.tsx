"use client";

import React, { memo } from "react";
import Link from "next/link";
import { Heart, Minus, Plus } from "lucide-react";
import { useStore, type ProductItem } from "@/context/StoreContext";

export const ProductCard = memo(function ProductCard({ product }: { product: ProductItem }) {
  const { cart, addToCart, updateCartQty, wishlist, toggleWishlist } = useStore();
  const inCart = cart.find((i) => i.product_id === product.id);
  const wished = wishlist.includes(product.id);
  const outOfStock = product.quantity_available <= 0;
  const discountPct =
    product.mrp && product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0;

  return (
    <article className="group bg-white border border-[#E5E8F0] rounded-2xl overflow-hidden transition-all duration-200 hover:border-[#3B006B]/40 hover:shadow-lg flex flex-col">
      <Link href={`/product/${product.slug}`} className="relative block aspect-[4/3] bg-[#F6F8FC] overflow-hidden">
        <img
          src={product.image_url}
          alt={product.name}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        {discountPct > 0 && (
          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-[#FF3269] text-white shadow-xs">
            {discountPct}% OFF
          </span>
        )}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleWishlist(product.id, product.name);
          }}
          aria-label="Toggle wishlist"
          className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/90 hover:bg-white flex items-center justify-center shadow-xs cursor-pointer"
        >
          <Heart className={`w-4 h-4 ${wished ? "text-[#FF3269] fill-[#FF3269]" : "text-[#64748B]"}`} />
        </button>
      </Link>

      <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
        <div>
          <div className="text-[11px] font-semibold text-[#64748B]">{product.unit}</div>
          <Link href={`/product/${product.slug}`}>
            <h3 className="text-sm sm:text-[15px] font-bold text-[#1A1D21] group-hover:text-[#3B006B] line-clamp-2 leading-snug mt-0.5">
              {product.name}
            </h3>
          </Link>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <div>
            <div className="text-base font-extrabold text-[#1A1D21]">₹{product.price}</div>
            {product.mrp && product.mrp > product.price && (
              <div className="text-[11px] text-[#94A3B8] line-through leading-none">₹{product.mrp}</div>
            )}
          </div>

          {outOfStock ? (
            <span className="px-2.5 py-1.5 rounded-lg bg-[#F1F5F9] text-[11px] font-bold text-[#64748B]">
              Sold Out
            </span>
          ) : inCart ? (
            <div className="flex items-center bg-[#0C831F] text-white rounded-lg px-1.5 py-1 shadow-xs">
              <button
                onClick={() => updateCartQty(product.id, inCart.quantity - 1)}
                className="p-1 hover:opacity-80 cursor-pointer"
                aria-label="Decrease quantity"
              >
                <Minus className="w-3.5 h-3.5 stroke-[3]" />
              </button>
              <span className="px-2 text-xs font-extrabold min-w-[22px] text-center">{inCart.quantity}</span>
              <button
                onClick={() => updateCartQty(product.id, inCart.quantity + 1)}
                className="p-1 hover:opacity-80 cursor-pointer"
                aria-label="Increase quantity"
              >
                <Plus className="w-3.5 h-3.5 stroke-[3]" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => addToCart(product, 1)}
              className="px-4 py-1.5 rounded-lg border-2 border-[#0C831F] bg-[#F0FDF4] text-[#0C831F] text-xs font-extrabold hover:bg-[#0C831F] hover:text-white transition-colors cursor-pointer"
            >
              ADD
            </button>
          )}
        </div>
      </div>
    </article>
  );
});
