# Thread Traps

Thread Traps is a single-page React MVP for learning JVM concurrency pitfalls
through fixed-height, interactive story cards.

## Run Locally

```bash
npm install
npm run dev
```

Then open the local URL printed by Vite.

This workspace currently has an older default Node.js. In this Codex desktop
environment, these commands were run with the bundled Node path first:

```bash
PATH=/Users/romanklimov/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH npm run dev
```

## What Is Included

- React + TypeScript + Tailwind CSS
- Framer Motion 3D card flip and story transitions
- Data-driven scenario model in `src/data/scenarios.ts`
- One implemented scenario: Classic Java Monitor Deadlock
- Copyable syntax-highlighted Java code with dangerous line highlights
- Desktop-first responsive layout with mobile fallback

## Structure

- `src/types/scenario.ts` defines the reusable scenario and story types.
- `src/data/scenarios.ts` contains local scenario content.
- `src/components/ScenarioCard.tsx` owns card-side state and keyboard navigation.
- `src/components/CardFace.tsx` composes story tabs, content, and controls.
- `src/components/CodePanel.tsx` handles highlighting and one-click copy.
