# Infrastructure Estimator

A rough cost for the **horizontal infrastructure of a development site**: streets, water, sanitary sewer, storm drain, sidewalks and street lights (and a bridge or culvert if you need one). Generate line items from a few site quantities, or import a City Planner site, then add contingency, soft costs and escalation, phase the work and see the cash flow. The headline numbers are **cost per dwelling unit, per acre and per foot of street**.

As an estimator I live in quantities and unit costs. This is the infrastructure end of a small urban development toolkit.

**Try it live:** https://andreigsava-wq.github.io/infrastructure-estimator/

![The estimator in a browser: site quantities and line items on the left, the estimate with cost per dwelling unit and per acre on the right.](screenshot.png)

<img src="screenshot-phone.png" alt="The same estimator on a phone." width="280">

## Part of a three-app urban development toolkit

| Step | App | Hands on |
| --- | --- | --- |
| 1 | [Home Design Planner](https://andreigsava-wq.github.io/home-design-planner/): design one building type | `building-type.json` → City Planner |
| 2 | [City Planner](https://andreigsava-wq.github.io/city-planner/): lay out zones, streets and parks on a site | `site-summary.json` → Infrastructure Estimator |
| 3 | [Infrastructure Estimator](https://andreigsava-wq.github.io/infrastructure-estimator/): price the streets and utilities | cost per dwelling unit and per acre |

Each app links to the other two in its header. The files are plain JSON with a `schema` name and a `version` number, checked on import. The formats are in [SCHEMA.md](SCHEMA.md). Every app also works on its own.

## Features

- **Site quantities**: street length and pavement width, sidewalks, intersections, water / sanitary sewer / storm drain lengths, hydrant, valve, manhole, inlet and street-light spacing, lots served, dwelling units and site area.
- **Generate line items** from those quantities, then edit any quantity, unit or unit cost, or add your own lines.
- Contingency %, soft costs (design, permits, construction management, right-of-way coordination), and escalation per year.
- Phases with start month and duration, escalation by phase midpoint, and a monthly cash-flow chart.
- **Cost per dwelling unit, per gross acre and per foot of street.**
- **Import from City Planner**: reads a site summary (see [SCHEMA.md](SCHEMA.md)), fills street length, utility lengths, intersections, units and acres, and generates line items. Building types from the site are listed with their building cost per DU next to the infrastructure cost per DU.
- Saves in your browser. Save / load JSON, export CSV.

## How to use it

1. Start from the example subdivision, or press **Import from City Planner** and pick a site-summary file.
2. Adjust the site quantities and press **Generate line items**.
3. Replace the unit costs with your own numbers.
4. Set contingency, soft costs, escalation and phases.

## The numbers are examples

**Every unit cost and percentage here is an EXAMPLE placeholder so the math has something to work with. None of it is market data, a bid or advice.**

| Item | Example unit cost |
| --- | --- |
| Asphalt roadway / aggregate base | $95 / $28 per SY |
| Curb and gutter | $38 per LF |
| Water main 8 in / hydrant / valve / service | $165 per LF / $7,500 / $3,800 / $2,400 each |
| Sanitary sewer 8 in / manhole / lateral | $190 per LF / $8,500 / $3,200 each |
| Storm drain 18 in / inlet / manhole | $140 per LF / $5,500 / $7,500 each |
| Street light | $6,500 each |
| Sidewalk / curb ramp | $14 per SF / $3,500 each |
| Contingency / escalation | 20% of direct / 4% per year |
| Soft costs | design 12%, permits 3%, construction management 8%, right-of-way coordination 4% of direct |

How it is calculated:

- Quantities: pavement SY = length × width ÷ 9; curb on both sides; hydrants and valves every N ft; sewer and storm manholes every N ft plus one at the end; two storm inlets per inlet spacing; one street light per light spacing; water services and sewer laterals = lots served, or one every N ft on each side if lots is 0; four curb ramps per intersection.
- Direct = Σ quantity × unit cost. Contingency and soft costs are % of direct.
- Escalation: each phase's cost × (1 + rate)<sup>midpoint month ÷ 12</sup>.
- Cost per DU = total ÷ dwelling units; per acre = total ÷ gross site acres; per foot = total ÷ street length.

## Limitations

- A parametric order-of-magnitude estimate, not a bid or an engineer's estimate. No earthwork balance, grading, utilities sizing, pump stations, detention ponds, dry utilities (power, gas, telecom), landscaping, land, or impact fees.
- Quantities come from simple spacing rules on one representative street section.
- One water, sewer and storm length each, taken from the street length on import. Real layouts differ.
- Soft costs follow their phase's schedule; real design money goes out earlier.
- localStorage is per browser and per device. Save JSON if you want a backup.

## Run it locally

No build step and no dependencies. From this folder:

```
python3 -m http.server
```

Open http://localhost:8000. Run the logic tests with `npm test` (or `node test-cost.mjs`). The header links to the other two apps are relative (`../city-planner/` and so on). They work on GitHub Pages, or locally if you serve the folder that holds all three repos.

## Files

- `cost.js`: the pure math (quantities, estimate, escalation, cash flow, development metrics, site-summary import, save/load validation, CSV).
- `app.js`: the UI and chart.
- `test-cost.mjs`: tests for `cost.js`, including the site-summary import.
- `SCHEMA.md`: the shared file formats.

Fonts (Source Sans 3 and Source Serif 4) are self-hosted under the SIL Open Font License, in `fonts/`.

Built by Andrei Sava. [thaeta.us](https://thaeta.us)
