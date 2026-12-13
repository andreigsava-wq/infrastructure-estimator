import {
  CATEGORIES, CATEGORY_BY_ID, MAX_ITEMS, MAX_MONTHS, MAX_PHASES, UNITS, WORK_BY_ID, WORK_TYPES, cashFlow, computeEstimate, defaultPhases, defaultProject,
  estimateToCsv, exampleProject, formatCompact, formatMoney, formatNumber, generateItems, lineTotal, makeItem, newId, parseProject,
  serializeProject, developmentMetrics, parseSiteSummary, applySiteSummary, siteCostContext,
  ratesFromItems, editedRateCount,
} from "./cost.js";
import { bidSummaryToHtml } from "./bid.js";

const STORAGE_KEY = "infrastructure-estimator:v1";
const $ = (sel) => document.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

let project = loadSaved() || exampleProject("road");
let saveTimer = 0;

function loadSaved() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? parseProject(raw) : null;
  } catch {
    return null;
  }
}
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(STORAGE_KEY, serializeProject(project));
    } catch {
      /* storage full or blocked: export still works */
    }
  }, 150);
}

// ---------- site quantities ----------
const PARAM_FIELDS = [
  ["corridorLF", "Street length", "ft", 10],
  ["roadWidthFt", "Pavement width", "ft", 1],
  ["sidewalkWidthFt", "Sidewalk width", "ft", 0.5],
  ["intersections", "Intersections", "", 1],
  ["waterMainLF", "Water main length", "ft", 10],
  ["sewerMainLF", "Sanitary sewer length", "ft", 10],
  ["stormMainLF", "Storm drain length", "ft", 10],
  ["hydrantSpacingFt", "Hydrant spacing", "ft", 10],
  ["valveSpacingFt", "Valve spacing", "ft", 10],
  ["manholeSpacingFt", "Manhole spacing", "ft", 10],
  ["inletSpacingFt", "Storm inlet spacing", "ft", 10],
  ["lightSpacingFt", "Street light spacing", "ft", 10],
  ["lotsServed", "Lots served (0 = by spacing)", "", 1],
  ["serviceSpacingFt", "Service spacing", "ft", 10],
  ["dwellingUnits", "Dwelling units", "DU", 1],
  ["siteAcres", "Site area", "ac", 0.1],
  ["bridgeLengthFt", "Bridge / culvert length", "ft", 5],
  ["bridgeWidthFt", "Bridge / culvert width", "ft", 1],
];

const SHORT_FIELDS = {
  road: [
    ["corridorLF", "Length", "ft", 10],
    ["roadWidthFt", "Width", "ft", 1],
  ],
  bridge: [
    ["bridgeLengthFt", "Length", "ft", 5],
    ["bridgeWidthFt", "Width", "ft", 1],
  ],
  building: [
    ["buildingGfaSf", "Gross floor area", "sf", 100],
    ["buildingFloors", "Floors", "", 1],
  ],
  retail: [
    ["shopAreaSf", "Shop area", "sf", 100],
    ["storefrontSf", "Storefront", "sf", 10],
    ["parkingStalls", "Parking stalls", "", 1],
    ["dockCount", "Loading docks", "", 1],
  ],
  transit: [
    ["tunnelLengthFt", "Tunnel length", "ft", 10],
    ["stationLengthFt", "Station length", "ft", 10],
  ],
  utility: [["corridorLF", "Trench length", "ft", 10]],
};

function currentFields() {
  return SHORT_FIELDS[project.workType] || PARAM_FIELDS;
}
function choiceSeg(choice, label, options, current) {
  return `<div class="seg" role="radiogroup" aria-label="${label}">${options
    .map(([value, text]) => `<button type="button" data-choice="${choice}" data-value="${value}" aria-pressed="${value === current}">${text}</button>`)
    .join("")}</div>`;
}
function renderParams() {
  const fields = currentFields();
  const site = !SHORT_FIELDS[project.workType];
  let extra = "";
  if (project.workType === "road") extra = choiceSeg("pavement", "Pavement", [["asphalt", "Asphalt"], ["concrete", "Concrete"]], project.pavement || "asphalt");
  if (project.workType === "building") extra = choiceSeg("buildingUse", "Building use", [["residential", "Residential"], ["office", "Office"], ["mixed", "Mixed-use"]], project.buildingUse || "residential");
  $("#params").innerHTML =
    fields
      .map(
        ([key, label, suffix, step]) =>
          `<div class="field"><label for="p-${key}">${label}</label><div class="field-control"><input id="p-${key}" data-param="${key}" type="number" inputmode="decimal" min="0" step="${step}">${suffix ? `<span class="suffix">${suffix}</span>` : ""}</div></div>`,
      )
      .join("") +
    (site ? `<label class="check"><input type="checkbox" id="p-sidewalkBothSides" data-param="sidewalkBothSides"> Sidewalk on both sides</label>` : "") +
    extra;
}
function onParamInput(e) {
  const input = e.target.closest("[data-param]");
  if (!input) return;
  const key = input.dataset.param;
  if (key === "sidewalkBothSides") {
    project.params[key] = input.checked;
  } else {
    const n = Number(input.value);
    const ok = input.value !== "" && Number.isFinite(n) && n >= 0;
    input.parentElement.classList.toggle("invalid", !ok);
    input.classList.toggle("invalid", !ok);
    if (!ok) return;
    const old = project.params[key];
    project.params[key] = n;
    recalc();
    if (key === "corridorLF" && !SHORT_FIELDS[project.workType]) {
      for (const k of ["waterMainLF", "sewerMainLF", "stormMainLF"]) {
        if (project.params[k] === old) {
          project.params[k] = n;
          const el = $(`#p-${k}`);
          if (el) el.value = n;
        }
      }
    }
  }
  save();
}
function onParamChoice(e) {
  const btn = e.target.closest("[data-choice]");
  if (!btn || project[btn.dataset.choice] === btn.dataset.value) return;
  project[btn.dataset.choice] = btn.dataset.value;
  const generated = generatedFromParams();
  project.items = generated.items;
  renderParams();
  syncParams();
  renderItems();
  recalc();
}
function syncParams() {
  for (const [key] of currentFields()) {
    const el = $(`#p-${key}`);
    if (el) el.value = project.params[key];
  }
  const sw = $("#p-sidewalkBothSides");
  if (sw) sw.checked = !!project.params.sidewalkBothSides;
}
function renderWorkTypes() {
  $("#work-types").innerHTML = WORK_TYPES.map((w) => {
    const on = w.id === project.workType;
    return `<button type="button" class="tool" role="radio" aria-checked="${on}" aria-pressed="${on}" data-work="${w.id}">${w.label}</button>`;
  }).join("");
}
function renderCutaway() {
  const w = WORK_BY_ID[project.workType];
  const fig = $("#cutaway");
  if (!w) {
    fig.hidden = true;
    return;
  }
  fig.hidden = false;
  const img = $("#cutaway-img");
  if (img.getAttribute("src") !== w.image) img.src = w.image;
  img.alt = w.alt;
}
function selectWork(id) {
  if (!WORK_BY_ID[id] || id === project.workType) return;
  if (project.items.length && !confirm("Replace line items with the example for this category?")) {
    renderWorkTypes();
    return;
  }
  const keep = {
    contingencyPercent: project.contingencyPercent,
    generalConditionsPercent: project.generalConditionsPercent,
    overheadProfitPercent: project.overheadProfitPercent,
    escalationPercent: project.escalationPercent,
    softCosts: project.softCosts,
  };
  project = { ...exampleProject(id), ...keep };
  syncAll();
}

function traceArgs() {
  return { ...project.params, workType: project.workType, buildingUse: project.buildingUse, pavement: project.pavement };
}
function generatedFromParams() {
  const rates = ratesFromItems(project.items);
  const items = generateItems(traceArgs(), rates).map((i) => ({ ...i, phase: Math.min(i.phase, project.phases.length) }));
  const rateNote = editedRateCount(rates)
    ? " Unit costs you already edited were kept. Other lines still use the example rates."
    : " Example unit costs.";
  return { items, rateNote };
}
function applyGenerated(replace) {
  const generated = generatedFromParams();
  if (!generated.items.length) {
    flash("Nothing to generate. Enter the quantities first.");
    return;
  }
  if (replace && project.items.length && !confirm("Replace all current line items with generated ones? Unit costs you already edited are kept.")) return;
  const next = replace ? generated.items : project.items.concat(generated.items);
  if (next.length > MAX_ITEMS) {
    flash(`Limit is ${MAX_ITEMS} line items.`);
    return;
  }
  project.items = next;
  renderItems();
  recalc();
  flash(`${replace ? "Generated" : "Added"} ${generated.items.length} line items.${generated.rateNote}`);
}
$("#generate").addEventListener("click", () => applyGenerated(true));
$("#import-site").addEventListener("click", () => $("#site-file").click());
$("#site-file").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    if (file.size > 500_000) throw new Error("That file is too large to be a site summary.");
    const site = parseSiteSummary(await file.text());
    if (!(site.streetLengthFt > 0)) throw new Error("The site summary has no streets. Paint street squares in the City Planner first.");
    if (project.items.length && !confirm("Replace the street and utility quantities and line items with ones from this site? Unit costs you already edited are kept.")) return;
    site.name = file.name.replace(/\.json$/i, "");
    project.site = site;
    project.workType = "site";
    project.phases = defaultPhases();
    project.params = applySiteSummary(project.params, site);
    const generated = generatedFromParams();
    project.items = generated.items;
    syncAll();
    const types = site.buildingTypes.length ? ` Building types: ${site.buildingTypes.map((b) => b.name).join(", ")}.` : "";
    $("#site-status").textContent = `Imported ${formatNumber(site.streetLengthFt)} ft of street, ${formatNumber(site.dwellingUnits)} DU on ${formatNumber(site.grossAcres, 1)} ac and generated ${project.items.length} line items.${generated.rateNote}${types}`;
  } catch (err) {
    $("#site-status").textContent = `Could not import: ${err.message}`;
  }
});
$("#append").addEventListener("click", () => applyGenerated(false));

let flashTimer = 0;
function flash(msg) {
  const el = $("#chart-sub");
  el.textContent = msg;
  clearTimeout(flashTimer);
  flashTimer = setTimeout(() => (el.textContent = ""), 5000);
}

// ---------- line items ----------
function phaseOptions(selected) {
  return project.phases
    .map((p, i) => `<option value="${i + 1}"${i + 1 === selected ? " selected" : ""}>${i + 1}. ${esc(p.name)}</option>`)
    .join("");
}

function renderItems() {
  const el = $("#items");
  if (!project.items.length) {
    el.innerHTML = '<p class="hint" style="margin:0">No line items yet. Generate them from the site quantities, or add one by hand.</p>';
    return;
  }
  el.innerHTML = project.items
    .map((it) => {
      const cat = CATEGORY_BY_ID[it.category];
      const id = it.id;
      return `<div class="item" data-id="${esc(id)}" style="--cat:${cat.color}">
  <div class="item-top">
    <div class="field"><label for="d-${esc(id)}">Description</label><input id="d-${esc(id)}" data-f="description" type="text" maxlength="100" value="${esc(it.description)}"></div>
    <div class="field cat"><label for="c-${esc(id)}">Type</label><select id="c-${esc(id)}" data-f="category">${CATEGORIES.map((c) => `<option value="${c.id}"${c.id === it.category ? " selected" : ""}>${c.label}</option>`).join("")}</select></div>
    <button type="button" class="icon-btn" data-act="del" aria-label="Delete ${esc(it.description)}" title="Delete line item">×</button>
  </div>
  <div class="item-nums">
    <div class="field"><label for="q-${esc(id)}">Quantity</label><div class="field-control"><input id="q-${esc(id)}" data-f="quantity" type="number" inputmode="decimal" min="0" step="any" value="${it.quantity}"></div></div>
    <div class="field"><label for="u-${esc(id)}">Unit</label><select id="u-${esc(id)}" data-f="unit">${(UNITS.includes(it.unit) ? UNITS : [...UNITS, it.unit]).map((u) => `<option${u === it.unit ? " selected" : ""}>${esc(u)}</option>`).join("")}</select></div>
    <div class="field"><label for="k-${esc(id)}">Unit cost (example)</label><div class="field-control"><span class="prefix">$</span><input id="k-${esc(id)}" data-f="unitCost" type="number" inputmode="decimal" min="0" step="any" value="${it.unitCost}"></div></div>
    <div class="field"><label for="f-${esc(id)}">Phase</label><select id="f-${esc(id)}" data-f="phase">${phaseOptions(Math.min(it.phase, project.phases.length))}</select></div>
    <div class="total"><span class="lab">Line total</span><output data-out="total">${formatMoney(lineTotal(it))}</output></div>
  </div>
</div>`;
    })
    .join("");
}

$("#items").addEventListener("input", (e) => handleItemEdit(e));
$("#items").addEventListener("change", (e) => handleItemEdit(e));
function handleItemEdit(e) {
  const input = e.target.closest("[data-f]");
  if (!input) return;
  const row = input.closest(".item");
  const item = project.items.find((i) => i.id === row.dataset.id);
  if (!item) return;
  const f = input.dataset.f;
  if (f === "quantity" || f === "unitCost") {
    const n = Number(input.value);
    const ok = input.value !== "" && Number.isFinite(n) && n >= 0;
    input.classList.toggle("invalid", !ok);
    if (!ok) return;
    item[f] = n;
  } else if (f === "phase") {
    item.phase = Number(input.value) || 1;
  } else if (f === "category") {
    item.category = input.value;
    row.style.setProperty("--cat", CATEGORY_BY_ID[item.category].color);
  } else {
    item[f] = input.value.slice(0, 100);
  }
  row.querySelector('[data-out="total"]').textContent = formatMoney(lineTotal(item));
  recalc();
}
$("#items").addEventListener("click", (e) => {
  const btn = e.target.closest('[data-act="del"]');
  if (!btn) return;
  const id = btn.closest(".item").dataset.id;
  project.items = project.items.filter((i) => i.id !== id);
  renderItems();
  recalc();
});
$("#add-item").addEventListener("click", () => {
  if (project.items.length >= MAX_ITEMS) return flash(`Limit is ${MAX_ITEMS} line items.`);
  project.items.push(makeItem({ category: "road", description: "New line item", quantity: 1, unit: "EA", unitCost: 0, phase: 1 }));
  renderItems();
  recalc();
  const last = $("#items").lastElementChild;
  const input = last && last.querySelector('[data-f="description"]');
  if (input) {
    input.focus();
    input.select();
  }
});

// ---------- phases ----------
function renderPhases() {
  const el = $("#phases");
  el.innerHTML = project.phases
    .map(
      (p, i) => `<div class="phase-row" data-id="${esc(p.id)}">
  <div class="field name"><label for="pn-${i}">Phase ${i + 1} name</label><input id="pn-${i}" data-pf="name" type="text" maxlength="60" value="${esc(p.name)}"></div>
  <div class="field"><label for="ps-${i}">Start month</label><div class="field-control"><input id="ps-${i}" data-pf="start" type="number" inputmode="numeric" min="1" max="${MAX_MONTHS}" step="1" value="${p.startMonth + 1}"></div></div>
  <div class="field"><label for="pd-${i}">Months</label><div class="field-control"><input id="pd-${i}" data-pf="duration" type="number" inputmode="numeric" min="1" max="${MAX_MONTHS}" step="1" value="${p.durationMonths}"></div></div>
  <button type="button" class="icon-btn" data-act="del-phase" aria-label="Delete phase ${i + 1}" title="Delete phase"${project.phases.length <= 1 ? " disabled" : ""}>×</button>
</div>`,
    )
    .join("");
}
$("#phases").addEventListener("input", (e) => {
  const input = e.target.closest("[data-pf]");
  if (!input) return;
  const phase = project.phases.find((p) => p.id === input.closest(".phase-row").dataset.id);
  if (!phase) return;
  const f = input.dataset.pf;
  if (f === "name") {
    phase.name = input.value.slice(0, 60);
    refreshPhaseSelects();
  } else {
    const n = Math.trunc(Number(input.value));
    const ok = input.value !== "" && Number.isFinite(n) && n >= 1 && n <= MAX_MONTHS;
    input.classList.toggle("invalid", !ok);
    if (!ok) return;
    if (f === "start") phase.startMonth = Math.min(n - 1, MAX_MONTHS - 1);
    else phase.durationMonths = n;
    phase.durationMonths = Math.min(phase.durationMonths, MAX_MONTHS - phase.startMonth);
  }
  recalc();
});
function refreshPhaseSelects() {
  for (const sel of document.querySelectorAll('#items select[data-f="phase"]')) {
    const cur = Number(sel.value) || 1;
    sel.innerHTML = phaseOptions(cur);
  }
}
$("#phases").addEventListener("click", (e) => {
  const btn = e.target.closest('[data-act="del-phase"]');
  if (!btn || project.phases.length <= 1) return;
  const idx = project.phases.findIndex((p) => p.id === btn.closest(".phase-row").dataset.id);
  project.phases.splice(idx, 1);
  const count = project.phases.length;
  for (const it of project.items) {
    if (it.phase > idx + 1) it.phase -= 1;
    it.phase = Math.min(it.phase, count);
  }
  renderPhases();
  renderItems();
  recalc();
});
$("#add-phase").addEventListener("click", () => {
  if (project.phases.length >= MAX_PHASES) return flash(`Limit is ${MAX_PHASES} phases.`);
  const end = Math.max(0, ...project.phases.map((p) => p.startMonth + p.durationMonths));
  project.phases.push({ id: newId("phase"), name: `Phase ${project.phases.length + 1}`, startMonth: Math.min(end, MAX_MONTHS - 1), durationMonths: Math.min(6, MAX_MONTHS - Math.min(end, MAX_MONTHS - 1)) });
  renderPhases();
  renderItems();
  recalc();
});

// ---------- markups ----------
function renderSoft() {
  $("#soft").innerHTML = project.softCosts
    .map(
      (s, i) => `<div class="soft-row" data-id="${esc(s.id)}">
  <div class="field"><label for="sn-${i}">Name</label><input id="sn-${i}" data-sf="name" type="text" maxlength="60" value="${esc(s.name)}"></div>
  <div class="field"><label for="sp-${i}">Percent</label><div class="field-control"><input id="sp-${i}" data-sf="percent" type="number" inputmode="decimal" min="0" max="100" step="0.5" value="${s.percent}"><span class="suffix">%</span></div></div>
  <button type="button" class="icon-btn" data-act="del-soft" aria-label="Delete ${esc(s.name)}" title="Delete soft cost">×</button>
</div>`,
    )
    .join("");
}
$("#soft").addEventListener("input", (e) => {
  const input = e.target.closest("[data-sf]");
  if (!input) return;
  const s = project.softCosts.find((x) => x.id === input.closest(".soft-row").dataset.id);
  if (!s) return;
  if (input.dataset.sf === "name") s.name = input.value.slice(0, 60);
  else {
    const n = Number(input.value);
    const ok = input.value !== "" && Number.isFinite(n) && n >= 0 && n <= 100;
    input.classList.toggle("invalid", !ok);
    if (!ok) return;
    s.percent = n;
  }
  recalc();
});
$("#soft").addEventListener("click", (e) => {
  const btn = e.target.closest('[data-act="del-soft"]');
  if (!btn) return;
  project.softCosts = project.softCosts.filter((s) => s.id !== btn.closest(".soft-row").dataset.id);
  renderSoft();
  recalc();
});
$("#add-soft").addEventListener("click", () => {
  if (project.softCosts.length >= 20) return;
  project.softCosts.push({ id: newId("soft"), name: "New soft cost", percent: 1 });
  renderSoft();
  recalc();
});
function bindPercent(sel, key, max) {
  $(sel).addEventListener("input", (e) => {
    const n = Number(e.target.value);
    const ok = e.target.value !== "" && Number.isFinite(n) && n >= 0 && n <= max;
    e.target.classList.toggle("invalid", !ok);
    if (!ok) return;
    project[key] = n;
    recalc();
  });
}
bindPercent("#contingency", "contingencyPercent", 200);
bindPercent("#general", "generalConditionsPercent", 100);
bindPercent("#overhead", "overheadProfitPercent", 100);
bindPercent("#escalation", "escalationPercent", 50);

// ---------- results ----------
function recalc() {
  const e = computeEstimate(project);
  renderResults(e);
  renderChart(e);
  save();
}

function renderResults(e) {
  $("#hero-total").textContent = formatMoney(e.total);
  const m = developmentMetrics(project, e);
  $("#mobile-total-value").innerHTML = formatMoney(e.total) + (m.perUnit !== null ? `<small class="per-du">${formatMoney(m.perUnit)} per DU</small>` : "");
  const metric = (v, unit) => (v === null ? `<span class="na">n/a</span>` : `${formatMoney(v)}<small>${unit}</small>`);
  $("#dev-metrics").innerHTML = `
    <div><span class="k">Per dwelling unit</span><span class="v">${metric(m.perUnit, "/DU")}</span><span class="sub">${formatNumber(project.params.dwellingUnits)} DU</span></div>
    <div><span class="k">Per gross acre</span><span class="v">${metric(m.perAcre, "/ac")}</span><span class="sub">${formatNumber(project.params.siteAcres, 1)} ac</span></div>
    <div><span class="k">Per foot of street</span><span class="v">${metric(m.perStreetLF, "/ft")}</span><span class="sub">${formatNumber(project.params.corridorLF)} ft</span></div>`;
  renderSite(e);
  $("#hero-sub").textContent = `${formatMoney(e.subtotal)} before escalation`;
  const rows = [
    ["Direct construction", formatMoney(e.direct)],
    [`Contingency (${trim(project.contingencyPercent)}%)`, formatMoney(e.contingency)],
    [`General conditions (${trim(project.generalConditionsPercent || 0)}%)`, formatMoney(e.generalConditions || 0)],
    [`Overhead and profit (${trim(project.overheadProfitPercent || 0)}%)`, formatMoney(e.overheadProfit || 0)],
    [`Soft costs (${trim(e.softPercent)}%)`, formatMoney(e.soft)],
    ["Subtotal, today's dollars", formatMoney(e.subtotal)],
    [`Escalation (${trim(project.escalationPercent)}%/yr)`, formatMoney(e.escalation)],
  ];
  $("#stats").innerHTML =
    rows.map(([k, v]) => `<li><span class="k">${esc(k)}</span><span class="v">${v}</span></li>`).join("") +
    `<li class="total-row"><span class="k">Total project cost</span><span class="v strong">${formatMoney(e.total)}</span></li>`;

  const shown = CATEGORIES.filter((c) => (e.byCategory[c.id] || 0) > 0);
  const max = Math.max(1, ...shown.map((c) => e.byCategory[c.id]));
  $("#cats").innerHTML = shown.map((c) => {
    const v = e.byCategory[c.id] || 0;
    return `<div class="cat-row"><span class="name">${c.label}</span><span class="bar"><span style="width:${(100 * v) / max}%;background:${c.color}"></span></span><span class="amt">${formatMoney(v)}</span></div>`;
  }).join("");

  $("#phase-table").innerHTML = e.phases
    .map(
      (p) => `<div class="phase-line"><span>${esc(p.name)}</span><span class="amt">${formatMoney(p.escalated)}</span><span class="sub">Months ${p.startMonth + 1} to ${p.startMonth + p.durationMonths} · ×${p.factor.toFixed(3)} escalation</span></div>`,
    )
    .join("");
}
function renderSite(e) {
  const site = project.site;
  const box = $("#site-box");
  if (!site) {
    box.hidden = true;
    return;
  }
  box.hidden = false;
  const ctx = siteCostContext(project, e);
  const types = site.buildingTypes
    .map((b) => `<li><span class="k">${esc(b.name)}</span><span class="v">${formatNumber(b.count, 1)} bldgs · ${formatNumber(b.units)} DU · ${formatMoney(b.estimatedCost)}</span></li>`)
    .join("");
  box.innerHTML = `
    <h3 class="mini-title">Site from City Planner</h3>
    <ul class="stats">
      <li><span class="k">${esc(site.name)}</span><span class="v">${formatNumber(site.grossAcres, 1)} ac · ${formatNumber(site.dwellingUnits)} DU · ${formatNumber(site.jobs)} jobs · ${formatNumber(site.parkAcres, 1)} ac parks</span></li>
      ${types}
      ${ctx ? `<li><span class="k">Building cost per DU (imported types)</span><span class="v">${ctx.buildingPerUnit === null ? "n/a" : formatMoney(ctx.buildingPerUnit)}</span></li>
      <li><span class="k">Infrastructure per DU (whole site)</span><span class="v">${ctx.infraPerUnit === null ? "n/a" : formatMoney(ctx.infraPerUnit)}</span></li>
      <li><span class="k">Infrastructure share of one home</span><span class="v">${ctx.infraShareOfHome === null ? "n/a" : `${(ctx.infraShareOfHome * 100).toFixed(1)}%`}</span></li>` : ""}
    </ul>
    <p class="hint">Building costs come from the Home Design Planner's EXAMPLE rates and cover only the imported building types. The share compares one such home's building cost with the site's infrastructure cost per DU. Land, fees and financing are not included. Editing the quantities above does not change this site record.</p>`;
}
const trim = (n) => String(Math.round(n * 100) / 100);

// ---------- cash-flow chart (plain SVG) ----------
function niceMax(v) {
  if (v <= 0) return 1;
  const pow = 10 ** Math.floor(Math.log10(v));
  const f = v / pow;
  const nice = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
  return nice * pow;
}

function renderChart(e) {
  const flow = cashFlow(project, e);
  const W = 560;
  const H = 300;
  const m = { l: 52, r: 56, t: 34, b: 38 };
  const iw = W - m.l - m.r;
  const ih = H - m.t - m.b;
  const n = flow.length;
  const maxBar = niceMax(Math.max(...flow.map((f) => f.amount)));
  const maxCum = niceMax(flow[n - 1].cumulative);
  const x = (i) => m.l + (iw * i) / n;
  const bw = Math.max(1.5, (iw / n) * 0.72);
  const yBar = (v) => m.t + ih - (ih * v) / maxBar;
  const yCum = (v) => m.t + ih - (ih * v) / maxCum;
  const parts = [];
  // gridlines + axis labels
  for (let t = 0; t <= 4; t += 1) {
    const y = m.t + ih - (ih * t) / 4;
    parts.push(`<g class="grid"><line x1="${m.l}" x2="${W - m.r}" y1="${y}" y2="${y}"/></g>`);
    parts.push(`<g class="axis"><text x="${m.l - 6}" y="${y + 4}" text-anchor="end">${formatCompact((maxBar * t) / 4)}</text><text x="${W - m.r + 6}" y="${y + 4}" text-anchor="start">${formatCompact((maxCum * t) / 4)}</text></g>`);
  }
  // phase bands
  const bandColors = ["#f3e3d8", "#e9efe0", "#e4ecf2", "#f2ead6", "#ece6f0", "#f0e0e0", "#e0eeea", "#efe9dc"];
  e.phases.forEach((p, i) => {
    const x0 = x(p.startMonth);
    const x1 = x(p.startMonth + p.durationMonths);
    parts.push(`<rect x="${x0}" y="${m.t - 24}" width="${Math.max(1, x1 - x0)}" height="20" rx="4" fill="${bandColors[i % bandColors.length]}"/>`);
    if (x1 - x0 > 28) parts.push(`<text class="band-label" x="${(x0 + x1) / 2}" y="${m.t - 10}" text-anchor="middle">P${i + 1}</text>`);
  });
  // bars
  flow.forEach((f, i) => {
    const bx = x(i) + (iw / n - bw) / 2;
    const by = yBar(f.amount);
    if (f.amount > 0) parts.push(`<rect x="${bx.toFixed(2)}" y="${by.toFixed(2)}" width="${bw.toFixed(2)}" height="${(m.t + ih - by).toFixed(2)}" rx="2" fill="#8a3b1c"><title>Month ${f.month}: ${formatMoney(f.amount)} (cumulative ${formatMoney(f.cumulative)})</title></rect>`);
  });
  // cumulative line
  const pts = flow.map((f, i) => `${(x(i) + iw / n / 2).toFixed(2)},${yCum(f.cumulative).toFixed(2)}`);
  parts.push(`<polyline points="${m.l},${yCum(0)} ${pts.join(" ")}" fill="none" stroke="#1a1714" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`);
  const last = flow[n - 1];
  parts.push(`<circle cx="${(x(n - 1) + iw / n / 2).toFixed(2)}" cy="${yCum(last.cumulative).toFixed(2)}" r="4" fill="#1a1714"/>`);
  // x axis labels
  const step = n <= 12 ? 1 : n <= 24 ? 2 : n <= 60 ? 6 : 12;
  for (let i = 0; i < n; i += 1) {
    if ((i + 1) % step === 0 || i === 0) parts.push(`<g class="axis"><text x="${(x(i) + iw / n / 2).toFixed(2)}" y="${H - m.b + 16}" text-anchor="middle">${i + 1}</text></g>`);
  }
  parts.push(`<g class="axis"><text x="${m.l + iw / 2}" y="${H - 6}" text-anchor="middle">Month</text></g>`);
  const peak = flow.reduce((a, b) => (b.amount > a.amount ? b : a));
  const summary = `Cash flow over ${n} months. Total ${formatMoney(last.cumulative)}. Peak month ${peak.month} at ${formatMoney(peak.amount)}.`;
  $("#chart").innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(summary)}"><title>${esc(summary)}</title>${parts.join("")}</svg>`;
}

// ---------- actions ----------
function syncAll() {
  const title = WORK_BY_ID[project.workType];
  $("#params-title").textContent = title ? title.label : "Site quantities";
  renderWorkTypes();
  renderCutaway();
  renderParams();
  syncParams();
  $("#contingency").value = project.contingencyPercent;
  $("#general").value = project.generalConditionsPercent || 0;
  $("#overhead").value = project.overheadProfitPercent || 0;
  $("#escalation").value = project.escalationPercent;
  renderItems();
  renderPhases();
  renderSoft();
  recalc();
}

function download(name, blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
$("#export-csv").addEventListener("click", () => {
  download("infrastructure-estimate.csv", new Blob([estimateToCsv(project)], { type: "text/csv" }));
  flash("Exported infrastructure-estimate.csv, including contingency, escalation and the quantity basis.");
});
$("#export-bid").addEventListener("click", () => {
  download("infrastructure-bid-summary.html", new Blob([bidSummaryToHtml(project)], { type: "text/html" }));
  flash("Downloaded infrastructure-bid-summary.html. Open it and print. Figures are examples until you replace them.");
});
$("#export-json").addEventListener("click", () => {
  download("infrastructure-project.json", new Blob([serializeProject(project)], { type: "application/json" }));
  flash("Saved infrastructure-project.json.");
});
$("#import-json").addEventListener("click", () => $("#import-file").click());
$("#import-file").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    if (file.size > 2_000_000) throw new Error("That file is too large to be a project.");
    project = parseProject(await file.text());
    syncAll();
    flash(`Loaded ${file.name}.`);
  } catch (err) {
    flash(`Could not load: ${err.message}`);
  }
});
$("#reset").addEventListener("click", () => {
  if (!confirm("Reset everything to the example project?")) return;
  project = WORK_BY_ID[project.workType] ? exampleProject(project.workType) : defaultProject();
  syncAll();
  flash("Reset to the example project.");
});
$("#work-types").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-work]");
  if (btn) selectWork(btn.dataset.work);
});
$("#params").addEventListener("input", onParamInput);
$("#params").addEventListener("click", onParamChoice);

// ---------- start ----------
syncAll();
