# Day 1 — Production foundation

Goal: a production contour you can deploy to, and that n8n/VK can connect to.

---

## End-of-day result

- [ ] Hosting chosen (VPS or managed)
- [ ] Domains/subdomains (or DNS plan): `api.<domain>`, `app.<domain>`, `n8n.<domain>`
- [ ] Production Postgres up (password + backup plan)
- [ ] Reverse proxy + HTTPS
- [ ] Containers running: **api**, **web**, **n8n**
- [ ] `API_BASE_URL` is real (https) and reachable from outside
- [ ] `n8n.<domain>` opens and is protected by password

If this is done, tomorrow you can connect VK and run workflows.

---

## 1) DevOps — production infrastructure

### 1.1 Deploy scheme (recommended)

**One VPS + docker-compose.**

Components:

- **nginx** — reverse proxy + SSL
- **api** — Node (this repo)
- **web** — Next.js PWA + admin
- **postgres** — main app DB
- **n8n** + **n8n-db** — automation (separate DB)

### 1.2 Domains

Create three subdomains (DNS A records to the VPS):

- `api.<domain>` → backend
- `app.<domain>` → PWA + admin
- `n8n.<domain>` → n8n UI

### 1.3 SSL

- Let's Encrypt (e.g. certbot) or Nginx Proxy Manager.
- n8n and VK callback require HTTPS.

### 1.4 Steps (summary)

1. Clone repo on VPS, copy `.env.production.example` → `.env.production`, fill all values.
2. In `deploy/nginx/nginx.conf` replace `example.com` with your domain.
3. Obtain SSL certs; put `fullchain.pem` and `privkey.pem` in `deploy/nginx/ssl/`.  
   (For first run without SSL, use `deploy/nginx/nginx.conf.http-only` and rename to `nginx.conf`; then switch to SSL config when ready.)
4. From repo root, build and start the stack, then run migrations and seed:

   ```bash
   cd deploy && docker compose -f docker-compose.prod.yml --env-file ../.env.production up -d --build
   docker compose -f docker-compose.prod.yml --env-file ../.env.production run --rm api npx prisma migrate deploy
   docker compose -f docker-compose.prod.yml --env-file ../.env.production exec api npm run seed
   ```

   (If you prefer to run migrations from the host: set `DATABASE_URL` to the prod DB and run `cd apps/api && npx prisma migrate deploy`.)

### 1.5 Step‑by‑step VPS setup (from clean server)

Assumes: you have SSH access and a bare Ubuntu/Debian VPS.

1. **Prepare DNS**
   - Create A‑records for `api.<domain>`, `app.<domain>`, `n8n.<domain>` → VPS IP.
2. **Install Docker + docker compose plugin**
   - Follow official docs (`https://docs.docker.com/engine/install/`).
   - Verify: `docker --version` and `docker compose version` work.
3. **Clone repo and prepare env**
   - `git clone <this-repo-url> ready-meals && cd ready-meals`
   - `cp .env.production.example .env.production` and fill **all** values (API, DB, VK, n8n, etc.).
4. **Configure nginx domains**
   - Edit `deploy/nginx/nginx.conf` and replace `api.example.com / app.example.com / n8n.example.com` with your real domains.
5. **First run (HTTP‑only, optional)**
   - You can start with `deploy/nginx/nginx.conf.http-only` (no SSL) to verify routing.
   - Later switch back to `nginx.conf` with SSL once certs are in place.
6. **Build and start stack**
   - `cd deploy && docker compose -f docker-compose.prod.yml --env-file ../.env.production up -d --build`
7. **Apply DB migrations**
   - `docker compose -f docker-compose.prod.yml --env-file ../.env.production run --rm api npx prisma migrate deploy`
8. **Seed initial data (once)**
   - `docker compose -f docker-compose.prod.yml --env-file ../.env.production exec api npm run seed`
9. **Health checks**
   - Open `https://api.<domain>/health`, `https://api.<domain>/ready`, `https://api.<domain>/version` (or `http://` if still without SSL).
   - Open `https://app.<domain>` and verify the web app uses the prod API.
10. **n8n + DRY_RUN**
   - Ensure `n8n` container is running (`docker compose ps`).
   - Set `DRY_RUN=false` in n8n env only when you are ready to send real messages.

### 1.5 Backups (minimum)

At least:

- Daily `pg_dump` to a file.
- Copy to external storage (S3 or another server); if not ready, at least local + manual export.

Example (on VPS, from cron) for main app DB:

```bash
PGPASSWORD="$POSTGRES_PASSWORD" pg_dump \
  -h localhost -U "$POSTGRES_USER" "$POSTGRES_DB" \
  > /var/backups/ready-meals-db-$(date +\%F).sql
```

Crontab entry (run every night at 03:00):

```bash
0 3 * * * PGPASSWORD="***" pg_dump -h localhost -U app_user app_db > /var/backups/ready-meals-db-$(date +\%F).sql
```

Adjust user/DB/password to your values from `.env.production`.

### Definition of Done (DevOps)

- [ ] `https://api.<domain>/health` returns 200
- [ ] `https://api.<domain>/version` returns JSON
- [ ] `https://api.<domain>/ready` returns 200 (DB connected)
- [ ] `https://app.<domain>` opens
- [ ] `https://n8n.<domain>` opens (behind basic auth)
- [ ] Postgres is up and migrations have been applied

---

## 2) Backend — production readiness

### 2.1 Config

- **CORS:** allow `https://app.<domain>` (set `WEB_ORIGIN=https://app.yourdomain.ru` in `.env.production`).
- **WEB_ORIGIN:** used by CORS; required in production.
- **Rate limits:** leave as is; they should not block normal traffic.

### 2.2 Migrations and seed

- On prod run: `npx prisma migrate deploy` (no `migrate dev`).
- Seed only once: admin + 1 city + slots (minimal). Seed is idempotent.

### 2.3 Observability

- Errors logged with request-id (already in place).
- **Endpoints:** `/health` (liveness), `/ready` (DB check).

### Definition of Done (Backend)

- [ ] `npx prisma migrate deploy` succeeds
- [ ] API starts with `NODE_ENV=production`
- [ ] `/health` and `/ready` and `/version` are reachable

---

## 3) Frontend — production readiness

### 3.1 Env

- `NEXT_PUBLIC_API_BASE_URL=https://api.<domain>` (set in `.env.production`; used at **build** time for the web image).
- Ensure `apiClient` uses this env (it does).

### 3.2 PWA

- PWA does not cache the API base URL (it’s compile-time). UpdateBanner is in place for new versions.

### Definition of Done (Frontend)

- [ ] `https://app.<domain>` loads and login works
- [ ] `/menu` and other pages call the prod API

---

## Quick checklist (end of Day 1)

- [ ] Subdomains `api` / `app` / `n8n` exist and point to the server
- [ ] SSL on all three
- [ ] Postgres in prod and migrations applied
- [ ] `https://api.<domain>/health` and `/ready` return OK
- [ ] `https://app.<domain>` opens and login works
- [ ] `https://n8n.<domain>` opens (keep `DRY_RUN=true` in n8n until VK is configured)

---

## Files reference

| Item | Path |
|------|------|
| Prod compose | `deploy/docker-compose.prod.yml` |
| Nginx config | `deploy/nginx/nginx.conf` (replace `example.com`) |
| HTTP-only nginx | `deploy/nginx/nginx.conf.http-only` (before SSL) |
| Env template | `.env.production.example` → copy to `.env.production` |
| API Dockerfile | `apps/api/Dockerfile` |
| Web Dockerfile | `apps/web/Dockerfile` |

---

## Rollback and logs

### Rollback (simple strategy)

The prod stack is built from the current git commit. To rollback:

1. `cd` into repo on VPS.
2. `git log` and find the last known‑good commit.
3. `git checkout <good-commit-hash>`.
4. Rebuild and restart:
   ```bash
   cd deploy
   docker compose -f docker-compose.prod.yml --env-file ../.env.production up -d --build
   ```
5. If DB migrations were applied in the bad deploy and are incompatible, prefer **fix‑forward** with a new migration; do not use destructive `prisma migrate reset` in production.

### Where to look at logs

From `deploy` directory:

- **All services (follow):**
  ```bash
  docker compose -f docker-compose.prod.yml logs -f
  ```
- **Only API:**
  ```bash
  docker compose -f docker-compose.prod.yml logs -f api
  ```
- **Only web (Next.js):**
  ```bash
  docker compose -f docker-compose.prod.yml logs -f web
  ```
- **Only nginx:**
  ```bash
  docker compose -f docker-compose.prod.yml logs -f nginx
  ```
- **Only n8n:**
  ```bash
  docker compose -f docker-compose.prod.yml logs -f n8n
  ```

---

## Commands (from repo root)

```bash
# Build for production (api + web). Set .env.production first; NEXT_PUBLIC_API_BASE_URL is required for web.
npm run prod:build

# Start prod stack (Docker). Requires .env.production in repo root.
npm run prod:start

# Or manually:
# Backend: run migrations (once per deploy)
cd apps/api && npx prisma migrate deploy && cd ../..

# Backend: seed (once, idempotent)
cd apps/api && npm run seed && cd ../..

# Start prod stack (from deploy dir, env from repo root)
cd deploy && docker compose -f docker-compose.prod.yml --env-file ../.env.production up -d --build

# Logs
cd deploy && docker compose -f docker-compose.prod.yml logs -f
```

**Health checks:** After deploy, verify `https://api.<domain>/health` and `https://api.<domain>/ready` return 200. No hardcoded localhost anywhere; all URLs from env.
