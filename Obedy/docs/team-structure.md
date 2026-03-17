# Team Structure & Operating Principles

This is **not** a hobby project.  
This is a **production food-tech system** preparing for release in 2 weeks.

---

## Team structure

| Role | Responsibility |
|------|-----------------|
| **Product CEO** | Defines priorities. Approves features. Sets release sequence. Final decision maker. |
| **CTO / Tech Lead** | Owns architecture. Controls technical quality. Prevents hacks. Ensures scalability and security. |
| **Backend Team** | Business logic. Database. Integrations. Billing models. Bonus engine. State machines. |
| **Frontend Team** | UX. VK integration UI. Admin panels. Company flows. State synchronization. |
| **DevOps** | Production stability. SSL. Docker. Backups. Environment isolation. Deployment scripts. |
| **Head of Growth** *(future execution role)* | VK scenarios. Retention systems. Gamification logic. Campaign hypotheses. |
| **Finance Controller** | Unit economics. Bonus sustainability. Company margin tracking. ROI analysis. |

---

## Focus order (mandatory)

1. **VK storefront** — fully functional channel.
2. **Real production infrastructure** — VPS, SSL, backups, env, n8n in prod.
3. **Companies hardening and reporting** — production quality, split reports, COMPANY_PAY.
4. **Everything else.**

No feature creep.  
No architectural shortcuts.  
No scope drift.

---

## Decision filter for technical tasks

Every technical task must answer:

- **Why now?** — Does it belong in the current focus block?
- **Does it increase stability or revenue?** — If no, defer or drop.
- **Does it align with focus order?** — If it jumps ahead of 1–2–3, it is out of scope until the current block is closed.

Use this filter in planning, PR review, and scope discussions.

---

## Communication

- **With stakeholders:** Russian.
- **Code and documentation:** English.
