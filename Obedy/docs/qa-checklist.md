## QA checklist

### Before each release

- **Migrations**
  - Prisma migrations apply successfully on a clean database.
  - Seed script runs without errors and is idempotent.

- **Auth**
  - `POST /auth/request-code` and `POST /auth/verify-code` work end-to-end in dev mode.
  - Rate limiting is active on `/auth/*`.
  - No SMS codes or tokens appear in logs.

- **Security**
  - Helmet security headers are present.
  - CORS only allows configured origins in production.
  - Integration endpoints require `X-Integration-Token`.
  - Admin endpoints return 403 for non-admin users.

- **Orders**
  - Creating an order enforces minimum total of 300 RUB.
  - Order snapshots (item name/price/cost) are stored correctly.
  - Kitchen aggregation endpoint returns correct totals.

- **Integrations**
  - VK/n8n webhook accepts valid payloads.
  - `GET /integrations/events/pull` and `POST /integrations/events/ack` work as expected.

- **Frontend**
  - Client flow: city/slot/date selection → menu → checkout → success.
  - Admin flow: login → orders list → status update → kitchen list.

- **Non-functional**
  - `/health` returns 200 with `{ "status": "ok" }`.
  - `/version` returns correct version and environment.
  - No sensitive PII is logged (no full addresses, tokens, or SMS codes).

