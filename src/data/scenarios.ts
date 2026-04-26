import type { ScenarioCardData, ScenarioSection } from "../types/scenario";

const deadlockCode = `public class TransferService {
    private final Object accountLock = new Object();
    private final Object ledgerLock = new Object();

    public void transfer() {
        synchronized (accountLock) {
            sleepQuietly(50);
            synchronized (ledgerLock) {
                System.out.println("transfer completed");
            }
        }
    }

    public void reconcile() {
        synchronized (ledgerLock) {
            sleepQuietly(50);
            synchronized (accountLock) {
                System.out.println("reconcile completed");
            }
        }
    }

    private void sleepQuietly(long millis) {
        try {
            Thread.sleep(millis);
        } catch (InterruptedException ignored) {
            Thread.currentThread().interrupt();
        }
    }
}`;

const fixedDeadlockCode = `public class TransferService {
    private final Object accountLock = new Object();
    private final Object ledgerLock = new Object();

    public void transfer() {
        synchronized (accountLock) {
            synchronized (ledgerLock) {
                System.out.println("transfer completed");
            }
        }
    }

    public void reconcile() {
        synchronized (accountLock) {
            synchronized (ledgerLock) {
                System.out.println("reconcile completed");
            }
        }
    }
}`;

const classicJavaMonitorDeadlock: ScenarioCardData = {
  id: "classic-java-monitor-deadlock",
  title: "Classic Java Monitor Deadlock",
  sectionId: "locks-deadlocks",
  subtopicTags: ["Deadlock Patterns", "Intrinsic Monitors"],
  symptomTags: ["Requests hang", "CPU not maxed", "Threads blocked"],
  frontStories: [
    {
      id: "code",
      title: "Code",
      kind: "code",
      code: deadlockCode,
      highlightedLines: [6, 8, 15, 17],
      note: "Can you spot why this may hang in production?",
    },
    {
      id: "prod-symptoms",
      title: "Prod Symptoms",
      kind: "text",
      content:
        "Imagine these two methods are called concurrently by different threads in production.",
      bullets: [
        "Some requests never complete",
        "Timeout rate rises",
        "CPU stays low or moderate",
        "The service does not fully crash",
        "Thread dump shows blocked threads waiting on monitors",
        "Restart may temporarily help, but the bug returns",
      ],
      callout:
        "This often feels like 'the app is stuck' even though the process is still alive.",
    },
  ],
  backStories: [
    {
      id: "explanation",
      title: "Explanation",
      kind: "text",
      content:
        "This code can deadlock because the two methods acquire the same locks in opposite order.",
      bullets: [
        "transfer() acquires accountLock first, then ledgerLock",
        "reconcile() acquires ledgerLock first, then accountLock",
        "If two threads enter these methods at the same time, each thread can hold one lock and wait forever for the other",
        "That creates a circular wait condition, which is one of the classic ingredients of deadlock",
      ],
      callout: "Deadlock here is caused by inconsistent lock ordering.",
    },
    {
      id: "how-to-fix",
      title: "How to Fix",
      kind: "checklist",
      bullets: [
        "Always acquire shared locks in the same global order",
        "Reduce the scope of locking where possible",
        "Avoid nested locking unless it is truly necessary",
        "Consider redesigning shared mutable state to reduce lock coupling",
      ],
      code: fixedDeadlockCode,
      note:
        "The key improvement is not the exact order itself, but keeping it consistent everywhere.",
    },
    {
      id: "how-to-diagnose",
      title: "How to Diagnose",
      kind: "diagnostics",
      bullets: [
        "Capture a thread dump with jstack or similar tooling",
        "Look for threads in BLOCKED state",
        "Check which monitors are already owned and which are being requested",
        "Look for a wait cycle: Thread A holds Lock 1 and wants Lock 2, while Thread B holds Lock 2 and wants Lock 1",
        "Correlate with recent code changes involving synchronization or locking",
      ],
      diagnosticSnippet:
        "Thread-1: holds accountLock, waiting for ledgerLock\nThread-2: holds ledgerLock, waiting for accountLock",
    },
  ],
};

function placeholderCard(
  sectionId: string,
  id: string,
  title: string,
  subtopicTags: string[] = ["Coming soon"],
): ScenarioCardData {
  return {
    id,
    title,
    sectionId,
    subtopicTags,
    symptomTags: ["Open soon"],
    isPlaceholder: true,
    frontStories: [
      {
        id: "prompt",
        title: "Prompt",
        kind: "text",
        content:
          "This drill slot is reserved for a broken concurrency example.",
        bullets: [
          "The navigation, progress state, and flip behavior are active",
          "Full code and analysis content will be added as a separate scenario",
          "Use the rail to move between cards without changing sections",
        ],
        callout: "Coming soon: diagnose the failure before revealing analysis.",
      },
    ],
    backStories: [
      {
        id: "analysis",
        title: "Analysis",
        kind: "text",
        content:
          "The final version of this card will include a concrete broken snippet, production signals, explanation, fix, and diagnostic workflow.",
        bullets: [
          "Placeholder cards are intentionally lightweight",
          "They exist to validate the section and card navigation architecture",
        ],
      },
    ],
  };
}

export const sections: ScenarioSection[] = [
  {
    id: "visibility-atomicity",
    title: "Visibility & Atomicity",
    tagline: "Can you spot the race?",
    cards: [
      placeholderCard("visibility-atomicity", "lost-update", "Lost update", [
        "Race condition",
      ]),
      placeholderCard("visibility-atomicity", "stale-read", "Stale read", [
        "Visibility",
      ]),
    ],
  },
  {
    id: "locks-deadlocks",
    title: "Locks & Deadlocks",
    tagline: "Can you spot the hang?",
    cards: [
      classicJavaMonitorDeadlock,
      placeholderCard(
        "locks-deadlocks",
        "reentrantlock-deadlock",
        "ReentrantLock deadlock",
        ["Explicit Locks", "Deadlock Patterns"],
      ),
    ],
  },
  {
    id: "coordination-primitives",
    title: "Coordination Primitives",
    tagline: "Can you spot the broken wait?",
    cards: [
      placeholderCard(
        "coordination-primitives",
        "wait-notify-misuse",
        "wait/notify misuse",
        ["wait/notify"],
      ),
    ],
  },
  {
    id: "executors-starvation",
    title: "Executors & Starvation",
    tagline: "Can you spot why tasks stop progressing?",
    cards: [
      placeholderCard(
        "executors-starvation",
        "fixed-thread-pool-starvation",
        "Fixed thread pool starvation",
        ["Thread Pools", "Starvation"],
      ),
    ],
  },
  {
    id: "contention-performance",
    title: "Contention & Performance",
    tagline: "Can you spot why throughput collapses?",
    cards: [
      placeholderCard(
        "contention-performance",
        "blocking-io-under-lock",
        "Blocking I/O under lock",
        ["Lock Scope", "Contention"],
      ),
    ],
  },
];
