import { useEffect, useRef } from "react";
import type { Product } from "../types/platform";
import { SHOP_URL } from "../lib/platform-api";
import { formatPrice } from "../lib/format-price";
const rupees = (n: number | null) => formatPrice(n ?? undefined);

export function ProductModal({ product, onClose }: { product: Product; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const discounted = product.compareAt != null && product.price != null && product.compareAt > product.price;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-stone-900/50 p-0 sm:items-center sm:p-6" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={product.title} onClick={(e) => e.stopPropagation()}
        className="grid max-h-full w-full max-w-3xl overflow-auto rounded-t-3xl bg-white sm:grid-cols-2 sm:rounded-3xl">
        <div className="aspect-[4/5] bg-stone-100 sm:aspect-auto">
          {product.image && <img src={product.image} alt={product.title} className="h-full w-full object-cover" />}
        </div>
        <div className="flex flex-col gap-4 p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            {product.productType && <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-900">{product.productType}</span>}
            <button ref={closeRef} onClick={onClose} aria-label="Close" className="ml-auto rounded-full p-1.5 text-stone-500 hover:bg-stone-100">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 5l10 10M15 5L5 15" /></svg>
            </button>
          </div>
          <h2 className="text-2xl font-semibold">{product.title}</h2>
          <p className="flex items-baseline gap-3">
            <span className="text-2xl font-semibold">{rupees(product.price)}</span>
            {discounted && <span className="text-stone-400 line-through">{rupees(product.compareAt)}</span>}
          </p>
          <p className="text-sm text-stone-500">
            {[product.vendor, product.category, product.inStock ? "In stock" : "Sold out"].filter(Boolean).join(" · ")}
          </p>
          {product.handle && (
            <a href={SHOP_URL + product.handle} target="_blank" rel="noreferrer"
              className="mt-auto rounded-full bg-amber-600 px-5 py-3 text-center font-medium text-white hover:bg-amber-700">
              View on Dr. Sheth's store
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
