#!/usr/bin/env bash
set -euo pipefail

APP_URL="https://pilihin.raditiaradtia853.workers.dev"
LAUNCHER="$HOME/Desktop/TimeCraft.command"

echo ""
echo "============================================="
echo "  TimeCraft - Pemasang Aplikasi macOS"
echo "============================================="
echo ""

CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
EDGE="/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge"
BRAVE="/Applications/Brave Browser.app/Contents/MacOS/Brave Browser"

BROWSER=""
if [ -x "$CHROME" ]; then
  BROWSER="$CHROME"
elif [ -x "$EDGE" ]; then
  BROWSER="$EDGE"
elif [ -x "$BRAVE" ]; then
  BROWSER="$BRAVE"
fi

if [ -n "$BROWSER" ]; then
  cat > "$LAUNCHER" <<EOF
#!/usr/bin/env bash
"$BROWSER" --app="$APP_URL" >/dev/null 2>&1 &
EOF
  chmod +x "$LAUNCHER"
  echo "[OK] Pintasan TimeCraft dibuat di Desktop: $LAUNCHER"
  echo "     Membuka TimeCraft dalam mode jendela aplikasi..."
  "$BROWSER" --app="$APP_URL" >/dev/null 2>&1 &
else
  echo "[Info] Chrome/Edge belum terpasang. Membuka TimeCraft di Safari..."
  echo "       Tips macOS Sonoma+: klik menu File -> Add to Dock untuk jendela aplikasi."
  open "${APP_URL}/?install=1"
fi

echo ""
echo "Selesai! Jendela ini boleh ditutup."
