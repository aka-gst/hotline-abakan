# 2D-версия Hotline Abakan — где лежит и как запустить

Сохранена 27.11.2026 по слову Сергея: «Сохранить отдельно 2д версию на будущее».

- **Где:** git-тег `2d-versiya-2026-11-27` → коммит `c497d7e` («import latest Desktop release», 20.09.2026).
  Это последний коммит, где игра — canvas top-down (`index.html` + `src/main.js`, `src/render.js` с `getContext('2d')`).
  Следующий коммит `1080aa6` (12.10.2026) заменил дерево целиком на 3D-срез (`Game/`, three.js).
- Тег запушен в origin (`git ls-remote --tags origin | grep 2d-versiya`).
- В текущем дереве (main и ветки) 2D-файлов нет — они живут только в истории и под тегом. Ничего не удалялось.

## Запустить 2D рядом с 3D, не трогая рабочую копию

```sh
cd ~/dev/_games/hotline-abakan
git worktree add ../hotline-abakan-2d 2d-versiya-2026-11-27
cd ../hotline-abakan-2d && python3 serve.py 4190
# открыть http://127.0.0.1:4190/
```

Убрать потом: `git worktree remove ../hotline-abakan-2d` (тег остаётся).

`___START.command` в корне открывает **3D** (Сергей: «3д версия работает»).
