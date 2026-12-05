#!/usr/bin/env bash
# Renderiza todos los videos con sonido y normaliza el volumen a -14 LUFS (Instagram/TikTok).
# Uso: bash scripts/render-todo.sh
set -euo pipefail
cd "$(dirname "$0")/.."
python3 scripts/sintetizar_audio.py
BROWSER=$(ls /opt/pw-browsers/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell 2>/dev/null | head -1 || true)
FLAG=${BROWSER:+--browser-executable=$BROWSER}
mkdir -p out
for c in Gancho-VentaPerdida Gancho-RespondeHonesto Gancho-HazLaCuenta Gancho-TuCompetencia \
         Lumi-MarcelaDormia Lumi-47Mensajes Lumi-SacaLaCuenta Lumi-AgendaCitas \
         Lumi-De12a31Citas Lumi-24-7-0 Lumi-HolaSoyLumi; do
  npx remotion render "$c" "out/raw-$c.mp4" $FLAG --license-key=free-license --crf=18
  ffmpeg -loglevel error -y -i "out/raw-$c.mp4" -c:v copy -af loudnorm=I=-14:TP=-1.5:LRA=11 \
    -ar 48000 -c:a aac -b:a 192k "out/$c.mp4"
  rm "out/raw-$c.mp4"
done
