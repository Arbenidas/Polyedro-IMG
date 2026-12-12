// Revisión a ojo de todas las láminas: texto bien escrito, coherencia de la serie, acabado y respeto de la zona segura.
window.QUALITY = {
  openai: { score: 5, tag: "Calidad de referencia", color: "#6FCF97", notes: [
    "El texto en español sale perfecto: ni una errata en 12 láminas.",
    "El acabado más rico: fotografía, texturas y detalles de imprenta.",
    "Respeta cabecera, pie y folio dentro de la zona segura.",
    "Lo más lento (~28 s por lámina) y sin precio fijo publicado.",
    "Hoy no pudo generar los 4 temas nuevos: la app llegó a su tope diario de 500 imágenes.",
  ] },
  nb2: { score: 4, tag: "Barato y rápido", color: "#F2C94C", notes: [
    "El más rápido (~10 s) y el más barato: ~$0.40 por carrusel.",
    "Skincare, foto de producto y correr salen limpios y coherentes.",
    "Erratas sueltas: «SIEAN 20 minutos», «BOTÁNICA DICA», notas escritas a mano sin sentido.",
    "A veces cuela instrucciones del prompt: códigos de color (#F2C230) y un «88 %» en las láminas de finanzas, más una etiqueta «Portfolio» inventada.",
    "Habría que revisar cada carrusel antes de publicar.",
  ] },
  nbpro: { score: 4, tag: "Buen respaldo", color: "#56CCF2", notes: [
    "El texto más limpio de Gemini y una tipografía más cuidada (condensadas, jerarquía clara).",
    "Notas manuscritas con sentido y buenas metáforas visuales (la balanza de necesidad vs deseo).",
    "Ignora la zona segura: pone cabecera y folio pegados al borde y el recorte 4:5 los corta. Se arregla pidiendo 4:5 directo.",
    "Un «enrgía» en plantas y algún marco raro (paso a paso de correr).",
    "El doble de caro que Nano Banana 2 y 7 láminas cortadas por el tope de gasto mensual de Google.",
  ] },
};
