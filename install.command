#!/bin/sh
set -eu
usage() {
  printf '%s\n' 'sh install.command [shared|codex|opencode|claude|all] [--project ПУТЬ]' \
    'Без параметров ставится одна пользовательская копия для Codex и OpenCode.' \
    'Параметр --project ограничивает установку каталогом проекта.'
}
base=$(CDPATH= cd -P "$(dirname "$0")" && pwd)
src="$base/.agents/skills/engineering-ui"
mode=shared
root=${HOME:?Не указан домашний каталог}
global=yes
if [ "$#" -gt 0 ]; then
  case "$1" in
    --help|-h) usage; exit 0 ;;
    shared|codex|opencode|claude|all) mode="$1"; shift ;;
    --project) ;;
    *) usage >&2; exit 2 ;;
  esac
fi
if [ "$#" -ne 0 ]; then
  if [ "$#" -ne 2 ] || [ "$1" != --project ] || [ ! -d "$2" ]; then usage >&2; exit 2; fi
  root=$(CDPATH= cd -P "$2" && pwd)
  global=no
fi
if [ ! -f "$src/SKILL.md" ] || [ ! -f "$src/scripts/catalog.js" ]; then
  echo 'В пакете отсутствует скилл. Распакуйте каталог вместе со скрытой папкой .agents.' >&2
  exit 1
fi
shared="$root/.agents/skills"
oc="$root/.opencode/skills"
if [ "$global" = yes ]; then oc="${XDG_CONFIG_HOME:-$root/.config}/opencode/skills"; fi
claude="$root/.claude/skills"
case "$mode" in
  shared|codex) set -- "$shared" ;;
  opencode) set -- "$oc" ;;
  claude) set -- "$claude" ;;
  all) set -- "$shared" "$claude" ;;
esac
for path in "$@"; do
  dest="$path/engineering-ui"
  if [ -L "$dest" ] || [ -e "$dest" ]; then
    if [ ! -L "$dest" ] && [ -d "$dest" ] && diff -qr "$src" "$dest" >/dev/null; then continue; fi
    printf 'Существующая копия отличается. Файлы сохранены без изменений. %s\n' "$dest" >&2
    exit 1
  fi
done
for path in "$@"; do
  dest="$path/engineering-ui"
  if [ ! -e "$dest" ]; then
    mkdir -p "$path"
    mkdir "$dest"
    cp -R "$src/." "$dest/"
  fi
  diff -qr "$src" "$dest" >/dev/null
  printf 'Готово · %s\n' "$dest"
done
printf '%s\n' 'Откройте новую сессию клиента. Примеры вызова есть в README.md.'
