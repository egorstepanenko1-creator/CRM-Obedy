# Phase 2 — Stabilization output

## Commands that now pass

| Command | Where | Notes |
|--------|--------|------|
| `npm run typecheck` | root | Runs `apps/api` typecheck then `apps/web` typecheck |
| `npm run typecheck` | apps/api | `tsc -p tsconfig.typecheck.json --noEmit` (only `src/`) |
| `npm run typecheck` | apps/web | `tsc --noEmit` |
| `npm run build` | root | API build (tsc) then Next.js build |
| `npm run build` | apps/api | Compiles `src/` to `dist/` (prisma/ excluded from build) |
| `npm run build` | apps/web | `next build` |
| `npm run dev` | root | Starts API (4000) + web (3005) via concurrently |

## Fixes applied

### Root & scripts
- **package.json**: Added `typecheck` script: `cd apps/api && npm run typecheck && cd ../web && npm run typecheck`.
- **apps/api/package.json**: Added `typecheck`: `tsc -p tsconfig.typecheck.json --noEmit`.
- **apps/web/package.json**: Added `typecheck`: `tsc --noEmit`.

### API (TypeScript)
- **tsconfig.json**: `include` changed from `["src", "prisma"]` to `["src"]` so production build does not compile `prisma/seed.ts` (seed is run via `ts-node prisma/seed.ts`).
- **tsconfig.typecheck.json**: New file; extends main tsconfig, `include: ["src"]`, `noEmit: true` for type-only check without prisma.
- **middlewares/auth.ts, rbac.ts, validate.ts**: Handler return type `void` — replaced `return res.status(...).json(...)` with `res.status(...).json(...); return;`.
- **middlewares/errorHandler.ts**: Replaced `@ts-expect-error` with explicit cast `(req as Request & { user?: { id: string; role: string } }).user?.id` (and role).
- **middlewares/validate.ts**: Schema type changed from `AnyZodObject` to `ZodTypeAny` so refined schemas (ZodEffects) are accepted.
- **modules/analytics/analytics.service.ts**: Removed `include` and used only `select` with nested `deliverySlot: { select: { name: true } }` for Prisma findMany.
- **modules/events/events.service.ts**: Cast `payload` to `Prisma.InputJsonValue` when writing to EventLog.
- **modules/integrations/integrations.service.ts**: Fixed typo `staticReplies` → `STATIC_REPLIES`; cast `nextStateData` to `Prisma.InputJsonValue` in conversation.update.
- **modules/integrations/vkBrain.ts**: Typed `dishes` array; cast `stateData` to `Prisma.InputJsonValue` where needed; items use `i.qty`; spread `...(companyId ? { companyId } : {})` to avoid spreading undefined.
- **modules/me/me.service.ts**: Introduced `RepeatDiff` type; use `RepeatDiff['removed']` and `RepeatDiff['suggestions']`; typed `removed.map` callback; `updateProfile` create block: `name`/`defaultAddress` from `update.name != null ? update.name : undefined`; `submitOnboardingQuiz`: cast `preferences` to `Prisma.InputJsonValue | undefined`.
- **modules/orders/orders.service.ts**: `getAdminEvents` `where` typed as `Prisma.EventLogWhereInput` (no longer `Parameters<...>[0]['where']`).
- **modules/public/public.service.ts**: `totalPrice` → `pricing.totalPrice` in customer profile increment; core categories for box check use `DishCategory[]` array to satisfy `.includes()`.
- **modules/notifications**: No code change; validate() now accepts ZodTypeAny so existing schema works.

### Web (TypeScript & build)
- **lib/publicApi.ts**: Added `mockPromos` to import from `./mockFixtures`.
- **lib/mockFixtures.ts**: `mockLatency()` return type fixed with `as Promise<void>` (mockDelay returns Promise that resolves to void).
- **app/checkout/page.tsx**: Extended local `Slot` type with `startTime?`, `endTime?`, `priceModifier?`.
- **app/subscription/page.tsx**: Wrapped content using `useSearchParams()` in `<Suspense>` (new `SubscriptionPlansContent` + default export with Suspense fallback).
- **app/subscription/calendar/page.tsx**: Same — `SubscriptionCalendarContent` + default export with Suspense for `useSearchParams()`.

## Env requirements (documented)

| Variable | App | Purpose |
|----------|-----|--------|
| `NEXT_PUBLIC_API_BASE_URL` | web | API base (e.g. `http://localhost:4000`). If missing/empty, mock or ApiRequiredScreen behavior as existing. |
| Ports | — | API: 4000, Web: 3005 (see `apps/web/package.json` dev script). |
| `NEXT_PUBLIC_USE_MOCK` | web | `true` for mock data without API. |

See also `docs/check-what-we-have.md` for local run and troubleshooting (EADDRINUSE, etc.).

## Definition of done (Phase 2)

- [x] Root: `typecheck` and `build` pass.
- [x] apps/web: `typecheck` and `next build` pass.
- [x] apps/api: `typecheck` (tsconfig.typecheck) and `build` (tsc to dist) pass.
- [x] No API contract changes.
- [x] Env and ports documented.
