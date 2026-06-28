import type { MouseEvent } from "react";
import { HOME_PATH } from "../seo/routes";
import type { ScenarioSection, SectionProgress } from "../types/scenario";
import { SectionNavItem } from "./SectionNavItem";

interface SidebarSectionsProps {
  activePage: "workspace" | "about";
  activeSectionId: string;
  onNavigate: (path: string) => void;
  onSelectSection: (sectionId: string) => void;
  sectionProgress: Record<string, SectionProgress>;
  sections: ScenarioSection[];
}

export function SidebarSections({
  activePage,
  activeSectionId,
  onNavigate,
  onSelectSection,
  sectionProgress,
  sections,
}: SidebarSectionsProps) {
  function handleNavigate(path: string) {
    return (event: MouseEvent<HTMLAnchorElement>) => {
      event.preventDefault();
      onNavigate(path);
    };
  }

  return (
    <aside className="hidden bg-white/70 px-5 py-6 backdrop-blur-xl lg:sticky lg:top-0 lg:block lg:h-screen">
      <div className="flex h-full flex-col">
        <div>
          <a
            className="font-mono text-xl font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-400"
            href={HOME_PATH}
            onClick={handleNavigate(HOME_PATH)}
          >
            <span className="text-[#6849bf]">thread</span>
            <span className="text-stone-500">.traps</span>
          </a>
          <p className="ui-subtitle mt-3">
            JVM concurrency drills for practicing diagnosis.
          </p>
        </div>

        <nav className="mt-8 space-y-2" aria-label="Concurrency sections">
          {sections.map((section) => (
            <SectionNavItem
              active={activePage === "workspace" && section.id === activeSectionId}
              key={section.id}
              onSelect={() => onSelectSection(section.id)}
              progress={sectionProgress[section.id]}
              section={section}
            />
          ))}
        </nav>

        <div className="mt-auto" />
      </div>
    </aside>
  );
}
