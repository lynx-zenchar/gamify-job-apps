# Architecture

> The first local build uses React, MUI, typed fetch and component state. The API serves compiled assets and uses SQLAlchemy Core, Alembic and SQLite. Public HTTP retrieval uses pinned urllib3 connections. README.md describes current scope. Further library choices below are proposals.

Use a modular monolith. One React + TypeScript + Vite frontend, one FastAPI process and one SQLite database on a persistent local volume. A single write transaction can update history, entitlements and activity together. No queue, paid API, external fonts or cloud database required.

## Boundaries

- web/src/features/{applications,player,analytics,settings} owns screens and queries. Shared MUI theme and components, MUI X Community grid, React Router, TanStack Query, React Hook Form + Zod, Motion and Recharts. Keep drafts local. Generate TypeScript API types from OpenAPI. Invalidate affected lists and summaries after committed mutations. Server owns XP.
- api/app has routers, Pydantic contracts, domain services, SQLAlchemy repositories and extraction adapters. Alembic owns migrations. Inject owner, clock and timezone. Keep rank calculations pure and versioned. Use SQLite foreign keys, short transactions and a single writer deployment.
- Compose builds Vite assets and serves them alongside /api/v1 through FastAPI on loopback. Mount /data for SQLite and backups. Run migrations once before serving. Dev uses Vite proxy. Test restart persistence and backup restoration before upgrades.
- Local mode resolves a fixed owner. Private hosting requires authenticated access at a reverse proxy or private network boundary with no direct public backend access. Restrict allowed origins and hosts. Before public launch require account authentication, per-owner isolation tests and hosted backups. Move to PostgreSQL for concurrent hosted writers. No shared anonymous database.

## Link preview

Browser → POST /previews → HTTPX → JobPosting JSON-LD → Open Graph and HTML heuristics → optional local model on extracted text → editable draft. Prefer structured values. Preserve source per field and show uncertain values. No model installation required. Plain-text paste fallback uses the same parser. Do not send user notes to a model.

Treat remote content as untrusted. Allow public HTTP(S) only. Reject credentials, internal and reserved addresses. Validate actual connection destination and each redirect, enforce egress restrictions, limit redirects to 3, decoded body to 2 MB and elapsed time to 8 seconds. No scripts, cookies, login bypass or raw HTML rendering. Apply the same constraints to logos. Avoid logging full URLs and descriptions. Return a manual draft on unsupported hosts or failures. No background crawling.
