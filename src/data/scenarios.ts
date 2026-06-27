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
        "A transfer path and a reconciliation path both protect account and ledger state, but they acquire the same monitors in different orders.",
      bullets: [
        "A small set of requests never completes",
        "Timeout rate rises while the JVM process remains alive",
        "CPU is not necessarily high",
        "Health checks may still pass if they do not touch the blocked path",
        "Thread dumps show request threads BLOCKED on Java monitors",
        "Restart clears the current hang, but the issue returns under the same interleaving",
      ],
      callout:
        "This often feels like 'the app is stuck' even though the process is still alive.",
    },
    {
      id: "run-locally",
      title: "Run Locally",
      kind: "lab",
      badges: [{ label: "Deterministic", tone: "success" }],
      note:
        "This demo forces the bad interleaving by letting each thread acquire one monitor before requesting the other.",
      code: runnableDeadlockCode,
      codeLabel: "ClassicMonitorDeadlockDemo.java",
      commands: [
        {
          label: "Optional inspect commands",
          commands: ["jps", "jstack <pid>"],
        },
      ],
      bullets: [
        "transfer-thread acquires accountLock",
        "reconcile-thread acquires ledgerLock",
        "Each thread then waits for the monitor held by the other",
        "The main thread waits in join()",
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
        "This is a Java monitor deadlock caused by inconsistent lock ordering.",
      bullets: [
        "synchronized acquires an intrinsic monitor for the locked object",
        "transfer() acquires accountLock first, then ledgerLock",
        "reconcile() acquires ledgerLock first, then accountLock",
        "If two threads enter these methods at the same time, each thread can hold one lock and wait forever for the other",
        "The JVM marks those worker threads as BLOCKED because they are waiting to enter synchronized blocks",
        "One blocked thread is not enough to prove deadlock; the key signal is a wait cycle",
      ],
      callout:
        "The root cause is not synchronized itself. The root cause is that the code has no single lock order for the shared invariants.",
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
        "Use jps to find the JVM pid",
        "Use jstack <pid> or jcmd <pid> Thread.print to capture thread state",
        "Look for threads in BLOCKED state",
        "Read both sides of the cycle: which monitor each thread owns and which monitor it is waiting to acquire",
        "Map stack frames back to the code paths that acquire locks in opposite order",
        "Correlate with recent changes that added nested synchronization or new cross-resource workflows",
      ],
      expectedEvidence:
        'Found one Java-level deadlock:\n=============================\n"transfer-thread":\n  waiting to lock monitor <monitor-address> (object <object-id>, a java.lang.Object),\n  which is held by "reconcile-thread"\n\n"reconcile-thread":\n  waiting to lock monitor <monitor-address> (object <object-id>, a java.lang.Object),\n  which is held by "transfer-thread"\n\nJava stack information for the threads listed above:\n===================================================\n"transfer-thread":\n        at ClassicMonitorDeadlockDemo.lambda$main$0(ClassicMonitorDeadlockDemo.java:...)\n        - waiting to lock <object-id> (a java.lang.Object)\n        - locked <object-id> (a java.lang.Object)\n"reconcile-thread":\n        at ClassicMonitorDeadlockDemo.lambda$main$1(ClassicMonitorDeadlockDemo.java:...)\n        - waiting to lock <object-id> (a java.lang.Object)\n        - locked <object-id> (a java.lang.Object)\n\nFound 1 deadlock.',
      expectedEvidenceLabel: "Expected diagnostic evidence",
      note:
        "A Java-level deadlock is usually stable: repeated thread dumps show the same cycle until the process is restarted.",
    },
    {
      id: "how-to-fix",
      title: "How to Fix",
      kind: "fix",
      bullets: [
        "Define one global lock order for shared resources and follow it everywhere",
        "Document the lock hierarchy near the locks or the methods that acquire them",
        "Keep nested synchronized blocks small and deliberate",
        "Prefer one clear owner for a shared invariant when two locks protect one conceptual state transition",
        "Do not treat bigger timeouts, restarts, or more request threads as fixes",
        "Replacing synchronized with ReentrantLock does not fix inconsistent lock ordering by itself",
      ],
      code: fixedDeadlockCode,
      codeLabel: "ClassicMonitorDeadlockFixed.java",
      note:
        "The fix is the consistent order, not the specific choice of accountLock before ledgerLock.",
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
      code: `class ProcessedRecordCounter {
    private volatile int count;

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
        "A Spring singleton, Kafka consumer, retry tracker, or in-process aggregator keeps a custom counter in a field. Multiple request or worker threads increment it inside the same JVM.",
      bullets: [
        "The admin endpoint or custom metric reports fewer completed events than audit rows, Kafka commits, request logs, or traces prove happened",
        "The gap grows as request rate, consumer concurrency, or worker count increases",
        "No exception is thrown; CPU, GC, and thread pools can look normal",
        "Repeated load tests produce different totals",
        "Restart resets the counter but does not fix the race",
      ],
    },
    {
      id: "run-locally",
      title: "Run Locally",
      kind: "lab",
      badges: [{ label: "Mostly reproducible", tone: "warning" }],
      note:
        "The result is probabilistic. volatile makes the final value visible, but increments are still not atomic.",
      codeLabel: "LostUpdateCounterDemo.java",
      code: `public class LostUpdateCounterDemo {
    private static final int THREADS = 8;
    private static final int INCREMENTS_PER_THREAD = 500_000;

    private static volatile int counter = 0;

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
        "volatile does not save the increment because counter++ still reads, computes, and writes",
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
        "One completed increment is overwritten by the other",
        "volatile makes reads and writes visible, but it does not make counter++ atomic",
      ],
      callout:
        "Lost updates happen when shared read-modify-write state has no atomicity boundary.",
    },
    {
      id: "how-to-diagnose",
      title: "How to Diagnose",
      kind: "diagnostics",
      content:
        "Use evidence, not thread dumps, as the primary signal.",
      bullets: [
        "Compare the custom aggregate with an authoritative source: audit table, Kafka offsets, committed records, request logs, or traces",
        "Repeat under load and vary thread count, request concurrency, or consumer concurrency",
        "Search for shared fields updated with ++, --, +=, get-then-set, or AtomicLong.get() followed by set()",
        "A thread dump rarely proves the race after the fact",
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
        "Use AtomicLong or AtomicInteger for simple exact per-JVM counters",
        "Use incrementAndGet(), getAndIncrement(), addAndGet(), or updateAndGet(); do not split read and write",
        "For cross-pod counters, use an external atomic operation: Redis INCR/INCRBY, an atomic SQL update, optimistic locking, or a durable state store",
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

const atomicLongGetThenSetRace: ScenarioCardData = {
  id: "atomiclong-get-then-set-race",
  title: "Broken AtomicLong Watermark Update",
  sectionId: "visibility-atomicity",
  subtopicTags: ["Read-modify-write races"],
  difficulty: "Intermediate",
  runtimeTags: ["Java"],
  categoryTags: ["Atomicity", "Atomics"],
  symptomTags: [
    "Watermark moves backward",
    "Atomic field still wrong",
    "No exception",
  ],
  frontStories: [
    {
      id: "code",
      title: "Code",
      kind: "code",
      code: `class WatermarkTracker {
    private final AtomicLong highestOffset = new AtomicLong();

    void record(long offset) {
        long current = highestOffset.get();
        if (offset > current) {
            highestOffset.set(offset);
        }
    }
}`,
      highlightedLines: [5, 6, 7],
    },
    {
      id: "prod-symptoms",
      title: "Prod Symptoms",
      kind: "text",
      content:
        "A service tracks the highest processed offset, event timestamp, version, or checkpoint watermark with AtomicLong. Under concurrency, the stored value sometimes regresses even though each individual AtomicLong operation is thread-safe.",
      bullets: [
        "Logs or metrics show a lower watermark written after a higher one",
        "Lag, replay, or checkpoint state contradicts broker offsets, database rows, or audit records",
        "The code looks safe because the field is AtomicLong",
        "The issue appears only when lower and higher values are recorded concurrently",
        "No exception is thrown and thread dumps usually look normal",
      ],
    },
    {
      id: "run-locally",
      title: "Run Locally",
      kind: "lab",
      badges: [{ label: "Deterministic", tone: "success" }],
      note:
        "The lower-offset thread reads first, waits, then overwrites the higher value with a stale decision.",
      codeLabel: "AtomicLongGetSetRaceDemo.java",
      code: `import java.util.concurrent.CountDownLatch;
import java.util.concurrent.atomic.AtomicLong;

public class AtomicLongGetSetRaceDemo {
    private static final AtomicLong highestOffset = new AtomicLong();
    private static final CountDownLatch lowThreadRead = new CountDownLatch(1);
    private static final CountDownLatch highThreadStored = new CountDownLatch(1);

    public static void main(String[] args) throws Exception {
        Thread low = new Thread(AtomicLongGetSetRaceDemo::recordOffset100, "offset-100");
        Thread high = new Thread(AtomicLongGetSetRaceDemo::recordOffset200, "offset-200");

        low.start();
        high.start();

        low.join();
        high.join();

        System.out.println("expected highest = 200");
        System.out.println("actual highest   = " + highestOffset.get());
    }

    private static void recordOffset100() {
        try {
            long current = highestOffset.get();
            if (100 > current) {
                lowThreadRead.countDown();
                highThreadStored.await();
                highestOffset.set(100);
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }

    private static void recordOffset200() {
        try {
            lowThreadRead.await();
            long current = highestOffset.get();
            if (200 > current) {
                highestOffset.set(200);
            }
            highThreadStored.countDown();
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}`,
      commands: [
        {
          label: "Run",
          commands: [
            "javac AtomicLongGetSetRaceDemo.java",
            "java AtomicLongGetSetRaceDemo",
          ],
        },
      ],
      bullets: [
        "offset-100 reads the old highest value first",
        "offset-200 records the newer highest value",
        "offset-100 resumes and calls set(100) based on its stale check",
        "The final value is lower than the true highest offset",
      ],
      secondaryBulletsLabel: "Inspect hints",
      secondaryBullets: [
        "Search for AtomicLong.get() followed by set() inside a conditional update",
        "Look for max, min, watermark, timestamp, quota, or sequence logic implemented as separate atomic operations",
        "Thread dumps rarely prove this race after the stale decision has already been applied",
      ],
    },
  ],
  backStories: [
    {
      id: "explanation",
      title: "Explanation",
      kind: "text",
      content:
        "The bug is the gap between get() and set().",
      bullets: [
        "One thread reads the current value and decides its offset should be stored",
        "Another thread can store a higher value before the first thread calls set()",
        "The first thread then overwrites the higher value using an old decision",
        "The AtomicLong did not fail; the algorithm split one logical update into multiple operations",
        "Use a compound atomic operation when the decision and the write must happen together",
      ],
      callout:
        "Atomic variable does not mean atomic workflow.",
    },
    {
      id: "how-to-diagnose",
      title: "How to Diagnose",
      kind: "diagnostics",
      content:
        "Look for monotonic values that contradict production evidence.",
      bullets: [
        "Compare the in-process watermark with broker offsets, persisted checkpoints, audit records, or event timestamps",
        "Search for AtomicLong or AtomicInteger code that reads, branches, and later calls set()",
        "Look for logs where a lower value is stored after a higher value",
        "Reproduce with stress tests or deterministic latches around the get/set window",
        "Do not expect thread dumps, JFR, or a profiler to prove the lost interleaving after the fact",
      ],
      expectedEvidence:
        "expected highest = 200\nactual highest   = 100",
      expectedEvidenceLabel: "Typical output",
    },
    {
      id: "how-to-fix",
      title: "How to Fix",
      kind: "fix",
      bullets: [
        "Use accumulateAndGet(value, Math::max) for max-style watermarks",
        "Use updateAndGet(...) when the new value is derived from the current value",
        "Use compareAndSet in a retry loop for custom conditional updates",
        "Keep update functions side-effect free because they may be retried",
        "Do not use get() followed by set() for a conditional update that must be atomic",
        "For persisted or cross-pod watermarks, use a durable atomic claim or update: conditional SQL update, optimistic locking, Redis script, or a single-writer state store",
      ],
      codeLabel: "AtomicLongWatermarkFixed.java",
      code: `import java.util.concurrent.CountDownLatch;
import java.util.concurrent.atomic.AtomicLong;

public class AtomicLongWatermarkFixed {
    private static final AtomicLong highestOffset = new AtomicLong();

    public static void main(String[] args) throws Exception {
        CountDownLatch start = new CountDownLatch(1);

        Thread low = new Thread(() -> recordAfterStart(start, 100), "offset-100");
        Thread high = new Thread(() -> recordAfterStart(start, 200), "offset-200");

        low.start();
        high.start();
        start.countDown();

        low.join();
        high.join();

        System.out.println("expected highest = 200");
        System.out.println("actual highest   = " + highestOffset.get());
    }

    private static void recordAfterStart(CountDownLatch start, long offset) {
        try {
            start.await();
            highestOffset.accumulateAndGet(offset, Math::max);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}`,
      note:
        "accumulateAndGet makes the read, comparison, and write one atomic update operation.",
    },
  ],
};

const checkThenActIdempotencyRace: ScenarioCardData = {
  id: "check-then-act-idempotency-race",
  title: "Check-Then-Act Race in an Idempotency Guard",
  sectionId: "visibility-atomicity",
  subtopicTags: ["Check-then-act races"],
  difficulty: "Intermediate",
  runtimeTags: ["Java"],
  categoryTags: ["Atomicity", "Concurrent Collections"],
  symptomTags: [
    "Duplicate side effect",
    "Thread-safe collection still wrong",
    "Intermittent race",
  ],
  frontStories: [
    {
      id: "code",
      title: "Code",
      kind: "code",
      code: `class IdempotencyGuard {
    private final Set<String> processed = ConcurrentHashMap.newKeySet();

    void handle(String messageId) {
        if (!processed.contains(messageId)) {
            chargeCustomer(messageId);
            processed.add(messageId);
        }
    }
}`,
      highlightedLines: [2, 5, 6, 7],
    },
    {
      id: "prod-symptoms",
      title: "Prod Symptoms",
      kind: "text",
      content:
        "A service uses a thread-safe set or map to suppress duplicate work, but the check and the side effect are separate operations.",
      bullets: [
        "Two workers process the same message, request, payment, or webhook at nearly the same time",
        "Logs show both workers saw the id as not processed",
        "The dedup set contains only one id afterward, so the final in-memory state looks clean",
        "The duplicate is visible downstream: two sends, two writes, two charges, callbacks, or audit rows",
        "The bug is intermittent and gets easier to trigger under retry storms, duplicate deliveries, or webhook retries",
      ],
    },
    {
      id: "run-locally",
      title: "Run Locally",
      kind: "lab",
      badges: [{ label: "Deterministic", tone: "success" }],
      note:
        "Both workers pass the contains check before either worker records the id as processed.",
      codeLabel: "CheckThenActIdempotencyDemo.java",
      code: `import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.atomic.AtomicInteger;

public class CheckThenActIdempotencyDemo {
    private static final Set<String> processed = ConcurrentHashMap.newKeySet();
    private static final AtomicInteger sideEffects = new AtomicInteger();
    private static final CountDownLatch bothChecked = new CountDownLatch(2);

    public static void main(String[] args) throws Exception {
        Thread first = new Thread(() -> handleBroken("msg-42"), "worker-1");
        Thread second = new Thread(() -> handleBroken("msg-42"), "worker-2");

        first.start();
        second.start();

        first.join();
        second.join();

        System.out.println("processed ids = " + processed.size());
        System.out.println("side effects  = " + sideEffects.get());
    }

    private static void handleBroken(String messageId) {
        try {
            if (!processed.contains(messageId)) {
                bothChecked.countDown();
                bothChecked.await();

                sideEffects.incrementAndGet();
                processed.add(messageId);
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
            "javac CheckThenActIdempotencyDemo.java",
            "java CheckThenActIdempotencyDemo",
          ],
        },
      ],
      bullets: [
        "Both workers check the same id",
        "Both observe that it is absent",
        "Both perform the side effect",
        "The final set size is one, which can hide the duplicate work",
      ],
      secondaryBulletsLabel: "Inspect hints",
      secondaryBullets: [
        "Look at side-effect evidence, not only final in-memory state",
        "Search for contains/get followed by add/put around idempotency, deduplication, or cache-fill logic",
        "A thread dump usually cannot reconstruct the check-then-act window after it has passed",
      ],
    },
  ],
  backStories: [
    {
      id: "explanation",
      title: "Explanation",
      kind: "text",
      content:
        "contains() and add() are each thread-safe here, but the workflow between them is not atomic.",
      bullets: [
        "Thread A checks the set and sees the id is absent",
        "Thread B checks the same id before Thread A records it",
        "Both threads perform the side effect",
        "Both eventually record the same id, so the final set hides the duplicate side effect",
        "This is a check-then-act race: the condition can change between the check and the action",
      ],
      callout:
        "The atomic boundary must cover the claim to do the work, not just the collection operation.",
    },
    {
      id: "how-to-diagnose",
      title: "How to Diagnose",
      kind: "diagnostics",
      content:
        "Use downstream evidence and code review around idempotency boundaries.",
      bullets: [
        "Compare final in-memory dedup state with side-effect evidence: emails, charges, writes, callbacks, or audit rows",
        "Look for contains/get followed by side effects and then add/put",
        "Review retry, webhook, duplicate-delivery, and duplicate-message paths",
        "Look for logs where two workers both decide they own the same id",
        "Remember that a clean final set does not prove the side effect ran only once",
      ],
      expectedEvidence:
        "processed ids = 1\nside effects  = 2",
      expectedEvidenceLabel: "Typical output",
    },
    {
      id: "how-to-fix",
      title: "How to Fix",
      kind: "fix",
      bullets: [
        "For in-JVM duplicate suppression, use the return value of add(), putIfAbsent(), compute(), merge(), or another atomic claim operation",
        "Perform the in-JVM side effect only in the branch that won the atomic claim",
        "Do not use contains() followed by side effect and then add()",
        "For payments, emails, webhooks, or cross-pod idempotency, use a durable idempotency key, unique constraint, idempotency table, or state machine",
        "Be careful claiming before the side effect: if the side effect fails, retry semantics must be explicit",
      ],
      codeLabel: "CheckThenActIdempotencyFixed.java",
      code: `import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.atomic.AtomicInteger;

public class CheckThenActIdempotencyFixed {
    private static final Set<String> processed = ConcurrentHashMap.newKeySet();
    private static final AtomicInteger sideEffects = new AtomicInteger();

    public static void main(String[] args) throws Exception {
        CountDownLatch start = new CountDownLatch(1);
        Thread first = new Thread(() -> handleAfterStart(start, "msg-42"), "worker-1");
        Thread second = new Thread(() -> handleAfterStart(start, "msg-42"), "worker-2");

        first.start();
        second.start();
        start.countDown();

        first.join();
        second.join();

        System.out.println("processed ids = " + processed.size());
        System.out.println("side effects  = " + sideEffects.get());
    }

    private static void handleAfterStart(CountDownLatch start, String messageId) {
        try {
            start.await();
            if (processed.add(messageId)) {
                sideEffects.incrementAndGet();
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}`,
      note:
        "The set add is only an in-JVM atomic claim. For durable business idempotency, make the claim in durable storage and model failure/retry states explicitly.",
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
        "A background worker checks a boolean stop flag, and the shutdown path sets that flag. Under some runtime conditions, the worker keeps running after shutdown starts.",
      bullets: [
        "The service receives a stop signal but does not fully exit",
        "Executor or graceful shutdown waits until a timeout",
        "A worker thread continues after logs say shutdown started",
        "The behavior changes across JVM warm-up, load, hardware, or small code changes",
        "Adding logging inside the loop can make the issue disappear",
      ],
    },
    {
      id: "run-locally",
      title: "Run Locally",
      kind: "lab",
      badges: [{ label: "Non-deterministic", tone: "neutral" }],
      note:
        "This demo uses a tight loop to make the missing visibility edge easier to observe. It may not fail on every machine or every run.",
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
        "Without volatile, synchronized, interrupt, or another concurrency primitive, the worker is not guaranteed to observe the write",
        "The Java Memory Model allows ordinary reads to be optimized or cached when no visibility edge exists",
        "This is a visibility bug; boolean assignment itself is atomic, but visibility is missing",
      ],
      callout:
        "A stop signal must be visible to the thread that is supposed to stop.",
    },
    {
      id: "how-to-diagnose",
      title: "How to Diagnose",
      kind: "diagnostics",
      content:
        "Diagnose this by combining shutdown evidence with code review.",
      commands: [
        {
          label: "If the demo is stuck",
          commands: ["jps", "jcmd <pid> Thread.print"],
        },
      ],
      bullets: [
        "Confirm the shutdown path actually ran",
        "Confirm the worker is still alive after the stop signal",
        "Check whether the worker reads a plain field written by another thread",
        "Look for missing volatile, missing synchronized, or missing higher-level concurrency primitive",
        "Be suspicious if println, sleep, or small timing changes alter the behavior",
        "A thread dump may show the worker still running, but it will not prove the stale read by itself",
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
        "Use volatile for a simple cross-thread visibility flag",
        "Use AtomicBoolean when the codebase wants an explicit atomic holder or compare-and-set transitions",
        "Prefer Thread.interrupt() for workers blocked in sleep, wait, join, queue, or I/O-like APIs",
        "Check the stop signal between bounded units of work",
        "Do not rely on logging, sleeping, or incidental synchronization to publish the flag",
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
  title: "Racy Lazy Initialization with Side Effects",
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
            parser = Parser.loadRulesAndStartRefresher();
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
        "A lazily initialized parser or routing helper loads rules and starts a background refresher on first use.",
      bullets: [
        "Logs around first use show rules loaded twice for the same registry",
        "Two refresher threads keep polling the same config endpoint",
        "A first request sees an empty rule table or missing listener registration",
        "Later requests look normal after one instance is stored and warmed up",
        "Thread dumps show ordinary request or refresher threads, not a clear wait or deadlock",
      ],
    },
    {
      id: "run-locally",
      title: "Run Locally",
      kind: "lab",
      badges: [{ label: "Non-deterministic", tone: "neutral" }],
      note:
        "This stress demo exposes the race by counting duplicate registries and duplicate initialization side effects. Unsafe partial publication is a broader risk, but harder to force reliably in a small demo.",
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

    private static RuleRegistry registry;
    private static final AtomicInteger created = new AtomicInteger();
    private static final AtomicInteger refreshersStarted = new AtomicInteger();

    static RuleRegistry registry() {
        if (registry == null) {
            sleepQuietly(1);
            registry = new RuleRegistry(created.incrementAndGet(), refreshersStarted);
        }
        return registry;
    }

    public static void main(String[] args) throws Exception {
        for (int attempt = 1; attempt <= ATTEMPTS; attempt++) {
            registry = null;
            created.set(0);
            refreshersStarted.set(0);
            Set<Integer> seenIds = ConcurrentHashMap.newKeySet();
            CountDownLatch start = new CountDownLatch(1);
            ExecutorService pool = Executors.newFixedThreadPool(THREADS);

            for (int i = 0; i < THREADS; i++) {
                pool.submit(() -> {
                    start.await();
                    seenIds.add(registry().id);
                    return null;
                });
            }

            start.countDown();
            pool.shutdown();
            pool.awaitTermination(5, TimeUnit.SECONDS);

            if (created.get() > 1) {
                System.out.println("attempt " + attempt + " created "
                        + created.get() + " registries: " + seenIds);
                System.out.println("refreshers started = " + refreshersStarted.get());
                return;
            }
        }

        System.out.println("No race observed. Run again or increase THREADS.");
    }

    static final class RuleRegistry {
        final int id;
        final int[] table;

        RuleRegistry(int id, AtomicInteger refreshersStarted) {
            this.id = id;
            refreshersStarted.incrementAndGet();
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
        "The demo often reports that more than one RuleRegistry was created",
        "Each created RuleRegistry starts a simulated refresher side effect",
        "Only one RuleRegistry reference eventually remains in the field, but side effects from losing instances already happened",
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
        "This lazy initialization path has two related problems. The visible failure is duplicate initialization: multiple threads can observe registry == null and run initialization. The deeper JMM issue is unsafe publication: the initialized reference is stored in a shared field without volatile, synchronized, class initialization, or another happens-before edge.",
      bullets: [
        "Multiple threads can observe registry == null",
        "More than one thread can run expensive initialization",
        "Each initialization can start side effects: refreshers, listeners, metrics, connection pools, or cache warm-up",
        "Only one reference eventually remains in the field, but side effects from losing instances may keep running",
        "Without a happens-before edge, another thread can read the shared reference without a guarantee that it also sees all writes performed during initialization",
        "In practice, that can look like null or default fields, missing rules, empty config, or listeners that were supposed to be registered",
        "These bugs are rare and very hard to reproduce after the fact",
        "This code has no safe publication edge, so the pattern can fail even when duplicate side effects are not obvious",
      ],
      callout:
        "The production symptom is duplicate initialization. Unsafe publication is why the same pattern can also expose not-fully-visible initialized state.",
    },
    {
      id: "how-to-diagnose",
      title: "How to Diagnose",
      kind: "diagnostics",
      content:
        "Start with code review around shared lazy fields and first-access paths.",
      bullets: [
        "Look for static or singleton fields initialized on demand",
        "Check for if (field == null) followed by assignment without synchronized, volatile, holder idiom, enum singleton, or class initialization safety",
        "Correlate first-request or cold-start failures with duplicate initialization logs",
        "Check whether initialization has side effects: scheduled refreshers, listener registration, metric registration, connection pools, cache warm-up, files, or background tasks",
      ],
      expectedEvidence:
        "attempt 1 created 8 registries: [1, 2, 3, 4, 5, 6, 7, 8]\nrefreshers started = 8",
      expectedEvidenceLabel: "Typical stress evidence",
      note:
        "Duplicate construction is visible here because initialization has a side effect. The broader problem is unsafe publication of shared initialized state.",
    },
    {
      id: "how-to-fix",
      title: "How to Fix",
      kind: "fix",
      content:
        "This fixed demo uses the initialization-on-demand holder idiom, a well-known Effective Java pattern for lazy initialization of static fields. It is safe here because JVM class initialization runs once and safely publishes Holder.INSTANCE to all threads.",
      bullets: [
        "Prefer eager initialization or static final when lazy loading is not needed",
        "Use the initialization-on-demand holder idiom for simple parameterless lazy singletons",
        "Use synchronized lazy initialization when parameters or checked failures make a holder awkward",
        "Avoid double-checked locking unless the field is volatile and the pattern is implemented carefully",
        "Keep initialization side effects idempotent where possible",
        "Do not start refreshers, listeners, or other external side effects from a racy lazy initializer; losing instances can leave those side effects running",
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
    private static final AtomicInteger refreshersStarted = new AtomicInteger();

    static RuleRegistry registry() {
        return Holder.INSTANCE;
    }

    private static class Holder {
        private static final RuleRegistry INSTANCE = createRegistry();

        private static RuleRegistry createRegistry() {
            sleepQuietly(1);
            return new RuleRegistry(created.incrementAndGet(), refreshersStarted);
        }
    }

    public static void main(String[] args) throws Exception {
        Set<Integer> seenIds = ConcurrentHashMap.newKeySet();
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService pool = Executors.newFixedThreadPool(THREADS);

        for (int i = 0; i < THREADS; i++) {
            pool.submit(() -> {
                start.await();
                seenIds.add(registry().id);
                return null;
            });
        }

        start.countDown();
        pool.shutdown();
        pool.awaitTermination(5, TimeUnit.SECONDS);

        System.out.println("created registries = " + created.get());
        System.out.println("refreshers started = " + refreshersStarted.get());
        System.out.println("seen ids = " + seenIds);
    }

    static final class RuleRegistry {
        final int id;
        final int[] table;

        RuleRegistry(int id, AtomicInteger refreshersStarted) {
            this.id = id;
            refreshersStarted.incrementAndGet();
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
        "A request fails after acquiring an explicit lock around account state. Later requests that need the same protected path stop making progress.",
      bullets: [
        "One exception is followed by many stuck calls on the same code path",
        "The JVM stays alive and health checks may still pass",
        "CPU is usually low because threads are parked, not spinning",
        "Logs show the original exception, then later calls hang at lock acquisition",
        "Thread dumps show waiters parked under ReentrantLock or AbstractQueuedSynchronizer",
        "This is a leaked explicit lock, not a circular Java monitor deadlock",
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
        "first-call acquires the lock and throws before unlock()",
        "first-call terminates, but the ReentrantLock remains held",
        "second-call prints that it is trying to acquire the lock",
        "second-call remains WAITING because the lock was never released",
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
        "Explicit locks are not scoped like synchronized blocks. A ReentrantLock stays held until unlock() is called.",
      bullets: [
        "lock.lock() updates the lock's internal state and records an owner",
        "An exception exits the method before unlock() runs",
        "The lock's internal AQS state remains held even though the thread that acquired it has already failed",
        "Later threads park in LockSupport while trying to acquire the lock",
        "This is indefinite blocking caused by a leaked lock, not a circular wait",
        "synchronized blocks avoid this specific footgun because the monitor is released when the block exits",
      ],
      callout:
        "Every successful lock() must reach unlock(), normally by entering try/finally immediately after acquiring the lock.",
    },
    {
      id: "how-to-diagnose",
      title: "How to Diagnose",
      kind: "diagnostics",
      content:
        "A thread dump shows the waiters. Logs and code review usually identify the earlier path that leaked the lock.",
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
        "Look for application threads parked under ReentrantLock, LockSupport, or AbstractQueuedSynchronizer",
        "Check whether the owner thread is absent or already failed",
        "Correlate the stuck period with earlier exception logs from the same protected path",
        "Inspect code for lock.lock() not followed immediately by try/finally",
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
        "Call lock() immediately before a try block",
        "Put all critical-section work inside that try block",
        "Call unlock() in finally",
        "Do not put any code that can throw or return between lock() and try; even logging belongs inside the try block",
        "Keep the critical section small",
        "Use tryLock(timeout) only as damage control; it does not fix a leaked lock",
        "Consider synchronized when you do not need ReentrantLock features such as timed, interruptible, or conditional acquisition",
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
        "A cache or routing-table lookup holds a read lock for normal reads, then tries to acquire the write lock on a miss or refresh path.",
      bullets: [
        "Hot-cache reads may keep working while cold-key or refresh requests hang",
        "CPU is usually low because the stuck thread is parked, not spinning",
        "The hang appears near cache miss, reload, or invalidation code",
        "Thread dumps show a waiter parked in ReentrantReadWriteLock write-lock acquisition",
        "The loader may look suspicious, but the root cause is the lock upgrade protocol",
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
        "ReentrantReadWriteLock allows downgrading from write lock to read lock, but it does not safely support upgrading from read lock to write lock.",
      bullets: [
        "A write lock requires exclusive access",
        "The current thread is still counted as a reader while it holds the read lock",
        "The write lock cannot be acquired while readers exist",
        "The thread cannot release its read lock because it is waiting inside writeLock().lock()",
        "This can block progress even with one application thread",
        "With multiple readers, the protocol becomes even harder to reason about",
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
        "Check whether the same call path already acquired readLock()",
        "Inspect cache miss, refresh, reload, and invalidation paths",
        "Check whether the code re-checks the cache condition after acquiring the write lock",
        "jstack can show the parked writer, but it may not print a Java-level deadlock section because ReentrantReadWriteLock waits through AQS/LockSupport, not intrinsic monitor ownership",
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
        "Keep the write-locked update small",
        "Avoid slow remote loading while holding the write lock unless blocking all readers is acceptable",
        "Do not expect fairness mode, bigger pools, or timeouts to fix a broken upgrade protocol",
        "Consider a higher-level cache abstraction when get-or-load semantics are the real requirement",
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

        String loaded = load(key);

        rw.writeLock().lock();
        try {
            String value = cache.get(key);
            if (value == null) {
                value = loaded;
                cache.put(key, value);
            }
            return value;
        } finally {
            rw.writeLock().unlock();
        }
    }

    private static String load(String key) {
        System.out.println(Thread.currentThread().getName()
                + " loading " + key + " outside the write lock");
        try {
            Thread.sleep(200);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new RuntimeException("load interrupted", e);
        }
        return "loaded-" + key;
    }
}`,
      note:
        "Loading outside the write lock keeps readers moving, but concurrent misses may duplicate the load. The second check prevents duplicate cache updates; a production cache may also coalesce in-flight loads.",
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
    if (job == null) {
        lock.wait();
    }

    String jobToProcess = job;
    job = null;
    process(jobToProcess);
}`,
      highlightedLines: [2, 3, 6],
    },
    {
      id: "prod-symptoms",
      title: "Prod Symptoms",
      kind: "text",
      content:
        "A custom worker handoff uses wait/notify to sleep until work is available. Under concurrent consumers, a thread wakes and proceeds even though another consumer already took the work.",
      bullets: [
        "Failures happen mostly under bursts or multiple waiting consumers",
        "A consumer sees null, empty, or stale state after wakeup",
        "Logs show a notification before the failure, which makes the code look correct",
        "notifyAll makes the bug easier to trigger when one item wakes many waiters",
        "Thread dumps may show waiters, but the real bug is the guarded-block protocol",
      ],
      callout:
        "wait() can return even when this thread should not proceed. Always re-check the condition.",
    },
    {
      id: "run-locally",
      title: "Run Locally",
      kind: "lab",
      badges: [{ label: "Deterministic", tone: "success" }],
      note:
        "This demo waits until both consumers are parked, then publishes one job and calls notifyAll.",
      codeLabel: "WaitWithoutLoopDemo.java",
      code: `import java.util.concurrent.CountDownLatch;

public class WaitWithoutLoopDemo {
    private static final Object lock = new Object();
    private static final CountDownLatch waiting = new CountDownLatch(2);
    private static String job;

    public static void main(String[] args) throws Exception {
        Thread first = new Thread(WaitWithoutLoopDemo::takeBroken, "consumer-1");
        Thread second = new Thread(WaitWithoutLoopDemo::takeBroken, "consumer-2");

        first.start();
        second.start();

        waiting.await();
        synchronized (lock) {
            job = "job";
            System.out.println("producer publishes one job and notifyAll");
            lock.notifyAll();
        }

        first.join();
        second.join();
    }

    private static void takeBroken() {
        try {
            synchronized (lock) {
                if (job == null) {
                    waiting.countDown();
                    lock.wait();
                }

                String value = job;
                job = null;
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
          ],
        },
      ],
      bullets: [
        "Both consumers wait for job to become non-null",
        "The producer publishes one job and calls notifyAll",
        "One consumer consumes the job",
        "The other consumer continues without re-checking and then fails with NullPointerException",
      ],
      secondaryBulletsLabel: "Inspect hints",
      secondaryBullets: [
        "Look for wait() guarded by if instead of while",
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
        "A notification is not a promise that this thread can proceed. It only means the thread may wake up, reacquire the monitor, and check the shared state again.",
      bullets: [
        "notifyAll can wake multiple consumers for one available item",
        "Another consumer can consume the item before this thread resumes",
        "wait() is also allowed to return without the condition becoming true",
        "The condition and wait form one guarded-block protocol",
        "The guard must be while, not if",
      ],
      callout:
        "The correct shape is while (!condition) wait(); then consume the state.",
    },
    {
      id: "how-to-diagnose",
      title: "How to Diagnose",
      kind: "diagnostics",
      content:
        "This is mainly a code-review bug. Use runtime evidence to find the path, then inspect the condition protocol.",
      commands: [
        {
          label: "If stuck",
          commands: ["jps", "jstack <pid>", "jcmd <pid> Thread.print"],
        },
      ],
      bullets: [
        "Look for wait() guarded by if instead of while",
        "Check whether the condition tested before wait is exactly the condition needed to proceed",
        "Check whether notifyAll can wake more threads than there are resources",
        "Correlate null, empty, or stale-state failures with recent notifications",
        "If a dump exists, use it to locate monitor waiters, then review the code around wait()",
      ],
      expectedEvidence:
        "producer publishes one job and notifyAll\nconsumer-* consumed JOB\nException in thread \"consumer-*\" java.lang.NullPointerException",
      expectedEvidenceLabel: "Typical output",
    },
    {
      id: "how-to-fix",
      title: "How to Fix",
      kind: "fix",
      bullets: [
        "Guard wait() with while, not if",
        "Re-check the real condition after every wakeup",
        "Mutate the condition and notify while holding the same monitor",
        "Keep slow processing outside the synchronized block when possible",
        "Do not replace notifyAll with notify as a substitute for the condition loop",
        "Prefer BlockingQueue when the problem is producer/consumer handoff",
      ],
      codeLabel: "WaitWithLoopFixed.java",
      code: `import java.util.concurrent.CountDownLatch;

public class WaitWithLoopFixed {
    private static final Object lock = new Object();
    private static final CountDownLatch waiting = new CountDownLatch(2);
    private static String job;

    public static void main(String[] args) throws Exception {
        Thread first = new Thread(WaitWithLoopFixed::take, "consumer-1");
        Thread second = new Thread(WaitWithLoopFixed::take, "consumer-2");

        first.start();
        second.start();

        waiting.await();
        put("job-1");
        Thread.sleep(300);
        put("job-2");

        first.join();
        second.join();
    }

    private static void put(String value) {
        synchronized (lock) {
            job = value;
            lock.notifyAll();
        }
    }

    private static void take() {
        try {
            String value;
            synchronized (lock) {
                while (job == null) {
                    waiting.countDown();
                    lock.wait();
                }

                value = job;
                job = null;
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

const swallowedInterruptDuringShutdown: ScenarioCardData = {
  id: "swallowed-interrupt-during-shutdown",
  title: "Swallowed Interrupt During Shutdown",
  sectionId: "coordination-primitives",
  subtopicTags: ["Cancellation"],
  difficulty: "Beginner",
  runtimeTags: ["Java"],
  categoryTags: ["Cancellation", "Interrupts"],
  symptomTags: [
    "Shutdown hangs",
    "Worker ignores cancellation",
    "Process still alive",
  ],
  frontStories: [
    {
      id: "code",
      title: "Code",
      kind: "code",
      code: `class Poller implements Runnable {
    private final BlockingQueue<Job> jobs;

    public void run() {
        while (true) {
            try {
                Job job = jobs.take();
                process(job);
            } catch (InterruptedException ignored) {
                // Cancellation signal is lost; the loop waits again.
            }
        }
    }
}`,
      highlightedLines: [5, 7, 9, 10],
    },
    {
      id: "prod-symptoms",
      title: "Prod Symptoms",
      kind: "text",
      content:
        "A deployment or service shutdown interrupts a background worker, but the worker catches the signal and returns to its polling loop.",
      bullets: [
        "Shutdown is requested, but the executor does not terminate",
        "awaitTermination returns false or the process exceeds its shutdown budget",
        "The worker logs an interrupt and then appears again in sleep(), wait(), or BlockingQueue.take()",
        "CPU stays low because the worker is blocked again, not spinning",
        "The issue appears during shutdown or redeploy, while normal processing looks healthy",
      ],
      callout:
        "Interrupt requests cooperative cancellation; it does not forcibly stop a thread. Swallowing the signal lets the task continue.",
    },
    {
      id: "run-locally",
      title: "Run Locally",
      kind: "lab",
      badges: [{ label: "Deterministic", tone: "success" }],
      note:
        "shutdownNow interrupts the sleeping worker. Thread.sleep throws InterruptedException and clears the interrupt status, but the catch block continues the loop and sleeps again.",
      codeLabel: "SwallowedInterruptShutdownDemo.java",
      code: `import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.ThreadFactory;
import java.util.concurrent.TimeUnit;

public class SwallowedInterruptShutdownDemo {
    public static void main(String[] args) throws Exception {
        ExecutorService worker = Executors.newSingleThreadExecutor(named("poller"));

        worker.submit(() -> {
            while (true) {
                try {
                    System.out.println("poller waiting for work");
                    Thread.sleep(10_000);
                } catch (InterruptedException ignored) {
                    System.out.println("poller swallowed interrupt and keeps running");
                }
            }
        });

        Thread.sleep(500);
        System.out.println("shutdownNow sends interrupt");
        worker.shutdownNow();

        boolean terminated = worker.awaitTermination(1, TimeUnit.SECONDS);
        System.out.println("terminated = " + terminated);

        if (!terminated) {
            System.out.println("Bug reproduced. Use Ctrl+C to stop the process.");
        }
    }

    private static ThreadFactory named(String name) {
        return runnable -> new Thread(runnable, name);
    }
}`,
      commands: [
        {
          label: "Run",
          commands: [
            "javac SwallowedInterruptShutdownDemo.java",
            "java SwallowedInterruptShutdownDemo",
          ],
        },
        {
          label: "Inspect while stuck",
          commands: ["jps", "jstack <pid>", "jcmd <pid> Thread.print"],
        },
      ],
      bullets: [
        "The worker enters an interruptible sleep",
        "shutdownNow interrupts the worker",
        "Thread.sleep throws InterruptedException and clears the interrupt status",
        "The catch block ignores the cancellation request",
        "The worker starts another loop iteration and sleeps again",
        "awaitTermination returns false",
        "The JVM remains alive until you stop the process",
      ],
      secondaryBulletsLabel: "What to look for",
      secondaryBullets: [
        "A pool thread still alive after shutdown",
        "A catch block for InterruptedException that only logs, ignores, or continues",
        "Thread dumps showing the worker back in sleep, wait, or BlockingQueue.take after cancellation",
      ],
    },
  ],
  backStories: [
    {
      id: "explanation",
      title: "Explanation",
      kind: "text",
      content:
        "Interrupt is a cooperative signal whose meaning is defined by the task's cancellation contract.",
      bullets: [
        "shutdownNow attempts to interrupt actively executing executor tasks",
        "sleep(), wait(), join(), and interruptible BlockingQueue operations can report interruption with InterruptedException",
        "Throwing InterruptedException clears the thread's interrupted status",
        "If the catch block continues without exiting, propagating, or restoring the signal, cancellation is lost",
        "Restoring the status preserves the signal, but the task must still stop when interruption means cancellation",
        "Not every blocking API is interruptible, so some resources require their own cancellation mechanism",
      ],
      callout:
        "Catching InterruptedException is a cancellation decision, not ordinary error handling.",
    },
    {
      id: "how-to-diagnose",
      title: "How to Diagnose",
      kind: "diagnostics",
      content:
        "Start with the shutdown timeline, then trace the cancellation signal into the worker.",
      commands: [
        {
          label: "If still running",
          commands: ["jps", "jstack <pid>", "jcmd <pid> Thread.print"],
        },
      ],
      bullets: [
        "Confirm that lifecycle code called shutdownNow(), Future.cancel(true), or Thread.interrupt()",
        "Check whether awaitTermination exceeded the shutdown budget",
        "Correlate the interrupt or shutdown log with a worker that later returns to sleep(), wait(), or queue polling",
        "Inspect catch blocks that log or ignore InterruptedException and continue looping",
        "Remember that InterruptedException clears the status, so a later thread dump may show an ordinary waiting thread rather than evidence of the earlier interrupt",
        "Verify whether the blocking operation actually supports interruption",
      ],
      expectedEvidence:
        "shutdownNow sends interrupt\npoller swallowed interrupt and keeps running\nterminated = false\nBug reproduced. Use Ctrl+C to stop the process.",
      expectedEvidenceLabel: "Typical output",
      note:
        "A thread dump shows that the worker is still alive, but logs and code review are needed to prove that an earlier interrupt was swallowed.",
    },
    {
      id: "how-to-fix",
      title: "How to Fix",
      kind: "fix",
      bullets: [
        "Exit the task when interruption means cancellation",
        "Propagate InterruptedException when the caller can decide how to handle cancellation",
        "When propagation is impossible, restore the status with Thread.currentThread().interrupt()",
        "Do not restore the status and then continue an unconditional polling loop",
        "Treat continuing after interruption as an explicit, documented policy",
        "Keep awaitTermination bounded so failed shutdown remains observable",
        "Use the cancellation mechanism appropriate for blocking operations that do not respond to interrupt",
      ],
      codeLabel: "InterruptAwareShutdownFixed.java",
      code: `import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.ThreadFactory;
import java.util.concurrent.TimeUnit;

public class InterruptAwareShutdownFixed {
    public static void main(String[] args) throws Exception {
        ExecutorService worker = Executors.newSingleThreadExecutor(named("poller"));

        worker.submit(() -> {
            try {
                while (!Thread.currentThread().isInterrupted()) {
                    System.out.println("poller waiting for work");
                    Thread.sleep(10_000);
                }
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                System.out.println("poller observed interrupt and stops");
                return;
            }
        });

        Thread.sleep(500);
        System.out.println("shutdownNow sends interrupt");
        worker.shutdownNow();

        boolean terminated = worker.awaitTermination(2, TimeUnit.SECONDS);
        System.out.println("terminated = " + terminated);
    }

    private static ThreadFactory named(String name) {
        return runnable -> new Thread(runnable, name);
    }
}`,
      note:
        "The fixed worker treats interruption as a shutdown signal, restores the interrupted status, and lets the task finish.",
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
      code: `CountDownLatch done = new CountDownLatch(3);

for (Task task : tasks) {
    executor.submit(() -> {
        if (!task.isValid()) {
            return;
        }
        task.prepare();
        done.countDown();
    });
}

done.await();`,
      highlightedLines: [5, 6, 9, 13],
    },
    {
      id: "prod-symptoms",
      title: "Prod Symptoms",
      kind: "text",
      content:
        "A startup or batch coordinator launches several workers and waits for all participants before moving to the next phase. One worker fails or returns before signaling completion.",
      bullets: [
        "Some initialization or partition-complete logs appear",
        "The coordinator never marks the service ready or completes the batch phase",
        "Worker threads may already be gone while the coordinator remains in await()",
        "CPU stays low because the coordinator is parked",
        "Restart may change which worker fails, but does not fix the accounting protocol",
      ],
      callout:
        "A CountDownLatch tracks anonymous signals. It does not know which worker owns a count or whether that worker succeeded.",
    },
    {
      id: "run-locally",
      title: "Run Locally",
      kind: "lab",
      badges: [{ label: "Deterministic", tone: "success" }],
      note:
        "Worker 2 throws before countDown. After all worker threads terminate, the latch still has one missing signal.",
      codeLabel: "CountDownLatchStuckDemo.java",
      code: `import java.util.concurrent.CountDownLatch;

public class CountDownLatchStuckDemo {
    public static void main(String[] args) throws Exception {
        CountDownLatch done = new CountDownLatch(3);
        Thread[] workers = new Thread[3];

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
            workers[i - 1] = worker;
            worker.start();
        }

        for (Thread worker : workers) {
            worker.join();
        }

        System.out.println("remaining count = " + done.getCount());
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
        "The remaining latch count is 1 after all workers terminate",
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
        "CountDownLatch tracks a fixed number of anonymous signals. It does not know which worker owns each count or whether that worker succeeded.",
      bullets: [
        "The latch starts with one count per expected participant",
        "Two workers call countDown(), reducing the demo count from three to one",
        "The failed worker exits without signaling",
        "An untimed await cannot complete while the count remains above zero",
        "Calling await again does not repair or reset the one-shot latch",
        "Putting countDown() in finally is correct when the latch represents terminal worker states, not successful results",
      ],
      callout:
        "Define what one count means: successful completion or reaching a terminal state. CountDownLatch cannot represent both by itself.",
    },
    {
      id: "how-to-diagnose",
      title: "How to Diagnose",
      kind: "diagnostics",
      content:
        "Use the thread dump to find the waiting coordinator, then reconcile the expected participant count with actual task lifecycle events.",
      commands: [
        {
          label: "Commands",
          commands: ["jps", "jstack <pid>", "jcmd <pid> Thread.print"],
        },
      ],
      bullets: [
        "Find the coordinator parked in CountDownLatch.await()",
        "Log or inspect the remaining count with getCount()",
        "Compare the initial count with tasks successfully submitted",
        "Check exception, early-return, rejection, and cancellation-before-start paths",
        "Identify workers that started but never reached a terminal path",
        "Remember that the dump shows the waiter, not which anonymous signal is missing",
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
        "Put countDown() in finally when each started worker owns one terminal-state signal",
        "Report worker success or failure through a separate result channel",
        "Handle rejected or cancelled-before-start tasks because their worker finally block never runs",
        "Use timed await when indefinite blocking would violate the operational budget",
        "Treat timeout as workflow failure, not as successful completion",
        "Prefer futures or completion-oriented executor APIs when results and failures must be aggregated",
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
        "A Semaphore limits concurrent calls to a downstream service. Exceptional paths leak permits, so effective capacity decreases after each failure.",
      bullets: [
        "Throughput falls gradually as failures accumulate",
        "Queueing time grows while fewer calls reach the downstream service",
        "Threads pile up in Semaphore.acquire()",
        "CPU stays low because callers are parked",
        "Restart restores the original capacity",
        "Once every permit is leaked, no new call enters the protected section",
      ],
      callout:
        "Each skipped release reduces this Semaphore's effective capacity until another release occurs or the Semaphore is recreated.",
    },
    {
      id: "run-locally",
      title: "Run Locally",
      kind: "lab",
      badges: [{ label: "Deterministic", tone: "success" }],
      note:
        "The first two workers leak both permits before the remaining workers start.",
      codeLabel: "SemaphorePermitLeakDemo.java",
      code: `import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Semaphore;

public class SemaphorePermitLeakDemo {
    private static final Semaphore gate = new Semaphore(2);

    public static void main(String[] args) throws Exception {
        List<Thread> workers = new ArrayList<>();

        Thread first = failingWorker(1);
        Thread second = failingWorker(2);
        first.start();
        second.start();
        first.join();
        second.join();

        System.out.println("available permits after failures = "
                + gate.availablePermits());

        for (int i = 3; i <= 5; i++) {
            Thread worker = new Thread(() -> doWork(), "worker-" + i);
            workers.add(worker);
            worker.start();
        }

        Thread.sleep(500);
        for (Thread worker : workers) {
            System.out.println(worker.getName() + " state = " + worker.getState());
        }
    }

    private static Thread failingWorker(int workerId) {
        Thread worker = new Thread(() -> {
            try {
                gate.acquire();
                System.out.println("worker " + workerId + " acquired permit");
                throw new RuntimeException("failed before release");
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        }, "worker-" + workerId);
        worker.setUncaughtExceptionHandler((thread, error) ->
                System.out.println(thread.getName() + " failed: " + error));
        return worker;
    }

    private static void doWork() {
        try {
            gate.acquire();
            System.out.println(Thread.currentThread().getName()
                    + " acquired permit");
            sleepQuietly(300);
            gate.release();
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
        "availablePermits() reports zero before later workers start",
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
        "In this code, Semaphore is used as a concurrency counter. Every successful acquire must eventually be balanced by exactly one release.",
      bullets: [
        "acquire() decrements the available permit count",
        "An exception skips release()",
        "Each skipped release reduces this Semaphore's effective capacity",
        "After all permits are lost, later callers wait indefinitely",
        "Semaphore does not track thread ownership or enforce a maximum permit count",
        "Releasing without a successful acquire causes the opposite bug: the concurrency limit grows",
      ],
      callout:
        "A successful acquire creates an accounting obligation: release exactly one permit when the protected attempt ends.",
    },
    {
      id: "how-to-diagnose",
      title: "How to Diagnose",
      kind: "diagnostics",
      content:
        "Use thread dumps to find blocked callers, then use metrics and code review to distinguish a leak from normal saturation.",
      commands: [
        {
          label: "Commands",
          commands: ["jps", "jstack <pid>", "jcmd <pid> Thread.print"],
        },
      ],
      bullets: [
        "Look for callers parked in Semaphore.acquire()",
        "Compare configured capacity, available permits, queued callers, and active protected operations",
        "Check whether permits recover after active operations complete",
        "Correlate permanent capacity loss with exceptions and early returns after acquire()",
        "Inspect interrupted acquire paths and verify that they do not release",
        "Inspect release paths for both missing releases and over-release",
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
        "Release exactly once in finally after a successful acquire",
        "Do not release when acquire() was interrupted or otherwise failed",
        "Keep acquisition and release accounting in one small code scope",
        "Use tryAcquire(timeout) for bounded waiting, not as a fix for permit leaks",
        "Treat timeout as rejected or deferred work, not successful admission",
        "Monitor effective capacity and queued callers",
        "Do not increase permit count, enable fairness, or restart as a substitute for fixing the accounting",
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
        try {
            gate.acquire();
            try {
                System.out.println("worker " + workerId + " acquired permit");

                if (workerId <= 2) {
                    throw new RuntimeException("failed during work");
                }

                sleepQuietly(300);
                System.out.println("worker " + workerId + " completed work");
            } finally {
                gate.release();
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        } catch (RuntimeException error) {
            System.out.println("worker " + workerId + " failed: " + error);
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
        "The inner finally is entered only after acquire() succeeds, so each admitted attempt releases exactly one permit.",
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

for (int i = 0; i < 2; i++) {
    pool.submit(() -> {
        Future<Result> child = pool.submit(() -> loadChild());
        return child.get();
    });
}`,
      highlightedLines: [1, 3, 5, 6],
    },
    {
      id: "prod-symptoms",
      title: "Prod Symptoms",
      kind: "text",
      content:
        "A service uses a fixed thread pool for request or batch work. Under load, some requests stop finishing even though the JVM stays up.",
      bullets: [
        "Active worker count stays at the configured pool size",
        "Executor queue depth grows and does not drain",
        "Completed-task count stops increasing",
        "CPU remains low because workers are waiting",
        "Request latency rises until upstream timeouts fire",
        "Increasing the pool size helps temporarily, but the failure returns at higher concurrency",
      ],
    },
    {
      id: "run-locally",
      title: "Run Locally",
      kind: "lab",
      badges: [{ label: "Deterministic", tone: "success" }],
      note:
        "A barrier ensures both parent tasks occupy the two workers before either submits child work.",
      codeLabel: "FixedPoolStarvationDemo.java",
      code: `import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class FixedPoolStarvationDemo {
    public static void main(String[] args) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(2);
        List<Future<String>> parents = new ArrayList<>();
        CountDownLatch parentsStarted = new CountDownLatch(2);

        for (int i = 1; i <= 2; i++) {
            final int id = i;
            parents.add(pool.submit(() -> {
                System.out.println("parent " + id + " running");
                parentsStarted.countDown();
                parentsStarted.await();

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
        "This is a thread-starvation deadlock. Every worker is occupied by a parent task waiting for child work queued to the same executor.",
      bullets: [
        "The fixed pool has a bounded number of workers",
        "Parent tasks consume all available workers",
        "Each parent submits a child task to the same pool",
        "Child tasks remain queued because no worker is free",
        "Parents cannot complete until their children run",
        "The JVM does not report a Java-level deadlock because there is no monitor ownership cycle",
      ],
      callout:
        "Available CPU does not imply available executor capacity. Blocked tasks still occupy workers.",
    },
    {
      id: "how-to-diagnose",
      title: "How to Diagnose",
      kind: "diagnostics",
      content:
        "Combine thread dumps with executor metrics and task-dependency review.",
      commands: [
        {
          label: "Commands",
          commands: ["jps", "jstack <pid>", "jcmd <pid> Thread.print"],
        },
      ],
      bullets: [
        "Look for most or all pool workers waiting in Future.get(), join(), or invokeAll()",
        "Confirm that those tasks submitted dependent work to the same executor",
        "Check active count, maximum pool size, queue depth, and completed-task count",
        "Correlate parent-start logs with child tasks that were submitted but never started",
        "Remember that a thread dump shows blocked workers but not the queued task graph",
        "Distinguish this from CPU saturation: the pool is full while CPU remains available",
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
        "Do not block a pool task on dependent work submitted to the same bounded pool",
        "Execute child work directly when it belongs to the same unit of work",
        "Prefer asynchronous composition that releases the worker while dependencies are pending",
        "Wait for final results from an external coordinator, not from a worker needed to run those results",
        "Use separate executors only for independent workloads with explicitly planned capacity",
        "Use timeout as damage containment, not as a fix for the dependency cycle",
        "Do not rely on a larger pool or unbounded queue to fix starvation",
      ],
      codeLabel: "FixedPoolStarvationFixed.java",
      code: `import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class FixedPoolStarvationFixed {
    public static void main(String[] args) {
        ExecutorService pool = Executors.newFixedThreadPool(2);
        List<CompletableFuture<String>> results = new ArrayList<>();

        for (int i = 1; i <= 2; i++) {
            final int id = i;
            results.add(CompletableFuture
                    .supplyAsync(() -> loadChild(id), pool)
                    .thenApply(child -> "parent " + id + " got " + child));
        }

        for (CompletableFuture<String> result : results) {
            System.out.println(result.join());
        }

        pool.shutdown();
    }

    private static String loadChild(int id) {
        System.out.println("child " + id + " running");
        return "child-" + id;
    }
}`,
      note:
        "The coordinator thread waits for final results. Pool workers run child work and continuations without blocking on queued work from the same pool.",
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
      code: `ExecutorService orderedExecutor = Executors.newSingleThreadExecutor();

orderedExecutor.submit(() -> {
    Future<String> child = orderedExecutor.submit(() -> "child");
    return child.get();
});`,
      highlightedLines: [1, 4, 5],
    },
    {
      id: "prod-symptoms",
      title: "Prod Symptoms",
      kind: "text",
      content:
        "An ordered worker handles one partition, tenant, account, or event stream. One task queues follow-up work to the same worker and then waits for it.",
      bullets: [
        "One partition or ordered stream stops making progress",
        "Later work for the same executor stays queued",
        "The JVM stays alive and no exception is thrown",
        "The single worker is WAITING in Future.get or CompletableFuture.join",
        "Queue age grows while completed-task count stays flat",
      ],
      callout:
        "The ordering guarantee is the trap: later work cannot run until the current task returns.",
    },
    {
      id: "run-locally",
      title: "Run Locally",
      kind: "lab",
      badges: [{ label: "Deterministic", tone: "success" }],
      note:
        "The only executor thread waits for work that can only run after the current task finishes.",
      codeLabel: "SingleThreadExecutorSelfDeadlockDemo.java",
      code: `import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class SingleThreadExecutorSelfDeadlockDemo {
    public static void main(String[] args) throws Exception {
        ExecutorService orderedExecutor = Executors.newSingleThreadExecutor();

        Future<String> parent = orderedExecutor.submit(() -> {
            System.out.println("parent running on single worker");
            Future<String> child = orderedExecutor.submit(() -> {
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
        "parent starts on the only ordered worker",
        "parent submits child behind itself",
        "parent blocks on child.get before returning the worker",
        "child never runs because it is queued after the blocked parent",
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
        "The executor has exactly one worker. That worker is blocked waiting for a task that is queued behind the current task.",
      bullets: [
        "Single-thread executors run tasks one at a time",
        "The parent task must finish before the child can start",
        "The parent does not finish because it waits for the child",
        "The child cannot start because the parent is still occupying the worker",
        "This is an executor-ordering self-deadlock, not a monitor deadlock",
      ],
      callout:
        "Do not block inside an ordered executor task on later work queued to that same ordered executor.",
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
        "Identify the executor's single worker thread or ordered partition worker",
        "Look for it waiting in FutureTask.get or CompletableFuture.join",
        "Inspect whether that task submitted more work to the same executor before waiting",
        "Check queue length, queue age, and completed-task count if executor metrics are exposed",
        "Search for nested submit/get patterns in code using newSingleThreadExecutor",
        "Remember that a thread dump will not show the queued child task unless the executor exposes queue details",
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
        "Use callbacks or composition from outside the ordered worker instead of blocking inside it",
        "Use a separate executor only when the child work is independent and safe to run elsewhere",
        "Do not switch to a larger pool if single-thread ordering is part of the correctness contract",
        "Use timeouts only to limit damage; they do not remove the dependency cycle",
        "Keep single-thread executors for sequencing, not nested blocking orchestration",
      ],
      codeLabel: "SingleThreadExecutorFixed.java",
      code: `import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class SingleThreadExecutorFixed {
    public static void main(String[] args) throws Exception {
        ExecutorService orderedExecutor = Executors.newSingleThreadExecutor();

        Future<String> parent = orderedExecutor.submit(() -> {
            System.out.println("parent running on single worker");
            String child = childWork();
            return "parent got " + child;
        });

        System.out.println(parent.get());
        orderedExecutor.shutdown();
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
        "A request path uses parallelStream for many HTTP, database, filesystem, or rate-limited calls. Under load, the work finishes in slow waves instead of smooth parallel progress.",
      bullets: [
        "Latency arrives in batches tied to common-pool parallelism",
        "ForkJoin common-pool workers spend time waiting on external work",
        "Unrelated code using parallel streams slows down during the same window",
        "CPU is not maxed because the workers are waiting on external work",
        "Increasing input size produces tail-latency spikes rather than proportional speedup",
      ],
      callout:
        "parallelStream is a poor fit for unbounded blocking work on the shared common pool.",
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
        "ForkJoinPool works best when tasks split CPU work and keep workers available for stealing.",
      bullets: [
        "Blocking calls occupy workers without using CPU",
        "The common pool has limited parallelism",
        "Other parallel streams share that same common pool by default",
        "Blocking inside the pool can reduce effective parallelism for unrelated work",
        "The issue is workload mismatch and shared-capacity exhaustion, not incorrect results",
      ],
      callout:
        "Use explicit concurrency control for blocking work instead of borrowing the shared common pool.",
    },
    {
      id: "how-to-diagnose",
      title: "How to Diagnose",
      kind: "diagnostics",
      content:
        "Measure elapsed time, common-pool occupancy, and downstream wait time while the work is in progress.",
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
        "Correlate with downstream client metrics such as connection-pool waits, timeouts, and rate limits",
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
        "Use a dedicated ExecutorService, async client, or explicit bulkhead for blocking work",
        "Size concurrency from expected blocking latency and downstream capacity, not CPU count alone",
        "Keep parallelStream for bounded CPU work with small, non-blocking operations",
        "Apply timeouts, cancellation, and backpressure around real external calls",
        "Do not globally tune ForkJoinPool.common.parallelism as a local fix for one blocking path",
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
        "A dedicated pool makes blocking capacity explicit. In production, pair it with queue limits and downstream protection.",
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
        "A request path updates small shared state, but it also calls logging, audit, database, filesystem, or HTTP code while holding a monitor.",
      bullets: [
        "Latency rises sharply under concurrency",
        "Many request threads are BLOCKED on the same monitor",
        "Throughput becomes roughly serialized by the slow call",
        "CPU may be low because threads are waiting for the monitor or slow dependency",
        "The service appears stable but cannot keep up",
      ],
      callout:
        "The monitor protects more than shared state; it also wraps a slow wait that does not need mutual exclusion.",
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
        "The synchronized method protects the shared counter, but it also holds the monitor during slow work.",
      bullets: [
        "Only one caller can enter the synchronized method at a time",
        "The thread inside the method waits on the slow dependency while still owning the monitor",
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
        "Correlate lock contention with slow dependency metrics, such as audit sink or database latency",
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
        "Take an immutable snapshot under the lock if the slow call needs protected data",
        "Do not split a lock scope if the check, slow operation, and mutation are one correctness invariant",
        "Use a queue or dedicated writer when the slow side effect must be serialized separately",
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
        "A shared cache, stats map, or per-tenant registry is protected by one global lock. Independent keys still wait behind the same hotspot.",
      bullets: [
        "The code is correct but does not scale with more threads",
        "Throughput plateaus early as concurrency rises",
        "Thread dumps show many callers blocked on the same map lock",
        "Requests for different keys or tenants wait behind each other",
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
        "The global lock protects the map, but it also forces unrelated keys to wait behind each other.",
      bullets: [
        "Workers touching different keys still wait on one monitor",
        "The lock becomes a scalability boundary",
        "The map may be correct while the application is slow",
        "A synchronized wrapper has the same coarse-grained shape for compound operations",
        "Concurrent collections reduce unnecessary waiting for common independent-key access patterns",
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
        "Profile the critical section; expensive work inside the map lock can dominate the update itself",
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
        "Keep compute and merge functions small because they still coordinate updates for affected keys",
        "Use finer-grained locks only when ConcurrentHashMap does not fit the invariant",
        "Keep a global lock only for invariants that truly span the whole map",
      ],
      codeLabel: "ConcurrentHashMapFixed.java",
      code: `import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class ConcurrentHashMapFixed {
    private static final int THREADS = 8;
    private static final int OPERATIONS_PER_THREAD = 10_000;

    private static final ConcurrentHashMap<Integer, Integer> counts =
            new ConcurrentHashMap<>();

    public static void main(String[] args) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(THREADS);
        List<Future<Long>> futures = new ArrayList<>();
        long start = System.nanoTime();

        for (int t = 0; t < THREADS; t++) {
            final int worker = t;
            futures.add(pool.submit(() -> {
                long checksum = 0;
                for (int i = 0; i < OPERATIONS_PER_THREAD; i++) {
                    int key = (worker * OPERATIONS_PER_THREAD + i) % 1_024;
                    counts.merge(key, 1, Integer::sum);
                    checksum ^= busyWork(key);
                }
                return checksum;
            }));
        }

        long checksum = 0;
        for (Future<Long> future : futures) {
            checksum ^= future.get();
        }

        long elapsedMillis = (System.nanoTime() - start) / 1_000_000;
        System.out.println("keys = " + counts.size());
        System.out.println("elapsed ms = " + elapsedMillis);
        System.out.println("checksum = " + checksum);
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
        "A high-volume telemetry counter is correct, but the counter update becomes one of the hottest shared locations in the service.",
      bullets: [
        "The final count is right",
        "Throughput drops as thread count rises",
        "Many threads spend time waiting to update one counter",
        "The issue appears in metrics, request accounting, or per-endpoint telemetry paths",
        "Thread dumps alone may understate the problem because each wait is short but frequent",
      ],
      callout:
        "Correctness is not the issue. A single serialized counter can still be a scalability hotspot.",
    },
    {
      id: "run-locally",
      title: "Run Locally",
      kind: "lab",
      badges: [{ label: "Deterministic", tone: "success" }],
      note:
        "This demo compares a synchronized counter with LongAdder under the same increment load. Treat the timings as a shape, not as a benchmark.",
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
        "The tradeoff is that sum() is a snapshot-style aggregate, which is usually fine for telemetry but not for every correctness invariant",
      ],
      callout:
        "Use the counter type that matches the workload: exact coordination value or scalable metric update.",
    },
    {
      id: "how-to-diagnose",
      title: "How to Diagnose",
      kind: "diagnostics",
      content:
        "This is mostly a performance diagnosis. Compare implementations and measure the hot path.",
      commands: [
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
        "Confirm the counter is telemetry-style before switching to LongAdder",
        "Keep AtomicLong or another exact protocol when reads must coordinate decisions such as limits, ownership, or state transitions",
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
        "Use AtomicLong for lower contention or when a single linearizable value matters",
        "Avoid synchronizing the whole metric path when only the counter is shared",
        "Do not use LongAdder for check-then-act decisions that require an exact current value",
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
        "LongAdder is a strong default for high-volume counters used for metrics and telemetry, not for every counter-shaped invariant.",
    },
  ],
};

export const sections: ScenarioSection[] = [
  {
    id: "visibility-atomicity",
    title: "JMM, Visibility & Atomicity",
    tagline: "Can you spot the race?",
    cards: [
      lostUpdateCounter,
      atomicLongGetThenSetRace,
      checkThenActIdempotencyRace,
      stopFlagWithoutVolatile,
      brokenLazyInitialization,
    ],
  },
  {
    id: "locks-deadlocks",
    title: "Locks, Invariants & Deadlocks",
    tagline: "Can you spot the hang?",
    cards: [
      classicJavaMonitorDeadlock,
      reentrantLockMissingFinally,
      readWriteLockUpgradeTrap,
    ],
  },
  {
    id: "coordination-primitives",
    title: "Coordination, Waiting & Cancellation",
    tagline: "Can you spot the broken wait?",
    cards: [
      waitNotifyWithoutConditionLoop,
      swallowedInterruptDuringShutdown,
      countDownLatchNeverReachesZero,
      semaphorePermitLeak,
    ],
  },
  {
    id: "executors-starvation",
    title: "Executors, Futures & Starvation",
    tagline: "Can you spot why tasks stop progressing?",
    cards: [
      singleThreadExecutorSelfDeadlock,
      fixedThreadPoolStarvation,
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
