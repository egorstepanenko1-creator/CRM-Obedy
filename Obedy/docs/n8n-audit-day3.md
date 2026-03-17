# n8n Audit — Day 3

**Purpose:** Surface all workflows, where they live, how to import, required ENV/credentials, and what is missing for kitchen automation.

---

## 1. Workflow inventory

| File | Purpose | Trigger | Dependencies | Status |
|------|---------|---------|--------------|--------|
| `01-test-api-connection.json` | Manual test: GET `/integrations/events/pull` with token | Manual | API_BASE_URL, INTEGRATION_TOKEN | Production-ready |
| `02-events-poller-production.json` | Cron → Pull events → idempotency/opt-out/templates → VK send (CUSTOMER_SLEEPING_DETECTED, MANUAL_NUDGE, OPERATOR_REPLY) → Log → Ack on success | Schedule (every 3 min) | API_BASE_URL, INTEGRATION_TOKEN, GOOGLE_SHEETS_ID, VK_GROUP_TOKEN, VK_GROUP_ID, DRY_RUN, VK_MAX_MSG_PER_MIN | Production-ready |
| `03-sleeping-cron.json` | Daily 11:00 → POST `/integrations/campaigns/sleeping/emit` | Schedule (cron) | API_BASE_URL, INTEGRATION_TOKEN | Production-ready |
| `04-vk-callback.json` | Webhook: VK confirmation + message_new → menu keyboard / reply | Webhook | API_BASE_URL, INTEGRATION_TOKEN, VK_SECRET, VK_CONFIRMATION_STRING, (optional) GOOGLE_SHEETS_ID | Production-ready |
| `05-autopost-factory.json` | Cron → static/OpenAI post → VK wall.post → PostLog | Schedule | API_BASE_URL, GOOGLE_SHEETS_ID, VK_GROUP_TOKEN, VK_GROUP_ID, OPENAI_API_KEY (optional) | Production-ready |
| `06-kitchen-ops.json` | Cron → Pull → filter ORDER_CREATED / ORDER_STATUS_CHANGED → append KitchenOps sheet → Ack | Schedule (e.g. every 2 min) | API_BASE_URL, INTEGRATION_TOKEN, GOOGLE_SHEETS_ID | Production-ready (new) |

**Location:** All workflow JSONs live in `docs/n8n-workflows/`. No duplicates or old versions elsewhere in repo.

---

## 2. Required ENV variables (all workflows)

| Variable | Description | Used by |
|----------|-------------|---------|
| `API_BASE_URL` | Backend API base URL. **Never localhost in JSON;** use `{{ $env.API_BASE_URL }}`. | 01, 02, 03, 04, 06 |
| `INTEGRATION_TOKEN` | Same as backend `.env`; header `X-Integration-Token` on all `/integrations/*` requests. | 01, 02, 03, 04, 06 |
| `GOOGLE_SHEETS_ID` | Spreadsheet ID for MessageLog, PostLog, OptOut, Templates, **KitchenOps**. | 02, 05, 06 |
| `VK_GROUP_TOKEN` | VK group access token. | 02, 04, 05 |
| `VK_GROUP_ID` | VK group ID (e.g. -12345). | 02, 05 |
| `VK_SECRET` | Callback API secret. | 04 |
| `VK_CONFIRMATION_STRING` | Response for VK `type: confirmation`. | 04 |
| `VK_MAX_MSG_PER_MIN` | Throttle for VK sends (default 20). | 02 |
| `DRY_RUN` | If `"true"`, 02 does not send to VK; logs and ACKs. | 02 |
| `OPENAI_API_KEY` | Optional; 05 uses for image generation. | 05 |

---

## 3. Required credentials

- **Google Sheets:** OAuth2 or Service Account. Assign to every node that uses "Google Sheets account" (02: MessageLog, OptOut, Templates; 05: PostLog; 06: KitchenOps).

---

## 4. Production vs draft

- **Production-grade:** 01, 02, 03, 04, 05, 06 — all use env-only config, no hardcoded secrets, ack-after-success where applicable.
- **Draft:** None. Optional enhancements (e.g. Telegram for kitchen) are placeholders in 06 and can be enabled later.

---

## 5. Missing pieces for kitchen automation (before Day 3)

- **Before 06:** No dedicated workflow consumed ORDER_CREATED / ORDER_STATUS_CHANGED for kitchen log, packing list, or courier queue.
- **Now:** 06-kitchen-ops.json:
  - Uses same `/integrations/events/pull` and `/integrations/events/ack`.
  - Filters events by `type`: `ORDER_CREATED`, `ORDER_STATUS_CHANGED`.
  - Appends one row per event to sheet **KitchenOps** (timestamp, eventId, eventType, orderId, status, cityId, deliverySlotId, totalPrice, etc.).
  - Acks only after successful sheet append (and optional Telegram placeholder).
- **SLOT_FULL:** Backend does not yet emit a dedicated event when capacity is reached (order rejected with SLOT_FULL). Optional future: add event type `SLOT_FULL_CAPACITY` and have 06 or a separate branch log it. For now, kitchen sees ORDER_CREATED and ORDER_STATUS_CHANGED only.

---

## 6. Recommended architecture (few workflows, maintainable)

- **Single events pipeline:** One poller (02) for *customer-facing* automation (sleeping, nudges, operator reply). One poller (06) for *kitchen* (orders + status changes).
- **Why separate 06:** Different consumers (Sheets: KitchenOps vs MessageLog), different event types, different failure/retry semantics. Keeping 06 separate avoids overloading 02 and keeps ack logic simple (ack only after KitchenOps write).
- **Flow:**
  - ORDER_CREATED → kitchen log row, packing list source, courier queue input.
  - ORDER_STATUS_CHANGED → update row or append status line; downstream can filter by status (e.g. CONFIRMED → print, DELIVERED → close).
- **Throttle:** 06 runs every 2 min; pull limit 100. If volume grows, add per-event throttle (e.g. 1s between sheet appends).
- **Ack:** Only after successful downstream (KitchenOps append). On sheet/API failure, do not ack so events are redelivered next run.

---

## 7. Google Sheets — KitchenOps (for 06)

Create a sheet named **KitchenOps** in the same spreadsheet as MessageLog/PostLog.

| Column (row 1) | Description |
|----------------|-------------|
| timestamp | ISO string when row was written |
| eventId | Event log id (for idempotency if needed) |
| eventType | ORDER_CREATED \| ORDER_STATUS_CHANGED |
| orderId | From payload |
| status | New status (for ORDER_STATUS_CHANGED) or "NEW" |
| cityId | From payload |
| deliverySlotId | From payload |
| totalPrice | From payload (ORDER_CREATED) |
| companyId | Optional, from payload |

---

## 8. Import and test

1. Import `06-kitchen-ops.json` via n8n → Import from File.
2. Set `API_BASE_URL`, `INTEGRATION_TOKEN`, `GOOGLE_SHEETS_ID` in n8n variables.
3. Create **KitchenOps** sheet in the spreadsheet; assign Google Sheets credential to the append node.
4. Run 01 to verify pull works; create an order in app; run 06 once (or wait for cron). Check KitchenOps for new row; verify event is acked (no duplicate on next run).
