import { useEffect, useState } from "react";
import { ApiError, MOCK, MODE_LABEL, brand, loadCatalogue, search, suggest } from "../lib/platform-api";
import type { Facet, Product, SearchParams, Sort } from "../types/platform";
import type { FacetDistribution } from "../types/catalog-search";
import { SearchBar } from "../components/SearchBar";
import { FilterBar } from "../components/FilterBar";
import { ProductTile } from "../components/ProductTile";
import { ProductModal } from "../components/ProductModal";
import { ChatPanel } from "../components/ChatPanel";

const SORTS: [Sort, string][] = [
  ["relevance", "Relevance"], ["price_asc", "Price: low to high"], ["price_desc", "Price: high to low"],
  ["newest", "Newest"], ["bestselling", "Bestselling"],
];
const LABELS: Record<string, string> = {
  tax_l1: "Category", tax_l2: "Category", tax_l3: "Subcategory", tax_l4: "Type", tax_l5: "Concern",
  tax_color_primary: "Colour", product_type: "Product type", sizes: "Size",
};
const START: SearchParams = { q: "", mode: "hybrid", sort: "relevance", page: 1, perPage: 24, filters: {} };

export default function PlatformDemo() {
  const [query, setQuery] = useState("");
  const [params, setParams] = useState<SearchParams>(START);
  const [products, setProducts] = useState<Product[]>([]);
  const [facets, setFacets] = useState<Facet[]>([]);
  const [info, setInfo] = useState<{ found: number; mode: string; degraded: boolean; ms: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [selected, setSelected] = useState<Product | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [catalogue, setCatalogue] = useState(new Map<string, Product>());
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");

  // Changing anything but the page starts again from page 1.
  const change = (patch: Partial<SearchParams>) => setParams((p) => ({ ...p, page: 1, ...patch }));

  useEffect(() => {
    let stale = false;
    setLoading(true); setError("");
    const t0 = performance.now();
    search(params)
      .then((r) => {
        if (stale) return;
        setProducts((old) => (params.page > 1 ? [...old, ...r.products] : r.products));
        setFacets(r.facets);
        setInfo({ found: r.found, mode: r.mode, degraded: r.degraded, ms: Math.round(performance.now() - t0) });
      })
      .catch((e) => !stale && setError(e instanceof ApiError ? e.message : "Search failed. Please try again."))
      .finally(() => !stale && setLoading(false));
    return () => { stale = true; };
  }, [params]);

  // Suggestions, 150 ms after the shopper stops typing.
  useEffect(() => {
    if (!query.trim()) { setSuggestions([]); return; }
    let stale = false;
    const t = setTimeout(() => {
      suggest(query).then((r) => !stale && setSuggestions(r.map((s) => s.phrase))).catch(() => !stale && setSuggestions([]));
    }, 150);
    return () => { stale = true; clearTimeout(t); };
  }, [query]);

  // The whole catalogue, so chat answers can show cards for the handles they mention.
  useEffect(() => {
    loadCatalogue()
      .then((all) => setCatalogue(new Map(all.flatMap((p) => (p.handle ? [[p.handle, p] as const] : [])))))
      .catch(() => { /* chat cards just won't resolve */ });
  }, []);

  const searchFor = (q: string) => { setQuery(q); setSuggestions([]); change({ q }); };

  // FilterBar wants { field: { value: count } } and the set of ticked values.
  const dist: FacetDistribution = Object.fromEntries(
    facets.filter((f) => f.field !== "price").map((f) => [f.field, Object.fromEntries(f.values.map((v) => [v.value, v.count]))]));
  const active = Object.fromEntries(Object.entries(params.filters).map(([k, v]) => [k, new Set(v)]));
  const onFilter = (field: string, value: string, checked: boolean) =>
    setParams((p) => {
      const cur = p.filters[field] ?? [];
      const next = checked ? [...cur, value] : cur.filter((v) => v !== value);
      return { ...p, page: 1, filters: { ...p.filters, [field]: next } };
    });
  const applyPrice = () => change({ priceMin: minPrice === "" ? undefined : Number(minPrice), priceMax: maxPrice === "" ? undefined : Number(maxPrice) });
  const clearAll = () => { setMinPrice(""); setMaxPrice(""); change({ filters: {}, priceMin: undefined, priceMax: undefined }); };

  const hasMore = info != null && products.length < info.found;
  const priceInput = "w-24 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm";

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_#fff7ed_0%,_#fafaf9_45%,_#f5f5f4_100%)]">
      <header className="border-b border-stone-200/80 bg-white/80 backdrop-blur">
        <div className="mx-auto max-w-[1600px] px-4 py-8 sm:px-6 lg:px-8">
          <div className="mb-6 flex items-end justify-between gap-3">
            <div>
              <p className="text-sm font-semibold tracking-widest text-amber-700 uppercase">Helium platform</p>
              <h1 className="font-display text-3xl font-bold text-stone-900 sm:text-4xl">Site search and shop chat</h1>
              <p className="mt-1 text-sm text-stone-500">Brand: {brand()}. Type to search, or ask the assistant.</p>
            </div>
            <button onClick={() => setChatOpen(true)} className="rounded-2xl bg-amber-600 px-5 py-3 text-sm font-semibold text-white hover:bg-amber-700">
              Shop assistant
            </button>
          </div>
          <SearchBar value={query} onChange={setQuery} onSubmit={() => searchFor(query)} loading={loading}
            placeholder="Search skincare, e.g. vitamin c serum" suggestions={suggestions} onPick={searchFor} />
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] space-y-5 px-4 py-8 pb-24 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <p className="text-sm text-stone-500" aria-live="polite">
            {info && !error && (
              <>
                <span className="font-medium text-stone-800">{info.found} products</span> found · {info.mode} search
                {info.degraded ? " (fell back to keyword)" : ""} · {info.ms} ms
              </>
            )}
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 sm:ml-auto">
            <div className="flex rounded-full border border-stone-300 bg-white p-0.5 text-sm" role="group" aria-label="Search mode">
              {(["hybrid", "keyword"] as const).map((m) => (
                <button key={m} aria-pressed={params.mode === m} onClick={() => change({ mode: m })}
                  className={`rounded-full px-3 py-1 capitalize ${params.mode === m ? "bg-stone-900 text-white" : "text-stone-600"}`}>{m}</button>
              ))}
            </div>
            <label className="flex items-center gap-2 text-sm text-stone-600">Sort
              <select value={params.sort} onChange={(e) => change({ sort: e.target.value as Sort })} className="rounded-lg border border-stone-300 bg-white px-3 py-1.5">
                {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
          </div>
        </div>

        <FilterBar facets={dist} activeFilters={active} onFilterChange={onFilter} onClear={clearAll}
          order={Object.keys(dist)} labels={LABELS} />

        <div className="flex flex-wrap items-center gap-2 text-sm text-stone-600">
          <span className="font-medium">Price (₹)</span>
          <label><span className="sr-only">Minimum price</span>
            <input type="number" min={0} placeholder="Min" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} onBlur={applyPrice} onKeyDown={(e) => e.key === "Enter" && applyPrice()} className={priceInput} /></label>
          <span>to</span>
          <label><span className="sr-only">Maximum price</span>
            <input type="number" min={0} placeholder="Max" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} onBlur={applyPrice} onKeyDown={(e) => e.key === "Enter" && applyPrice()} className={priceInput} /></label>
        </div>

        <section aria-busy={loading}>
          {error ? (
            <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>
          ) : !loading && products.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-white/60 px-6 py-16 text-center">
              <p className="font-display text-xl font-semibold text-stone-800">No products found</p>
              <p className="mt-1 text-stone-500">Try fewer words, remove a filter, or ask the Shop assistant.</p>
            </div>
          ) : (
            <>
              <div className={`grid grid-cols-2 gap-4 transition-opacity sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 ${loading ? "opacity-50" : ""}`}>
                {products.map((p) => <ProductTile key={p.id} product={p} onOpen={setSelected} />)}
              </div>
              {hasMore && (
                <div className="mt-8 text-center">
                  <button disabled={loading} onClick={() => setParams((p) => ({ ...p, page: p.page + 1 }))}
                    className="rounded-full border border-stone-300 bg-white px-6 py-2.5 font-medium hover:bg-stone-50 disabled:opacity-50">Load more</button>
                </div>
              )}
            </>
          )}
        </section>
      </main>

      <div className="fixed bottom-3 left-3 z-30 rounded-full bg-stone-900/80 px-3 py-1 text-xs text-white"
        title={MOCK ? "No keys set: built-in sample data" : "Talking to the platform"}>{MODE_LABEL}</div>
      <ChatPanel open={chatOpen} onClose={() => setChatOpen(false)} catalogue={catalogue} onOpenProduct={setSelected} />
      {selected && <ProductModal product={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
