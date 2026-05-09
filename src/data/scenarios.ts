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

const lostUpdateCounter: ScenarioCardData = {
  id: "lost-update-shared-counter",
  title: "Lost Update on a Shared Counter",
  sectionId: "visibility-atomicity",
  subtopicTags: ["Read-modify-write races"],
  difficulty: "Intermediate",
  runtimeTags: ["Java"],
  categoryTags: ["Atomicity", "Race Condition"],
  symptomTags: ["Undercounted metric", "No exception", "Flaky result"],
  frontStories: [
    {
      id: "code",
      title: "Code",
      kind: "code",
      code: `class HitCounter {
    private int count;

    void increment() {
        count++;
    }

    int value() {
        return count;
    }
}`,
      highlightedLines: [5],
    },
    {
      id: "prod-symptoms",
      title: "Prod Symptoms",
      kind: "text",
      content:
        "A Spring singleton or in-process aggregator keeps a counter for processed requests, retries, or Kafka records. Multiple worker threads update the same field inside one JVM instance.",
      bullets: [
        "The admin endpoint or metric reports fewer events than logs, traces, commits, or audit records prove were completed",
        "The mismatch gets larger as request rate, consumer parallelism, or thread count increases",
        "No exception is thrown; CPU, GC, and thread pools may look healthy",
        "Repeated load tests produce different totals",
        "Restarting the service only resets the bad counter; the bug returns under concurrency",
      ],
      callout:
        "This is an in-process JVM race. An atomic field fixes one shared counter inside one JVM, not a global counter across pods.",
    },
    {
      id: "run-locally",
      title: "Run Locally",
      kind: "lab",
      badges: [{ label: "Mostly reproducible", tone: "warning" }],
      note:
        "The result is probabilistic. If actual equals expected once, run it again.",
      codeLabel: "LostUpdateCounterDemo.java",
      code: `public class LostUpdateCounterDemo {
    private static final int THREADS = 8;
    private static final int INCREMENTS_PER_THREAD = 500_000;

    private static int counter = 0;

    public static void main(String[] args) throws InterruptedException {
        Thread[] workers = new Thread[THREADS];

        for (int i = 0; i < THREADS; i++) {
            workers[i] = new Thread(() -> {
                for (int j = 0; j < INCREMENTS_PER_THREAD; j++) {
                    counter++;
                }
            }, "incrementer-" + i);
        }

        for (Thread worker : workers) {
            worker.start();
        }
        for (Thread worker : workers) {
            worker.join();
        }

        int expected = THREADS * INCREMENTS_PER_THREAD;
        System.out.println("expected = " + expected);
        System.out.println("actual   = " + counter);
        System.out.println("lost     = " + (expected - counter));
    }
}`,
      commands: [
        {
          label: "Run",
          commands: [
            "javac LostUpdateCounterDemo.java",
            "java LostUpdateCounterDemo",
            "for i in {1..5}; do java LostUpdateCounterDemo; done",
          ],
        },
      ],
      bullets: [
        "Expected count is THREADS multiplied by INCREMENTS_PER_THREAD",
        "Actual count is often lower",
        "The amount lost changes from run to run",
        "There is usually no useful stack trace because nothing crashes",
        "The final read after join() is intentionally safe enough for the demo; the mismatch is caused by non-atomic updates",
      ],
      secondaryBulletsLabel: "Inspect hints",
      secondaryBullets: [
        "Increase THREADS or INCREMENTS_PER_THREAD if your machine happens to produce the expected value",
        "Thread dumps rarely prove this race; the mismatch between expected and actual is the useful signal",
      ],
    },
  ],
  backStories: [
    {
      id: "explanation",
      title: "Explanation",
      kind: "text",
      content:
        "The ++ operator is not a single atomic action. It is a read, a calculation, and a write.",
      bullets: [
        "Two threads can read the same old value at the same time",
        "Both threads compute the same next value",
        "Both threads write that same next value back",
        "One increment is effectively overwritten by the other",
        "volatile would not fix counter++; it improves visibility for individual reads and writes, but the compound update is still not atomic",
        "A plain value() method can also return a stale value when called concurrently without a happens-before edge",
      ],
      callout:
        "Lost updates happen when read-modify-write operations are performed on shared state without atomicity.",
    },
    {
      id: "how-to-diagnose",
      title: "How to Diagnose",
      kind: "diagnostics",
      content:
        "For this class of bug, stress results and code review usually matter more than a single thread dump.",
      commands: [
        {
          label: "Stress run",
          commands: [
            "javac LostUpdateCounterDemo.java",
            "for i in {1..20}; do java LostUpdateCounterDemo; done",
          ],
        },
      ],
      bullets: [
        "Compare authoritative completed work with the recorded aggregate: logs, audit rows, Kafka commits, or successful request traces",
        "Repeat the run enough times to catch probabilistic interleavings",
        "Review shared counters, accumulators, and metrics that use ++, --, +=, or get-then-put patterns",
        "In maps, check for ConcurrentHashMap.get() followed by put(); use merge(), compute(), or an atomic value instead",
        "Check whether the counter is supposed to be per JVM, per pod, or global for the whole service",
        "A thread dump may show active worker threads, but it will not show the lost interleaving after the fact",
      ],
      expectedEvidence:
        "expected = 4000000\nactual   = 2867314\nlost     = 1132686",
      expectedEvidenceLabel: "Typical output",
      note:
        "Exact numbers vary. The important evidence is actual being lower than expected.",
    },
    {
      id: "how-to-fix",
      title: "How to Fix",
      kind: "fix",
      bullets: [
        "Use AtomicLong or AtomicInteger when you need a simple exact in-process counter",
        "Use incrementAndGet() or getAndIncrement() instead of counter++",
        "Consider LongAdder for very hot metrics-style counters under heavy contention",
        "Do not use LongAdder for sequence numbers, IDs, or invariants that require a linearizable exact read",
        "For counters shared across service instances, use the database, Redis INCR/INCRBY, or another external atomic authority",
        "Keep the shared counter private so all updates go through the safe API",
      ],
      codeLabel: "LostUpdateCounterFixed.java",
      code: `import java.util.concurrent.atomic.AtomicLong;

public class LostUpdateCounterFixed {
    private static final int THREADS = 8;
    private static final int INCREMENTS_PER_THREAD = 500_000;

    private static final AtomicLong counter = new AtomicLong();

    public static void main(String[] args) throws InterruptedException {
        Thread[] workers = new Thread[THREADS];

        for (int i = 0; i < THREADS; i++) {
            workers[i] = new Thread(() -> {
                for (int j = 0; j < INCREMENTS_PER_THREAD; j++) {
                    counter.incrementAndGet();
                }
            }, "incrementer-" + i);
        }

        for (Thread worker : workers) {
            worker.start();
        }
        for (Thread worker : workers) {
            worker.join();
        }

        int expected = THREADS * INCREMENTS_PER_THREAD;
        System.out.println("expected = " + expected);
        System.out.println("actual   = " + counter.get());
    }
}`,
      note:
        "AtomicLong makes the increment indivisible inside this JVM. For a multi-pod service, decide whether the counter is intentionally per-instance or must be stored in an external atomic system.",
    },
  ],
};

const stopFlagWithoutVolatile: ScenarioCardData = {
  id: "stop-flag-without-volatile",
  title: "Stop Flag Without volatile",
  sectionId: "visibility-atomicity",
  subtopicTags: ["Memory visibility"],
  difficulty: "Beginner",
  runtimeTags: ["Java"],
  categoryTags: ["Visibility", "Happens-before"],
  symptomTags: ["Worker never stops", "Process still alive", "Flaky behavior"],
  frontStories: [
    {
      id: "code",
      title: "Code",
      kind: "code",
      code: `class Worker implements Runnable {
    private boolean running = true;

    public void run() {
        while (running) {
            // do background work
        }
    }

    void stop() {
        running = false;
    }
}`,
      highlightedLines: [2, 5, 11],
    },
    {
      id: "prod-symptoms",
      title: "Prod Symptoms",
      kind: "text",
      content:
        "A shutdown path sets a boolean flag, but a background worker occasionally keeps running.",
      bullets: [
        "The service receives a stop signal but does not fully exit",
        "A worker thread continues after logs say shutdown started",
        "The issue changes across JVM versions, hardware, load, and warm-up",
        "Adding logging sometimes makes the bug disappear",
        "There is no failed compare-and-set or exception because the problem is visibility, not arithmetic",
      ],
      callout:
        "One thread writes the flag, but the worker has no guarantee that it will observe that write.",
    },
    {
      id: "run-locally",
      title: "Run Locally",
      kind: "lab",
      badges: [{ label: "Non-deterministic", tone: "neutral" }],
      note:
        "This may not fail on every machine or every run. JIT timing matters.",
      codeLabel: "StopFlagNoVolatileDemo.java",
      code: `public class StopFlagNoVolatileDemo {
    private static boolean running = true;

    public static void main(String[] args) throws Exception {
        Thread worker = new Thread(() -> {
            while (running) {
                // Tight loop. No volatile read, no synchronization.
            }
            System.out.println("worker observed stop");
        }, "busy-worker");

        worker.start();

        Thread.sleep(1_000);
        System.out.println("main sends stop");
        running = false;

        worker.join(1_000);
        System.out.println("worker alive after stop = " + worker.isAlive());

        if (worker.isAlive()) {
            System.out.println("Bug reproduced. Use Ctrl+C to stop the process.");
        }
    }
}`,
      commands: [
        {
          label: "Run",
          commands: [
            "javac StopFlagNoVolatileDemo.java",
            "java StopFlagNoVolatileDemo",
            "for i in {1..10}; do java StopFlagNoVolatileDemo; done",
          ],
        },
        {
          label: "Inspect if stuck",
          commands: ["jps", "jstack <pid>", "jcmd <pid> Thread.print"],
        },
      ],
      bullets: [
        "Some runs print worker observed stop and exit normally",
        "Some runs may print worker alive after stop = true and keep the JVM alive",
        "The worker can spin even though main assigned running = false",
        "Adding println inside the loop may change the outcome because it changes synchronization and timing behavior",
      ],
      secondaryBulletsLabel: "Inspect hints",
      secondaryBullets: [
        "If the process is still alive, inspect busy-worker in the thread dump",
        "The thread dump can show where the worker is looping, but it cannot prove the stale read by itself",
      ],
    },
  ],
  backStories: [
    {
      id: "explanation",
      title: "Explanation",
      kind: "text",
      content:
        "The stop flag is shared between threads without a happens-before relationship.",
      bullets: [
        "The main thread writes running = false",
        "The worker thread reads running inside a loop",
        "Without volatile, synchronized, or another safe publication mechanism, the worker is not guaranteed to see the new value promptly or at all",
        "The JIT and CPU are allowed to optimize around ordinary non-volatile reads in ways that surprise shutdown code",
        "This is a visibility bug; boolean assignment itself is atomic, but visibility is missing",
      ],
      callout:
        "For cross-thread stop signals, make the signal visible or use interruption.",
    },
    {
      id: "how-to-diagnose",
      title: "How to Diagnose",
      kind: "diagnostics",
      content:
        "This is usually diagnosed by combining symptoms with code review, not by expecting a thread dump to announce the bug.",
      commands: [
        {
          label: "If the demo is stuck",
          commands: ["jps", "jcmd <pid> Thread.print"],
        },
      ],
      bullets: [
        "Confirm the stop path actually executed",
        "Confirm the worker thread is still alive afterward",
        "Review stop flags read by one thread and written by another",
        "Look for missing volatile, missing synchronized blocks, or missing higher-level concurrency primitives",
        "Be suspicious if adding logging or sleeping changes the behavior",
      ],
      expectedEvidence:
        "main sends stop\nworker alive after stop = true\nBug reproduced. Use Ctrl+C to stop the process.",
      expectedEvidenceLabel: "Possible output",
      note:
        "A thread dump might show busy-worker RUNNABLE in the loop. That supports the symptom, but the missing happens-before edge is in the code.",
    },
    {
      id: "how-to-fix",
      title: "How to Fix",
      kind: "fix",
      bullets: [
        "Mark the stop flag volatile when a simple visibility signal is enough",
        "Keep the loop cooperative and quick to observe shutdown",
        "Prefer Thread.interrupt() for blocking workers and production shutdown paths",
        "Avoid relying on println, sleep, or incidental synchronization to make a flag visible",
      ],
      codeLabel: "StopFlagVolatileFixed.java",
      code: `public class StopFlagVolatileFixed {
    private static volatile boolean running = true;

    public static void main(String[] args) throws Exception {
        Thread worker = new Thread(() -> {
            while (running) {
                // Background work would check the flag between units of work.
            }
            System.out.println("worker observed stop");
        }, "busy-worker");

        worker.start();

        Thread.sleep(1_000);
        System.out.println("main sends stop");
        running = false;

        worker.join(1_000);
        System.out.println("worker alive after stop = " + worker.isAlive());
    }
}`,
      note:
        "volatile creates the visibility guarantee needed for this simple stop signal.",
    },
  ],
};

const brokenLazyInitialization: ScenarioCardData = {
  id: "broken-lazy-initialization",
  title: "Broken Lazy Initialization Without Safe Publication",
  sectionId: "visibility-atomicity",
  subtopicTags: ["Safe publication"],
  difficulty: "Intermediate",
  runtimeTags: ["Java"],
  categoryTags: ["Safe Publication", "Initialization"],
  symptomTags: [
    "Rare inconsistent behavior",
    "Flaky initialization",
    "Hard-to-reproduce bug",
  ],
  frontStories: [
    {
      id: "code",
      title: "Code",
      kind: "code",
      code: `class ParserRegistry {
    private static Parser parser;

    static Parser parser() {
        if (parser == null) {
            parser = new Parser();
        }
        return parser;
    }
}`,
      highlightedLines: [2, 5, 6],
    },
    {
      id: "prod-symptoms",
      title: "Prod Symptoms",
      kind: "text",
      content:
        "A helper or configuration object is created lazily on first use, and the first burst of traffic sometimes behaves strangely.",
      bullets: [
        "Two or more threads race through the first-access path",
        "Initialization logs appear more than once",
        "Rare startup or warm-cache requests see inconsistent helper state",
        "The bug may disappear once the object is already initialized",
        "Thread dumps usually show normal request activity, not a clean smoking gun",
      ],
      callout:
        "Lazy initialization is shared state publication. It needs a safe publication edge.",
    },
    {
      id: "run-locally",
      title: "Run Locally",
      kind: "lab",
      badges: [{ label: "Non-deterministic", tone: "neutral" }],
      note:
        "This stress demo exposes the race by counting duplicate initialization. Unsafe partial publication is even harder to force reliably.",
      codeLabel: "BrokenLazyInitDemo.java",
      code: `import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

public class BrokenLazyInitDemo {
    private static final int THREADS = 16;
    private static final int ATTEMPTS = 500;

    private static Helper helper;
    private static final AtomicInteger created = new AtomicInteger();

    static Helper helper() {
        if (helper == null) {
            sleepQuietly(1);
            helper = new Helper(created.incrementAndGet());
        }
        return helper;
    }

    public static void main(String[] args) throws Exception {
        for (int attempt = 1; attempt <= ATTEMPTS; attempt++) {
            helper = null;
            created.set(0);
            Set<Integer> seenIds = ConcurrentHashMap.newKeySet();
            CountDownLatch start = new CountDownLatch(1);
            ExecutorService pool = Executors.newFixedThreadPool(THREADS);

            for (int i = 0; i < THREADS; i++) {
                pool.submit(() -> {
                    start.await();
                    seenIds.add(helper().id);
                    return null;
                });
            }

            start.countDown();
            pool.shutdown();
            pool.awaitTermination(5, TimeUnit.SECONDS);

            if (created.get() > 1) {
                System.out.println("attempt " + attempt + " created "
                        + created.get() + " helpers: " + seenIds);
                return;
            }
        }

        System.out.println("No race observed. Run again or increase THREADS.");
    }

    static final class Helper {
        final int id;
        final int[] table;

        Helper(int id) {
            this.id = id;
            this.table = new int[1_000];
            for (int i = 0; i < table.length; i++) {
                table[i] = i;
            }
        }
    }

    private static void sleepQuietly(long millis) {
        try {
            Thread.sleep(millis);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}`,
      commands: [
        {
          label: "Run",
          commands: [
            "javac BrokenLazyInitDemo.java",
            "java BrokenLazyInitDemo",
            "for i in {1..10}; do java BrokenLazyInitDemo; done",
          ],
        },
      ],
      bullets: [
        "The demo often reports that more than one Helper was created",
        "A quiet run does not prove the code safe; it only means the timing did not expose the race",
        "Real unsafe publication can show up as duplicate initialization, stale state, or rare inconsistent behavior",
      ],
      secondaryBulletsLabel: "Inspect hints",
      secondaryBullets: [
        "Look for lazily initialized static or singleton fields without volatile, synchronized, final holder idiom, or class initialization safety",
        "Thread dumps are usually less useful than reviewing the first-access path",
      ],
    },
  ],
  backStories: [
    {
      id: "explanation",
      title: "Explanation",
      kind: "text",
      content:
        "The object reference is published to other threads without synchronization or a volatile write.",
      bullets: [
        "Multiple threads can observe helper == null and create separate instances",
        "A thread can observe the shared reference without a proper happens-before edge from the initialization path",
        "Final fields help with final-field semantics, but they do not make arbitrary lazy publication patterns correct",
        "Broken lazy initialization often appears only during startup, cache warm-up, or first traffic spikes",
        "The fix is to make initialization and publication one safe operation",
      ],
      callout:
        "Lazy construction and shared publication are part of the same concurrency protocol.",
    },
    {
      id: "how-to-diagnose",
      title: "How to Diagnose",
      kind: "diagnostics",
      content:
        "Start with code review around shared lazy fields and first-access paths.",
      commands: [
        {
          label: "Search patterns",
          commands: [
            "rg \"static .* = null|if \\(.* == null\\)\" src",
            "rg \"getInstance|instance|lazy|holder|registry\" src",
          ],
        },
      ],
      bullets: [
        "Find shared fields initialized on demand",
        "Check whether the field is volatile or protected by synchronized on every read/write",
        "Check whether the code uses the initialization-on-demand holder idiom or enum singleton",
        "Correlate weird first-request symptoms with duplicate initialization logs",
        "Do not expect jstack to identify unsafe publication after the race has already happened",
      ],
      expectedEvidence:
        "attempt 1 created 8 helpers: [1, 2, 3, 4, 5, 6, 7, 8]",
      expectedEvidenceLabel: "Typical stress evidence",
      note:
        "Duplicate construction is one visible symptom. The broader problem is unsafe publication of shared initialized state.",
    },
    {
      id: "how-to-fix",
      title: "How to Fix",
      kind: "fix",
      bullets: [
        "Use the initialization-on-demand holder idiom for simple lazy singletons",
        "Use synchronized lazy initialization when parameters or checked failures make a holder awkward",
        "Avoid double-checked locking unless the field is volatile and the pattern is implemented carefully",
        "Keep initialization side effects idempotent where possible",
      ],
      codeLabel: "LazyInitHolderFixed.java",
      code: `import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

public class LazyInitHolderFixed {
    private static final int THREADS = 16;
    private static final AtomicInteger created = new AtomicInteger();

    static Helper helper() {
        return Holder.INSTANCE;
    }

    private static class Holder {
        private static final Helper INSTANCE = new Helper(created.incrementAndGet());
    }

    public static void main(String[] args) throws Exception {
        Set<Integer> seenIds = ConcurrentHashMap.newKeySet();
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService pool = Executors.newFixedThreadPool(THREADS);

        for (int i = 0; i < THREADS; i++) {
            pool.submit(() -> {
                start.await();
                seenIds.add(helper().id);
                return null;
            });
        }

        start.countDown();
        pool.shutdown();
        pool.awaitTermination(5, TimeUnit.SECONDS);

        System.out.println("created helpers = " + created.get());
        System.out.println("seen ids = " + seenIds);
    }

    static final class Helper {
        final int id;
        final int[] table;

        Helper(int id) {
            this.id = id;
            this.table = new int[1_000];
            for (int i = 0; i < table.length; i++) {
                table[i] = i;
            }
        }
    }
}`,
      note:
        "Class initialization safely publishes Holder.INSTANCE exactly once.",
    },
  ],
};

const reentrantLockMissingFinally: ScenarioCardData = {
  id: "reentrantlock-without-finally",
  title: "ReentrantLock Without unlock() in finally",
  sectionId: "locks-deadlocks",
  subtopicTags: ["Explicit lock discipline"],
  difficulty: "Beginner",
  runtimeTags: ["Java"],
  categoryTags: ["ReentrantLock", "Lock Leak"],
  symptomTags: [
    "Threads block forever",
    "Service appears stuck",
    "Process alive but no progress",
  ],
  frontStories: [
    {
      id: "code",
      title: "Code",
      kind: "code",
      code: `class AccountService {
    private final ReentrantLock lock = new ReentrantLock();

    void update(Account account) {
        lock.lock();
        validate(account);
        save(account);
        lock.unlock();
    }
}`,
      highlightedLines: [5, 6, 8],
    },
    {
      id: "prod-symptoms",
      title: "Prod Symptoms",
      kind: "text",
      content:
        "One request takes an exception path after acquiring an explicit lock. Later requests wait forever.",
      bullets: [
        "A single failed call is followed by many stuck calls",
        "The JVM stays alive but progress through that code path stops",
        "CPU is usually low because threads are parked, not spinning",
        "Logs show the original exception, then later calls hang at lock acquisition",
        "This is a lock leak, not a circular monitor deadlock",
      ],
      callout:
        "ReentrantLock does not release itself when a method throws. Your code must release it.",
    },
    {
      id: "run-locally",
      title: "Run Locally",
      kind: "lab",
      badges: [{ label: "Deterministic", tone: "success" }],
      note:
        "The first thread throws after locking. The second thread then waits forever.",
      codeLabel: "ReentrantLockLeakDemo.java",
      code: `import java.util.concurrent.locks.ReentrantLock;

public class ReentrantLockLeakDemo {
    private static final ReentrantLock lock = new ReentrantLock();

    public static void main(String[] args) throws Exception {
        Thread first = new Thread(() -> {
            lock.lock();
            System.out.println("first acquired lock");
            throw new RuntimeException("boom before unlock");
        }, "first-call");

        first.setUncaughtExceptionHandler((thread, error) ->
                System.out.println(thread.getName() + " failed: " + error));

        Thread second = new Thread(() -> {
            System.out.println("second trying to acquire lock");
            lock.lock();
            try {
                System.out.println("second acquired lock");
            } finally {
                lock.unlock();
            }
        }, "second-call");

        first.start();
        first.join();

        second.start();
        Thread.sleep(1_000);
        System.out.println("second state = " + second.getState());
    }
}`,
      commands: [
        {
          label: "Run",
          commands: [
            "javac ReentrantLockLeakDemo.java",
            "java ReentrantLockLeakDemo",
          ],
        },
        {
          label: "Inspect while stuck",
          commands: ["jps", "jstack <pid>", "jcmd <pid> Thread.print"],
        },
      ],
      bullets: [
        "first-call acquires the lock and fails",
        "second-call prints that it is trying to acquire the lock",
        "second-call remains waiting because the lock was never released",
        "The process remains alive until you stop it",
      ],
      secondaryBulletsLabel: "What to look for",
      secondaryBullets: [
        "second-call parked in ReentrantLock acquisition",
        "The original exception path before unlock",
        "No Java-level deadlock section because there is no circular wait",
      ],
    },
  ],
  backStories: [
    {
      id: "explanation",
      title: "Explanation",
      kind: "text",
      content:
        "Explicit locks are not scoped like synchronized blocks. They stay held until unlock() runs.",
      bullets: [
        "The first thread acquires the lock",
        "An exception exits the method before unlock()",
        "The ReentrantLock remains owned by the failed thread's hold record",
        "Later threads park waiting for a lock that will never become available",
        "This is indefinite blocking caused by a leaked lock",
      ],
      callout:
        "Every successful lock() must be paired with unlock() in a finally block.",
    },
    {
      id: "how-to-diagnose",
      title: "How to Diagnose",
      kind: "diagnostics",
      content:
        "A thread dump is useful here because blocked callers are parked in lock acquisition.",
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
        "Capture a dump while requests are stuck",
        "Look for application threads parked under ReentrantLock or AbstractQueuedSynchronizer",
        "Correlate that with the earlier exception path",
        "Search code for lock.lock() calls that are not followed immediately by try/finally",
        "Remember that jstack may not report this as a deadlock",
      ],
      expectedEvidence:
        "\"second-call\" #... WAITING (parking)\n  at jdk.internal.misc.Unsafe.park(Native Method)\n  - parking to wait for <...> (a java.util.concurrent.locks.ReentrantLock$NonfairSync)\n  at java.util.concurrent.locks.LockSupport.park(LockSupport.java:...)\n  at java.util.concurrent.locks.AbstractQueuedSynchronizer.acquire(AbstractQueuedSynchronizer.java:...)",
      expectedEvidenceLabel: "Expected dump shape",
      note:
        "The useful clue is the parked waiter plus an earlier path that acquired but did not release the lock.",
    },
    {
      id: "how-to-fix",
      title: "How to Fix",
      kind: "fix",
      bullets: [
        "Put the body of the critical section inside try",
        "Call unlock() in finally",
        "Keep the critical section small",
        "Avoid early returns between lock() and the try/finally structure",
      ],
      codeLabel: "ReentrantLockFinallyFixed.java",
      code: `import java.util.concurrent.locks.ReentrantLock;

public class ReentrantLockFinallyFixed {
    private static final ReentrantLock lock = new ReentrantLock();

    public static void main(String[] args) throws Exception {
        Thread first = new Thread(() -> update(true), "first-call");
        first.setUncaughtExceptionHandler((thread, error) ->
                System.out.println(thread.getName() + " failed: " + error));

        Thread second = new Thread(() -> update(false), "second-call");

        first.start();
        first.join();

        second.start();
        second.join();

        System.out.println("second completed because the lock was released");
    }

    private static void update(boolean fail) {
        lock.lock();
        try {
            System.out.println(Thread.currentThread().getName() + " acquired lock");
            if (fail) {
                throw new RuntimeException("boom inside critical section");
            }
            System.out.println(Thread.currentThread().getName() + " updated state");
        } finally {
            lock.unlock();
        }
    }
}`,
      note:
        "The failing thread still fails, but it releases the lock before it dies.",
    },
  ],
};

const readWriteLockUpgradeTrap: ScenarioCardData = {
  id: "readwritelock-upgrade-trap",
  title: "ReadWriteLock Upgrade Trap",
  sectionId: "locks-deadlocks",
  subtopicTags: ["Read/write locking"],
  difficulty: "Intermediate",
  runtimeTags: ["Java"],
  categoryTags: ["ReadWriteLock", "Locking Protocol"],
  symptomTags: [
    "Request hangs",
    "Thread waits unexpectedly",
    "Confusing lock behavior",
  ],
  frontStories: [
    {
      id: "code",
      title: "Code",
      kind: "code",
      code: `rw.readLock().lock();
try {
    Value value = cache.get(key);
    if (value == null) {
        rw.writeLock().lock();
        try {
            cache.put(key, load(key));
        } finally {
            rw.writeLock().unlock();
        }
    }
} finally {
    rw.readLock().unlock();
}`,
      highlightedLines: [1, 5, 14],
    },
    {
      id: "prod-symptoms",
      title: "Prod Symptoms",
      kind: "text",
      content:
        "A cache lookup path holds a read lock and tries to become a writer when a value is missing.",
      bullets: [
        "Requests only hang on cache-miss or refresh paths",
        "The code looks reasonable because it is already holding a read lock",
        "CPU stays low while a thread waits for the write lock",
        "Other readers may continue or pile up depending on lock fairness and timing",
        "The problem is a broken locking protocol, not a slow load function",
      ],
      callout:
        "ReentrantReadWriteLock supports downgrading from write to read, but upgrading from read to write is a trap.",
    },
    {
      id: "run-locally",
      title: "Run Locally",
      kind: "lab",
      badges: [{ label: "Deterministic", tone: "success" }],
      note:
        "A single thread can block itself by trying to acquire the write lock while still holding a read lock.",
      codeLabel: "ReadWriteLockUpgradeDemo.java",
      code: `import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.locks.ReentrantReadWriteLock;

public class ReadWriteLockUpgradeDemo {
    private static final ReentrantReadWriteLock rw = new ReentrantReadWriteLock();
    private static final Map<String, String> cache = new HashMap<>();

    public static void main(String[] args) throws Exception {
        Thread thread = new Thread(() -> getOrLoad("a"), "upgrade-thread");
        thread.start();

        Thread.sleep(1_000);
        System.out.println("thread state = " + thread.getState());
    }

    private static String getOrLoad(String key) {
        rw.readLock().lock();
        try {
            String value = cache.get(key);
            if (value == null) {
                System.out.println("cache miss while holding read lock");
                System.out.println("trying to acquire write lock");
                rw.writeLock().lock();
                try {
                    cache.put(key, "loaded");
                    return "loaded";
                } finally {
                    rw.writeLock().unlock();
                }
            }
            return value;
        } finally {
            rw.readLock().unlock();
        }
    }
}`,
      commands: [
        {
          label: "Run",
          commands: [
            "javac ReadWriteLockUpgradeDemo.java",
            "java ReadWriteLockUpgradeDemo",
          ],
        },
        {
          label: "Inspect while stuck",
          commands: ["jps", "jcmd <pid> Thread.print"],
        },
      ],
      bullets: [
        "The thread reports a cache miss while holding the read lock",
        "It then waits trying to acquire the write lock",
        "The process stays alive because the upgrade path cannot complete",
        "No second application thread is required to demonstrate the protocol problem",
      ],
      secondaryBulletsLabel: "What to look for",
      secondaryBullets: [
        "upgrade-thread parked in ReentrantReadWriteLock write lock acquisition",
        "Code path that still owns the read lock when it tries to acquire the write lock",
      ],
    },
  ],
  backStories: [
    {
      id: "explanation",
      title: "Explanation",
      kind: "text",
      content:
        "The thread is trying to upgrade from read mode to write mode without releasing the read lock first.",
      bullets: [
        "A write lock requires exclusive access",
        "The current thread is still counted as a reader",
        "The writer cannot proceed while readers exist",
        "The reader cannot finish because it is waiting for the writer acquisition to complete",
        "With multiple readers, upgrade attempts become even more fragile",
      ],
      callout:
        "Treat read-to-write upgrade as a protocol redesign, not as another nested lock.",
    },
    {
      id: "how-to-diagnose",
      title: "How to Diagnose",
      kind: "diagnostics",
      content:
        "Use a thread dump to find the waiter, then inspect the lock acquisition order in code.",
      commands: [
        {
          label: "Commands",
          commands: ["jps", "jstack <pid>", "jcmd <pid> Thread.print"],
        },
      ],
      bullets: [
        "Look for a thread parked under ReentrantReadWriteLock write-lock acquisition",
        "Review the stack above that acquisition for an already-held read lock",
        "Search for readLock().lock() followed by writeLock().lock() in the same control path",
        "Check whether the code re-checks the cache condition after acquiring the write lock",
        "Do not confuse this with a monitor deadlock; jstack may not report a Java-level deadlock",
      ],
      expectedEvidence:
        "\"upgrade-thread\" #... WAITING (parking)\n  at jdk.internal.misc.Unsafe.park(Native Method)\n  at java.util.concurrent.locks.LockSupport.park(LockSupport.java:...)\n  at java.util.concurrent.locks.AbstractQueuedSynchronizer.acquire(AbstractQueuedSynchronizer.java:...)\n  at java.util.concurrent.locks.ReentrantReadWriteLock$WriteLock.lock(ReentrantReadWriteLock.java:...)",
      expectedEvidenceLabel: "Expected dump shape",
    },
    {
      id: "how-to-fix",
      title: "How to Fix",
      kind: "fix",
      bullets: [
        "Read under the read lock first",
        "Release the read lock before acquiring the write lock",
        "Re-check the condition under the write lock because another writer may have filled the value",
        "Keep the load/update section as small as practical",
      ],
      codeLabel: "ReadWriteLockUpgradeFixed.java",
      code: `import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.locks.ReentrantReadWriteLock;

public class ReadWriteLockUpgradeFixed {
    private static final ReentrantReadWriteLock rw = new ReentrantReadWriteLock();
    private static final Map<String, String> cache = new HashMap<>();

    public static void main(String[] args) throws Exception {
        Thread first = new Thread(() -> System.out.println(getOrLoad("a")), "reader-1");
        Thread second = new Thread(() -> System.out.println(getOrLoad("a")), "reader-2");

        first.start();
        second.start();
        first.join();
        second.join();
    }

    private static String getOrLoad(String key) {
        rw.readLock().lock();
        try {
            String value = cache.get(key);
            if (value != null) {
                return value;
            }
        } finally {
            rw.readLock().unlock();
        }

        rw.writeLock().lock();
        try {
            String value = cache.get(key);
            if (value == null) {
                value = "loaded";
                cache.put(key, value);
            }
            return value;
        } finally {
            rw.writeLock().unlock();
        }
    }
}`,
      note:
        "The second check under the write lock prevents duplicate loading after another thread wins the race.",
    },
  ],
};

const waitNotifyWithoutConditionLoop: ScenarioCardData = {
  id: "wait-notify-without-condition-loop",
  title: "wait() / notify() Without a Condition Loop",
  sectionId: "coordination-primitives",
  subtopicTags: ["Guarded blocks"],
  difficulty: "Beginner",
  runtimeTags: ["Java"],
  categoryTags: ["wait/notify", "Guarded Block"],
  symptomTags: [
    "Consumer wakes too early",
    "Strange intermittent behavior",
    "Logic appears correct at first glance",
  ],
  frontStories: [
    {
      id: "code",
      title: "Code",
      kind: "code",
      code: `synchronized (lock) {
    if (item == null) {
        lock.wait();
    }

    String value = item;
    item = null;
    process(value);
}`,
      highlightedLines: [2, 3, 6],
    },
    {
      id: "prod-symptoms",
      title: "Prod Symptoms",
      kind: "text",
      content:
        "A consumer waits for a condition and usually works, but occasionally wakes and proceeds when the condition is no longer true.",
      bullets: [
        "A consumer sees null or stale state after being notified",
        "The failure is intermittent and sensitive to timing",
        "notifyAll makes the bug easier to trigger when only one item is available",
        "Thread dumps may show waiters, but the real bug is the guarded-block protocol",
        "The code looks almost right because it does call wait inside synchronized",
      ],
      callout:
        "wait() can return even when this thread should not proceed. Always re-check the condition.",
    },
    {
      id: "run-locally",
      title: "Run Locally",
      kind: "lab",
      badges: [{ label: "Mostly reproducible", tone: "warning" }],
      note:
        "This demo uses two consumers and one item. notifyAll wakes both; only one can safely consume.",
      codeLabel: "WaitWithoutLoopDemo.java",
      code: `public class WaitWithoutLoopDemo {
    private static final Object lock = new Object();
    private static String item;

    public static void main(String[] args) throws Exception {
        Thread first = new Thread(WaitWithoutLoopDemo::takeBroken, "consumer-1");
        Thread second = new Thread(WaitWithoutLoopDemo::takeBroken, "consumer-2");

        first.start();
        second.start();

        Thread.sleep(300);
        synchronized (lock) {
            item = "job";
            System.out.println("producer publishes one item and notifyAll");
            lock.notifyAll();
        }

        first.join();
        second.join();
    }

    private static void takeBroken() {
        try {
            synchronized (lock) {
                if (item == null) {
                    lock.wait();
                }

                String value = item;
                item = null;
                System.out.println(Thread.currentThread().getName()
                        + " consumed " + value.toUpperCase());
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}`,
      commands: [
        {
          label: "Run",
          commands: [
            "javac WaitWithoutLoopDemo.java",
            "java WaitWithoutLoopDemo",
            "for i in {1..5}; do java WaitWithoutLoopDemo; done",
          ],
        },
      ],
      bullets: [
        "Both consumers wait for item to become non-null",
        "The producer publishes one item and calls notifyAll",
        "One consumer consumes the item",
        "The other consumer may continue without re-checking and then fail with NullPointerException",
      ],
      secondaryBulletsLabel: "Inspect hints",
      secondaryBullets: [
        "Search for wait() guarded by if instead of while",
        "Review whether notifyAll can wake more threads than can actually proceed",
        "Remember that spurious wakeups are allowed, but ordinary competition for the condition is enough to require a loop",
      ],
    },
  ],
  backStories: [
    {
      id: "explanation",
      title: "Explanation",
      kind: "text",
      content:
        "A thread returning from wait() has reacquired the monitor, but that does not mean the condition is true.",
      bullets: [
        "notifyAll can wake multiple consumers for one available item",
        "Another consumer can take the item before this consumer resumes",
        "wait can also return for reasons other than the exact condition becoming true",
        "The condition check and wait form a guarded block protocol",
        "The guard must be a loop so the condition is checked every time the thread wakes",
      ],
      callout:
        "The correct shape is while (!condition) wait(); then consume the state.",
    },
    {
      id: "how-to-diagnose",
      title: "How to Diagnose",
      kind: "diagnostics",
      content:
        "This is mainly a protocol review bug. Thread dumps are secondary unless threads are stuck waiting forever.",
      commands: [
        {
          label: "Search patterns",
          commands: [
            "rg \"if \\(.*\\) .*wait\\(\" src",
            "rg \"wait\\(\" src",
          ],
        },
        {
          label: "If stuck",
          commands: ["jps", "jstack <pid>", "jcmd <pid> Thread.print"],
        },
      ],
      bullets: [
        "Find wait() calls and inspect the guard",
        "Check whether the guard is a while loop around the exact condition needed to proceed",
        "Check whether notifyAll can wake more threads than there are resources",
        "Look for consumers that assume one notification means one guaranteed item",
        "If a production thread dump exists, use it to locate waiters, then review the code around the wait",
      ],
      expectedEvidence:
        "producer publishes one item and notifyAll\nconsumer-1 consumed JOB\nException in thread \"consumer-2\" java.lang.NullPointerException",
      expectedEvidenceLabel: "Typical output",
    },
    {
      id: "how-to-fix",
      title: "How to Fix",
      kind: "fix",
      bullets: [
        "Guard wait() with while, not if",
        "Check the real condition needed to continue",
        "Mutate the condition and notify while holding the same monitor",
        "Prefer BlockingQueue when the problem is producer/consumer handoff",
      ],
      codeLabel: "WaitWithLoopFixed.java",
      code: `public class WaitWithLoopFixed {
    private static final Object lock = new Object();
    private static String item;

    public static void main(String[] args) throws Exception {
        Thread first = new Thread(WaitWithLoopFixed::take, "consumer-1");
        Thread second = new Thread(WaitWithLoopFixed::take, "consumer-2");

        first.start();
        second.start();

        Thread.sleep(300);
        put("job-1");
        Thread.sleep(300);
        put("job-2");

        first.join();
        second.join();
    }

    private static void put(String value) {
        synchronized (lock) {
            item = value;
            lock.notifyAll();
        }
    }

    private static void take() {
        try {
            String value;
            synchronized (lock) {
                while (item == null) {
                    lock.wait();
                }

                value = item;
                item = null;
            }
            System.out.println(Thread.currentThread().getName()
                    + " consumed " + value.toUpperCase());
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}`,
      note:
        "The second consumer wakes on the first notifyAll, re-checks, and waits again until another item exists.",
    },
  ],
};

const countDownLatchNeverReachesZero: ScenarioCardData = {
  id: "countdownlatch-never-reaches-zero",
  title: "CountDownLatch Never Reaches Zero",
  sectionId: "coordination-primitives",
  subtopicTags: ["One-shot synchronizers"],
  difficulty: "Beginner",
  runtimeTags: ["Java"],
  categoryTags: ["CountDownLatch", "Coordination"],
  symptomTags: ["Main thread hangs", "Await never returns", "Partial work finished"],
  frontStories: [
    {
      id: "code",
      title: "Code",
      kind: "code",
      code: `CountDownLatch ready = new CountDownLatch(3);

for (Task task : tasks) {
    executor.submit(() -> {
        if (!task.isValid()) {
            return;
        }
        task.prepare();
        ready.countDown();
    });
}

ready.await();`,
      highlightedLines: [5, 6, 9, 13],
    },
    {
      id: "prod-symptoms",
      title: "Prod Symptoms",
      kind: "text",
      content:
        "An orchestrator waits for N workers, but one worker exits on an error path before signaling completion.",
      bullets: [
        "Some worker logs show successful completion",
        "The coordinator remains stuck in await",
        "No worker may be actively doing work anymore",
        "The process stays alive with one thread waiting",
        "Adding more logging shows partial progress but never the final transition",
      ],
      callout:
        "A CountDownLatch cannot infer that a worker failed or returned early. It only observes countDown calls.",
    },
    {
      id: "run-locally",
      title: "Run Locally",
      kind: "lab",
      badges: [{ label: "Deterministic", tone: "success" }],
      note:
        "Worker 2 throws before countDown. The main thread waits forever.",
      codeLabel: "CountDownLatchStuckDemo.java",
      code: `import java.util.concurrent.CountDownLatch;

public class CountDownLatchStuckDemo {
    public static void main(String[] args) throws Exception {
        CountDownLatch done = new CountDownLatch(3);

        for (int i = 1; i <= 3; i++) {
            final int workerId = i;
            Thread worker = new Thread(() -> {
                System.out.println("worker " + workerId + " started");
                if (workerId == 2) {
                    throw new RuntimeException("failed before countDown");
                }
                sleepQuietly(300);
                System.out.println("worker " + workerId + " done");
                done.countDown();
            }, "worker-" + i);
            worker.start();
        }

        System.out.println("main waiting for all workers");
        done.await();
        System.out.println("all workers done");
    }

    private static void sleepQuietly(long millis) {
        try {
            Thread.sleep(millis);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}`,
      commands: [
        {
          label: "Run",
          commands: [
            "javac CountDownLatchStuckDemo.java",
            "java CountDownLatchStuckDemo",
          ],
        },
        {
          label: "Inspect while stuck",
          commands: ["jps", "jstack <pid>", "jcmd <pid> Thread.print"],
        },
      ],
      bullets: [
        "worker 1 and worker 3 finish",
        "worker 2 throws before countDown",
        "main remains in await",
        "The final all workers done line is never printed",
      ],
      secondaryBulletsLabel: "What to look for",
      secondaryBullets: [
        "main waiting in CountDownLatch.await",
        "A worker exception or early return path before countDown",
        "Latch count initialized higher than the number of guaranteed signals",
      ],
    },
  ],
  backStories: [
    {
      id: "explanation",
      title: "Explanation",
      kind: "text",
      content:
        "The latch count starts at three and only reaches one because one worker never signals.",
      bullets: [
        "await blocks until the count reaches zero",
        "countDown is the only operation that reduces the count",
        "If a worker throws or returns before countDown, the coordinator has no way to proceed",
        "CountDownLatch is one-shot; the missing signal cannot be recovered by another await call",
        "Timeouts can limit damage, but they do not fix the missing signal protocol",
      ],
      callout:
        "If a worker owns one latch count, countDown belongs in finally.",
    },
    {
      id: "how-to-diagnose",
      title: "How to Diagnose",
      kind: "diagnostics",
      content:
        "Thread dumps and logs are both useful because await leaves a clear stack shape.",
      commands: [
        {
          label: "Commands",
          commands: ["jps", "jstack <pid>", "jcmd <pid> Thread.print"],
        },
      ],
      bullets: [
        "Look for the coordinator blocked in CountDownLatch.await",
        "Review worker logs to see which workers finished and which failed",
        "Search for countDown calls that are not in finally",
        "Check early return paths, validation failures, and exception handlers",
        "Consider adding an await timeout in production to surface the problem instead of hanging forever",
      ],
      expectedEvidence:
        "\"main\" #... WAITING (parking)\n  at jdk.internal.misc.Unsafe.park(Native Method)\n  at java.util.concurrent.locks.LockSupport.park(LockSupport.java:...)\n  at java.util.concurrent.locks.AbstractQueuedSynchronizer.acquireSharedInterruptibly(AbstractQueuedSynchronizer.java:...)\n  at java.util.concurrent.CountDownLatch.await(CountDownLatch.java:...)",
      expectedEvidenceLabel: "Expected dump shape",
    },
    {
      id: "how-to-fix",
      title: "How to Fix",
      kind: "fix",
      bullets: [
        "Call countDown in finally for every worker that owns a count",
        "Log or propagate worker failures separately from latch signaling",
        "Use await with a timeout when indefinite waiting would be dangerous",
        "Prefer structured executor APIs when you need result and failure aggregation",
      ],
      codeLabel: "CountDownLatchFinallyFixed.java",
      code: `import java.util.concurrent.CountDownLatch;

public class CountDownLatchFinallyFixed {
    public static void main(String[] args) throws Exception {
        CountDownLatch done = new CountDownLatch(3);

        for (int i = 1; i <= 3; i++) {
            final int workerId = i;
            Thread worker = new Thread(() -> {
                try {
                    System.out.println("worker " + workerId + " started");
                    if (workerId == 2) {
                        throw new RuntimeException("failed during work");
                    }
                    sleepQuietly(300);
                    System.out.println("worker " + workerId + " done");
                } catch (RuntimeException error) {
                    System.out.println("worker " + workerId + " failed: " + error);
                } finally {
                    done.countDown();
                }
            }, "worker-" + i);
            worker.start();
        }

        System.out.println("main waiting for all workers");
        done.await();
        System.out.println("all workers reached a terminal state");
    }

    private static void sleepQuietly(long millis) {
        try {
            Thread.sleep(millis);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}`,
      note:
        "The latch now tracks terminal worker states, not only successful worker states.",
    },
  ],
};

const semaphorePermitLeak: ScenarioCardData = {
  id: "semaphore-permit-leak",
  title: "Semaphore Permit Leak",
  sectionId: "coordination-primitives",
  subtopicTags: ["Permits and throttling"],
  difficulty: "Intermediate",
  runtimeTags: ["Java"],
  categoryTags: ["Semaphore", "Permit Leak"],
  symptomTags: [
    "Throughput drops to zero",
    "Work stops entering",
    "App appears stuck under load",
  ],
  frontStories: [
    {
      id: "code",
      title: "Code",
      kind: "code",
      code: `semaphore.acquire();

if (request.isBad()) {
    throw new IllegalArgumentException("bad request");
}

callDownstream(request);
semaphore.release();`,
      highlightedLines: [1, 4, 8],
    },
    {
      id: "prod-symptoms",
      title: "Prod Symptoms",
      kind: "text",
      content:
        "A throttled section works at first, then gradually admits less work until nothing gets through.",
      bullets: [
        "Throughput drops as more exceptional paths occur",
        "Threads pile up waiting to acquire permits",
        "The process is alive but no new work enters the protected section",
        "Restart restores throughput because permits are recreated",
        "The failing path may be rare, so the leak accumulates slowly",
      ],
      callout:
        "Semaphore permits are finite. A leaked permit permanently reduces capacity.",
    },
    {
      id: "run-locally",
      title: "Run Locally",
      kind: "lab",
      badges: [{ label: "Deterministic", tone: "success" }],
      note:
        "The first two workers acquire both permits and fail before release. Later workers cannot enter.",
      codeLabel: "SemaphorePermitLeakDemo.java",
      code: `import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Semaphore;

public class SemaphorePermitLeakDemo {
    private static final Semaphore gate = new Semaphore(2);

    public static void main(String[] args) throws Exception {
        List<Thread> workers = new ArrayList<>();

        for (int i = 1; i <= 5; i++) {
            final int workerId = i;
            Thread worker = new Thread(() -> doWork(workerId), "worker-" + i);
            worker.setUncaughtExceptionHandler((thread, error) ->
                    System.out.println(thread.getName() + " failed: " + error));
            workers.add(worker);
            worker.start();
            Thread.sleep(100);
        }

        Thread.sleep(1_000);
        for (Thread worker : workers) {
            System.out.println(worker.getName() + " state = " + worker.getState());
        }
    }

    private static void doWork(int workerId) {
        try {
            gate.acquire();
            System.out.println("worker " + workerId + " acquired permit");

            if (workerId <= 2) {
                throw new RuntimeException("failed before release");
            }

            sleepQuietly(500);
            gate.release();
            System.out.println("worker " + workerId + " released permit");
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }

    private static void sleepQuietly(long millis) {
        try {
            Thread.sleep(millis);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}`,
      commands: [
        {
          label: "Run",
          commands: [
            "javac SemaphorePermitLeakDemo.java",
            "java SemaphorePermitLeakDemo",
          ],
        },
        {
          label: "Inspect while stuck",
          commands: ["jps", "jstack <pid>", "jcmd <pid> Thread.print"],
        },
      ],
      bullets: [
        "worker 1 and worker 2 acquire permits and fail",
        "No permit is released for those failures",
        "Later workers wait in acquire",
        "The protected section has capacity zero after both permits leak",
      ],
      secondaryBulletsLabel: "What to look for",
      secondaryBullets: [
        "Threads parked in Semaphore.acquire",
        "Exception or return paths between acquire and release",
        "Permit count smaller than expected after failures",
      ],
    },
  ],
  backStories: [
    {
      id: "explanation",
      title: "Explanation",
      kind: "text",
      content:
        "A semaphore is a pool of permits. acquire removes one permit, and release returns it.",
      bullets: [
        "The first failing worker keeps one permit forever",
        "The second failing worker keeps the other permit forever",
        "All later workers wait because the semaphore has no permits left",
        "This looks like a hang even though there is no circular dependency",
        "The release must run for every successful acquire, even when work fails",
      ],
      callout:
        "Permit ownership has the same discipline as explicit lock ownership: release in finally.",
    },
    {
      id: "how-to-diagnose",
      title: "How to Diagnose",
      kind: "diagnostics",
      content:
        "Blocked threads and code review around acquire/release paths usually reveal the leak.",
      commands: [
        {
          label: "Commands",
          commands: ["jps", "jstack <pid>", "jcmd <pid> Thread.print"],
        },
      ],
      bullets: [
        "Look for many threads parked under Semaphore.acquire",
        "Check logs for failures after acquiring a permit",
        "Search for acquire calls that are not paired with release in finally",
        "Check whether release is called only after success instead of after terminal completion",
        "If metrics exist, watch available permits drift downward after failures",
      ],
      expectedEvidence:
        "\"worker-3\" #... WAITING (parking)\n  at jdk.internal.misc.Unsafe.park(Native Method)\n  at java.util.concurrent.locks.LockSupport.park(LockSupport.java:...)\n  at java.util.concurrent.Semaphore.acquire(Semaphore.java:...)",
      expectedEvidenceLabel: "Expected dump shape",
    },
    {
      id: "how-to-fix",
      title: "How to Fix",
      kind: "fix",
      bullets: [
        "Release permits in finally after a successful acquire",
        "Track whether acquire succeeded before releasing",
        "Keep permit ownership local and obvious",
        "Use tryAcquire with timeout when callers need bounded waiting",
      ],
      codeLabel: "SemaphorePermitFinallyFixed.java",
      code: `import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Semaphore;

public class SemaphorePermitFinallyFixed {
    private static final Semaphore gate = new Semaphore(2);

    public static void main(String[] args) throws Exception {
        List<Thread> workers = new ArrayList<>();

        for (int i = 1; i <= 5; i++) {
            final int workerId = i;
            Thread worker = new Thread(() -> doWork(workerId), "worker-" + i);
            workers.add(worker);
            worker.start();
        }

        for (Thread worker : workers) {
            worker.join();
        }
        System.out.println("all workers reached a terminal state");
    }

    private static void doWork(int workerId) {
        boolean acquired = false;
        try {
            gate.acquire();
            acquired = true;
            System.out.println("worker " + workerId + " acquired permit");

            if (workerId <= 2) {
                throw new RuntimeException("failed during work");
            }

            sleepQuietly(300);
            System.out.println("worker " + workerId + " completed work");
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        } catch (RuntimeException error) {
            System.out.println("worker " + workerId + " failed: " + error);
        } finally {
            if (acquired) {
                gate.release();
            }
        }
    }

    private static void sleepQuietly(long millis) {
        try {
            Thread.sleep(millis);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}`,
      note:
        "Only the code that successfully acquired a permit releases it.",
    },
  ],
};

const fixedThreadPoolStarvation: ScenarioCardData = {
  id: "fixed-thread-pool-nested-future-get",
  title: "Fixed Thread Pool Starvation via Nested Future.get()",
  sectionId: "executors-starvation",
  subtopicTags: ["Pool starvation"],
  difficulty: "Intermediate",
  runtimeTags: ["Java"],
  categoryTags: ["ExecutorService", "Starvation"],
  symptomTags: ["Tasks stop progressing", "Queue grows", "CPU not maxed"],
  frontStories: [
    {
      id: "code",
      title: "Code",
      kind: "code",
      code: `ExecutorService pool = Executors.newFixedThreadPool(2);

pool.submit(() -> {
    Future<Result> child = pool.submit(() -> loadChild());
    return child.get();
});`,
      highlightedLines: [1, 4, 5],
    },
    {
      id: "prod-symptoms",
      title: "Prod Symptoms",
      kind: "text",
      content:
        "Tasks running in a fixed pool submit more tasks to the same pool and block waiting for them.",
      bullets: [
        "The service is alive but a batch or request path stops progressing",
        "Queue depth grows while active worker count stays at the pool size",
        "CPU is low or moderate because workers are waiting, not computing",
        "Adding more threads appears to help until enough parent tasks fill the larger pool",
        "This is starvation, not a monitor cycle",
      ],
      callout:
        "All workers are waiting for child work that is queued behind those same waiting workers.",
    },
    {
      id: "run-locally",
      title: "Run Locally",
      kind: "lab",
      badges: [{ label: "Deterministic", tone: "success" }],
      note:
        "Two parent tasks occupy both workers. Their child tasks are queued but cannot start.",
      codeLabel: "FixedPoolStarvationDemo.java",
      code: `import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class FixedPoolStarvationDemo {
    public static void main(String[] args) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(2);
        List<Future<String>> parents = new ArrayList<>();

        for (int i = 1; i <= 2; i++) {
            final int id = i;
            parents.add(pool.submit(() -> {
                System.out.println("parent " + id + " running");
                Future<String> child = pool.submit(() -> {
                    System.out.println("child " + id + " running");
                    return "child-" + id;
                });
                System.out.println("parent " + id + " waiting for child");
                return child.get();
            }));
        }

        Thread.sleep(1_000);
        for (Future<String> parent : parents) {
            System.out.println("parent done = " + parent.isDone());
        }
    }
}`,
      commands: [
        {
          label: "Run",
          commands: [
            "javac FixedPoolStarvationDemo.java",
            "java FixedPoolStarvationDemo",
          ],
        },
        {
          label: "Inspect while stuck",
          commands: ["jps", "jstack <pid>", "jcmd <pid> Thread.print"],
        },
      ],
      bullets: [
        "Both parent tasks start",
        "Each parent submits a child task",
        "Each parent blocks on child.get",
        "No worker is free to run either child task",
      ],
      secondaryBulletsLabel: "What to look for",
      secondaryBullets: [
        "Pool workers waiting in FutureTask.get",
        "Queued child tasks that never start",
        "Executor metrics showing active threads at max and queue not draining",
      ],
    },
  ],
  backStories: [
    {
      id: "explanation",
      title: "Explanation",
      kind: "text",
      content:
        "The pool is saturated by tasks that synchronously wait for more work submitted to the same saturated pool.",
      bullets: [
        "A fixed pool has a bounded number of workers",
        "Parent tasks occupy every worker",
        "Child tasks are queued behind the parent tasks",
        "Parents cannot complete until children run",
        "Children cannot run until a worker is free",
      ],
      callout:
        "Starvation can look like deadlock even when there is no explicit lock cycle.",
    },
    {
      id: "how-to-diagnose",
      title: "How to Diagnose",
      kind: "diagnostics",
      content:
        "Thread dumps and executor metrics are strong evidence for this pattern.",
      commands: [
        {
          label: "Commands",
          commands: ["jps", "jstack <pid>", "jcmd <pid> Thread.print"],
        },
      ],
      bullets: [
        "Look for every worker in the same pool blocked in Future.get",
        "Check whether the blocked task submitted more work to that same pool",
        "Inspect executor queue size and active thread count if metrics are available",
        "Search for nested submit(...).get(), invokeAll, or blocking joins inside pool tasks",
        "Differentiate this from CPU saturation; low CPU plus full pool is a common signal",
      ],
      expectedEvidence:
        "\"pool-1-thread-1\" #... WAITING (parking)\n  at java.util.concurrent.FutureTask.get(FutureTask.java:...)\n  at FixedPoolStarvationDemo.lambda$main$1(FixedPoolStarvationDemo.java:...)\n\n\"pool-1-thread-2\" #... WAITING (parking)\n  at java.util.concurrent.FutureTask.get(FutureTask.java:...)",
      expectedEvidenceLabel: "Expected dump shape",
    },
    {
      id: "how-to-fix",
      title: "How to Fix",
      kind: "fix",
      bullets: [
        "Avoid blocking inside pool tasks on work submitted to the same fixed pool",
        "Use separate executors when parent and child work must block independently",
        "Prefer asynchronous composition when possible",
        "Set timeouts on waits that cross executor boundaries",
      ],
      codeLabel: "FixedPoolStarvationFixed.java",
      code: `import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class FixedPoolStarvationFixed {
    public static void main(String[] args) throws Exception {
        ExecutorService parentPool = Executors.newFixedThreadPool(2);
        ExecutorService childPool = Executors.newFixedThreadPool(2);
        List<Future<String>> parents = new ArrayList<>();

        for (int i = 1; i <= 2; i++) {
            final int id = i;
            parents.add(parentPool.submit(() -> {
                Future<String> child = childPool.submit(() -> "child-" + id);
                return "parent " + id + " got " + child.get();
            }));
        }

        for (Future<String> parent : parents) {
            System.out.println(parent.get());
        }

        parentPool.shutdown();
        childPool.shutdown();
    }
}`,
      note:
        "Splitting executors is not the only solution, but it removes the self-starvation cycle in this minimal example.",
    },
  ],
};

const singleThreadExecutorSelfDeadlock: ScenarioCardData = {
  id: "single-thread-executor-self-deadlock",
  title: "Single-Thread Executor Self-Deadlock",
  sectionId: "executors-starvation",
  subtopicTags: ["Single-thread executors"],
  difficulty: "Beginner",
  runtimeTags: ["Java"],
  categoryTags: ["ExecutorService", "Self-deadlock"],
  symptomTags: ["One task waits forever", "No crash", "Queue never drains"],
  frontStories: [
    {
      id: "code",
      title: "Code",
      kind: "code",
      code: `ExecutorService executor = Executors.newSingleThreadExecutor();

executor.submit(() -> {
    Future<String> child = executor.submit(() -> "child");
    return child.get();
});`,
      highlightedLines: [1, 4, 5],
    },
    {
      id: "prod-symptoms",
      title: "Prod Symptoms",
      kind: "text",
      content:
        "A task scheduled on a single-thread executor submits another task to that same executor and waits for it.",
      bullets: [
        "One task never completes",
        "No exception is thrown",
        "The single worker is alive but blocked",
        "The child task stays queued forever",
        "The queue never drains because the only worker is waiting",
      ],
      callout:
        "A single-thread executor guarantees ordering. Blocking on later work from the current task breaks that ordering.",
    },
    {
      id: "run-locally",
      title: "Run Locally",
      kind: "lab",
      badges: [{ label: "Deterministic", tone: "success" }],
      note:
        "The only executor thread waits for work that can only run on that same thread.",
      codeLabel: "SingleThreadExecutorSelfDeadlockDemo.java",
      code: `import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class SingleThreadExecutorSelfDeadlockDemo {
    public static void main(String[] args) throws Exception {
        ExecutorService executor = Executors.newSingleThreadExecutor();

        Future<String> parent = executor.submit(() -> {
            System.out.println("parent running on single worker");
            Future<String> child = executor.submit(() -> {
                System.out.println("child running");
                return "child result";
            });
            System.out.println("parent waiting for child");
            return child.get();
        });

        Thread.sleep(1_000);
        System.out.println("parent done = " + parent.isDone());
    }
}`,
      commands: [
        {
          label: "Run",
          commands: [
            "javac SingleThreadExecutorSelfDeadlockDemo.java",
            "java SingleThreadExecutorSelfDeadlockDemo",
          ],
        },
        {
          label: "Inspect while stuck",
          commands: ["jps", "jstack <pid>", "jcmd <pid> Thread.print"],
        },
      ],
      bullets: [
        "parent starts on the only worker",
        "parent submits child",
        "parent blocks on child.get",
        "child never runs because the only worker is occupied",
      ],
      secondaryBulletsLabel: "What to look for",
      secondaryBullets: [
        "The single worker waiting in Future.get",
        "A queued task submitted by the waiting task",
        "No other worker available to make progress",
      ],
    },
  ],
  backStories: [
    {
      id: "explanation",
      title: "Explanation",
      kind: "text",
      content:
        "The executor has exactly one worker, and that worker is blocked waiting for a later queued task.",
      bullets: [
        "Single-thread executors run tasks one at a time",
        "The parent task must finish before the child can start",
        "The parent does not finish because it waits for the child",
        "The child cannot start because the parent is still occupying the worker",
        "This is a self-deadlock through executor ordering",
      ],
      callout:
        "Never wait inside a single-thread executor task for another task queued to the same executor.",
    },
    {
      id: "how-to-diagnose",
      title: "How to Diagnose",
      kind: "diagnostics",
      content:
        "The dump usually shows the only worker blocked in Future.get.",
      commands: [
        {
          label: "Commands",
          commands: ["jps", "jstack <pid>", "jcmd <pid> Thread.print"],
        },
      ],
      bullets: [
        "Identify the executor's single worker thread",
        "Look for it waiting in FutureTask.get or CompletableFuture.join",
        "Inspect the stack to see whether the task submitted more work to the same executor",
        "Check queue length if executor metrics are exposed",
        "Search for nested submit/get patterns in code using newSingleThreadExecutor",
      ],
      expectedEvidence:
        "\"pool-1-thread-1\" #... WAITING (parking)\n  at java.util.concurrent.FutureTask.get(FutureTask.java:...)\n  at SingleThreadExecutorSelfDeadlockDemo.lambda$main$1(SingleThreadExecutorSelfDeadlockDemo.java:...)",
      expectedEvidenceLabel: "Expected dump shape",
    },
    {
      id: "how-to-fix",
      title: "How to Fix",
      kind: "fix",
      bullets: [
        "Do the child work directly when it must run in the same serialized context",
        "Use callbacks or composition instead of blocking waits",
        "Use a separate executor only when the child work is independent and safe to run elsewhere",
        "Keep single-thread executors for sequencing, not nested blocking orchestration",
      ],
      codeLabel: "SingleThreadExecutorFixed.java",
      code: `import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class SingleThreadExecutorFixed {
    public static void main(String[] args) throws Exception {
        ExecutorService executor = Executors.newSingleThreadExecutor();

        Future<String> parent = executor.submit(() -> {
            System.out.println("parent running on single worker");
            String child = childWork();
            return "parent got " + child;
        });

        System.out.println(parent.get());
        executor.shutdown();
    }

    private static String childWork() {
        return "child result";
    }
}`,
      note:
        "Because the child work must happen in the same serialized context, calling it directly avoids queueing behind yourself.",
    },
  ],
};

const blockingParallelStream: ScenarioCardData = {
  id: "blocking-work-inside-parallelstream",
  title: "Blocking Work Inside parallelStream / ForkJoinPool",
  sectionId: "executors-starvation",
  subtopicTags: ["Work-stealing pitfalls"],
  difficulty: "Intermediate",
  runtimeTags: ["Java"],
  categoryTags: ["ForkJoinPool", "parallelStream"],
  symptomTags: [
    "Throughput collapse",
    "Parallel work underperforms",
    "Latency spikes",
  ],
  frontStories: [
    {
      id: "code",
      title: "Code",
      kind: "code",
      code: `List<Response> responses = ids.parallelStream()
        .map(id -> callRemoteLikeThing(id))
        .collect(toList());`,
      highlightedLines: [1, 2],
    },
    {
      id: "prod-symptoms",
      title: "Prod Symptoms",
      kind: "text",
      content:
        "A parallel stream wraps blocking I/O-like work and does not deliver the expected speedup.",
      bullets: [
        "Latency comes in waves rather than improving smoothly",
        "ForkJoin common-pool workers spend time sleeping or blocked on I/O",
        "Other code using parallel streams may slow down because the common pool is occupied",
        "CPU is not maxed because the workers are waiting on external work",
        "Increasing input size causes surprising tail latency spikes",
      ],
      callout:
        "parallelStream is designed for CPU-ish fork/join work, not unbounded blocking I/O.",
    },
    {
      id: "run-locally",
      title: "Run Locally",
      kind: "lab",
      badges: [{ label: "Mostly reproducible", tone: "warning" }],
      note:
        "Thread.sleep stands in for blocking external I/O. Exact timings depend on common-pool parallelism.",
      codeLabel: "BlockingParallelStreamDemo.java",
      code: `import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ForkJoinPool;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

public class BlockingParallelStreamDemo {
    public static void main(String[] args) {
        int parallelism = ForkJoinPool.getCommonPoolParallelism();
        int tasks = Math.max(16, parallelism * 4);

        List<Integer> ids = IntStream.range(0, tasks)
                .boxed()
                .collect(Collectors.toList());

        long start = System.nanoTime();
        List<String> results = ids.parallelStream()
                .map(BlockingParallelStreamDemo::callRemoteLikeThing)
                .collect(Collectors.toList());
        long elapsedMillis = (System.nanoTime() - start) / 1_000_000;

        System.out.println("common pool parallelism = " + parallelism);
        System.out.println("tasks = " + results.size());
        System.out.println("elapsed ms = " + elapsedMillis);
    }

    private static String callRemoteLikeThing(int id) {
        try {
            Thread.sleep(500);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
        return "ok-" + id;
    }
}`,
      commands: [
        {
          label: "Run",
          commands: [
            "javac BlockingParallelStreamDemo.java",
            "java BlockingParallelStreamDemo",
          ],
        },
        {
          label: "Inspect during a longer run",
          commands: [
            "jps",
            "jcmd <pid> Thread.print",
            "java -Djava.util.concurrent.ForkJoinPool.common.parallelism=2 BlockingParallelStreamDemo",
          ],
        },
      ],
      bullets: [
        "Elapsed time tends to arrive in batches tied to common-pool parallelism",
        "Workers are not doing CPU work; they are sleeping as a stand-in for I/O",
        "Reducing common-pool parallelism makes the batching easier to see",
      ],
      secondaryBulletsLabel: "Inspect hints",
      secondaryBullets: [
        "Thread dumps during the sleep show ForkJoinPool.commonPool-worker threads in TIMED_WAITING",
        "If production has real I/O, inspect network/client waits rather than CPU hotspots",
      ],
    },
  ],
  backStories: [
    {
      id: "explanation",
      title: "Explanation",
      kind: "text",
      content:
        "ForkJoinPool is optimized for tasks that split CPU work and keep workers available for stealing.",
      bullets: [
        "Blocking calls occupy workers without using CPU",
        "The common pool has limited parallelism",
        "Other parallel streams share that same common pool by default",
        "Blocking inside the pool can reduce effective parallelism for unrelated work",
        "The issue is workload mismatch, not incorrect results",
      ],
      callout:
        "Use a dedicated executor sized for blocking work instead of borrowing the common ForkJoinPool.",
    },
    {
      id: "how-to-diagnose",
      title: "How to Diagnose",
      kind: "diagnostics",
      content:
        "Measure elapsed time and inspect thread states while the work is in progress.",
      commands: [
        {
          label: "Commands",
          commands: [
            "jps",
            "jcmd <pid> Thread.print",
            "jstack <pid>",
          ],
        },
      ],
      bullets: [
        "Look for ForkJoinPool.commonPool-worker threads blocked, waiting, or sleeping",
        "Check whether the mapped function performs I/O, sleeps, waits on futures, or takes locks",
        "Compare elapsed time with expected external-call latency and common-pool parallelism",
        "Look for unrelated parallel streams slowing down during the same window",
        "Use load tests because a single local run may not reveal shared common-pool interference",
      ],
      expectedEvidence:
        "\"ForkJoinPool.commonPool-worker-1\" #... TIMED_WAITING (sleeping)\n  at java.lang.Thread.sleep(Native Method)\n  at BlockingParallelStreamDemo.callRemoteLikeThing(BlockingParallelStreamDemo.java:...)",
      expectedEvidenceLabel: "Expected dump shape",
      note:
        "Sleeping in the demo represents real waits such as HTTP, database, filesystem, or rate-limited APIs.",
    },
    {
      id: "how-to-fix",
      title: "How to Fix",
      kind: "fix",
      bullets: [
        "Use a dedicated ExecutorService for blocking work",
        "Size that executor based on expected blocking latency and downstream limits",
        "Keep parallelStream for bounded CPU work",
        "Apply timeouts and backpressure around real external calls",
      ],
      codeLabel: "BlockingWorkDedicatedExecutorFixed.java",
      code: `import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

public class BlockingWorkDedicatedExecutorFixed {
    public static void main(String[] args) {
        List<Integer> ids = IntStream.range(0, 32)
                .boxed()
                .collect(Collectors.toList());

        ExecutorService blockingPool = Executors.newFixedThreadPool(16);
        try {
            long start = System.nanoTime();
            List<CompletableFuture<String>> futures = new ArrayList<>();

            for (Integer id : ids) {
                futures.add(CompletableFuture.supplyAsync(
                        () -> callRemoteLikeThing(id),
                        blockingPool));
            }

            List<String> results = futures.stream()
                    .map(CompletableFuture::join)
                    .collect(Collectors.toList());

            long elapsedMillis = (System.nanoTime() - start) / 1_000_000;
            System.out.println("tasks = " + results.size());
            System.out.println("elapsed ms = " + elapsedMillis);
        } finally {
            blockingPool.shutdown();
        }
    }

    private static String callRemoteLikeThing(int id) {
        try {
            Thread.sleep(500);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
        return "ok-" + id;
    }
}`,
      note:
        "A dedicated pool makes the blocking nature explicit and avoids occupying the shared common pool.",
    },
  ],
};

const blockingIoInsideSynchronized: ScenarioCardData = {
  id: "blocking-io-inside-synchronized",
  title: "Blocking I/O Inside synchronized",
  sectionId: "contention-performance",
  subtopicTags: ["Inflated critical sections"],
  difficulty: "Beginner",
  runtimeTags: ["Java"],
  categoryTags: ["Contention", "synchronized"],
  symptomTags: ["Throughput collapse", "High latency", "Many blocked threads"],
  frontStories: [
    {
      id: "code",
      title: "Code",
      kind: "code",
      code: `class AuditWriter {
    synchronized void record(Event event) {
        String payload = render(event);
        slowNetworkWrite(payload);
        count++;
    }
}`,
      highlightedLines: [2, 4],
    },
    {
      id: "prod-symptoms",
      title: "Prod Symptoms",
      kind: "text",
      content:
        "The code is functionally correct, but a slow dependency is called while holding a monitor.",
      bullets: [
        "Latency rises sharply under concurrency",
        "Many request threads are BLOCKED on the same monitor",
        "Throughput becomes roughly serialized by the slow call",
        "CPU may be low because threads are waiting for the lock or slow dependency",
        "The service appears stable but cannot keep up",
      ],
      callout:
        "The lock protects more than shared state; it also protects a slow wait that does not need the lock.",
    },
    {
      id: "run-locally",
      title: "Run Locally",
      kind: "lab",
      badges: [{ label: "Deterministic", tone: "success" }],
      note:
        "Thread.sleep stands in for blocking I/O. The synchronized method serializes all callers.",
      codeLabel: "BlockingInsideSynchronizedDemo.java",
      code: `import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class BlockingInsideSynchronizedDemo {
    private static int processed;

    public static void main(String[] args) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(8);
        List<Future<?>> futures = new ArrayList<>();
        long start = System.nanoTime();

        for (int i = 0; i < 8; i++) {
            final int id = i;
            futures.add(pool.submit(() -> handle(id)));
        }

        Thread.sleep(500);
        System.out.println("Run jcmd now to catch BLOCKED callers.");

        for (Future<?> future : futures) {
            future.get();
        }

        long elapsedMillis = (System.nanoTime() - start) / 1_000_000;
        System.out.println("processed = " + processed);
        System.out.println("elapsed ms = " + elapsedMillis);
        pool.shutdown();
    }

    private static synchronized void handle(int id) {
        slowIo(id);
        processed++;
    }

    private static void slowIo(int id) {
        try {
            Thread.sleep(1_000);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}`,
      commands: [
        {
          label: "Run",
          commands: [
            "javac BlockingInsideSynchronizedDemo.java",
            "java BlockingInsideSynchronizedDemo",
          ],
        },
        {
          label: "Inspect during sleep",
          commands: ["jps", "jcmd <pid> Thread.print", "jstack <pid>"],
        },
      ],
      bullets: [
        "Eight tasks take about eight seconds because the sleep is inside synchronized",
        "One thread sleeps while holding the monitor",
        "Other pool threads are BLOCKED waiting to enter handle",
        "The final count is correct, but throughput is poor",
      ],
      secondaryBulletsLabel: "What to look for",
      secondaryBullets: [
        "Many threads blocked on BlockingInsideSynchronizedDemo class monitor",
        "One thread inside slowIo while still in the synchronized method",
        "Serialized elapsed time close to task count multiplied by sleep time",
      ],
    },
  ],
  backStories: [
    {
      id: "explanation",
      title: "Explanation",
      kind: "text",
      content:
        "The synchronized method protects the shared counter, but it also holds the lock during slow work.",
      bullets: [
        "Only one caller can enter the synchronized method at a time",
        "The thread inside the method sleeps while still owning the monitor",
        "All other callers block even though the slow operation does not need the shared state",
        "Correctness is preserved, but concurrency is destroyed",
        "This is an inflated critical section",
      ],
      callout:
        "Hold locks only while touching the state that actually requires protection.",
    },
    {
      id: "how-to-diagnose",
      title: "How to Diagnose",
      kind: "diagnostics",
      content:
        "Thread dumps are very useful because monitor contention is visible.",
      commands: [
        {
          label: "Commands",
          commands: ["jps", "jstack <pid>", "jcmd <pid> Thread.print"],
        },
      ],
      bullets: [
        "Capture a dump while latency is high",
        "Look for many request threads in BLOCKED state on the same monitor",
        "Find the owner thread and inspect what it is doing while holding the monitor",
        "Measure elapsed time under increasing thread counts",
        "Review synchronized methods that call network, database, filesystem, logging, or sleep-like operations",
      ],
      expectedEvidence:
        "\"pool-1-thread-2\" #... BLOCKED (on object monitor)\n  at BlockingInsideSynchronizedDemo.handle(BlockingInsideSynchronizedDemo.java:...)\n  - waiting to lock <...> (a java.lang.Class for BlockingInsideSynchronizedDemo)\n\n\"pool-1-thread-1\" #... TIMED_WAITING (sleeping)\n  at java.lang.Thread.sleep(Native Method)\n  at BlockingInsideSynchronizedDemo.slowIo(BlockingInsideSynchronizedDemo.java:...)",
      expectedEvidenceLabel: "Expected dump shape",
    },
    {
      id: "how-to-fix",
      title: "How to Fix",
      kind: "fix",
      bullets: [
        "Move slow or blocking work outside the synchronized region when it does not need protected state",
        "Keep only the shared-state mutation inside the lock",
        "Consider immutable snapshots for data needed by the slow call",
        "Measure after the change because correctness bugs can hide in lock-scope refactors",
      ],
      codeLabel: "BlockingOutsideSynchronizedFixed.java",
      code: `import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class BlockingOutsideSynchronizedFixed {
    private static final Object lock = new Object();
    private static int processed;

    public static void main(String[] args) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(8);
        List<Future<?>> futures = new ArrayList<>();
        long start = System.nanoTime();

        for (int i = 0; i < 8; i++) {
            final int id = i;
            futures.add(pool.submit(() -> handle(id)));
        }

        for (Future<?> future : futures) {
            future.get();
        }

        long elapsedMillis = (System.nanoTime() - start) / 1_000_000;
        System.out.println("processed = " + processed);
        System.out.println("elapsed ms = " + elapsedMillis);
        pool.shutdown();
    }

    private static void handle(int id) {
        slowIo(id);

        synchronized (lock) {
            processed++;
        }
    }

    private static void slowIo(int id) {
        try {
            Thread.sleep(1_000);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}`,
      note:
        "The slow operation now runs concurrently; only the counter update is serialized.",
    },
  ],
};

const oneBigLockSharedMap: ScenarioCardData = {
  id: "one-big-lock-shared-map",
  title: "One Big Lock Around a Shared Map",
  sectionId: "contention-performance",
  subtopicTags: ["Coarse-grained locking"],
  difficulty: "Intermediate",
  runtimeTags: ["Java"],
  categoryTags: ["Contention", "Collections"],
  symptomTags: [
    "Poor scalability",
    "Throughput plateaus early",
    "Threads block on one hotspot",
  ],
  frontStories: [
    {
      id: "code",
      title: "Code",
      kind: "code",
      code: `class CacheStats {
    private final Object lock = new Object();
    private final Map<String, Integer> counts = new HashMap<>();

    void record(String key) {
        synchronized (lock) {
            counts.merge(key, 1, Integer::sum);
        }
    }
}`,
      highlightedLines: [2, 6, 7],
    },
    {
      id: "prod-symptoms",
      title: "Prod Symptoms",
      kind: "text",
      content:
        "A shared map is protected by one global lock, so independent keys still serialize through one hotspot.",
      bullets: [
        "The code is correct but does not scale with more threads",
        "Throughput plateaus early as concurrency rises",
        "Thread dumps show many callers blocked on the same map lock",
        "Hot endpoints spend time waiting even when they touch different keys",
        "The bottleneck appears as contention, not wrong data",
      ],
      callout:
        "A single global lock turns many independent map operations into one lane.",
    },
    {
      id: "run-locally",
      title: "Run Locally",
      kind: "lab",
      badges: [{ label: "Deterministic", tone: "success" }],
      note:
        "The busy work makes the global lock visible. Real systems often hide similar cost inside cache/update logic.",
      codeLabel: "OneBigLockMapDemo.java",
      code: `import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class OneBigLockMapDemo {
    private static final int THREADS = 8;
    private static final int OPERATIONS_PER_THREAD = 10_000;

    private static final Object lock = new Object();
    private static final Map<Integer, Integer> counts = new HashMap<>();
    private static long blackhole;

    public static void main(String[] args) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(THREADS);
        List<Future<?>> futures = new ArrayList<>();
        long start = System.nanoTime();

        for (int t = 0; t < THREADS; t++) {
            final int worker = t;
            futures.add(pool.submit(() -> {
                for (int i = 0; i < OPERATIONS_PER_THREAD; i++) {
                    int key = (worker * OPERATIONS_PER_THREAD + i) % 1_024;
                    synchronized (lock) {
                        counts.merge(key, 1, Integer::sum);
                        blackhole ^= busyWork(key);
                    }
                }
            }));
        }

        Thread.sleep(300);
        System.out.println("Run jcmd now to catch blocked map updates.");

        for (Future<?> future : futures) {
            future.get();
        }

        long elapsedMillis = (System.nanoTime() - start) / 1_000_000;
        System.out.println("keys = " + counts.size());
        System.out.println("elapsed ms = " + elapsedMillis);
        System.out.println("blackhole = " + blackhole);
        pool.shutdown();
    }

    private static long busyWork(int seed) {
        long value = seed;
        for (int i = 0; i < 200; i++) {
            value = value * 31 + i;
        }
        return value;
    }
}`,
      commands: [
        {
          label: "Run",
          commands: [
            "javac OneBigLockMapDemo.java",
            "java OneBigLockMapDemo",
          ],
        },
        {
          label: "Inspect while running",
          commands: ["jps", "jcmd <pid> Thread.print", "jstack <pid>"],
        },
      ],
      bullets: [
        "All keys share the same lock",
        "Adding workers does not let independent keys update independently",
        "During the run, several threads may be BLOCKED on the global lock",
        "The result is correct, but scalability is poor",
      ],
      secondaryBulletsLabel: "What to look for",
      secondaryBullets: [
        "Many threads waiting to enter the same synchronized block",
        "Throughput flattening as thread count increases",
        "A single lock protecting operations that could be independent by key",
      ],
    },
  ],
  backStories: [
    {
      id: "explanation",
      title: "Explanation",
      kind: "text",
      content:
        "The global lock protects the map, but it also serializes every key and every operation.",
      bullets: [
        "Workers touching different keys still wait on one monitor",
        "The lock becomes a scalability boundary",
        "The map may be correct while the application is slow",
        "A synchronized wrapper has the same coarse-grained shape for compound operations",
        "Concurrent collections reduce unnecessary serialization for common access patterns",
      ],
      callout:
        "Correct locking can still be too coarse for the workload.",
    },
    {
      id: "how-to-diagnose",
      title: "How to Diagnose",
      kind: "diagnostics",
      content:
        "Use contention evidence and throughput comparisons rather than looking for data corruption.",
      commands: [
        {
          label: "Commands",
          commands: ["jps", "jstack <pid>", "jcmd <pid> Thread.print"],
        },
      ],
      bullets: [
        "Capture dumps during high latency and look for many threads BLOCKED on the same monitor",
        "Measure throughput as thread count increases",
        "Inspect whether different keys or tenants still share one lock",
        "Search for synchronizedMap, synchronized blocks around HashMap, or one lock guarding a broad cache",
        "Check whether compound operations need atomicity per key or across the whole map",
      ],
      expectedEvidence:
        "\"pool-1-thread-4\" #... BLOCKED (on object monitor)\n  at OneBigLockMapDemo.lambda$main$0(OneBigLockMapDemo.java:...)\n  - waiting to lock <...> (a java.lang.Object)",
      expectedEvidenceLabel: "Expected dump shape",
    },
    {
      id: "how-to-fix",
      title: "How to Fix",
      kind: "fix",
      bullets: [
        "Use ConcurrentHashMap for independent key-level updates",
        "Use atomic map methods such as merge or compute when they match the operation",
        "Avoid placing unrelated work under one global map lock",
        "Use finer-grained locks only when ConcurrentHashMap does not fit the invariant",
      ],
      codeLabel: "ConcurrentHashMapFixed.java",
      code: `import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicLong;

public class ConcurrentHashMapFixed {
    private static final int THREADS = 8;
    private static final int OPERATIONS_PER_THREAD = 10_000;

    private static final ConcurrentHashMap<Integer, Integer> counts =
            new ConcurrentHashMap<>();
    private static final AtomicLong blackhole = new AtomicLong();

    public static void main(String[] args) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(THREADS);
        List<Future<?>> futures = new ArrayList<>();
        long start = System.nanoTime();

        for (int t = 0; t < THREADS; t++) {
            final int worker = t;
            futures.add(pool.submit(() -> {
                for (int i = 0; i < OPERATIONS_PER_THREAD; i++) {
                    int key = (worker * OPERATIONS_PER_THREAD + i) % 1_024;
                    counts.merge(key, 1, Integer::sum);
                    blackhole.addAndGet(busyWork(key));
                }
            }));
        }

        for (Future<?> future : futures) {
            future.get();
        }

        long elapsedMillis = (System.nanoTime() - start) / 1_000_000;
        System.out.println("keys = " + counts.size());
        System.out.println("elapsed ms = " + elapsedMillis);
        System.out.println("blackhole = " + blackhole.get());
        pool.shutdown();
    }

    private static long busyWork(int seed) {
        long value = seed;
        for (int i = 0; i < 200; i++) {
            value = value * 31 + i;
        }
        return value;
    }
}`,
      note:
        "ConcurrentHashMap lets independent keys proceed without one application-level monitor around the whole map.",
    },
  ],
};

const hotCounterUnderContention: ScenarioCardData = {
  id: "hot-counter-under-contention",
  title: "Hot Counter Under Contention",
  sectionId: "contention-performance",
  subtopicTags: ["Hot counters"],
  difficulty: "Intermediate",
  runtimeTags: ["Java"],
  categoryTags: ["Contention", "Counters"],
  symptomTags: [
    "Correct results but poor throughput",
    "Counter becomes hotspot",
    "Performance degrades under concurrency",
  ],
  frontStories: [
    {
      id: "code",
      title: "Code",
      kind: "code",
      code: `class Metrics {
    private long requests;

    synchronized void incrementRequests() {
        requests++;
    }

    synchronized long requests() {
        return requests;
    }
}`,
      highlightedLines: [4, 5],
    },
    {
      id: "prod-symptoms",
      title: "Prod Symptoms",
      kind: "text",
      content:
        "The counter is correct, but it becomes one of the hottest shared locations in the service.",
      bullets: [
        "The final count is right",
        "Throughput drops as thread count rises",
        "Many threads spend time waiting to update one counter",
        "The issue appears in metrics, rate limiters, or request accounting paths",
        "Thread dumps alone may understate the problem because each wait is short but frequent",
      ],
      callout:
        "Correctness is not the issue. The single synchronized counter is a scalability hotspot.",
    },
    {
      id: "run-locally",
      title: "Run Locally",
      kind: "lab",
      badges: [{ label: "Deterministic", tone: "success" }],
      note:
        "This demo compares a synchronized counter with LongAdder under the same increment load.",
      codeLabel: "HotCounterContentionDemo.java",
      code: `import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.LongAdder;

public class HotCounterContentionDemo {
    private static final int THREADS =
            Math.max(4, Runtime.getRuntime().availableProcessors());
    private static final int INCREMENTS_PER_THREAD = 1_000_000;

    private static long synchronizedCounter;

    public static void main(String[] args) throws Exception {
        long syncMillis = runSynchronizedCounter();
        long adderMillis = runLongAdderCounter();

        System.out.println("threads = " + THREADS);
        System.out.println("synchronized ms = " + syncMillis);
        System.out.println("LongAdder ms    = " + adderMillis);
    }

    private static long runSynchronizedCounter() throws Exception {
        synchronizedCounter = 0;
        long start = System.nanoTime();
        runInParallel(() -> {
            for (int i = 0; i < INCREMENTS_PER_THREAD; i++) {
                incrementSynchronized();
            }
        });
        long elapsed = (System.nanoTime() - start) / 1_000_000;
        System.out.println("synchronized count = " + synchronizedCounter);
        return elapsed;
    }

    private static synchronized void incrementSynchronized() {
        synchronizedCounter++;
    }

    private static long runLongAdderCounter() throws Exception {
        LongAdder counter = new LongAdder();
        long start = System.nanoTime();
        runInParallel(() -> {
            for (int i = 0; i < INCREMENTS_PER_THREAD; i++) {
                counter.increment();
            }
        });
        long elapsed = (System.nanoTime() - start) / 1_000_000;
        System.out.println("LongAdder count = " + counter.sum());
        return elapsed;
    }

    private static void runInParallel(Runnable task) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(THREADS);
        List<Future<?>> futures = new ArrayList<>();
        for (int i = 0; i < THREADS; i++) {
            futures.add(pool.submit(task));
        }
        for (Future<?> future : futures) {
            future.get();
        }
        pool.shutdown();
    }
}`,
      commands: [
        {
          label: "Run",
          commands: [
            "javac HotCounterContentionDemo.java",
            "java HotCounterContentionDemo",
          ],
        },
      ],
      bullets: [
        "Both counters produce the same final count",
        "The synchronized counter often takes much longer with multiple threads",
        "LongAdder spreads contention across cells and sums them when read",
        "Exact timing depends on CPU, JVM, and background load",
      ],
      secondaryBulletsLabel: "Inspect hints",
      secondaryBullets: [
        "Timing comparison is more useful than one thread dump",
        "Profilers may show time around monitor enter/exit or contended synchronization",
        "In production, watch whether a metric update sits on a very hot request path",
      ],
    },
  ],
  backStories: [
    {
      id: "explanation",
      title: "Explanation",
      kind: "text",
      content:
        "A synchronized counter gives correct results by serializing every increment through one monitor.",
      bullets: [
        "Every thread must acquire the same monitor for every increment",
        "Under heavy concurrency, the monitor becomes a shared bottleneck",
        "AtomicLong removes the monitor but can still have a hot atomic update path",
        "LongAdder improves high-contention throughput by spreading updates internally",
        "The tradeoff is that sum() is a snapshot-style aggregate, which is usually fine for metrics",
      ],
      callout:
        "Use the counter type that matches the workload: exact single value semantics or scalable metric updates.",
    },
    {
      id: "how-to-diagnose",
      title: "How to Diagnose",
      kind: "diagnostics",
      content:
        "This is mostly a performance diagnosis. Compare implementations and measure the hot path.",
      commands: [
        {
          label: "Local comparison",
          commands: [
            "javac HotCounterContentionDemo.java",
            "java HotCounterContentionDemo",
          ],
        },
        {
          label: "Optional thread inspection",
          commands: ["jps", "jcmd <pid> Thread.print"],
        },
      ],
      bullets: [
        "Check whether the counter is updated by many threads at high frequency",
        "Compare throughput with synchronized, AtomicLong, and LongAdder when appropriate",
        "Use a profiler or Java Flight Recorder for real services",
        "Look for short but frequent contention rather than one long BLOCKED state",
        "Confirm the counter read semantics are compatible with LongAdder before switching",
      ],
      expectedEvidence:
        "synchronized count = 8000000\nLongAdder count = 8000000\nthreads = 8\nsynchronized ms = 620\nLongAdder ms    = 95",
      expectedEvidenceLabel: "Example timing shape",
      note:
        "The exact numbers are machine-dependent. The important signal is correct counts with a large throughput gap under contention.",
    },
    {
      id: "how-to-fix",
      title: "How to Fix",
      kind: "fix",
      bullets: [
        "Use LongAdder for high-contention metric-style counters",
        "Use AtomicLong for lower contention or when single atomic read/update operations matter",
        "Avoid synchronizing the whole metric path when only the counter is shared",
        "Benchmark the real workload before and after the change",
      ],
      codeLabel: "LongAdderCounterFixed.java",
      code: `import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.LongAdder;

public class LongAdderCounterFixed {
    private static final int THREADS =
            Math.max(4, Runtime.getRuntime().availableProcessors());
    private static final int INCREMENTS_PER_THREAD = 1_000_000;

    private static final LongAdder requests = new LongAdder();

    public static void main(String[] args) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(THREADS);
        List<Future<?>> futures = new ArrayList<>();

        for (int i = 0; i < THREADS; i++) {
            futures.add(pool.submit(() -> {
                for (int j = 0; j < INCREMENTS_PER_THREAD; j++) {
                    requests.increment();
                }
            }));
        }

        for (Future<?> future : futures) {
            future.get();
        }

        long expected = (long) THREADS * INCREMENTS_PER_THREAD;
        System.out.println("expected = " + expected);
        System.out.println("actual   = " + requests.sum());
        pool.shutdown();
    }
}`,
      note:
        "LongAdder is a strong default for high-volume counters used for metrics and telemetry.",
    },
  ],
};

export const sections: ScenarioSection[] = [
  {
    id: "visibility-atomicity",
    title: "Visibility & Atomicity",
    tagline: "Can you spot the race?",
    cards: [
      lostUpdateCounter,
      stopFlagWithoutVolatile,
      brokenLazyInitialization,
    ],
  },
  {
    id: "locks-deadlocks",
    title: "Locks & Deadlocks",
    tagline: "Can you spot the hang?",
    cards: [
      classicJavaMonitorDeadlock,
      reentrantLockMissingFinally,
      readWriteLockUpgradeTrap,
    ],
  },
  {
    id: "coordination-primitives",
    title: "Coordination Primitives",
    tagline: "Can you spot the broken wait?",
    cards: [
      waitNotifyWithoutConditionLoop,
      countDownLatchNeverReachesZero,
      semaphorePermitLeak,
    ],
  },
  {
    id: "executors-starvation",
    title: "Executors & Starvation",
    tagline: "Can you spot why tasks stop progressing?",
    cards: [
      fixedThreadPoolStarvation,
      singleThreadExecutorSelfDeadlock,
      blockingParallelStream,
    ],
  },
  {
    id: "contention-performance",
    title: "Contention & Performance",
    tagline: "Can you spot why throughput collapses?",
    cards: [
      blockingIoInsideSynchronized,
      oneBigLockSharedMap,
      hotCounterUnderContention,
    ],
  },
];
