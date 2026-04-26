import { motion } from "framer-motion";
import type { ScenarioStory } from "../types/scenario";
import { cn } from "../utils/cn";

interface StoryTabsProps {
  activeIndex: number;
  indicatorScope: string;
  onSelect: (index: number) => void;
  stories: ScenarioStory[];
}

export function StoryTabs({
  activeIndex,
  indicatorScope,
  onSelect,
  stories,
}: StoryTabsProps) {
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${stories.length}, minmax(0, 1fr))` }}>
      {stories.map((story, index) => {
        const isActive = index === activeIndex;

        return (
          <button
            aria-label={`Open ${story.title}`}
            aria-current={isActive ? "step" : undefined}
            className="group min-w-0 rounded-full py-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-400"
            key={story.id}
            onClick={() => onSelect(index)}
            type="button"
          >
            <span className="relative block h-1.5 overflow-hidden rounded-full bg-stone-100">
              {isActive && (
                <motion.span
                  layoutId={`active-story-indicator-${indicatorScope}`}
                  className="absolute inset-0 rounded-full bg-stone-900"
                  transition={{ type: "spring", stiffness: 300, damping: 28 }}
                />
              )}
              {!isActive && (
                <span className="absolute inset-0 rounded-full bg-stone-300 opacity-0 transition group-hover:opacity-100" />
              )}
            </span>
            <span
              className={cn(
                "mt-2 block truncate text-left text-xs font-medium transition",
                isActive ? "text-stone-900" : "text-stone-400 group-hover:text-stone-600",
              )}
            >
              {story.title}
            </span>
          </button>
        );
      })}
    </div>
  );
}
