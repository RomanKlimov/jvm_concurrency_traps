import { ArrowLeft, ArrowRight, RotateCw } from "lucide-react";
import type { CardSide } from "../types/scenario";

interface StoryControlsProps {
  activeIndex: number;
  onFlip: () => void;
  onNext: () => void;
  onPrevious: () => void;
  quizMode: boolean;
  side: CardSide;
  totalStories: number;
}

export function StoryControls({
  activeIndex,
  onFlip,
  onNext,
  onPrevious,
  quizMode,
  side,
  totalStories,
}: StoryControlsProps) {
  const flipLabel =
    side === "front"
      ? quizMode
        ? "Check your read"
        : "Reveal analysis"
      : quizMode
        ? "Return"
        : "Back to scenario";

  return (
    <footer className="flex items-center justify-between gap-3 border-t border-ink-800 bg-ink-850/70 px-4 py-3 sm:px-5">
      <button
        className="inline-flex h-10 w-10 items-center justify-center rounded-[8px] border border-ink-800 bg-white text-ink-200 transition hover:border-signal-warning/35 hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-35 focus:outline-none focus-visible:ring-2 focus-visible:ring-signal-warning"
        disabled={activeIndex === 0}
        onClick={onPrevious}
        type="button"
        aria-label="Previous story"
      >
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
      </button>

      <button
        className="inline-flex flex-1 items-center justify-center gap-2 rounded-[8px] bg-signal-warning px-4 py-2.5 text-sm font-semibold text-white shadow-soft transition hover:bg-orange-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-signal-warning focus-visible:ring-offset-2 focus-visible:ring-offset-white sm:max-w-[230px]"
        onClick={onFlip}
        type="button"
      >
        <RotateCw aria-hidden="true" className="h-4 w-4" />
        {flipLabel}
      </button>

      <button
        className="inline-flex h-10 w-10 items-center justify-center rounded-[8px] border border-ink-800 bg-white text-ink-200 transition hover:border-signal-warning/35 hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-35 focus:outline-none focus-visible:ring-2 focus-visible:ring-signal-warning"
        disabled={activeIndex === totalStories - 1}
        onClick={onNext}
        type="button"
        aria-label="Next story"
      >
        <ArrowRight aria-hidden="true" className="h-4 w-4" />
      </button>
    </footer>
  );
}
