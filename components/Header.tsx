"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { STORE_NAME } from "@/lib/config";
import { useStore } from "@/lib/store";

export function Header() {
  const router = useRouter();
  const { totals, user, vehicle, ready } = useStore();
  const [q, setQ] = useState("");
  const count = ready ? totals.itemCount : 0;
  return (
    <header className="site-header">
      <div className="wrap header-row">
        <Link href="/" className="wordmark">{STORE_NAME}</Link>
        <form className="search" role="search" onSubmit={(e) => { e.preventDefault(); const term = q.trim(); if (term) router.push(`/products?q=${encodeURIComponent(term)}`); }}>
          <input type="search" aria-label="Search parts" placeholder="Search parts, for example brake pads" className="amp-unmask" value={q} onChange={(e) => setQ(e.target.value)} />
          <button type="submit">Search</button>
        </form>
        <nav aria-label="Main">
          <Link href="/products">All parts</Link>
          <Link href="/orders">Orders</Link>
          <Link href="/account">{ready && user ? "Account" : "Sign in"}</Link>
          <Link href="/cart" className="cart-link">Cart <b aria-label={`${count} items`}>{count}</b></Link>
        </nav>
      </div>
      {ready && vehicle && (
        <div className="car-strip"><div className="wrap">Your car: {vehicle.year} {vehicle.make} {vehicle.model}. <Link href="/products?fit=1">See parts that fit</Link></div></div>
      )}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <p>{STORE_NAME} is a demo store for testing analytics. Nothing is sold and no payment is taken.</p>
        <nav aria-label="Footer">
          <Link href="/products">All parts</Link>
          <Link href="/orders">Orders</Link>
          <Link href="/test-lab">Test lab</Link>
        </nav>
      </div>
    </footer>
  );
}
