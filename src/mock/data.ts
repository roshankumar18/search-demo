import type { Product } from "../types/platform";

// Neutral gradient placeholder, built in the browser so nothing is hotlinked.
function art(a: string, b: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="400" height="500" fill="url(#g)"/><rect x="150" y="130" width="100" height="250" rx="22" fill="#fff" fill-opacity=".55"/><rect x="170" y="100" width="60" height="40" rx="8" fill="#fff" fill-opacity=".7"/></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

type Row = [handle: string, title: string, type: string, category: string, colour: string, price: number, compareAt: number | null, a: string, b: string, stock?: boolean];
const rows: Row[] = [
  ["matte-sunscreen-spf-50", "Matte Finish Sunscreen SPF 50", "Sunscreen", "Sun Care", "White", 549, 649, "#fde68a", "#fbbf24"],
  ["invisible-gel-sunscreen-spf-40", "Invisible Gel Sunscreen SPF 40", "Sunscreen", "Sun Care", "Clear", 499, null, "#bae6fd", "#7dd3fc"],
  ["tinted-mineral-sunscreen-spf-30", "Tinted Mineral Sunscreen SPF 30", "Sunscreen", "Sun Care", "Beige", 699, 799, "#fed7aa", "#fdba74"],
  ["vitamin-c-face-serum", "Vitamin C 10% Face Serum", "Serum", "Face Serums", "Orange", 799, 999, "#fdba74", "#fb923c"],
  ["niacinamide-serum-10", "Niacinamide 10% Clarifying Serum", "Serum", "Face Serums", "White", 599, null, "#e2e8f0", "#cbd5e1"],
  ["hyaluronic-hydrating-serum", "Hyaluronic Acid Hydrating Serum", "Serum", "Face Serums", "Clear", 649, 749, "#a5f3fc", "#67e8f9"],
  ["gentle-foaming-face-wash", "Gentle Foaming Face Wash", "Cleanser", "Cleansers", "White", 349, null, "#d9f99d", "#bef264"],
  ["salicylic-acid-face-wash", "Salicylic Acid Face Wash for Oily Skin", "Cleanser", "Cleansers", "Green", 399, 449, "#bbf7d0", "#86efac"],
  ["ceramide-barrier-moisturiser", "Ceramide Barrier Moisturiser", "Moisturiser", "Moisturisers", "White", 699, 799, "#fbcfe8", "#f9a8d4"],
  ["oil-free-gel-moisturiser", "Oil-Free Gel Moisturiser", "Moisturiser", "Moisturisers", "Blue", 449, null, "#c7d2fe", "#a5b4fc"],
  ["under-eye-brightening-cream", "Under Eye Brightening Cream", "Eye Care", "Eye Care", "Pink", 549, 649, "#fecdd3", "#fda4af", false],
  ["clay-detox-face-mask", "Clay Detox Face Mask", "Mask", "Masks", "Grey", 429, null, "#d6d3d1", "#a8a29e"],
];

// Later rows count as newer; earlier rows sell better.
export const products: (Product & { rank: number })[] = rows.map(([handle, title, type, category, colour, price, compareAt, a, b, stock], i) => ({
  id: String(1000 + i), handle, title, productType: type, vendor: "Dr. Sheth's", price, compareAt,
  inStock: stock !== false, image: art(a, b), sizes: [], colours: [colour], category, rank: i,
}));
