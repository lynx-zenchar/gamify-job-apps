# REST contract · /api/v1

> Local implementation v0.1 uses GET /api/v1/state, POST /api/v1/previews, GET /api/v1/exports/{fmt} and POST /api/v1/change. Set X-Quest to 1 on writes and X-Zone to an IANA time zone. Changes carry version, token and action (save, delete, restore, settings, prestige, inspect or import). A replay returns current state without double credit. Use /docs on the local server. The separate resource routes below are proposed future contracts.

JSON with snake_case fields from DATA_MODEL.md. Server derives owner. Require Idempotency-Key on writes, If-Match with current version on edits and deletion. Return 409 for reused keys with changed payloads or duplicate warnings, 412 for stale edits, 422 for invalid input. Errors include code, message and field_errors. Confirming a duplicate uses a new key and allow_duplicate=true.

| Request | Result |
|---|---|
| POST /previews {url, pasted_text?} | 200 draft fields, provenance, warnings, availability. No persistence or XP |
| GET /applications?q=&stage=&method=&availability=&sort=&page=&size= | items, total and row XP. Default newest entered first |
| POST /applications | 201 saved or submitted application. Allow original_url, company, title, optional metadata and paired applied_on + method |
| GET /applications/{id} | details, ordered events, reward breakdown and version |
| PATCH /applications/{id} | edit allowed fields, dates, method or confirmed availability |
| POST /applications/{id}/events | type, occurred_on, note and method for submission |
| DELETE /applications/{id}/events/{event_id} | void mistaken event and reconcile |
| DELETE /applications/{id} or POST /applications/{id}/restore | soft delete or undo |
| POST /activities or DELETE /activities/{id} | record or void conversation or follow-up |
| GET or POST /contacts | list or create referral contacts |
| GET /player | totals, rank, next threshold, goals, streak, records, unlocks, emblem, cycle XP and next prestige cost |
| POST /player/prestige | confirm one eligible cycle |
| GET or PATCH /settings | preferences and goal schedules |
| GET /analytics?from=&to= | cohort metrics, heatmap, time series and forecast |
| GET /exports/{csv,json} | downloadable owner-scoped file |
| POST /imports/preview | multipart file → validation report, mapping, conflicts, expiring token |
| POST /imports/commit | token, mode, resolutions and confirmation → applied counts |

Example PATCH /applications/{id} body `{"method":"referral"}`. Successful application mutations return the updated row or tombstone plus a progression summary, e.g. `{"application":{"id":"…","version":3,"method":"referral","xp_earned":225},"progress":{"delta":125,"net_xp":225,"level":2,"unlocks":[]}}`. Replay returns the original response. Client plays feedback once per mutation. Never accept XP as an editable field.
