#!/usr/bin/env bash
# Trae de polyedro-editorial el motor del carrusel, el editor por capas y los
# contratos, para que Polyedro IMG siga usando la misma base. Los archivos
# propios de este repo (features/studio, rutas, cabecera, config) no se tocan;
# los que este repo adaptó se listan en KEEP y se revisan a mano con `git diff`.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
EDITORIAL="${POLYEDRO_EDITORIAL_DIR:-$HOME/Code/polyedro-editorial}"
[[ -d "$EDITORIAL/apps/web/src/app" ]] || { echo "No encuentro polyedro-editorial en $EDITORIAL (usa POLYEDRO_EDITORIAL_DIR)"; exit 1; }
KEEP=(
  app/app.routes.ts app/app.component.ts app/shared/app-header.component.ts app/core/runtime-config.ts
  app/features/auth/workspace-redirect.component.ts app/features/workspace/workbench-visuals.service.ts
  app/features/carousel/carousel-art.ts app/features/workspace/draft-launcher.logic.ts
  app/features/workspace/social-workbench.component.html app/features/auth/login.component.ts
  app/core/auth.guard.ts app/core/brand-route.guard.ts app/core/auth-session-boundary.service.ts
)
cd "$ROOT/apps/web/src"
updated=0
while IFS= read -r file; do
  rel="${file#./}"
  [[ "$rel" == app/features/studio/* ]] && continue
  if printf '%s\n' "${KEEP[@]}" | grep -qx "$rel"; then
    if ! cmp -s "$EDITORIAL/apps/web/src/$rel" "$rel"; then echo "· adaptado aquí, revisa a mano: $rel"; fi
    continue
  fi
  if [[ -f "$EDITORIAL/apps/web/src/$rel" ]] && ! cmp -s "$EDITORIAL/apps/web/src/$rel" "$rel"; then
    cp "$EDITORIAL/apps/web/src/$rel" "$rel"; echo "↻ $rel"; updated=$((updated+1))
  fi
done < <(find ./app -type f \( -name '*.ts' -o -name '*.html' -o -name '*.css' \))
rsync -a --delete --exclude node_modules --exclude '*.spec.ts' --exclude fixtures "$EDITORIAL/packages/contracts/" "$ROOT/packages/contracts/"
echo "Listo: $updated archivos actualizados + contratos. Compila con: pnpm check-types"
