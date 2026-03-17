# Git: что отслеживать (tracked vs not)

Актуально для работы из папки **Обеды**. Корень репозитория может быть родительская workspace; команды выполняйте из `Обеды`: `git status --short`, `git diff -- . ':!node_modules'`.

---

## Должно быть tracked (в репозитории)

- **Исходный код:** `apps/api/`, `apps/web/` (кроме `apps/web/.next/`, `apps/web/node_modules/`).
- **Конфиги:** `package.json`, `package-lock.json`, `tsconfig.json`, `next.config.mjs`, `docker-compose*.yml`, `apps/*/package.json`, `apps/*/tsconfig.json`, и т.п.
- **Документация:** `docs/*.md`, `README.md`.
- **Примеры env:** `.env.example`, `.env.production.example`.
- **Deploy:** `deploy/`, `apps/web/Dockerfile` (если есть).
- **Прочее в корне:** `.gitignore`, конфиги линтера/форматтера (если есть).

---

## Не должно быть tracked (.gitignore)

- `node_modules/` (в корне и в apps).
- `apps/web/.next/` (сборка Next).
- `.env`, `.env.local`, `.env.production` (секреты и локальные переопределения).
- `*.tsbuildinfo`, `out/`.
- Логи, временные файлы, `.DS_Store`.

---

## Предсказуемое состояние

- Все изменения по проекту Обеды коммитить из папки Обеды.
- Перед отчётом/ревью: `cd Обеды` → `git status --short` → `git diff -- . ':!node_modules'`.
- Мелкие инкрементальные коммиты; не коммитить секреты и артефакты сборки.
