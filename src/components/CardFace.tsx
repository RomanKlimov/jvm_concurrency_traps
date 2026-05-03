import { CheckCircle2, Circle } from "lucide-react";
import type {
  CardSide,
  ScenarioStory,
} from "../types/scenario";
import { cn } from "../utils/cn";
import { StoryControls } from "./StoryControls";
import { StoryTabs } from "./StoryTabs";
import { StoryViewport } from "./StoryViewport";

interface CardFaceProps {
  activeIndex: number;
  completed: boolean;
  isActive: boolean;
  onFlip: () => void;
  onSelectStory: (index: number) => void;
  onToggleCompleted: () => void;
  scenarioId: string;
  side: CardSide;
  stories: ScenarioStory[];
}

export function CardFace({
  activeIndex,
  completed,
  isActive,
  onFlip,
  onSelectStory,
  onToggleCompleted,
  scenarioId,
  side,
  stories,
}: CardFaceProps) {
  const story = stories[activeIndex];
  const isBack = side === "back";

  return (
    <article
      aria-hidden={!isActive}
      className={cn(
        "flip-face absolute inset-0 flex h-full flex-col overflow-hidden rounded-[8px] border border-stone-200 bg-white shadow-card",
      )}
      style={{
        transform: isBack ? "rotateY(180deg)" : undefined,
      }}
    >
      <div className="border-b border-stone-200 px-4 pb-3 pt-3 sm:px-5 sm:pt-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <StoryControls
            className="w-full sm:flex-1 sm:justify-start"
            onFlip={onFlip}
            side={side}
          />
          <CompletionToggle
            completed={completed}
            onToggle={onToggleCompleted}
          />
        </div>

        <div className="mt-3">
          <StoryTabs
            activeIndex={activeIndex}
            indicatorScope={`${scenarioId}-${side}`}
            onSelect={onSelectStory}
            stories={stories}
          />
        </div>
      </div>

      <StoryViewport story={story} side={side} />
    </article>
  );
}

interface CompletionToggleProps {
  completed: boolean;
  onToggle: () => void;
}

function CompletionToggle({ completed, onToggle }: CompletionToggleProps) {
  const Icon = completed ? CheckCircle2 : Circle;

  return (
    <button
      aria-pressed={completed}
      className={cn(
        "inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-[8px] border px-3 text-xs font-semibold leading-5 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-400 sm:w-auto",
        completed
          ? "border-signal-green bg-signal-green text-white shadow-[0_1px_2px_rgba(28,25,23,0.08)]"
          : "border-stone-200 bg-white text-stone-500 hover:border-stone-300 hover:bg-stone-50 hover:text-stone-900",
      )}
      onClick={onToggle}
      type="button"
    >
      <Icon aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
      <span>{completed ? "Done" : "Mark learned"}</span>
    </button>
  );
}
