# Release readiness review

Audit date: 22 October 2026. Scope: the full FinSight frontend/backend, configuration, Git hygiene, dependency advisories, documentation, and release smoke tests. No commit, push, hosting deployment, remote database change, secret rotation or feature redesign was performed.

## Outcome

The application and production configuration are ready for a controlled portfolio deployment once the owner provisions hosts, applies/reviews the database schema, supplies private environment settings, validates the Docker image on a Docker-enabled host, and performs the hosted smoke test. This is not a claim of bank-grade security or guaranteed free-tier availability.

## Release-blocking findings corrected

- Frontend environment files were not ignored. Added root/frontend rules for real environment files, deployment credentials, private keys and generated outputs; only secret-free environment examples remain eligible for Git.
- PostgreSQL URL and username were tied to the local machine. They now support environment settings; production requires DB_URL, DB_USERNAME and DB_PASSWORD without a localhost fallback.
- A static frontend cannot use Vite's development API proxy after deployment. Added a production build configuration guard, public API origin examples, Vercel SPA route rewrites, and exact-origin backend CORS support for Bearer authentication.
- Production inherited automatic Hibernate schema updates and SQL logging. Production now uses `validate`, disables automatic SQL initialization and SQL logging, hides framework error internals and limits the connection pool. Local development behavior remains compatible.
- Local `.env` import is now confined to the default profile. The production profile receives secrets from the environment and never imports the developer's local file.
- Added a minimal status-only Actuator health endpoint for host checks; management details/environment and financial endpoints remain protected. Added CORS/authentication/health tests.
- Added a non-root Java 25 multi-stage Docker build, limited heap settings, a safe explicit initial PostgreSQL schema, and deployment templates. No existing financial data is migrated or altered automatically.
- npm advisory audit found high-severity issues in Vite 8.3.2 and follow-redirects 1.16.0. Applied compatible updates to Vite 8.3.5 and follow-redirects 1.16.1 with the lockfile; final audit reports zero known advisories.
- Replaced outdated component READMEs and added a root README, screenshot placeholders and a complete deployment guide matching the current application.

## Security / source review

- Verified request DTOs, JWT signature/expiry checks, BCrypt handling, current-user lookup, ownership checks, category restrictions, profile field restrictions and sanitized API errors.
- Checked frontend protected routes, token expiry/401 handling, API configuration, forms, reporting pages, category/archive behavior and routes. Active routes are implemented; the unused PlaceholderPage component is not routed and was left alone.
- No tracked real environment file, private key or database dump was found. Known local secret values were checked without printing them; example files have blank secret fields. Tracked secret/config paths in history were reviewed; no real environment-file history entry or hardcoded credential/key assignment was identified in that targeted scan. This is not an external full-history secret-scanner certification.
- Remaining localhost references are deliberate local-development defaults/examples. Production database properties require explicit values; production frontend builds reject localhost and unsafe public origins. UI financial values come from real API responses or derived real transaction totals.
- No savings storage, carry-forward, bank integration, email verification/change, password reset or token refresh was added. These are deliberate exclusions, not hidden completed features.

## Verification results

| Check | Result |
| --- | --- |
| Initial backend suite | 44 tests passed |
| Final backend `mvnw clean verify` | 47 tests passed, executable JAR built |
| New deployment tests | Allowed/denied CORS preflight, JWT still required, health public without details, other management endpoints protected |
| PostgreSQL schema | `deploy/schema.sql` applied to a disposable local PostgreSQL 18.6 database; production JAR started with `ddl-auto=validate` |
| Real API smoke | Registration/login, six defaults, ownership isolation, transaction/budget writes, Income-category budget rejection, reports, CORS and health passed |
| Built frontend smoke | Built JS + actual production JAR/PostgreSQL responses; Dashboard, Transactions/direct reload, Budgets, Analytics periods, Categories, Profile/header update, sign-out and 390/320px layouts passed |
| Frontend `npm ci` | Clean lockfile install succeeded |
| Frontend lint/build | Passed after fixes with a test HTTPS backend origin |
| Build configuration guard | Missing API origin, HTTP localhost/public origin, origin with path and origin with credentials all rejected |
| `npm audit` | 0 known vulnerabilities after fixes (production and development dependencies) |
| Git hygiene | Real environment files, build outputs and local deployment state ignored; examples allowed; `git diff --check` passed |
| Cleanup | Test API/preview processes stopped and only the disposable release-test database removed; existing finance database untouched |

The built-browser smoke used an HTTPS test API hostname bridged in Playwright to the actual local production JAR. No fake financial responses were supplied. It verifies built application integration, not the DNS/TLS or SPA routing behavior of a live Vercel/Render deployment. Those still require the hosted smoke test.

Docker is not installed in this environment, so the Dockerfile was reviewed but the image was not built or executed. PostgreSQL TLS to a hosted Neon instance, provider settings, email/domain choices and actual hosted cold-start behavior remain owner-run deployment checks. The backend dependencies were reviewed in source/configuration; no dedicated full backend CVE/SCA scan was performed.

## Non-blocking limitations / before broad public use

- Configure registration/login abuse and rate controls at a gateway/host before broad public access; no application rate limiter, JWT revocation or token refresh exists.
- Static Vite build retains a large-chunk warning. It builds successfully; bundle redesign was intentionally excluded.
- Transactions fetch the user's full history before browser filtering/pagination. Suitable for the current portfolio scale; server pagination is future work.
- Database upgrades are manual reviewed SQL with backups, not an automatic migration framework. Initial schema is for empty databases only; existing data requires backup/restore review.
- Free services have quotas and cold starts. The existing 15-second API timeout can require Retry after a sleeping Render service wakes.
- Existing accounts without personal default categories are not automatically backfilled. Unowned legacy rows are deliberately hidden; no owner is guessed or reassigned.
- Optional transaction descriptions, historical archived associations and existing calculation behavior are preserved. No business rules were changed during this release-only pass.

## Git status before this audit

There were 13 modified tracked backend files:

```text
finsight-backend/README.md
finsight-backend/src/main/java/com/finsight_backend/controller/CategoryController.java
finsight-backend/src/main/java/com/finsight_backend/dto/TransactionRequest.java
finsight-backend/src/main/java/com/finsight_backend/entity/Category.java
finsight-backend/src/main/java/com/finsight_backend/repository/BudgetRepository.java
finsight-backend/src/main/java/com/finsight_backend/repository/CategoryRepository.java
finsight-backend/src/main/java/com/finsight_backend/repository/TransactionRepository.java
finsight-backend/src/main/java/com/finsight_backend/service/BudgetService.java
finsight-backend/src/main/java/com/finsight_backend/service/CategoryService.java
finsight-backend/src/main/java/com/finsight_backend/service/TransactionService.java
finsight-backend/src/test/java/com/finsight_backend/ApiQualityTests.java
finsight-backend/src/test/java/com/finsight_backend/FinancialReportTests.java
finsight-backend/src/test/java/com/finsight_backend/UserOwnershipTests.java
```

The entire `finsight-frontend/`, `docs/transactions-walkthrough.md`, and four backend Profile files (controller, request/response DTOs, service) were also untracked. This work predates deployment preparation and remains in place. No files were staged by this audit. Review all intended files before committing; deploying only the tracked backend would omit the frontend and Profile implementation.

## Final uncommitted inventory

The following snapshot includes prior feature work plus deployment preparation; `M` means modified tracked file, `??` means untracked. Ignored local secrets, dependencies and build artifacts are intentionally absent. Run `git status --short --untracked-files=all` for the live list.

```text
 M finsight-backend/.env.example
 M finsight-backend/.gitignore
 M finsight-backend/README.md
 M finsight-backend/pom.xml
 M finsight-backend/src/main/java/com/finsight_backend/config/SecurityConfig.java
 M finsight-backend/src/main/java/com/finsight_backend/controller/CategoryController.java
 M finsight-backend/src/main/java/com/finsight_backend/dto/TransactionRequest.java
 M finsight-backend/src/main/java/com/finsight_backend/entity/Category.java
 M finsight-backend/src/main/java/com/finsight_backend/repository/BudgetRepository.java
 M finsight-backend/src/main/java/com/finsight_backend/repository/CategoryRepository.java
 M finsight-backend/src/main/java/com/finsight_backend/repository/TransactionRepository.java
 M finsight-backend/src/main/java/com/finsight_backend/service/BudgetService.java
 M finsight-backend/src/main/java/com/finsight_backend/service/CategoryService.java
 M finsight-backend/src/main/java/com/finsight_backend/service/TransactionService.java
 M finsight-backend/src/main/resources/application.properties
 M finsight-backend/src/test/java/com/finsight_backend/ApiQualityTests.java
 M finsight-backend/src/test/java/com/finsight_backend/FinancialReportTests.java
 M finsight-backend/src/test/java/com/finsight_backend/UserOwnershipTests.java
?? .gitignore
?? DEPLOYMENT.md
?? README.md
?? docs/RELEASE_REVIEW.md
?? docs/screenshots/README.md
?? docs/transactions-walkthrough.md
?? finsight-backend/.dockerignore
?? finsight-backend/.env.production.example
?? finsight-backend/Dockerfile
?? finsight-backend/deploy/schema.sql
?? finsight-backend/src/main/java/com/finsight_backend/config/CorsConfig.java
?? finsight-backend/src/main/java/com/finsight_backend/controller/ProfileController.java
?? finsight-backend/src/main/java/com/finsight_backend/dto/ProfileRequest.java
?? finsight-backend/src/main/java/com/finsight_backend/dto/ProfileResponse.java
?? finsight-backend/src/main/java/com/finsight_backend/service/ProfileService.java
?? finsight-backend/src/main/resources/application-default.properties
?? finsight-backend/src/main/resources/application-prod.properties
?? finsight-backend/src/test/java/com/finsight_backend/DeploymentSecurityTests.java
?? finsight-frontend/.env.example
?? finsight-frontend/.env.production.example
?? finsight-frontend/.gitignore
?? finsight-frontend/.nvmrc
?? finsight-frontend/README.md
?? finsight-frontend/eslint.config.js
?? finsight-frontend/index.html
?? finsight-frontend/package-lock.json
?? finsight-frontend/package.json
?? finsight-frontend/public/favicon.svg
?? finsight-frontend/src/App.tsx
?? finsight-frontend/src/components/Brand.tsx
?? finsight-frontend/src/components/PlaceholderPage.tsx
?? finsight-frontend/src/components/ProtectedRoute.tsx
?? finsight-frontend/src/components/analytics/AnalyticsCharts.tsx
?? finsight-frontend/src/components/auth/GrowthIllustration.tsx
?? finsight-frontend/src/components/auth/LeafBrand.tsx
?? finsight-frontend/src/components/budgets/BudgetForm.tsx
?? finsight-frontend/src/components/categories/CategoryForm.tsx
?? finsight-frontend/src/components/dashboard/BudgetProgress.tsx
?? finsight-frontend/src/components/dashboard/CategorySpending.tsx
?? finsight-frontend/src/components/dashboard/DashboardLoading.tsx
?? finsight-frontend/src/components/dashboard/DashboardSummary.tsx
?? finsight-frontend/src/components/dashboard/IncomeExpenses.tsx
?? finsight-frontend/src/components/dashboard/LastMonthSummary.tsx
?? finsight-frontend/src/components/dashboard/RecentTransactions.tsx
?? finsight-frontend/src/components/transactions/TransactionForm.tsx
?? finsight-frontend/src/index.css
?? finsight-frontend/src/layouts/AppLayout.tsx
?? finsight-frontend/src/layouts/AuthLayout.tsx
?? finsight-frontend/src/layouts/LoginVisualLayout.tsx
?? finsight-frontend/src/main.tsx
?? finsight-frontend/src/pages/analytics/AnalyticsPage.tsx
?? finsight-frontend/src/pages/analytics/analytics.css
?? finsight-frontend/src/pages/auth/AuthPage.tsx
?? finsight-frontend/src/pages/budgets/BudgetsPage.tsx
?? finsight-frontend/src/pages/budgets/budgets.css
?? finsight-frontend/src/pages/categories/CategoriesPage.tsx
?? finsight-frontend/src/pages/categories/categories.css
?? finsight-frontend/src/pages/dashboard/DashboardPage.tsx
?? finsight-frontend/src/pages/profile/ProfilePage.tsx
?? finsight-frontend/src/pages/profile/profile.css
?? finsight-frontend/src/pages/transactions/TransactionsPage.tsx
?? finsight-frontend/src/services/analytics.ts
?? finsight-frontend/src/services/api.ts
?? finsight-frontend/src/services/auth.ts
?? finsight-frontend/src/services/budgets.ts
?? finsight-frontend/src/services/categories.ts
?? finsight-frontend/src/services/dashboard.ts
?? finsight-frontend/src/services/profile.ts
?? finsight-frontend/src/services/transactions.ts
?? finsight-frontend/src/types/analytics.ts
?? finsight-frontend/src/types/auth.ts
?? finsight-frontend/src/types/budgets.ts
?? finsight-frontend/src/types/categories.ts
?? finsight-frontend/src/types/dashboard.ts
?? finsight-frontend/src/types/profile.ts
?? finsight-frontend/src/types/transactions.ts
?? finsight-frontend/src/utils/apiError.ts
?? finsight-frontend/src/utils/format.ts
?? finsight-frontend/src/utils/token.ts
?? finsight-frontend/tsconfig.app.json
?? finsight-frontend/tsconfig.json
?? finsight-frontend/tsconfig.node.json
?? finsight-frontend/vercel.json
?? finsight-frontend/vite.config.ts
```
