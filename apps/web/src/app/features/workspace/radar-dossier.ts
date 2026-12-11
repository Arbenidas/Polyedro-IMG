import type { Dossier } from "@polyedro/contracts";
import { parseCitations, parseExpansion, parseKnowledgeBrief, type RadarItem } from "../radar/radar.logic";

/** Carry the complete radar research into each format without attributing every claim to one URL. */
export function radarDossier(item:RadarItem):Dossier {
  const sources=parseCitations(item.citations);
  const urls=new Set(sources.map(source=>source.url));
  const brief=parseKnowledgeBrief(item.knowledge_brief);
  const facts=(brief?.claims??[]).filter(claim=>claim.sourceUrl&&urls.has(claim.sourceUrl))
    .map(claim=>({text:claim.text,url:claim.sourceUrl!,attribution:sources.find(source=>source.url===claim.sourceUrl)?.siteName}));
  // Las cards nuevas no traen ficha: la explicación llega con el detalle generado al abrir el tema.
  const explanation=brief?.explanation?.trim()||parseExpansion(item.expansion).detail?.explanation.trim()||"";
  const ready=explanation.replace(/```[\s\S]*?```/g," ").split(/\s+/).filter(Boolean).length>=350&&
    explanation.split("\n").filter(line=>line.startsWith("## ")).length>=4&&new Set(facts.map(fact=>fact.url)).size>=2&&facts.length>=5;
  return {title:item.title,summary:explanation||item.summary_es,whyItMatters:item.why_it_matters,angle:item.suggested_angle,
    primer:item.primer_es||undefined,knowledgeBrief:brief,originalText:item.title,explanationReady:ready,
    verifiedAt:item.last_seen_at,evidenceStatus:sources.length?"sources":"authored",
    warning:ready?"Ficha preparada con varias fuentes. Revisa los ejemplos y sus condiciones antes de publicar.":"Revisa los extractos y sus fuentes antes de publicar.",
    facts:facts.length?facts:item.takeaways.map(text=>({text,url:""})),sources};
}
