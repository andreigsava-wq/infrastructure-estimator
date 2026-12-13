/**
 * Cost math for streets and for roads, bridges, buildings, retail, transit, and utilities.
 * Line items, contingency, soft costs, escalation, phasing, and cash flow.
 * Pure functions only: no DOM, no storage.
 * Every unit cost and percentage below is an EXAMPLE placeholder the user edits.
 * None of it is market data, a bid tab, or a quote.
 */

export const CATEGORIES = [
  { id: "road", label: "Streets", color: "#8a3b1c" },
  { id: "water", label: "Water", color: "#3f7fa6" },
  { id: "sewer", label: "Sanitary sewer", color: "#6b7f4a" },
  { id: "storm", label: "Storm drain", color: "#4f8f8a" },
  { id: "sidewalk", label: "Sidewalk", color: "#c4a574" },
  { id: "lights", label: "Street lights", color: "#d0a020" },
  { id: "bridge", label: "Bridge / culvert", color: "#5d5a72" },
  { id: "roads", label: "Roads", color: "#9c4224" },
  { id: "building", label: "Buildings", color: "#6e4c3a" },
  { id: "retail", label: "Retail", color: "#3d6b8a" },
  { id: "transit", label: "Transit", color: "#3e5f73" },
  { id: "power", label: "Power", color: "#a15c3a" },
  { id: "telecom", label: "Telecom", color: "#6a6280" },
  { id: "gas", label: "Gas", color: "#8a7048" },
];
export const CATEGORY_BY_ID = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

/** Category picker. One cutaway each. `site` is the original street takeoff and is not listed here. */
export const WORK_TYPES = [
  { id: "road", label: "Roads", image: "assets/xray-road-bridge.jpg", alt: "Cutaway of a bridge roadway: asphalt deck, girders, and pipes in the piers." },
  { id: "bridge", label: "Bridges", image: "assets/xray-road-bridge.jpg", alt: "Cutaway of a bridge: deck and girders on concrete piers, with pipes running into the ground." },
  { id: "building", label: "Buildings", image: "assets/xray-house.jpg", alt: "Cutaway of a two-story wood-frame house with joists, studs, plumbing, ducts, and wiring." },
  { id: "retail", label: "Retail", image: "assets/xray-retail-block.jpg", alt: "Cutaway of a three-story shop building with storefront glass, floors, and plumbing and electrical lines." },
  { id: "transit", label: "Subway/Transit", image: "assets/xray-subway-street.jpg", alt: "Cutaway of a street and a subway station with pipes, a platform, stairs, track, and a tunnel." },
  { id: "utility", label: "Utilities", image: "assets/xray-subway-street.jpg", alt: "Cutaway of pipes and conduits under a street, with a subway station below." },
];
export const WORK_BY_ID = Object.fromEntries(WORK_TYPES.map((w) => [w.id, w]));

/** EXAMPLE allowances written into the quantity rules. Not design standards. */
export const EXAMPLE_RULES = {
  earthDepthFt: 1.5,
  sidewalkFt: 5,
  stripeLines: 2,
  signalSpacingFt: 2640,
  lightSpacingFt: 150,
  girderLines: 4,
  pilesPerSupport: 6,
  pierSpacingFt: 80,
  storyHeightFt: 10,
  stallSf: 300,
  stationWidthFt: 30,
  stationDepthFt: 30,
  platformWidthFt: 12,
};
export const UNITS = ["LF", "SY", "SF", "CY", "EA", "TON", "LS"];
export const MAX_PHASES = 8;
export const MAX_ITEMS = 200;
export const MAX_MONTHS = 240;

/** EXAMPLE unit costs (dollars). Placeholders, not market data. */
export const EXAMPLE_UNIT_COSTS = {
  pavement: { description: "Asphalt roadway, full depth", unit: "SY", unitCost: 95 },
  base: { description: "Excavation and aggregate base", unit: "SY", unitCost: 28 },
  curb: { description: "Curb and gutter", unit: "LF", unitCost: 38 },
  waterMain: { description: "Water main, 8 in, installed", unit: "LF", unitCost: 165 },
  hydrant: { description: "Fire hydrant assembly", unit: "EA", unitCost: 7500 },
  valve: { description: "Gate valve and box", unit: "EA", unitCost: 3800 },
  waterService: { description: "Water service connection", unit: "EA", unitCost: 2400 },
  sewerMain: { description: "Sewer main, 8 in, installed", unit: "LF", unitCost: 190 },
  manhole: { description: "Sewer manhole", unit: "EA", unitCost: 8500 },
  lateral: { description: "Sewer lateral", unit: "EA", unitCost: 3200 },
  stormPipe: { description: "Storm drain pipe, 18 in, installed", unit: "LF", unitCost: 140 },
  inlet: { description: "Storm drain inlet / catch basin", unit: "EA", unitCost: 5500 },
  stormManhole: { description: "Storm drain manhole", unit: "EA", unitCost: 7500 },
  streetLight: { description: "Street light (pole, fixture, conduit)", unit: "EA", unitCost: 6500 },
  sidewalk: { description: "Concrete sidewalk", unit: "SF", unitCost: 14 },
  ramp: { description: "ADA curb ramp", unit: "EA", unitCost: 3500 },
  deck: { description: "Bridge deck and superstructure", unit: "SF", unitCost: 320 },
  abutment: { description: "Bridge abutment", unit: "EA", unitCost: 180000 },
  pier: { description: "Bridge pier", unit: "EA", unitCost: 150000 },
  approach: { description: "Approach slab", unit: "EA", unitCost: 45000 },
  railing: { description: "Bridge railing", unit: "LF", unitCost: 280 },
  earthwork: { description: "Earthwork", unit: "CY", unitCost: 20 },
  concretePaving: { description: "Concrete pavement", unit: "SY", unitCost: 140 },
  striping: { description: "Pavement striping", unit: "LF", unitCost: 3 },
  signal: { description: "Traffic signal", unit: "EA", unitCost: 200000 },
  piles: { description: "Bridge piles", unit: "EA", unitCost: 9000 },
  girders: { description: "Bridge girders", unit: "LF", unitCost: 450 },
  barrier: { description: "Bridge barrier", unit: "LF", unitCost: 220 },
  bearing: { description: "Bridge bearing", unit: "EA", unitCost: 5000 },
  joint: { description: "Bridge joint", unit: "LF", unitCost: 400 },
  resSite: { description: "Site work, residential", unit: "SF", unitCost: 8 },
  resFoundation: { description: "Foundation, residential", unit: "SF", unitCost: 25 },
  resStructure: { description: "Structure, residential", unit: "SF", unitCost: 50 },
  resEnvelope: { description: "Envelope, residential", unit: "SF", unitCost: 30 },
  resInterior: { description: "Interior framing and drywall, residential", unit: "SF", unitCost: 18 },
  resMep: { description: "MEP, residential", unit: "SF", unitCost: 30 },
  resFinishes: { description: "Finishes, residential", unit: "SF", unitCost: 25 },
  offSite: { description: "Site work, office", unit: "SF", unitCost: 10 },
  offFoundation: { description: "Foundation, office", unit: "SF", unitCost: 30 },
  offStructure: { description: "Structure, office", unit: "SF", unitCost: 65 },
  offEnvelope: { description: "Envelope, office", unit: "SF", unitCost: 40 },
  offInterior: { description: "Interior framing and drywall, office", unit: "SF", unitCost: 16 },
  offMep: { description: "MEP, office", unit: "SF", unitCost: 45 },
  offFinishes: { description: "Finishes, office", unit: "SF", unitCost: 22 },
  mixSite: { description: "Site work, mixed-use", unit: "SF", unitCost: 9 },
  mixFoundation: { description: "Foundation, mixed-use", unit: "SF", unitCost: 28 },
  mixStructure: { description: "Structure, mixed-use", unit: "SF", unitCost: 55 },
  mixEnvelope: { description: "Envelope, mixed-use", unit: "SF", unitCost: 35 },
  mixInterior: { description: "Interior framing and drywall, mixed-use", unit: "SF", unitCost: 20 },
  mixMep: { description: "MEP, mixed-use", unit: "SF", unitCost: 38 },
  mixFinishes: { description: "Finishes, mixed-use", unit: "SF", unitCost: 24 },
  storefront: { description: "Storefront glazing", unit: "SF", unitCost: 90 },
  tenant: { description: "Tenant improvements", unit: "SF", unitCost: 60 },
  parking: { description: "Parking lot", unit: "SY", unitCost: 50 },
  dock: { description: "Loading dock", unit: "EA", unitCost: 40000 },
  stationExcavation: { description: "Station box excavation", unit: "CY", unitCost: 80 },
  tunnel: { description: "Transit tunnel", unit: "LF", unitCost: 20000 },
  track: { description: "Track", unit: "LF", unitCost: 1500 },
  platform: { description: "Platform", unit: "SF", unitCost: 250 },
  stairs: { description: "Stairs", unit: "EA", unitCost: 80000 },
  escalator: { description: "Escalator", unit: "EA", unitCost: 400000 },
  elevator: { description: "Elevator", unit: "EA", unitCost: 250000 },
  ventilation: { description: "Ventilation", unit: "EA", unitCost: 500000 },
  transitSystems: { description: "Transit systems", unit: "LS", unitCost: 2000000 },
  power: { description: "Power trench", unit: "LF", unitCost: 250 },
  telecom: { description: "Telecom trench", unit: "LF", unitCost: 90 },
  gas: { description: "Gas trench", unit: "LF", unitCost: 150 },
};

export const DEFAULT_CONTINGENCY = 20; // EXAMPLE percent of direct cost
export const DEFAULT_GENERAL_CONDITIONS = 8; // EXAMPLE percent of direct cost
export const DEFAULT_OVERHEAD_PROFIT = 10; // EXAMPLE percent of direct cost
export const DEFAULT_ESCALATION = 4; // EXAMPLE percent per year

export function defaultSoftCosts() {
  // EXAMPLE percentages of direct construction cost
  return [
    { id: "soft-design", name: "Design and engineering", percent: 12 },
    { id: "soft-permit", name: "Permits and agency review", percent: 3 },
    { id: "soft-cm", name: "Construction management", percent: 8 },
    { id: "soft-row", name: "Right-of-way and utility coordination", percent: 4 },
  ];
}

export function defaultPhases() {
  return [
    { id: "phase-1", name: "Phase 1: Wet utilities", startMonth: 0, durationMonths: 6 },
    { id: "phase-2", name: "Phase 2: Streets", startMonth: 6, durationMonths: 6 },
    { id: "phase-3", name: "Phase 3: Sidewalks, lights, finish", startMonth: 12, durationMonths: 4 },
  ];
}

let counter = 0;
export function newId(prefix = "id") {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}-${counter.toString(36)}-${Math.floor(Math.random() * 1e4).toString(36)}`;
}

export function makeItem(partial = {}) {
  return {
    id: partial.id || newId("item"),
    category: CATEGORY_BY_ID[partial.category] ? partial.category : "road",
    description: String(partial.description ?? "New item").slice(0, 100),
    quantity: Number.isFinite(Number(partial.quantity)) ? Math.max(0, Number(partial.quantity)) : 0,
    unit: String(partial.unit ?? "EA").slice(0, 8),
    unitCost: Number.isFinite(Number(partial.unitCost)) ? Math.max(0, Number(partial.unitCost)) : 0,
    phase: Math.max(1, Math.trunc(Number(partial.phase)) || 1),
  };
}

const numText = (v) => String(Math.round(v * 1000) / 1000);

/** Read site quantities the same way generateItems always has: blanks fall back, negatives and junk become 0. */
function readTakeoff(p) {
  const n = (v, d = 0) => (v !== null && v !== "" && Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : d);
  const corridor = n(p.corridorLF);
  const roadWidth = n(p.roadWidthFt);
  const swWidth = n(p.sidewalkWidthFt);
  const sides = p.sidewalkBothSides === false ? 1 : 2;
  const waterLF = n(p.waterMainLF, corridor);
  const sewerLF = n(p.sewerMainLF, corridor);
  const stormLF = n(p.stormMainLF, corridor);
  return {
    corridor,
    roadWidth,
    swWidth,
    sides,
    waterLF,
    sewerLF,
    stormLF,
    hydrantSpacing: Math.max(1, n(p.hydrantSpacingFt, 500)),
    valveSpacing: Math.max(1, n(p.valveSpacingFt, 600)),
    manholeSpacing: Math.max(1, n(p.manholeSpacingFt, 400)),
    serviceSpacing: Math.max(1, n(p.serviceSpacingFt, 100)),
    inletSpacing: Math.max(1, n(p.inletSpacingFt, 300)),
    lightSpacing: Math.max(1, n(p.lightSpacingFt, 150)),
    lots: Math.trunc(n(p.lotsServed)),
    intersections: Math.trunc(n(p.intersections)),
    bridgeL: n(p.bridgeLengthFt),
    bridgeW: n(p.bridgeWidthFt),
  };
}

/** EXAMPLE rate, with an optional override. A bad override falls back to the example. Descriptions stay editable labels, not a price book. */
function resolveRate(key, rates) {
  const base = EXAMPLE_UNIT_COSTS[key];
  const over = rates && rates[key];
  if (!over || typeof over !== "object") return base;
  const description = typeof over.description === "string" && over.description.trim() ? over.description.slice(0, 100) : base.description;
  const unit = typeof over.unit === "string" && over.unit.trim() ? over.unit.slice(0, 8) : base.unit;
  const cost = Number(over.unitCost);
  const unitCost = Number.isFinite(cost) && cost >= 0 ? cost : base.unitCost;
  return { description, unit, unitCost };
}

/**
 * Unit costs to reuse when generating again. A line whose description still matches an example
 * item keeps the unit cost the user typed. Anything else stays the EXAMPLE placeholder.
 */
export function ratesFromItems(items) {
  const rates = {};
  for (const [key, rate] of Object.entries(EXAMPLE_UNIT_COSTS)) {
    const match = (items || []).find((i) => i && i.description === rate.description && Number.isFinite(Number(i.unitCost)) && Number(i.unitCost) >= 0);
    rates[key] = { description: rate.description, unit: rate.unit, unitCost: match ? Number(match.unitCost) : rate.unitCost };
  }
  return rates;
}

/** How many example rates the current line items have changed. */
export function editedRateCount(rates) {
  return Object.entries(rates || {}).filter(([key, rate]) => rate.unitCost !== EXAMPLE_UNIT_COSTS[key].unitCost).length;
}

/** Original street, utility, sidewalk, light, and simple bridge rules. Used when workType is omitted. */
function traceSite(p, rates) {
  const t = readTakeoff(p);
  const rows = [];
  const add = (category, key, quantity, phase, formula) => {
    if (!(quantity > 0)) return;
    rows.push({ key, category, ...resolveRate(key, rates), quantity, phase, formula });
  };
  // one service / lateral per lot if a lot count is given, otherwise one per spacing on each side
  const services = (lf) => (lf > 0 ? (t.lots > 0 ? t.lots : Math.ceil(lf / t.serviceSpacing) * 2) : 0);
  const serviceFormula = (lf) => (t.lots > 0 ? `${t.lots} lots served` : `ceil(${numText(lf)} ft / ${numText(t.serviceSpacing)} ft) x 2 sides = ${services(lf)}`);
  // manholes at each spacing plus one at the end of the run
  const manholes = (lf) => (lf > 0 ? Math.ceil(lf / t.manholeSpacing) + 1 : 0);
  const manholeFormula = (lf) => `ceil(${numText(lf)} ft / ${numText(t.manholeSpacing)} ft) + 1 = ${manholes(lf)}`;
  const syExact = (t.corridor * t.roadWidth) / 9; // 9 sq ft per square yard
  const sy = Math.round(syExact);
  const syFormula = syExact === sy
    ? `${numText(t.corridor)} ft x ${numText(t.roadWidth)} ft / 9 = ${numText(sy)} SY`
    : `${numText(t.corridor)} ft x ${numText(t.roadWidth)} ft / 9 = ${numText(syExact)} SY, rounded to ${sy}`;
  const sideWord = t.sides === 1 ? "side" : "sides";
  add("water", "waterMain", t.waterLF, 1, `${numText(t.waterLF)} ft of water main`);
  add("water", "valve", t.waterLF > 0 ? Math.ceil(t.waterLF / t.valveSpacing) : 0, 1, `ceil(${numText(t.waterLF)} ft / ${numText(t.valveSpacing)} ft) = ${Math.ceil(t.waterLF / t.valveSpacing)}`);
  add("water", "hydrant", t.waterLF > 0 ? Math.ceil(t.waterLF / t.hydrantSpacing) : 0, 1, `ceil(${numText(t.waterLF)} ft / ${numText(t.hydrantSpacing)} ft) = ${Math.ceil(t.waterLF / t.hydrantSpacing)}`);
  add("water", "waterService", services(t.waterLF), 1, serviceFormula(t.waterLF));
  add("sewer", "sewerMain", t.sewerLF, 1, `${numText(t.sewerLF)} ft of sanitary sewer`);
  add("sewer", "manhole", manholes(t.sewerLF), 1, manholeFormula(t.sewerLF));
  add("sewer", "lateral", services(t.sewerLF), 1, serviceFormula(t.sewerLF));
  add("storm", "stormPipe", t.stormLF, 1, `${numText(t.stormLF)} ft of storm drain`);
  add("storm", "stormManhole", manholes(t.stormLF), 1, manholeFormula(t.stormLF));
  add("storm", "inlet", t.stormLF > 0 ? Math.ceil(t.stormLF / t.inletSpacing) * 2 : 0, 1, `ceil(${numText(t.stormLF)} ft / ${numText(t.inletSpacing)} ft) x 2 sides = ${Math.ceil(t.stormLF / t.inletSpacing) * 2}`);
  add("road", "base", sy, 2, syFormula);
  add("road", "pavement", sy, 2, syFormula);
  add("road", "curb", t.corridor * 2, 2, `${numText(t.corridor)} ft x 2 sides = ${numText(t.corridor * 2)} LF`);
  if (t.bridgeL > 0 && t.bridgeW > 0) {
    const piers = Math.max(0, Math.ceil(t.bridgeL / 80) - 1);
    add("bridge", "deck", t.bridgeL * t.bridgeW, 2, `${numText(t.bridgeL)} ft x ${numText(t.bridgeW)} ft = ${numText(t.bridgeL * t.bridgeW)} SF`);
    add("bridge", "abutment", 2, 2, "2 abutments");
    add("bridge", "pier", piers, 2, `ceil(${numText(t.bridgeL)} ft / 80 ft) - 1 = ${piers}`);
    add("bridge", "approach", 2, 2, "2 approach slabs");
    add("bridge", "railing", t.bridgeL * 2, 2, `${numText(t.bridgeL)} ft x 2 sides = ${numText(t.bridgeL * 2)} LF`);
  }
  add("sidewalk", "sidewalk", t.corridor * t.swWidth * t.sides, 3, `${numText(t.corridor)} ft x ${numText(t.swWidth)} ft x ${t.sides} ${sideWord} = ${numText(t.corridor * t.swWidth * t.sides)} SF`);
  add("sidewalk", "ramp", t.intersections * 4, 3, `${t.intersections} ${t.intersections === 1 ? "intersection" : "intersections"} x 4 = ${t.intersections * 4}`);
  add("lights", "streetLight", t.corridor > 0 ? Math.ceil(t.corridor / t.lightSpacing) : 0, 3, `ceil(${numText(t.corridor)} ft / ${numText(t.lightSpacing)} ft) = ${Math.ceil(t.corridor / t.lightSpacing)}`);
  return rows;
}

function nonNeg(v, d = 0) {
  return v !== null && v !== "" && Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : d;
}

function pushRow(rows, rates, category, key, quantity, phase, formula) {
  if (!(quantity > 0)) return;
  rows.push({ key, category, ...resolveRate(key, rates), quantity, phase, formula });
}

function measured(exact, expression, unit) {
  const quantity = Math.round(exact);
  const formula = exact === quantity
    ? `${expression} = ${numText(quantity)} ${unit}`
    : `${expression} = ${numText(exact)} ${unit}, rounded to ${quantity}`;
  return { quantity, formula };
}

function traceRoad(p, rates) {
  const R = EXAMPLE_RULES;
  const L = nonNeg(p.corridorLF);
  const W = nonNeg(p.roadWidthFt);
  const rows = [];
  if (!(L > 0)) return rows;
  const earth = measured(L * W * R.earthDepthFt / 27, `${numText(L)} ft x ${numText(W)} ft x ${numText(R.earthDepthFt)} ft / 27`, "CY");
  const sy = measured(L * W / 9, `${numText(L)} ft x ${numText(W)} ft / 9`, "SY");
  pushRow(rows, rates, "roads", "earthwork", earth.quantity, 1, earth.formula);
  pushRow(rows, rates, "roads", "base", sy.quantity, 1, sy.formula);
  pushRow(rows, rates, "roads", p.pavement === "concrete" ? "concretePaving" : "pavement", sy.quantity, 1, sy.formula);
  pushRow(rows, rates, "roads", "curb", L * 2, 1, `${numText(L)} ft x 2 sides = ${numText(L * 2)} LF`);
  pushRow(rows, rates, "roads", "sidewalk", L * R.sidewalkFt * 2, 1, `${numText(L)} ft x ${numText(R.sidewalkFt)} ft x 2 sides = ${numText(L * R.sidewalkFt * 2)} SF`);
  pushRow(rows, rates, "roads", "striping", L * R.stripeLines, 1, `${numText(L)} ft x ${R.stripeLines} lines = ${numText(L * R.stripeLines)} LF`);
  const signals = Math.ceil(L / R.signalSpacingFt);
  pushRow(rows, rates, "roads", "signal", signals, 1, `ceil(${numText(L)} ft / ${numText(R.signalSpacingFt)} ft) = ${signals}`);
  const lights = Math.ceil(L / R.lightSpacingFt);
  pushRow(rows, rates, "roads", "streetLight", lights, 1, `ceil(${numText(L)} ft / ${numText(R.lightSpacingFt)} ft) = ${lights}`);
  pushRow(rows, rates, "roads", "stormPipe", L, 1, `${numText(L)} ft of storm drain`);
  return rows;
}

function traceBridge(p, rates) {
  const R = EXAMPLE_RULES;
  const L = nonNeg(p.bridgeLengthFt);
  const W = nonNeg(p.bridgeWidthFt);
  const rows = [];
  if (!(L > 0 && W > 0)) return rows;
  const piers = Math.max(0, Math.ceil(L / R.pierSpacingFt) - 1);
  const supports = piers + 2;
  pushRow(rows, rates, "bridge", "piles", supports * R.pilesPerSupport, 1, `${supports} supports x ${R.pilesPerSupport} piles = ${supports * R.pilesPerSupport}`);
  pushRow(rows, rates, "bridge", "abutment", 2, 1, "2 abutments");
  pushRow(rows, rates, "bridge", "pier", piers, 1, `ceil(${numText(L)} ft / ${numText(R.pierSpacingFt)} ft) - 1 = ${piers}`);
  pushRow(rows, rates, "bridge", "girders", R.girderLines * L, 1, `${R.girderLines} lines x ${numText(L)} ft = ${numText(R.girderLines * L)} LF`);
  pushRow(rows, rates, "bridge", "deck", L * W, 1, `${numText(L)} ft x ${numText(W)} ft = ${numText(L * W)} SF`);
  pushRow(rows, rates, "bridge", "barrier", L * 2, 1, `${numText(L)} ft x 2 sides = ${numText(L * 2)} LF`);
  pushRow(rows, rates, "bridge", "bearing", R.girderLines * supports, 1, `${R.girderLines} girders x ${supports} supports = ${R.girderLines * supports}`);
  pushRow(rows, rates, "bridge", "joint", W * 2, 1, `2 joints x ${numText(W)} ft = ${numText(W * 2)} LF`);
  pushRow(rows, rates, "bridge", "approach", 2, 1, "2 approach slabs");
  return rows;
}

function traceBuilding(p, rates) {
  const R = EXAMPLE_RULES;
  const gfa = Math.round(nonNeg(p.buildingGfaSf));
  const rows = [];
  if (!(gfa > 0)) return rows;
  const floors = Math.max(1, Math.trunc(nonNeg(p.buildingFloors, 1)));
  const footprintExact = gfa / floors;
  const footprint = Math.round(footprintExact);
  const use = p.buildingUse === "office" || p.buildingUse === "mixed" ? p.buildingUse : "residential";
  const prefix = { residential: "res", office: "off", mixed: "mix" }[use];
  const wall = measured(4 * Math.sqrt(footprint) * R.storyHeightFt * floors, `4 x sqrt(${numText(footprint)} SF) x ${numText(R.storyHeightFt)} ft x ${floors} floors`, "SF");
  const gfaFormula = `${numText(gfa)} SF gross floor area`;
  const foundFormula = footprintExact === footprint
    ? `${numText(gfa)} SF / ${floors} floors = ${numText(footprint)} SF`
    : `${numText(gfa)} SF / ${floors} floors = ${numText(footprintExact)} SF, rounded to ${footprint}`;
  pushRow(rows, rates, "building", `${prefix}Site`, footprint * 2, 1, `2 x ${numText(footprint)} SF footprint = ${numText(footprint * 2)} SF`);
  pushRow(rows, rates, "building", `${prefix}Foundation`, footprint, 1, foundFormula);
  pushRow(rows, rates, "building", `${prefix}Structure`, gfa, 1, gfaFormula);
  pushRow(rows, rates, "building", `${prefix}Envelope`, wall.quantity, 1, wall.formula);
  pushRow(rows, rates, "building", `${prefix}Interior`, gfa, 1, gfaFormula);
  pushRow(rows, rates, "building", `${prefix}Mep`, gfa, 1, gfaFormula);
  pushRow(rows, rates, "building", `${prefix}Finishes`, gfa, 1, gfaFormula);
  return rows;
}

function traceRetail(p, rates) {
  const R = EXAMPLE_RULES;
  const rows = [];
  const shop = Math.round(nonNeg(p.shopAreaSf));
  const front = Math.round(nonNeg(p.storefrontSf));
  const stalls = Math.round(nonNeg(p.parkingStalls));
  const docks = Math.round(nonNeg(p.dockCount));
  const park = measured(stalls * R.stallSf / 9, `${numText(stalls)} stalls x ${numText(R.stallSf)} SF / 9`, "SY");
  pushRow(rows, rates, "retail", "storefront", front, 1, `${numText(front)} SF of storefront`);
  pushRow(rows, rates, "retail", "tenant", shop, 1, `${numText(shop)} SF of shop`);
  pushRow(rows, rates, "retail", "parking", park.quantity, 1, park.formula);
  pushRow(rows, rates, "retail", "dock", docks, 1, `${docks} loading ${docks === 1 ? "dock" : "docks"}`);
  return rows;
}

function traceTransit(p, rates) {
  const R = EXAMPLE_RULES;
  const station = nonNeg(p.stationLengthFt);
  const tunnel = nonNeg(p.tunnelLengthFt);
  const rows = [];
  if (!(station > 0) && !(tunnel > 0)) return rows;
  const box = measured(station * R.stationWidthFt * R.stationDepthFt / 27, `${numText(station)} ft x ${numText(R.stationWidthFt)} ft x ${numText(R.stationDepthFt)} ft / 27`, "CY");
  pushRow(rows, rates, "transit", "stationExcavation", box.quantity, 1, box.formula);
  pushRow(rows, rates, "transit", "tunnel", tunnel, 1, `${numText(tunnel)} ft of tunnel`);
  pushRow(rows, rates, "transit", "track", tunnel * 2, 1, `${numText(tunnel)} ft x 2 = ${numText(tunnel * 2)} LF`);
  pushRow(rows, rates, "transit", "platform", station * R.platformWidthFt, 1, `${numText(station)} ft x ${numText(R.platformWidthFt)} ft = ${numText(station * R.platformWidthFt)} SF`);
  if (station > 0) {
    pushRow(rows, rates, "transit", "stairs", 2, 1, "2 stairs");
    pushRow(rows, rates, "transit", "escalator", 2, 1, "2 escalators");
    pushRow(rows, rates, "transit", "elevator", 1, 1, "1 elevator");
    pushRow(rows, rates, "transit", "ventilation", 1, 1, "1 ventilation plant");
  }
  pushRow(rows, rates, "transit", "transitSystems", 1, 1, "1 lump sum");
  return rows;
}

function traceUtility(p, rates) {
  const lf = nonNeg(p.corridorLF);
  const rows = [];
  if (!(lf > 0)) return rows;
  const n = numText(lf);
  pushRow(rows, rates, "water", "waterMain", lf, 1, `${n} ft of water main`);
  pushRow(rows, rates, "sewer", "sewerMain", lf, 1, `${n} ft of sanitary sewer`);
  pushRow(rows, rates, "storm", "stormPipe", lf, 1, `${n} ft of storm drain`);
  pushRow(rows, rates, "power", "power", lf, 1, `${n} ft of power trench`);
  pushRow(rows, rates, "telecom", "telecom", lf, 1, `${n} ft of telecom trench`);
  pushRow(rows, rates, "gas", "gas", lf, 1, `${n} ft of gas trench`);
  return rows;
}

/**
 * Quantity takeoff for the active category. Omit workType for the original street rules.
 * `rates` overrides EXAMPLE unit costs. Rows with a zero quantity are omitted.
 */
export function quantityTrace(p, rates) {
  switch (p && p.workType) {
    case "road": return traceRoad(p, rates);
    case "bridge": return traceBridge(p, rates);
    case "building": return traceBuilding(p, rates);
    case "retail": return traceRetail(p, rates);
    case "transit": return traceTransit(p, rates);
    case "utility": return traceUtility(p, rates);
    default: return traceSite(p, rates);
  }
}

/**
 * Parametric quantity takeoff for a street with its utilities. Returns line items.
 * Unit costs come from `rates` when passed, otherwise the EXAMPLE placeholders.
 * Every spacing and width is a plain input the user can change.
 */
export function generateItems(p, rates) {
  return quantityTrace(p, rates).map((row) => makeItem({
    category: row.category,
    description: row.description,
    unit: row.unit,
    unitCost: row.unitCost,
    quantity: row.quantity,
    phase: row.phase,
  }));
}

/** Params plus the category, building use, and pavement choice Generate reads. */
export function projectTraceInput(project) {
  return {
    ...(project?.params || {}),
    workType: project?.workType,
    buildingUse: project?.buildingUse,
    pavement: project?.pavement,
  };
}

/** True when the current line items are exactly what Generate would produce for these quantities, using unit costs already on the items. */
export function basisMatchesItems(project, rates = ratesFromItems(project?.items)) {
  const basis = quantityTrace(projectTraceInput(project), rates);
  const items = project.items || [];
  if (items.length !== basis.length) return false;
  const seen = new Map();
  for (const item of items) {
    const key = `${item.category}\0${item.description}\0${item.unit}\0${item.quantity}\0${item.unitCost}`;
    seen.set(key, (seen.get(key) || 0) + 1);
  }
  for (const row of basis) {
    const key = `${row.category}\0${row.description}\0${row.unit}\0${row.quantity}\0${row.unitCost}`;
    const left = seen.get(key) || 0;
    if (!left) return false;
    seen.set(key, left - 1);
  }
  return true;
}

export function defaultParams() {
  return {
    corridorLF: 2000,
    roadWidthFt: 36,
    sidewalkWidthFt: 5,
    sidewalkBothSides: true,
    intersections: 2,
    waterMainLF: 2000,
    sewerMainLF: 2000,
    stormMainLF: 2000,
    hydrantSpacingFt: 500,
    valveSpacingFt: 600,
    manholeSpacingFt: 400,
    serviceSpacingFt: 100,
    lotsServed: 0,
    inletSpacingFt: 300,
    lightSpacingFt: 150,
    bridgeLengthFt: 0,
    bridgeWidthFt: 0,
    dwellingUnits: 150,
    siteAcres: 30,
    buildingGfaSf: 0,
    buildingFloors: 0,
    shopAreaSf: 0,
    storefrontSf: 0,
    parkingStalls: 0,
    dockCount: 0,
    stationLengthFt: 0,
    tunnelLengthFt: 0,
  };
}

export function defaultProject() {
  const params = defaultParams();
  return {
    version: 2,
    name: "Example subdivision streets and utilities",
    contingencyPercent: DEFAULT_CONTINGENCY,
    generalConditionsPercent: DEFAULT_GENERAL_CONDITIONS,
    overheadProfitPercent: DEFAULT_OVERHEAD_PROFIT,
    escalationPercent: DEFAULT_ESCALATION,
    softCosts: defaultSoftCosts(),
    site: null,
    phases: defaultPhases(),
    params,
    items: generateItems(params),
  };
}

/** Example quantities for one category. The street example stays in defaultParams. */
export function exampleParams(workType) {
  const p = defaultParams();
  const clearSite = () => {
    p.waterMainLF = 0;
    p.sewerMainLF = 0;
    p.stormMainLF = 0;
    p.intersections = 0;
    p.lotsServed = 0;
    p.dwellingUnits = 0;
    p.siteAcres = 0;
    p.bridgeLengthFt = 0;
    p.bridgeWidthFt = 0;
  };
  if (workType === "road") {
    p.corridorLF = 1000;
    p.roadWidthFt = 36;
    clearSite();
  } else if (workType === "bridge") {
    p.corridorLF = 0;
    clearSite();
    p.bridgeLengthFt = 160;
    p.bridgeWidthFt = 30;
  } else if (workType === "building") {
    p.corridorLF = 0;
    clearSite();
    p.buildingGfaSf = 20000;
    p.buildingFloors = 2;
  } else if (workType === "retail") {
    p.corridorLF = 0;
    clearSite();
    p.shopAreaSf = 5000;
    p.storefrontSf = 400;
    p.parkingStalls = 30;
    p.dockCount = 1;
  } else if (workType === "transit") {
    p.corridorLF = 0;
    clearSite();
    p.tunnelLengthFt = 500;
    p.stationLengthFt = 90;
  } else if (workType === "utility") {
    p.corridorLF = 1000;
    p.waterMainLF = 1000;
    p.sewerMainLF = 1000;
    p.stormMainLF = 1000;
    p.bridgeLengthFt = 0;
    p.bridgeWidthFt = 0;
    p.dwellingUnits = 0;
    p.siteAcres = 0;
    p.intersections = 0;
  }
  return p;
}

/** A one-phase example estimate for a category picker entry. */
export function exampleProject(workType = "road") {
  const known = WORK_BY_ID[workType] ? workType : "road";
  const params = exampleParams(known);
  const buildingUse = "residential";
  const pavement = "asphalt";
  return {
    version: 2,
    name: `Example ${WORK_BY_ID[known].label}`,
    contingencyPercent: DEFAULT_CONTINGENCY,
    generalConditionsPercent: DEFAULT_GENERAL_CONDITIONS,
    overheadProfitPercent: DEFAULT_OVERHEAD_PROFIT,
    escalationPercent: DEFAULT_ESCALATION,
    softCosts: defaultSoftCosts(),
    site: null,
    phases: [{ id: "phase-example", name: "Construction", startMonth: 0, durationMonths: 12 }],
    params,
    workType: known,
    buildingUse,
    pavement,
    items: generateItems({ ...params, workType: known, buildingUse, pavement }),
  };
}

export const lineTotal = (item) => (Number(item.quantity) || 0) * (Number(item.unitCost) || 0);

export function escalationFactor(percentPerYear, months) {
  return Math.pow(1 + (Number(percentPerYear) || 0) / 100, months / 12);
}

/** Phase an item belongs to, clamped to a real phase number (1-based). */
export function phaseIndex(item, phaseCount) {
  return Math.min(Math.max(1, Math.trunc(item.phase) || 1), Math.max(1, phaseCount)) - 1;
}

export function computeEstimate(project) {
  const phases = project.phases;
  const cont = (Number(project.contingencyPercent) || 0) / 100;
  const gc = (Number(project.generalConditionsPercent) || 0) / 100;
  const oh = (Number(project.overheadProfitPercent) || 0) / 100;
  const softPct = project.softCosts.reduce((n, s) => n + (Number(s.percent) || 0), 0) / 100;
  const byCategory = Object.fromEntries(CATEGORIES.map((c) => [c.id, 0]));
  const phaseDirect = phases.map(() => 0);
  let direct = 0;
  for (const item of project.items) {
    const t = lineTotal(item);
    direct += t;
    byCategory[item.category] = (byCategory[item.category] || 0) + t;
    phaseDirect[phaseIndex(item, phases.length)] += t;
  }
  const phaseResults = phases.map((ph, i) => {
    const d = phaseDirect[i];
    const contingency = d * cont;
    const generalConditions = d * gc;
    const overheadProfit = d * oh;
    const soft = d * softPct;
    const subtotal = d + contingency + generalConditions + overheadProfit + soft;
    const midMonth = ph.startMonth + ph.durationMonths / 2;
    const factor = escalationFactor(project.escalationPercent, midMonth);
    const escalated = subtotal * factor;
    return {
      id: ph.id,
      name: ph.name,
      startMonth: ph.startMonth,
      durationMonths: ph.durationMonths,
      direct: d,
      contingency,
      generalConditions,
      overheadProfit,
      soft,
      subtotal,
      factor,
      escalated,
      escalationAmount: escalated - subtotal,
    };
  });
  const sum = (key) => phaseResults.reduce((n, p) => n + p[key], 0);
  const softBreakdown = project.softCosts.map((s) => ({ id: s.id, name: s.name, percent: Number(s.percent) || 0, amount: direct * ((Number(s.percent) || 0) / 100) }));
  return {
    direct,
    contingency: sum("contingency"),
    generalConditions: sum("generalConditions"),
    overheadProfit: sum("overheadProfit"),
    soft: sum("soft"),
    subtotal: sum("subtotal"), // in today's dollars
    escalation: sum("escalationAmount"),
    total: sum("escalated"),
    byCategory,
    phases: phaseResults,
    softBreakdown,
    softPercent: softPct * 100,
  };
}

/** Monthly spend: each phase's escalated cost is spread evenly over its months. */
export function cashFlow(project, estimate = computeEstimate(project)) {
  const horizon = Math.max(1, ...project.phases.map((p) => p.startMonth + p.durationMonths));
  const amounts = new Array(horizon).fill(0);
  estimate.phases.forEach((ph) => {
    const per = ph.escalated / ph.durationMonths;
    for (let m = ph.startMonth; m < ph.startMonth + ph.durationMonths; m += 1) amounts[m] += per;
  });
  let running = 0;
  return amounts.map((amount, month) => {
    running += amount;
    return { month: month + 1, amount, cumulative: running };
  });
}

/** Cost per dwelling unit, per site acre, and per foot of street. null when the divisor is 0 or blank. */
export function developmentMetrics(project, estimate = computeEstimate(project)) {
  const p = project.params || {};
  const per = (den) => (Number(den) > 0 ? estimate.total / Number(den) : null);
  return {
    perUnit: per(p.dwellingUnits),
    perAcre: per(p.siteAcres),
    perStreetLF: per(p.corridorLF),
    directPerStreetLF: Number(p.corridorLF) > 0 ? estimate.direct / Number(p.corridorLF) : null,
  };
}

export const SITE_SUMMARY_SCHEMA = "urban-dev/site-summary";
export const SITE_SUMMARY_VERSION = 1;

/** Read a City Planner site summary (schema "urban-dev/site-summary", see SCHEMA.md). Throws if it is something else. */
export function parseSiteSummary(input) {
  const raw = typeof input === "string" ? JSON.parse(input) : input;
  if (!raw || raw.schema !== SITE_SUMMARY_SCHEMA) throw new Error("This is not a City Planner site summary (urban-dev/site-summary).");
  if (!Number.isInteger(raw.version) || raw.version < 1) throw new Error("The site summary has no valid version.");
  if (raw.version > SITE_SUMMARY_VERSION) throw new Error(`This site summary is version ${raw.version}; this app reads version ${SITE_SUMMARY_VERSION}. Update the app.`);
  const num = (v) => (v !== null && v !== "" && typeof v !== "boolean" && Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : 0);
  const types = Array.isArray(raw.buildingTypes) ? raw.buildingTypes.slice(0, 20) : [];
  return {
    streetLengthFt: Math.round(num(raw.streetLengthFt)),
    intersections: Math.trunc(num(raw.intersections)),
    dwellingUnits: Math.round(num(raw.dwellingUnits)),
    grossAcres: num(raw.grossAcres),
    jobs: Math.round(num(raw.jobs)),
    parkAcres: num(raw.parkAcres),
    buildingTypes: types
      .filter((b) => b && typeof b === "object")
      .map((b) => ({ name: String(b.name ?? "Building").slice(0, 60), count: num(b.count), units: num(b.units), estimatedCost: num(b.estimatedCost) })),
  };
}

/** Use a City Planner site summary as the corridor parameters (street length, utility runs, units, acres). */
export function applySiteSummary(params, summary) {
  const next = { ...params };
  if (summary.streetLengthFt > 0) {
    next.corridorLF = summary.streetLengthFt;
    next.waterMainLF = summary.streetLengthFt;
    next.sewerMainLF = summary.streetLengthFt;
    next.stormMainLF = summary.streetLengthFt;
  }
  next.intersections = summary.intersections;
  next.dwellingUnits = summary.dwellingUnits;
  next.siteAcres = Math.round(summary.grossAcres * 100) / 100;
  return next;
}

const clamp = (v, lo, hi, fb) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : fb;
};

/** Validate untrusted JSON (import or localStorage). Throws on garbage. */
export function parseProject(input) {
  const raw = typeof input === "string" ? JSON.parse(input) : input;
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.items)) throw new Error("This file is not an Infrastructure Estimator project.");
  const base = defaultProject();
  const phases = (Array.isArray(raw.phases) ? raw.phases : []).slice(0, MAX_PHASES).map((p, i) => ({
    id: typeof p?.id === "string" && p.id ? p.id : newId("phase"),
    name: String(p?.name ?? `Phase ${i + 1}`).slice(0, 60),
    startMonth: Math.trunc(clamp(p?.startMonth, 0, MAX_MONTHS - 1, 0)),
    durationMonths: Math.trunc(clamp(p?.durationMonths, 1, MAX_MONTHS, 6)),
  }));
  if (!phases.length) phases.push(...defaultPhases().slice(0, 1));
  for (const p of phases) p.durationMonths = Math.min(p.durationMonths, MAX_MONTHS - p.startMonth);
  const softCosts = (Array.isArray(raw.softCosts) ? raw.softCosts : base.softCosts).slice(0, 20).map((s) => ({
    id: typeof s?.id === "string" && s.id ? s.id : newId("soft"),
    name: String(s?.name ?? "Soft cost").slice(0, 60),
    percent: clamp(s?.percent, 0, 100, 0),
  }));
  const items = raw.items.slice(0, MAX_ITEMS).filter((i) => i && typeof i === "object").map((i) => {
    const item = makeItem(i);
    item.phase = Math.min(item.phase, phases.length);
    return item;
  });
  const params = { ...base.params };
  if (raw.params && typeof raw.params === "object") {
    for (const k of Object.keys(params)) {
      if (k === "sidewalkBothSides") params[k] = raw.params[k] !== false;
      else if (raw.params[k] !== null && raw.params[k] !== "" && typeof raw.params[k] !== "boolean") params[k] = clamp(raw.params[k], 0, 1e7, params[k]);
    }
  }
  return {
    version: 2,
    name: String(raw.name ?? base.name).slice(0, 80),
    contingencyPercent: clamp(raw.contingencyPercent, 0, 200, DEFAULT_CONTINGENCY),
    generalConditionsPercent: clamp(raw.generalConditionsPercent, 0, 100, DEFAULT_GENERAL_CONDITIONS),
    overheadProfitPercent: clamp(raw.overheadProfitPercent, 0, 100, DEFAULT_OVERHEAD_PROFIT),
    escalationPercent: clamp(raw.escalationPercent, 0, 50, DEFAULT_ESCALATION),
    softCosts,
    phases,
    params,
    items,
    site: parseSavedSite(raw.site),
    workType: WORK_BY_ID[raw.workType] ? raw.workType : "site",
    buildingUse: raw.buildingUse === "office" || raw.buildingUse === "mixed" ? raw.buildingUse : "residential",
    pavement: raw.pavement === "concrete" ? "concrete" : "asphalt",
  };
}

/** The imported site summary saved inside a project (or null). Bad data is dropped, not fatal. */
function parseSavedSite(site) {
  if (!site || typeof site !== "object") return null;
  try {
    const s = parseSiteSummary({ ...site, schema: SITE_SUMMARY_SCHEMA, version: SITE_SUMMARY_VERSION });
    s.name = typeof site.name === "string" ? site.name.slice(0, 80) : "City Planner site";
    return s;
  } catch {
    return null;
  }
}

/**
 * Per-home comparison of horizontal (this estimate) and vertical (imported building types) cost, both EXAMPLE numbers.
 * Only the building types carry a building cost, so the comparison is per dwelling unit, not for the whole site.
 */
export function siteCostContext(project, estimate = computeEstimate(project)) {
  const site = project.site;
  if (!site || !site.buildingTypes.length) return null;
  const buildingCost = site.buildingTypes.reduce((t, b) => t + b.estimatedCost, 0);
  const buildingUnits = site.buildingTypes.reduce((t, b) => t + b.units, 0);
  const du = Number(project.params.dwellingUnits);
  const infraPerUnit = du > 0 ? estimate.total / du : null;
  const buildingPerUnit = buildingUnits > 0 ? buildingCost / buildingUnits : null;
  return {
    buildingCost,
    buildingUnits,
    buildingPerUnit,
    infraPerUnit,
    infraShareOfHome: infraPerUnit !== null && buildingPerUnit !== null && infraPerUnit + buildingPerUnit > 0 ? infraPerUnit / (infraPerUnit + buildingPerUnit) : null,
  };
}

export function serializeProject(project) {
  return JSON.stringify(project, null, 2);
}

/** Stop spreadsheet apps from running a cell that starts with = + - or @. */
export function csvCell(v) {
  if (typeof v === "number") return Number.isFinite(v) ? String(v) : ""; // numbers (even negative) are safe
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const r2 = (n) => Math.round(n * 100) / 100;

export function estimateToCsv(project) {
  const e = computeEstimate(project);
  const flow = cashFlow(project, e);
  const rows = [];
  rows.push(["Infrastructure Estimator export"]);
  rows.push(["Project", project.name]);
  rows.push(["Note", "All unit costs and percentages are EXAMPLE assumptions edited by the user, not market data"]);
  rows.push([]);
  rows.push(["LINE ITEMS"]);
  rows.push(["Category", "Description", "Quantity", "Unit", "Unit cost", "Line total", "Phase"]);
  for (const i of project.items) {
    rows.push([CATEGORY_BY_ID[i.category].label, i.description, i.quantity, i.unit, i.unitCost, r2(lineTotal(i)), project.phases[phaseIndex(i, project.phases.length)].name]);
  }
  rows.push([]);
  rows.push(["SUMMARY"]);
  rows.push(["Direct construction cost", "", "", "", "", r2(e.direct)]);
  rows.push([`Contingency (${project.contingencyPercent}% of direct)`, "", "", "", "", r2(e.contingency)]);
  rows.push([`General conditions (${Number(project.generalConditionsPercent) || 0}% of direct)`, "", "", "", "", r2(e.generalConditions)]);
  rows.push([`Overhead and profit (${Number(project.overheadProfitPercent) || 0}% of direct)`, "", "", "", "", r2(e.overheadProfit)]);
  for (const s of e.softBreakdown) rows.push([`${s.name} (${s.percent}% of direct)`, "", "", "", "", r2(s.amount)]);
  rows.push(["Subtotal in today's dollars", "", "", "", "", r2(e.subtotal)]);
  rows.push([`Escalation (${project.escalationPercent}% per year to phase midpoints)`, "", "", "", "", r2(e.escalation)]);
  rows.push(["TOTAL PROJECT COST", "", "", "", "", r2(e.total)]);
  const dm = developmentMetrics(project, e);
  if (dm.perUnit !== null) rows.push([`Cost per dwelling unit (${project.params.dwellingUnits} DU)`, "", "", "", "", r2(dm.perUnit)]);
  if (dm.perAcre !== null) rows.push([`Cost per site acre (${project.params.siteAcres} ac)`, "", "", "", "", r2(dm.perAcre)]);
  if (dm.perStreetLF !== null) rows.push([`Cost per foot of street (${project.params.corridorLF} LF)`, "", "", "", "", r2(dm.perStreetLF)]);
  rows.push([]);
  rows.push(["PHASES"]);
  rows.push(["Phase", "Start month", "Months", "Direct", "Contingency", "General conditions", "Overhead and profit", "Soft costs", "Escalation", "Phase total"]);
  for (const p of e.phases) rows.push([p.name, p.startMonth + 1, p.durationMonths, r2(p.direct), r2(p.contingency), r2(p.generalConditions), r2(p.overheadProfit), r2(p.soft), r2(p.escalationAmount), r2(p.escalated)]);
  rows.push([]);
  rows.push(["CASH FLOW"]);
  rows.push(["Month", "Spend", "Cumulative"]);
  for (const m of flow) rows.push([m.month, r2(m.amount), r2(m.cumulative)]);
  rows.push([]);
  rows.push(["QUANTITY BASIS"]);
  rows.push(["Note", "Rules Generate line items would use for the current site quantities. Unit costs here are EXAMPLE placeholders, not market data. The line items above are the current schedule and can differ if you edited them."]);
  rows.push(["Item", "Quantity", "Unit", "Example unit cost", "Formula"]);
  for (const row of quantityTrace(projectTraceInput(project))) {
    rows.push([row.description, row.quantity, row.unit, row.unitCost, row.formula]);
  }
  return rows.map((r) => r.map(csvCell).join(",")).join("\n") + "\n";
}

export function formatMoney(n) {
  if (!Number.isFinite(n)) return "$0";
  return (n < 0 ? "-$" : "$") + Math.round(Math.abs(n)).toLocaleString("en-US");
}
export function formatCompact(n) {
  const a = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  // pick the unit after rounding, so 999,999 reads $1.0M rather than $1000K
  if (a >= 999.5e6) return `${sign}$${(a / 1e9).toFixed(1)}B`;
  if (a >= 999.5e3) return `${sign}$${(a / 1e6).toFixed(a >= 9.95e6 ? 0 : 1)}M`;
  if (a >= 999.5) return `${sign}$${Math.round(a / 1e3)}K`;
  return `${sign}$${Math.round(a)}`;
}
export function formatNumber(n, digits = 0) {
  if (!Number.isFinite(n)) return "0";
  return n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
