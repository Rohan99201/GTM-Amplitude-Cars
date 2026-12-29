import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductList } from "./ProductList";

export const metadata: Metadata = { title: "All parts" };

export default function ProductsPage() {
  return <Suspense fallback={<div className="wrap section" />}><ProductList /></Suspense>;
}
