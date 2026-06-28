import { Check } from "lucide-react";
import type { MouseEvent } from "react";
import { cn } from "../utils/cn";

interface SubtopicFiltersProps {
  activeSubtopics: string[];
  onClearSubtopics: () => void;
  onSelectSubtopic: (tag: string) => void;
  subtopics: string[];
}

export function SubtopicFilters({
  activeSubtopics,
  onClearSubtopics,
  onSelectSubtopic,
  subtopics,
}: SubtopicFiltersProps) {
  const allActive = activeSubtopics.length === 0;

  function handleMouseDown(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
  }

  return (
    <div className="scrollbar-subtle flex gap-2 overflow-x-auto pb-1" aria-label="Subtopic filters">
      <button
        aria-pressed={allActive}
        className={cn(
          "ui-badge shrink-0 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-400",
          allActive
            ? "border-[#6849bf] bg-white text-[#6849bf] shadow-[inset_0_0_0_1px_#6849bf]"
            : "border-stone-200 bg-white text-stone-600 hover:border-stone-300 hover:bg-stone-50",
        )}
        onClick={onClearSubtopics}
        onMouseDown={handleMouseDown}
        type="button"
      >
        {allActive && (
          <Check aria-hidden="true" className="-ml-0.5 h-3 w-3 shrink-0" />
        )}
        All
      </button>
      {subtopics.map((tag) => {
        const active = activeSubtopics.includes(tag);

        return (
          <button
            aria-pressed={active}
            className={cn(
              "ui-badge shrink-0 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-400",
              active
                ? "border-[#6849bf] bg-white text-[#6849bf] shadow-[inset_0_0_0_1px_#6849bf]"
                : "border-stone-200 bg-white text-stone-600 hover:border-stone-300 hover:bg-stone-50",
            )}
            key={tag}
            onClick={() => onSelectSubtopic(tag)}
            onMouseDown={handleMouseDown}
            type="button"
          >
            {active && (
              <Check aria-hidden="true" className="-ml-0.5 h-3 w-3 shrink-0" />
            )}
            {tag}
          </button>
        );
      })}
    </div>
  );
}
