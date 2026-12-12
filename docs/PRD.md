# JobventureQuest · Product specification v0.2

One person can keep a shortlist, record what they actually submitted and see progress even during weeks without replies. Launch locally without login, support a private hosted instance, design for multiple owners later. All numerical rewards and interaction details below are proposed defaults.

## Core journeys

1. Paste any public HTTP(S) posting link. Start a draft immediately. Prefill company, role, location, workplace, salary and logo when available. Show the source and editable fields. Save a draft immediately, using placeholders until extraction or manual correction supplies company and role. Keep Apply available during enrichment. Missing fields can be typed or populated from pasted text. A failed fetch never blocks manual entry. No account credentials or paid API required.
2. Save for later or choose Already applied. Record date entered on creation. Provide a one-click Applied today (Cold) shortcut with Edit and Undo, plus explicit date and method selection for any other submission, including historical entries. Never infer a referral from a job board. Optional referral contact and notes. A tracking source and a method are independent.
3. Warn on matching normalized URL or matching normalized company and title for this owner. Show existing dates and offer Open existing or Save anyway. Preserve original URL for navigation. Keep job description as an optional, editable plain-text snapshot captured at entry, hidden in details. The link remains primary. A snapshot helps when a listing changes or disappears before an interview.
4. Keep availability separate from hiring stage. Allow manual link checks and Mark unavailable. A timeout, access challenge or missing metadata means Unverified. A missing page suggests closure and asks for confirmation. If confirmed before submission, move to Closed before applying, retain notes and snapshot, exclude from application counts and XP. Reopen when relisted or record a historical submission. Closure after applying leaves the pipeline and earned XP intact.
5. Track Saved → Applied → Recruiter screening → Interview → Final interview → Offer → Accepted. Permit skipped steps and repeated interviews. Allow Rejected, Withdrawn, Ghosted or Position closed after applying. Allow resuming after a late response. Log dated events. Distinguish corrections from subsequent outcomes.
6. Search, filter, sort and edit entries. Export or restore locally. A refreshed page must show the same list, history and XP after restart. See UI_UX.md and DATA_MODEL.md.

## Analytics contract

Use the chosen local date and Monday-start week. Show submissions by day/week/month, current stage distribution, top companies, source and method breakdowns, net XP history and personal records. Group conversion reports by submission date, including subsequent outcomes. Count each application once per metric. Show numerators and denominators, and an em dash for empty samples.

- Response = first confirmed employer response, including rejection, excluding automated receipts. Record independently or prompt when entering a responsive stage. Average calendar days to first response among responders.
- Interview rate = applications with interview or final interview recorded / submitted. Offer rate = applications with offer or acceptance / submitted. Compare rates for cold vs referral and by source. No invented intermediate events.
- Estimate days to next level from remaining XP divided by positive mean daily net XP over 28 full days including zeros. Hide with insufficient history, nonpositive rate or at cap.

## Release checks

A blocked posting, a duplicate, an unavailable saved job and an unavailable submitted job each have a usable path. Backdating updates the correct day. Corrections reconcile rewards. A backup round trip preserves history. Local mode works offline for manual workflows. No auto-applying, scraping behind login or public unauthenticated deployment.
