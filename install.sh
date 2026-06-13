#!/usr/bin/env bash
# CV-ATS Toolkit installer.
# Copies the engine (.claude/, CLAUDE.md) and blank knowledge-base templates into a target
# applications folder. Never overwrites existing files. Run once per user/machine.
set -euo pipefail

SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/templates"
TARGET="${1:-$HOME/Personal/my-cv}"

echo "CV-ATS Toolkit installer"
echo "  source : $SRC"
echo "  target : $TARGET"
echo

# 1. Dependency check (warn, do not block).
echo "Checking dependencies..."
missing=0
for bin in libreoffice pdftotext pdfinfo python3; do
  if command -v "$bin" >/dev/null 2>&1; then
    echo "  ok   $bin"
  else
    echo "  MISSING  $bin"
    missing=1
  fi
done
if ! command -v claude >/dev/null 2>&1; then
  echo "  note  'claude' CLI not on PATH (you may use the desktop/IDE app instead)"
fi
if [ "$missing" -eq 1 ]; then
  echo
  echo "  Some tools are missing. Install them, e.g.:"
  echo "    Debian/Ubuntu: sudo apt install libreoffice poppler-utils python3"
  echo "    macOS:         brew install --cask libreoffice && brew install poppler python3"
  echo "  (You can finish installing the toolkit now and install the tools later.)"
fi
echo

# 2. Copy files (no overwrite).
mkdir -p "$TARGET"
copied=0; skipped=0
copy_one() { # $1 = relative path under templates
  local rel="$1" s="$SRC/$1" d="$TARGET/$1"
  mkdir -p "$(dirname "$d")"
  if [ -e "$d" ]; then
    echo "  skip (exists)  $rel"; skipped=$((skipped+1))
  else
    cp "$s" "$d"; echo "  copied         $rel"; copied=$((copied+1))
  fi
}

# engine
copy_one "CLAUDE.md"
while IFS= read -r f; do copy_one "${f#"$SRC"/}"; done < <(find "$SRC/.claude" -type f)
# knowledge-base templates + CV skeleton
while IFS= read -r f; do copy_one "${f#"$SRC"/}"; done < <(find "$SRC/general" -type f)
copy_one "CV_TEMPLATE.fodt"

echo
echo "Done. Copied $copied file(s), skipped $skipped existing."
echo
echo "Next steps:"
echo "  cd \"$TARGET\""
echo "  claude            # start Claude Code here"
echo "  /cv-setup         # build your knowledge base + master CV"
echo "  /apply            # then, for each offer, paste it and let the pipeline run"
