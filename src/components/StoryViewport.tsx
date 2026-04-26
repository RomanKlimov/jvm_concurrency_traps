import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, CircleDot, TerminalSquare } from "lucide-react";
import type { CardSide, ScenarioStory } from "../types/scenario";
import { CodePanel } from "./CodePanel";
import { DiagnosticsPanel } from "./DiagnosticsPanel";

interface StoryViewportProps {
  story: ScenarioStory;
  side: CardSide;
}

export function StoryViewport({ story, side }: StoryViewportProps) {
  return (
    <div className="min-h-0 flex-1 overflow-hidden">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          animate={{ opacity: 1, x: 0 }}
          className="h-full"
          exit={{ opacity: 0, x: side === "front" ? -18 : 18 }}
          initial={{ opacity: 0, x: side === "front" ? 18 : -18 }}
          key={story.id}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        >
          <StoryContent story={story} />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function StoryContent({ story }: { story: ScenarioStory }) {
  if (story.kind === "code" && story.code) {
    return (
      <div className="flex h-full flex-col p-4 sm:p-5">
        <CodePanel
          code={story.code}
          highlightedLines={story.highlightedLines}
          language="java"
          showCopy
        />
      </div>
    );
  }

  if (story.kind === "diagnostics") {
    return <DiagnosticsPanel story={story} />;
  }

  return (
    <div className="scrollbar-subtle h-full overflow-y-auto p-4 sm:p-5">
      <div className="space-y-5">
        {story.content && (
          <p className="text-base leading-7 text-stone-700">{story.content}</p>
        )}

        {story.bullets && (
          <ul className="space-y-3">
            {story.bullets.map((bullet) => (
              <li className="flex gap-3 text-sm leading-6 text-stone-700" key={bullet}>
                {story.kind === "checklist" ? (
                  <CheckCircle2
                    aria-hidden="true"
                    className="mt-0.5 h-5 w-5 shrink-0 text-signal-green"
                  />
                ) : (
                  <CircleDot
                    aria-hidden="true"
                    className="mt-1 h-4 w-4 shrink-0 text-stone-500"
                  />
                )}
                <span>{bullet}</span>
              </li>
            ))}
          </ul>
        )}

        {story.callout && (
          <div className="rounded-[8px] border border-stone-200 bg-stone-50 p-4 text-sm leading-6 text-stone-800">
            <div className="mb-2 flex items-center gap-2 font-semibold text-stone-700">
              <AlertTriangle aria-hidden="true" className="h-4 w-4" />
              Key signal
            </div>
            {story.callout}
          </div>
        )}

        {story.code && (
          <CodePanel code={story.code} language="java" maxHeightClass="max-h-[235px]" />
        )}

        {story.note && (
          <div className="rounded-[8px] border border-stone-200 bg-stone-50 p-3 text-sm leading-6 text-stone-700">
            {story.note}
          </div>
        )}

        {story.kind === "checklist" && (
          <div className="flex items-center gap-2 rounded-[8px] border border-stone-200 bg-stone-50 px-3 py-2 text-xs text-stone-500">
            <TerminalSquare aria-hidden="true" className="h-4 w-4 text-stone-500" />
            Keep lock order boring and universal.
          </div>
        )}
      </div>
    </div>
  );
}
