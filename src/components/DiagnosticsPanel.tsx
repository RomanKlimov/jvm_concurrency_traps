import { Activity, CircleDot, TerminalSquare } from "lucide-react";
import type { ScenarioStory } from "../types/scenario";

interface DiagnosticsPanelProps {
  story: ScenarioStory;
}

export function DiagnosticsPanel({ story }: DiagnosticsPanelProps) {
  return (
    <div className="scrollbar-subtle h-full overflow-y-auto p-4 sm:p-5">
      <div className="space-y-5">
        <div className="rounded-[8px] border border-stone-200 bg-stone-50 p-4">
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-stone-700">
            <Activity aria-hidden="true" className="h-4 w-4" />
            Diagnostic path
          </div>
          <p className="text-sm leading-6 text-stone-700">
            Look for evidence of a cycle rather than a hot CPU loop.
          </p>
        </div>

        {story.bullets && (
          <ul className="space-y-3">
            {story.bullets.map((bullet) => (
              <li className="flex gap-3 text-sm leading-6 text-stone-700" key={bullet}>
                <CircleDot
                  aria-hidden="true"
                  className="mt-1 h-4 w-4 shrink-0 text-stone-500"
                />
                <span>{bullet}</span>
              </li>
            ))}
          </ul>
        )}

        {story.diagnosticSnippet && (
          <div className="overflow-hidden rounded-[8px] border border-stone-200 bg-white">
            <div className="flex items-center gap-2 border-b border-stone-200 bg-stone-50 px-3 py-2 text-xs font-medium uppercase tracking-[0.16em] text-stone-500">
              <TerminalSquare aria-hidden="true" className="h-4 w-4 text-stone-500" />
              Thread dump clue
            </div>
            <pre className="scrollbar-subtle overflow-auto p-4 font-mono text-sm leading-6 text-stone-800">
              <code>{story.diagnosticSnippet}</code>
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
