import type { ScenarioCardData, ScenarioSection } from "../types/scenario";
import { CardRail } from "./CardRail";
import { ScenarioCard } from "./ScenarioCard";

interface ScenarioWorkspaceProps {
  activeCard: ScenarioCardData;
  activeSection: ScenarioSection;
  activeSubtopics: string[];
  completedCards: Set<string>;
  filteredCards: ScenarioCardData[];
  onClearSubtopics: () => void;
  onSelectCard: (cardId: string) => void;
  onSelectSubtopic: (tag: string) => void;
  onToggleCardCompleted: (cardId: string) => void;
}

export function ScenarioWorkspace({
  activeCard,
  activeSection,
  activeSubtopics,
  completedCards,
  filteredCards,
  onClearSubtopics,
  onSelectCard,
  onSelectSubtopic,
  onToggleCardCompleted,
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
        completedCards={completedCards}
        onClearSubtopics={onClearSubtopics}
        onSelectCard={onSelectCard}
        onSelectSubtopic={onSelectSubtopic}
        subtopics={subtopics}
      />

      <ScenarioCard
        completed={completedCards.has(activeCard.id)}
        key={activeCard.id}
        onToggleCompleted={() => onToggleCardCompleted(activeCard.id)}
        scenario={activeCard}
      />
    </div>
  );
}
