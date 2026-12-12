// Catálogo de prueba: 5 tiendas ficticias con su kit de marca (lo que subiría quien vende:
// logo, colores, tipografías, tono) y 20 productos con precio y descripción escritos como
// los escribiría el vendedor. `foto` describe la foto que SUBE el vendedor (entrada simulada);
// `escena` es lo que la IA debe crear a partir de esa foto sin cambiar el producto.

export const BRANDS = {
  nativa: {
    name: "nativa", tagline: "Ropa de lino y algodón orgánico", handle: "@nativa.store",
    colors: { primary: "#B4532A", bg: "#F3EBDD", ink: "#2B2620", accent: "#6B7A4B", soft: "#E6D9C4" },
    fonts: { display: "Fraunces", body: "Inter Tight" }, voice: "cálida, natural, cercana",
    contacto: "Pide por WhatsApp · Envíos a todo el país", logo: "nativa",
  },
  denimlab: {
    name: "DENIMLAB", tagline: "Denim hecho para durar", handle: "@denimlab",
    colors: { primary: "#1E2B5E", bg: "#EEEBE3", ink: "#15182B", accent: "#E8A93A", soft: "#D9D4C7" },
    fonts: { display: "Oswald", body: "Inter Tight" }, voice: "urbana, directa",
    contacto: "Cambios gratis en 30 días · Tienda en Centro", logo: "denimlab",
  },
  volta: {
    name: "volta", tagline: "Accesorios para tu setup", handle: "@volta.tech",
    colors: { primary: "#C8F23A", bg: "#111213", ink: "#F4F5F0", accent: "#8A8F98", soft: "#1D1F22" },
    fonts: { display: "Space Grotesk", body: "Space Grotesk", mono: "JetBrains Mono" }, voice: "técnica, enérgica",
    contacto: "Garantía 12 meses · Envío en 24 h", logo: "volta",
  },
  kora: {
    name: "KÔRA", tagline: "Audio · sonido cálido", handle: "@kora.audio",
    colors: { primary: "#B5703F", bg: "#E9E1D4", ink: "#1C1B19", accent: "#4E5A52", soft: "#D8CDBB" },
    fonts: { display: "DM Serif Display", body: "Plus Jakarta Sans" }, voice: "sofisticada, sensorial",
    contacto: "Prueba 30 días en casa · Envío gratis", logo: "kora",
  },
  norte: {
    name: "norte", tagline: "Tecnología sin complicaciones", handle: "@norte.tech",
    colors: { primary: "#2350F0", bg: "#F1F3F7", ink: "#0D1324", accent: "#FF6B3D", soft: "#DDE3EE" },
    fonts: { display: "Sora", body: "Inter Tight" }, voice: "clara, optimista",
    contacto: "Hasta 12 cuotas sin interés · Retiro en tienda", logo: "norte",
  },
  zonaurbanas: {
    name: "Zona Urbanas 03", tagline: "Streetwear y tenis", handle: "@zonaurbanas03",
    colors: { primary: "#7B3FE4", bg: "#131215", ink: "#F5F3FA", accent: "#A877FF", soft: "#1F1D25" },
    fonts: { display: "Archivo Black", body: "Inter Tight", mono: "Silkscreen" }, voice: "urbana, directa, de barrio",
    contacto: "Pedidos por WhatsApp · Envíos a todo el país", logo: "zonaurbanas",
  },
};

// Cómo sube las fotos cada vendedor (entrada realista, sin retoque).
const PHONE = "Unretouched smartphone photo taken by a small online shop owner for their catalog, natural window daylight, slightly imperfect framing, realistic everyday setting";

export const PRODUCTS = [
  // ── nativa · colección lino (carrusel) ──
  { id: "nativa-camisa-lino", brand: "nativa", name: "Camisa de lino Mar", price: 39.9, desc: "100% lino lavado, fresca y suave desde el primer uso. Corte relajado con botones de coco.", tallas: ["S", "M", "L", "XL"], colores: [["Arena", "#D9C6A5"], ["Blanco", "#F7F4EE"], ["Terracota", "#B4532A"]],
    foto: `${PHONE}: a sand-beige washed linen long-sleeve shirt with coconut buttons and a small terracotta embroidered leaf on the chest pocket, laid flat on a white bedsheet, seen from above`,
    escena: "Editorial fashion campaign photo: a relaxed man in his thirties wearing this exact shirt, sleeves rolled, walking on a sunlit Mediterranean seaside promenade at golden hour, warm terracotta and cream tones" },
  { id: "nativa-oxford", brand: "nativa", name: "Camisa Oxford Puerto", price: 34.9, desc: "Algodón orgánico oxford, cuello abotonado. La camisa que combina con todo.", tallas: ["S", "M", "L", "XL"], colores: [["Celeste", "#A9C4DD"], ["Blanco", "#F7F4EE"]],
    foto: `${PHONE}: a light blue cotton oxford button-down shirt with a small terracotta embroidered leaf on the chest, hanging on a wooden hanger against a plain white wall`,
    escena: "Editorial fashion campaign photo: a young woman wearing this exact oxford shirt tucked into cream trousers, sitting at a sunny café terrace with terracotta walls and olive plants" },
  { id: "nativa-polo", brand: "nativa", name: "Polo piqué Raíz", price: 24.9, oldPrice: 29.9, desc: "Piqué de algodón orgánico, cuello que no se deforma. Nuestro básico más vendido.", tallas: ["S", "M", "L", "XL"], colores: [["Oliva", "#6B7A4B"], ["Crema", "#EFE6D2"], ["Marino", "#25304A"]],
    foto: `${PHONE}: a young man wearing an olive green cotton piqué polo shirt with a small cream embroidered leaf on the chest, standing against a plain light wall inside the shop, waist-up mirror-free photo`,
    escena: "Editorial fashion campaign photo: the same man wearing this exact olive polo, laughing in a sunny olive grove in the countryside, soft warm natural light" },
  { id: "nativa-sobrecamisa", brand: "nativa", name: "Sobrecamisa Cosecha", price: 54.9, desc: "Sarga de algodón pesado con dos bolsillos. Ideal para las noches frescas.", tallas: ["M", "L", "XL"], colores: [["Terracota", "#B4532A"], ["Oliva", "#6B7A4B"]],
    foto: `${PHONE}: a terracotta heavy cotton twill overshirt with two chest flap pockets and dark buttons, laid flat on a wooden floor, seen from above`,
    escena: "Editorial fashion campaign photo: a woman wearing this exact terracotta overshirt open over a cream t-shirt, standing in a wheat field at sunset, warm cinematic light" },

  // ── DENIMLAB · encuentra tu fit (carrusel) ──
  { id: "denim-recto", brand: "denimlab", name: "Jean Recto Clásico", price: 49, desc: "Denim 13 oz, tiro medio y pierna recta. El fit que nunca falla.", tallas: ["28", "30", "32", "34", "36"], fit: "Recto",
    foto: `${PHONE}: a pair of medium indigo straight-leg jeans with a mustard-yellow leather back patch, folded neatly on a grey concrete table`,
    escena: "Urban streetwear campaign photo: a young man wearing these exact straight-leg jeans with a white t-shirt, standing at a city crosswalk with motion blur behind, low angle, overcast soft light" },
  { id: "denim-baggy", brand: "denimlab", name: "Jean Baggy 90s", price: 55, desc: "Corte amplio y tiro alto, lavado claro vintage. Comodidad total.", tallas: ["26", "28", "30", "32"], fit: "Baggy",
    foto: `${PHONE}: a young woman wearing very wide light-wash baggy jeans with a mustard-yellow back patch and a plain black top, standing against a white wall in a small store, full-body photo`,
    escena: "Urban streetwear campaign photo: the same woman wearing these exact light-wash baggy jeans, sitting on a skate park ledge at golden hour, indigo and mustard tones" },
  { id: "denim-cargo", brand: "denimlab", name: "Cargo Ripstop", price: 45, desc: "Ripstop resistente con 6 bolsillos y tobillo ajustable.", tallas: ["S", "M", "L", "XL"], fit: "Cargo",
    foto: `${PHONE}: khaki-olive ripstop cargo trousers with six pockets and drawcord ankles, hanging on a clothes rack against a white wall`,
    escena: "Urban streetwear campaign photo: a young man wearing these exact cargo trousers with a black hoodie, leaning on a graffiti-free concrete wall in an industrial yard, crisp daylight" },
  { id: "denim-chino", brand: "denimlab", name: "Chino Slim", price: 39, desc: "Gabardina con elastano, fit slim que no aprieta. De la oficina al after.", tallas: ["28", "30", "32", "34"], fit: "Slim",
    foto: `${PHONE}: navy slim stretch chino trousers laid flat on a light wooden table, seen from above, a small mustard label on the waistband`,
    escena: "Urban lifestyle campaign photo: a man wearing these exact navy chinos with a white shirt, walking out of a modern office lobby, morning light" },

  // ── volta · arma tu escritorio (carrusel) + teclado (individual) ──
  { id: "volta-cable", brand: "volta", name: "Cable USB-C trenzado 2 m", price: 14.9, desc: "Carga 100 W y datos a 480 Mbps. Trenzado de nylon que aguanta 20.000 dobleces.", specs: [["Potencia", "100 W"], ["Largo", "2 m"], ["Dobleces", "20.000"]],
    foto: `${PHONE}: a coiled black braided nylon USB-C to USB-C cable with lime green connector rings, lying on a white desk`,
    escena: "Product campaign photo on a dark charcoal desk: this exact braided cable elegantly curved, plugged into a laptop side port, dramatic soft side light with a subtle lime rim light" },
  { id: "volta-gan", brand: "volta", name: "Cargador GaN 65 W", price: 39.9, desc: "3 puertos (2 USB-C + 1 USB-A). Carga tu laptop, móvil y reloj a la vez.", specs: [["Potencia", "65 W"], ["Puertos", "3"], ["Tamaño", "-40 %"]],
    foto: `${PHONE}: a compact matte black GaN wall charger with two USB-C ports and one USB-A port and a thin lime green stripe, standing on a white desk`,
    escena: "Product campaign photo: this exact charger plugged into a wall socket on a dark graphite wall, three cables connected, moody studio light with lime accent" },
  { id: "volta-powerbank", brand: "volta", name: "Power bank 20.000 mAh", price: 34.9, desc: "Carga rápida 30 W y pantalla de batería. Hasta 4 cargas de móvil.", specs: [["Capacidad", "20.000 mAh"], ["Salida", "30 W"], ["Cargas", "×4"]],
    foto: `${PHONE}: a matte black rectangular power bank with a small digital battery display and a lime green USB-C port ring, lying on a white desk next to a phone`,
    escena: "Product campaign photo: this exact power bank inside an open travel backpack pocket on a train seat, soft daylight, dark tones with a lime accent" },
  { id: "volta-hub", brand: "volta", name: "Hub USB-C 7 en 1", price: 44.9, desc: "HDMI 4K, 3 USB, lector SD/microSD y carga 100 W. Una sola conexión.", specs: [["HDMI", "4K 60 Hz"], ["Puertos", "7"], ["Carga", "100 W"]],
    foto: `${PHONE}: a slim space-grey aluminium USB-C hub with HDMI, USB and SD card ports and a lime green status LED, lying on a white desk`,
    escena: "Product campaign photo: this exact hub connected to a laptop on a minimalist dark desk setup with a monitor glow, cinematic low light, lime accent" },
  { id: "volta-teclado", brand: "volta", name: "Teclado mecánico V75", price: 79, oldPrice: 95, desc: "Formato 75 %, switches lineales y conexión triple: cable, 2.4 G y Bluetooth.", specs: [["Formato", "75 %"], ["Switch", "Lineal"], ["Batería", "4.000 mAh"]],
    foto: `${PHONE}: a compact 75% mechanical keyboard with dark grey keycaps and a single lime green escape key, on a white desk, seen from above at an angle`,
    escena: "Product campaign photo: this exact keyboard on a dark desk mat, hands typing softly, shallow depth of field, moody desk-lamp light with lime accent" },

  // ── KÔRA · audio (individuales) ──
  { id: "kora-k1", brand: "kora", name: "Audífonos K1", price: 159, oldPrice: 199, desc: "Cancelación de ruido adaptativa, 40 h de batería y almohadillas de cuero vegano.", specs: [["Batería", "40 h"], ["ANC", "Adaptativa"], ["Peso", "250 g"]],
    foto: `${PHONE}: over-ear wireless headphones in warm sand beige with copper metal sliders and cream vegan leather cushions, resting on a linen sofa`,
    escena: "Lifestyle campaign photo: a woman wearing these exact headphones, eyes closed, relaxing by a big window in a warm minimalist living room, golden afternoon light, sand and copper tones" },
  { id: "kora-pods", brand: "kora", name: "Kôra Pods", price: 89, desc: "Earbuds con estuche de carga inalámbrica, resistentes al sudor (IPX5).", specs: [["Batería", "28 h"], ["Agua", "IPX5"], ["Carga", "Inalámbrica"]],
    foto: `${PHONE}: a pair of sand-beige wireless earbuds next to their open pebble-shaped charging case with a copper hinge, on a wooden table`,
    escena: "Product campaign photo: this exact open earbud case with the earbuds resting on a smooth river stone, soft warm studio light, sand and copper palette, calm and premium" },
  { id: "kora-duna", brand: "kora", name: "Altavoz Duna", price: 129, desc: "Sonido 360°, resistente al agua y 20 h de música. Para la playa o tu sala.", specs: [["Sonido", "360°"], ["Batería", "20 h"], ["Agua", "IP67"]],
    foto: `${PHONE}: a cylindrical portable bluetooth speaker wrapped in sand-beige fabric with a copper top ring and a fabric strap, standing on a kitchen counter`,
    escena: "Lifestyle campaign photo: this exact speaker on a beach towel on warm sand at sunset, sea in the soft-focus background, warm golden tones" },

  // ── norte · teléfono (carrusel lanzamiento) + individuales ──
  { id: "norte-phone5", brand: "norte", name: "Norte Phone 5", price: 499, cuotas: "12 cuotas de $41,58", desc: "Pantalla OLED de 6,4\" a 120 Hz, cámara de 50 MP y batería para dos días.", specs: [["Pantalla", "6,4\" OLED 120 Hz"], ["Cámara", "50 MP + 12 MP"], ["Batería", "5.000 mAh"], ["Memoria", "256 GB"]], variantes: [["Azul Norte", "#2350F0"], ["Grafito", "#2A2D34"], ["Coral", "#FF6B3D"]],
    foto: `${PHONE}: the back of a modern smartphone in matte cobalt blue with a vertical pill-shaped dual camera module, lying face down on a white desk`,
    escena: "Lifestyle campaign photo: a hand holding this exact cobalt blue smartphone (back visible) on a bright city street, crisp morning light, clean blue and white tones" },
  { id: "norte-book14", brand: "norte", name: "Norte Book 14", price: 899, cuotas: "12 cuotas de $74,92", desc: "Laptop de 1,2 kg con 16 GB de RAM y SSD de 512 GB. Batería de 14 horas.", specs: [["RAM", "16 GB"], ["SSD", "512 GB"], ["Batería", "14 h"], ["Peso", "1,2 kg"]],
    foto: `${PHONE}: a thin silver aluminium 14-inch laptop, half open, with a small cobalt blue accent line on the hinge, on a white desk`,
    escena: "Lifestyle campaign photo: a young professional working on this exact laptop in a bright modern co-working space with plants, soft daylight, blue and white palette" },
  { id: "norte-tab", brand: "norte", name: "Norte Tab 11", price: 349, oldPrice: 399, desc: "Tablet de 11\" con lápiz incluido. Perfecta para estudiar y tomar notas.", specs: [["Pantalla", "11\" 2K"], ["Lápiz", "Incluido"], ["Batería", "10 h"]],
    foto: `${PHONE}: an 11-inch tablet with thin bezels in silver with a matching white stylus lying next to it, on a white desk, screen off`,
    escena: "Lifestyle campaign photo: a university student taking handwritten notes with the stylus on this exact tablet at a library desk, warm soft light, blue accents" },
  { id: "norte-watch", brand: "norte", name: "Norte Watch S", price: 179, desc: "GPS, ritmo cardíaco, sueño y 7 días de batería. Resistente al agua 5 ATM.", specs: [["Batería", "7 días"], ["GPS", "Integrado"], ["Agua", "5 ATM"]],
    foto: `${PHONE}: a square smartwatch with a matte graphite case and a cobalt blue silicone strap, screen off, lying on a white desk`,
    escena: "Sport campaign photo: a runner's wrist wearing this exact smartwatch during a morning run on a coastal path, dynamic, crisp light, blue and coral accents" },
  // ── Zona Urbanas 03 · tienda real (fotos y precios del vendedor) ──
  { id: "zu-emblema", brand: "zonaurbanas", tag: "Camiseta", short: "Emblema", name: "Camiseta Emblema", price: 28, desc: "Oversize de algodón pesado con emblema circular al pecho.", tallas: ["S", "M", "L", "XL"], colores: [["Hueso", "#E8E3CF"]], foto: "a streetwear t-shirt hanging on a white plastic hanger, photographed by the shop owner", natural: "laid perfectly flat, freshly ironed and wrinkle-free, NOT folded and with NO hanger, sleeves spread out neatly and symmetrically, seen straight from above (flat lay), on a clean light grey concrete table inside a small, real streetwear shop, the edge of a sneaker box and a small plant at the corners of the frame, the whole tee visible with margin around it" },
  { id: "zu-firsthope", brand: "zonaurbanas", tag: "Camiseta", short: "First Hope", name: "Camiseta First Hope", price: 28, desc: "Negra oversize con estampado gótico en azul y cruces.", tallas: ["S", "M", "L", "XL"], colores: [["Negro", "#111111"]], foto: "a streetwear t-shirt hanging on a white plastic hanger, photographed by the shop owner", natural: "laid perfectly flat, freshly ironed and wrinkle-free, NOT folded and with NO hanger, sleeves spread out neatly and symmetrically, seen straight from above (flat lay), on a clean light grey concrete table inside a small, real streetwear shop, the edge of a sneaker box and a small plant at the corners of the frame, the whole tee visible with margin around it" },
  { id: "zu-forever", brand: "zonaurbanas", tag: "Camiseta", short: "Forever Brave", name: "Camiseta Forever Brave", price: 28, desc: "Gris piedra con medallón bordado en la espalda.", tallas: ["S", "M", "L", "XL"], colores: [["Piedra", "#A9A196"]], foto: "a streetwear t-shirt hanging on a white plastic hanger, photographed by the shop owner", natural: "laid perfectly flat, freshly ironed and wrinkle-free, NOT folded and with NO hanger, sleeves spread out neatly and symmetrically, seen straight from above (flat lay), on a clean light grey concrete table inside a small, real streetwear shop, the edge of a sneaker box and a small plant at the corners of the frame, the whole tee visible with margin around it, back side facing the camera",
    cover: "A young man wearing this exact t-shirt BACKWARDS-FACING: we see his BACK and the big medallion print on the BACK of the shirt (the front of the shirt is plain); he stands with his back to the camera and turns his head to look back over his shoulder with a relaxed half smile, standing inside a small, real streetwear shop with a wall of sneakers and a clothing rail, like a casual phone photo taken by a friend" },
  { id: "zu-hellstar", brand: "zonaurbanas", tag: "Camiseta", short: "Hellstar", name: "Camiseta Hellstar", price: 35, desc: "Negra lavada con estampado frontal en azul y morado.", tallas: ["S", "M", "L", "XL"], colores: [["Negro lavado", "#1E1E1E"]], foto: "a streetwear t-shirt hanging on a white plastic hanger, photographed by the shop owner", natural: "laid perfectly flat, freshly ironed and wrinkle-free, NOT folded and with NO hanger, sleeves spread out neatly and symmetrically, seen straight from above (flat lay), on a clean light grey concrete table inside a small, real streetwear shop, the edge of a sneaker box and a small plant at the corners of the frame, the whole tee visible with margin around it" },
  { id: "zu-dc", brand: "zonaurbanas", tag: "Tenis", short: "DC Shoes", name: "Tenis DC Shoes", price: 70, desc: "Skate clásico acolchado, negro con estampado rosado.", foto: "a sneaker photographed by the shop owner on a plain background", natural: "on the light concrete floor of a small, real streetwear shop, three-quarter side view, a wall shelf with other sneakers softly out of focus behind, the whole shoe visible",
    cover: "The feet and lower legs of a young person wearing this exact pair of sneakers with loose black jeans, sitting on a high concrete step outside a small streetwear shop, seen from the front; frame it so the sneakers sit in the MIDDLE of the image (vertically centered) with the lower third showing the empty concrete step and pavement below them, like a casual phone photo taken by a friend" },
  { id: "zu-nb9060", brand: "zonaurbanas", tag: "Tenis", short: "NB 9060", name: "Tenis New Balance 9060", price: 70, desc: "Suela chunky, malla y gamuza en blanco, negro y azul.", foto: "a sneaker photographed by the shop owner on a plain background", natural: "on the light concrete floor of a small, real streetwear shop, three-quarter side view, a wall shelf with other sneakers softly out of focus behind, the whole shoe visible" },
  { id: "zu-nb9060-rosa", brand: "zonaurbanas", tag: "Tenis", short: "NB 9060 Rosa", name: "New Balance 9060 Rosa", price: 65, desc: "La misma silueta en rosa y crema, suela blanca.", foto: "a sneaker photographed by the shop owner on a plain background", natural: "on the light concrete floor of a small, real streetwear shop, three-quarter side view, a wall shelf with other sneakers softly out of focus behind, the whole shoe visible" },
  { id: "zu-kayano", brand: "zonaurbanas", tag: "Tenis", short: "Gel-Kayano 14", name: "ASICS Gel-Kayano 14", price: 75, desc: "Runner retro plateado con detalles dorados.", foto: "a sneaker photographed by the shop owner on a plain background", natural: "on the light concrete floor of a small, real streetwear shop, three-quarter side view, a wall shelf with other sneakers softly out of focus behind, the whole shoe visible" },
];

// Piezas del showroom: carruseles (varias láminas) e individuales.
export const PIECES = [
  { slug: "nativa-lino", cta: { label: "Pide la tuya por WhatsApp", sub: "Envíos a todo el país", icon: "chat" }, swipe: "Desliza para ver las 4 prendas", kind: "carrusel", brand: "nativa", title: "Colección Lino · Verano", subtitle: "Cuatro prendas frescas para los días largos", products: ["nativa-camisa-lino", "nativa-oxford", "nativa-polo", "nativa-sobrecamisa"], cover: "nativa-polo", coverTitle: "Lino para\nlos días largos", key: "Lino" },
  { slug: "denim-fits", panel: "deep navy #1E2B5E with light text", cta: { label: "Consulta tu talla por WhatsApp", sub: "Cambios gratis en 30 días", icon: "chat" }, swipe: "Desliza para ver los 4 cortes", kind: "carrusel", brand: "denimlab", title: "Encuentra tu fit", subtitle: "Cuatro cortes, un mismo denim", products: ["denim-recto", "denim-baggy", "denim-cargo", "denim-chino"], cover: "denim-baggy", coverTitle: "Encuentra\ntu fit", key: "fit" },
  { slug: "volta-setup", cta: { label: "Arma tu kit por WhatsApp", sub: "Garantía de 12 meses", icon: "chat" }, swipe: "Desliza para ver el kit", kind: "carrusel", brand: "volta", title: "Arma tu escritorio", subtitle: "Cuatro accesorios, un solo setup", products: ["volta-cable", "volta-gan", "volta-powerbank", "volta-hub"], bundle: { price: 119, before: 134.6 }, coverTitle: "Arma tu\nescritorio", key: "escritorio" },
  { slug: "norte-phone5", cta: { label: "Resérvalo en tienda", sub: "Hasta 12 cuotas sin interés", icon: "card" }, kind: "lanzamiento", brand: "norte", title: "Norte Phone 5", subtitle: "Ya disponible", products: ["norte-phone5"] },
  { slug: "volta-teclado", cta: { label: "Pídelo hoy", sub: "Te llega en 24 h", icon: "truck" }, kind: "single", layout: "oferta", products: ["volta-teclado"] },
  { slug: "kora-k1", cta: { label: "Pruébalos 30 días en casa", sub: "Envío gratis", icon: "refresh" }, kind: "single", layout: "oferta", products: ["kora-k1"] },
  { slug: "kora-pods", kind: "single", layout: "minimal", products: ["kora-pods"] },
  { slug: "kora-duna", kind: "single", layout: "lifestyle", products: ["kora-duna"] },
  { slug: "norte-book14", cta: { label: "Comprar en cuotas", sub: "12 sin interés", icon: "card" }, kind: "single", layout: "specs", products: ["norte-book14"] },
  { slug: "norte-tab", cta: { label: "Llévala con lápiz incluido", sub: "Hasta 12 cuotas sin interés", icon: "card" }, kind: "single", layout: "oferta", products: ["norte-tab"] },
  { slug: "norte-watch", kind: "single", layout: "lifestyle", products: ["norte-watch"] },
  { slug: "zu-camisas", cta: { label: "Pide la tuya por WhatsApp", sub: "Envíos a todo el país", icon: "chat" }, swipe: "Desliza para ver las 4 camisas", kind: "carrusel", brand: "zonaurbanas", title: "Camisas urbanas", subtitle: "Oversize, algodón pesado y estampados con actitud", products: ["zu-emblema", "zu-firsthope", "zu-forever", "zu-hellstar"], cover: "zu-forever", coverTitle: "Camisas\nurbanas", key: "urbanas" },
  { slug: "zu-tenis", cta: { label: "Consulta tu talla por WhatsApp", sub: "Pares listos para entrega", icon: "chat" }, swipe: "Desliza para ver los 4 pares", kind: "carrusel", brand: "zonaurbanas", title: "Tenis de la semana", subtitle: "Los pares más pedidos, listos para entrega", products: ["zu-dc", "zu-nb9060", "zu-nb9060-rosa", "zu-kayano"], cover: "zu-dc", coverTitle: "Tenis de\nla semana", key: "semana" },

];

// ── Showroom de productos (dic 2026): tres tiendas más con producto, personas y objetos ──
Object.assign(BRANDS, {
  onda: {
    name: "onda", tagline: "Audio para tu día", handle: "@onda.audio",
    colors: { primary: "#5E7A5A", bg: "#F2F1EC", ink: "#1C211C", accent: "#E9C46A", soft: "#E1E4DA" },
    fonts: { display: "Space Grotesk", body: "Inter Tight", mono: "JetBrains Mono" }, voice: "fresca, práctica",
    contacto: "Envío en 24 h · Garantía 12 meses", logo: "onda",
  },
  lua: {
    name: "lúa", tagline: "Cuidado de la piel, sin complicaciones", handle: "@lua.skin",
    colors: { primary: "#9A5B34", bg: "#F6EFE7", ink: "#2B2420", accent: "#D9A441", soft: "#EADFD2" },
    fonts: { display: "DM Serif Display", body: "Plus Jakarta Sans" }, voice: "cálida, honesta, sensorial",
    contacto: "Pide por WhatsApp · Envío gratis desde $40", logo: "lua",
  },
  barro: {
    name: "Barro Taller", tagline: "Cerámica hecha a mano", handle: "@barro.taller",
    colors: { primary: "#C2512B", bg: "#F3EEE6", ink: "#231F1B", accent: "#2E4A7D", soft: "#E5DCCD" },
    fonts: { display: "Sora", body: "Inter Tight" }, voice: "artesanal, cercana",
    contacto: "Pedidos por mensaje · Envíos a todo el país", logo: "barro",
  },
});

const PH = "Unretouched smartphone photo taken by a small online shop owner for their catalog, natural window daylight, slightly imperfect framing, realistic everyday setting";
PRODUCTS.push(
  // ── onda · audio ──
  { id: "onda-buds", brand: "onda", name: "Onda Buds", price: 59, oldPrice: 75, desc: "Cancelación de ruido activa y 30 horas con el estuche. Tres tamaños de almohadilla.", specs: [["Batería", "30 h"], ["ANC", "Activa"], ["Agua", "IPX4"]], colores: [["Salvia", "#9CB59A"], ["Arena", "#D8CBB3"], ["Negro", "#222222"]],
    foto: `${PH}: an open matte sage-green pebble-shaped wireless earbuds charging case with both sage-green earbuds inside and a small white 'onda' wordmark on the lid, lying on a light wooden desk next to a laptop edge`,
    escena: "Lifestyle product photo: a young man in a busy sunlit café wearing these exact sage-green earbuds, working on a laptop, people softly blurred behind" },
  { id: "onda-over", brand: "onda", name: "Onda Over", price: 89, desc: "Diadema plegable con almohadillas de espuma suave. 40 horas de música.", specs: [["Batería", "40 h"], ["Peso", "240 g"], ["ANC", "Activa"]], colores: [["Arena", "#D8CBB3"], ["Salvia", "#9CB59A"]],
    foto: `${PH}: a young woman wearing sand-beige over-ear wireless headphones with a small white 'onda' wordmark on the earcup, standing against a plain light wall in her apartment, waist-up photo, relaxed`,
    escena: "Lifestyle photo: the same woman wearing these exact headphones, walking on a sunny city street, eyes half closed enjoying music",
    cover: "The same young woman wearing these exact sand-beige headphones, sitting on a wide window sill of her apartment with a cup of coffee, looking out with a relaxed smile, soft morning light, like a casual phone photo taken by a friend" },
  { id: "onda-mini", brand: "onda", name: "Altavoz Onda Mini", price: 39, desc: "Sonido de 360° del tamaño de una taza. Aguanta salpicaduras.", specs: [["Batería", "12 h"], ["Agua", "IPX7"], ["Peso", "290 g"]],
    foto: `${PH}: a small cylindrical sage-green fabric-covered portable bluetooth speaker with a short strap and a small white 'onda' wordmark, standing on a kitchen counter next to a fruit bowl`,
    escena: "Lifestyle photo: this exact speaker on a picnic blanket in a park next to a basket and lemonade, warm afternoon light" },
  { id: "onda-dock", brand: "onda", name: "Base de carga 3 en 1", price: 35, desc: "Carga el móvil, el reloj y los audífonos a la vez, sin cables sueltos.", specs: [["Potencia", "15 W"], ["Equipos", "3"], ["Puerto", "USB-C"]],
    foto: `${PH}: a sage-green and white 3-in-1 wireless charging stand with a phone, a smartwatch and an earbuds case charging on it, on a bedside table`,
    escena: "Lifestyle photo: this exact charging stand on a tidy wooden desk at night with a warm lamp, a phone, watch and earbuds charging on it" },

  // ── lúa · cuidado de la piel ──
  { id: "lua-serum", brand: "lua", name: "Sérum de noche", price: 28, desc: "Niacinamida y ácido hialurónico. Tres gotas antes de dormir.", specs: [["Tamaño", "30 ml"], ["Piel", "Todas"], ["Uso", "Noche"]],
    foto: `${PH}: a small amber glass dropper bottle with a matte black dropper cap and a minimal cream label reading 'lúa' in a thin serif, standing on a bathroom shelf next to a folded towel`,
    escena: "Warm editorial photo: a woman with natural skin in a linen robe holding this exact bottle near her face by a window at dusk" },
  { id: "lua-crema", brand: "lua", name: "Crema hidratante", price: 24, desc: "Textura ligera que no deja brillo. Para la mañana y la noche.", specs: [["Tamaño", "50 ml"], ["Piel", "Mixta"], ["Uso", "Diario"]],
    foto: `${PH}: an open frosted white glass cream jar with a wooden lid placed beside it and a cream label reading 'lúa', showing the white cream inside, on a marble bathroom counter`,
    escena: "Still life photo: this exact cream jar open on a linen cloth with soft morning light and a sprig of eucalyptus" },
  { id: "lua-limpiador", brand: "lua", name: "Gel limpiador", price: 18, desc: "Limpia sin tirantez. Con avena y aloe.", specs: [["Tamaño", "150 ml"], ["Piel", "Sensible"], ["Uso", "Mañana y noche"]],
    foto: `${PH}: a young woman with natural skin and a white towel on her shoulders holding a frosted cream pump bottle with a cream label reading 'lúa' next to her face, smiling, in her bathroom, chest-up photo`,
    escena: "Warm photo: the same woman washing her face at a bright bathroom sink with this exact pump bottle beside her",
    cover: "The same young woman holding this exact pump bottle at chest height in her bright bathroom, fresh clean skin, hair in a loose bun, laughing naturally, soft morning window light, like a casual phone photo taken by a friend" },
  { id: "lua-spf", brand: "lua", name: "Protector solar SPF 50", price: 22, desc: "Fluido invisible, sin marcas blancas. Úsalo cada mañana.", specs: [["Protección", "SPF 50"], ["Tamaño", "50 ml"], ["Acabado", "Invisible"]],
    foto: `${PH}: a cream-colored squeeze tube with a terracotta cap and a minimal label reading 'lúa SPF 50', lying on a beach bag on a sunny balcony table`,
    escena: "Summer photo: this exact tube on a striped beach towel next to sunglasses and a straw hat, bright sun" },

  // ── Barro Taller · cerámica ──
  { id: "barro-taza", brand: "barro", name: "Taza Mar", price: 24, desc: "Gres torneado a mano, 350 ml. Apta para lavavajillas y microondas.", specs: [["Capacidad", "350 ml"], ["Material", "Gres"], ["Lavavajillas", "Sí"]], colores: [["Cobalto", "#2E4A7D"], ["Salvia", "#9CAF8E"], ["Óxido", "#B4532A"]],
    foto: `${PH}: a handmade stoneware mug with a slightly irregular shape, a speckled raw clay base and a glossy deep cobalt-blue glaze on the top two thirds, on a wooden kitchen table with morning light`,
    escena: "Warm photo: two hands holding this exact steaming cobalt mug of coffee on a cozy sofa with a knitted blanket",
    cover: "Close casual photo of a young woman in a cream knit sweater holding this exact cobalt mug with both hands near her chin, sitting at a sunny kitchen table, warm smile, like a casual phone photo taken by a friend" },
  { id: "barro-plato", brand: "barro", name: "Plato hondo Arena", price: 19, desc: "Para pasta, ensaladas y sopas. Cada esmalte sale distinto.", specs: [["Diámetro", "21 cm"], ["Material", "Gres"], ["Lavavajillas", "Sí"]], colores: [["Crema", "#EFE6D2"], ["Salvia", "#9CAF8E"]],
    foto: `${PH}: a handmade cream-glazed stoneware deep plate with a speckled raw clay rim, on a linen tablecloth, seen from slightly above`,
    escena: "Food photo: this exact plate filled with fresh pasta and basil on a rustic wooden table with a glass of wine" },
  { id: "barro-jarron", brand: "barro", name: "Jarrón Duna", price: 32, desc: "Alto y estrecho, perfecto para una rama o flores secas.", specs: [["Alto", "24 cm"], ["Material", "Gres"], ["Agua", "Apto"]], colores: [["Óxido", "#B4532A"], ["Crema", "#EFE6D2"]],
    foto: `${PH}: a tall narrow handmade stoneware vase with a matte rust-orange glaze and visible throwing rings, holding a single olive branch, on a white shelf`,
    escena: "Interior photo: this exact vase with dried pampas grass on a sunlit wooden sideboard in a calm living room" },
  { id: "barro-cuencos", brand: "barro", name: "Set de 4 cuencos", price: 48, oldPrice: 56, desc: "Cuatro esmaltes, uno de cada color. Para el desayuno o para picar.", specs: [["Piezas", "4"], ["Diámetro", "13 cm"], ["Lavavajillas", "Sí"]],
    foto: `${PH}: four small handmade stoneware bowls in cobalt blue, sage green, cream and rust glazes, nested together on a kitchen counter`,
    escena: "Breakfast photo: these exact four bowls with granola, berries and yogurt on a sunny table" },
);

PIECES.push(
  { slug: "onda-audio", cta: { label: "Pide el tuyo por WhatsApp", sub: "Envío en 24 h", icon: "chat" }, swipe: "Desliza para ver los 4 equipos", kind: "carrusel", brand: "onda", title: "Audio para tu día", subtitle: "Cuatro equipos, una misma marca", products: ["onda-buds", "onda-over", "onda-mini", "onda-dock"], cover: "onda-over", coverTitle: "Audio para\ntu día", key: "tu día" },
  { slug: "lua-rutina", cta: { label: "Arma tu rutina por WhatsApp", sub: "Envío gratis desde $40", icon: "chat" }, swipe: "Desliza para ver los 4 pasos", kind: "carrusel", brand: "lua", title: "Tu rutina en 4 pasos", subtitle: "Limpia, trata, hidrata y protege", products: ["lua-limpiador", "lua-serum", "lua-crema", "lua-spf"], cover: "lua-limpiador", coverTitle: "Tu rutina\nen 4 pasos", key: "4 pasos" },
  { slug: "barro-mesa", cta: { label: "Pide por mensaje", sub: "Envíos a todo el país", icon: "chat" }, swipe: "Desliza para ver las 4 piezas", kind: "carrusel", brand: "barro", title: "Hecho a mano", subtitle: "Cuatro piezas para tu mesa", products: ["barro-taza", "barro-plato", "barro-jarron", "barro-cuencos"], cover: "barro-taza", coverTitle: "Hecho a\nmano", key: "mano" },
);
