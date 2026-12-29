"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import { CATEGORIES, type CategoryId } from "@/lib/catalog";
import { track } from "@/lib/tracking";

/** Workshop-manual parts diagram: the numbers on the car match the list beside it. */
const CALLOUTS: Record<CategoryId, { x: number; y: number; line: string }> = {
  brakes: { x: 662, y: 396, line: "M662 380V344" },
  "engine-service": { x: 742, y: 62, line: "M742 78V172" },
  lighting: { x: 872, y: 116, line: "M864 130L834 206" },
  "wheels-tyres": { x: 232, y: 396, line: "M232 380V344" },
  interior: { x: 400, y: 36, line: "M400 52V150" },
  electrical: { x: 590, y: 48, line: "M590 64L612 186" },
};

export function CarDiagram() {
  const router = useRouter();
  const [active, setActive] = useState<CategoryId | null>(null);
  const on = (id: CategoryId) => (active === id ? "part is-active" : "part");
  const choose = (id: CategoryId) =>
    track("Category Selected", { category: CATEGORIES.find((c) => c.id === id)!.name, source: "parts_diagram" });

  return (
    <div className="diagram">
      <svg viewBox="0 0 920 420" className="diagram-car" aria-hidden="true">
        <g fill="none" stroke="#14273A" strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
          <path d="M20 346H900" strokeWidth="2" opacity=".35" />
          {/* body */}
          <path fill="#fff" d="M70 292c-10-4-14-14-14-28l4-66c2-14 10-22 22-26l40-88c6-14 16-20 32-20h330c18 0 30 6 42 18l74 84 170 18c36 5 62 18 68 44l6 42c1 14-6 22-20 22h-62a100 100 0 0 0-200 0H332a100 100 0 0 0-200 0z" />
          {/* glass and cabin */}
          <path fill="#DCEAEF" d="M148 98c4-9 10-12 20-12h118v82H116zM304 86h172c12 0 20 4 28 13l62 69H304z" />
          <g className={on("interior")}>
            <path className="fillable" fill="#8FB8C6" d="M366 168l-8-50c-1-9 5-14 13-14h12c8 0 12 5 13 12l6 32h30c8 0 12 5 12 11v9z" />
          </g>
          <path d="M296 86v204M556 168l-16 122M116 168h450M318 196h34" />
          <path d="M84 176l-20 4v40h22z" fill="#C4122F" />
          {/* bonnet and engine */}
          <g className={on("engine-service")}>
            <path className="fillable" fill="#8FB8C6" d="M690 192h96v40h-96zM704 192v-12h22v12M744 192v-12h22v12" />
          </g>
          {/* battery and wiring */}
          <g className={on("electrical")}>
            <path className="fillable" fill="#8FB8C6" d="M596 202h50v32h-50zM604 202v-8h10v8M628 202v-8h10v8" />
            <path d="M646 218h44M596 218c-40 0-60-10-100-10" />
          </g>
          {/* headlamp */}
          <g className={on("lighting")}>
            <path className="fillable" fill="#F2A900" d="M808 202c20 6 32 14 36 32l-36-2c-8-8-8-20 0-30z" />
          </g>
          <path d="M792 262h48" />
          {/* rear wheel */}
          <g className={on("wheels-tyres")}>
            <circle className="fillable" cx="232" cy="292" r="68" fill="#14273A" />
            <circle cx="232" cy="292" r="42" fill="#fff" />
            {[0, 60, 120, 180, 240, 300].map((r) => (
              <path key={r} d="M226 284l-4-32h20l-4 32z" fill="#DCEAEF" transform={`rotate(${r} 232 292)`} />
            ))}
            <circle cx="232" cy="292" r="9" fill="#fff" />
          </g>
          {/* front wheel, open to show the brake */}
          <circle cx="662" cy="292" r="68" fill="#14273A" />
          <circle cx="662" cy="292" r="48" fill="#fff" />
          <g className={on("brakes")}>
            <circle className="fillable" cx="662" cy="292" r="38" fill="#8FB8C6" />
            <path fill="#C4122F" d="M684 258c16 10 22 26 18 48l-16-4c2-14-2-24-12-31z" />
            <circle cx="662" cy="292" r="13" fill="#fff" />
          </g>
        </g>
        {CATEGORIES.map((c, i) => {
          const p = CALLOUTS[c.id];
          return (
            <g key={c.id} className={active === c.id ? "callout is-active" : "callout"} onMouseEnter={() => setActive(c.id)} onMouseLeave={() => setActive(null)} onClick={() => { choose(c.id); router.push(`/products?category=${c.id}`); }}>
              <path d={p.line} />
              <circle cx={p.x} cy={p.y} r="17" />
              <text x={p.x} y={p.y + 7} textAnchor="middle">{i + 1}</text>
            </g>
          );
        })}
      </svg>
      <ol className="diagram-key">
        {CATEGORIES.map((c) => (
          <li key={c.id}>
            <Link href={`/products?category=${c.id}`} className={active === c.id ? "is-active" : undefined} onMouseEnter={() => setActive(c.id)} onMouseLeave={() => setActive(null)} onFocus={() => setActive(c.id)} onBlur={() => setActive(null)} onClick={() => choose(c.id)}>
              <strong>{c.name}</strong>
              <span>{c.blurb}</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
