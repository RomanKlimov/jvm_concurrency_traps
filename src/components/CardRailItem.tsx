import { CheckCircle2 } from "lucide-react";
import type { MouseEvent } from "react";
import { cardPath } from "../seo/routes";
import type { ScenarioCardData } from "../types/scenario";
import { cn } from "../utils/cn";

interface CardRailItemProps {
  active: boolean;
  card: ScenarioCardData;
  completed: boolean;
  onSelect: () => void;
}

export function CardRailItem({
  active,
  card,
  completed,
  onSelect,
}: CardRailItemProps) {
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    onSelect();
  }

  return (
    <a
      aria-current={active ? "true" : undefined}
      className={cn(
        "min-w-[220px] flex-none rounded-[8px] border p-3 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-400",
        active
          ? "border-[#6849bf] bg-stone-50 shadow-[inset_0_0_0_1px_#6849bf]"
          : "border-stone-200 bg-white hover:bg-stone-50",
      )}
      href={cardPath(card.id)}
      onClick={handleClick}
    >
      <div className="flex min-w-0 items-start justify-between gap-2">
        <div className="ui-item-title truncate text-[#6849bf]">{card.title}</div>
        {completed && (
          <CheckCircle2
            aria-label="Completed"
            className="mt-0.5 h-4 w-4 shrink-0 text-signal-green"
          />
        )}
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {card.subtopicTags.slice(0, 2).map((tag) => (
          <span
            className="ui-badge border-stone-200 bg-white text-stone-500"
            key={tag}
          >
            {tag}
          </span>
        ))}
        {card.isPlaceholder && (
          <span className="ui-badge border-stone-200 bg-stone-50 text-stone-500">
            soon
          </span>
        )}
      </div>
    </a>
  );
}
