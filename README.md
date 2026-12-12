# JobventureQuest

Local, single-profile application tracker. Paste a link to save a job. Apply opens the original listing. Applied records a cold submission today. Open the role or Update to change dates, method, milestones, availability and notes. Use Settings for goals and CSV/JSON transfers, and select the portrait to upload a character.

## Run

From the repository root with Docker Desktop running:

```powershell
docker compose up -d --build
```

Open http://127.0.0.1:8000. Stop with `docker compose stop`. Data is kept in the ignored ./data folder. Run only one server against that folder. Keep this local, since there is no account login. Public hosting is outside this build.

## Native Windows option

Use Python 3.13 and Node 24. After the first setup, only the last command is required unless dependencies or frontend code change.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r api/requirements.txt
npm.cmd --prefix web ci
npm.cmd --prefix web run build
.\.venv\Scripts\python.exe -m uvicorn main:app --app-dir api --host 127.0.0.1 --port 8000
```

For live frontend development use `npm.cmd --prefix web run dev` with the API running. The Vite proxy forwards /api. SQLite migrations run on startup. Override JVQ_DATA to use a separate data directory.

## Tests

```powershell
.\.venv\Scripts\python.exe -m pytest api -q
npm.cmd --prefix web test
npm.cmd --prefix web run build
npm.cmd --prefix web run e2e
```

Browser tests use Microsoft Edge on Windows and a temporary database on port 8179.

## Data

- Manual entry works offline. Link checks send the URL to the relevant external site. Company and title guesses are editable. Sites that require JavaScript or a login may supply no metadata. Already applied opens the editor directly. Use Check posting for enrichment there.
- CSV imports the exported column layout, skipping known IDs. JSON is a complete profile replacement, including removed entries, portrait and ledger. Settings previews counts before import. Restore writes a safety copy inside data. Protect these files as personal information.
- Job history and the signed XP ledger are stored locally. Record a response date explicitly to include it in response statistics. Editing milestones recalculates rewards.
- The dashboard-preview.html and row-preview.html files are standalone design artifacts with sample data. Use the server for persistent tracking.

## First build vs. roadmap

This is the local core. PRD.md and the design documents describe the broader target. The current React UI uses MUI for theme, drawers, buttons and notifications, CSS for the responsive job list, and a typed fetch client. No separate state library. The server uses one versioned profile snapshot, per-job SQLite rows with JSON event histories, a signed ledger and mutation keys. Preview uses urllib3 with pinned public endpoints plus Beautiful Soup. See API_SPEC.md for routes.

Still planned: standalone outreach and follow-up XP, full historical analytics and goal history, evolving rank artwork, advanced grid controls, automated salary/logo extraction, optional local AI, resume management, reminders, social features and authenticated hosting.
