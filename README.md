# FinSight

A student finance dashboard for tracking expenses, managing category budgets and planning daily spending between allowance payments.

[Step-by-step demo](docs/web-walkthrough.md) · [Automated checks](.github/workflows/checks.yml)

![FinSight with sample data](docs/screenshots/dashboard.png)

## Try the allowance planner

On the dashboard, choose **Plan my spending**. Enter the next allowance date, unpaid bills and savings still included in the balance. With LKR 18,000 available, LKR 5,000 in unpaid bills and LKR 3,000 reserved for savings, a 20-day plan gives LKR 500 per day.

New plans use income minus expenses for the current calendar month. Choose all-time to include previous months, or custom for a fixed amount you update manually. Existing plans keep the all-time calculation. The planner counts today through the day before the next allowance. It rounds down to cents and shows a shortfall if reserves exceed the balance. After paying a bill, reduce the unpaid amount in the plan to avoid counting it twice. Each account can save one plan and one optional savings goal. Update the saved amount manually to track progress.

Run the calculation tests from `finsight-frontend` with `node --experimental-strip-types --test tests/allowance.test.mjs`.

## Features

- JWT registration/sign-in, BCrypt password hashing, protected routes, and sign-out.
- Dashboard with current-month income, expenses, remaining amount, budget progress, recent transactions, and a calculated last-month summary.
- Transactions with optional descriptions, validation that rejects future dates, search/type/category/date filters, and 20-row pagination. Defaults to the first of this month through today; clearing filters reveals history.
- Budgets for active Expense categories, month/year selection, editing/deletion, and approaching/reached/exceeded feedback. Overspending never blocks expense entry.
- Personal Income/Expense categories. Six defaults are protected; custom categories can be renamed or archived without deleting historical associations.
- Analytics with 3/6/12-month periods, four summary cards, Income vs Expenses, Spending by Category, and a monthly financial breakdown.
- Profile with real full name and read-only email; name edits update the account header.
- Responsive FinSight green UI with loading, empty, validation, success, error, and retry states.

Savings messages are calculated from transactions, not stored as savings transactions. There is no carry-forward, bank connection, password reset, email-change workflow, or profile upload.

## Technology

| Layer | Stack |
| --- | --- |
| Frontend | React 19, TypeScript 6, Vite 8, Ant Design 6, React Router 7, Axios, Recharts |
| Backend | Java 25, Spring Boot 4.1, Spring Security, Spring Data JPA, Jakarta Validation, Actuator |
| Data | PostgreSQL; H2 for isolated automated tests |
| Auth | Signed Bearer JWTs, 24-hour expiry; BCrypt; tab-scoped sessionStorage |
| Deployment | Vercel static frontend, Render Docker backend, Neon PostgreSQL (see deployment guide) |

## Architecture

```text
React pages / forms
  -> authenticated Axios services
  -> Spring controllers + validated request DTOs
  -> services (JWT user identity, ownership and business rules)
  -> JPA repositories -> PostgreSQL
```

The backend derives ownership from the authenticated JWT. Client-supplied IDs cannot choose another user's account. Financial responses omit user/password details. The frontend never holds database or signing credentials.

```text
finsight-frontend/   React source, Vite setup, public assets, Vercel routing
finsight-backend/    Spring source, Maven wrapper, Dockerfile, deployment SQL
  deploy/schema.sql Explicit initial PostgreSQL schema for an EMPTY database
  src/test/         Security, validation, ownership, profile and report tests
docs/               Learning notes and deployment audit
DEPLOYMENT.md       Hosting, configuration, database setup and release checklist
```

## Local setup

Prerequisites: Java 25, Node.js 24 LTS (or a supported Node >=22.12), PostgreSQL, Git. Maven is supplied by the wrapper.

1. Clone this repository and open its root.
2. Create an empty local PostgreSQL database named `finsight`, using your normal PostgreSQL administration tool. Do not drop or reset an existing database.
3. Copy `finsight-backend/.env.example` to `finsight-backend/.env`. Set your local database values and a privately generated random JWT key of at least 32 UTF-8 bytes. Never commit this file. The local default profile reads it as Java properties: no quotes or `export`.
4. Run the backend from its directory:

   ```powershell
   cd finsight-backend
   .\mvnw.cmd spring-boot:run
   ```

   With no explicit profile, local Hibernate schema updates remain enabled. Production uses schema validation only. The API normally listens on port 8080.

5. In another terminal, start the frontend:

   ```powershell
   cd finsight-frontend
   Copy-Item .env.example .env.local
   npm ci
   npm run dev
   ```

   Open the URL printed by Vite. Local `/api` calls are proxied to port 8080. Register an account and sign in; new registrations receive their six personal default categories.

For macOS/Linux use `./mvnw` instead of `.\mvnw.cmd`. If needed, run `chmod +x mvnw` first. Real credentials stay in ignored environment files or the host's secret settings; `.env*.example` files contain no secrets.

## Testing and production builds

Backend tests use an isolated in-memory H2 database and do not import local `.env`:

```powershell
cd finsight-backend
.\mvnw.cmd clean verify
```

Frontend checks:

```powershell
cd finsight-frontend
npm ci
npm run lint
# Set a real HTTPS backend origin before a production build:
$env:VITE_API_BASE_URL = 'https://your-api.onrender.com'
npm run build
npm audit
```

A production build fails when the API origin is missing or is an unsafe/non-HTTPS public origin. `/` is allowed only for a host with a separately configured same-origin API proxy; Vercel's supplied setup uses an absolute HTTPS API origin. Build variables are public and are fixed at build time. Never put JWT keys, tokens, or database credentials in `VITE_*` variables.

Build output is `finsight-frontend/dist`. Use `npm run preview` only for local preview, never as the hosted production server. Run the manual two-user smoke test in [DEPLOYMENT.md](DEPLOYMENT.md) against real PostgreSQL before sharing a deployment.

## API overview

| Endpoint | Purpose |
| --- | --- |
| `POST /api/auth/register`, `POST /api/auth/login` | Public authentication |
| `GET /api/profile`, `PUT /api/profile` | Read current account / update name only |
| `GET/POST /api/transactions`, `GET/PUT/DELETE /api/transactions/{id}` | Personal transactions |
| `GET/POST /api/budgets`, `GET/PUT/DELETE /api/budgets/{id}` | Personal budgets |
| `GET/POST /api/categories`, `PUT /api/categories/{id}`, `PATCH /api/categories/{id}/archive` | Category management |
| `GET /api/dashboard` | Current reporting month dashboard |
| `GET /api/analytics?months=3` | Period analytics (API supports 1–24 months) |
| `GET, PUT, DELETE /api/allowance` | Read, save or clear your plan and goal |
| `GET /actuator/health` | Public operational status only, no component details |

Category listing defaults to active categories; `?includeArchived=true` supports the management page. Budgets require an active Expense category even on edit. Transaction edits may retain their existing archived category. Reported money is LKR with two-decimal presentation; the deployment timezone defaults to Asia/Colombo.

## Scope and limitations

This is a portfolio foundation, not a bank-grade financial service. Transaction lists currently load the user's full history and filter/page in the browser. JWTs have no server-side revocation or refresh flow. Public registration/login need host-level abuse/rate controls before broad public use. Schema changes are reviewed and applied manually; there is no automatic migration framework. Free hosts have sleeping services and quotas. Savings are a planning reserve only. There is no automatic rollover.

See [DEPLOYMENT.md](DEPLOYMENT.md) for deployment steps and [docs/RELEASE_REVIEW.md](docs/RELEASE_REVIEW.md) for the release audit and Git inventory.
