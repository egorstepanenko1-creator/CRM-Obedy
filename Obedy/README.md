## Ready-meal delivery monorepo

This repository contains a monorepo for a ready-meal delivery system:
- Node.js + Express + Prisma API (`apps/api`)
- Next.js PWA client + admin panel (`apps/web`)
- Shared types and validation (optional, `packages/shared`)

### Prerequisites

- Node.js 20+
- npm 10+
- Docker + Docker Compose

### Getting started (local)

See **docs/dev-start.md** for the stable 3-command flow (install → db up → npm run dev).

1. Copy `.env.example` to `.env` and adjust values if needed.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Setup database and run migrations/seed:
   ```bash
   cd apps/api
   npx prisma migrate dev --name init
   npm run seed
   ```
4. Run services:
   ```bash
   npm run dev
   ```

### Docker

To run all services via Docker:

```bash
docker compose up --build
```

API will be available on `http://localhost:4000`, web app on `http://localhost:3005` (see `apps/web/package.json`).

### Frontend without API (mock mode)

To run the web app with fixture data when the API is unavailable:

```bash
# From repo root (PowerShell use ; instead of &&)
cd apps/web
NEXT_PUBLIC_USE_MOCK=true npm run dev
```

Or from root:

```bash
NEXT_PUBLIC_USE_MOCK=true npm run dev:web
```

With real API:

```bash
NEXT_PUBLIC_USE_MOCK=false NEXT_PUBLIC_API_BASE_URL=http://localhost:4000 npm run dev:web
```

See `docs/frontend-ux-checklist.md` for the full UX checklist and run options.

### Админка (вход локально)

- Откройте `/admin/login`. В dev-режиме при включённом dev-доступе доступна кнопка **«Dev login»** — один клик, без ввода телефона/кода (требуется запущенный API с маршрутом `POST /auth/dev-bypass`). Альтернатива: введите тестовый телефон и код из подсказки на странице (например `9821005974` / `0000`), затем «Войти» — редирект в `/admin/dashboard`.

