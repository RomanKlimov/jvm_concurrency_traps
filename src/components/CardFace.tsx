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
  isActive: boolean;
  onFlip: () => void;
  onSelectStory: (index: number) => void;
  scenarioId: string;
  side: CardSide;
  stories: ScenarioStory[];
}

export function CardFace({
  activeIndex,
  isActive,
  onFlip,
  onSelectStory,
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
        <StoryControls
          onFlip={onFlip}
          side={side}
        />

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
