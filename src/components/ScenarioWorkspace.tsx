import type { ScenarioCardData, ScenarioSection } from "../types/scenario";
import { CardRail } from "./CardRail";
import { ScenarioCard } from "./ScenarioCard";
import { SubtopicFilters } from "./SubtopicFilters";

interface ScenarioWorkspaceProps {
  activeCard: ScenarioCardData;
  activeSection: ScenarioSection;
  activeSubtopics: string[];
  filteredCards: ScenarioCardData[];
  onSelectCard: (cardId: string) => void;
  onSelectSubtopic: (tag: string) => void;
}

export function ScenarioWorkspace({
  activeCard,
  activeSection,
  activeSubtopics,
  filteredCards,
  onSelectCard,
  onSelectSubtopic,
}: ScenarioWorkspaceProps) {
  const subtopics = Array.from(
    new Set(activeSection.cards.flatMap((card) => card.subtopicTags)),
  );

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs uppercase text-stone-400">
            {activeSection.tagline}
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-stone-950">
            {activeSection.title}
          </h1>
        </div>
      </div>

      <SubtopicFilters
        activeSubtopics={activeSubtopics}
        onSelectSubtopic={onSelectSubtopic}
        subtopics={subtopics}
      />

      <CardRail
        activeCardId={activeCard.id}
        cards={filteredCards}
        onSelectCard={onSelectCard}
      />

      <ScenarioCard key={activeCard.id} scenario={activeCard} />
    </div>
  );
}
