import type { FacetDistribution } from "../types/catalog-search";

interface FilterBarProps {
  facets: FacetDistribution;
  activeFilters: Record<string, Set<string>>;
  onFilterChange: (key: string, value: string, checked: boolean) => void;
  onClear: () => void;
  /** Facet keys to show, in order, and their labels. Default to the fashion demo's. */
  order?: string[];
  labels?: Record<string, string>;
}

const FACET_LABELS: Record<string, string> = {
  subcategory: "Type",
  "visual.fabric": "Fabric",
  "visual.color": "Colour",
  "visual.pattern": "Pattern",
  "visual.work_detail": "Detail",
  "persona.gender": "Gender",
  "usage.occasions": "Occasion",
  productType: "Product",
};

const FACET_ORDER = [
  "subcategory",
  "visual.fabric",
  "visual.color",
  "visual.pattern",
  "visual.work_detail",
  "persona.gender",
  "usage.occasions",
];

export function FilterBar({
  facets,
  activeFilters,
  onFilterChange,
  onClear,
  order = FACET_ORDER,
  labels = FACET_LABELS,
}: FilterBarProps) {
  const availableKeys = order.filter((key) => {
    const dist = facets[key];
    return dist && Object.keys(dist).length > 0;
  });

  if (availableKeys.length === 0) return null;

  const hasActiveFilters = Object.values(activeFilters).some((s) => s.size > 0);

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-stone-200 bg-white p-3 shadow-sm">
      {availableKeys.map((key) => {
        const dist = facets[key];
        if (!dist) return null;

        const label = labels[key] ?? key;
        const entries = Object.entries(dist).sort((a, b) => b[1] - a[1]);
        const activeForThisKey = activeFilters[key] ?? new Set<string>();

        return (
          <div key={key} className="flex items-center gap-2">
            <span className="text-xs font-bold tracking-wide text-stone-500 uppercase">
              {label}:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {entries.map(([value, count]) => {
                const isActive = activeForThisKey.has(value);
                return (
                  <button
                    key={value}
                    onClick={() => onFilterChange(key, value, !isActive)}
                    className={`rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                      isActive
                        ? "border-stone-900 bg-stone-900 text-white"
                        : "border-stone-200 bg-white text-stone-700 hover:border-stone-400"
                    }`}
                  >
                    {value} <span className="opacity-50">({count})</span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}

      {hasActiveFilters && (
        <button
          onClick={onClear}
          className="ml-auto rounded-full border border-stone-300 px-3 py-1 text-xs font-semibold text-stone-700 transition hover:bg-stone-100"
        >
          Clear all
        </button>
      )}
    </div>
  );
}