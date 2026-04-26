import type { ScenarioCardData } from "../types/scenario";
import { CardRailItem } from "./CardRailItem";

interface CardRailProps {
  activeCardId: string;
  cards: ScenarioCardData[];
  onSelectCard: (cardId: string) => void;
}

export function CardRail({
  activeCardId,
  cards,
  onSelectCard,
}: CardRailProps) {
  return (
    <section
      aria-label="Cases in this section"
      className="rounded-[8px] border border-stone-200 bg-white p-3 shadow-soft"
    >
      <div className="mb-3 flex min-w-0 flex-wrap items-center gap-2">
        <h2 className="text-sm font-semibold text-stone-950">Cases</h2>
      </div>

      <div className="scrollbar-subtle flex flex-nowrap gap-3 overflow-x-auto overscroll-x-contain pb-1 pr-1">
        {cards.map((card) => (
          <CardRailItem
            active={card.id === activeCardId}
            card={card}
            key={card.id}
            onSelect={() => onSelectCard(card.id)}
          />
        ))}
      </div>
    </section>
  );
}
