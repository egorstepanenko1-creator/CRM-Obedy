# VK Storefront — Structured Payload & API Contract

## 0. Communication brain (VK messages & comments)

All incoming VK `message_new` and comment events go through the backend “brain”: intent routing, state machine, and optional GPT fallback. Orders created via the flow land in the same Order pipeline as PWA (single “order cauldron”).

### 0.1 Data model (Conversation + Message)

- **Conversation**: `source` (VK), `externalUserId`, `peerId`, `userId?`, `companyId?`, `state` (ConversationState), `stateData` (JSON), `lastMessageAt`.
- **Message**: `conversationId`, `direction` (INBOUND | OUTBOUND), `kind` (TEXT | BUTTON | SYSTEM), `text` (masked for PII), `meta?`.
- **ConversationState**: IDLE | BROWSING_MENU | SELECTING_SLOT | SELECTING_CATEGORY | SELECTING_DISH | CONFIRMING_ORDER | HANDOFF_OPERATOR.
- **IntentType**: ORDER_FLOW | MENU_REQUEST | QUESTION | COMPLAINT | SUBSCRIPTION_INFO | ABOUT | HELP | UNKNOWN.

Idempotency for incoming messages: **IntegrationInboxMessage** (source + externalId) so the same VK message is not processed twice.

### 0.2 Endpoints (X-Integration-Token)

- **POST /integrations/vk/message**  
  Body: `{ externalId, vkUserId, peerId, text, payload?, type: "message_new" }`.  
  Behaviour: idempotency by externalId; upsert Conversation; store inbound Message (masked); run intent router; update conversation state; on CONFIRMING_ORDER + contact text, create order via shared pipeline.  
  Response: `{ ok, deduped?, reply: { text, keyboard? }, intent }`.

- **POST /integrations/vk/comment**  
  Body: `{ externalId, vkUserId?, peerId?, text, postId, type: "comment_new" }`.  
  Behaviour: route via intent (no order creation from comments); short safe reply or handoff.

- **GET /integrations/vk/menu?cityId=&slotName=&date=&limitPerCategory=**  
  Returns compact menu (categories + top N dishes per category: id, name, price, lineType) for the VK state machine.

### 0.3 Intent router (rule-based + GPT fallback)

- **Rules**: `payload.action` → ORDER_FLOW; keywords “меню”, “что сегодня” etc. → MENU_REQUEST; “подписк” → SUBSCRIPTION_INFO; complaint keywords → COMPLAINT; “помощ”, “как” → HELP/QUESTION; “о нас”, “контакт” → ABOUT.
- **ORDER_FLOW**: state machine (slot → category → dish → confirm); on confirm, user sends contact (phone, name, address) in one message; backend parses and creates order.
- **COMPLAINT**: set state HANDOFF_OPERATOR; emit OPERATOR_REPLY event; reply “Передаю оператору”.
- **QUESTION**: if OPENAI_API_KEY set, strict GPT FAQ (no prices/promises); else safe fallback “Напишите вопрос подробнее или перейдите на сайт”.
- **MENU_REQUEST / ABOUT / HELP / SUBSCRIPTION_INFO**: static templates + main keyboard.

### 0.4 Operator reply (admin → VK)

- **Admin**: GET /admin/conversations, GET /admin/conversations/:id, POST /admin/conversations/:id/reply (body: `{ text }`). RBAC: ADMIN, OPERATOR (not KITCHEN).
- **Reply**: creates outbound Message and emits **OPERATOR_REPLY** event (payload: conversationId, peerId, vkUserId, text).
- **n8n**: Events poller handles OPERATOR_REPLY: send message to VK (messages.send with peer_id, message), then ack.

---

## 1. VK State Storage (Backend)

**Model: VkSession**

| Field     | Type          | Description                    |
|----------|----------------|--------------------------------|
| id       | string (cuid) | Primary key                    |
| vkUserId | string        | VK user id                     |
| peerId   | string        | VK peer (conversation) id      |
| state    | enum          | Current dialog state           |
| payload  | json          | Accumulated selection          |
| cityId   | string?       | Selected city                  |
| companyId| string?       | Company context if any         |
| updatedAt| datetime      | Last update                    |

**State enum:** `IDLE` | `SELECT_SLOT` | `SELECT_CATEGORY` | `SELECT_DISH` | `CONFIRM_ORDER`

State is stored in DB (Postgres). n8n reads/updates via integration API.

---

## 2. Structured VK Payload (buttons)

All VK keyboard buttons must send **structured payload**, not plain text. No string parsing.

**Format:** JSON object in the button payload (VK API: `payload` field when using `callback` button type, or `open_link` with `link` containing encoded payload for inline flows; for VK Bots the standard is **callback** buttons with `payload` as stringified JSON).

**Payload shape:**

```json
{
  "action": "select_slot",
  "slot": "today"
}
```

**Actions and expected payload fields:**

| action          | Meaning              | Typical payload fields     |
|-----------------|----------------------|----------------------------|
| `main_menu`     | Show main menu       | —                          |
| `select_slot`  | User chose slot      | `slot`: "today" \| "tomorrow" |
| `select_city`  | User chose city      | `cityId`: string           |
| `select_category` | User chose category | `category`: "SOUP" \| "MAIN" \| "SALAD" \| "EXTRA" |
| `select_dish`  | User chose dish      | `dishId`: string, `quantity`: number (optional, default 1) |
| `confirm_order`| User confirmed       | — (session payload has full cart) |
| `cancel`       | Reset to IDLE       | —                          |
| `help`         | Help reply           | —                          |
| `about`        | About reply          | —                          |

n8n must:

1. Parse incoming message: if it contains `payload` (from button), parse as JSON and use `action` + fields.
2. If no payload (plain text), treat as `main_menu` or fallback to IDLE and show main menu.

---

## 3. VK Order Flow MVP (scenario)

1. **Main menu** — Buttons: Сегодня / Завтра / Подписка / Помощь / О нас.
2. **Сегодня | Завтра** → `select_slot` → state `SELECT_SLOT` → store slot + deliveryDate in session → show **Categories** (SOUP, MAIN, SALAD, EXTRA).
3. **Category** → `select_category` → state `SELECT_CATEGORY` → show **Dishes** for that category (from GET /public/menu).
4. **Dish** → `select_dish` → state `SELECT_DISH` → add to cart in session payload → show “Add more?” or “Confirm”.
5. **Confirm** → `confirm_order` → state `CONFIRM_ORDER` → call **POST /integrations/vk/incoming** with collected data (cityId, slotId, deliveryDate, items, phone, name, address from session or prompt) → on success call **POST /integrations/vk/session/reset** → send “Order placed”.

n8n responsibilities:

- **Store state:** PATCH /integrations/vk/session (vkUserId, peerId, state, payload).
- **Read state:** GET /integrations/vk/session?vkUserId=&peerId= (creates IDLE session if missing).
- **Submit order:** POST /integrations/vk/incoming (see below).
- **Reset state:** POST /integrations/vk/session/reset (body: vkUserId, peerId).

---

## 4. API Contract (integration token required)

**GET /integrations/vk/session**

- Query: `vkUserId`, `peerId`.
- Response: `{ ok: true, session: { id, vkUserId, peerId, state, payload, cityId?, companyId?, updatedAt } }`.
- If no session exists, backend creates one with state `IDLE`, payload `{}`.

**PATCH /integrations/vk/session**

- Body: `{ vkUserId, peerId, state, payload?, cityId?, companyId? }`.
- `state` required; `payload` optional (default `{}`).
- Response: `{ ok: true, session }`.

**POST /integrations/vk/session/reset**

- Body: `{ vkUserId, peerId }`.
- Sets state to `IDLE`, payload to `{}`.
- Response: `{ ok: true, session }`.

**POST /integrations/vk/incoming**

- Body: full order payload (see below).
- Creates order (source VK); idempotency by `externalId`.
- Optional: `companyId` or `companySlug` — order is attached to company; backend applies billing model and split.

**VkIncoming body (minimal for VK flow):**

```json
{
  "source": "vk",
  "externalId": "unique_per_order_attempt",
  "cityId": "...",
  "slotId": "...",
  "deliveryDate": "YYYY-MM-DD",
  "phone": "+7...",
  "name": "...",
  "address": "...",
  "items": [ { "dishId": "...", "qty": 1 } ],
  "applyBoxPricing": false,
  "companyId": "optional",
  "companySlug": "optional"
}
```

`slotName` can be sent instead of `slotId` (backend resolves by cityId + slotName). For VK MVP, phone/name/address can be collected in a final step (message or quick reply) or from session if stored earlier.

---

## 5. Menu data for n8n

- **GET /public/menu?cityId=&slotId=&date=** (no auth) returns `{ date, city, slot, boxPricing, categories: { SOUP, MAIN, SALAD, EXTRA: [ { id, name, price, ... } ] } }`.
- n8n uses this to build category and dish keyboards and to build `items` for POST /integrations/vk/incoming.

---

## 6. Company and billing in VK orders

- If user has company context (e.g. stored in VkSession.companyId when they joined via /join link or selected company in VK), n8n sends `companyId` or `companySlug` in POST /integrations/vk/incoming.
- Backend applies company billing model (SELF_PAY / COMPANY_PAY / MIXED) and writes companyCoveredAmount, employeePayAmount, companyId, companyBillingModelSnapshot on the order. No change required to this doc for that; contract already supports it.
