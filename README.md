# Infrastructure Estimator

[![CI](https://github.com/andreigsava-wq/infrastructure-estimator/actions/workflows/ci.yml/badge.svg)](https://github.com/andreigsava-wq/infrastructure-estimator/actions/workflows/ci.yml)

A rough cost for **roads, bridges, buildings, retail, subway and transit, and utilities**, plus the original street-and-utility takeoff for a development site. Pick a category, edit the example rates, add contingency, general conditions, overhead and profit, and soft costs, then print a bid summary.

![Cutaway of a bridge: deck and girders on concrete piers, with pipes running into the ground.](assets/xray-road-bridge.jpg)

| Category | Main lines |
| --- | --- |
| Roads | Earthwork, base, asphalt or concrete paving, curb and gutter, sidewalk, striping, signals, lighting, storm drain |
| Bridges | Piles, abutments, piers, girders, deck, barriers, bearings, joints, approach slabs |
| Buildings | Site work, foundation, structure, envelope, interior framing and drywall, MEP, finishes, for residential, office, or mixed-use |
| Retail | Storefront glazing, tenant improvements, parking, loading docks |
| Subway/Transit | Station excavation, tunnel, track, platform, stairs, escalators, elevators, ventilation, systems |
| Utilities | Water, sewer, storm, power, telecom, and gas trench |

Every unit cost is an **example placeholder**. Replace it with your own local price. None of the rates are published, current, or regional.

As an estimator I live in quantities and unit costs. This is the infrastructure end of a small urban development toolkit.

**Try it live:** https://andreigsava-wq.github.io/infrastructure-estimator/

![The estimator in a browser: site quantities and line items on the left, the estimate with cost per dwelling unit and per acre on the right.](screenshot.png)

<img src="screenshot-phone.png" alt="The same estimator on a phone." width="280">

## Part of a four-app toolkit

[Drywall Estimator](https://andreigsava-wq.github.io/drywall-estimator/) is the field takeoff: rooms and plan quantities for board, mud, tape and screws. The other three pass plain JSON along a site, from one building to the streets that serve it. Drywall Estimator does not read or write that format. Every app also works on its own.

| Step | App | Hands on |
| --- | --- | --- |
| 1 | [Home Design Planner](https://andreigsava-wq.github.io/home-design-planner/): design one building type | `building-type.json` → City Planner |
| 2 | [City Planner](https://andreigsava-wq.github.io/city-planner/): lay out zones, streets and parks on a site | `site-summary.json` → Infrastructure Estimator |
| 3 | [Infrastructure Estimator](https://andreigsava-wq.github.io/infrastructure-estimator/): price the streets and utilities | cost per dwelling unit and per acre |

Each planning app links to the other two in its header. The files carry a `schema` name and a `version` number, checked on import. The formats are in [SCHEMA.md](SCHEMA.md).

Source: [drywall-estimator](https://github.com/andreigsava-wq/drywall-estimator) · [home-design-planner](https://github.com/andreigsava-wq/home-design-planner) · [city-planner](https://github.com/andreigsava-wq/city-planner) · [infrastructure-estimator](https://github.com/andreigsava-wq/infrastructure-estimator)

## Features

- **Site quantities**: street length and pavement width, sidewalks, intersections, water / sanitary sewer / storm drain lengths, hydrant, valve, manhole, inlet and street-light spacing, lots served, dwelling units and site area.
- **Generate line items** from those quantities, then edit any quantity, unit or unit cost, or add your own lines. Generating again keeps unit costs you already edited.
- Each generated line has a **quantity rule** you can read (pavement SY, hydrant spacing, manholes, and the rest), in the CSV and in the bid summary.
- Contingency %, soft costs (design, permits, construction management, right-of-way coordination), and escalation per year.
- Phases with start month and duration, escalation by phase midpoint, and a monthly cash-flow chart.
- **Cost per dwelling unit, per gross acre and per foot of street.**
- **Import from City Planner**: reads a site summary (see [SCHEMA.md](SCHEMA.md)), fills street length, utility lengths, intersections, units and acres, and generates line items. Building types from the site are listed with their building cost per DU next to the infrastructure cost per DU.
- **Printable bid summary**: one HTML file with the schedule, contingency, soft costs, escalation, the three development costs, and the quantity rules. Open it and print. No spreadsheet required.
- Saves in your browser. Save / load JSON, export CSV (same totals, plus the quantity basis).

## How to use it

1. Start from the example subdivision, or press **Import from City Planner** and pick a site-summary file.
2. Adjust the site quantities and press **Generate line items**.
3. Replace the unit costs with your own numbers. Generate again if the quantities change; edited unit costs stay.
4. Set contingency, soft costs, escalation and phases.
5. Press **Printable bid summary** and open the HTML file, or **Export CSV** for a spreadsheet.

## The numbers are examples

**Every unit cost and percentage here is an EXAMPLE placeholder so the math has something to work with. None of it is market data, a bid or advice.** The bid summary says the same thing on the page.

| Item | Example unit cost |
| --- | --- |
| Asphalt roadway / aggregate base | $95 / $28 per SY |
| Curb and gutter | $38 per LF |
| Water main 8 in / hydrant / valve / service | $165 per LF / $7,500 / $3,800 / $2,400 each |
| Sanitary sewer 8 in / manhole / lateral | $190 per LF / $8,500 / $3,200 each |
| Storm drain 18 in / inlet / manhole | $140 per LF / $5,500 / $7,500 each |
| Street light | $6,500 each |
| Sidewalk / curb ramp | $14 per SF / $3,500 each |
| Contingency / general conditions / overhead and profit / escalation | 20% / 8% / 10% of direct / 4% per year |
| Soft costs | design 12%, permits 3%, construction management 8%, right-of-way coordination 4% of direct |

How it is calculated:

- Quantities: pavement SY = length × width ÷ 9; curb on both sides; hydrants and valves every N ft; sewer and storm manholes every N ft plus one at the end; two storm inlets per inlet spacing; one street light per light spacing; water services and sewer laterals = lots served, or one every N ft on each side if lots is 0; four curb ramps per intersection. `quantityTrace` in `cost.js` is the rule list Generate uses, so the formula and the line item cannot drift apart.
- Direct = Σ quantity × unit cost. Contingency and soft costs are % of direct.
- Escalation: each phase's cost × (1 + rate)<sup>midpoint month ÷ 12</sup>.
- Cost per DU = total ÷ dwelling units; per acre = total ÷ gross site acres; per foot = total ÷ street length.

## Limitations

- A parametric order-of-magnitude estimate, not a bid or an engineer's estimate. One category at a time. No earthwork balance, pavement design, or a real utility network. Land and impact fees are not included.
- Quantities come from simple spacing rules on one representative street section.
- One water, sewer and storm length each, taken from the street length on import. Real layouts differ.
- Soft costs follow their phase's schedule; real design money goes out earlier.
- The printable page repeats this estimate. It does not become a bid because it is formatted like one.
- localStorage is per browser and per device. Save JSON if you want a backup.

## Architecture

GitHub Pages serves this folder as-is. `.nojekyll` is in the repo so Pages does not run a build. There is no bundler, no npm package loaded by the page, no CDN, and no analytics. Fonts are files under `fonts/`.

```
index.html
  app.js     page, localStorage, cash-flow chart
    cost.js  quantities, estimate, escalation, cash flow, site-summary import, CSV
    bid.js   printable bid summary (imports cost.js only)
test-cost.mjs   Node tests. The browser never loads this file.
```

A City Planner `urban-dev/site-summary` file (version 1, see [SCHEMA.md](SCHEMA.md)) is parsed and rejected if the schema or version is wrong. Street length becomes the corridor and the three utility runs; intersections, dwelling units and acres fill their fields; `generateItems` builds the schedule from the example rates, or from unit costs you already typed. `computeEstimate` then applies contingency, soft costs and escalation. The CSV and the bid summary both call that function, so the file and the page show the same total.

`cost.js` and `bid.js` do not touch the DOM. `app.js` is the only file that does.

## Run it locally

No build step and no dependencies. From this folder:

```
python3 -m http.server
```

Open http://localhost:8000. The header links to the other planning apps are relative (`../city-planner/` and so on). They work on GitHub Pages, or locally if you serve the folder that holds all three repos.

Run the logic tests with:

```
node test-cost.mjs
```

`npm test` is the same command. Nothing is installed; Node runs the file. [CI](https://github.com/andreigsava-wq/infrastructure-estimator/actions/workflows/ci.yml) runs it on every push to `main` and every pull request, on GitHub-hosted Ubuntu with Node LTS.

## Files

- `cost.js`: the pure math (quantity rules, estimate, escalation, cash flow, development metrics, site-summary import, save/load validation, CSV).
- `bid.js`: the printable bid summary (schedule, contingency, escalation, quantity basis).
- `app.js`: the UI and chart.
- `test-cost.mjs`: tests for `cost.js` and `bid.js`, including the site-summary import and the bid summary.
- `SCHEMA.md`: the shared file formats.
- `.github/workflows/ci.yml`: the test workflow.

Fonts (Source Sans 3 and Source Serif 4) are self-hosted under the SIL Open Font License, in `fonts/`.

Built by Andrei Sava. [thaeta.us](https://thaeta.us)
