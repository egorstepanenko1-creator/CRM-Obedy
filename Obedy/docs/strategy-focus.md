# Strategy & Focus

## Product structure

| Layer | Role |
|-------|------|
| **Main product** | PWA + Backend |
| **VK** | Sales channel |
| **Companies** | B2B layer |
| **n8n** | Automation |
| **Marketing** | Separate growth management system |

VK is a channel. Software is the asset.

---

## Current state (objective)

### Backend

- Companies implemented
- Split logic (SELF_PAY / COMPANY_PAY / MIXED)
- Ledger (CompanyBonusLedger, idempotent recalc)
- Company snapshot on order
- UserCity + roles (ADMIN / OPERATOR / KITCHEN)
- Events include `companyId` where relevant

B2B architecture is production-grade.

### Frontend

- Join page (`/join/[slug]`)
- Company context (localStorage, badge on menu/checkout)
- Checkout split display
- Admin Companies (list, detail, ledger, orders, invite link)

### VK

- Keyboard added (Today, Tomorrow, Subscription, Help, About)
- Not yet a full storefront: no state machine, no in-VK menu flow

### Infrastructure

- Prod stack prepared (docker-compose, nginx, env template)
- Pending: real deployment (VPS, SSL, backups)

---

## Focus order (correct)

1. **Close VK as a full storefront** — state machine, structured payload, minimal order flow inside VK.
2. **Close infrastructure** — real VPS, SSL, backups, prod env, n8n in production.
3. **Close Companies** — reporting, COMPANY_PAY daily bill, split reports, prod-ready.

---

## Block 1 — VK as full storefront

**Goal:** VK is not just a link; it can run a minimal order flow.

- **State machine:** Store `vkUserId` + `state`; handle buttons as structured payload (not plain text).
- **Flows:** Today → categories; Tomorrow → categories; Subscription → scenario; Help → reply; About → reply.
- **Minimal order:** Slot → category → dish → confirm → send to `POST /integrations/vk/incoming`.

---

## Block 2 — Infrastructure (concrete)

- Real VPS
- SSL (e.g. Let's Encrypt)
- Backups (e.g. daily pg_dump to persistent volume)
- Real prod env (no secrets in repo)
- `DRY_RUN=false` in prod n8n
- n8n running in production

Without this, release is a lottery.

---

## Block 3 — Companies (production quality)

Current: ~80% done.

Remaining:

- UI for COMPANY_PAY reporting
- Aggregated daily bill per company
- Report: employeePayAmount vs companyCoveredAmount
- Filter by billingModel (in admin and reports)

---

## Team structure

Full roles, focus order, and decision filter: **[docs/team-structure.md](./team-structure.md)**.

| Role | Focus |
|------|--------|
| **Product CEO** | Priorities, feature approval, release sequence, final decisions |
| **CTO / Tech Lead** | Architecture, quality, no hacks, scalability, security |
| **Backend** | Business logic, DB, integrations, billing, bonus engine, state machines |
| **Frontend** | UX, VK UI, admin, company flows, state sync |
| **DevOps** | Prod stability, SSL, Docker, backups, env, deployment |
| **Head of Growth** | VK scenarios, retention, gamification, campaigns |
| **Finance Controller** | Unit economics, bonus sustainability, company margins, ROI |

Role system prompts (Growth, Finance): [docs/team-roles/](./team-roles/README.md).
