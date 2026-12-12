# Storage and portability

> Local v0.1 stores owner-scoped profiles, jobs (validated JSON with embedded milestone events), ledger and requests. The revision is per profile. Backups include settings, jobs and ledger. CSV uses the headers returned by the running export route. The normalized target model below is for later iterations.

SQLite via SQLAlchemy. UUID keys, UTC timestamps, ISO local dates and IANA timezone per owner. Use integer XP and money in minor units. Scope foreign keys and queries by owner. JSON holds flexible extraction metadata and backup data.

| Entity | Main columns and invariants |
|---|---|
| owners | id, timezone, theme, sound, reduced_motion, confirmed_cycles |
| goals | owner_id, effective_date, weekday_targets_json, weekly_target |
| applications | id, owner_id, original_url, normalized_url, company, title, logo_ref, location, workplace, salary_min, salary_max, currency, pay_period, source, description_text, captured_at, extraction_json, availability, checked_at, entered_at, applied_on, method, contact_id, stage, first_response_on, notes, updated_at, version, deleted_at |
| events | id, owner_id, application_id, type, occurred_on, recorded_at, note, voided_at |
| contacts | id, owner_id, display_name, notes |
| activities | id, owner_id, kind, contact_id, application_id, occurred_on, voided_at |
| xp_ledger | id, owner_id, entitlement_key, mutation_id, delta, rules_version, effective_on, recorded_at |
| unlocks | owner_id, badge_key, earned_on, active |
| mutations | owner_id, request_key, payload_hash, response_json, created_at |

Index owner with applied_on, stage, normalized_url and normalized company/title. Strip known tracking parameters only, preserve job identifiers. Unique owner/request_key and owner/mutation_id/entitlement_key. Derive current stage from ordered valid events and cache transactionally. Submission date and method are both present or both absent. Entered time is immutable except trusted backup restore. No future applications or stages before submission. Availability is unknown, open, unverified or closed. Closed before applying is a derived view. Soft deletion supports undo. Compute activity, personal records, rank and row XP from source facts and ledger.

## Export and restore

UTF-8 CSV, header row, quote embedded commas, quotes and newlines. Protect spreadsheet formula-like text and document escaping. One row per active job. Flatten contact name and current XP. Empty optional cells mean null.

```
id,company,title,original_url,source,location,workplace,salary_min,salary_max,currency,pay_period,entered_at,applied_on,method,stage,availability,first_response_on,referral_contact,notes,description_text,xp_earned,updated_at
```

CSV import maps headers, previews errors and duplicate candidates, ignores computed XP and asks for milestone confirmation where history is ambiguous. CSV is a summary. For lossless backup use JSON with schema_version, rules_version, exported_at, owner preferences, goals, applications including tombstones, events, contacts, activities, ledger and unlocks. Include any stored logo bytes or use initials. Exclude credentials and request cache. Verify IDs, references and balances against facts. Restore into an empty profile or explicitly replace after automatic backup and confirmation. Remap owner server-side. Reject unknown versions and roll back the entire batch on failure. Importing the same IDs never doubles XP.
