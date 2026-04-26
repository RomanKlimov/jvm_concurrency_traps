import { CodePanel } from "./CodePanel";
import type { ScenarioStory } from "../types/scenario";
import { Badge } from "./StoryPrimitives";

interface LabPanelProps {
  story: ScenarioStory;
}

export function LabPanel({ story }: LabPanelProps) {
  return (
    <div className="scrollbar-subtle h-full overflow-y-auto p-4 sm:p-5">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {story.badges?.map((badge) => (
              <Badge badge={badge} key={badge.label} />
            ))}
          </div>
          {story.note && (
            <p className="text-sm leading-6 text-stone-600">{story.note}</p>
          )}
        </div>

        {story.code && (
          <section className="space-y-2">
            {story.codeLabel && (
              <div className="font-mono text-xs font-medium text-stone-500">
                {story.codeLabel}
              </div>
            )}
            <div className="flex h-[360px] min-h-0 flex-col">
              <CodePanel
                code={story.code}
                language="java"
                maxHeightClass="max-h-full"
                showCopy
              />
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
