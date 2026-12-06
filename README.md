# Infrastructure Estimator

A parametric cost estimator for road, water main, sewer, sidewalk and bridge work. Type in a few corridor dimensions to generate line items, add contingency, soft costs and escalation, spread the work over phases, and see the monthly cash flow. Export it all to CSV.

I estimate drywall for a living, so I like seeing every line, every markup, and where the money lands on the calendar. This is that, for civil work.

**Try it live:** https://andreigsava-wq.github.io/infrastructure-estimator/

![The estimator in a browser: corridor parameters and line items on the left, the estimate, cost breakdown and cash-flow chart on the right.](screenshot.png)

<img src="screenshot-phone.png" alt="The same estimator on a phone, with the running total pinned at the bottom." width="280">

## Features

- **Parametric takeoff.** Corridor length, road width, sidewalk width, intersections, water and sewer length, hydrant / valve / manhole / service spacing, and an optional bridge. Press Generate and get line items with quantities worked out for you.
- **Line items** with quantity, unit, **editable unit cost**, type (road, water main, sewer, sidewalk, bridge) and phase. Add, edit and delete freely.
- **Contingency %**, **escalation % per year**, and a list of **soft costs** (each a % of direct cost) you can add to or remove from.
- **Phased schedule.** Each phase has a start month and a duration. Line items are assigned to phases.
- **Cash-flow chart** drawn as plain SVG (no chart library): monthly spend as bars, cumulative spend as a line, phase bands across the top.
- **CSV export** of line items, summary, phases and monthly cash flow. Plus Save / Load JSON.
- Saves automatically in your browser (localStorage). Phone friendly, with the total pinned to the bottom of the screen.

## How to use it

1. Enter your corridor dimensions and press **Generate line items**.
2. Change any unit cost, quantity or phase.
3. Set contingency, escalation and soft costs.
4. Adjust phase start months and durations, and watch the cash-flow chart move.
5. **Export CSV** to open the numbers in a spreadsheet.

## The numbers are examples

**Every unit cost and percentage in this tool is an EXAMPLE placeholder that you edit. None of it is market data, a bid tab, or a quote, and none of it comes from any published source.** The screen and the CSV both say so.

Starting examples:

| Item | Example unit cost |
| --- | --- |
| Asphalt roadway, full depth | $95 / SY |
| Excavation and aggregate base | $28 / SY |
| Curb and gutter | $38 / LF |
| Water main, 8 in | $165 / LF |
| Fire hydrant assembly | $7,500 / EA |
| Gate valve and box | $3,800 / EA |
| Water service connection | $2,400 / EA |
| Sewer main, 8 in | $190 / LF |
| Sewer manhole | $8,500 / EA |
| Sewer lateral | $3,200 / EA |
| Concrete sidewalk | $14 / SF |
| ADA curb ramp | $3,500 / EA |
| Bridge deck and superstructure | $320 / SF |
| Bridge abutment | $180,000 / EA |
| Bridge pier | $150,000 / EA |
| Approach slab | $45,000 / EA |
| Bridge railing | $280 / LF |

Other examples: contingency 20% of direct cost, escalation 4% per year, soft costs of 12% (design), 3% (permits), 8% (construction management) and 4% (right-of-way and utility coordination).

## How it is calculated

- Direct cost = Σ quantity × unit cost.
- Contingency = direct × contingency %. Each soft cost = direct × its %.
- Escalation: a phase's (direct + contingency + soft costs) is multiplied by (1 + rate)^(months ÷ 12), measured to the phase's midpoint month. Everything before that step is in today's dollars.
- Cash flow: each phase's escalated total is spread evenly over its months. The chart's last cumulative point equals the total.
- Generated quantities: pavement SY = length × width ÷ 9; curb = 2 × length; sidewalk SF = length × width × sides; hydrants, valves, manholes and services from the spacings you set; bridge deck SF = length × width, 2 abutments, a pier every 80 ft of span, 2 approach slabs, railing on both sides.

## Limitations

- It is a rough budgeting tool, not a bid. Real estimates need real quantities, local unit prices, geotech, utilities conflicts, traffic control, mobilization, and more.
- Soft costs follow their phase's schedule. In real projects design and permitting money goes out earlier than construction.
- Even monthly spreading within a phase. No S-curves, retainage or payment lag.
- Contingency is a flat % of direct cost, not tied to design maturity.
- The bridge is a simple deck-area estimate with a couple of substructure counts, not a structural design.
- Only straight-line, single-corridor quantities are generated. Edit or add lines for anything else.
- Deleting a phase moves its items to the next phase.
- localStorage is per browser and per device. Save JSON if you want a backup.

## Run it locally

No build step and no dependencies. From this folder:

```
python3 -m http.server
```

Open http://localhost:8000. Run the logic tests with `node test-cost.mjs` (or `npm test`).

## Files

- `cost.js`: the pure math (quantity generation, estimate, phasing, cash flow, CSV, save/load validation).
- `app.js`: the interface and the SVG chart.
- `test-cost.mjs`: tests for `cost.js`.

Fonts (Source Sans 3 and Source Serif 4) are self-hosted under the SIL Open Font License, in `fonts/`.

Built by Andrei Sava. [thaeta.us](https://thaeta.us)
