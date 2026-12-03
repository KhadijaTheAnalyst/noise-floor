# Noise Floor

> *"Every monitoring system reports alerts raised. Almost none report cases found."*

An interactive dashboard for one month of AML transaction monitoring at a Luxembourg fund administrator: 9,840 alerts, 31 of them real, and a team that can only open 2,700 of them.

### ▶ [Open the live dashboard](https://khadijatheanalyst.github.io/noise-floor/)

Drag the cut-off, or press **Run the full take** to sweep the queue from nothing to everything.

[![The dashboard at team capacity](docs/preview.jpg)](https://khadijatheanalyst.github.io/noise-floor/)

---

## Project Overview

| Attribute | Detail |
|-----------|--------|
| **Subject** | AML alert triage — transaction monitoring, first-line review |
| **Setting** | A mid-sized fund administrator, Luxembourg, November 2026 |
| **Type** | Concept dashboard, illustrative data |
| **Built with** | HTML, CSS, vanilla JavaScript, hand-drawn SVG |
| **Dependencies** | None |
| **Data** | Synthetic, generated from a documented model in `alerts.js` |
| **Live page** | [khadijatheanalyst.github.io/noise-floor](https://khadijatheanalyst.github.io/noise-floor/) |

---

## Personal Context

Luxembourg runs on this work. Every bank, fund administrator, payment institution and insurer here has a transaction monitoring system, and behind each one is a queue of alerts and a small team of people who have to get through it before month end.

What struck me when I started looking at how those teams are measured is that almost every number reported upward is a number about *effort*. Alerts raised. Alerts closed. Average handling time. Backlog cleared. Each of them can improve while the thing that actually matters gets worse.

The number nobody puts on a slide is the one this dashboard is built around: **of the cases that were really there this month, how many did we reach?**

---

## Key Numbers

| Metric | Arrival order | Risk-scored order |
|--------|--------------:|------------------:|
| Alerts reviewed | 2,700 | 2,700 |
| Analyst hours | 990 | 990 |
| **Cases found, of 31** | **8** | **28** |
| Alerts reviewed per case found | 338 | 96 |
| Alerts needed to reach all 31 | 9,497 | 8,467 |

Same team, same month, same alerts, same nine analysts. The only difference is the order the queue is worked in.

**And the honest part:** at capacity the score still misses three genuine cases, and one of them — €494,000, the largest of the month — sits **208 places** past the line.

---

## How It Works

One control: how many alerts the team reviews this month. It starts at **2,700**, which is what nine analysts clear in twenty working days at twenty-two minutes an alert.

**The distribution.** Every one of the 9,840 alerts is placed on its risk score. The grey mass is the noise. Below it, the thirty-one genuine cases are drawn one by one — filled when the queue reaches them, hollow and red when it does not. Move the cut-off and the mass to the right of it turns dark: that is the month's work.

**The gain curve.** Cases found against alerts reviewed, for both queue orders. The two lines leave the origin together, separate almost immediately, and only rejoin at 8,467 alerts — three times the team's capacity. The shaded area between them is what ordering the queue is worth.

**Run the full take** sweeps the cut-off from nothing to everything with a hold at each end. That one is for screen recording.

---

## The Month

412,000 payments screened. Nine monitoring scenarios. 9,840 alerts, which is one alert for every 42 payments, and 31 genuine cases, which is one case for every 317 alerts.

| Code | Scenario | Alerts | Cases | Hit rate | Alerts per case |
|:----:|----------|-------:|------:|---------:|----------------:|
| `TM-03` | Rapid in-and-out | 860 | 9 | 1.05% | 96 |
| `TM-01` | Threshold structuring | 1,240 | 7 | 0.56% | 177 |
| `TM-06` | New account, high turnover | 540 | 3 | 0.56% | 180 |
| `TM-02` | High-risk jurisdiction | 2,180 | 6 | 0.28% | 363 |
| `TM-08` | Adverse media match | 480 | 1 | 0.21% | 480 |
| `TM-04` | Deviation from baseline | 1,910 | 3 | 0.16% | 637 |
| `TM-05` | Round-amount clustering | 980 | 1 | 0.10% | 980 |
| `TM-07` | PEP exposure | 1,320 | 1 | 0.08% | 1,320 |
| `TM-09` | Cash-equivalent instruments | 330 | 0 | — | — |
| | **All scenarios** | **9,840** | **31** | **0.32%** | **317** |

The scenario that fires most is not the scenario that finds most. TM-02 generated 22% of the month's work for 19% of its cases; TM-07 screened every movement on every politically exposed relationship, raised 1,320 alerts, and found one.

---

## The Score

Seven features, fixed weights, summing to one. The weights are **stated rather than learned**, because a first-line scoring model has to be explainable to a regulator, to an internal auditor, and to the analyst who is being told which alert to open first.

| Feature | Weight | What it reads |
|---------|-------:|---------------|
| Rapid in-and-out | 0.20 | Share of the credit sent on again within 48 hours |
| Threshold structuring | 0.18 | How tightly transfers cluster below a reporting line |
| Jurisdiction risk | 0.16 | Counterparty country, weighted by list and by role in the chain |
| Ownership layering | 0.14 | Entities between the payer and the beneficial owner |
| Deviation from baseline | 0.12 | Value against the client's own twelve-month pattern |
| Counterparty novelty | 0.11 | Share of the month's counterparties never seen on the account |
| Name-match quality | 0.09 | Strength of the PEP or adverse-media hit, not merely its existence |

Note what the last one is doing. A PEP flag is not evidence; the *quality of the match* is. That single distinction is most of the difference between TM-07's 1,320 alerts and the one case inside them.

---

## How the Data Was Made

The shape of the month — payments, alerts, cases, capacity — is set by hand in `alerts.js`, because that is the part worth arguing about. Everything underneath is drawn from a seeded generator, so the page shows the same month on every machine, every time it loads.

Each alert carries seven feature values. Genuine cases are drawn from a distribution shifted toward one, noise from one shifted toward zero, and **the two overlap heavily on purpose**. Every alert also carries an elevated value on the feature its own rule fired on — the rule did fire, after all — which is why no single feature separates the real cases from the rest.

The result finds 28 of 31 inside the month's capacity and misses three, including the largest. A generator tuned to find all 31 would have made a nicer chart and a dishonest one.

Run it yourself:

```bash
node alerts.js
```

---

## What This Is Not

**No real client, transaction, institution or case data is used anywhere in this project.** The institution is invented and the numbers are illustrative — chosen to be plausible rather than sourced.

It is also not a recommendation to switch controls off. A scenario can be worth keeping precisely because it rarely fires on something real. The argument here is narrower: when a team cannot review everything, the order of the queue is a decision, and it should be made deliberately rather than by arrival time.

Regulatory references are context, not advice. In Luxembourg, suspicious transaction reports go to the Cellule de Renseignement Financier, and the financial sector's AML supervisor is the CSSF.

---

## Running It Locally

No build step and no dependencies. Serve the folder:

```bash
python -m http.server 4173
```

Then open `http://localhost:4173`. `index.html` loads `alerts.js` as a plain script, so it needs to be served over HTTP rather than opened straight off disk.

---

## Licence

MIT. See [LICENSE](LICENSE).
