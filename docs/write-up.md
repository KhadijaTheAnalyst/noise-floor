# The write-up

The story behind this project, as published.

---

In civil engineering, nobody inspects everything.

You cannot. A bridge has more welds, bolts, bearings and joints than any inspection budget will ever cover, so the first thing you do is decide what gets looked at. You rank by consequence and by likelihood, you inspect down the list until the money runs out, and you write down where you stopped.

Nobody calls that cutting corners. It is the whole discipline.

Then I moved into data, in Luxembourg, where a very large share of the analytical work sits inside financial crime compliance — and I found a field doing the same job with the opposite instinct.

A transaction monitoring system raises alerts. A team reviews them. If the team cannot get through the month's alerts, which is normal, the ones that do not get reviewed are simply the ones that arrived latest. The queue is ordered by the clock.

That is a ranking. It is just not one anybody chose.

---

So I built the month.

Nine monitoring scenarios screening 412,000 payments. **9,840 alerts.** Thirty-one of them genuine — one in every 317. Nine analysts, twenty working days, twenty-two minutes an alert: **2,700 alerts of capacity**, which is 27% of what the system raised.

7,140 alerts are never opened. That number is not a failure of the team. It is the arithmetic of the month.

The dashboard asks one question. Given that you will only open 2,700 of them, **which 2,700?**

Worked in arrival order, the way most queues actually run, the month finds **8 of the 31 cases.**

Worked in order of risk score, the same month finds **28.**

Same nine people. Same 990 hours. Same alerts, the same rules, the same thresholds. Nothing was switched off and nobody worked a minute longer. The only thing that changed is what the team opened first.

---

Two things I made myself keep in, because they are the parts that would get cut from a sales pitch.

**The score still misses.** Three genuine cases fall below the cut-off at capacity, and one of them is the largest case of the month: €494,000, sitting 208 places past the line. I tuned the generator until that was true. A model that found all thirty-one would have made a better screenshot and a worse argument. Ranking a queue is a way of spending a fixed month well. It is not a way of being sure.

**The weakest scenario is not necessarily the wrong scenario.** One rule in this month raised 1,320 alerts and found one case. Another raised 330 and found none. The obvious conclusion — switch them off — is the wrong one, because a control can be worth keeping precisely because it rarely fires on something real. What those numbers actually argue is that the *threshold* is doing no work, and that the rule should have to compete for analyst hours rather than take them by arrival time.

---

The thing I keep coming back to is which number gets reported upward.

Alerts raised. Alerts closed. Average handling time. Backlog cleared. Every one of those can improve while the thing that matters gets worse — close faster, clear more, and if you are clearing them in the order they arrived, you can do all of that and still find eight.

The number nobody puts on the slide is the one this dashboard is built around: *of the cases that were really there, how many did we reach?*

You usually cannot know that one. Which is exactly why the order of the queue deserves to be an explicit decision rather than a side effect of the clock.

🔗 Live dashboard: https://khadijatheanalyst.github.io/noise-floor/
💻 Code: https://github.com/KhadijaTheAnalyst/noise-floor

⚠️ Concept dashboard with illustrative data. No real client, transaction, institution or case data is used anywhere in this project — the institution is invented and the month is generated from a documented model in `alerts.js`, which runs under node if you want to check it. Regulatory references are context, not advice. Built as a web dashboard with AI assistance, following the AI Academy at the Digital Learning Hub.
