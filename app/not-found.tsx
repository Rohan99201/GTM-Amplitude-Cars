import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap section empty">
      <h1>This page doesn’t exist</h1>
      <p>The part may have been renamed. Search for it, or browse the full list.</p>
      <Link className="btn" href="/products">Browse parts</Link>
    </div>
  );
}
