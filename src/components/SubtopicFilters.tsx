import type { MouseEvent } from "react";
import { cn } from "../utils/cn";

interface SubtopicFiltersProps {
  activeSubtopics: string[];
  onSelectSubtopic: (tag: string) => void;
  subtopics: string[];
}

export function SubtopicFilters({
  activeSubtopics,
  onSelectSubtopic,
  subtopics,
}: SubtopicFiltersProps) {
  function handleMouseDown(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
  }

  return (
    <div className="scrollbar-subtle flex gap-2 overflow-x-auto pb-1" aria-label="Subtopic filters">
      {subtopics.map((tag) => {
        const active = activeSubtopics.includes(tag);

        return (
          <button
            aria-pressed={active}
            className={cn(
              "shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-400",
              active
                ? "border-stone-900 bg-stone-900 text-white"
                : "border-stone-200 bg-white text-stone-600 hover:border-stone-300 hover:bg-stone-50",
            )}
            key={tag}
            onClick={() => onSelectSubtopic(tag)}
            onMouseDown={handleMouseDown}
            type="button"
          >
            {tag}
          </button>
        );
      })}
    </div>
  );
}
