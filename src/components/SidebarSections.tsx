import type { ScenarioSection, SectionProgress } from "../types/scenario";
import { SectionNavItem } from "./SectionNavItem";

interface SidebarSectionsProps {
  activeSectionId: string;
  onSelectSection: (sectionId: string) => void;
  sectionProgress: Record<string, SectionProgress>;
  sections: ScenarioSection[];
}

export function SidebarSections({
  activeSectionId,
  onSelectSection,
  sectionProgress,
  sections,
}: SidebarSectionsProps) {
  return (
    <aside className="hidden bg-white/70 px-5 py-6 backdrop-blur-xl lg:sticky lg:top-0 lg:block lg:h-screen">
      <div className="flex h-full flex-col">
        <div>
          <div className="font-mono text-xl font-semibold">
            <span className="text-[#6849bf]">thread</span>
            <span className="text-stone-500">.traps</span>
          </div>
          <p className="ui-subtitle mt-3">
            JVM concurrency drills for practicing diagnosis.
          </p>
        </div>

        <nav className="mt-8 space-y-2" aria-label="Concurrency sections">
          {sections.map((section) => (
            <SectionNavItem
              active={section.id === activeSectionId}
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
