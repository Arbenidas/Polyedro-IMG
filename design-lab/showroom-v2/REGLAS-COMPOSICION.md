# Reglas de composición · extraídas de las referencias (dic 2026)

Lo que separa esas piezas de las nuestras no es la jerarquía (eso ya lo teníamos), sino el **escenario**:
cada lámina tiene 4–6 capas de apoyo que no son texto ni foto protagonista.

## 1. Titular de dos voces (tipografía mixta)
- Dos familias que contrastan **dentro de la misma línea**: una grotesca muy pesada + una display fina/elegante
  ("Use Simple **Fonts**", "Less **Is More**"). La palabra fina es la que da carácter.
- O una sola grotesca gigante, **en minúsculas**, interlineado < 0,9 y tracking negativo fuerte, con UNA palabra
  en acento y **el punto final en acento** ("too *much* text.").
- O condensada en mayúsculas (tipo cartel) con una palabra en acento y un antetítulo espaciado (tracking .3em)
  que también lleva su palabra en acento ("EMPTY DOESN'T MEAN **WASTED**.").
- Antetítulo en serif cursiva de acento ("*mistake 03*") cuando el titular es grotesco: contraste de voz.

## 2. Fondo con estructura, nunca liso
- Retícula de puntos tenue (alpha ≈ .12, paso 36–40 px).
- Formas orgánicas translúcidas (pétalos/hojas) que entran desde 1–2 esquinas, cortadas por el borde.
- Mancha de color difusa (radial, alpha ≤ .1) detrás del bloque principal.
- Semitono (halftone) que se desvanece en una esquina sobre fondos planos saturados.
- Grano de papel siempre, más fuerte en fondos planos saturados.

## 3. Sistema de serie (cabecera + pie)
- Cabecera de marca fija en todas: logotipo + separador + lema, o avatar + nombre + rol, o barra
  "logo · usuario · marca", o filete fino a todo el ancho con "PRINCIPIO #04" y un tramo de acento.
- Pie fijo: folio "01 / 06" con el número en acento, botón cuadrado de flecha, iconos (me gusta · comentar ·
  compartir) + "Guárdalo", o **barra de navegación de la serie** con iconos y el actual en acento.
- Indicador de puntos ●●● (el central en acento) cerca del titular.

## 4. Decoración con intención (máx. 3 piezas)
- Destellos ✦ de acento, 2–3, en zonas vacías (nunca sobre texto).
- Cinta/trazo grueso de acento (swoosh) **detrás** del recorte de la persona/objeto: le da profundidad.
- Objeto 3D o recorte que **sangra** por el borde del lienzo (da escala).
- Marcas de pincel ✓ / ✗ en comparativas en vez de iconos genéricos.
- Llamadas de anotación (líneas finas con punto y etiqueta "1. PRIMERO") para explicar.

## 5. Ritmo de serie
- Alternar fondo claro / oscuro entre láminas de la misma serie.
- Un mismo acento en todas; la variación viene de la escala y la composición, no del color.
- Mucho aire: el elemento protagonista ocupa 30–55 %; el resto respira.

## 6. Pieles implementadas (recipes-v2.js)
| Piel | Inspiración | Fondo | Titular | Serie |
|---|---|---|---|---|
| editorial | (la v2 anterior) | grano | serif + cursiva clave | folio mono |
| soft | Visumind | claro + puntos + pétalos | grotesca 800 + display fina | logotipo·lema / flecha |
| bold | Tanvir | crema ↔ oscuro alterno, mancha, destellos | minúsculas gigantes + punto de acento | avatar / folio acento / ●●● |
| poster | Zarz | acento plano + semitono + grano fuerte | ultra-negra mayúsculas | logo·usuario·marca / iconos + Guárdalo |
| swiss | Twointwo | blanco | condensada mayúsculas + antetítulo espaciado | filete "TEMA #N" / barra de iconos |
