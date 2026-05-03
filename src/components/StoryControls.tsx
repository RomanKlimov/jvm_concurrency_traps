import { BookOpen, Search } from "lucide-react";
import type { CardSide } from "../types/scenario";
import { cn } from "../utils/cn";

interface StoryControlsProps {
  className?: string;
  onFlip: () => void;
  side: CardSide;
}

export function StoryControls({
  className,
  onFlip,
  side,
}: StoryControlsProps) {
  const isAnalysis = side === "back";

  return (
    <div className={cn("flex items-center justify-center", className)}>
      <div
        aria-label="Card side"
        className="grid w-full grid-cols-2 rounded-[8px] border border-stone-200 bg-stone-50 p-1 shadow-soft sm:max-w-[320px]"
        role="group"
      >
        <SideOption
          active={!isAnalysis}
          icon={BookOpen}
          label="Scenario"
          onClick={isAnalysis ? onFlip : undefined}
        />
        <SideOption
          active={isAnalysis}
          icon={Search}
          label="Analysis"
          onClick={isAnalysis ? undefined : onFlip}
        />
      </div>
    </div>
  );
}

interface SideOptionProps {
  active: boolean;
  icon: typeof BookOpen;
  label: string;
  onClick?: () => void;
}

function SideOption({ active, icon: Icon, label, onClick }: SideOptionProps) {
  return (
    <button
      aria-pressed={active}
      className={cn(
        "inline-flex h-9 min-w-0 items-center justify-center gap-1.5 rounded-[6px] border px-3 text-xs font-semibold leading-5 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-400",
        active
          ? "border-[#6849bf] bg-[#6849bf] text-white shadow-[0_1px_2px_rgba(28,25,23,0.08)]"
          : "border-transparent text-stone-500 hover:bg-white hover:text-stone-900",
      )}
      onClick={onClick}
      type="button"
    >
      <Icon aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
      <span className="truncate">{label}</span>
    </button>
  );
}
