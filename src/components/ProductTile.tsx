import { ProductCard } from "./ProductCard";
import { toCard } from "../lib/platform-api";
import type { Product } from "../types/platform";

/** The existing ProductCard, made clickable, for platform products. */
export function ProductTile({ product, onOpen }: { product: Product; onOpen: (p: Product) => void }) {
  return (
    <button type="button" onClick={() => onOpen(product)} aria-label={`Open ${product.title}`} className="block h-full w-full rounded-2xl text-left">
      <ProductCard product={toCard(product)} />
    </button>
  );
}
