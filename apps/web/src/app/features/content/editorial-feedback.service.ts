import { Injectable } from "@angular/core";
import type { DiagramFallback, KnowledgeBrief } from "@polyedro/contracts";

export type EditorialFeedbackProfile = {
  preferredReadingLevel?: KnowledgeBrief["readingLevel"];
  avoidTerms: string[];
  preferredHookAngles: string[];
  removedRecipes: string[];
  preferredDiagramFallback?: DiagramFallback;
  updatedAt: string;
};

const STORAGE_KEY = "polyedro-editorial-feedback-v1";

const empty = (): EditorialFeedbackProfile => ({
  avoidTerms: [], preferredHookAngles: [], removedRecipes: [], updatedAt: new Date(0).toISOString(),
});

@Injectable({ providedIn: "root" })
export class EditorialFeedbackService {
  profile(): EditorialFeedbackProfile {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? { ...empty(), ...JSON.parse(raw) as EditorialFeedbackProfile } : empty();
    } catch {
      return empty();
    }
  }




}
