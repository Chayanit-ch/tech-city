import { KNOWLEDGE_CARDS, TOTAL_KNOWLEDGE_CARDS } from "../data/knowledgeCards";
import type { KnowledgeCard } from "../types";

export function unlockedCards(tags: string[]): KnowledgeCard[] {
  const set = new Set(tags);
  return KNOWLEDGE_CARDS.filter((c) => set.has(c.tag));
}

export { KNOWLEDGE_CARDS, TOTAL_KNOWLEDGE_CARDS };
