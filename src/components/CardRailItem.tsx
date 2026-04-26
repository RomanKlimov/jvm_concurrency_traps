import type { ScenarioCardData } from "../types/scenario";
import { cn } from "../utils/cn";

interface CardRailItemProps {
  active: boolean;
  card: ScenarioCardData;
  onSelect: () => void;
}

export function CardRailItem({ active, card, onSelect }: CardRailItemProps) {
  return (
    <button
      aria-current={active ? "true" : undefined}
      className={cn(
        "min-w-[220px] flex-none rounded-[8px] border p-3 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-400",
        active
          ? "border-stone-900 bg-stone-50"
          : "border-stone-200 bg-white hover:bg-stone-50",
      )}
      onClick={onSelect}
      type="button"
    >
      <div className="truncate text-sm font-semibold text-stone-950">
        {card.title}
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {card.subtopicTags.slice(0, 2).map((tag) => (
          <span
            className="rounded-full border border-stone-200 bg-white px-2 py-0.5 text-[11px] font-medium text-stone-500"
            key={tag}
          >
            {tag}
          </span>
        ))}
        {card.isPlaceholder && (
          <span className="rounded-full border border-stone-200 bg-stone-50 px-2 py-0.5 text-[11px] font-medium text-stone-500">
            soon
          </span>
        )}
      </div>
    </button>
  );
}
