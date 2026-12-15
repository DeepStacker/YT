#!/bin/bash
# Renders Mechanism's channel art from art.html with headless Chrome: banner.jpg (2560x1440) and icon.png (800x800).
set -e
cd "$(dirname "$0")"
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
render() {  # mode, width, height, output png
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --allow-file-access-from-files --force-device-scale-factor=1 \
    --window-size="$2,$3" --virtual-time-budget=3000 --screenshot="$4" "file://$PWD/art.html?$1" 2>/dev/null
}
render banner 2560 1440 banner.png && sips -s format jpeg -s formatOptions 92 banner.png --out banner.jpg >/dev/null && rm banner.png
render icon 800 800 icon.png
echo "wrote $PWD/banner.jpg and $PWD/icon.png"
