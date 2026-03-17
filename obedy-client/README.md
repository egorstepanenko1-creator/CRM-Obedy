# obedy-client

Клиентское приложение для заказа комбо-обедов.

## Связь с CRM

Работает с API obedy-crm (или crm-mvp):

- `POST /api/public/delivery-orders` — оформление заказа
- `GET /api/public/branches` — список точек (опционально)

## Запуск

```bash
npm install
npm run dev
```

Откроется на http://localhost:3000

## Конфигурация

Создайте `.env`:

```
VITE_API_URL=http://localhost:4000
```

Меню настраивается в `src/menuConfig.js` — обновляйте при смене меню.

## Репозиторий

Репозиторий: https://github.com/egorstepanenko1-creator/obedy-client.git
