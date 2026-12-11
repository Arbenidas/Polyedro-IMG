import type {Dossier,EditorialIdea} from '@polyedro/contracts';

/** A pitch is direction for writing; keep researched facts and sources separate and intact. */
export function focusDossier(dossier:Dossier,idea:EditorialIdea):Dossier {
  return {...dossier,title:idea.title,editorialFocus:structuredClone(idea),
    angle:`${idea.hook} Enseña: ${idea.promise} Punto de partida: ${idea.startingPoint} Caso ilustrativo: ${idea.example}`.slice(0,1000)};
}
export function focusResearchQuery(dossier:Dossier):string {
  const focus=dossier.editorialFocus;
  return focus?`${focus.title}. ${focus.promise}`.slice(0,300):dossier.originalText||dossier.summary||dossier.title;
}
export function needsResearch(dossier:Dossier):boolean {
  return !dossier.summary.trim()||(dossier.researchMode!=='notes'&&(!dossier.sources.length||!dossier.facts.length||!dossier.explanationReady));
}

/** La fuente original de un tema que ya la trae (Radar o enlace): se lee primero al investigar. */
export function primarySource(dossier:Dossier):string|undefined {
  if(dossier.editorialFocus)return undefined;
  const url=dossier.sources?.find(source=>/^https:\/\//.test(source.url))?.url;
  return url||undefined;
}
