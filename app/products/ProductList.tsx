"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { ProductCard } from "@/components/ProductCard";
import { BRANDS, CATEGORIES, PRODUCTS, categoryName, fitStatus } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import { track, useTrackOnce } from "@/lib/tracking";

const SORTS: Record<string, string> = {
  popular: "Most popular",
  "price-low": "Price, low to high",
  "price-high": "Price, high to low",
};

export function ProductList() {
  const router = useRouter();
  const params = useSearchParams();
  const { vehicle, ready } = useStore();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const category = params.get("category") ?? "";
  const q = params.get("q") ?? "";
  const brand = params.get("brand") ?? "";
  const fit = params.get("fit") === "1";
  const stock = params.get("stock") === "1";
  const sort = SORTS[params.get("sort") ?? ""] ? params.get("sort")! : "popular";

  const run = (f: { category: string; brand: string; fit: boolean; stock: boolean }) =>
    PRODUCTS.filter((p) => {
      if (f.category && p.category !== f.category) return false;
      if (f.brand && p.brand !== f.brand) return false;
      if (f.stock && p.stock === 0) return false;
      if (f.fit && fitStatus(p, vehicle) === "does_not_fit") return false;
      const text = `${p.name} ${p.brand} ${categoryName(p.category)} ${p.summary}`.toLowerCase();
      return q.toLowerCase().split(/\s+/).every((word) => text.includes(word));
    });

  const results = run({ category, brand, fit, stock }).sort((a, b) =>
    sort === "price-low" ? a.price - b.price : sort === "price-high" ? b.price - a.price : Number(!!b.popular) - Number(!!a.popular),
  );
  const listName = q ? "Search results" : category ? categoryName(category) : "All parts";

  useTrackOnce(ready ? `${category}|${q}` : null, () => {
    if (q) track("Products Searched", { search_term: q.toLowerCase(), result_count: results.length });
    track("Product List Viewed", {
      list_name: listName,
      category: category ? categoryName(category) : "All",
      result_count: results.length,
      product_ids: results.map((p) => p.id),
    });
  });

  function set(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    // Updates the address without a server round trip. Next.js keeps useSearchParams in sync.
    window.history.replaceState(null, "", `/products${next.size ? `?${next}` : ""}`);
  }

  function filter(key: "brand" | "fit" | "stock", value: string, label: string) {
    const f = { category, brand, fit, stock, [key]: key === "brand" ? value : value === "1" };
    track(value ? "Filter Applied" : "Filter Removed", { filter_type: key, filter_value: label, list_name: listName, result_count: run(f).length });
    set(key, value);
  }

  return (
    <div className="wrap section plp">
      <button type="button" className="btn btn-quiet filters-toggle" aria-expanded={filtersOpen} onClick={() => setFiltersOpen(!filtersOpen)}>{filtersOpen ? "Hide filters" : "Filter parts"}</button>
      <aside className={filtersOpen ? "filters is-open" : "filters"} aria-label="Filters">
        <fieldset>
          <legend>Category</legend>
          {[{ id: "", name: "All parts" }, ...CATEGORIES].map((c) => (
            <label key={c.id}><input type="radio" name="category" checked={category === c.id} onChange={() => set("category", c.id)} />{c.name}</label>
          ))}
        </fieldset>
        <fieldset>
          <legend>Brand</legend>
          <label><input type="radio" name="brand" checked={!brand} onChange={() => filter("brand", "", brand)} />Any brand</label>
          {BRANDS.map((b) => (
            <label key={b}><input type="radio" name="brand" checked={brand === b} onChange={() => filter("brand", b, b)} />{b}</label>
          ))}
        </fieldset>
        <fieldset>
          <legend>Show only</legend>
          <label><input type="checkbox" checked={fit} disabled={!vehicle} onChange={(e) => filter("fit", e.target.checked ? "1" : "", "fits_my_car")} />Parts that fit my car</label>
          <label><input type="checkbox" checked={stock} onChange={(e) => filter("stock", e.target.checked ? "1" : "", "in_stock")} />In stock</label>
          {ready && !vehicle && <p className="hint">Choose your car on the home page to filter by fit.</p>}
        </fieldset>
      </aside>

      <div>
        <div className="section-head">
          <h1>{q ? `Results for “${q}”` : listName}</h1>
          <label className="sort">Sort by
            <select value={sort} onChange={(e) => { track("Product List Sorted", { sort_by: SORTS[e.target.value], list_name: listName }); set("sort", e.target.value); }}>
              {Object.entries(SORTS).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
          </label>
        </div>
        <p className="count" aria-live="polite">{results.length === 1 ? "1 part" : `${results.length} parts`}</p>
        {results.length > 0 ? (
          <div className="grid grid-3">
            {results.map((p, i) => <ProductCard key={p.id} product={p} position={i + 1} listName={listName} />)}
          </div>
        ) : (
          <div className="empty">
            <h2>No parts match</h2>
            <p>Remove a filter or search for something broader, such as “brake” or “battery”.</p>
            <button type="button" className="btn" onClick={() => router.push("/products")}>Clear everything</button>
          </div>
        )}
      </div>
    </div>
  );
}
