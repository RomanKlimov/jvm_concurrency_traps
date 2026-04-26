import { AnimatePresence, motion } from "framer-motion";
import type { CardSide, ScenarioStory } from "../types/scenario";
import { CodePanel } from "./CodePanel";
import { DiagnosticsPanel } from "./DiagnosticsPanel";
import { FixPanel } from "./FixPanel";
import { LabPanel } from "./LabPanel";
import { BulletList, Callout } from "./StoryPrimitives";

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
        {story.note && (
          <div className="mt-3 rounded-[8px] border border-stone-200 bg-stone-50 p-3 text-sm leading-6 text-stone-700">
            {story.note}
          </div>
        )}
      </div>
    );
  }

  if (story.kind === "lab") {
    return <LabPanel story={story} />;
  }

  if (story.kind === "diagnostics") {
    return <DiagnosticsPanel story={story} />;
  }

  if (story.kind === "fix") {
    return <FixPanel story={story} />;
  }

  return (
    <div className="scrollbar-subtle h-full overflow-y-auto p-4 sm:p-5">
      <div className="space-y-5">
        {story.content && (
          <p className="text-base leading-7 text-stone-700">{story.content}</p>
        )}

        {story.bullets && (
          <BulletList bullets={story.bullets} checked={story.kind === "checklist"} />
        )}

        {story.callout && <Callout>{story.callout}</Callout>}

        {story.code && (
          <CodePanel code={story.code} language="java" maxHeightClass="max-h-[235px]" />
        )}

        {story.note && (
          <div className="rounded-[8px] border border-stone-200 bg-stone-50 p-3 text-sm leading-6 text-stone-700">
            {story.note}
          </div>
        )}
      </div>
    </div>
  );
}
