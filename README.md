# Thread Traps

Thread Traps is a single-page React MVP for practicing JVM concurrency
diagnosis through fixed-height, interactive drill cards.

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
- Data-driven section and card model in `src/data/scenarios.ts`
- Five top-level concurrency sections with sidebar navigation
- Per-section horizontal card rail and subtopic filtering
- One implemented scenario: Classic Java Monitor Deadlock
- Placeholder drill cards for testing navigation architecture
- Copyable syntax-highlighted code with dangerous line highlights
- Desktop-first responsive layout with mobile fallback

## Structure

- `src/types/scenario.ts` defines reusable section, card, and story types.
- `src/data/scenarios.ts` contains local section and card content.
- `src/components/AppShell.tsx` owns the responsive page shell.
- `src/components/SidebarSections.tsx` renders desktop section navigation.
- `src/components/CardRail.tsx` renders card navigation for the active section.
- `src/components/ScenarioWorkspace.tsx` composes subtopic filters, rail, and card.
- `src/components/ScenarioCard.tsx` owns card-side state and keyboard navigation.
- `src/components/CardFace.tsx` composes story tabs, content, and controls.
- `src/components/CodePanel.tsx` handles highlighting and one-click copy.
