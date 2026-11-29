<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# TrialSignpost: rules for contributors and coding agents

TrialSignpost helps patients and caregivers find clinical trials on ClinicalTrials.gov and
understand them. It is a fully static Next.js export: no server, no database, no accounts.

## Non-negotiable product rules

1. **Navigation, not advice.** Never tell a person they are eligible, qualify or are a good fit,
   and never give treatment advice. Only the study team decides eligibility. AI text goes through
   `src/lib/ai/guard.ts`; keep its tests passing and extend them when you add phrasings.
2. **Official text first.** AI output is always shown next to the official registry text and says
   it may contain mistakes (`AiNotice`).
3. **Store nothing by default.** Location, searches, pre-screen answers and AI results stay in
   memory. Saved trials go to IndexedDB only when "Save to this device" is on, and only public
   registry fields. Preferences in localStorage must never contain health data.
4. **No personal data in URLs.** Search links carry condition and filters only (never location or
   exact age). Trial/compare links carry public NCT numbers only.
5. **Minimal AI payloads.** AI requests contain the trial's public text (`buildTrialContext`) and
   only the pre-screen answers the person ticked "Share". Never location, searches or saved trials.
   The "What is sent?" view must show the exact request.
6. **Keys stay encrypted** (`src/lib/crypto/keyStore.ts`) and go only to the chosen provider.
7. **Every network destination is in the CSP** (`render.yaml`) and the README privacy table. Adding
   a host means updating both.
8. **ClinicalTrials.gov requests are simple GETs** with no custom headers (the API rejects CORS
   preflights) and `credentials: "omit"`.
9. **Wording.** Never write "diagnose", "AI doctor", "FDA approved" (except when quoting a trial's
   own text) or "HIPAA compliant". Say "designed to keep your information on your device". Use the
   disclaimer: "Not medical advice. Talk to your doctor before joining a trial. Only the study team
   decides eligibility." Cite NIH/NLM and say "not endorsed by NIH".
10. **Accessible.** WCAG 2.2 AA: keyboard support with visible focus, labelled controls, polite
    announcements for results, colour never alone (status badges always have text), the results
    list is the map's alternative, and all motion is off under `prefers-reduced-motion`.
11. **Design.** Solid colour tokens only (no gradients; CI greps for them). Transform/opacity
    animation only.
12. **Credit.** Keep the header Support and Star on GitHub buttons, the `/support` page and the
    footer line "Developed by Dr. Nilesh Panchal · Open source · MIT".

## Code standards

TypeScript strict with `noUncheckedIndexedAccess`; no `any`, no non-null `!` outside tests,
inline type imports. `npm run lint` (zero warnings), `npm run typecheck`, `npm test`,
`npm run build` and `npm run test:e2e` must pass. Prettier with 100 columns. Comments explain why.
Tests live next to the code as `*.test.ts(x)`. Playwright tests must mock every external host
(`e2e/mocks.ts`); never hit the live API in tests.
