import type { ReactNode } from "react";
import type { ScenarioSection, SectionProgress } from "../types/scenario";
import { SidebarSections } from "./SidebarSections";

interface AppShellProps {
  activeSectionId: string;
  children: ReactNode;
  onSelectSection: (sectionId: string) => void;
  sectionProgress: Record<string, SectionProgress>;
  sections: ScenarioSection[];
}

export function AppShell({
  activeSectionId,
  children,
  onSelectSection,
  sectionProgress,
  sections,
}: AppShellProps) {
  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,#ffffff_0%,#fafafa_52%,#f5f5f4_100%)] text-stone-900">
      <div className="lg:grid lg:min-h-screen lg:grid-cols-[300px_minmax(0,1fr)]">
        <SidebarSections
          activeSectionId={activeSectionId}
          onSelectSection={onSelectSection}
          sectionProgress={sectionProgress}
          sections={sections}
        />

        <div className="min-w-0 px-4 pb-8 pt-4 sm:px-6 lg:px-10 lg:py-8">
          <div className="lg:hidden">
            <div className="mb-4">
              <div className="font-mono text-xl font-semibold">
                <span className="text-[#6849bf]">thread</span>
                <span className="text-stone-500">.traps</span>
              </div>
            </div>

            <label className="sr-only" htmlFor="section-selector">
              Select section
            </label>
            <select
              className="ui-item-title mb-4 w-full rounded-[8px] border border-stone-200 bg-white px-3 py-3 shadow-soft focus:outline-none focus:ring-2 focus:ring-stone-400"
              id="section-selector"
              onChange={(event) => onSelectSection(event.target.value)}
              value={activeSectionId}
            >
              {sections.map((section) => (
                <option key={section.id} value={section.id}>
                  {section.title} · {sectionProgress[section.id]?.completed ?? 0}/
                  {sectionProgress[section.id]?.total ?? section.cards.length}
                </option>
              ))}
            </select>
          </div>

          {children}
        </div>
      </div>
    </main>
  );
}
