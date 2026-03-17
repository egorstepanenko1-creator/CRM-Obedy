# Выгрузка в GitHub (CRM-Obedy)

Репозиторий: **https://github.com/egorstepanenko1-creator/CRM-Obedy.git**

---

## Вариант 1: Всё в одном репозитории (CRM + obedy-client)

Из папки **c:\new** выполни в терминале (Git должен быть установлен):

```bash
cd c:\new

# Инициализация (если ещё не сделано)
git init

# Подключить удалённый репозиторий
git remote add origin https://github.com/egorstepanenko1-creator/CRM-Obedy.git
# или по SSH:
# git remote add origin git@github.com:egorstepanenko1-creator/CRM-Obedy.git

# Добавить файлы (игнорируются node_modules, .env — см. .gitignore)
git add .
git status
# Проверь, что в списке нет .env и node_modules

# Контрольная точка + первый коммит
git commit -m "checkpoint: CRM + obedy-client готовы к работе (2025-03-17)"

# Тег для отката
git tag -a v1.0-ready -m "Контрольная точка: всё работает"

# Отправить в GitHub (ветка main)
git branch -M main
git push -u origin main
git push origin v1.0-ready
```

В репозитории будет структура: **CRM/** (crm-mvp с backend и frontend) и **obedy-client/**.

---

## Вариант 2: Только CRM в репозитории

Если нужен только CRM:

```bash
cd c:\new\CRM\crm-mvp
git init
git remote add origin https://github.com/egorstepanenko1-creator/CRM-Obedy.git
git add .
git status
git commit -m "checkpoint: CRM готов (2025-03-17)"
git tag -a v1.0-ready -m "Контрольная точка"
git branch -M main
git push -u origin main
git push origin v1.0-ready
```

obedy-client тогда хранится отдельно или в другом репозитории.

---

## Что уже не попадёт в репозиторий

- **.env** (пароли, DATABASE_URL, ключи) — в .gitignore
- **node_modules** — не коммитятся
- **credentials/*.json** (ключи Google и т.п.) — в .gitignore CRM

В репозитории остаются только **.env.example** (без секретов).

---

## Если репозиторий не пустой

Если в GitHub уже есть коммиты (например, README):

```bash
git pull origin main --rebase
# или сначала: git fetch origin && git merge origin/main
# Разреши конфликты, если появятся
git push origin main
```

---

## Откат к этой точке потом

```bash
git checkout v1.0-ready
# или новая ветка от этой точки:
git checkout -b restore-ready v1.0-ready
```
