import type {LocalTechnique} from '@polyedro/contracts';

const TECHNIQUE_MIXES:Record<LocalTechnique,LocalTechnique[]>={
  screenprint:['screenprint','paper-collage','woodcut','gouache'],risograph:['risograph','pencil-study','technical-watercolor','vector-editorial'],
  'paper-collage':['paper-collage','woodcut','vector-editorial','technical-watercolor'],woodcut:['woodcut','paper-collage','gouache','vector-editorial'],
  'technical-watercolor':['technical-watercolor','pencil-study','gouache','paper-collage'],'photographic-duotone':['photographic-duotone','paper-collage','pencil-study','vector-editorial'],
  'editorial-photography':['editorial-photography','paper-collage','technical-watercolor','woodcut'],'clay-sculpture':['clay-sculpture','paper-collage','gouache','pencil-study'],
  'ink-drawing':['ink-drawing','paper-collage','gouache','vector-editorial'],'pencil-study':['pencil-study','technical-watercolor','paper-collage','gouache'],
  gouache:['gouache','vector-editorial','technical-watercolor','woodcut'],'vector-editorial':['vector-editorial','paper-collage','gouache','pencil-study'],
};

/** Curated mix favors media that stayed visibly distinct in the local Klein comparison. */
export function variedTechniquePlan(base:LocalTechnique,count:number):LocalTechnique[]{return TECHNIQUE_MIXES[base].slice(0,Math.max(0,Math.min(4,count)));}
