# Установка Git на Windows

Git в системе не найден. Установи его, затем повтори шаги из `GITHUB_STEPS.md`.

---

## Способ 1: Официальный установщик (рекомендуется)

1. Открой в браузере: **https://git-scm.com/download/win**
2. Скачай установщик (64-bit, например "Click here to download").
3. Запусти установщик. Можно оставить настройки по умолчанию, важно:
   - в шаге **"Adjusting your PATH environment"** выбери **"Git from the command line and also from 3rd-party software"** — тогда `git` будет доступен в PowerShell.
4. Дойди до конца установки, нажми **Finish**.
5. **Закрой и заново открой** PowerShell (или Cursor/терминал), чтобы подхватился новый PATH.
6. Проверь:
   ```
   git --version
   ```
   Должна появиться строка вида `git version 2.x.x`.

После этого выполни команды из **GITHUB_STEPS.md** с шага 2 (`cd c:\new` и дальше).

---

## Способ 2: Через winget (если есть)

В PowerShell (от имени пользователя):

```
winget install --id Git.Git -e --source winget
```

После установки закрой и открой терминал, затем `git --version`.
