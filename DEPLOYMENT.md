# Deploying FinSight

Prepared 22 October 2026. No deployment, commit, push, hosted database change, or secret upload is performed by these instructions. Complete the checks and run the release steps yourself when ready.

## Recommended free-tier portfolio setup

| Component | Service | Why / important limits |
| --- | --- | --- |
| React static files | Vercel Hobby | Vite support and managed HTTPS; Hobby is for eligible personal, non-commercial use. Set the project root to `finsight-frontend`. |
| Spring Boot API | Render Free Web Service, Docker runtime | Uses the included Java 25 Dockerfile; free services sleep after 15 minutes without traffic and can take about a minute to wake. Quotas apply. |
| PostgreSQL | Neon Free | Persistent managed Postgres with TLS and a free allowance; compute can sleep and storage/compute/restore allowances are limited. Use a small connection pool and keep independent backups. |

Do not use Render's free PostgreSQL database for persistent portfolio history: its free database expires after 30 days. Free plans are suitable for a learning demo, not guaranteed availability for important financial records. Confirm current plan terms and spending limits before creation.

Official references (checked for this preparation): [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite), [Vercel Hobby](https://vercel.com/docs/plans/hobby), [Render Docker](https://render.com/docs/docker), [Render Free limits](https://render.com/docs/free), [Neon plans](https://neon.com/docs/introduction/plans), [Neon Java/JDBC](https://neon.com/docs/guides/java).

## 1. Review and commit locally, when ready

The current working tree contains earlier feature work as well as deployment preparation. The entire frontend and several Profile files were untracked at the start of this audit. Review [docs/RELEASE_REVIEW.md](docs/RELEASE_REVIEW.md) and `git status --short --untracked-files=all`; committing only previously tracked backend files would omit the application UI.

Run from the repository root:

```powershell
git status --short --untracked-files=all
git diff --check
git diff --stat
git check-ignore finsight-backend/.env finsight-frontend/.env.local finsight-frontend/.env.production
# Examples should be the ONLY environment files eligible for staging:
git ls-files -- '*.env*'
```

Inspect the new/untracked source and configuration files in your editor too (`git diff` does not show untracked file content). Do not display or paste real `.env` values. If a real secret ever entered history, rotate it and plan a deliberate history cleanup before publishing; `.gitignore` does not erase historical commits.

After reviewing all intended changes, these commands stage the project while respecting ignore rules. They are provided for you; they have not been run automatically:

```powershell
# Optional: create a release-preparation branch first.
git switch -c codex/deployment-readiness
git add -- .gitignore README.md DEPLOYMENT.md docs finsight-backend finsight-frontend
git diff --cached --check
git diff --cached --name-only
# Confirm no .env, node_modules, target, dist, credentials, dumps or private keys appear.
git diff --cached
# Only after your review:
git commit -m "Prepare FinSight for deployment"
git push -u origin HEAD
```

Do not use `git add -f`. Merge the reviewed branch through your normal process before choosing it as a host's deployment branch. Configure automatic deploys deliberately; disable them while provisioning so a push does not release an incomplete configuration.

## 2. Provision PostgreSQL

1. Create a Neon Free project in a region near your backend. Use a new database for the first deployment; this guide never resets the local finance database.
2. Save the connection values in a password manager or hosting secret settings. Separate the host, database, role name and role credential.
3. For a **new, empty database only**, run `finsight-backend/deploy/schema.sql` in Neon's SQL Editor. The script is transactional and contains no user/sample financial data. It deliberately fails if tables already exist.
4. Use a JDBC URL, not a `postgres://` URL, in the backend. For example:

   ```text
   jdbc:postgresql://YOUR_NEON_HOST:5432/neondb?sslmode=require
   ```

   Use the exact host and database supplied by Neon. Leave username and credential out of the URL; use DB_USERNAME and DB_PASSWORD instead. TLS is required. Use `verify-full` with the appropriate trusted certificate configuration when you require hostname/certificate verification; `require` encrypts transport but is not equivalent to `verify-full` verification.
5. A direct endpoint is sufficient for one small API instance (pool maximum 5). A provider-supplied pooled endpoint is also possible; copy its hostname exactly rather than guessing it. Do not use the compute host's local filesystem for database storage.
6. Prefer a separate runtime database role with schema USAGE, table SELECT/INSERT/UPDATE/DELETE, and identity-sequence USAGE/SELECT privileges. Apply schema changes with a separate migration/admin role. Do not give the runtime role superuser or database-creation permissions.

### Existing local data or an existing hosted database

Back up and test a restore into a separate database before importing personal history. Do not run the initial schema script over existing tables, and do not set Hibernate to `create`, `create-drop`, or `update` on a populated production database.

Use `pg_dump`/`pg_restore` with connection values supplied privately (for example PGPASSWORD from your password manager), never pasted into commands, URLs, logs, or Git. Dumps are ignored but still sensitive. Compare the restored schema with `deploy/schema.sql` and test the production profile against the copy. Legacy schemas may need reviewed additions such as `user_id`, `is_default`, or `archived`; no ownership is automatically assigned. Do not bulk-assign unowned legacy data to a new login.

Subsequent releases need reviewed SQL changes and backups before deploy. This project intentionally uses a manual initial schema plus Hibernate validation, not an automatic migration tool.

## 3. Configure and deploy the Spring Boot backend

In Render, create a Web Service from the reviewed repository/branch:

| Setting | Value |
| --- | --- |
| Root Directory | `finsight-backend` |
| Language / Runtime | Docker |
| Dockerfile Path (relative to root directory) | `./Dockerfile` |
| Docker build context | `.` within `finsight-backend` |
| Instance | Free for a portfolio demo |
| Health Check Path | `/actuator/health` |
| Auto Deploy | Disable during setup; enable only after the smoke test if desired |

Do not add a custom Java start command to this Docker service: its Dockerfile already defines it. It builds the executable JAR in a JDK stage and runs Java 25 as a non-root user. The final image receives no `.env` files. The Docker build skips tests to save build time; run the release tests separately before pushing.

Enter these in Render's environment settings (copy names from `.env.production.example`; do not upload real `.env` files):

| Variable | Value |
| --- | --- |
| `SPRING_PROFILES_ACTIVE` | `prod` |
| `DB_URL` | Your TLS-enabled `jdbc:postgresql://...` connection URL |
| `DB_USERNAME` | Runtime Postgres role name |
| `DB_PASSWORD` | Runtime role credential, entered privately |
| `JWT_SECRET` | A newly generated cryptographically random signing key, at least 32 UTF-8 bytes |
| `CORS_ALLOWED_ORIGINS` | Exact final frontend origin, e.g. `https://your-finsight.vercel.app` |
| `TZ` | `Asia/Colombo` (also the Docker default) |

Render injects PORT; the backend listens on it. Do not hard-code a host port in the start command. The Dockerfile limits Java heap as a percentage of available memory; monitor the free instance for memory pressure.

Generate the production signing key in a password manager or secure random generator. A locally generated Base64 value from at least 32 random bytes is suitable. Store it privately and keep it stable across restarts. Do not reuse a test fixture, project name, local development key, or any published example. Rotating it signs every user out.

CORS origins are a comma-separated allowlist with **no trailing slash, path, wildcard, credentials, or query string**. Public origins must use HTTPS. Add a specific preview origin only if you intentionally allow that preview to use this backend. Do not allow every `*.vercel.app` deployment.

The `prod` profile never imports the local `.env`. It requires database settings, hides SQL and error internals, exposes only status-level health, limits connections, and runs `ddl-auto=validate`. A missing schema is a setup error: apply the reviewed schema, never bypass it with destructive DDL settings.

On successful deployment, `https://YOUR_API.onrender.com/actuator/health` should return `{"status":"UP"}`. A request to `/api/profile` without a token must still return 401. Health includes the database check but never exposes credentials or component details. Do not open `/actuator/env`, metrics, or other management endpoints publicly.

## 4. Configure and deploy the React frontend

Create/import a Vercel project from the reviewed repository:

| Setting | Value |
| --- | --- |
| Root Directory | `finsight-frontend` |
| Framework Preset | Vite |
| Node.js | 24.x (matching `.nvmrc`) |
| Install command | `npm ci` |
| Build command | `npm run build` |
| Output Directory | `dist` |
| Public build variable | `VITE_API_BASE_URL=https://YOUR_API.onrender.com` |

Set the variable for the intended Production environment before building. Include neither `/api` nor credentials. Every `VITE_*` variable becomes readable in the browser bundle; only the public backend origin belongs there. Do not add DB_PASSWORD or JWT_SECRET to frontend settings.

The included `vercel.json` rewrites SPA routes to `/index.html`, so direct loads/reloads of `/dashboard`, `/transactions`, `/budgets`, `/analytics`, `/categories` and `/profile` work. Static assets continue to be served by Vercel. The app calls the separate HTTPS API origin and does not depend on Vite's development proxy.

After Vercel assigns the final production URL, update the backend's CORS_ALLOWED_ORIGINS to exactly match it and restart/redeploy the backend. Rebuild the frontend whenever VITE_API_BASE_URL changes. Do not serve Vite dev or preview servers in production.

For another static host, use the same `dist` output and configure an SPA fallback explicitly. `/` as an API base is supported only if that host really reverse-proxies `/api` to the backend; the supplied Vercel setup does not provide such a proxy.

## 5. Release checks

Before hosting:

```powershell
cd finsight-backend
.\mvnw.cmd clean verify
cd ../finsight-frontend
npm ci
npm run lint
$env:VITE_API_BASE_URL = 'https://YOUR_API.onrender.com'
npm run build
npm audit
```

Use only a real or test public origin for build validation; it is not a secret. Do not commit built files. The build intentionally rejects missing, localhost, non-HTTPS or credential-bearing public API URLs. A large-chunk Vite warning is currently non-blocking; bundle optimization is outside this deployment-only pass.

If Docker is available, validate the image **locally** before asking a host to build it:

```powershell
cd finsight-backend
docker build -t finsight-api:release .
# Run with privately supplied production variables, a disposable database,
# PORT=8080 and -p 8080:8080. Do not connect a test image to your live finance DB.
```

The local audit validates the production JAR and database schema separately. If Docker is not installed, image execution must still be verified on a Docker-enabled machine or in Render's build logs. No hosted success is implied by local tests.

### Hosted smoke test (two accounts)

- Health returns UP over HTTPS; financial/profile endpoints return 401 without a valid JWT; unapproved CORS origins are rejected.
- Register a disposable demo account, sign in, reload a protected route directly, and confirm sign-out clears the session. Never expose a real person's transactions in demo screenshots.
- Check Dashboard loading/empty/error states; create Income and Expense transactions, and verify current-month totals, remaining amount, charts and last-month summary agree with dates.
- Check Transactions defaults to this month, has working 20-row pagination/filters, blocks future entry dates, and refresh resets defaults. Add/edit/delete must persist after reload.
- Check budgets accept only active Expense categories; warn correctly at 80%, 100%, and above; overspending never blocks transactions.
- Check defaults cannot change/archive; custom category archive preserves history and removes new-entry choices. Old transaction edits may retain an archived category; budget edits require an active Expense replacement.
- Switch Analytics 3/6/12-month periods and compare summary/table/category totals. Profile name edits must update the header; email stays read-only.
- Sign in as the second account and verify the first account's records are invisible and direct foreign IDs return 404.
- Test 390px/320px layouts, reloads, failed API calls, and expiry/sign-out.
- On free Render, allow for cold starts. The frontend has a 15-second API timeout; the first attempt can fail while the service wakes, then Retry should work. Check health/wait for wake-up before a demo; do not add artificial keepalive traffic.

### Operational security and rollback

Before broad public use, configure abuse/rate controls for registration/login at your gateway/host and monitor auth failures. The API has no built-in rate limiter or JWT revocation/refresh. CORS is a browser control, not API authentication or an abuse defense. Configure backups, quota/billing notifications, and avoid logging request bodies, Authorization headers, connection strings or secrets.

If an application deploy fails, roll back to the last compatible commit/image, keeping the database and signing key intact. Revert environment changes separately. Do not drop data or set `ddl-auto=create` to recover. Restore a database backup only after explicit review and a tested recovery plan. Never undo a schema change blindly while old/new instances may still be running.

Remaining hosting actions belong to you: choose service accounts/regions, set private secrets and final URLs, initialize or carefully restore PostgreSQL, build/run the image, deploy, then complete the hosted smoke test. Nothing is committed, pushed or deployed automatically.
