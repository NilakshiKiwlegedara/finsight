# FinSight frontend

React + TypeScript + Vite frontend using Ant Design, React Router, Axios and Recharts. It includes Dashboard, Transactions, Budgets, Analytics, Categories, and Profile in the existing responsive FinSight layout.

See the [root README](../README.md) for features, architecture and testing, and [DEPLOYMENT.md](../DEPLOYMENT.md) for production setup. These are the current sources of truth; earlier walkthrough notes describe implementation stages.

## Local use

```powershell
Copy-Item .env.example .env.local
npm ci
npm run dev
```

The local Vite proxy forwards `/api` to `VITE_API_PROXY_TARGET` (default localhost:8080). Axios adds the JWT to protected requests. JWTs use sessionStorage and are cleared on sign-out, expiry or protected 401 responses.

## Checks

```powershell
npm run lint
$env:VITE_API_BASE_URL = 'https://your-api.onrender.com'
npm run build
npm audit
```

`VITE_API_BASE_URL` is the public API origin, without `/api`. Set it before building; changing the hosted variable requires a rebuild. `/` is supported only when your production host explicitly proxies `/api`; Vite's development proxy is not included in `dist`.

For Vercel, set root directory `finsight-frontend`, framework Vite, build `npm run build`, output `dist`. Included `vercel.json` supports direct route reloads. All VITE variables are public. Never add secrets to them.

The `.nvmrc` selects Node 24. Environment files, node_modules, dist and Vercel local credentials are ignored. Only example environment files should enter Git.
