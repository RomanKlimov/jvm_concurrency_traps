# Thread Traps

Thread Traps is an open-source practice site for Java and JVM concurrency
debugging. It teaches common failure shapes through interactive scenario cards:
symptoms, broken code, runnable reproductions, diagnostic evidence, and safer
fixes.

The current drill map covers:

- JMM, visibility, atomicity, and safe publication
- Locks, invariants, deadlocks, and lock discipline
- Coordination primitives, waiting, cancellation, and interrupts
- Executors, futures, pool starvation, and ForkJoinPool pitfalls
- Contention, critical sections, counters, and throughput collapse

## Run Locally

```bash
npm install
npm run dev
```

Then open the local URL printed by Vite.

## Build

```bash
npm run build
```

## Project Structure

- `src/data/scenarios.ts` contains the drill content.
- `src/types/scenario.ts` defines the scenario, section, and story model.
- `src/components/` contains the React UI.

## Contributing

Contributions are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for content
standards and local development notes.

## License

MIT. See [LICENSE](LICENSE).
