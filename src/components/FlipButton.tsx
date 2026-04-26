import { RotateCw } from "lucide-react";
import type { CardSide } from "../types/scenario";

interface FlipButtonProps {
  onFlip: () => void;
  quizMode: boolean;
  side: CardSide;
}

export function FlipButton({ onFlip, quizMode, side }: FlipButtonProps) {
  const label =
    side === "front"
      ? quizMode
        ? "Check your read"
        : "Reveal analysis"
      : quizMode
        ? "Return"
        : "Back to scenario";

  return (
    <button
      className="hidden shrink-0 items-center gap-2 rounded-[8px] border border-orange-200 bg-orange-50 px-3 py-2 text-sm font-semibold text-orange-700 transition hover:border-signal-warning/40 hover:bg-orange-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-signal-warning sm:inline-flex"
      onClick={onFlip}
      type="button"
    >
      <RotateCw aria-hidden="true" className="h-4 w-4" />
      {label}
    </button>
  );
}
