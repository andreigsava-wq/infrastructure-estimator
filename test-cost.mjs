import assert from "node:assert/strict";
import {
  CATEGORIES, EXAMPLE_UNIT_COSTS, EXAMPLE_RULES, WORK_TYPES, makeItem, generateItems, defaultParams, defaultProject, lineTotal,
  escalationFactor, computeEstimate, cashFlow, parseProject, serializeProject, csvCell, estimateToCsv,
  formatMoney, formatCompact, phaseIndex, developmentMetrics, parseSiteSummary, applySiteSummary, siteCostContext,
  quantityTrace, ratesFromItems, editedRateCount, basisMatchesItems, exampleProject,
} from "./cost.js";
import { BID_DISCLAIMER, bidSummary, bidSummaryToHtml } from "./bid.js";

let passed = 0;
for (const name of ["equal", "ok", "deepEqual", "throws"]) {
  const orig = assert[name].bind(assert);
  assert[name] = (...args) => {
    orig(...args);
    passed += 1;
  };
}

const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

// a tiny hand-checkable project: round numbers, two phases
function tiny() {
  return {
    version: 1,
    name: "tiny",
    contingencyPercent: 10,
    escalationPercent: 0,
    softCosts: [{ id: "a", name: "Design", percent: 10 }, { id: "b", name: "CM", percent: 5 }],
    phases: [
      { id: "p1", name: "One", startMonth: 0, durationMonths: 4 },
      { id: "p2", name: "Two", startMonth: 4, durationMonths: 2 },
    ],
    params: defaultParams(),
    items: [
      makeItem({ category: "road", description: "Paving", quantity: 100, unit: "SY", unitCost: 50, phase: 1 }), // 5,000
      makeItem({ category: "water", description: "Main", quantity: 10, unit: "LF", unitCost: 200, phase: 1 }), // 2,000
      makeItem({ category: "bridge", description: "Deck", quantity: 1, unit: "LS", unitCost: 3000, phase: 2 }), // 3,000
    ],
  };
}

assert.equal(lineTotal({ quantity: 12, unitCost: 2.5 }), 30);
assert.equal(lineTotal({ quantity: "x", unitCost: 5 }), 0);

// no escalation: totals are straight arithmetic
let e = computeEstimate(tiny());
assert.equal(e.direct, 10000);
assert.equal(e.contingency, 1000); // 10% of direct
assert.equal(e.soft, 1500); // (10% + 5%) of direct
assert.equal(e.subtotal, 12500);
assert.equal(e.escalation, 0);
assert.equal(e.total, 12500);
assert.equal(e.byCategory.road, 5000);
assert.equal(e.byCategory.water, 2000);
assert.equal(e.byCategory.bridge, 3000);
assert.equal(e.byCategory.sewer, 0);
assert.equal(e.phases[0].direct, 7000);
assert.equal(e.phases[1].direct, 3000);
close(e.softPercent, 15);
assert.equal(e.softBreakdown[0].amount, 1000);

// escalation: factor at the phase midpoint, compounding yearly
close(escalationFactor(5, 12), 1.05);
close(escalationFactor(4, 0), 1);
close(escalationFactor(0, 36), 1);
const esc = tiny();
esc.escalationPercent = 6;
e = computeEstimate(esc);
// phase 1 midpoint = month 2, phase 2 midpoint = month 5
close(e.phases[0].factor, Math.pow(1.06, 2 / 12));
close(e.phases[1].factor, Math.pow(1.06, 5 / 12));
close(e.phases[0].escalated, 7000 * 1.25 * Math.pow(1.06, 2 / 12), 1e-6);
close(e.total, e.subtotal + e.escalation);
assert.ok(e.escalation > 0);
assert.ok(e.phases[1].factor > e.phases[0].factor); // later phases cost more

// cash flow adds back to the total and spreads evenly within a phase
const flow = cashFlow(tiny());
assert.equal(flow.length, 6);
close(flow[0].amount, (7000 * 1.25) / 4);
close(flow[3].amount, (7000 * 1.25) / 4);
close(flow[4].amount, (3000 * 1.25) / 2);
close(flow[5].cumulative, 12500);
const flowEsc = cashFlow(esc);
close(flowEsc[flowEsc.length - 1].cumulative, computeEstimate(esc).total);
for (let i = 1; i < flowEsc.length; i += 1) assert.ok(flowEsc[i].cumulative >= flowEsc[i - 1].cumulative);

// phases with a gap leave zero-spend months
const gap = tiny();
gap.phases[1].startMonth = 8;
const gf = cashFlow(gap);
assert.equal(gf.length, 10);
assert.equal(gf[5].amount, 0);
close(gf[9].cumulative, 12500);

// items pointing at a deleted phase fall back to the last real phase
assert.equal(phaseIndex({ phase: 9 }, 2), 1);
assert.equal(phaseIndex({ phase: 0 }, 2), 0);
const orphan = tiny();
orphan.items[0].phase = 7;
assert.equal(computeEstimate(orphan).phases[1].direct, 8000);

// generated quantities
const g = generateItems({ ...defaultParams(), corridorLF: 900, waterMainLF: 900, sewerMainLF: 900, roadWidthFt: 36, sidewalkWidthFt: 5, intersections: 1, bridgeLengthFt: 0, bridgeWidthFt: 0 });
const q = (desc) => g.find((i) => i.description === desc);
assert.equal(q("Asphalt roadway, full depth").quantity, 3600); // 900 * 36 / 9
assert.equal(q("Curb and gutter").quantity, 1800);
assert.equal(q("Concrete sidewalk").quantity, 900 * 5 * 2);
assert.equal(q("ADA curb ramp").quantity, 4);
assert.equal(q("Fire hydrant assembly").quantity, 2); // ceil(900 / 500)
assert.equal(q("Sewer manhole").quantity, 4); // ceil(900 / 400) + 1
assert.equal(q("Water service connection").quantity, 18); // ceil(900 / 100) * 2 sides
assert.equal(g.find((i) => i.category === "bridge"), undefined);
const withBridge = generateItems({ ...defaultParams(), bridgeLengthFt: 200, bridgeWidthFt: 30 });
assert.equal(withBridge.find((i) => i.description === "Bridge deck and superstructure").quantity, 6000);
assert.equal(withBridge.find((i) => i.description === "Bridge pier").quantity, 2); // ceil(200 / 80) - 1
assert.equal(withBridge.find((i) => i.description === "Bridge railing").quantity, 400);
const oneSide = generateItems({ ...defaultParams(), sidewalkBothSides: false });
assert.equal(oneSide.find((i) => i.description === "Concrete sidewalk").quantity, 2000 * 5);
assert.deepEqual(generateItems({ corridorLF: 0 }), []); // nothing in, nothing out
assert.ok(generateItems({ corridorLF: -5, roadWidthFt: "abc" }).every((i) => i.quantity > 0));

// generated items use the labelled EXAMPLE unit costs
for (const item of g) {
  const ex = Object.values(EXAMPLE_UNIT_COSTS).find((u) => u.description === item.description);
  assert.equal(item.unitCost, ex.unitCost);
}
for (const item of g) assert.ok(CATEGORIES.some((c) => c.id === item.category));

// default project is internally consistent
const dp = defaultProject();
const de = computeEstimate(dp);
assert.ok(de.total > de.subtotal && de.subtotal > de.direct && de.direct > 0);
close(Object.values(de.byCategory).reduce((n, v) => n + v, 0), de.direct);
close(de.phases.reduce((n, p) => n + p.direct, 0), de.direct);
const dflow = cashFlow(dp, de);
close(dflow[dflow.length - 1].cumulative, de.total, 1e-4);
assert.equal(dflow.length, 16);

// save / load round trip and hostile input
const back = parseProject(serializeProject(dp));
assert.equal(back.items.length, dp.items.length);
close(computeEstimate(back).total, de.total);
assert.throws(() => parseProject("{}"));
assert.throws(() => parseProject("nope"));
const dirty = parseProject({
  name: 42,
  contingencyPercent: "lots",
  escalationPercent: 9999,
  phases: [{ name: "x", startMonth: -4, durationMonths: 0 }, null],
  softCosts: [{ name: "s", percent: 500 }],
  items: [{ category: "nope", description: "d", quantity: -5, unitCost: "abc", phase: 99 }, null, "str"],
});
assert.equal(dirty.name, "42");
assert.equal(dirty.contingencyPercent, 20);
assert.equal(dirty.escalationPercent, 50);
assert.equal(dirty.phases[0].startMonth, 0);
assert.equal(dirty.phases[0].durationMonths, 1);
assert.equal(dirty.softCosts[0].percent, 100);
assert.equal(dirty.items.length, 1);
assert.equal(dirty.items[0].category, "road");
assert.equal(dirty.items[0].quantity, 0);
assert.equal(dirty.items[0].unitCost, 0);
assert.ok(dirty.items[0].phase <= dirty.phases.length);
assert.equal(parseProject({ items: [] }).phases.length, 1);

// CSV
assert.equal(csvCell("=1+1"), "'=1+1");
assert.equal(csvCell("@cmd"), "'@cmd");
assert.equal(csvCell("a,b"), '"a,b"');
assert.equal(csvCell('x"y'), '"x""y"');
assert.equal(csvCell(5), "5");
assert.equal(csvCell(-3), "-3"); // was exported as '-3
assert.equal(csvCell(undefined), "");
const csv = estimateToCsv(tiny());
const lines = csv.trim().split("\n");
assert.equal(lines[0], "Infrastructure Estimator export");
assert.ok(csv.includes("EXAMPLE"));
assert.ok(csv.includes("Streets,Paving,100,SY,50,5000,One"));
assert.ok(csv.includes("TOTAL PROJECT COST,,,,,12500"));
assert.ok(csv.includes("\n1,2187.5,2187.5\n"));
const evil = tiny();
evil.items[0].description = "=HYPERLINK(\"http://x\")";
assert.ok(estimateToCsv(evil).includes("'=HYPERLINK"));
assert.ok(csv.endsWith("\n"));

// formatting
assert.equal(formatMoney(1234567.4), "$1,234,567");
assert.equal(formatMoney(-50), "-$50");
assert.equal(formatCompact(2_400_000), "$2.4M");
assert.equal(formatCompact(48_000_000), "$48M");
assert.equal(formatCompact(12_300), "$12K");
assert.equal(formatCompact(950), "$950");

// ---- review additions ----

// storm drain and street lights (new for site / subdivision work)
const sub = generateItems({ ...defaultParams(), corridorLF: 1000, waterMainLF: 1000, sewerMainLF: 1000, stormMainLF: 1000, inletSpacingFt: 300, lightSpacingFt: 150, manholeSpacingFt: 400 });
const qs = (desc) => sub.find((i) => i.description === desc)?.quantity;
assert.equal(qs("Storm drain pipe, 18 in, installed"), 1000);
assert.equal(qs("Storm drain manhole"), 4); // ceil(1000 / 400) + 1
assert.equal(qs("Storm drain inlet / catch basin"), 8); // ceil(1000 / 300) * 2 sides
assert.equal(qs("Street light (pole, fixture, conduit)"), 7); // ceil(1000 / 150)
const lotsGen = generateItems({ ...defaultParams(), lotsServed: 42 });
assert.equal(lotsGen.find((i) => i.description === "Water service connection").quantity, 42);
assert.equal(lotsGen.find((i) => i.description === "Sewer lateral").quantity, 42);
assert.equal(generateItems({ ...defaultParams(), stormMainLF: 0 }).some((i) => i.category === "storm"), false);
// blank inputs fall back instead of turning into zero (Number("") is 0)
assert.equal(generateItems({ ...defaultParams(), waterMainLF: "" }).find((i) => i.description === "Water main, 8 in, installed").quantity, 2000);

// development metrics
const dm = developmentMetrics(tiny());
assert.equal(dm.perUnit, 12500 / 150);
assert.equal(dm.perAcre, 12500 / 30);
assert.equal(dm.perStreetLF, 12500 / 2000);
assert.equal(dm.directPerStreetLF, 10000 / 2000);
const noUnits = tiny();
noUnits.params = { ...noUnits.params, dwellingUnits: 0, siteAcres: "", corridorLF: -1 };
const dz = developmentMetrics(noUnits);
assert.equal(dz.perUnit, null);
assert.equal(dz.perAcre, null);
assert.equal(dz.perStreetLF, null);
assert.ok(estimateToCsv(tiny()).includes("Cost per dwelling unit (150 DU)"));
assert.ok(!estimateToCsv(noUnits).includes("Cost per dwelling unit"));

// site summary import (schema urban-dev/site-summary v1)
const siteSum = {
  schema: "urban-dev/site-summary", version: 1, streetLengthFt: 16000, intersections: 4, dwellingUnits: 3406,
  grossAcres: 304.87, jobs: 3559, parkAcres: 21.12, buildingTypes: [{ name: "Fourplex", count: 10.5, units: 42, estimatedCost: 5000000 }],
};
const parsed = parseSiteSummary(JSON.stringify(siteSum));
assert.equal(parsed.streetLengthFt, 16000);
assert.equal(parsed.buildingTypes[0].name, "Fourplex");
const applied = applySiteSummary(defaultParams(), parsed);
assert.equal(applied.corridorLF, 16000);
assert.equal(applied.waterMainLF, 16000);
assert.equal(applied.sewerMainLF, 16000);
assert.equal(applied.stormMainLF, 16000);
assert.equal(applied.intersections, 4);
assert.equal(applied.dwellingUnits, 3406);
assert.equal(applied.siteAcres, 304.87);
assert.equal(applied.roadWidthFt, defaultParams().roadWidthFt);
// imported params drive generated items and per-unit cost
const fromSite = { ...defaultProject(), params: applied };
fromSite.items = generateItems(applied);
assert.equal(fromSite.items.find((i) => i.description === "Curb and gutter").quantity, 32000);
const fm = developmentMetrics(fromSite);
close(fm.perUnit, computeEstimate(fromSite).total / 3406);
assert.throws(() => parseSiteSummary({ schema: "something-else", version: 1 }));
assert.throws(() => parseSiteSummary(defaultProject()));
assert.throws(() => parseSiteSummary({ schema: "urban-dev/site-summary" })); // no version
assert.throws(() => parseSiteSummary({ schema: "urban-dev/site-summary", version: 2 })); // newer than supported
const junk = parseSiteSummary({ schema: "urban-dev/site-summary", version: 1, streetLengthFt: -5, intersections: "x", dwellingUnits: null, buildingTypes: [null, 3, { name: 7 }] });
assert.equal(junk.streetLengthFt, 0);
assert.equal(junk.intersections, 0);
assert.equal(junk.dwellingUnits, 0);
assert.equal(junk.buildingTypes.length, 1);
assert.equal(junk.buildingTypes[0].name, "7");
assert.equal(applySiteSummary(defaultParams(), { ...junk, streetLengthFt: 0 }).corridorLF, 2000); // no streets: keep yours

// old saved projects (no storm / lights / unit fields) load with the new defaults
const old = parseProject({ version: 1, items: [], params: { corridorLF: 900, bridgeLengthFt: 120 } });
assert.equal(old.params.corridorLF, 900);
assert.equal(old.params.stormMainLF, defaultParams().stormMainLF);
assert.equal(old.params.dwellingUnits, 150);
const np = parseProject({ items: [], params: { corridorLF: null, roadWidthFt: "", siteAcres: true } });
assert.equal(np.params.corridorLF, 2000);
assert.equal(np.params.roadWidthFt, 36);
assert.equal(np.params.siteAcres, 30);

// compact money labels pick the unit after rounding (was "$1000K")
assert.equal(formatCompact(999_999), "$1.0M");
assert.equal(formatCompact(999_400), "$999K");
assert.equal(formatCompact(9_990_000), "$10M");
assert.equal(formatCompact(999), "$999");
assert.equal(formatCompact(999.6), "$1K");
assert.equal(formatCompact(0), "$0");

// ---- imported site survives save / load, and horizontal vs vertical cost ----
{
  const proj = defaultProject();
  proj.site = { ...parseSiteSummary({
    schema: "urban-dev/site-summary", version: 1, grossAcres: 20, streetLengthFt: 3000, intersections: 2, dwellingUnits: 200,
    buildingTypes: [{ name: "Sample duplex", count: 100, units: 200, estimatedCost: 17160000 }],
  }), name: "Test site" };
  proj.params = applySiteSummary(proj.params, proj.site);
  const back = parseProject(serializeProject(proj));
  assert.equal(back.site.name, "Test site");
  assert.equal(back.site.buildingTypes[0].estimatedCost, 17160000);
  assert.equal(back.params.dwellingUnits, 200);
  const est = computeEstimate(back);
  const ctx = siteCostContext(back, est);
  assert.equal(ctx.buildingCost, 17160000);
  assert.equal(ctx.buildingPerUnit, 17160000 / 200);
  assert.ok(Math.abs(ctx.infraPerUnit - est.total / 200) < 1e-9);
  assert.ok(Math.abs(ctx.infraShareOfHome - (est.total / 200) / (est.total / 200 + 85800)) < 1e-12);
  back.params.dwellingUnits = 0;
  assert.equal(siteCostContext(back).infraShareOfHome, null);
  assert.equal(siteCostContext(defaultProject()), null);
  // a corrupted saved site is dropped instead of breaking the project
  assert.equal(parseProject({ ...JSON.parse(serializeProject(proj)), site: "junk" }).site, null);
  assert.equal(parseProject({ ...JSON.parse(serializeProject(proj)), site: { buildingTypes: "x", dwellingUnits: -5 } }).site.dwellingUnits, 0);
}

// quantity rules are explicit, and Generate is that trace with the EXAMPLE rates
{
  const trace = quantityTrace({ ...defaultParams(), corridorLF: 900, waterMainLF: 900, sewerMainLF: 900, roadWidthFt: 36, sidewalkWidthFt: 5, intersections: 1, bridgeLengthFt: 0, bridgeWidthFt: 0 });
  const rule = (key) => trace.find((r) => r.key === key);
  assert.equal(rule("pavement").quantity, 3600);
  assert.equal(rule("pavement").formula, "900 ft x 36 ft / 9 = 3600 SY");
  assert.equal(rule("pavement").unitCost, EXAMPLE_UNIT_COSTS.pavement.unitCost);
  assert.equal(rule("curb").formula, "900 ft x 2 sides = 1800 LF");
  assert.equal(rule("sidewalk").formula, "900 ft x 5 ft x 2 sides = 9000 SF");
  assert.equal(rule("ramp").formula, "1 intersection x 4 = 4");
  assert.equal(rule("hydrant").formula, "ceil(900 ft / 500 ft) = 2");
  assert.equal(rule("manhole").formula, "ceil(900 ft / 400 ft) + 1 = 4");
  assert.equal(rule("waterService").formula, "ceil(900 ft / 100 ft) x 2 sides = 18");
  assert.equal(rule("streetLight").formula, "ceil(900 ft / 150 ft) = 6");
  assert.equal(rule("stormPipe").quantity, 2000); // storm length was not overridden
  assert.equal(rule("inlet").formula, "ceil(2000 ft / 300 ft) x 2 sides = 14");
  assert.equal(trace.some((r) => r.key === "deck"), false);
  const items = generateItems({ ...defaultParams(), corridorLF: 900, waterMainLF: 900, sewerMainLF: 900, roadWidthFt: 36, sidewalkWidthFt: 5, intersections: 1, bridgeLengthFt: 0, bridgeWidthFt: 0 });
  assert.equal(items.length, trace.length);
  trace.forEach((row, i) => {
    assert.equal(items[i].description, row.description);
    assert.equal(items[i].quantity, row.quantity);
    assert.equal(items[i].unit, row.unit);
    assert.equal(items[i].unitCost, row.unitCost);
    assert.equal(items[i].category, row.category);
    assert.equal(items[i].phase, row.phase);
  });
  const odd = quantityTrace({ corridorLF: 100, roadWidthFt: 10, sidewalkWidthFt: 0, waterMainLF: 0, sewerMainLF: 0, stormMainLF: 0, intersections: 0 });
  assert.equal(odd.find((r) => r.key === "pavement").quantity, 111);
  assert.equal(odd.find((r) => r.key === "pavement").formula, "100 ft x 10 ft / 9 = 111.111 SY, rounded to 111");
  assert.equal(odd.some((r) => r.category === "water"), false);
  const bridge = quantityTrace({ ...defaultParams(), bridgeLengthFt: 200, bridgeWidthFt: 30 });
  assert.equal(bridge.find((r) => r.key === "deck").formula, "200 ft x 30 ft = 6000 SF");
  assert.equal(bridge.find((r) => r.key === "pier").formula, "ceil(200 ft / 80 ft) - 1 = 2");
  assert.equal(bridge.find((r) => r.key === "railing").formula, "200 ft x 2 sides = 400 LF");
  assert.equal(quantityTrace({ ...defaultParams(), bridgeLengthFt: 40, bridgeWidthFt: 20 }).some((r) => r.key === "pier"), false);
  assert.equal(quantityTrace({ ...defaultParams(), lotsServed: 42 }).find((r) => r.key === "lateral").formula, "42 lots served");
  assert.equal(quantityTrace({ ...defaultParams(), sidewalkBothSides: false }).find((r) => r.key === "sidewalk").formula, "2000 ft x 5 ft x 1 side = 10000 SF");
  assert.deepEqual(quantityTrace({ corridorLF: 0 }), []);
}

// edited unit costs survive another Generate; a bad override falls back to the example
{
  const items = generateItems(defaultParams());
  items.find((i) => i.description === "Asphalt roadway, full depth").unitCost = 110;
  const rates = ratesFromItems(items);
  assert.equal(rates.pavement.unitCost, 110);
  assert.equal(rates.base.unitCost, EXAMPLE_UNIT_COSTS.base.unitCost);
  assert.equal(editedRateCount(rates), 1);
  assert.equal(generateItems(defaultParams(), rates).find((i) => i.description === "Asphalt roadway, full depth").unitCost, 110);
  assert.equal(generateItems(defaultParams(), rates).find((i) => i.description === "Excavation and aggregate base").unitCost, 28);
  const custom = quantityTrace({ corridorLF: 90, roadWidthFt: 10, sidewalkWidthFt: 0, waterMainLF: 0, sewerMainLF: 0, stormMainLF: 0, intersections: 0 }, {
    pavement: { unitCost: 12.5, description: "Job asphalt" },
    base: { unitCost: -4 },
    curb: { unitCost: "nope" },
  });
  assert.equal(custom.find((r) => r.key === "pavement").unitCost, 12.5);
  assert.equal(custom.find((r) => r.key === "pavement").description, "Job asphalt");
  assert.equal(custom.find((r) => r.key === "base").unitCost, 28);
  assert.equal(custom.find((r) => r.key === "curb").unitCost, EXAMPLE_UNIT_COSTS.curb.unitCost);
  const renamed = generateItems(defaultParams());
  renamed.find((i) => i.description === "Asphalt roadway, full depth").description = "Renamed";
  renamed.find((i) => i.description === "Renamed").unitCost = 1;
  assert.equal(ratesFromItems(renamed).pavement.unitCost, EXAMPLE_UNIT_COSTS.pavement.unitCost);
}

// schedule matches the rules until someone edits a quantity
{
  const fresh = defaultProject();
  assert.equal(basisMatchesItems(fresh), true);
  fresh.items.find((i) => i.description === "Asphalt roadway, full depth").unitCost = 110;
  assert.equal(basisMatchesItems(fresh), true);
  fresh.items[0].quantity += 1;
  assert.equal(basisMatchesItems(fresh), false);
  assert.equal(basisMatchesItems(tiny()), false);
}

// printable bid summary: contingency, escalation, and the quantity basis, with example rates labeled
{
  const summary = bidSummary(tiny());
  assert.equal(summary.disclaimer, BID_DISCLAIMER);
  assert.equal(summary.direct, 10000);
  assert.equal(summary.contingency, 1000);
  assert.equal(summary.contingencyPercent, 10);
  assert.equal(summary.softTotal, 1500);
  assert.equal(summary.soft[0].amount, 1000);
  assert.equal(summary.escalation, 0);
  assert.equal(summary.escalationPercent, 0);
  assert.equal(summary.total, 12500);
  assert.equal(summary.schedule.find((s) => s.id === "road").subtotal, 5000);
  assert.equal(summary.schedule.find((s) => s.id === "sewer"), undefined);
  assert.equal(summary.schedule.reduce((n, s) => n + s.subtotal, 0), summary.direct);
  assert.equal(summary.basisMatchesItems, false);
  assert.ok(summary.basisNote.includes("differs"));
  assert.ok(summary.basis.some((row) => row.formula.includes("ft x")));
  const escBid = tiny();
  escBid.escalationPercent = 6;
  const priced = bidSummary(escBid);
  close(priced.total, computeEstimate(escBid).total);
  close(priced.escalation, computeEstimate(escBid).escalation);
  assert.ok(priced.escalation > 0);
  assert.equal(priced.phases[0].factor, computeEstimate(escBid).phases[0].factor);

  const html = bidSummaryToHtml(tiny());
  assert.ok(html.startsWith("<!DOCTYPE html>"));
  assert.ok(html.includes(BID_DISCLAIMER));
  assert.ok(html.includes("Contingency (10% of direct)"));
  assert.ok(html.includes("Escalation (0% per year to each phase midpoint)"));
  assert.ok(html.includes("Total project cost"));
  assert.ok(html.includes("$12,500"));
  assert.ok(html.includes("$5,000.00"));
  assert.ok(html.includes("<h2>Streets</h2>"));
  assert.ok(!html.includes("<h2>Sanitary sewer</h2>"));
  assert.ok(html.includes("Paving"));
  assert.ok(html.includes("EXAMPLE"));
  assert.equal(/<script/i.test(html), false);
  assert.equal(/<link\b/i.test(html), false);
  assert.equal(/\ssrc\s*=/i.test(html), false);
  assert.equal(/\shref\s*=/i.test(html), false);
  const evil = tiny();
  evil.name = `<script>alert("x")</script>`;
  evil.items[0].description = `<img src=x onerror=alert(1)>`;
  evil.phases[0].name = `</td><script>alert(1)</script>`;
  const safe = bidSummaryToHtml(evil);
  assert.equal(/<script/i.test(safe), false);
  assert.equal(/<img/i.test(safe), false);
  assert.ok(safe.includes("&lt;script&gt;"));
  assert.ok(safe.includes("&lt;img"));
  assert.ok(safe.includes("Not a bid"));

  const freshHtml = bidSummaryToHtml(defaultProject());
  assert.ok(freshHtml.includes("match Generate"));
  const empty = defaultProject();
  empty.items = [];
  assert.ok(bidSummaryToHtml(empty).includes("No line items yet."));
  assert.equal(bidSummary(empty).total, 0);

  const withSite = defaultProject();
  withSite.site = {
    ...parseSiteSummary({
      schema: "urban-dev/site-summary", version: 1, grossAcres: 20, streetLengthFt: 3000, intersections: 2, dwellingUnits: 200,
      buildingTypes: [{ name: "Sample duplex", count: 100, units: 200, estimatedCost: 17160000 }],
    }),
    name: "Test site",
  };
  const siteHtml = bidSummaryToHtml(withSite);
  assert.ok(siteHtml.includes("Test site"));
  assert.ok(siteHtml.includes("Infrastructure share of one home"));
  assert.ok(siteHtml.includes("not part of the infrastructure total"));
}

// CSV carries the same quantity basis, and a comma in a formula stays inside one cell
{
  const csvBasis = estimateToCsv(defaultProject());
  assert.ok(csvBasis.includes("QUANTITY BASIS"));
  assert.ok(csvBasis.includes("EXAMPLE placeholders"));
  assert.ok(csvBasis.includes("2000 ft x 36 ft / 9 = 8000 SY"));
  const oddProject = defaultProject();
  oddProject.params = { ...oddProject.params, corridorLF: 100, roadWidthFt: 10, waterMainLF: 0, sewerMainLF: 0, stormMainLF: 0, sidewalkWidthFt: 0, intersections: 0, bridgeLengthFt: 0, bridgeWidthFt: 0 };
  oddProject.items = [];
  const oddCsv = estimateToCsv(oddProject);
  assert.ok(oddCsv.includes('"100 ft x 10 ft / 9 = 111.111 SY, rounded to 111"'));
  assert.ok(oddCsv.includes("TOTAL PROJECT COST,,,,,0"));
}

// general conditions and overhead are percents of direct, and absent fields stay at zero
{
  assert.equal(computeEstimate(tiny()).total, 12500);
  assert.equal(computeEstimate(tiny()).generalConditions, 0);
  assert.equal(computeEstimate(tiny()).overheadProfit, 0);
  const marked = tiny();
  marked.generalConditionsPercent = 10;
  marked.overheadProfitPercent = 5;
  const em = computeEstimate(marked);
  assert.equal(em.generalConditions, 1000);
  assert.equal(em.overheadProfit, 500);
  assert.equal(em.subtotal, 14000);
  assert.equal(em.total, 14000);
  assert.ok(estimateToCsv(marked).includes("General conditions (10% of direct)"));
  assert.ok(estimateToCsv(marked).includes("Overhead and profit (5% of direct)"));
  assert.ok(bidSummaryToHtml(marked).includes("General conditions (10% of direct)"));
  assert.ok(bidSummaryToHtml(marked).includes("Overhead and profit (5% of direct)"));
  assert.equal(defaultProject().generalConditionsPercent, 8);
  assert.equal(defaultProject().overheadProfitPercent, 10);
}

// category takeoffs: short quantity rules and totals. The street takeoff is unchanged.
{
  const siteKeys = quantityTrace(defaultParams()).map((r) => r.key);
  assert.deepEqual(siteKeys, ["waterMain", "valve", "hydrant", "waterService", "sewerMain", "manhole", "lateral", "stormPipe", "stormManhole", "inlet", "base", "pavement", "curb", "sidewalk", "ramp", "streetLight"]);
  assert.equal(quantityTrace({ ...defaultParams(), buildingGfaSf: 9000, workType: "site" }).some((r) => r.category === "building"), false);

  function priced(workType, extra = {}) {
    const input = { ...exampleProject(workType).params, workType, buildingUse: extra.buildingUse || "residential", pavement: extra.pavement || "asphalt", ...extra.params };
    const items = generateItems(input);
    const direct = items.reduce((n, i) => n + lineTotal(i), 0);
    const project = {
      contingencyPercent: 0, generalConditionsPercent: 0, overheadProfitPercent: 0, escalationPercent: 0, softCosts: [],
      phases: [{ id: "p", name: "Construction", startMonth: 0, durationMonths: 1 }],
      params: input, items, workType, buildingUse: input.buildingUse, pavement: input.pavement,
    };
    const estimate = computeEstimate(project);
    assert.equal(estimate.direct, direct);
    assert.equal(estimate.total, direct);
    assert.ok(direct > 0);
    for (const item of items) {
      const ex = Object.values(EXAMPLE_UNIT_COSTS).find((u) => u.description === item.description);
      assert.equal(item.unitCost, ex.unitCost);
      assert.ok(CATEGORIES.some((c) => c.id === item.category));
    }
    return items;
  }
  const qty = (items, desc) => items.find((i) => i.description === desc).quantity;

  const road = priced("road");
  assert.equal(qty(road, "Earthwork"), 2000);
  assert.equal(qty(road, "Excavation and aggregate base"), 4000);
  assert.equal(qty(road, "Asphalt roadway, full depth"), 4000);
  assert.equal(qty(road, "Curb and gutter"), 2000);
  assert.equal(qty(road, "Concrete sidewalk"), 10000);
  assert.equal(qty(road, "Pavement striping"), 2000);
  assert.equal(qty(road, "Traffic signal"), 1);
  assert.equal(qty(road, "Street light (pole, fixture, conduit)"), Math.ceil(1000 / EXAMPLE_RULES.lightSpacingFt));
  assert.equal(qty(road, "Storm drain pipe, 18 in, installed"), 1000);
  assert.equal(road.some((i) => i.description === "Water main, 8 in, installed"), false);
  assert.equal(quantityTrace({ workType: "road", corridorLF: 1000, roadWidthFt: 36 }).find((r) => r.key === "earthwork").formula, "1000 ft x 36 ft x 1.5 ft / 27 = 2000 CY");
  const concrete = priced("road", { pavement: "concrete" });
  assert.equal(concrete.some((i) => i.description === "Concrete pavement"), true);
  assert.equal(concrete.some((i) => i.description === "Asphalt roadway, full depth"), false);
  assert.deepEqual(quantityTrace({ workType: "road", corridorLF: 0, roadWidthFt: 36 }), []);

  const bridge = priced("bridge");
  assert.equal(qty(bridge, "Bridge piles"), 18);
  assert.equal(qty(bridge, "Bridge abutment"), 2);
  assert.equal(qty(bridge, "Bridge pier"), 1);
  assert.equal(qty(bridge, "Bridge girders"), 640);
  assert.equal(qty(bridge, "Bridge deck and superstructure"), 4800);
  assert.equal(qty(bridge, "Bridge barrier"), 320);
  assert.equal(qty(bridge, "Bridge bearing"), 12);
  assert.equal(qty(bridge, "Bridge joint"), 60);
  assert.equal(qty(bridge, "Approach slab"), 2);
  assert.equal(quantityTrace({ workType: "bridge", bridgeLengthFt: 40, bridgeWidthFt: 20 }).some((r) => r.key === "pier"), false);
  assert.equal(quantityTrace({ workType: "bridge", bridgeLengthFt: 40, bridgeWidthFt: 20 }).find((r) => r.key === "piles").quantity, 12);
  assert.deepEqual(quantityTrace({ workType: "bridge", bridgeLengthFt: 0, bridgeWidthFt: 30 }), []);

  const house = priced("building");
  assert.equal(qty(house, "Site work, residential"), 20000);
  assert.equal(qty(house, "Foundation, residential"), 10000);
  assert.equal(qty(house, "Structure, residential"), 20000);
  assert.equal(qty(house, "Envelope, residential"), 8000);
  assert.equal(qty(house, "Interior framing and drywall, residential"), 20000);
  assert.equal(qty(house, "MEP, residential"), 20000);
  assert.equal(qty(house, "Finishes, residential"), 20000);
  assert.equal(quantityTrace({ workType: "building", buildingGfaSf: 20000, buildingFloors: 2 }).find((r) => r.key === "resEnvelope").formula, "4 x sqrt(10000 SF) x 10 ft x 2 floors = 8000 SF");
  const office = priced("building", { buildingUse: "office" });
  assert.equal(qty(office, "Structure, office"), 20000);
  assert.equal(office.find((i) => i.description === "Structure, office").unitCost, EXAMPLE_UNIT_COSTS.offStructure.unitCost);
  assert.ok(office.find((i) => i.description === "Structure, office").unitCost !== house.find((i) => i.description === "Structure, residential").unitCost);
  const mixed = priced("building", { buildingUse: "mixed" });
  assert.equal(mixed.find((i) => i.description === "Structure, mixed-use").unitCost, EXAMPLE_UNIT_COSTS.mixStructure.unitCost);
  assert.deepEqual(quantityTrace({ workType: "building", buildingGfaSf: 0, buildingFloors: 2 }), []);

  const retail = priced("retail");
  assert.equal(qty(retail, "Storefront glazing"), 400);
  assert.equal(qty(retail, "Tenant improvements"), 5000);
  assert.equal(qty(retail, "Parking lot"), 1000);
  assert.equal(qty(retail, "Loading dock"), 1);
  assert.equal(quantityTrace({ workType: "retail", parkingStalls: 30 }).find((r) => r.key === "parking").formula, "30 stalls x 300 SF / 9 = 1000 SY");
  assert.deepEqual(quantityTrace({ workType: "retail" }), []);

  const transit = priced("transit");
  assert.equal(qty(transit, "Station box excavation"), 3000);
  assert.equal(qty(transit, "Transit tunnel"), 500);
  assert.equal(qty(transit, "Track"), 1000);
  assert.equal(qty(transit, "Platform"), 1080);
  assert.equal(qty(transit, "Stairs"), 2);
  assert.equal(qty(transit, "Escalator"), 2);
  assert.equal(qty(transit, "Elevator"), 1);
  assert.equal(qty(transit, "Ventilation"), 1);
  assert.equal(qty(transit, "Transit systems"), 1);
  assert.equal(quantityTrace({ workType: "transit", stationLengthFt: 90 }).find((r) => r.key === "stationExcavation").formula, "90 ft x 30 ft x 30 ft / 27 = 3000 CY");
  assert.equal(quantityTrace({ workType: "transit", tunnelLengthFt: 500 }).some((r) => r.key === "stairs"), false);
  assert.deepEqual(quantityTrace({ workType: "transit" }), []);

  const utility = priced("utility");
  assert.equal(utility.length, 6);
  assert.equal(qty(utility, "Water main, 8 in, installed"), 1000);
  assert.equal(qty(utility, "Sewer main, 8 in, installed"), 1000);
  assert.equal(qty(utility, "Storm drain pipe, 18 in, installed"), 1000);
  assert.equal(qty(utility, "Power trench"), 1000);
  assert.equal(qty(utility, "Telecom trench"), 1000);
  assert.equal(qty(utility, "Gas trench"), 1000);
  assert.equal(utility.some((i) => i.description === "Fire hydrant assembly"), false);
  assert.deepEqual(quantityTrace({ workType: "utility", corridorLF: 0 }), []);

  for (const type of ["road", "bridge", "building", "retail", "transit", "utility"]) {
    const sample = exampleProject(type);
    assert.equal(basisMatchesItems(sample), true);
    assert.equal(sample.items.length > 0, true);
    const back = parseProject(serializeProject(sample));
    assert.equal(back.workType, type);
    assert.equal(basisMatchesItems(back), true);
    close(computeEstimate(back).total, computeEstimate(sample).total);
    assert.ok(bidSummaryToHtml(sample).includes("EXAMPLE"));
    assert.ok(bidSummaryToHtml(sample).includes(WORK_TYPES.find((w) => w.id === type).label));
  }
  assert.equal(parseProject({ items: [], workType: "nope", generalConditionsPercent: 999 }).workType, "site");
  assert.equal(parseProject({ items: [], workType: "nope", generalConditionsPercent: 999 }).generalConditionsPercent, 100);
  assert.equal(WORK_TYPES.map((w) => w.id).join(), "road,bridge,building,retail,transit,utility");
  for (const w of WORK_TYPES) assert.ok(w.alt.length > 10 && w.image.endsWith(".jpg"));
}

console.log(`All cost tests passed (${passed}).`);
