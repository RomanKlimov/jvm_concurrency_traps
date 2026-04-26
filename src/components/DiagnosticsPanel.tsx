import { Activity } from "lucide-react";
import type { ScenarioStory } from "../types/scenario";
import {
  BulletList,
  CommandsBlock,
  EvidenceBlock,
} from "./StoryPrimitives";

interface DiagnosticsPanelProps {
  story: ScenarioStory;
}

export function DiagnosticsPanel({ story }: DiagnosticsPanelProps) {
  return (
    <div className="scrollbar-subtle h-full overflow-y-auto p-4 sm:p-5">
      <div className="space-y-5">
        <div className="rounded-[8px] border border-stone-200 bg-stone-50 p-4">
          <div className="ui-panel-title mb-2 flex items-center gap-2 text-stone-800">
            <Activity aria-hidden="true" className="h-4 w-4" />
            Diagnostic path
          </div>
          <p className="ui-body-sm">
            {story.content ??
              "Look for evidence of a cycle rather than a hot CPU loop."}
          </p>
        </div>

        {story.commands?.map((block) => (
          <CommandsBlock block={block} key={block.label ?? block.commands.join()} />
        ))}

        {story.bullets && <BulletList bullets={story.bullets} />}

        {story.expectedEvidence && (
          <EvidenceBlock
            evidence={story.expectedEvidence}
            label={story.expectedEvidenceLabel}
          />
        )}

        {story.note && (
          <div className="ui-note">{story.note}</div>
        )}
      </div>
    </div>
  );
}
