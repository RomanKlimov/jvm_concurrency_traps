import type { CardSide, Scenario, ScenarioStory } from "../types/scenario";
import { cn } from "../utils/cn";
import { FlipButton } from "./FlipButton";
import { StoryControls } from "./StoryControls";
import { StoryTabs } from "./StoryTabs";
import { StoryViewport } from "./StoryViewport";

interface CardFaceProps {
  activeIndex: number;
  isActive: boolean;
  onFlip: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onSelectStory: (index: number) => void;
  quizMode: boolean;
  scenario: Scenario;
  side: CardSide;
  stories: ScenarioStory[];
}

export function CardFace({
  activeIndex,
  isActive,
  onFlip,
  onNext,
  onPrevious,
  onSelectStory,
  quizMode,
  scenario,
  side,
  stories,
}: CardFaceProps) {
  const story = stories[activeIndex];
  const isBack = side === "back";

  return (
    <article
      aria-hidden={!isActive}
      className={cn(
        "flip-face absolute inset-0 flex h-full flex-col overflow-hidden rounded-[8px] border border-ink-700 bg-white shadow-card",
      )}
      style={{
        transform: isBack ? "rotateY(180deg)" : undefined,
      }}
    >
      <div className="border-b border-ink-800 px-4 pb-4 pt-4 sm:px-5">
        <StoryTabs
          activeIndex={activeIndex}
          onSelect={onSelectStory}
          stories={stories}
        />

        <div className="mt-4 flex items-start justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <span className="rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-orange-700">
                {side}
              </span>
              <span className="text-xs font-medium text-ink-300">
                {activeIndex + 1} / {stories.length}
              </span>
            </div>
            <h3 className="text-lg font-semibold text-ink-950 sm:text-xl">
              {story.title}
            </h3>
            <p className="mt-1 text-sm text-ink-300">{scenario.title}</p>
          </div>

          <FlipButton quizMode={quizMode} side={side} onFlip={onFlip} />
        </div>
      </div>

      <StoryViewport story={story} side={side} />

      <StoryControls
        activeIndex={activeIndex}
        onFlip={onFlip}
        onNext={onNext}
        onPrevious={onPrevious}
        quizMode={quizMode}
        side={side}
        totalStories={stories.length}
      />
    </article>
  );
}
