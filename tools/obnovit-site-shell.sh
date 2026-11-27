#!/bin/sh
# ОБНОВИТЬ ЗАКРЕПЛЁННУЮ КОПИЮ ОБЩЕГО МОДУЛЯ site-shell (свод п.38а)
# Счётчик и кнопка «НА САЙТ» живут в одном модуле с одним хозяином —
# ~/dev/_games/_obshchee/site-shell (github aka-gst/site-shell). Игра держит
# закреплённую копию в src/vendor/site-shell@<тег>/ и кладёт её ТОЛЬКО этим
# скриптом из тега. Править копию руками нельзя: tests/site-shell-12.cjs
# сверяет sha каждого файла с MANIFEST.json и краснеет на одном байте.
#   sh tools/obnovit-site-shell.sh v1.0.0
#   SITE_SHELL=/путь/к/модулю sh tools/obnovit-site-shell.sh v1.1.0
set -eu
TAG="${1:?тег, например v1.0.0}"
MOD="${SITE_SHELL:-$HOME/dev/_games/_obshchee/site-shell}"
HERE="$(cd "$(dirname "$0")/.." && pwd)"
DST="$HERE/Game/src/vendor/site-shell@$TAG"
git -C "$MOD" rev-parse -q --verify "refs/tags/$TAG" >/dev/null || { echo "нет тега $TAG в $MOD" >&2; exit 1; }
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
git -C "$MOD" archive "$TAG" src MANIFEST.json | tar -x -C "$TMP"
VER=$(sed -n 's/^  "version": "\([^"]*\)".*/\1/p' "$TMP/MANIFEST.json")
[ "v$VER" = "$TAG" ] || { echo "версия в MANIFEST ($VER) ≠ тег ($TAG)" >&2; exit 1; }
# sha каждого файла тега сходится с манифестом
node -e '
const fs=require("fs"),c=require("crypto"),m=JSON.parse(fs.readFileSync(process.argv[1]+"/MANIFEST.json"));
let bad=0;for(const [f,w] of Object.entries(m.files)){const s=c.createHash("sha256").update(fs.readFileSync(process.argv[1]+"/"+f)).digest("hex");if(s!==w){console.error("sha не сходится: "+f);bad++}}
const have=fs.readdirSync(process.argv[1]+"/src").map(f=>"src/"+f).sort(),want=Object.keys(m.files).sort();
if(JSON.stringify(have)!==JSON.stringify(want)){console.error("в src тега файлы вне манифеста: "+have.filter(f=>!want.includes(f)));bad++}
process.exit(bad?1:0)' "$TMP"
rm -rf "$DST"; mkdir -p "$DST"; cp -R "$TMP/src" "$DST/src"; cp "$TMP/MANIFEST.json" "$DST/MANIFEST.json"
# старые копии других версий — убрать, чтобы не жили две
for d in "$HERE"/Game/src/vendor/site-shell@*; do [ "$d" = "$DST" ] || rm -rf "$d"; done
echo "site-shell $TAG положен в src/vendor/site-shell@$TAG ($(find "$DST" -type f | wc -l | tr -d ' ') файлов). Пути в коде игры: src/vendor/site-shell@$TAG/src/index.js"
