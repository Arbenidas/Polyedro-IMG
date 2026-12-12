// Showroom de productos: 3 marcas ficticias (objeto tecnológico con persona, cosmética con
// modelo, cerámica artesanal), cada una en un estilo del Studio y en dos versiones: solo IA y
// capas con calidad IA. Mismo texto en ambas para compararlas.
export const HANDLE_OF = { onda: "@onda.audio", lua: "@lua.skin", barro: "@barro.taller" };

export const PRODUCTS = [
  {
    id: "onda", brand: "Onda", style: "sticker-desk", topic: "Producto · tecnología",
    product: "Onda Buds: matte sage-green wireless earbuds with a smooth pebble-shaped sage-green charging case with a small white 'onda' wordmark engraved on the lid",
    palette: ["#7A5434", "#FFF3A6", "#FFFFFF", "#1E1E1E", "#9CB59A"],
    slides: [
      { kind: "cover", kicker: "Nuevo", title: "Tus horas de foco, sin ruido", key: "sin ruido", body: "Onda Buds · cancelación de ruido activa", zone: "top",
        shot: "Overhead sunny wooden desk: the open Onda Buds case with both earbuds in the lower right, a laptop at the top edge and an iced coffee bottom-left, the case and the coffee outlined with thick white sticker borders, motion marks around the earbuds." },
      { kind: "point", n: "01", title: "Cancelación de ruido", body: "Bloquea el café, el tráfico y la oficina.", zone: "top",
        shot: "Warm photo of a young man working on a laptop in a busy café wearing the sage-green Onda Buds, seen from the side in the lower half, people blurred behind; the earbud outlined with a white sticker border and small sound-wave doodles being crossed out." },
      { kind: "point", n: "02", title: "30 horas con el estuche", body: "Carga una vez y olvídate toda la semana.", zone: "bottom",
        shot: "Overhead close-up of the closed sage-green pebble case charging with a USB-C cable on the wooden desk in the upper half, a hand-drawn battery doodle with five bars beside it, white sticker outline around the case." },
      { kind: "point", n: "03", title: "Ajuste para todo el día", body: "Tres tamaños de almohadilla incluidos.", zone: "top",
        shot: "Overhead: one sage-green earbud and three silicone ear tips in small, medium and large sizes laid in a row on the wooden desk in the lower half, each with a white sticker outline and tiny hand-drawn 'S M L' style dots (no letters)." },
      { kind: "closing", title: "Desde $59", body: "Envío gratis esta semana.", button: "Comprar ahora", zone: "top",
        shot: "Overhead: a phone showing an order confirmation screen with the earbuds picture, next to the open case with the earbuds, in the lower half of the sunny desk; both outlined with white sticker borders." },
    ],
  },
  {
    id: "lua", brand: "Lúa", style: "photo-editorial", topic: "Producto · cosmética",
    product: "Lúa serum: a small amber glass dropper bottle with a matte black dropper cap and a minimal cream label reading 'lúa' in a thin serif",
    palette: ["#2B2420", "#F4EEE6", "#E8B04A", "#C9B8A3", "#FFFFFF"],
    slides: [
      { kind: "cover", kicker: "Rutina de noche", title: "Tu rutina de noche, en un solo paso", key: "un solo paso", body: "Sérum Lúa con niacinamida y ácido hialurónico", zone: "top",
        shot: "Cinematic photo at dusk: a woman with natural skin in a linen robe by a big window holding the Lúa amber dropper bottle near her face in the lower half, warm golden light, the upper half is calm softly lit wall." },
      { kind: "point", n: "01", title: "Tres gotas por la noche", body: "Sobre la piel limpia, antes de dormir.", zone: "top",
        shot: "Close-up photo in the lower half: a hand holding the Lúa black dropper releasing a drop onto the fingertips of the other hand, the amber bottle on a stone bathroom shelf, soft evening light; the upper half is a calm blurred wall." },
      { kind: "point", n: "02", title: "Ingredientes que entiendes", body: "Niacinamida, ácido hialurónico y nada más.", zone: "top",
        shot: "Still life photo in the lower half: the Lúa amber bottle standing on a linen cloth next to a small glass bowl of clear gel and a single drop on a glass slab, morning window light; calm wall above." },
      { kind: "point", n: "03", title: "Sin perfume añadido", body: "Pensado para pieles sensibles.", zone: "top",
        shot: "Portrait photo in the lower half: the same woman with eyes closed, touching her cheek gently, soft natural light, a white towel on her shoulders; the upper half is a calm softly lit wall." },
      { kind: "closing", title: "Pruébalo este mes", body: "Envío gratis en tu primer pedido.", button: "Pedir el mío", zone: "top",
        shot: "Photo in the lower half: the Lúa amber bottle and its cream box on a bedside table next to a small lamp and a folded book, warm night light; calm wall above." },
    ],
  },
  {
    id: "barro", brand: "Barro Taller", style: "editorial-paper", topic: "Producto · artesanía",
    product: "Barro Taller mugs: handmade stoneware mugs with a slightly irregular shape, a speckled raw clay base and a glossy glaze on the top two thirds (glazes: deep cobalt blue, sage green, cream and rust)",
    palette: ["#F5F2EB", "#161514", "#E85527", "#F7DF64", "#FFFFFF"],
    slides: [
      { kind: "cover", kicker: "Cerámica", title: "Tazas hechas a mano, una a una", key: "a mano", body: "Gres esmaltado en pequeños lotes", zone: "top",
        shot: "Warm cream textured paper: in the lower half, a real photographic cutout of a cobalt-blue handmade Barro Taller mug with steam and natural shadow, a small orange circle behind it." },
      { kind: "point", n: "01", title: "Torneadas en el taller", body: "Cada pieza sale del torno con forma única.", zone: "top",
        shot: "Warm cream paper: in the lower half, a photographic cutout of two clay-covered hands shaping a mug on a pottery wheel, natural shadow, a few clay crumbs." },
      { kind: "point", n: "02", title: "Apta para lavavajillas", body: "Bonitas y para el uso diario.", zone: "bottom",
        shot: "Warm cream paper: in the upper half, a photographic cutout of a stack of three Barro Taller mugs (sage, cream, rust) drying upside down on a wooden dish rack with water drops, natural shadow." },
      { kind: "point", n: "03", title: "Lotes pequeños", body: "Cuando se acaban, el siguiente esmalte es distinto.", zone: "top",
        shot: "Warm cream paper: in the lower half, a row of four Barro Taller mugs in cobalt, sage, cream and rust as photographic cutouts with natural shadows." },
      { kind: "closing", title: "$24 la taza", body: "Pide la tuya por mensaje.", button: "Ver colección", zone: "top",
        shot: "Warm cream paper: in the lower half, a photographic cutout of a rust mug on a small wooden tray with a linen napkin and a coffee bag, natural shadow." },
    ],
  },
];
