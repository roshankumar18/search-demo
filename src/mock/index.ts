// A tiny in-browser stand-in for the platform API, so the demo runs without keys.
import type { Facet, SearchParams, SearchResponse, Suggestion } from "../types/platform";
import { products } from "./data";

const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => { clearTimeout(t); reject(new DOMException("Aborted", "AbortError")); });
  });

const words = (s: string) => s.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
const text = (p: (typeof products)[number]) => [p.title, p.productType, p.category, ...p.colours].join(" ").toLowerCase();
const matches = (q: string) => products.filter((p) => words(q).filter((w) => !["for","the","and"].includes(w)).some((w) => text(p).includes(w)));

function facetsOf(list: typeof products): Facet[] {
  const count = (get: (p: (typeof products)[number]) => string | null) => {
    const m = new Map<string, number>();
    for (const p of list) { const v = get(p); if (v) m.set(v, (m.get(v) ?? 0) + 1); }
    return [...m].map(([value, count]) => ({ value, count })).sort((a, b) => b.count - a.count);
  };
  const prices = list.map((p) => p.price ?? 0);
  return [
    { field: "tax_l2", values: count((p) => p.category) },
    { field: "tax_color_primary", values: count((p) => p.colours[0] ?? null) },
    { field: "price", values: [], min: Math.min(...prices, 0), max: Math.max(...prices, 0) },
  ];
}

export async function search(p: SearchParams): Promise<SearchResponse> {
  await wait(120);
  let list = p.q.trim() ? matches(p.q) : [...products];
  const facets = facetsOf(list); // facets show the options for the text match, before filters narrow it
  if (p.priceMin != null) list = list.filter((x) => (x.price ?? 0) >= p.priceMin!);
  if (p.priceMax != null) list = list.filter((x) => (x.price ?? 0) <= p.priceMax!);
  const byField: Record<string, (x: (typeof products)[number]) => string | undefined> = {
    tax_l2: (x) => x.category ?? undefined, tax_color_primary: (x) => x.colours[0],
  };
  for (const [field, chosen] of Object.entries(p.filters)) {
    if (chosen.length && byField[field]) list = list.filter((x) => chosen.includes(byField[field](x) ?? ""));
  }
  const sorts = {
    relevance: (a: (typeof products)[number], b: (typeof products)[number]) => a.rank - b.rank,
    price_asc: (a: (typeof products)[number], b: (typeof products)[number]) => (a.price ?? 0) - (b.price ?? 0),
    price_desc: (a: (typeof products)[number], b: (typeof products)[number]) => (b.price ?? 0) - (a.price ?? 0),
    newest: (a: (typeof products)[number], b: (typeof products)[number]) => b.rank - a.rank,
    bestselling: (a: (typeof products)[number], b: (typeof products)[number]) => a.rank - b.rank,
  };
  list.sort(sorts[p.sort]);
  const start = (p.page - 1) * p.perPage;
  const page = list.slice(start, start + p.perPage).map(({ rank: _rank, ...rest }) => rest);
  return { found: list.length, page: p.page, perPage: p.perPage, products: page, facets, mode: p.mode, degraded: false };
}

export async function suggest(q: string): Promise<Suggestion[]> {
  await wait(60);
  const w = q.toLowerCase().trim();
  if (!w) return [];
  const queries = ["sunscreen for oily skin", "vitamin c serum", "face wash", "moisturiser for dry skin"]
    .filter((s) => s.startsWith(w) || s.includes(w)).map((phrase) => ({ phrase, kind: "query" }));
  const titles = products.filter((p) => p.title.toLowerCase().includes(w)).map((p) => ({ phrase: p.title, kind: "title" }));
  return [...queries, ...titles].slice(0, 8);
}

const answer =
  "For oily skin, a light matte or gel finish works best, so it does not feel greasy under makeup. " +
  "Here are two sunscreens under ₹600 that fit:\n\n" +
  '<ProductList title="Sunscreens under ₹600" ids="matte-sunscreen-spf-50,invisible-gel-sunscreen-spf-40">\n\n' +
  "Apply a generous amount, about two finger-lengths, and re-apply every two to three hours outdoors. " +
  "Pair it with the salicylic acid face wash at night if you want extra oil control.\n\n" +
  '<ProductList title="Pairs well with" ids="salicylic-acid-face-wash,oil-free-gel-moisturiser">';

/** Streams a scripted answer a few characters at a time, like the live chat. */
export async function chat(_message: string, onText: (piece: string) => void, signal: AbortSignal) {
  await wait(700, signal);
  for (let i = 0; i < answer.length; i += 4) {
    onText(answer.slice(i, i + 4));
    await wait(25, signal);
  }
}
