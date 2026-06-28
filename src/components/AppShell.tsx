import type { MouseEvent, ReactNode } from "react";
import { Info } from "lucide-react";
import { ABOUT_PATH, HOME_PATH } from "../seo/routes";
import type { ScenarioSection, SectionProgress } from "../types/scenario";
import { SidebarSections } from "./SidebarSections";

interface AppShellProps {
  activePage: "workspace" | "about";
  activeSectionId: string;
  children: ReactNode;
  onNavigate: (path: string) => void;
  onSelectSection: (sectionId: string) => void;
  sectionProgress: Record<string, SectionProgress>;
  sections: ScenarioSection[];
}

export function AppShell({
  activePage,
  activeSectionId,
  children,
  onNavigate,
  onSelectSection,
  sectionProgress,
  sections,
}: AppShellProps) {
  function handleNavigate(path: string) {
    return (event: MouseEvent<HTMLAnchorElement>) => {
      event.preventDefault();
      onNavigate(path);
    };
  }

  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,#ffffff_0%,#fafafa_52%,#f5f5f4_100%)] text-stone-900">
      <div className="lg:grid lg:min-h-screen lg:grid-cols-[300px_minmax(0,1fr)]">
        <SidebarSections
          activePage={activePage}
          activeSectionId={activeSectionId}
          onNavigate={onNavigate}
          onSelectSection={onSelectSection}
          sectionProgress={sectionProgress}
          sections={sections}
        />

        <div className="min-w-0 px-4 pb-8 pt-4 sm:px-6 lg:px-10 lg:pb-8 lg:pt-6">
          <header className="mb-4 flex min-h-10 items-center justify-between gap-4 lg:mb-0">
            <a
              className="font-mono text-xl font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-400 lg:hidden"
              href={HOME_PATH}
              onClick={handleNavigate(HOME_PATH)}
            >
              <span className="text-[#6849bf]">thread</span>
              <span className="text-stone-500">.traps</span>
            </a>
            <div className="hidden lg:block" aria-hidden="true" />
            {activePage !== "about" && (
              <a
                className="inline-flex h-10 items-center gap-2 rounded-[8px] px-2 text-sm font-normal leading-6 text-[#6849bf] transition hover:text-[#5737aa] focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-400"
                href={ABOUT_PATH}
                onClick={handleNavigate(ABOUT_PATH)}
              >
                <Info aria-hidden="true" className="h-4 w-4 shrink-0" />
                About
              </a>
            )}
          </header>

          <div className="lg:hidden">
            {activePage === "workspace" && (
              <>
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
                      {section.title} ·{" "}
                      {sectionProgress[section.id]?.completed ?? 0}/
                      {sectionProgress[section.id]?.total ?? section.cards.length}
                    </option>
                  ))}
                </select>
              </>
            )}
          </div>

          {children}
        </div>
      </div>
    </main>
  );
}
