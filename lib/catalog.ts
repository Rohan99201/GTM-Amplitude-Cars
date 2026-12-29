export type CategoryId = "brakes" | "engine-service" | "lighting" | "wheels-tyres" | "interior" | "electrical";

export const CATEGORIES: { id: CategoryId; name: string; blurb: string }[] = [
  { id: "brakes", name: "Brakes", blurb: "Pads, discs and fluid" },
  { id: "engine-service", name: "Engine and service", blurb: "Oil, filters and plugs" },
  { id: "lighting", name: "Lighting", blurb: "Bulbs, lamps and light bars" },
  { id: "wheels-tyres", name: "Wheels and tyres", blurb: "Alloys, tyres and inflators" },
  { id: "interior", name: "Interior", blurb: "Mats, covers and shades" },
  { id: "electrical", name: "Electrical", blurb: "Batteries, cameras and chargers" },
];

export const categoryName = (id: string) => CATEGORIES.find((c) => c.id === id)?.name ?? "All parts";

export type VehicleModel = { id: string; make: string; model: string; from: number; to: number };
export type Vehicle = { id: string; make: string; model: string; year: number };

export const VEHICLES: VehicleModel[] = [
  { id: "ford-mustang", make: "Ford", model: "Mustang", from: 2015, to: 2026 },
  { id: "honda-civic", make: "Honda", model: "Civic", from: 2016, to: 2026 },
  { id: "hyundai-tucson", make: "Hyundai", model: "Tucson", from: 2016, to: 2026 },
  { id: "kia-sportage", make: "Kia", model: "Sportage", from: 2016, to: 2026 },
  { id: "lexus-lx", make: "Lexus", model: "LX", from: 2016, to: 2026 },
  { id: "nissan-patrol", make: "Nissan", model: "Patrol", from: 2014, to: 2026 },
  { id: "toyota-camry", make: "Toyota", model: "Camry", from: 2018, to: 2026 },
  { id: "toyota-land-cruiser", make: "Toyota", model: "Land Cruiser", from: 2016, to: 2026 },
];

const SUV = ["lexus-lx", "nissan-patrol", "toyota-land-cruiser"];
const COMPACT = ["honda-civic", "hyundai-tucson", "kia-sportage", "toyota-camry"];

export type ArtId =
  | "pads" | "disc" | "fluid" | "oil" | "filter" | "plug" | "bulb" | "headlamp" | "lightbar"
  | "alloy" | "tyre" | "inflator" | "mats" | "seat" | "shade" | "battery" | "dashcam" | "charger";

export type Product = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: CategoryId;
  price: number;
  art: ArtId;
  stock: number;
  popular?: boolean;
  /** Vehicle model ids, or "all" for universal parts. */
  fits: string[] | "all";
  summary: string;
  specs: [string, string][];
};

export const PRODUCTS: Product[] = [
  { id: "KB-1001", slug: "ceramic-front-brake-pads", name: "Ceramic front brake pads", brand: "Halden", category: "brakes", price: 285, art: "pads", stock: 24, popular: true, fits: SUV, summary: "Low-dust ceramic pads for heavy SUVs. The set covers both front wheels and includes wear sensors.", specs: [["Position", "Front axle"], ["Friction material", "Ceramic"], ["Pads in set", "4"], ["Wear sensors", "Included"]] },
  { id: "KB-1002", slug: "vented-brake-disc-pair", name: "Vented brake discs, pair", brand: "Halden", category: "brakes", price: 640, art: "disc", stock: 9, fits: SUV, summary: "Coated vented discs that resist surface rust between drives. Sold as a pair for one axle.", specs: [["Position", "Front axle"], ["Diameter", "354 mm"], ["Thickness", "32 mm"], ["Coating", "Zinc flake"]] },
  { id: "KB-1003", slug: "dot-4-brake-fluid", name: "DOT 4 brake fluid, 1 litre", brand: "Halden", category: "brakes", price: 48, art: "fluid", stock: 80, fits: "all", summary: "High boiling point fluid for a full system flush. Replace every two years.", specs: [["Grade", "DOT 4"], ["Volume", "1 litre"], ["Dry boiling point", "265 °C"]] },

  { id: "KB-2001", slug: "5w-30-synthetic-engine-oil", name: "5W-30 synthetic engine oil, 5 litres", brand: "Ostra", category: "engine-service", price: 165, art: "oil", stock: 60, popular: true, fits: "all", summary: "Fully synthetic oil that holds its film in summer heat. One bottle covers most four-cylinder engines.", specs: [["Viscosity", "5W-30"], ["Volume", "5 litres"], ["Type", "Fully synthetic"], ["Change interval", "10,000 km"]] },
  { id: "KB-2002", slug: "spin-on-oil-filter", name: "Spin-on oil filter", brand: "Ostra", category: "engine-service", price: 39, art: "filter", stock: 120, popular: true, fits: COMPACT, summary: "Spin-on filter with an anti-drain valve, so oil pressure builds quickly on a cold start.", specs: [["Thread", "M20 x 1.5"], ["Height", "75 mm"], ["Anti-drain valve", "Yes"]] },
  { id: "KB-2003", slug: "iridium-spark-plugs-set-of-4", name: "Iridium spark plugs, set of 4", brand: "Corrigan", category: "engine-service", price: 196, art: "plug", stock: 35, fits: [...COMPACT, "ford-mustang"], summary: "Fine-wire iridium plugs pre-gapped for direct-injection engines.", specs: [["Electrode", "Iridium"], ["Gap", "0.8 mm"], ["Plugs in set", "4"], ["Life", "100,000 km"]] },

  { id: "KB-3001", slug: "h7-led-bulb-pair", name: "H7 LED headlight bulbs, pair", brand: "Brightwell", category: "lighting", price: 210, art: "bulb", stock: 42, popular: true, fits: COMPACT, summary: "Plug-in LED replacements for H7 halogen bulbs with a sharp, legal cut-off.", specs: [["Fitting", "H7"], ["Colour temperature", "6000 K"], ["Output", "1,600 lm each"]] },
  { id: "KB-3002", slug: "led-headlamp-assembly", name: "LED headlamp assembly, left", brand: "Brightwell", category: "lighting", price: 1190, art: "headlamp", stock: 3, fits: SUV, summary: "Complete left-hand lamp unit with daytime running light. Plugs into the factory loom.", specs: [["Side", "Left"], ["Light source", "LED"], ["Levelling motor", "Included"]] },
  { id: "KB-3003", slug: "roof-light-bar-20-inch", name: "Roof light bar, 20 inch", brand: "Brightwell", category: "lighting", price: 455, art: "lightbar", stock: 15, fits: "all", summary: "Sealed off-road light bar with a combined spot and flood beam. Wiring kit in the box.", specs: [["Length", "508 mm"], ["Output", "9,000 lm"], ["Ingress rating", "IP68"]] },

  { id: "KB-4001", slug: "17-inch-off-road-alloy", name: "17 inch off-road alloy wheel", brand: "Veldt", category: "wheels-tyres", price: 720, art: "alloy", stock: 16, fits: SUV, summary: "Flow-formed alloy with a reinforced lip for airing down on sand. Priced per wheel.", specs: [["Size", "17 x 8.5"], ["Bolt pattern", "6 x 139.7"], ["Load rating", "1,250 kg"]] },
  { id: "KB-4002", slug: "all-terrain-tyre-265-70-r17", name: "All-terrain tyre 265/70 R17", brand: "Veldt", category: "wheels-tyres", price: 595, art: "tyre", stock: 28, popular: true, fits: SUV, summary: "Quiet on the motorway with enough open tread for gravel and soft sand. Priced per tyre.", specs: [["Size", "265/70 R17"], ["Load index", "115"], ["Speed rating", "T (190 km/h)"]] },
  { id: "KB-4003", slug: "portable-tyre-inflator", name: "Portable tyre inflator", brand: "Veldt", category: "wheels-tyres", price: 175, art: "inflator", stock: 50, fits: "all", summary: "12 V inflator that stops by itself at the pressure you set.", specs: [["Maximum pressure", "150 psi"], ["Power", "12 V socket"], ["Hose length", "0.7 m"]] },

  { id: "KB-5001", slug: "deep-tray-floor-mats", name: "Deep-tray floor mats, set of 4", brand: "Tarn", category: "interior", price: 230, art: "mats", stock: 33, popular: true, fits: SUV, summary: "Raised-edge mats that keep sand and spills off the carpet. Rinse clean with a hose.", specs: [["Material", "TPE"], ["Pieces", "4"], ["Edge height", "25 mm"]] },
  { id: "KB-5002", slug: "front-seat-covers-pair", name: "Front seat covers, pair", brand: "Tarn", category: "interior", price: 320, art: "seat", stock: 21, fits: "all", summary: "Breathable covers with openings for side airbags and seat belts.", specs: [["Material", "Mesh and faux leather"], ["Airbag safe", "Yes"], ["Pieces", "2"]] },
  { id: "KB-5003", slug: "folding-windscreen-shade", name: "Folding windscreen shade", brand: "Tarn", category: "interior", price: 65, art: "shade", stock: 0, fits: "all", summary: "Reflective shade that folds to the size of a dinner plate.", specs: [["Open size", "150 x 80 cm"], ["Folded size", "30 cm"]] },

  { id: "KB-6001", slug: "agm-battery-80ah", name: "AGM battery, 80 Ah", brand: "Corrigan", category: "electrical", price: 690, art: "battery", stock: 12, popular: true, fits: "all", summary: "Sealed AGM battery for cars with start-stop. Built for high under-bonnet temperatures.", specs: [["Capacity", "80 Ah"], ["Cold cranking amps", "800 A"], ["Warranty", "24 months"]] },
  { id: "KB-6002", slug: "front-and-rear-dash-camera", name: "Front and rear dash camera", brand: "Corrigan", category: "electrical", price: 540, art: "dashcam", stock: 18, popular: true, fits: "all", summary: "Records front and rear, and keeps the clip when it senses a knock while parked.", specs: [["Front resolution", "4K"], ["Rear resolution", "1080p"], ["Parking mode", "Yes"]] },
  { id: "KB-6003", slug: "dual-port-car-charger", name: "Dual-port car charger", brand: "Corrigan", category: "electrical", price: 75, art: "charger", stock: 95, fits: "all", summary: "Charges a phone and a tablet at full speed from one 12 V socket.", specs: [["Total output", "60 W"], ["Ports", "USB-C and USB-A"]] },
];

export const BRANDS = [...new Set(PRODUCTS.map((p) => p.brand))].sort();
export const productById = (id: string) => PRODUCTS.find((p) => p.id === id);
export const productBySlug = (slug: string) => PRODUCTS.find((p) => p.slug === slug);

export function fitStatus(product: Product, vehicle: Vehicle | null): "fits" | "does_not_fit" | "universal" | "unknown" {
  if (product.fits === "all") return "universal";
  if (!vehicle) return "unknown";
  return product.fits.includes(vehicle.id) ? "fits" : "does_not_fit";
}
