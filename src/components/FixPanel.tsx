import { CodePanel } from "./CodePanel";
import type { ScenarioStory } from "../types/scenario";
import { BulletList } from "./StoryPrimitives";

interface FixPanelProps {
  story: ScenarioStory;
}

export function FixPanel({ story }: FixPanelProps) {
  return (
    <div className="scrollbar-subtle h-full overflow-y-auto p-4 sm:p-5">
      <div className="space-y-5">
        {story.bullets && (
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-stone-900">
              Fix summary
            </h3>
            <BulletList bullets={story.bullets} checked />
          </section>
        )}

        {story.code && (
          <section className="space-y-2">
            {story.codeLabel && (
              <div className="font-mono text-xs font-medium text-signal-green">
                {story.codeLabel}
              </div>
            )}
            <div className="flex h-[380px] min-h-0 flex-col">
              <CodePanel
                code={story.code}
                language="java"
                maxHeightClass="max-h-full"
                showCopy
              />
            </div>
          </section>
        )}

        {story.note && (
          <div className="rounded-[8px] border border-emerald-200 bg-emerald-50 p-3 text-sm leading-6 text-emerald-800">
            {story.note}
          </div>
        )}
      </div>
    </div>
  );
}
