# Contributing to Thread Traps

Thanks for considering a contribution. Thread Traps is meant to stay practical:
small runnable Java examples, clear production symptoms, diagnosis signals, and
safe fixes.

## Useful Contributions

- New Java/JVM concurrency drill cards
- Corrections to concurrency explanations or fixes
- Better diagnostic evidence, thread dump examples, or runnable commands
- Accessibility, performance, SEO, and UI improvements
- Documentation improvements

## Content Standards

For a new drill, include:

- A focused bug title
- Runtime and category tags
- Realistic production symptoms
- A minimal broken Java example
- A runnable local reproduction when possible
- Diagnosis steps with expected evidence
- A fixed version or safer pattern

Avoid examples that depend on large external systems unless the failure can be
explained and reproduced locally.

## Development

```bash
npm install
npm run dev
```

Build the production app:

```bash
npm run build
```

## Pull Requests

Before opening a pull request:

- Run `npm run build`
- Keep changes scoped to one feature, fix, or content batch
- Include screenshots for UI changes
- Explain why new concurrency content is correct and how it can be verified
