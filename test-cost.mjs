import assert from "node:assert/strict";
import {
  CATEGORIES, EXAMPLE_UNIT_COSTS, makeItem, generateItems, defaultParams, defaultProject, lineTotal,
  escalationFactor, computeEstimate, cashFlow, parseProject, serializeProject, csvCell, estimateToCsv,
  formatMoney, formatCompact, phaseIndex,
} from "./cost.js";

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
close(de.byCategory.road + de.byCategory.water + de.byCategory.sewer + de.byCategory.sidewalk + de.byCategory.bridge, de.direct);
close(de.phases.reduce((n, p) => n + p.direct, 0), de.direct);
const dflow = cashFlow(dp, de);
close(dflow[dflow.length - 1].cumulative, de.total, 1e-4);
assert.equal(dflow.length, 19);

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
const csv = estimateToCsv(tiny());
const lines = csv.trim().split("\n");
assert.equal(lines[0], "Infrastructure Estimator export");
assert.ok(csv.includes("EXAMPLE"));
assert.ok(csv.includes("Road,Paving,100,SY,50,5000,One"));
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

console.log("All cost tests passed.");
