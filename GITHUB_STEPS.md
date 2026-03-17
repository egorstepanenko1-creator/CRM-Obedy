# Выгрузка в GitHub — по шагам

**Репозиторий:** https://github.com/egorstepanenko1-creator/CRM-Obedy.git  
**План:** один репозиторий, внутри — CRM и obedy-client.

---

1. Открой терминал (PowerShell или CMD) с установленным Git.

2. Перейди в папку проекта:
   ```
   cd c:\new
   ```

3. Инициализируй репозиторий:
   ```
   git init
   ```

4. Подключи удалённый репозиторий:
   ```
   git remote add origin https://github.com/egorstepanenko1-creator/CRM-Obedy.git
   ```

5. Добавь все файлы (`.env` и `node_modules` не попадут — см. `.gitignore`):
   ```
   git add .
   ```

6. Проверь список (не должно быть `.env`, `node_modules`):
   ```
   git status
   ```

7. Сделай первый коммит:
   ```
   git commit -m "CRM + obedy-client, готово к работе"
   ```

8. Поставь тег для отката:
   ```
   git tag -a v1.0-ready -m "Контрольная точка"
   ```

9. Отправь на GitHub:
   ```
   git branch -M main
   git push -u origin main
   git push origin v1.0-ready
   ```

10. При запросе авторизации — войди в GitHub (логин + пароль или токен).

---

**Готово.** В репозитории будут папки `CRM` и `obedy-client`. Откат к этой версии: `git checkout v1.0-ready`.
