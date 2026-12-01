#!/usr/bin/env bash
# Rebuilds app/fonts/noto-kufi-arabic-700.woff2: Noto Kufi Arabic (OFL, see
# app/fonts/OFL-NotoKufiArabic.txt) fixed at weight 700 and cut down to the
# Arabic letters, Arabic punctuation and Basic Latin the headings use.
# 14 KB instead of ~150 KB for Google's variable Arabic + Latin files.
# Needs: pip install fonttools brotli
set -euo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
curl -sSL -o "$tmp/vf.ttf" "https://raw.githubusercontent.com/google/fonts/main/ofl/notokufiarabic/NotoKufiArabic%5Bwght%5D.ttf"
fonttools varLib.instancer "$tmp/vf.ttf" wght=700 -o "$tmp/bold.ttf" -q
pyftsubset "$tmp/bold.ttf" --output-file=app/fonts/noto-kufi-arabic-700.woff2 --flavor=woff2 \
  --layout-features='*' --no-hinting --desubroutinize \
  --unicodes="U+0020-007E,U+00A0,U+00AB,U+00BB,U+00D7,U+060C,U+061B,U+061F,U+0621-0655,U+0660-066D,U+0670,U+200C-200F,U+2010-2014,U+2018-201D,U+2026,U+FD3E-FD3F"
rm -rf "$tmp"
ls -l app/fonts/noto-kufi-arabic-700.woff2
