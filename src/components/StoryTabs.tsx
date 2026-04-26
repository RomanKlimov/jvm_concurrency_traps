import { motion } from "framer-motion";
import type { ScenarioStory } from "../types/scenario";
import { cn } from "../utils/cn";

interface StoryTabsProps {
  activeIndex: number;
  onSelect: (index: number) => void;
  stories: ScenarioStory[];
}

export function StoryTabs({ activeIndex, onSelect, stories }: StoryTabsProps) {
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${stories.length}, minmax(0, 1fr))` }}>
      {stories.map((story, index) => {
        const isActive = index === activeIndex;

        return (
          <button
            aria-label={`Open ${story.title}`}
            aria-current={isActive ? "step" : undefined}
            className="group min-w-0 rounded-full py-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-signal-cyan"
            key={story.id}
            onClick={() => onSelect(index)}
            type="button"
          >
            <span className="relative block h-1.5 overflow-hidden rounded-full bg-ink-800">
              {isActive && (
                <motion.span
                  layoutId="active-story-indicator"
                  className="absolute inset-0 rounded-full bg-gradient-to-r from-signal-danger via-pink-500 to-signal-warning"
                  transition={{ type: "spring", stiffness: 300, damping: 28 }}
                />
              )}
              {!isActive && (
                <span className="absolute inset-0 rounded-full bg-orange-200 opacity-0 transition group-hover:opacity-100" />
              )}
            </span>
            <span
              className={cn(
                "mt-2 block truncate text-left text-xs font-medium transition",
                isActive ? "text-ink-100" : "text-ink-500 group-hover:text-ink-300",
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
