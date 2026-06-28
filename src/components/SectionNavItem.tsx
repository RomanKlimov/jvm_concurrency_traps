import type { MouseEvent } from "react";
import { sectionPath } from "../seo/routes";
import type { ScenarioSection, SectionProgress } from "../types/scenario";
import { cn } from "../utils/cn";

interface SectionNavItemProps {
  active: boolean;
  onSelect: () => void;
  progress: SectionProgress;
  section: ScenarioSection;
}

export function SectionNavItem({
  active,
  onSelect,
  progress,
  section,
}: SectionNavItemProps) {
  const progressPercent = Math.round((progress.completed / progress.total) * 100);
  const complete = progress.completed === progress.total;

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    onSelect();
  }

  return (
    <a
      aria-current={active ? "page" : undefined}
      className={cn(
        "block w-full rounded-[8px] border px-3 py-3 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-400",
        active
          ? "border-stone-300 bg-stone-100 shadow-soft"
          : "border-transparent bg-transparent hover:border-stone-200 hover:bg-stone-50",
      )}
      href={sectionPath(section.id)}
      onClick={handleClick}
    >
      <div className="min-w-0">
        <div
          className={cn(
            "ui-item-title flex min-w-0 items-center justify-between gap-3",
            active ? "text-[#6849bf]" : "text-[#6849bf]/85",
          )}
        >
          <span className="truncate">{section.title}</span>
          <span
            className={cn(
              "shrink-0 text-xs font-semibold",
              complete ? "text-signal-green" : "text-stone-500",
            )}
          >
            {progress.completed}/{progress.total}
          </span>
        </div>
        <div className="ui-caption mt-1">{section.tagline}</div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-stone-200/70">
          <div
            className={cn(
              "h-full rounded-full transition-[width]",
              complete ? "bg-signal-green" : "bg-[#6849bf]",
            )}
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>
    </a>
  );
}
