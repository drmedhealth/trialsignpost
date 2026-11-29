# Contributing to TrialSignpost

Thank you for helping people find their way to clinical trials. Please read
[AGENTS.md](AGENTS.md) first: it lists the product rules (no eligibility claims, nothing stored by
default, no personal data in URLs, minimal AI payloads) that every change must keep.

## Getting started

```bash
npm ci
npm run dev        # http://localhost:3202
```

Node 22 or newer. No API keys are needed to develop: the app works fully without AI, and tests use
recorded fixtures.

## Before you open a pull request

```bash
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build && npm run test:e2e
```

- Add or update unit tests for new logic (`*.test.ts` next to the code).
- For UI changes, check light and dark themes, 390 px width, keyboard-only use and
  `prefers-reduced-motion`. `e2e/shots/` can take review screenshots
  (`SHOTS_DIR=… npx playwright test -c e2e/shots` against a running server).
- Never commit API keys, real patient data or real contact details in fixtures.
- New network destinations need a CSP update in `render.yaml` and the README privacy table.
- Use [Conventional Commits](https://www.conventionalcommits.org/) for commit messages.

## Good first contributions

- Plain-language improvements to the "How clinical trials work" page.
- Translations of the interface (AI output already supports 12 languages).
- More eligibility formats in `src/lib/ctgov/eligibility.ts` (add a test with the raw text).
- Accessibility fixes.

## Code of conduct

Be kind and assume good intent. Harassment or discrimination is not tolerated. Report problems
privately to the maintainer via GitHub.
