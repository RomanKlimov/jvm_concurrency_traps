import { Beaker, Layers3 } from "lucide-react";
import type { ReactNode } from "react";
import type { Scenario } from "../types/scenario";
import { MetadataBadges } from "./MetadataBadges";

interface AppShellProps {
  onQuizModeChange: (enabled: boolean) => void;
  quizMode: boolean;
  scenario: Scenario;
  children: ReactNode;
}

export function AppShell({
  onQuizModeChange,
  quizMode,
  scenario,
  children,
}: AppShellProps) {
  return (
    <main className="min-h-screen overflow-x-hidden px-4 pb-8 text-ink-100 sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
        <header className="sticky top-0 z-20 -mx-4 border-b border-ink-800/80 bg-white/86 px-4 py-3 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
            <div className="font-mono text-xl font-semibold tracking-normal text-ink-950">
              thread<span className="text-signal-warning">.traps</span>
            </div>

            <div className="flex items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-[8px] border border-ink-800 bg-white px-3 py-2 text-sm text-ink-200 shadow-soft transition hover:border-signal-warning/40">
                <input
                  checked={quizMode}
                  onChange={(event) => onQuizModeChange(event.target.checked)}
                  type="checkbox"
                  className="h-4 w-4 rounded border-ink-700 bg-white text-signal-warning focus:ring-signal-warning"
                />
                Quiz mode
              </label>
            </div>
          </div>
        </header>

        <section className="mx-auto max-w-3xl py-6 text-center sm:py-10">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-signal-warning/20 bg-orange-50 px-4 py-1.5 text-xs font-medium text-orange-700">
            <Layers3 aria-hidden="true" className="h-3.5 w-3.5" />
            1 JVM trap · monitor locks · real production symptoms
          </div>
          <h1 className="bg-gradient-to-r from-signal-danger via-pink-600 to-signal-warning bg-clip-text text-4xl font-extrabold tracking-normal text-transparent sm:text-6xl">
            Thread Traps
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-8 text-ink-300 sm:text-lg">
            Learn to spot deadlocks, starvation, contention, and coroutine
            stalls from real code.
          </p>
        </section>

        <section className="mx-auto w-full max-w-[760px]" aria-label="Scenario">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.22em] text-ink-300">
                Current trap
              </p>
              <h2 className="mt-1 text-xl font-semibold text-ink-950 sm:text-2xl">
                {scenario.title}
              </h2>
            </div>
            <MetadataBadges scenario={scenario} />
          </div>

          <div data-quiz-mode={quizMode}>{children}</div>

          <div className="mt-4 flex items-center gap-3 rounded-[8px] border border-dashed border-orange-200 bg-orange-50/60 px-4 py-3 text-sm text-ink-300">
            <Beaker aria-hidden="true" className="h-4 w-4 shrink-0 text-signal-warning" />
            <span>
              Scenario list stub: one polished card now, structured data ready
              for the next trap.
            </span>
          </div>
        </section>
      </div>
    </main>
  );
}
