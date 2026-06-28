import type { ScenarioCardData } from "../types/scenario";
import { CardRailItem } from "./CardRailItem";
import { SubtopicFilters } from "./SubtopicFilters";

interface CardRailProps {
  activeCardId: string;
  activeSubtopics: string[];
  cards: ScenarioCardData[];
  completedCards: Set<string>;
  onClearSubtopics: () => void;
  onSelectCard: (cardId: string) => void;
  onSelectSubtopic: (tag: string) => void;
  subtopics: string[];
}

export function CardRail({
  activeCardId,
  activeSubtopics,
  cards,
  completedCards,
  onClearSubtopics,
  onSelectCard,
  onSelectSubtopic,
  subtopics,
}: CardRailProps) {
  return (
    <section
      aria-label="Cases in this section"
      className="min-w-0"
    >
      <div className="mb-3">
        <SubtopicFilters
          activeSubtopics={activeSubtopics}
          onClearSubtopics={onClearSubtopics}
          onSelectSubtopic={onSelectSubtopic}
          subtopics={subtopics}
        />
      </div>

      <div className="scrollbar-subtle flex flex-nowrap gap-3 overflow-x-auto overscroll-x-contain pb-1 pr-1">
        {cards.map((card) => (
          <CardRailItem
            active={card.id === activeCardId}
            card={card}
            completed={completedCards.has(card.id)}
            key={card.id}
            onSelect={() => onSelectCard(card.id)}
          />
        ))}
      </div>
    </section>
  );
}
