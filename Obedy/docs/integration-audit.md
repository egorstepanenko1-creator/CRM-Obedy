# Integration layer audit — pre-deployment

**Purpose:** Audit n8n workflows, event reliability, kitchen Google Sheets MVP, monitoring, and platform readiness before first VPS deployment.

---

## PART 1 — n8n workflows overview

| Filename | Trigger | Purpose | Main steps | Dependencies | ENV required |
|----------|---------|---------|------------|--------------|---------------|
| **01-test-api-connection.json** | Manual | Test API connectivity and pull endpoint | 1. Manual trigger → 2. GET `/integrations/events/pull?limit=5` with token | None | `API_BASE_URL`, `INTEGRATION_TOKEN` |
| **02-events-poller-production.json** | Cron (every 3 min) | Process customer/CRM events and send VK messages | 1. Pull events → 2. Read MessageLog (idempotency) → 3. Check already processed → 4. If OPERATOR_REPLY → VK send operator reply → Ack; else Read OptOut → Check opt-out → If opted out → Log skipped → Ack; else Read Templates → Pick template → DRY_RUN? → (Log dry_run or Switch type → Throttle → VK send) → Log success/fail → Ack only on success | Google Sheets (MessageLog, OptOut, Templates), VK API | `API_BASE_URL`, `INTEGRATION_TOKEN`, `GOOGLE_SHEETS_ID`, `VK_GROUP_TOKEN`, `VK_GROUP_ID`, `DRY_RUN`, `VK_MAX_MSG_PER_MIN` |
| **03-sleeping-cron.json** | Cron (daily 11:00) | Emit “sleeping customer” events for CRM | 1. Daily 11:00 trigger → 2. POST `/integrations/campaigns/sleeping/emit` with `{ "sleepingDays": 7 }` | None | `API_BASE_URL`, `INTEGRATION_TOKEN` |
| **04-vk-callback.json** | Webhook (POST) | Handle VK Callback API (confirmation + messages) | 1. Webhook receives POST → 2. If type confirmation → respond `VK_CONFIRMATION_STRING`; else check secret → 3. If invalid secret → 403; else parse message_new → build menu keyboard → send reply (or call backend) → respond ok | VK API | `VK_SECRET`, `VK_CONFIRMATION_STRING`, (optional) `API_BASE_URL`, `INTEGRATION_TOKEN`, `GOOGLE_SHEETS_ID` |
| **05-autopost-factory.json** | Cron (daily 10:00) | Publish static or AI-generated post to VK wall | 1. Cron → 2. Static text fallback → 3. If OPENAI_API_KEY → generate image → 4. Merge text + image → 5. If image → download → VK upload → wall.post with photo; else wall.post text only → 6. Append to PostLog | Google Sheets (PostLog), VK API, optional OpenAI | `API_BASE_URL`, `GOOGLE_SHEETS_ID`, `VK_GROUP_TOKEN`, `VK_GROUP_ID`, `OPENAI_API_KEY` (optional) |
| **06-kitchen-ops.json** | Cron (every 2 min) | Push order events to kitchen sheet | 1. Pull events → 2. Filter ORDER_CREATED, ORDER_STATUS_CHANGED → 3. Append row per event to KitchenOps sheet → 4. Collect ids → 5. Ack | Google Sheets (KitchenOps) | `API_BASE_URL`, `INTEGRATION_TOKEN`, `GOOGLE_SHEETS_ID` |

---

## PART 2 — Workflow storage and deployment

**Where workflows are stored**

- All n8n workflow JSON files are in **`docs/n8n-workflows/`** (no `integrations/n8n` or `deploy/n8n`).
- Structure: one folder, one README, six JSON files (01–06).

**How workflows are imported today**

- **Manual import via n8n UI:** In n8n → Menu (⋮) → Import from File → select `.json` from `docs/n8n-workflows/`. This is the only method currently used; there is no CLI or container-startup import.

**Recommended production approach**

1. **Keep JSON in repo** under `docs/n8n-workflows/` for version control and documentation.
2. **Import once per environment** (staging/production) via UI after n8n is deployed; then use n8n’s own persistence (DB) for edits if needed.
3. **Optional later:** Use n8n CLI (`n8n import:workflow`) or startup script to import from a mounted volume so that redeploys can restore workflows from repo. For first deployment, manual import is enough.

---

## PART 3 — Event reliability

The backend uses the **EventLog** table (not a separate “IntegrationEvents” table). Pull returns rows with `processedAt = null`; ack sets `processedAt = now()`.

**1. Are events idempotent when pulled by n8n?**

- **Pull:** Yes, in the sense that the same event can be pulled again until it is acked (same payload, same id).
- **Processing:** Idempotency of *downstream* actions is workflow-specific. Workflow 02 uses MessageLog (eventId + status) to skip already-sent messages and still ack. Workflow 06 only appends rows; if the same event is processed twice (e.g. ack failed), the sheet would get a duplicate row unless 06 adds its own idempotency (e.g. check by eventId in sheet before append).

**2. What happens if n8n crashes before sending ACK?**

- The event stays with `processedAt = null`. On next pull it will be returned again and processed again. So: **no data loss**, but **possible duplicate downstream work** (e.g. duplicate row in KitchenOps or duplicate VK message unless the workflow has its own idempotency).

**3. Is there retry logic when a workflow fails?**

- **Backend:** No retry. Pull returns unprocessed events; ack is one-shot.
- **n8n:** Workflow 02 has retry on VK send (e.g. 3 tries, 2s wait). Other nodes typically fail the run; the event is not acked, so the next cron run will pull it again (natural retry).

**4. Could events be processed twice?**

- Yes, if: (a) n8n crashes after doing the action but before ack, or (b) two n8n instances pull the same event (no locking). Mitigation: run a single n8n instance per environment; make downstream actions idempotent where critical (e.g. 02’s MessageLog check).

**5. How do we prevent duplicate processing?**

- **Ack only after success** (current design).
- **One consumer per event type** (06 for kitchen, 02 for CRM) so the same event is not acked by two workflows.
- **Workflow-level idempotency** where needed: e.g. 02 checks MessageLog by eventId before sending; 06 could check KitchenOps for eventId before append (recommended for MVP).

**6. How large can the EventLog table grow?**

- Unbounded. Every order create/status change (and other event types) inserts a row; ack only sets `processedAt`, it does not delete. Growth is roughly proportional to orders + status changes + CRM events.

**7. Is there cleanup or TTL strategy?**

- **Currently: no.** There is no job that deletes or archives old events.

**Minimal safe solution**

- **Retention:** Add a nightly (or weekly) job that deletes or archives EventLog rows where `processedAt` is not null and older than e.g. **7 days**. Keep schema as-is; no TTL column required. Optional: archive to a cold table or CSV before delete.
- **Idempotency for 06:** In the KitchenOps workflow, before append, read the last N rows (or a dedicated “processed eventIds” range) and skip append if eventId is already present; still ack so the event is marked processed.

---

## PART 4 — Kitchen operations workflow (Google Sheets MVP)

**Is the current flow enough for MVP?**

- **ORDER_CREATED:** 06 appends a row to KitchenOps → enough for “new order in sheet” and as input for packing queue.
- **ORDER_STATUS_CHANGED:** 06 appends another row (same orderId, new status) → kitchen sees status updates as new rows. For “update status in sheet” you can either keep append-only (kitchen sorts/filters by orderId) or add a step that finds a row by orderId and updates status (requires sheet API update or a second “status” sheet keyed by orderId).
- **ORDER_CANCELLED:** Today we only emit ORDER_STATUS_CHANGED with status CANCELLED. 06 already handles ORDER_STATUS_CHANGED; so a cancellation appears as a row with status = CANCELLED. No separate ORDER_CANCELLED event type is required for MVP.

**KitchenOps sheet columns (recommended)**

| Column       | Description |
|-------------|-------------|
| timestamp   | When the row was written (ISO). |
| eventId     | EventLog id (for idempotency / dedupe). |
| eventType   | ORDER_CREATED \| ORDER_STATUS_CHANGED. |
| orderId     | Order id. |
| status      | NEW or new status (CONFIRMED, DELIVERED, CANCELLED). |
| cityId      | For filtering by city. |
| deliverySlotId | For packing by slot. |
| totalPrice  | From ORDER_CREATED payload. |
| companyId   | Optional. |

**How orders are “updated”**

- **Current (append-only):** Each event is one row. For the same order you get: one ORDER_CREATED row (status NEW) and one or more ORDER_STATUS_CHANGED rows (status CONFIRMED, DELIVERED, CANCELLED, etc.). Kitchen can sort by orderId + timestamp to see history, or use a pivot/filter to show “latest status per order” in another tab.
- **Optional (true update):** Add a second sheet “OrderStatus” with columns orderId, status, updatedAt and have the workflow update the row for that orderId when ORDER_STATUS_CHANGED is processed (Google Sheets API: find row by orderId, then update cell). Not required for MVP.

**How the kitchen team sees new orders**

- Open the shared Google Sheet; the KitchenOps tab lists all events in chronological order. New orders appear as new rows (ORDER_CREATED with status NEW). They can filter by date, slot, or status; packing queue = filter by status NEW or CONFIRMED and by slot/date.

**What’s missing for real kitchen operations (optional later)**

- Dedicated “packing list” view (e.g. grouped by slot + date, with items).
- “Delivery queue” view (e.g. CONFIRMED/DELIVERED, sorted by slot/time).
- Explicit “mark order cancelled” column or sheet so cancelled orders are clearly visible without scanning status column.

---

## PART 5 — Event monitoring

**Minimal observability proposal**

- **Failed workflows:** Rely on n8n execution history (n8n UI) and/or n8n webhook/alert on workflow failure (e.g. Slack/Telegram). No extra backend service.
- **Event backlog:** Admin page **`/admin/events`** that lists EventLog with filter “status = pending” (processedAt null) and shows count. Expose “pending count” on the same page or a small dashboard.
- **Integration health:** Existing `GET /health` and `GET /ready`; optionally a dedicated `GET /integrations/health` that returns e.g. `{ eventsPending: number }` (count of unprocessed events) for monitoring/alerting when backlog exceeds a threshold.

No heavy stack (e.g. Prometheus/Grafana) required for first deployment.

---

## PART 6 — EventLog retention

**Recommended approach**

- **Keep processed events for 7 days**, then delete (or archive).
- Implementation: scheduled job (cron or node script) that runs daily and executes:
  - `DELETE FROM "EventLog" WHERE "processedAt" IS NOT NULL AND "processedAt" < NOW() - INTERVAL '7 days'`.
- Optional: before delete, export to CSV/S3 for audit; or add an `EventLogArchive` table and move rows there, then delete from EventLog.
- **Unprocessed events (processedAt = null):** Do not delete by age; only delete if you have a separate “dead letter” policy (e.g. after 30 days and manual review). For MVP, retain them until processed.

---

## PART 7 — Kitchen workflow simulation

**End-to-end example**

1. **Client places order**  
   - PWA: POST `/public/orders` (cityId, slotId, deliveryDate, customerName, phone, address, items, applyBoxPricing).

2. **API creates order**  
   - Backend: `createPublicOrder` in `public.service` → Order created in DB → `emitEvent({ type: ORDER_CREATED, payload: { orderId, cityId, deliverySlotId, totalPrice, ... }, orderId })` → EventLog row inserted (processedAt = null).

3. **n8n pulls events**  
   - Workflow 06 (Cron every 2 min): GET `{{ $env.API_BASE_URL }}/integrations/events/pull?limit=100` with header `X-Integration-Token: {{ $env.INTEGRATION_TOKEN }}` → API returns `{ events: [ { id, type: "ORDER_CREATED", payload, createdAt } ] }`.

4. **06 filters and writes to sheet**  
   - Filter kitchen events: keep ORDER_CREATED, ORDER_STATUS_CHANGED.  
   - For each event: Append row to Google Sheet “KitchenOps” (timestamp, eventId, eventType, orderId, status, cityId, deliverySlotId, totalPrice, companyId).

5. **n8n acks event**  
   - POST `{{ $env.API_BASE_URL }}/integrations/events/ack` with body `{ ids: [ eventId ] }` → API sets `processedAt = now()` for that EventLog row.

6. **Courier / analytics**  
   - No courier notification in current 06; kitchen uses the sheet as the queue. For “courier notified” you would add a step (e.g. Telegram or email) after sheet append; that step would use orderId/address from payload.

**When status changes (e.g. CONFIRMED → DELIVERED)**

- Admin: PATCH `/admin/orders/:id/status` with `{ status: "DELIVERED" }` → backend emits ORDER_STATUS_CHANGED.  
- Same flow: 06 pulls → appends row with eventType ORDER_STATUS_CHANGED, status DELIVERED → acks. Kitchen sees a new row and can treat it as “order delivered” for their queue view.

---

## PART 8 — Platform readiness check

| # | Item | Status |
|---|------|--------|
| 1 | API health endpoints exist | Yes: `GET /health`, `GET /ready`, `GET /version`. |
| 2 | Rate limits active | Yes: public (orders, subscription-lead, auth request/verify), integrations (events, VK, campaigns) have dedicated limiters; 429 with RATE_LIMITED. |
| 3 | Structured error logging | Yes: request_error with requestId, method, path, statusCode, durationMs, userId, userRole, errorCode; no PII. |
| 4 | Migrations safe | Yes: Prisma migrations in repo; use `prisma migrate deploy` in prod; no destructive defaults. |
| 5 | Seed idempotent | Yes: upsert by slug/unique keys; re-run does not duplicate dishes/menus/slots. |
| 6 | n8n workflows ready | Yes: 01–06 in repo; use env vars only; import via UI; KitchenOps sheet documented. |
| 7 | Environment variables documented | Yes: `.env.example`, `.env.production.example`, `docs/n8n-workflows/README.md`, `docs/n8n-audit-day3.md`. |

---

## PART 9 — System architecture diagram (ASCII)

```
                    ┌─────────────┐
                    │     PWA     │
                    │  (Next.js)  │
                    └──────┬──────┘
                           │
                    ┌──────▼──────┐     ┌─────────────┐
                    │     API    │◄────│ VK Callback │
                    │ (Express)  │     │  (webhook)  │
                    └──────┬──────┘     └─────────────┘
                           │
         ┌─────────────────┼─────────────────┐
         │                 │                 │
    ┌────▼────┐       ┌─────▼─────┐    ┌─────▼─────┐
    │ Postgres│       │ EventLog  │    │ Integr.  │
    │   DB    │       │ (events)  │    │  routes  │
    └─────────┘       └─────┬─────┘    └─────┬─────┘
                            │                │
                            │    GET /pull   │
                            │    POST /ack   │
                            │  X-Integration-│
                            │     Token      │
                     ┌──────▼──────┐         │
                     │    n8n      │◄────────┘
                     │ (workflows) │
                     └──────┬──────┘
          ┌─────────────────┼─────────────────┐
          │                 │                 │
   ┌──────▼──────┐   ┌──────▼──────┐   ┌──────▼──────┐
   │ Google      │   │ Google      │   │  VK API     │
   │ Sheets      │   │ Sheets      │   │ (messages,  │
   │ KitchenOps  │   │ MessageLog  │   │  wall)      │
   │ (kitchen)   │   │ PostLog     │   │             │
   └─────────────┘   └─────────────┘   └─────────────┘
```

---

## PART 10 — Integration events admin monitoring page

**Page:** `/admin/events`

**API endpoint:** `GET /admin/events` (admin-only). Serves the page data: list of EventLog rows with optional filters and pagination.

**Query parameters**

- `status`: `pending` | `processed` (optional). pending = `processedAt` is null; processed = not null.
- `eventType`: optional; filter by `type` (e.g. ORDER_CREATED, ORDER_STATUS_CHANGED).
- `date`: optional; filter by `createdAt` on that calendar day (local or UTC, document choice).
- `limit`: optional, default 50, max 200.
- `cursor`: optional; id of the last item from previous page for cursor-based pagination.

**Response shape**

- `{ ok: true, events: [ { id, eventType, status, createdAt, processedAt, orderId, payloadSummary? } ], nextCursor: string | null }`.
- `status` is derived: `processedAt ? 'processed' : 'pending'`.
- **retries:** EventLog has no retries field; column can show "—" or 0. Optional future: add retry count to schema and populate when ack fails or workflow retries.

**Filtering**

- status: applied in DB as `processedAt is null` or `processedAt is not null`.
- eventType: applied as `type = eventType`.
- date: applied as `createdAt >= date 00:00` and `createdAt < date+1 00:00` (UTC).

**Pagination**

- Cursor-based: order by `createdAt desc`, then `id desc`; take `limit + 1`; if extra row exists, nextCursor = last row’s id; return only `limit` rows. Next request sends `cursor=<id>` and uses `where: { createdAt: { lt: cursorCreatedAt } }` or `id < cursor` for stable pagination (prefer id-based for uniqueness).

**Implementation:** Backend and frontend implemented. new admin route and service for events list, and a simple `/admin/events` table UI with filters and “Load more” or next-page using nextCursor.
