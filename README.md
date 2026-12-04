# Catalog Search UI

React demo app to **compare** Helium search APIs side by side.

## Stack

- React 19 + TypeScript + Vite
- Tailwind CSS v4

## Setup

```bash
cp .env.example .env
# Edit .env — set VITE_BRAND_ID (required) and optionally VITE_API_BASE_URL
npm install
npm run dev
```

Opens at **http://localhost:5174**

Example with brand in URL:

```
http://localhost:5174/?shop=your-brand-id
```

The `shop` query param is sent as the `brandid` request header on every search.

## Environment

| Variable | Description |
|----------|-------------|
| `VITE_BRAND_ID` | Fallback brand ID if `?shop=` is not in the URL |
| `VITE_API_BASE_URL` | Backend base URL. Leave empty to use Vite proxy → `localhost:5050` |

## APIs compared

| Column | Endpoint | Method |
|--------|----------|--------|
| Left — Catalog Search | `/api/catalog-search` | POST |
| Right — Legacy Search | `/api/search/products` | GET |

Both use the same query string and `limit` (default 24).

## Features

- Single debounced search bar fires both APIs in parallel
- Side-by-side product grids with shared card layout
- Catalog column: concept meta, Meili query/filter, buckets
- Legacy column: total hits + facet summary
- Independent error handling per column

## Helium platform page (search + shop chat)

A second page, at `http://localhost:5174/#/platform?brand=dr-sheths`, demos the platform's public site search and Shop assistant chat. The header toggle switches between it and the compare-backends page. It reuses `SearchBar`, `FilterBar` and `ProductCard`.

- **Mock mode**: with `VITE_KEY_SEARCH` empty (or `VITE_MOCK=1`) it runs on 12 built-in sample products and a scripted streaming chat answer. The corner badge says "Mock data".
- **Live mode**: set `VITE_PLATFORM_URL`, `VITE_BRAND` and the five keys `VITE_KEY_SEARCH`, `VITE_KEY_SUGGEST`, `VITE_KEY_CHAT`, `VITE_KEY_VISITOR`, `VITE_KEY_CHATS` in `.env` (see `.env.example`), restart `npm run dev`. The badge says "Live: <host>". The platform must allow this site's origin (CORS). `?brand=` in the hash overrides `VITE_BRAND`.
- **Static deploy** (Vercel/Netlify): `npm run build`, publish `dist`. The hash URL needs no server rewrites.
