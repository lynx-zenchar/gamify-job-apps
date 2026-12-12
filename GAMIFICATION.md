# Progression · proposed rules v2

## One submission reward per job

| Primary method | XP |
|---|---:|
| Cold application | 100 |
| Easy Apply | 110 |
| Recruiter outreach | 140 |
| Direct outreach | 175 |
| Employee referral | 225 |
| Networking | 275 |

Prompt for how the opportunity was obtained. Choose one primary method even if a contact also sent a link. An introduction leading to an employee referral can be classified as referral. Site alone never determines method.

Award once per confirmed milestone per application. Recruiter screening +150, interview +300, final interview +500, offer +1,000, acceptance +2,500. Award only explicitly recorded events. A second interview in the same category adds history only. Independently logged networking conversation +25 or completed follow-up +20, once per contact or application per local day respectively. Require a separate action from submission. Saved jobs, closures, rejections and ordinary edits yield zero.

Compute entitlements from facts. Append signed adjustments for the difference from previously credited amounts in the same transaction. Method correction cold → referral adds 125. With one interview the balance is 525. Deletion posts −525. Undo restores 525 once. Outcomes never remove earlier work. Correcting a mistaken stage removes only unsupported rewards. Derive goals and badges from corrected history. Never play celebrations on import.

## Level curve

Level 100 targets **1,000 applications under the proposed mix**. This is a balancing assumption, not historical data. Each row below describes a cohort of 1,000 applications. Stage counts can overlap. All values are additive.

| Event | Count | XP per event | Total XP |
|---|---:|---:|---:|
| Cold | 700 | 100 | 70,000 |
| Easy Apply | 100 | 110 | 11,000 |
| Recruiter | 50 | 140 | 7,000 |
| Direct | 50 | 175 | 8,750 |
| Referral | 60 | 225 | 13,500 |
| Networking | 40 | 275 | 11,000 |
| Screening | 100 | 150 | 15,000 |
| Interview | 60 | 300 | 18,000 |
| Final interview | 20 | 500 | 10,000 |
| Offer | 5 | 1,000 | 5,000 |
| Acceptance | 1 | 2,500 | 2,500 |

Submission subtotal 121,250 plus 50,500 stage XP gives 171,750 XP, averaging 171.75 per application. Separate outreach and follow-up bonuses accelerate progression. No minimum submission gate. All-cold with no milestones takes 1,718 submissions. Revisit assumptions after observing real conversion rates.

For level L from 1 to 100 set n = L − 1. Cycle p starts at p = 0. Threshold T(p,L) = round((100n + 161850n(n−1)/9702) × (6/5)^p). Round once to nearest integer, halves up. Highest threshold met within the cycle wins. Fill bar using progress between adjacent thresholds, display MAX at 100.

| Level | First cycle XP | Estimated submissions at mean pace |
|---:|---:|---:|
| 1 | 0 | 0 |
| 2 | 100 | 1 |
| 10 | 2101 | 13 |
| 25 | 11609 | 68 |
| 50 | 44136 | 257 |
| 75 | 97517 | 568 |
| 100 | 171750 | 1000 |



## Rank mapping

Use the [MLBB rank order and divisions](https://mlbbhub.com/ranks) with original artwork and a custom level mapping. Each Roman division lasts three levels, counting down toward I.

| Levels | Tier | Divisions or stars |
|---|---|---|
| 1–9 | Warrior | III to I |
| 10–18 | Elite | III to I |
| 19–30 | Master | IV to I |
| 31–45 | Grandmaster | V to I |
| 46–60 | Epic | V to I |
| 61–75 | Legend | V to I |
| 76–81 | Mythic | 0–24 |
| 82–87 | Mythical Honor | 25–49 |
| 88–99 | Mythical Glory | 50–99 |
| 100 | Mythical Immortal | 100 |

Stars = floor(100 × (L−76)/24) for L ≥ 76. At 100 offer optional prestige. Each cycle costs 20% more than the prior cycle before rounding. The first four cycle costs are 171,750 / 206,100 / 247,320 / 296,784 XP, equivalent to 1,000 / 1,200 / 1,440 / 1,728 submissions at mean pace. Show the next cost before confirmation. Add a ring to the rank emblem and carry surplus XP forward. Preserve jobs, lifetime XP and unlocks. Define B(p) as the sum of the first p cycle costs. Effective prestige is the largest p up to confirmed cycles with B(p) ≤ net XP. Cycle XP = net XP − B(p). Corrections can suspend a prestige until restored. Grant each ring only once.

## Habits

Default goal 5 submissions each weekday, 25 per week. Weekend submissions count toward weekly total. Allow independent goal edits effective prospectively. A seven-day streak requires one submission each calendar day including weekends. Today remains open until local midnight. Show best streak and daily, weekly and monthly records. Backfills use actual dates. No XP loss for missed days.

Unlock an original gold and crimson rank emblem at each major rank, plus deterministic badges for first submission, first referral, first interview, first weekly goal and seven consecutive days. Show criteria and progress. No random rewards in v1.
