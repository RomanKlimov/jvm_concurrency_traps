import type { CardSide } from "../types/scenario";
import { cn } from "../utils/cn";

interface StoryControlsProps {
  onFlip: () => void;
  side: CardSide;
}

export function StoryControls({
  onFlip,
  side,
}: StoryControlsProps) {
  const isAnalysis = side === "back";

  return (
    <footer className="flex items-center justify-center border-t border-stone-200 bg-stone-50/70 px-4 py-3 sm:px-5">
      <div
        aria-label="Card side"
        className="grid w-full max-w-[250px] grid-cols-2 rounded-[8px] border border-stone-200 bg-white/70 p-1 shadow-soft backdrop-blur"
        role="group"
      >
        <SideOption
          active={!isAnalysis}
          label="Scenario"
          onClick={isAnalysis ? onFlip : undefined}
        />
        <SideOption
          active={isAnalysis}
          label="Analysis"
          onClick={isAnalysis ? undefined : onFlip}
        />
      </div>
    </footer>
  );
}

interface SideOptionProps {
  active: boolean;
  label: string;
  onClick?: () => void;
}

function SideOption({ active, label, onClick }: SideOptionProps) {
  return (
    <button
      aria-pressed={active}
      className={cn(
        "ui-caption rounded-[6px] border px-3 py-2 text-center transition focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-400",
        active
          ? "border-stone-200 bg-stone-100 text-stone-900 shadow-[0_1px_2px_rgba(28,25,23,0.05)]"
          : "border-transparent text-stone-500 hover:bg-stone-100/70 hover:text-stone-800",
      )}
      onClick={onClick}
      type="button"
    >
      {label}
    </button>
  );
}
