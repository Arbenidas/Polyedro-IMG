/*
 * Carrusel v2: lo que la IA escribe y lo que el motor dibuja. Los tipos viven
 * en @polyedro/contracts (los comparten la API y el editor); aquí se
 * reexportan con los nombres que usa el motor.
 */
export type {
  CarouselArt, CarouselDoc, CarouselNode as DiagramNode, CarouselPictogram as Pictogram, CarouselSlide,
  CarouselStyleId, CarouselVersusSide as VersusSide,
} from "@polyedro/contracts";
import type { CarouselSlide } from "@polyedro/contracts";
export type CarouselRecipe = CarouselSlide["recipe"];
