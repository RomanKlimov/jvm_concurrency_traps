import type { ScenarioSection } from "../types/scenario";
import { cn } from "../utils/cn";

interface SectionNavItemProps {
  active: boolean;
  onSelect: () => void;
  section: ScenarioSection;
}

export function SectionNavItem({
  active,
  onSelect,
  section,
}: SectionNavItemProps) {
  return (
    <button
      aria-current={active ? "page" : undefined}
      className={cn(
        "w-full rounded-[8px] border px-3 py-3 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-400",
        active
          ? "border-stone-300 bg-stone-100 shadow-soft"
          : "border-transparent bg-transparent hover:border-stone-200 hover:bg-stone-50",
      )}
      onClick={onSelect}
      type="button"
    >
      <div>
        <div
          className={cn(
            "ui-item-title",
            active ? "text-[#6849bf]" : "text-[#6849bf]/85",
          )}
        >
          {section.title}
        </div>
        <div className="ui-caption mt-1">{section.tagline}</div>
      </div>
    </button>
  );
}
