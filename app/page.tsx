"use client";

import Link from "next/link";
import { CarDiagram } from "@/components/CarDiagram";
import { PartArt } from "@/components/PartArt";
import { ProductCard } from "@/components/ProductCard";
import { VehiclePicker } from "@/components/VehiclePicker";
import { PRODUCTS } from "@/lib/catalog";
import { track } from "@/lib/tracking";

const SERVICE_PROMO = { promotion_id: "service-kit", promotion_name: "Service kit 10% off", placement: "home_banner" };

export default function HomePage() {
  const popular = PRODUCTS.filter((p) => p.popular).slice(0, 8);
  return (
    <>
      <section className="hero">
        <div className="wrap">
          <div className="hero-top">
            <h1>Find the part.<br />Know it fits.</h1>
            <VehiclePicker source="home_hero" />
          </div>
          <CarDiagram />
        </div>
      </section>

      <section className="wrap section">
        <div className="section-head">
          <h2>Popular this month</h2>
          <Link href="/products">See all parts</Link>
        </div>
        <div className="grid">
          {popular.map((p, i) => <ProductCard key={p.id} product={p} position={i + 1} listName="Home popular" />)}
        </div>
      </section>

      <section className="promo">
        <div className="wrap promo-row">
          <div>
            <h2>Oil change this weekend?</h2>
            <p>Take 10% off your order with the code <b>SERVICE10</b> in the cart.</p>
            <Link className="btn btn-light" href="/products?category=engine-service" onClick={() => track("Promotion Clicked", SERVICE_PROMO)}>Shop service parts</Link>
          </div>
          <div className="promo-art">
            <PartArt art="oil" /><PartArt art="filter" /><PartArt art="plug" />
          </div>
        </div>
      </section>
    </>
  );
}
