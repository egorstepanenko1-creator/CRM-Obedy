# Dev start (stable)

## Prerequisites

- Node.js 20+
- npm 11+ (or 10+; workspace scripts work without `--workspace` now)
- Docker + Docker Compose (for DB)

## 3 commands to run

```bash
# 1. Install dependencies
npm install

# 2. Start PostgreSQL (from repo root)
docker compose up -d db

# 3. Start API + Web (from repo root)
npm run dev
```

- API: http://localhost:4000  
- Web: http://localhost:3005

## Optional: run API or Web only

```bash
npm run dev:api   # API only (apps/api)
npm run dev:web   # Web only (apps/web)
```

Scripts use `cd apps/... && npm run dev` so they work on npm 11 without workspace flags.

## First-time DB setup

```bash
cd apps/api
npx prisma migrate deploy
npm run seed
```

## Web without API (mock)

```bash
NEXT_PUBLIC_USE_MOCK=true npm run dev:web
```

Or from root: `cd apps/web && NEXT_PUBLIC_USE_MOCK=true npm run dev`

## Prod-like run (build + start)

```bash
# 1. Build API + Web
npm run build

# 2. DB up (if not already)
docker compose up -d db

# 3. Run API (from repo root)
cd apps/api && npm run start

# 4. In another terminal: run Web
cd apps/web && npm run start
```

Web will listen on port 3000 (Next.js default). Set `PORT` for API if needed (default 4000). For full prod deploy see `deploy/` and `docs/release-checklist.md`.
