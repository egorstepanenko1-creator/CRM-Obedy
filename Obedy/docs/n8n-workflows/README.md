# n8n Workflows — Production-ready

All workflows use **environment variables** and **n8n Credentials** only. No secrets or localhost URLs are hardcoded in JSON.

---

## File structure

```
docs/n8n-workflows/
├── 01-test-api-connection.json
├── 02-events-poller-production.json
├── 03-sleeping-cron.json
├── 04-vk-callback.json
├── 05-autopost-factory.json
├── 06-kitchen-ops.json
├── 07-vk-daily-menu-post.json
├── 08-push-menu-ready.json
├── 09-push-last-call.json
├── 10-push-lost-user.json
├── 11-orders-export.json
├── 12-marketing-export.json
├── 13-segments-refresh.json
└── README.md
```

---

## Required ENV checklist

After importing workflows, the only steps to go live are: (1) deploy backend, (2) set real domain in `API_BASE_URL`, (3) set real API keys and tokens, (4) configure n8n credentials (Google Sheets, etc.). **No JSON editing is required**; all URLs and secrets use `{{ $env.VAR }}`.

---

## Required environment variables

Set these in n8n (Settings → Variables) or when running n8n in Docker (`-e VAR=value`).

| Variable | Description | Example |
|----------|-------------|---------|
| `API_BASE_URL` | Backend API base URL. **Docker:** `http://host.docker.internal:4000` **Non-Docker:** `http://localhost:4000` | See rule below |
| `INTEGRATION_TOKEN` | Same as in backend `.env`; sent as header `X-Integration-Token` on all `/integrations/*` requests | 32–64 chars |
| `VK_GROUP_TOKEN` | VK group access token (messages.send, wall.post, photos) | From VK API |
| `VK_GROUP_ID` | VK group ID for wall.post (e.g. `-12345`) | Numeric with minus |
| `VK_SECRET` | Secret key for VK Callback API (request validation) | From VK Callback setup |
| `VK_CONFIRMATION_STRING` | String to return when VK sends `type: confirmation` | From VK Callback setup |
| `GOOGLE_SHEETS_ID` | Google Spreadsheet ID (MessageLog, PostLog, OptOut, Templates) | From sheet URL |
| `VK_MAX_MSG_PER_MIN` | Max messages per minute to VK (throttle). Default: 20 | Number |
| `OPENAI_API_KEY` | Only for workflow 05 (image generation). If missing, 05 uses static text and no image | From OpenAI |
| `PUBLIC_MENU_URL` | (Optional) Menu link for VK replies | e.g. `https://yoursite.com/menu` |
| `DRY_RUN` | If set to `"true"`, workflow 02 does not call VK; logs status `dry_run` and ACKs the event. Use for testing without sending real messages. | `"true"` or unset |

### API_BASE_URL rule

- **n8n in Docker:** `http://host.docker.internal:4000`
- **n8n not in Docker:** `http://localhost:4000`

Never hardcode localhost in JSON; always use `{{ $env.API_BASE_URL }}`.

---

## Import steps

1. In n8n: menu (⋮) → **Import from File**.
2. Select the `.json` from `docs/n8n-workflows/`.
3. Set **Environment variables** (see above).
4. Create **Google Sheets** credential (OAuth2 or Service Account) and assign it to every node that uses “Google Sheets account”.
5. Create the required sheets in the spreadsheet (see **Google Sheets** below).

---

## Test steps (dry-run first)

1. Set `DRY_RUN=true` (string) in n8n to avoid real VK sends in workflow 02.
2. Run **01-test-api-connection**: Manual Trigger → Execute. Expect `{ "events": [] }` or a list. 401 = wrong `INTEGRATION_TOKEN` or missing header.
3. Run **03-sleeping-cron** once (or trigger manually): expect `{ "ok": true, "emitted": N }`.
4. Run **02-events-poller-production** once: should Pull → Check idempotency → (opt-out/templates/throttle) → no send if no events or opt-out. Check MessageLog sheet for logged rows.
5. Run **04-vk-callback**: use a tool (e.g. Postman) to send a POST with `type: confirmation` and correct `secret`; expect response body = `VK_CONFIRMATION_STRING`.
6. Run **05-autopost-factory** once: expect static post text and PostLog row; no error if `OPENAI_API_KEY` is missing.

---

## Go-live checklist

- [ ] Backend deployed and reachable at real domain.
- [ ] `API_BASE_URL` set to production URL (no localhost).
- [ ] `INTEGRATION_TOKEN` set and equal to backend.
- [ ] VK: `VK_GROUP_TOKEN`, `VK_GROUP_ID`, `VK_SECRET`, `VK_CONFIRMATION_STRING` set and Callback URL configured.
- [ ] Google Sheets: spreadsheet created, sheets MessageLog / PostLog / OptOut / Templates present, credential assigned in n8n.
- [ ] `OPENAI_API_KEY` set only if using 05 image generation.
- [ ] `VK_MAX_MSG_PER_MIN` set (e.g. 20).
- [ ] 01 test run returns 200 and valid JSON.
- [ ] 02 / 03 / 04 / 05 tested once in production (or staging) with real credentials.

---

## Security checklist

- [ ] No secrets in workflow JSON (only `{{ $env.VAR }}` or credentials by name).
- [ ] No localhost or fixed domains in JSON; all URLs from `API_BASE_URL`.
- [ ] Google Sheets: use n8n OAuth2 or Service Account credential; no API keys in env.
- [ ] VK Callback: every request validated with `VK_SECRET`; invalid secret → 403.
- [ ] PII: phones masked in logs (e.g. +7******1234); no full addresses or comments in Sheets.
- [ ] Integration auth: every call to backend uses `X-Integration-Token: {{ $env.INTEGRATION_TOKEN }}`.

---

## Google Sheets

Create one spreadsheet (id = `GOOGLE_SHEETS_ID`) and these sheets:

| Sheet | Purpose | Columns (header row 1) |
|-------|---------|------------------------|
| **MessageLog** | Events sent / skipped / failed | timestamp, eventId, eventType, campaignKey, userId, maskedPhone, channel, action, status, error, templateId, companyId (optional; logged when event payload has companyId) |
| **PostLog** | Autopost results | timestamp, postType, vkPostId, imageUrl, status, error |
| **OptOut** | Do not send to these users | userId (or phone) |
| **Templates** | A/B texts for “We miss you” | templateId, text, enabled, weight |
| **KitchenOps** | Kitchen automation (workflow 06) | timestamp, eventId, eventType, orderId, status, cityId, deliverySlotId, totalPrice, companyId |
| **OrdersExport** | Daily orders export (workflow 11) | **rowKey** (orderId), exportDate, orderId, deliveryDate, cityId, slotId, customerName, phone, address, status, totalPrice, createdAt. Dedupe: workflow reads existing rowKeys before append. |
| **MarketingExport** | Marketing events export (workflow 12) | **rowKey** (id or createdAt+type), id, type, templateCode, usersTargeted, ordersGenerated, createdAt. Dedupe: same. |

- **Templates:** `enabled` = 1 or true; `weight` = number (e.g. 1, 1 for 50/50). Workflow 02 picks by weight.
- **OptOut:** if `userId` or normalized phone is in the list, message is skipped and logged as `action: skipped`, `status: opt-out`.

---

## Workflow summary

| File | Description |
|------|-------------|
| **01-test-api-connection** | Manual test: GET `/integrations/events/pull` with token. |
| **02-events-poller-production** | Cron → Pull → idempotency (MessageLog: eventId + status in ok/dry_run/skipped) → opt-out (OptOut) → DRY_RUN check → template (Templates) → throttle → VK send (retry 3, 2s) → Log success/fail → Ack only on success. On VK failure: log status=fail, do not ACK. Routes: CUSTOMER_SLEEPING_DETECTED, MANUAL_NUDGE. |
| **03-sleeping-cron** | Daily 11:00 → POST `/integrations/campaigns/sleeping/emit` with `{ "sleepingDays": 7 }`. Protected by `X-Integration-Token`. |
| **04-vk-callback** | Webhook: confirmation → respond `VK_CONFIRMATION_STRING`; invalid secret → 403; message_new → parse (safe if payload malformed) → Build menu keyboard (Today, Tomorrow, Subscription, Help, About) → Send message with keyboard (links to PWA) → always respond `ok` to VK. Optional: call `/integrations/vk/incoming` when structured order present. |
| **05-autopost-factory** | Cron → static text fallback → optional OpenAI image (if key set) → Merge → Has imageUrl? → if yes: Download + getWallUploadServer → Prepare upload → Has binary? → VK upload → saveWallPhoto → Prepare wall post with image → wall.post; if no image or no binary: Prepare wall post (text only) → wall.post. PostLog: timestamp, postType, vkPostId, imageUrl, status, error. |
| **06-kitchen-ops** | Cron (every 2 min) → Pull → filter ORDER_CREATED / ORDER_STATUS_CHANGED → append to KitchenOps sheet → Ack. See `docs/n8n-audit-day3.md`. |
| **07-vk-daily-menu-post** | Cron 17:30 → Read **PostLog** → if menu_daily already posted today (status=ok) → skip. Else GET menu → Format → VK `wall.post` (continue on fail) → append to PostLog (status=ok/error). **Fail-safe:** no retry spam; errors logged to PostLog. |
| **08-push-menu-ready** | Cron 18:00 → POST `/automation/send-push` with `templateCode: MENU_READY`, `segment: ACTIVE_USER`. Title/body from PushTemplate. |
| **09-push-last-call** | Cron 20:30 → POST `/automation/send-push` with `templateCode: LAST_CALL`, `segment: ACTIVE_USER`. |
| **10-push-lost-user** | Cron 12:00 → POST `/automation/send-push` with `templateCode: LOST_USER`, `segment: LOST_USER`. Edit texts in /admin/push-templates. |
| **11-orders-export** | Cron 02:00 → Read OrdersExport (existing rowKeys) + GET `/exports/orders` → Merge → Filter (skip if rowKey exists) → append only new rows. **Dedupe:** rowKey = orderId. |
| **12-marketing-export** | Cron 02:10 → Read MarketingExport (existing rowKeys) + GET `/exports/marketing` → Merge → Filter (skip if rowKey exists) → append only new rows. **Dedupe:** rowKey = id or createdAt+type. |
| **13-segments-refresh** | Cron 03:00 daily → POST `/automation/segments/refresh` (X-Integration-Token). Keeps LOST_USER / ACTIVE_USER etc. up to date. |

---

## Reliability and safety

- **Ack only after success:** 02 acks an event only after successful send and log (or after skip/opt-out/idempotency).
- **Idempotency:** 02 checks MessageLog for `eventId` with `status` in `ok`, `dry_run`, or `skipped`; if found, skips send and ACKs.
- **Opt-out:** 02 checks OptOut sheet before send; skips and logs as skipped.
- **Throttle:** 02 uses `VK_MAX_MSG_PER_MIN` (default 20); wait between messages = `60 / VK_MAX_MSG_PER_MIN` seconds.
- **Retry:** VK send in 02 has retry 3, wait 2s between tries.
- **No PII in logs:** Phones masked; no addresses or comments in Sheets.
- **OpenAI optional:** 05 does not require `OPENAI_API_KEY`; uses static text and no image when key is missing.

---

## DRY_RUN mode (workflow 02)

When `DRY_RUN` is set to `"true"` (string):

- The poller still Pulls events and runs idempotency/opt-out/template logic.
- **No VK API call** is made.
- Each event is logged to MessageLog with `status: dry_run`.
- The event is **ACKed**, so it is not retried later.
- Use this to test the full flow (Pull → idempotency → opt-out → templates → logging) without sending real messages. For production, unset `DRY_RUN` or set it to any value other than `"true"`.

---

## VK image upload (workflow 05)

When `OPENAI_API_KEY` is set and image generation succeeds, workflow 05 can attach the image to the VK wall post:

1. **photos.getWallUploadServer** — gets `upload_url` for the group (uses `VK_GROUP_TOKEN`, `VK_GROUP_ID`).
2. **Download image** — fetches the image URL (e.g. from OpenAI) and keeps binary data.
3. **Prepare upload** — merges `upload_url` and binary into one item; if download fails, falls back to text-only.
4. **VK upload photo** — POSTs the binary to `upload_url` as multipart form field `photo`.
5. **photos.saveWallPhoto** — saves the photo on VK and returns `owner_id` and `id`.
6. **Prepare wall post with image** — builds attachment string `photo{owner_id}_{id}` and passes it to **wall.post**.

If at any step the image is missing (no URL, download fail, or no binary), the flow falls back to **Prepare wall post** (text only) and posts without an image. No workflow changes are required for production; only ENV and credentials.

---

## Scaling to another city

The automation does **not** require workflow changes when you add a new city:

- **Backend:** Cities and slots are stored in the database. Add the new city and slots via admin or seed; set box pricing and menus per city/slot.
- **API:** All endpoints use `cityId` and `slotId` from request payload or query. n8n and clients pass the same parameters.
- **n8n:** Use the same workflows. For VK incoming (04), pass `cityId` in the payload (e.g. from a sheet or env like `DEFAULT_CITY_ID`). For sleeping campaign (03), the backend emits events for all cities; no change.
- **Sheets:** MessageLog, OptOut, Templates are global. If you need per-city opt-out or templates, extend the sheet schema (e.g. add a `cityId` column) and update the workflow logic later; for MVP, one list is enough.
