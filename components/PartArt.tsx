import type { ArtId } from "@/lib/catalog";

const INK = "#14273A";
const ENAMEL = "#A9CAD6";
const PALE = "#DCEAEF";
const STEEL = "#7F99A8";
const LAMP = "#C4122F";
const AMBER = "#F2A900";

const ring = (n: number, r: number, size: number, fill = INK) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return <circle key={i} cx={(100 + Math.cos(a) * r).toFixed(1)} cy={(100 + Math.sin(a) * r).toFixed(1)} r={size} fill={fill} stroke="none" />;
  });

const ART: Record<ArtId, React.ReactNode> = {
  pads: (
    <>
      <path d="M30 62c14-22 78-30 118-10l8 40c-30-12-88-12-116 2z" fill={STEEL} />
      <path d="M42 66c16-14 66-18 98-6l5 22c-28-8-70-8-96 0z" fill={ENAMEL} />
      <path d="M46 118c14-22 78-30 118-10l8 40c-30-12-88-12-116 2z" fill={STEEL} />
      <path d="M58 122c16-14 66-18 98-6l5 22c-28-8-70-8-96 0z" fill={LAMP} />
      <path d="M107 112v24" />
    </>
  ),
  disc: (
    <>
      <circle cx="100" cy="100" r="76" fill={PALE} />
      <circle cx="100" cy="100" r="40" fill={STEEL} />
      <circle cx="100" cy="100" r="16" fill="#fff" />
      {ring(5, 28, 4)}
      {ring(12, 66, 3)}
      {ring(12, 52, 3)}
    </>
  ),
  fluid: (
    <>
      <path d="M66 62h68l10 20v88a8 8 0 0 1-8 8H64a8 8 0 0 1-8-8V82z" fill={PALE} />
      <rect x="82" y="30" width="36" height="32" rx="4" fill={LAMP} />
      <path d="M56 100h88v46H56z" fill={ENAMEL} />
      <path d="M100 106c10 13 14 19 14 25a14 14 0 0 1-28 0c0-6 4-12 14-25z" fill="#fff" />
    </>
  ),
  oil: (
    <>
      <path d="M44 74l34-26h50a28 28 0 0 1 28 28v88a10 10 0 0 1-10 10H54a10 10 0 0 1-10-10z" fill={ENAMEL} />
      <path d="M118 66h12a10 10 0 0 1 10 10v30a10 10 0 0 1-10 10h-12z" fill="#fff" />
      <path d="M54 56l18-14 8 10-18 14z" fill={LAMP} />
      <rect x="56" y="120" width="88" height="38" fill={PALE} />
      <path d="M66 132h50M66 144h34" />
    </>
  ),
  filter: (
    <>
      <path d="M58 60h84v104a10 10 0 0 1-10 10H68a10 10 0 0 1-10-10z" fill={ENAMEL} />
      <ellipse cx="100" cy="58" rx="46" ry="16" fill={STEEL} />
      <ellipse cx="100" cy="58" rx="18" ry="6" fill="#fff" />
      <path d="M70 84v78M85 86v82M100 87v82M115 86v82M130 84v78" />
    </>
  ),
  plug: (
    <>
      <rect x="90" y="18" width="20" height="16" rx="3" fill={STEEL} />
      <path d="M84 34h32l4 54H80z" fill="#fff" />
      <path d="M82 50h36M81 62h38M80 74h40" />
      <path d="M68 88h64v22l-6 6H74l-6-6z" fill={STEEL} />
      <path d="M80 116h40v44H80z" fill={PALE} />
      <path d="M80 126h40M80 136h40M80 146h40" />
      <path d="M96 160h8v10h-8z" fill={AMBER} />
      <path d="M118 160v20h-20" />
    </>
  ),
  bulb: (
    <>
      <path d="M36 82h60v36H36z" fill={ENAMEL} />
      <path d="M48 82v36M60 82v36M72 82v36M84 82v36" />
      <rect x="96" y="64" width="14" height="72" rx="3" fill={STEEL} />
      <path d="M110 86h46a14 14 0 0 1 0 28h-46z" fill={PALE} />
      <rect x="122" y="92" width="26" height="16" fill={AMBER} />
      <path d="M36 92H18M36 108H18" />
    </>
  ),
  headlamp: (
    <>
      <path d="M22 118c10-44 62-66 152-62-4 44-22 84-66 88-44 2-80-4-86-26z" fill={PALE} />
      <circle cx="72" cy="110" r="22" fill={ENAMEL} />
      <circle cx="72" cy="110" r="11" fill="#fff" />
      <circle cx="122" cy="98" r="22" fill={ENAMEL} />
      <circle cx="122" cy="98" r="11" fill="#fff" />
      <path d="M46 82c30-14 70-18 116-16" stroke={AMBER} strokeWidth="7" />
    </>
  ),
  lightbar: (
    <>
      <rect x="16" y="76" width="168" height="44" rx="8" fill={STEEL} />
      {Array.from({ length: 8 }, (_, i) => (
        <circle key={i} cx={31 + i * 19.7} cy="98" r="8" fill={i % 2 ? PALE : AMBER} />
      ))}
      <path d="M40 120v18h20M160 120v18h-20" />
    </>
  ),
  alloy: (
    <>
      <circle cx="100" cy="100" r="78" fill={STEEL} />
      <circle cx="100" cy="100" r="64" fill={PALE} />
      {Array.from({ length: 6 }, (_, i) => (
        <path key={i} d="M88 88L84 42h32l-4 46z" fill={ENAMEL} transform={`rotate(${i * 60} 100 100)`} />
      ))}
      <circle cx="100" cy="100" r="20" fill="#fff" />
      <circle cx="100" cy="100" r="7" fill={LAMP} />
      {ring(6, 14, 2.4)}
    </>
  ),
  tyre: (
    <>
      <circle cx="100" cy="100" r="82" fill={INK} />
      {Array.from({ length: 24 }, (_, i) => (
        <path key={i} d="M95 18h10v14H95z" fill={STEEL} stroke="none" transform={`rotate(${i * 15} 100 100)`} />
      ))}
      <circle cx="100" cy="100" r="58" fill={STEEL} />
      <circle cx="100" cy="100" r="46" fill="#fff" />
    </>
  ),
  inflator: (
    <>
      <rect x="40" y="62" width="104" height="92" rx="12" fill={ENAMEL} />
      <circle cx="92" cy="104" r="28" fill="#fff" />
      <path d="M92 104l14-14" stroke={LAMP} strokeWidth="5" />
      <path d="M74 118a24 24 0 1 1 36 0" />
      <path d="M144 86c34 0 34 60 8 60v22" />
      <rect x="144" y="166" width="16" height="12" fill={AMBER} />
      <path d="M62 62V44h60v18" />
    </>
  ),
  mats: (
    <>
      <path d="M26 44h62l6 76-18 22H30l-8-20z" fill={STEEL} />
      <path d="M34 54h46l5 62-14 16H37l-6-13z" fill={ENAMEL} />
      <path d="M112 44h62l4 78-8 20h-46l-18-22z" fill={STEEL} />
      <path d="M120 54h46l3 65-6 13h-34l-14-16z" fill={ENAMEL} />
      <path d="M42 68h34M42 82h35M42 96h37M42 110h36M126 68h34M125 82h36M124 96h38M124 110h39" />
    </>
  ),
  seat: (
    <>
      <rect x="78" y="18" width="44" height="28" rx="10" fill={STEEL} />
      <path d="M90 46v10M110 46v10" />
      <path d="M62 66a14 14 0 0 1 14-12h48a14 14 0 0 1 14 12l6 62H56z" fill={ENAMEL} />
      <path d="M80 66h40l4 52H76z" fill={PALE} />
      <path d="M48 130h104a12 12 0 0 1 12 14l-4 20a10 10 0 0 1-10 8H50a10 10 0 0 1-10-8l-4-20a12 12 0 0 1 12-14z" fill={ENAMEL} />
      <path d="M100 66v52" stroke={LAMP} />
    </>
  ),
  shade: (
    <>
      <path d="M18 70l40-12 42 12 42-12 40 12v66l-40-10-42 10-42-10-40 10z" fill={PALE} />
      <path d="M58 58v68M100 70v66M142 58v68" />
      <path d="M88 66h24v14l-12 6-12-6z" fill={STEEL} />
      <circle cx="38" cy="98" r="9" fill={AMBER} />
      <circle cx="162" cy="98" r="9" fill={AMBER} />
    </>
  ),
  battery: (
    <>
      <rect x="28" y="62" width="144" height="100" rx="6" fill={ENAMEL} />
      <rect x="28" y="62" width="144" height="26" fill={STEEL} />
      <rect x="44" y="46" width="24" height="16" fill={LAMP} />
      <rect x="132" y="46" width="24" height="16" fill={INK} />
      <path d="M56 106v22M45 117h22M133 117h22" strokeWidth="5" />
      <path d="M104 98l-14 24h18l-12 22" stroke="#fff" strokeWidth="6" />
    </>
  ),
  dashcam: (
    <>
      <path d="M78 30h44v18H78z" fill={STEEL} />
      <path d="M100 48v16" strokeWidth="7" />
      <rect x="30" y="64" width="140" height="74" rx="14" fill={ENAMEL} />
      <circle cx="88" cy="101" r="28" fill={INK} />
      <circle cx="88" cy="101" r="15" fill={STEEL} />
      <circle cx="82" cy="95" r="4" fill="#fff" stroke="none" />
      <path d="M132 86h22M132 98h22M132 110h22" />
      <circle cx="148" cy="124" r="4" fill={LAMP} stroke="none" />
    </>
  ),
  charger: (
    <>
      <rect x="62" y="34" width="76" height="62" rx="12" fill={ENAMEL} />
      <rect x="76" y="50" width="20" height="9" rx="4" fill="#fff" />
      <rect x="104" y="47" width="22" height="14" fill="#fff" />
      <path d="M100 74h.1" stroke={AMBER} strokeWidth="10" />
      <path d="M72 96h56l-6 58H78z" fill={PALE} />
      <path d="M60 116h12M128 116h12" strokeWidth="6" />
      <path d="M90 154h20v16H90z" fill={STEEL} />
    </>
  ),
};

export function PartArt({ art, title }: { art: ArtId; title?: string }) {
  return (
    <svg viewBox="0 0 200 200" role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true} fill="none" stroke={INK} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
      {ART[art]}
    </svg>
  );
}
