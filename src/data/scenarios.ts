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

const runnableDeadlockCode = `public class ClassicMonitorDeadlockDemo {
    private static final Object accountLock = new Object();
    private static final Object ledgerLock = new Object();

    public static void main(String[] args) throws InterruptedException {
        Thread t1 = new Thread(() -> {
            synchronized (accountLock) {
                System.out.println(Thread.currentThread().getName() + " acquired accountLock");
                sleepQuietly(200);
                synchronized (ledgerLock) {
                    System.out.println(Thread.currentThread().getName() + " acquired ledgerLock");
                }
            }
        }, "transfer-thread");

        Thread t2 = new Thread(() -> {
            synchronized (ledgerLock) {
                System.out.println(Thread.currentThread().getName() + " acquired ledgerLock");
                sleepQuietly(200);
                synchronized (accountLock) {
                    System.out.println(Thread.currentThread().getName() + " acquired accountLock");
                }
            }
        }, "reconcile-thread");

        t1.start();
        t2.start();

        t1.join();
        t2.join();

        System.out.println("This line will usually never be reached.");
    }

    private static void sleepQuietly(long millis) {
        try {
            Thread.sleep(millis);
        } catch (InterruptedException ignored) {
            Thread.currentThread().interrupt();
        }
    }
}`;

const fixedDeadlockCode = `public class ClassicMonitorDeadlockFixed {
    private static final Object accountLock = new Object();
    private static final Object ledgerLock = new Object();

    public static void main(String[] args) throws InterruptedException {
        Thread t1 = new Thread(ClassicMonitorDeadlockFixed::transfer, "transfer-thread");
        Thread t2 = new Thread(ClassicMonitorDeadlockFixed::reconcile, "reconcile-thread");

        t1.start();
        t2.start();

        t1.join();
        t2.join();

        System.out.println("Completed without deadlock.");
    }

    private static void transfer() {
        synchronized (accountLock) {
            sleepQuietly(200);
            synchronized (ledgerLock) {
                System.out.println(Thread.currentThread().getName() + " completed transfer");
            }
        }
    }

    private static void reconcile() {
        synchronized (accountLock) {
            sleepQuietly(200);
            synchronized (ledgerLock) {
                System.out.println(Thread.currentThread().getName() + " completed reconcile");
            }
        }
    }

    private static void sleepQuietly(long millis) {
        try {
            Thread.sleep(millis);
        } catch (InterruptedException ignored) {
            Thread.currentThread().interrupt();
        }
    }
}`;

const classicJavaMonitorDeadlock: ScenarioCardData = {
  id: "classic-java-monitor-deadlock",
  title: "Classic Java Monitor Deadlock",
  sectionId: "locks-deadlocks",
  subtopicTags: ["Deadlock Patterns"],
  difficulty: "Beginner",
  runtimeTags: ["Java"],
  categoryTags: ["Deadlock"],
  symptomTags: ["Requests hang", "CPU not maxed", "Threads blocked"],
  frontStories: [
    {
      id: "code",
      title: "Code",
      kind: "code",
      code: deadlockCode,
      highlightedLines: [6, 8, 15, 17],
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
    {
      id: "run-locally",
      title: "Run Locally",
      kind: "lab",
      badges: [{ label: "Deterministic", tone: "success" }],
      note: "This example should reproduce the deadlock on nearly every run.",
      code: runnableDeadlockCode,
      codeLabel: "ClassicMonitorDeadlockDemo.java",
      commands: [
        {
          label: "Optional inspect commands",
          commands: ["jps", "jstack <pid>"],
        },
      ],
      bullets: [
        "Both threads start running",
        "One thread acquires accountLock",
        "The other thread acquires ledgerLock",
        "After that, progress stops",
        "The Java process remains alive",
        "The final println is usually never reached",
      ],
      secondaryBulletsLabel: "What to look for",
      secondaryBullets: [
        "Threads in BLOCKED state",
        "One thread waiting for ledgerLock while holding accountLock",
        "Another thread waiting for accountLock while holding ledgerLock",
      ],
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
      id: "how-to-diagnose",
      title: "How to Diagnose",
      kind: "diagnostics",
      content:
        "When a JVM process appears stuck but is still alive, capture a thread dump and inspect lock ownership.",
      commands: [
        {
          label: "Commands",
          commands: ["jps", "jstack <pid>"],
        },
        {
          label: "Alternative",
          commands: ["jcmd <pid> Thread.print"],
        },
      ],
      bullets: [
        "Capture a thread dump from the running process",
        "Look for a 'Found one Java-level deadlock' section",
        "Look for threads in BLOCKED state",
        "Check which monitors are already owned and which are being requested",
        "Look for a wait cycle: Thread A holds Lock 1 and wants Lock 2, while Thread B holds Lock 2 and wants Lock 1",
        "Correlate with recent code changes involving synchronization or locking",
      ],
      expectedEvidence:
        'Found one Java-level deadlock:\n=============================\n"transfer-thread":\n  waiting to lock monitor <monitor-address> (object <object-id>, a java.lang.Object),\n  which is held by "reconcile-thread"\n\n"reconcile-thread":\n  waiting to lock monitor <monitor-address> (object <object-id>, a java.lang.Object),\n  which is held by "transfer-thread"\n\nJava stack information for the threads listed above:\n===================================================\n"transfer-thread":\n        at ClassicMonitorDeadlockDemo.lambda$main$0(ClassicMonitorDeadlockDemo.java:11)\n        - waiting to lock <object-id> (a java.lang.Object)\n        - locked <object-id> (a java.lang.Object)\n"reconcile-thread":\n        at ClassicMonitorDeadlockDemo.lambda$main$1(ClassicMonitorDeadlockDemo.java:21)\n        - waiting to lock <object-id> (a java.lang.Object)\n        - locked <object-id> (a java.lang.Object)\n\nFound 1 deadlock.',
      expectedEvidenceLabel: "Expected diagnostic evidence",
      note:
        "In a real service, repeated timeout symptoms plus a stable-but-stuck JVM are strong hints that a thread dump is worth taking.",
    },
    {
      id: "how-to-fix",
      title: "How to Fix",
      kind: "fix",
      bullets: [
        "Always acquire shared locks in the same global order",
        "Reduce the scope of locking where possible",
        "Avoid nested locking unless it is truly necessary",
        "Consider redesigning shared mutable state to reduce lock coupling",
      ],
      code: fixedDeadlockCode,
      codeLabel: "ClassicMonitorDeadlockFixed.java",
      note:
        "The key improvement is not the exact order itself, but keeping it consistent everywhere.",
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
