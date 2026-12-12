// Lista única de showrooms, en el orden en que se hicieron. La usan el índice y la barra de cada showroom.
// [carpeta o página, día, commit, título, qué se probó, tipo]
window.SHOWROOMS = [
  ['showroom-recetas', '11 dic', 'fb0c13e', '20 recetas × 6 estilos', 'La primera prueba: las mismas 20 recetas de composición en 6 estilos visuales, todo en HTML.', 'Por capas'],
  ['showroom-v2', '11 dic', '87ffc61', 'Recetas con pieles', 'Contenido escrito por GPT, compuesto con recetas y pieles tipográficas.', 'Por capas'],
  ['showroom-full-ia', '11 dic', '87ffc61', 'Primera lámina full IA', 'GPT Image compone la lámina completa: imagen, texto y diseño.', 'Solo IA'],
  ['showroom-tech', '11 dic', '515c518', 'Tecnología · full IA', 'Contenido de tecnología con láminas generadas enteras por IA.', 'Solo IA'],
  ['showroom-capas', '11 dic', '515c518', 'Tecnología · por capas', 'El mismo contenido tech con capas editables y logos oficiales.', 'Por capas'],
  ['showroom-catalogo', '11 dic', '515c518', 'Catálogo de productos · por capas', 'Tiendas de prueba con su logo, colores y fotos de producto.', 'Por capas'],
  ['showroom-catalogo-ia', '11 dic', '1caadf1', 'Catálogo de productos · solo IA', 'Las mismas tiendas y productos, con la lámina entera compuesta por GPT Image.', 'Solo IA'],
  ['showroom-zona-urbanas', '11 dic', '14a8bb4', 'Primer vendedor real', 'Zona Urbanas 03: camisas y tenis, por capas (streetwear) y solo IA.', 'Ambos'],
  ['showroom-estilos', '12 dic', '577c9db', 'Estilos del Studio', 'Un carrusel por cada uno de los estilos del Studio, generado como lo haría el producto.', 'Solo IA'],
  ['showroom-referencias', '12 dic', '577c9db', 'Desde tu referencia', 'Subes una imagen de referencia y la IA hace un carrusel con ese look sobre otro tema.', 'Solo IA'],
  ['showroom-capas-ia', '12 dic', '577c9db', 'Capas con calidad IA', 'La IA pinta la escena sin texto y la tipografía va en capas editables.', 'Ambos'],
  ['showroom-productos-estilo', '12 dic', '73adcce', 'Productos con estilos (descartado)', 'Productos tratados como publicaciones normales: el estilo mandaba más que el producto.', 'Ambos'],
  ['showroom-productos', '12 dic', '73adcce', 'Productos · formato catálogo', 'Audio, cosmética y cerámica: producto al centro, precio y ficha.', 'Ambos'],
  ['showroom-productos/uno.html', '12 dic', '70ad4d4', 'Un producto, varios ángulos', 'Cada lámina muestra el producto desde otro ángulo, con layouts sin tarjeta y ficha final.', 'Ambos'],
  ['showroom-modelos', '12 dic', 'fa030f1', 'OpenAI vs Nano Banana', 'El mismo carrusel dibujado por tres modelos, con precio, velocidad y calidad lado a lado.', 'Comparativa'],
];
