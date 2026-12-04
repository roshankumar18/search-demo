// Shapes of the platform's search API (packages/site-search/src/query.ts and search.ts).
export type Product = {
  id: string; handle: string | null; title: string; productType: string | null; vendor: string | null
  price: number | null; compareAt: number | null; inStock: boolean; image: string | null
  sizes: string[]; colours: string[]; category: string | null
}
export type Facet = { field: string; values: { value: string; count: number }[]; min?: number; max?: number }
export type SearchResponse = {
  found: number; page: number; perPage: number; products: Product[]; facets: Facet[]
  mode: "hybrid" | "keyword"; degraded: boolean
}
export type Suggestion = { phrase: string; kind: string }
export type Sort = "relevance" | "price_asc" | "price_desc" | "newest" | "bestselling"
export type SearchParams = {
  q: string; mode: "hybrid" | "keyword"; sort: Sort; page: number; perPage: number
  priceMin?: number; priceMax?: number; filters: Record<string, string[]>
}
export type ChatMessage = { role: "user" | "assistant"; text: string }
