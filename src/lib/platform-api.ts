// Every network call lives here. In mock mode the same functions are answered by src/mock instead.
import type { ChatMessage, Product, SearchParams, SearchResponse, Suggestion } from "../types/platform";
import type { CatalogSearchProduct } from "../types/catalog-search";
import * as mock from "../mock";

const env = import.meta.env;
const platform = (env.VITE_PLATFORM_URL || "https://platform.gethelium.co").replace(/\/$/, "");
/** Brand from the page URL (#/platform?brand=x), else VITE_BRAND, else dr-sheths. */
export const brand = (): string =>
  new URLSearchParams(window.location.hash.split("?")[1] ?? "").get("brand")?.trim() || env.VITE_BRAND || "dr-sheths";
/** Signed per-route keys for dr-sheths (browser-safe: brand-scoped, origin-checked, rate-limited). Env vars still override. */
const KEYS = {
  search: env.VITE_KEY_SEARCH || "hbIhoEtZ1rRlueUTIcwisf",
  suggest: env.VITE_KEY_SUGGEST || "tlAcus7nyZIOOqLRx7Oih6",
  visitor: env.VITE_KEY_VISITOR || "ph2DUBb-abVAam8uSVdJIy",
  chat: env.VITE_KEY_CHAT || "9R-SES-KaS2Eez1lQbPa1U",
  chats: env.VITE_KEY_CHATS || "OU_5CtElTGc2zWnmUEQ1tO",
};
export const MOCK = env.VITE_MOCK === "1";
export const SHOP_URL = "https://dr-sheths.myshopify.com/products/";
export const MODE_LABEL = MOCK ? "Mock data" : `Live: ${new URL(platform).host}`;

export class ApiError extends Error {}

function url(route: string, key: string | undefined, params: Record<string, string> = {}) {
  const u = new URL(`${platform}/s/${brand()}/${route}`);
  u.searchParams.set("k", key ?? "");
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  return u.toString();
}

/** Turns an HTTP failure into a message a shopper can read. */
async function failure(res: Response): Promise<ApiError> {
  if (res.status === 429) {
    const s = res.headers.get("retry-after");
    return new ApiError(`Too many requests. Please try again${s ? ` in ${s} seconds` : " in a minute"}.`);
  }
  if (res.status === 403) return new ApiError("Search is switched off for this site or this address is not allowed.");
  if (res.status === 404) return new ApiError("This store or key was not found. Check the VITE_ settings.");
  const body = await res.json().catch(() => null);
  return new ApiError(body?.error?.message ?? `Something went wrong (${res.status}).`);
}

/** The server wraps results as { ok: true, data }; older shapes are returned as they are. */
async function getJson<T>(href: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try { res = await fetch(href, init); } catch { throw new ApiError("Could not reach the server."); }
  if (!res.ok) throw await failure(res);
  const body = await res.json();
  return body && typeof body === "object" && "ok" in body && "data" in body ? body.data : body;
}

export function search(p: SearchParams): Promise<SearchResponse> {
  if (MOCK) return mock.search(p);
  const q: Record<string, string> = { q: p.q, mode: p.mode, sort: p.sort, page: String(p.page), perPage: String(p.perPage) };
  if (p.priceMin != null) q.priceMin = String(p.priceMin);
  if (p.priceMax != null) q.priceMax = String(p.priceMax);
  const filters = Object.fromEntries(Object.entries(p.filters).filter(([, v]) => v.length));
  if (Object.keys(filters).length) q.filters = JSON.stringify(filters);
  return getJson(url("search", KEYS.search, q));
}

export async function suggest(q: string): Promise<Suggestion[]> {
  if (MOCK) return mock.suggest(q);
  const data = await getJson<Suggestion[] | { suggestions: Suggestion[] }>(url("suggest", KEYS.suggest, { q, limit: "8" }));
  return Array.isArray(data) ? data : data.suggestions ?? [];
}

/** Every product, fetched in pages of 50, so chat answers can show cards for the handles they mention. */
export async function loadCatalogue() {
  const all: SearchResponse["products"] = [];
  for (let page = 1; page <= 10; page++) {
    const r = await search({ q: "", mode: "keyword", sort: "relevance", page, perPage: 50, filters: {} });
    all.push(...r.products);
    if (all.length >= r.found || r.products.length === 0) break;
  }
  return all;
}

// ---------------------------------------------------------------- chat

const visitorKey = () => `helium-demo-visitor:${brand()}`;
const chatKey = () => `helium-demo-chat:${brand()}`;
const store = {
  get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode: fine */ } },
  del: (k: string) => { try { localStorage.removeItem(k); } catch { /* private mode: fine */ } },
};

async function visitorToken(): Promise<string> {
  const saved = store.get(visitorKey());
  if (saved) return saved;
  const { visitor } = await getJson<{ visitor: string }>(url("visitor", env.VITE_KEY_VISITOR));
  store.set(visitorKey(), visitor);
  return visitor;
}

export function currentChatId(): string {
  let id = store.get(chatKey());
  if (!id) { id = crypto.randomUUID(); store.set(chatKey(), id); }
  return id;
}
export function newChatId(): string { store.del(chatKey()); return currentChatId(); }

export async function loadHistory(chatId: string): Promise<ChatMessage[]> {
  if (MOCK) return [];
  try {
    const visitor = await visitorToken();
    const data = await getJson<{ messages: { role: "user" | "assistant"; text: string }[] }>(
      url("chats", KEYS.chats, { chatId }), { headers: { "x-visitor-token": visitor } });
    return data.messages.map((m) => ({ role: m.role, text: m.text }));
  } catch { return []; }
}

/** Sends one message and calls onText with each streamed piece. Throws on any failure. */
export async function chat(chatId: string, message: string, onText: (piece: string) => void, signal: AbortSignal) {
  if (MOCK) return mock.chat(message, onText, signal);
  const visitor = await visitorToken();
  let res: Response;
  try {
    res = await fetch(url("chat", env.VITE_KEY_CHAT), {
      method: "POST", signal,
      headers: { "content-type": "application/json", "x-visitor-token": visitor },
      body: JSON.stringify({ chatId, message }),
    });
  } catch (e) { if (signal.aborted) throw e; throw new ApiError("Could not reach the server."); }
  if (!res.ok || !res.body) throw await failure(res);

  // Server-sent events: lines of "data: {json}", separated by blank lines.
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (!line.startsWith("data:")) continue;
      const data = line.slice(5).trim();
      if (!data || data === "[DONE]") continue;
      let chunk: { type?: string; delta?: string };
      try { chunk = JSON.parse(data); } catch { continue; }
      if (chunk.type === "error") throw new ApiError("The assistant failed.");
      if (chunk.type === "text-delta" && chunk.delta) onText(chunk.delta);
    }
  }
}

/** Shapes a platform product like the older demo's product, so its ProductCard can draw it. */
export function toCard(p: Product): CatalogSearchProduct {
  return {
    handle: p.handle ?? p.title, title: p.title, productType: p.productType ?? undefined, subcategory: p.category ?? undefined,
    image: p.image ?? undefined, availableForSale: p.inStock, facets: {},
    prices: { min: p.price ?? undefined, max: p.price ?? undefined, compareAtMin: p.compareAt ?? undefined, currency: "INR" },
  };
}
