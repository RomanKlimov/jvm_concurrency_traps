import type { ScenarioCardData, ScenarioSection } from "../types/scenario";
import { CardRail } from "./CardRail";
import { ScenarioCard } from "./ScenarioCard";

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
      <CardRail
        activeCardId={activeCard.id}
        activeSubtopics={activeSubtopics}
        cards={filteredCards}
        onSelectCard={onSelectCard}
        onSelectSubtopic={onSelectSubtopic}
        subtopics={subtopics}
      />

      <ScenarioCard key={activeCard.id} scenario={activeCard} />
    </div>
  );
}
