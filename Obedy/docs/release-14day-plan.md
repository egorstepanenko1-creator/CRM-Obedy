# 14-Day Release Plan — Battle Checklist

**Goal:** Stable, manageable, unbreakable. Launch in 2 weeks.  
**No romance. Only what gets to release.**

---

## Block 1 — Infra & Production

### 1.1 Production readiness
- [ ] VPS up
- [ ] Docker prod stack runs
- [ ] SSL on api / app / n8n
- [ ] Postgres in prod
- [ ] `prisma migrate deploy`
- [ ] `/health` 200
- [ ] `/ready` 200
- [ ] n8n behind auth
- [ ] `DRY_RUN=true` until final cutover

### 1.2 Security & protection
- [ ] All public endpoints reviewed
- [ ] `X-Integration-Token` on all `/integrations/*`
- [ ] Rate limit on: `/auth/*`, `/public/orders`, `/integrations/*`
- [ ] RBAC: ADMIN / OPERATOR / KITCHEN
- [ ] No PII in logs
- [ ] VK order idempotency (IntegrationInbox)

### 1.3 Capacity control (enforced)
- [ ] `DeliverySlot.maxOrdersPerSlot` (default 55)
- [ ] In `createPublicOrder`: count orders for slot+date (excl. CANCELLED); if count >= max → `SLOT_FULL` (409)
- [ ] PWA / VK / Company flows all use same pipeline → limit applies to all

### 1.4 Infra freeze check (on VPS)
- [ ] docker-compose.prod.yml actually running
- [ ] api `/ready` returns 200
- [ ] web uses prod API (not localhost)
- [ ] SSL real (not self-signed)
- [ ] Postgres password not default
- [ ] .env.production not in git
- [ ] n8n with basic auth
- [ ] DRY_RUN=true

### 1.5 Backup & resilience
- [ ] Postgres backup
- [ ] nginx logs
- [ ] VK send failure → no ACK (event stays for retry)
- [ ] Retry does not create duplicate order

---

## Block 2 — Core Platform Stability

### 2.1 Order pipeline audit
- [ ] PWA order
- [ ] VK order
- [ ] Company order
- [ ] Split payment (companyCovered / employeePay)
- [ ] Ledger
- [ ] CONFIRMED → bonus recalc

**Edge cases:**
- [ ] Past dates
- [ ] Unavailable dishes
- [ ] Order &lt; 300
- [ ] Cancelled order

### 2.2 Companies stabilization
- [ ] SELF_PAY
- [ ] COMPANY_PAY
- [ ] MIXED
- [ ] Invite flow
- [ ] Join flow
- [ ] Billing snapshot on order
- [ ] companyBonusEligible

### 2.3 VK storefront full run
- [ ] Main menu → Today / Tomorrow → Category → Dish → Confirm → Order
- [ ] Session reset
- [ ] Operator reply
- [ ] No double orders
- [ ] No free-text bypass

---

## Block 3 — B2B & Finance

### 3.1 Financial visibility (one query)
- [ ] **GET /admin/analytics/finance-summary** (optional `?date=YYYY-MM-DD`): revenueYesterday, b2cRevenue, b2bRevenue, grossMarginYesterday, bonusesAccrued, cancelledYesterday, cancelledLast7, ordersCountYesterday
- [ ] Answers: how much yesterday? margin? bonuses? cancelled?

### 3.2 Growth readiness
- [ ] Sleeping campaign
- [ ] OPERATOR_REPLY
- [ ] Opt-out
- [ ] DRY_RUN=false test

### 3.3 Load sanity test
- [ ] 30 orders in a row
- [ ] 30 VK messages
- [ ] 10 operator replies
- [ ] No 500s
- [ ] No duplicate orders
- [ ] No delays &gt; 3–4 s

---

## Block 4 — Operations Foundation (Minimum)

### 4.1 Product abstraction
- [ ] Universal Product model (type: DISH | EXTRA | RETAIL | …)
- [ ] Dish → Product 1:1
- [ ] OrderItem → productId (alongside dishId for migration)

### 4.2 Supplier skeleton
- [ ] Supplier model
- [ ] SupplierPrice (or link)
- [ ] GET /admin/suppliers (API only, no UI)

### 4.3 Inventory skeleton
- [ ] StockItem (productId, quantity, minThreshold)
- [ ] GET /admin/stock/alerts

---

## Final Run

### Full E2E
1. VK → order
2. PWA → order
3. Company → order
4. Admin → status
5. Kitchen → aggregation
6. Bonus → ledger
7. n8n → log

### Freeze & deploy
- [ ] DRY_RUN=false
- [ ] Production ENV final
- [ ] Google Sheets checked
- [ ] VK send checked
- [ ] SSL + domains
- [ ] DB snapshot

---

## Critical Risks (pre-launch)

| # | Risk | Mitigation |
|---|------|------------|
| 1 | Duplicate orders (VK retry) | IntegrationInboxMessage idempotency |
| 2 | MIXED split wrong | Audit companyCoveredAmount logic |
| 3 | Ledger not idempotent (double bonus) | CONFIRMED/DELIVERED once → single recalc |
| 4 | VK flood | Throttle in n8n; rate limit |
| 5 | GPT promises (e.g. "30 min delivery") | Strict prompt; no prices/times |
| 6 | companySlug abuse | Strict CompanyMember check |
| 7 | No ops control | Head of Operations role + cost visibility |

---

**Priorities (order):**
1. Production stable  
2. Orders don’t break  
3. B2B doesn’t lose money  
4. VK no duplicates  
5. Finance transparent  

**Next 14 days — do not:** build ERP, refactor OrderItem, procurement automation, catalog rewrite.  
**Do:** production stable, Companies solid, money flows verified, VK flow verified.

---

## Mini-audit (answer these 5)

1. VPS already bought?
2. Docker prod stack actually running?
3. SSL real (not self-signed)?
4. n8n in prod?
5. DRY_RUN currently true or false?

---

## Worst-case (manual run)

- [ ] VK webhook duplicated → no duplicate order (IntegrationInbox)
- [ ] CONFIRMED set twice → ledger not doubled (upsert)
- [ ] Company billing model changed → existing orders keep snapshot
- [ ] User removed from company → next order NOT_COMPANY_MEMBER
- [ ] VK message without payload → intent fallback, no crash
- [ ] GPT returns garbage → strict prompt + fallback text  

---

## Pre-launch risk audit (code check)

| Risk | Status | Notes |
|------|--------|------|
| **1. Duplicate VK orders** | OK | `IntegrationInbox` for `/vk/incoming`; `IntegrationInboxMessage` for `/vk/message`. Message idempotency by `externalId`. |
| **2. MIXED split wrong** | OK | `companyCoveredAmount = min(totalPrice, base)`, `employeePayAmount = totalPrice - companyCoveredAmount`. Base from `companyPaysBaseAmount` or box/300. |
| **3. Ledger double bonus** | OK | `recalcCompanyBonusForOrder` uses **upsert** on `(companyId, deliveryDate, slotId, cityId)`. Re-run gives same aggregates. |
| **4. VK flood** | Check | Integration limit: 60/5min. For 20 msg/min consider 100/5min or separate limit for webhook. n8n throttle already in 02. |
| **5. GPT promises** | OK | vkBrain system prompt: no prices, no delivery times. Fallback when no key. |
| **6. companySlug abuse** | OK | `createPublicOrder` checks `CompanyMember` + `isActive`; else `NOT_COMPANY_MEMBER`. |
| **7. Integration token** | OK | `integrationsRouter.use(integrationRateLimiter, integrationAuth)` — all `/integrations/*` require `X-Integration-Token`. |

**Rate limits (integrations — split buckets):**

| Path | Limit | Purpose |
|------|--------|--------|
| POST /integrations/vk/message | 120 / 5 min | VK message_new |
| POST /integrations/vk/comment | 120 / 5 min | VK comments |
| GET /integrations/events/pull | 60 / 5 min | n8n poller |
| POST /integrations/events/ack | 60 / 5 min | n8n ack |
| POST /integrations/campaigns/* | 30 / 5 min | Sleeping etc. |
| Other /integrations/* | 60 / 5 min | Session, menu, incoming |

**Other limits:** auth 20/15min, orders 10/10min, me 30/1min.  
