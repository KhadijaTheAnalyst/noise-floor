/* ------------------------------------------------------------------
   Noise Floor — the alert population
   ------------------------------------------------------------------

   One month of transaction monitoring at a mid-sized Luxembourg fund
   administrator, generated from a documented model. No real client,
   transaction or case data is used anywhere in this project.

   The shape of the month is fixed by hand, because that is the part
   worth arguing about:

     412 000 payments screened
       9 840 alerts raised by nine monitoring scenarios
          31 of those alerts are genuine and end in a report to the CRF
       2 700 alerts the team can actually clear in a month

   Everything else — each alert's features, its risk score, its place
   in the queue — is drawn from a seeded generator, so the page shows
   the same month every time it loads, on every machine.

   Run it under node to print the headline figures:

       node alerts.js

   ------------------------------------------------------------------ */

(function (root) {
  'use strict';

  /* ---- the month, fixed ------------------------------------------ */

  var MONTH = {
    label: 'November 2026',
    payments: 412000,
    analysts: 9,
    workingDays: 20,
    minutesPerAlert: 22,
    alertsPerDay: 15            // 15 × 22 min = 5.5 productive hours
  };

  MONTH.capacity = MONTH.analysts * MONTH.workingDays * MONTH.alertsPerDay; // 2 700
  MONTH.hoursPerAlert = MONTH.minutesPerAlert / 60;

  /* ---- the nine monitoring scenarios ------------------------------

     `alerts` and `cases` are the hand-set shape of the month. The hit
     rates they imply are the point of the table: the scenario that
     fires most (jurisdiction) is not the scenario that finds most
     (rapid in-and-out), and one scenario found nothing at all.

     `tilt` is the feature the rule fired on. Every alert from that
     scenario carries an elevated value there — which is exactly why
     that feature alone cannot separate the real cases from the noise.
  -------------------------------------------------------------------*/

  var SCENARIOS = [
    { code: 'TM-01', name: 'Threshold structuring',    alerts: 1240, cases: 7, tilt: 'structuring',
      desc: 'Several transfers in a short window, each sitting just under the €15,000 occasional-transaction threshold.' },
    { code: 'TM-02', name: 'High-risk jurisdiction',   alerts: 2180, cases: 6, tilt: 'jurisdiction',
      desc: 'Counterparty incorporated or banked in a country on the EU high-risk third country list.' },
    { code: 'TM-03', name: 'Rapid in-and-out',         alerts:  860, cases: 9, tilt: 'velocity',
      desc: 'Funds credited and sent on within 48 hours, leaving close to nothing behind.' },
    { code: 'TM-04', name: 'Deviation from baseline',  alerts: 1910, cases: 3, tilt: 'deviation',
      desc: 'Monthly value more than three standard deviations above the client’s own twelve-month pattern.' },
    { code: 'TM-05', name: 'Round-amount clustering',  alerts:  980, cases: 1, tilt: 'structuring',
      desc: 'Repeated round-figure transfers to the same counterparty inside one week.' },
    { code: 'TM-06', name: 'New account, high turnover', alerts: 540, cases: 3, tilt: 'novelty',
      desc: 'Turnover in the first ninety days well above what the account opening file projected.' },
    { code: 'TM-07', name: 'PEP exposure',             alerts: 1320, cases: 1, tilt: 'match',
      desc: 'Any movement on a relationship flagged as politically exposed, screened on every payment.' },
    { code: 'TM-08', name: 'Adverse media match',      alerts:  480, cases: 1, tilt: 'match',
      desc: 'Name match against an adverse-media list, at any match strength.' },
    { code: 'TM-09', name: 'Cash-equivalent instruments', alerts: 330, cases: 0, tilt: 'layering',
      desc: 'Bearer-like instruments and precious-metal settlement inside a structure.' }
  ];

  /* ---- what the risk score is made of -----------------------------

     Seven features, fixed weights, summing to 1. The weights are
     stated here rather than learned, so that every score on the page
     can be taken apart and argued with — which is the whole point of
     a model that a compliance function has to defend.
  -------------------------------------------------------------------*/

  var FEATURES = [
    { key: 'velocity',    label: 'Rapid in-and-out',       weight: 0.20,
      note: 'Share of the credit sent on again within 48 hours.' },
    { key: 'structuring', label: 'Threshold structuring',  weight: 0.18,
      note: 'How tightly the transfers cluster below a reporting line.' },
    { key: 'jurisdiction',label: 'Jurisdiction risk',      weight: 0.16,
      note: 'Counterparty country, weighted by list and by role in the chain.' },
    { key: 'layering',    label: 'Ownership layering',     weight: 0.14,
      note: 'Entities standing between the payer and the beneficial owner.' },
    { key: 'deviation',   label: 'Deviation from baseline',weight: 0.12,
      note: 'Value against the client’s own twelve-month pattern.' },
    { key: 'novelty',     label: 'Counterparty novelty',   weight: 0.11,
      note: 'Share of this month’s counterparties never seen on the account.' },
    { key: 'match',       label: 'Name-match quality',     weight: 0.09,
      note: 'Strength of the PEP or adverse-media hit, not merely its existence.' }
  ];

  /* ---- a seeded generator, so the month never moves ---------------- */

  function mulberry32(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  /* A feature value in 0–1.

     Noise alerts are pushed low (u^2.3), genuine ones high (u^0.55),
     and the two distributions overlap heavily on purpose: a model
     that separated them cleanly would be a model nobody would
     believe. On the feature its own rule fired on, every alert in
     that scenario is lifted toward 1 — the rule did fire, after all. */

  function feature(rnd, isCase, tilted) {
    var f = Math.pow(rnd(), isCase ? 0.85 : 1.9);
    if (tilted) f = f + (1 - f) * 0.45;
    return f;
  }

  /* Case values, roughly log-normal: most are modest, a few are not. */
  function caseValue(rnd) {
    var v = Math.exp(11.1 + 1.45 * (rnd() + rnd() + rnd() - 1.5) * 1.7);
    return Math.round(v / 1000) * 1000;
  }

  function build() {
    var rnd = mulberry32(20261101);
    var alerts = [];
    var id = 10000;

    SCENARIOS.forEach(function (sc) {
      // which of this scenario's alerts are the genuine ones
      var caseSlots = {};
      var placed = 0;
      while (placed < sc.cases) {
        var slot = Math.floor(rnd() * sc.alerts);
        if (!caseSlots[slot]) { caseSlots[slot] = true; placed++; }
      }

      for (var i = 0; i < sc.alerts; i++) {
        var isCase = !!caseSlots[i];
        var f = {}, score = 0;

        for (var k = 0; k < FEATURES.length; k++) {
          var ft = FEATURES[k];
          var v = feature(rnd, isCase, ft.key === sc.tilt);
          f[ft.key] = v;
          score += ft.weight * v;
        }

        alerts.push({
          id: 'A-' + (++id),
          scenario: sc.code,
          isCase: isCase,
          f: f,
          score: Math.max(1, Math.min(99, Math.round(score * 100))),
          value: isCase ? caseValue(rnd) : 0,
          arrival: rnd()                 // the order the alerts land in the queue
        });
      }
    });

    /* Rank by score, highest first. Ties break on arrival, so the
       ordering is total and reproducible. */
    var byScore = alerts.slice().sort(function (a, b) {
      return (b.score - a.score) || (a.arrival - b.arrival);
    });
    byScore.forEach(function (a, i) { a.rank = i + 1; });

    /* First in, first out: the queue as it is worked today. */
    var byArrival = alerts.slice().sort(function (a, b) { return a.arrival - b.arrival; });

    /* Two gain curves: cases found after reviewing n alerts. */
    var n = alerts.length;
    var gainScored = new Uint8Array(n + 1);
    var gainFifo = new Uint8Array(n + 1);
    var cs = 0, cf = 0;
    for (var j = 0; j < n; j++) {
      if (byScore[j].isCase) cs++;
      if (byArrival[j].isCase) cf++;
      gainScored[j + 1] = cs;
      gainFifo[j + 1] = cf;
    }

    var cases = byScore.filter(function (a) { return a.isCase; });

    return {
      month: MONTH,
      scenarios: SCENARIOS,
      features: FEATURES,
      alerts: alerts,
      byScore: byScore,
      cases: cases,
      gainScored: gainScored,
      gainFifo: gainFifo,
      total: n,
      totalCases: cases.length,
      /* the score of the last alert the team reaches, given a queue of n */
      cutoffFor: function (q) {
        if (q <= 0) return 100;
        if (q >= n) return 0;
        return byScore[q - 1].score;
      }
    };
  }

  var api = {
    MONTH: MONTH, SCENARIOS: SCENARIOS, FEATURES: FEATURES, build: build
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Alerts = api;

  /* ---- printed summary, for the write-up -------------------------- */

  if (typeof require !== 'undefined' && typeof module !== 'undefined' && require.main === module) {
    var d = build();
    var cap = MONTH.capacity;
    var fmt = function (x) { return x.toLocaleString('en-GB'); };

    console.log('\nNoise Floor — ' + MONTH.label);
    console.log('  payments screened      ' + fmt(MONTH.payments));
    console.log('  alerts raised          ' + fmt(d.total));
    console.log('  genuine cases          ' + d.totalCases +
                '   (1 in ' + Math.round(d.total / d.totalCases) + ' alerts)');
    console.log('  team capacity          ' + fmt(cap) + ' alerts  (' +
                MONTH.analysts + ' analysts × ' + MONTH.workingDays + ' days × ' +
                MONTH.alertsPerDay + ')');
    console.log('  analyst hours          ' + Math.round(cap * MONTH.hoursPerAlert));
    console.log('  never looked at        ' + fmt(d.total - cap) + ' alerts');
    console.log('\n  at capacity (' + fmt(cap) + ' reviewed):');
    console.log('    first in, first out  ' + d.gainFifo[cap] + ' of ' + d.totalCases + ' cases');
    console.log('    risk-scored order    ' + d.gainScored[cap] + ' of ' + d.totalCases + ' cases');
    console.log('    cut-off score        ' + d.cutoffFor(cap));
    console.log('    precision            ' +
                (100 * d.gainScored[cap] / cap).toFixed(2) + '%  (scored)');

    var missed = d.cases.filter(function (c) { return c.rank > cap; });
    console.log('\n  cases the score still misses: ' + missed.length);
    missed.forEach(function (c) {
      console.log('    ' + c.id + '  ' + c.scenario + '  score ' + c.score +
                  '  rank ' + fmt(c.rank) + '  €' + fmt(c.value));
    });

    var biggest = d.cases.slice().sort(function (a, b) { return b.value - a.value; })[0];
    console.log('\n  largest case  ' + biggest.id + '  €' + fmt(biggest.value) +
                '  score ' + biggest.score + '  rank ' + fmt(biggest.rank) +
                (biggest.rank <= cap ? '  (reached)' : '  (MISSED)'));

    console.log('\n  how many must be reviewed to reach every case:');
    for (var q = 0; q <= d.total; q++) {
      if (d.gainScored[q] === d.totalCases) { console.log('    scored  ' + fmt(q)); break; }
    }
    for (var q2 = 0; q2 <= d.total; q2++) {
      if (d.gainFifo[q2] === d.totalCases) { console.log('    fifo    ' + fmt(q2)); break; }
    }

    console.log('\n  scenarios by hit rate:');
    SCENARIOS.slice().sort(function (a, b) {
      return (b.cases / b.alerts) - (a.cases / a.alerts);
    }).forEach(function (s) {
      console.log('    ' + s.code + '  ' + String(fmt(s.alerts)).padStart(6) + ' alerts  ' +
                  String(s.cases).padStart(2) + ' cases  ' +
                  (100 * s.cases / s.alerts).toFixed(2) + '%   ' + s.name);
    });
    console.log('');
  }

})(typeof globalThis !== 'undefined' ? globalThis : this);
