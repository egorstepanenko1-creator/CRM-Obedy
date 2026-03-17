# n8n: setup and connection to API

## 0. Tokens (backend .env)

In the **backend** `.env` (not n8n):

- `INTEGRATION_TOKEN` — 32–64 chars, for header `X-Integration-Token` on all `/integrations/*` requests.
- `AUTH_PEPPER` — long random string for SMS code hashing.

Copy from `.env.example` or generate. Restart API after changing.

## 1. Where the backend is

- Open in browser: `http://localhost:4000/health` and `http://localhost:4000/version`.
- If it loads — API is running on port 4000.
- If not — run: `cd apps/api && npm run dev`.

## 2. Where n8n is

**A) n8n running locally (not in Docker)**  
Check: `http://localhost:5678` — n8n UI should open.

**B) n8n in Docker**  
Run `docker ps`. If you see an n8n container with port `5678`, UI is at `http://localhost:5678`.

**Start n8n in Docker (if not running):**

```bash
docker run -it --rm \
  -p 5678:5678 \
  -e N8N_BASIC_AUTH_ACTIVE=true \
  -e N8N_BASIC_AUTH_USER=admin \
  -e N8N_BASIC_AUTH_PASSWORD=admin123 \
  -e N8N_ENCRYPTION_KEY="some-long-random-string" \
  n8nio/n8n
```

Then open `http://localhost:5678`.

## 3. API URL from n8n

| Where n8n runs      | API URL for requests                |
|---------------------|--------------------------------------|
| Not in Docker       | `http://localhost:4000`              |
| In Docker container | `http://host.docker.internal:4000`   |

Set this as **n8n environment variable** `API_BASE_URL` so workflows use `{{ $env.API_BASE_URL }}`.

## 4. n8n environment variables

Set in n8n (Settings → Variables, or Docker `-e`):

| Variable | Purpose |
|----------|---------|
| `API_BASE_URL` | Backend base URL (see table above) |
| `INTEGRATION_TOKEN` | Same as in backend `.env`; for `X-Integration-Token` |
| `VK_GROUP_TOKEN` | VK group token (messages, wall) |
| `VK_GROUP_ID` | Group ID for wall.post (e.g. `-12345`) |
| `VK_CONFIRMATION_STRING` | VK Callback API confirmation string |
| `VK_SECRET` | VK Callback API secret |
| `GOOGLE_SHEETS_ID` | Spreadsheet ID for MessageLog / PostLog |
| `OPENAI_API_KEY` | Only for workflow 05 (image generation) |
| `PUBLIC_MENU_URL` | (Optional) Menu link for VK replies |
| `VK_MAX_MSG_PER_MIN` | (Optional) Throttle for 02; default 20 |
| `DRY_RUN` | Set to `"true"` to skip real VK sends in 02 (log only). **Production:** set to `"false"` when going live so workflows send real messages. |

## 5. Header for /integrations/*

Every request to `/integrations/*` must include:

- **Header:** `X-Integration-Token`
- **Value:** your `INTEGRATION_TOKEN` (e.g. via `{{ $env.INTEGRATION_TOKEN }}` in n8n)

Otherwise the API returns 401/403.

## 6. Quick test

1. In n8n: **Import from File** → `docs/n8n-workflows/01-test-api-connection.json`.
2. Set `API_BASE_URL` and `INTEGRATION_TOKEN` in n8n.
3. Run the workflow (Manual Trigger → Execute).

Expected: `{ "events": [] }` or a list of events.

- **401/403** — wrong token or missing header.
- **ECONNREFUSED** — wrong URL (e.g. `localhost` vs `host.docker.internal`).

## 7. API endpoints used by n8n

- `GET /integrations/events/pull?since=ISO&limit=100` — unprocessed events (default limit 100, max 500).
- `POST /integrations/events/ack` — body `{ "ids": ["id1", "id2"] }` — mark events processed.
- `POST /integrations/vk/incoming` — normalized order from VK (idempotency by `externalId`).
- `POST /integrations/campaigns/sleeping/emit` — body `{ "sleepingDays": 7 }` — create CUSTOMER_SLEEPING_DETECTED events (same as admin button, protected by `X-Integration-Token`).

## 8. Ready-made workflows (import JSON)

In **`docs/n8n-workflows/`** (production-ready; no hardcoded secrets or localhost):

| File | Description |
|------|-------------|
| `01-test-api-connection.json` | Manual test: GET pull with token |
| `02-events-poller-production.json` | Poll → idempotency → opt-out → templates → throttle → VK send (retry) → log → ack only on success |
| `03-sleeping-cron.json` | Daily cron → POST `/integrations/campaigns/sleeping/emit` |
| `04-vk-callback.json` | VK Callback: confirmation, secret check, message_new → menu link / vk/incoming |
| `05-autopost-factory.json` | Daily post: static fallback + optional OpenAI image → VK wall → PostLog |

All URLs and secrets use `{{ $env.VAR }}`; no localhost or secrets are hardcoded in JSON. See **`docs/n8n-workflows/README.md`** for full ENV checklist, Google Sheets column schema, DRY_RUN, VK upload flow, go-live and security checklists, and scaling to another city.
