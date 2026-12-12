#!/bin/zsh
# shot.sh <query> <out.png> [w] [h]  → captura de la galería con Chrome headless
CH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
F="file://$(cd "$(dirname $0)/../../apps/web/public/showrooms/showroom-catalogo" && pwd)/index.html?$1"
"$CH" --headless=new --disable-gpu --hide-scrollbars --allow-file-access-from-files --virtual-time-budget=8000 --window-size=${3:-1350},${4:-1350} --screenshot="$2" "$F" 2>/dev/null
