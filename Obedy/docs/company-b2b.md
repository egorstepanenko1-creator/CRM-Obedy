# B2B Companies — flows, billing, bonus, operations

## Overview

Companies allow employees to order under a company contract with three billing models. Employees join via an invite link, sign in by phone, and order as usual; the order is attributed to the company and payment split is applied.

## Billing models

| Model | Description | Employee pays | Company pays |
|-------|-------------|---------------|--------------|
| **SELF_PAY** | Employees pay individually; company earns bonus after N orders/day | Full order total | 0 |
| **COMPANY_PAY** | Company pays for all (invoiced); employees only choose items | 0 | Full order total |
| **MIXED** | Company covers base (e.g. 300 RUB or box price); employee pays the rest | totalPrice − companyCoveredAmount | min(totalPrice, companyPaysBaseAmount or boxPrice or 300) |

### Split logic (backend)

- **SELF_PAY**: `companyCoveredAmount = 0`, `employeePayAmount = totalPrice`.
- **COMPANY_PAY**: `companyCoveredAmount = totalPrice`, `employeePayAmount = 0`.
- **MIXED**:  
  `base = company.companyPaysBaseAmount ?? (boxPriceApplied ? boxPrice : 300)`  
  `companyCoveredAmount = min(totalPrice, base)`  
  `employeePayAmount = totalPrice - companyCoveredAmount`

## Bonus (MVP)

- **When**: After an order reaches status `CONFIRMED` or `DELIVERED`, the backend recalculates the company ledger for `(companyId, deliveryDate, slotId, cityId)`.
- **Condition**: If `ordersCount >= minOrdersForBonus` for that (company, date, slot, city), the company earns a bonus.
- **Formula**: `bonusEarned = round(totalRevenue * bonusPercent / 100)` (percent credit to company bonus balance).
- **Storage**: `CompanyBonusLedger` — one row per (companyId, deliveryDate, slotId, cityId); idempotent upsert. `Order.companyBonusEligible` is set to `true` when the threshold is met for that order’s group.

## Flows

### Employee join

1. Employee opens **invite link**: `/join/<companySlug>` (e.g. `/join/acme`).
2. Page loads company info via `GET /public/companies/by-slug?slug=acme` (name, billing model, bonus settings).
3. Employee signs in: phone → request code → verify code (existing client auth).
4. Frontend calls `POST /me/company/join` with `{ slug: "acme" }` (Bearer client token).
5. Backend links the user to the company as `CompanyMember` (role EMPLOYEE).
6. Frontend stores `company_context` in localStorage (companyId, slug, name, billingModel) and redirects to `/menu`.

### Ordering with company

1. On **menu** and **checkout**, if `company_context` exists, the UI shows “Ordering for &lt;Company&gt;” and payment model.
2. Checkout sends `companyId` (or `companySlug`) in `POST /public/orders`.
3. Backend checks the user (resolved by phone) is an active `CompanyMember` of that company; applies split by billing model; saves `companyId`, `companyBillingModelSnapshot`, `companyCoveredAmount`, `employeePayAmount` on the order.
4. When the order becomes CONFIRMED/DELIVERED, `recalcCompanyBonusForOrder(orderId)` runs (idempotent ledger update and `companyBonusEligible`).

### B2C (no company)

- No `companyId`/`companySlug` in the order; no company context in localStorage. Flow unchanged.

## APIs

- **Public**: `GET /public/companies/by-slug?slug=` — company info for join page (no auth).
- **Me**: `POST /me/company/join` { slug }, `GET /me/company` — join and current company (client auth).
- **Admin** (ADMIN/OPERATOR/KITCHEN; city scope for OPERATOR/KITCHEN):
  - `GET /admin/companies?cityId=`
  - `POST /admin/companies` (ADMIN only), `PATCH /admin/companies/:id` (ADMIN only)
  - `GET /admin/companies/:id`, `GET /admin/companies/:id/ledger?from=&to=`, `GET /admin/companies/:id/orders?date=&slotId=`
  - `POST /admin/companies/:id/members/invite` — returns invite path/link.

## Security

- **RBAC**: ADMIN can create/update companies; ADMIN/OPERATOR/KITCHEN can view (with city scoping via `UserCity`).
- **City scoping**: Companies are filtered by `cityId`; operators/kitchen see only companies in their assigned cities.
- **Join**: Only authenticated client; backend verifies company exists and is active, then creates/activates `CompanyMember`.
- **Order**: If `companyId`/`companySlug` is sent, backend verifies the ordering user is an active member of that company and that the company’s city matches the order city.

## Operational steps

1. **Create company**: Admin creates company in `/admin/companies` (slug, name, city, billing model, minOrdersForBonus, bonusPercent, companyPaysBaseAmount for MIXED).
2. **Invite employees**: Admin opens company detail → “Get invite link” → share `/join/<slug>` (e.g. in VK or email).
3. **Ledger and orders**: Admin views company detail for ledger (by date range) and list of orders (by date/slot).
4. **Reporting**: Use ledger for bonus payouts; use company orders for invoicing (COMPANY_PAY/MIXED).

## n8n

- Event payloads may include `companyId`; workflows can log or branch on it (optional).
- VK Callback workflow sends a main menu with buttons: Today, Tomorrow, Subscription, Help, About — each can point to PWA (e.g. `PUBLIC_MENU_URL/menu?date=...`). No breaking changes to existing workflows.
