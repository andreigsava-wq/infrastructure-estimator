/**
 * Printable bid summary for an infrastructure estimate.
 * Pure: no DOM. Totals come from cost.js, so the page matches the on-screen estimate.
 * Every dollar figure is the user's current number or an EXAMPLE placeholder. Nothing here is a bid.
 */

import {
  CATEGORIES, WORK_BY_ID, basisMatchesItems, computeEstimate, developmentMetrics, formatMoney, formatNumber,
  lineTotal, phaseIndex, projectTraceInput, quantityTrace, siteCostContext,
} from "./cost.js";

export const BID_DISCLAIMER = "EXAMPLE unit costs and percentages. Not market data, a bid, or a quote. Replace them with your own numbers before you rely on this page.";

const BASIS_MATCH = "The schedule quantities and unit costs match Generate for the current site quantities.";
const BASIS_DRIFT = "The schedule differs from Generate (lines were edited, added, or not generated yet). The total uses the schedule, not the quantity basis.";

function moneyExact(n) {
  const v = Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
  const sign = v < 0 ? "-" : "";
  return `${sign}$${Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/**
 * Structured bid: schedule by trade, contingency, soft costs, escalation, development metrics, quantity rules.
 * Summary dollars match computeEstimate (escalation at each phase midpoint).
 */
export function bidSummary(project) {
  const estimate = computeEstimate(project);
  const metrics = developmentMetrics(project, estimate);
  const context = siteCostContext(project, estimate);
  const schedule = CATEGORIES.map((c) => {
    const lines = project.items.filter((i) => i.category === c.id).map((i) => ({
      description: i.description,
      quantity: Number(i.quantity) || 0,
      unit: i.unit,
      unitCost: Number(i.unitCost) || 0,
      total: lineTotal(i),
      phase: project.phases[phaseIndex(i, project.phases.length)].name,
    }));
    return { id: c.id, label: c.label, lines, subtotal: lines.reduce((n, l) => n + l.total, 0) };
  }).filter((s) => s.lines.length);
  const matches = basisMatchesItems(project);
  const params = project.params || {};
  return {
    name: project.name,
    disclaimer: BID_DISCLAIMER,
    schedule,
    direct: estimate.direct,
    contingency: estimate.contingency,
    contingencyPercent: Number(project.contingencyPercent) || 0,
    generalConditions: estimate.generalConditions,
    generalConditionsPercent: Number(project.generalConditionsPercent) || 0,
    overheadProfit: estimate.overheadProfit,
    overheadProfitPercent: Number(project.overheadProfitPercent) || 0,
    soft: estimate.softBreakdown,
    softTotal: estimate.soft,
    subtotal: estimate.subtotal,
    escalation: estimate.escalation,
    escalationPercent: Number(project.escalationPercent) || 0,
    total: estimate.total,
    metrics,
    dwellingUnits: Number(params.dwellingUnits) || 0,
    siteAcres: Number(params.siteAcres) || 0,
    corridorLF: Number(params.corridorLF) || 0,
    phases: estimate.phases,
    basis: quantityTrace(projectTraceInput(project)),
    workLabel: WORK_BY_ID[project.workType] ? WORK_BY_ID[project.workType].label : "",
    basisMatchesItems: matches,
    basisNote: matches ? BASIS_MATCH : BASIS_DRIFT,
    site: context,
    siteName: project.site && typeof project.site.name === "string" ? project.site.name : null,
  };
}

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function metricCell(label, value, detail) {
  const shown = value === null ? "n/a" : formatMoney(value);
  return `<div class="metric"><div class="k">${esc(label)}</div><div class="v">${esc(shown)}</div><div class="d">${esc(detail)}</div></div>`;
}

/**
 * One self-contained HTML document. No scripts, no images, no network requests.
 * Open the file and print it. Summary totals are rounded to the dollar, same as the app.
 * Line amounts keep cents.
 */
export function bidSummaryToHtml(project) {
  const b = bidSummary(project);
  const schedule = b.schedule.map((section) => {
    const body = section.lines.map((line) => `<tr>
      <td>${esc(line.description)}</td>
      <td class="num">${esc(formatNumber(line.quantity, Number.isInteger(line.quantity) ? 0 : 2))}</td>
      <td>${esc(line.unit)}</td>
      <td class="num">${esc(moneyExact(line.unitCost))}</td>
      <td class="num">${esc(moneyExact(line.total))}</td>
      <td>${esc(line.phase)}</td>
    </tr>`).join("");
    return `<section>
      <h2>${esc(section.label)}</h2>
      <table>
        <thead><tr><th>Description</th><th class="num">Quantity</th><th>Unit</th><th class="num">Unit cost</th><th class="num">Amount</th><th>Phase</th></tr></thead>
        <tbody>${body}</tbody>
        <tfoot><tr><td colspan="4">Subtotal, ${esc(section.label)}</td><td class="num">${esc(moneyExact(section.subtotal))}</td><td></td></tr></tfoot>
      </table>
    </section>`;
  }).join("");

  const softRows = b.soft.map((s) => `<tr><td>${esc(s.name)} (${esc(String(s.percent))}% of direct)</td><td class="num">${esc(formatMoney(s.amount))}</td></tr>`).join("");
  const phaseRows = b.phases.map((p) => `<tr>
    <td>${esc(p.name)}</td>
    <td class="num">${p.startMonth + 1}</td>
    <td class="num">${p.durationMonths}</td>
    <td class="num">${esc(formatMoney(p.direct))}</td>
    <td class="num">${esc(formatMoney(p.contingency))}</td>
    <td class="num">${esc(formatMoney(p.generalConditions))}</td>
    <td class="num">${esc(formatMoney(p.overheadProfit))}</td>
    <td class="num">${esc(formatMoney(p.soft))}</td>
    <td class="num">${esc(formatMoney(p.escalationAmount))}</td>
    <td class="num">${esc(formatMoney(p.escalated))}</td>
  </tr>`).join("");

  const basisRows = b.basis.map((row) => `<tr>
    <td>${esc(row.description)}</td>
    <td class="num">${esc(formatNumber(row.quantity, Number.isInteger(row.quantity) ? 0 : 2))}</td>
    <td>${esc(row.unit)}</td>
    <td class="num">${esc(moneyExact(row.unitCost))}</td>
    <td>${esc(row.formula)}</td>
  </tr>`).join("");

  const du = b.metrics.perUnit === null ? "n/a" : formatMoney(b.metrics.perUnit);
  const perAcre = b.metrics.perAcre === null ? "n/a" : formatMoney(b.metrics.perAcre);
  const perFt = b.metrics.perStreetLF === null ? "n/a" : formatMoney(b.metrics.perStreetLF);

  let siteBlock = "";
  if (b.site) {
    const share = b.site.infraShareOfHome === null ? "n/a" : `${(b.site.infraShareOfHome * 100).toFixed(1)}%`;
    siteBlock = `<section>
      <h2>Imported building cost</h2>
      <p class="note">Building costs come from the City Planner site${b.siteName ? ` (${esc(b.siteName)})` : ""} and are EXAMPLE figures from the building types on that site. They are not part of the infrastructure total above.</p>
      <table>
        <tbody>
          <tr><td>Building cost per dwelling unit</td><td class="num">${esc(b.site.buildingPerUnit === null ? "n/a" : formatMoney(b.site.buildingPerUnit))}</td></tr>
          <tr><td>Infrastructure per dwelling unit</td><td class="num">${esc(b.site.infraPerUnit === null ? "n/a" : formatMoney(b.site.infraPerUnit))}</td></tr>
          <tr><td>Infrastructure share of one home</td><td class="num">${esc(share)}</td></tr>
        </tbody>
      </table>
    </section>`;
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Bid summary — ${esc(b.name)}</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { margin: 0 auto; max-width: 820px; padding: 32px 28px 64px; color: #1a1714; background: #fff; font: 15px/1.45 "Segoe UI", system-ui, sans-serif; }
  header { border-top: 6px solid #8a3b1c; padding-top: 16px; }
  h1 { font-family: Georgia, "Times New Roman", serif; font-size: 1.8rem; font-weight: 600; letter-spacing: -0.02em; margin: 0 0 4px; }
  .sub { margin: 0; color: #5a544b; }
  .banner { margin: 18px 0; padding: 12px 14px; background: #f3e3d8; border-radius: 8px; }
  .banner strong { display: block; margin-bottom: 2px; }
  h2 { font-family: Georgia, "Times New Roman", serif; font-size: 1.15rem; margin: 28px 0 8px; }
  table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
  th, td { text-align: left; padding: 6px 8px; border-bottom: 1px solid #e4ddd0; vertical-align: top; }
  th { font-size: 0.75rem; letter-spacing: 0.04em; text-transform: uppercase; color: #5a544b; }
  td.num, th.num { text-align: right; white-space: nowrap; }
  tfoot td { font-weight: 650; border-bottom: 0; }
  .summary { width: min(440px, 100%); margin-left: auto; }
  .summary td:last-child, .summary th:last-child { text-align: right; white-space: nowrap; }
  .summary .grand td { font-size: 1.05rem; font-weight: 750; border-bottom: 0; border-top: 2px solid #1a1714; }
  .metrics { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .metric { border: 1px solid #e4ddd0; border-radius: 8px; padding: 10px; }
  .metric .k { font-size: 0.72rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: #8a8378; }
  .metric .v { font-size: 1.15rem; font-weight: 700; }
  .metric .d { color: #5a544b; font-size: 0.85rem; }
  .note { color: #5a544b; margin: 0 0 8px; }
  footer { margin-top: 28px; color: #8a8378; font-size: 0.85rem; }
  @media (max-width: 640px) { .metrics { grid-template-columns: 1fr; } body { padding: 20px 14px 40px; } }
  @media print { body { max-width: none; padding: 0; } h2, .metric, tr { break-inside: avoid; } }
</style>
</head>
<body>
<header>
  <h1>${esc(b.name)}</h1>
  <p class="sub">${b.workLabel ? `${esc(b.workLabel)}. ` : ""}Bid summary. Summary totals are rounded to the nearest dollar, the same way the estimator shows them. Line amounts keep cents. Unit costs are example placeholders.</p>
</header>
<div class="banner" role="note"><strong>These figures are examples until you replace them.</strong> ${esc(b.disclaimer)}</div>
<section>
  <h2>Development cost</h2>
  <div class="metrics">
    ${metricCell("Per dwelling unit", b.metrics.perUnit, `${formatNumber(b.dwellingUnits)} DU`)}
    ${metricCell("Per gross acre", b.metrics.perAcre, `${formatNumber(b.siteAcres, 1)} ac`)}
    ${metricCell("Per foot of street", b.metrics.perStreetLF, `${formatNumber(b.corridorLF)} ft`)}
  </div>
</section>
<section>
  <h2>Schedule</h2>
  ${schedule || `<p class="note">No line items yet.</p>`}
</section>
<section>
  <h2>Summary</h2>
  <table class="summary">
    <tbody>
      <tr><td>Direct construction</td><td>${esc(formatMoney(b.direct))}</td></tr>
      <tr><td>Contingency (${esc(String(b.contingencyPercent))}% of direct)</td><td>${esc(formatMoney(b.contingency))}</td></tr>
      <tr><td>General conditions (${esc(String(b.generalConditionsPercent))}% of direct)</td><td>${esc(formatMoney(b.generalConditions))}</td></tr>
      <tr><td>Overhead and profit (${esc(String(b.overheadProfitPercent))}% of direct)</td><td>${esc(formatMoney(b.overheadProfit))}</td></tr>
      ${softRows}
      <tr><td>Subtotal, today's dollars</td><td>${esc(formatMoney(b.subtotal))}</td></tr>
      <tr><td>Escalation (${esc(String(b.escalationPercent))}% per year to each phase midpoint)</td><td>${esc(formatMoney(b.escalation))}</td></tr>
      <tr class="grand"><td>Total project cost</td><td>${esc(formatMoney(b.total))}</td></tr>
    </tbody>
  </table>
  <p class="note">Per dwelling unit ${esc(du)}. Per acre ${esc(perAcre)}. Per foot of street ${esc(perFt)}. Escalation compounds yearly: (1 + rate) raised to midpoint months divided by 12, applied to direct plus contingency plus soft costs.</p>
</section>
<section>
  <h2>Phases</h2>
  <table>
    <thead><tr><th>Phase</th><th class="num">Start month</th><th class="num">Months</th><th class="num">Direct</th><th class="num">Contingency</th><th class="num">General conditions</th><th class="num">Overhead and profit</th><th class="num">Soft costs</th><th class="num">Escalation</th><th class="num">Phase total</th></tr></thead>
    <tbody>${phaseRows}</tbody>
  </table>
</section>
${siteBlock}
<section>
  <h2>Quantity basis</h2>
  <p class="note">${esc(b.basisNote)} The rules below are what Generate uses. Unit costs in this table are the EXAMPLE placeholders, even if the schedule above uses numbers you typed.</p>
  ${b.basis.length ? `<table>
    <thead><tr><th>Item</th><th class="num">Quantity</th><th>Unit</th><th class="num">Example unit cost</th><th>Rule</th></tr></thead>
    <tbody>${basisRows}</tbody>
  </table>` : `<p class="note">No quantities. Enter a street length and generate line items first.</p>`}
</section>
<footer>Infrastructure Estimator. Built in the browser. This file does not upload anything. Not a bid and not an engineer's estimate.</footer>
</body>
</html>
`;
}
