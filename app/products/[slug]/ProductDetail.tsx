"use client";

import Link from "next/link";
import { useState } from "react";
import { PartArt } from "@/components/PartArt";
import { FitNote, ProductCard } from "@/components/ProductCard";
import { PRODUCTS, categoryName, fitStatus, type Product } from "@/lib/catalog";
import { FREE_DELIVERY_FROM, money } from "@/lib/config";
import { useStore } from "@/lib/store";
import { productProps, track, useTrackOnce } from "@/lib/tracking";
import { useExperiment } from "@/lib/useExperiment";

export function ProductDetail({ product }: { product: Product }) {
  const { vehicle, update, cart, ready } = useStore();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(0);
  const ctaVariant = useExperiment("pdp-add-to-cart");
  const related = PRODUCTS.filter((p) => p.category === product.category && p.id !== product.id);
  const inCart = cart.find((l) => l.productId === product.id)?.quantity ?? 0;
  const soldOut = product.stock === 0;

  useTrackOnce(ready ? product.id : null, () =>
    track("Product Viewed", { ...productProps(product), in_stock: !soldOut, fit_status: fitStatus(product, vehicle) }),
  );

  function addToCart() {
    const next = Math.min(inCart + quantity, product.stock);
    const addedNow = next - inCart;
    if (addedNow <= 0) return;
    update((s) => ({
      cart: s.cart.some((l) => l.productId === product.id)
        ? s.cart.map((l) => (l.productId === product.id ? { ...l, quantity: next } : l))
        : [...s.cart, { productId: product.id, quantity: next }],
    }));
    track("Product Added", { ...productProps(product), quantity: addedNow, line_value: product.price * addedNow, fit_status: fitStatus(product, vehicle), source: "pdp" });
    setAdded(addedNow);
  }

  return (
    <div className="wrap section">
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/products">All parts</Link> / <Link href={`/products?category=${product.category}`}>{categoryName(product.category)}</Link>
      </nav>
      <div className="pdp">
        <div className="pdp-art"><PartArt art={product.art} title={product.name} /></div>
        <div>
          <h1>{product.name}</h1>
          <p className="card-brand">{product.brand}, part {product.id}</p>
          <p className="pdp-price">{money(product.price)}</p>
          <p className="hint">VAT included. Free standard delivery from {money(FREE_DELIVERY_FROM)}.</p>
          <p className="pdp-summary">{product.summary}</p>
          <FitNote product={product} />
          <p className={product.stock > 0 && product.stock < 10 ? "stock stock-low" : "stock"}>
            {soldOut ? "Out of stock" : product.stock < 10 ? `Only ${product.stock} left` : "In stock"}
          </p>
          <div className="buy">
            <label>Quantity
              <select value={quantity} disabled={soldOut} onChange={(e) => setQuantity(Number(e.target.value))}>
                {Array.from({ length: Math.max(1, Math.min(8, product.stock)) }, (_, i) => <option key={i}>{i + 1}</option>)}
              </select>
            </label>
            <button type="button" className="btn" disabled={soldOut} onClick={addToCart} data-amp-track-product-id={product.id} data-testid="add-to-cart">
              {ctaVariant === "treatment" ? "Add to my order" : "Add to cart"}
            </button>
          </div>
          <div aria-live="polite">
            {added > 0 && <p className="notice">Added {added} to your cart. <Link href="/cart">View cart</Link></p>}
          </div>
          <table className="specs">
            <caption>Specifications</caption>
            <tbody>{product.specs.map(([k, v]) => <tr key={k}><th scope="row">{k}</th><td>{v}</td></tr>)}</tbody>
          </table>
          <a className="download" href="/guides/fitting-guide.pdf" download data-amp-track-product-id={product.id}>Download the fitting guide (PDF)</a>
        </div>
      </div>
      <h2>More in {categoryName(product.category).toLowerCase()}</h2>
      <div className="grid">
        {related.map((p, i) => <ProductCard key={p.id} product={p} position={i + 1} listName="Related parts" />)}
      </div>
    </div>
  );
}
