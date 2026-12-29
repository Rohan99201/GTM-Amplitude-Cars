"use client";

import Link from "next/link";
import { fitStatus, type Product } from "@/lib/catalog";
import { money } from "@/lib/config";
import { useStore } from "@/lib/store";
import { productProps, track } from "@/lib/tracking";
import { PartArt } from "./PartArt";

export function FitNote({ product }: { product: Product }) {
  const { vehicle } = useStore();
  const status = fitStatus(product, vehicle);
  const car = vehicle ? `${vehicle.make} ${vehicle.model}` : "";
  if (status === "fits") return <span className="fit fit-yes">Fits your {car}</span>;
  if (status === "does_not_fit") return <span className="fit fit-no">Does not fit your {car}</span>;
  if (status === "universal") return <span className="fit">Fits any car</span>;
  return <span className="fit">Choose your car to check the fit</span>;
}

export function ProductCard({ product, position, listName }: { product: Product; position: number; listName: string }) {
  return (
    <Link href={`/products/${product.slug}`} className="card" data-amp-track-product-id={product.id} data-amp-track-position={position} onClick={() => track("Product Clicked", { ...productProps(product), position, list_name: listName })}>
      <div className="card-art"><PartArt art={product.art} /></div>
      <h3>{product.name}</h3>
      <p className="card-brand">{product.brand}</p>
      <p className="card-price">{money(product.price)}</p>
      <FitNote product={product} />
      {product.stock === 0 && <span className="fit fit-no">Out of stock</span>}
    </Link>
  );
}
