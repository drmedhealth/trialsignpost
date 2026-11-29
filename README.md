# TrialSignpost

**Find clinical trials near you, and understand them in plain language.**

TrialSignpost helps patients and caregivers search [ClinicalTrials.gov](https://clinicaltrials.gov),
see studies on a map, and read each one in plain language. It is free, open source (MIT) and
designed to keep your information on your device: there is no server, no database, no account and
no tracking.

> Not medical advice. Talk to your doctor before joining a trial. Only the study team decides
> eligibility.

Live site: <https://trialsignpost.com> · Sibling project of [SignpostCare](https://signpostcare.com).

## Features

- **Search** by condition (with autocomplete), city/ZIP or "use my location" (asked with consent),
  distance radius, recruitment status, CT.gov age group, sex, phase and study type.
- **Results as a list and a map** (MapLibre GL + OpenStreetMap data via OpenFreeMap), sorted by best
  match, nearest site or most recently updated. Pins and cards are linked; the list is the
  accessible alternative to the map.
- **Shareable search links** that contain the condition and filters only, never your location or age.
- **Trial page**: official summary, conditions, what is tested, phase, status, key facts, every
  site with distance, contacts as published, the official eligibility text split into inclusion
  and exclusion lists, and links to the official record.
- **Optional AI (bring your own key)**: plain-language explanation of the summary and who can join
  (about a 6th to 8th grade reading level), a "questions to ask the study team" checklist, 12 output
  languages, and a private pre-screen that highlights which criteria _might_ match.
- **Saved trials** (in memory by default; optionally kept on this device in IndexedDB, with
  one-click delete), **compare 2–3 trials** side by side, and a printable **summary for my doctor**.
- **How clinical trials work**: phases, informed consent, placebo, randomisation, your rights and
  questions to ask.
- Light and dark themes, a 3D hero (React Three Fiber) with a 2D fallback, and tasteful motion
  that is fully switched off under `prefers-reduced-motion`.

## How it works

```
Browser ──► clinicaltrials.gov/api/v2         search + study records (public data)
        ──► nominatim.openstreetmap.org       one lookup per search for a typed city/ZIP
        ──► tiles.openfreemap.org             map style, tiles, fonts
        ──► your AI provider (optional)       trial text + answers you chose to share
```

TrialSignpost is a Next.js 16 static export. Every page is plain HTML/JS served from a static host;
all data is fetched in the browser.

### ClinicalTrials.gov API v2 (verified live, November 2026, API 2.0.5)

| Use            | Request                                                                                                                                                                                                                                                                                                                                                 |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Search         | `GET https://clinicaltrials.gov/api/v2/studies?query.cond=…&query.term=…&filter.overallStatus=RECRUITING,NOT_YET_RECRUITING&filter.geo=distance(41.88,-87.63,50mi)&filter.advanced=AREA[Phase](PHASE2 OR PHASE3) AND AREA[StudyType]INTERVENTIONAL AND AREA[Sex](FEMALE OR ALL) AND AREA[StdAge]ADULT&fields=…&pageSize=20&countTotal=true&pageToken=…` |
| Sort by update | `sort=LastUpdatePostDate:desc` (also `@relevance`). There is **no server-side distance sort**, so "nearest first" is computed on the device from each site's `geoPoint` over the loaded page (60 results).                                                                                                                                              |
| Study          | `GET /api/v2/studies/NCT05390892` (404 with a text body when unknown)                                                                                                                                                                                                                                                                                   |
| Stats          | `GET /api/v2/stats/size` → `totalStudies`                                                                                                                                                                                                                                                                                                               |
| Autocomplete   | `GET /api/int/suggest?input=diab&dictionary=Condition`: the endpoint the ClinicalTrials.gov website uses. It is **not part of the documented API**, so the app merges it with a bundled list and falls back to that list if it fails.                                                                                                                   |

Notes from testing the live API:

- **CORS**: simple `GET` requests get `Access-Control-Allow-Origin: *`, but `OPTIONS` preflights are
  rejected with **403**. The client therefore sends no custom headers (no `Content-Type`, no
  `Authorization`), so no preflight is ever triggered.
- The API sets an `ncbi_sid` cookie; requests use `credentials: "omit"` so it is never stored.
- `pageSize` max is 1000 (`0` means the default of 10). `query.cond` is single-valued.
- Rate limit: ClinicalTrials.gov asks clients to stay around **50 requests per minute per IP**.
  TrialSignpost caches responses in memory for the tab and debounces autocomplete (250 ms) with
  aborts, which keeps normal use far below that.
- Locations can number in the hundreds per study; search requests use the `fields` parameter to
  fetch only what result cards and the map need.

Recorded responses live in `src/lib/ctgov/fixtures/` (contact details and investigator names
replaced with placeholders) and drive the unit tests and Playwright smoke tests.

## Privacy model

- **Nothing about your health or searches is stored by default.** Location, searches, pre-screen
  answers and AI results live in memory and disappear when you close the tab.
- **Location**: a typed city/ZIP is geocoded once per search; "use my location" coordinates are
  rounded to ~1 km immediately. Either way the position is sent to ClinicalTrials.gov only as a
  coarse `filter.geo` and is **never** put in URLs, storage or AI requests.
- **Saved trials** are in memory unless you turn on _Save to this device_ (IndexedDB, public trial
  fields only). Turning it off or _Delete all saved trials_ wipes it.
- **AI** requests contain the trial's public text and, for the pre-screen, only the answers you tick
  "Share with AI". Each panel has a _What is sent?_ view showing the exact request.
- **Preferences** (provider, model, language, 3D on/off, theme) are in `localStorage` and contain no
  health data. _Settings → Delete all my data_ removes everything.
- A strict **Content-Security-Policy** (`render.yaml`) limits `connect-src` to the hosts above.

## Bring your own key (optional)

| Provider            | Default model               | Notes                                                                                              |
| ------------------- | --------------------------- | -------------------------------------------------------------------------------------------------- |
| Anthropic (default) | `claude-opus-5-5`           | Official `@anthropic-ai/sdk`, browser-direct, structured JSON output, server-side refusal fallback |
| OpenAI              | `gpt-5.5`                   | Chat Completions with strict JSON schema                                                           |
| Google Gemini       | `gemini-3.8-flash`          | `responseJsonSchema`                                                                               |
| OpenRouter          | `anthropic/claude-opus-5.5` | One key, many models                                                                               |

- Keys are **AES-GCM encrypted** with a random, **non-extractable** Web Crypto key kept in IndexedDB;
  only ciphertext is in `localStorage`. Keys go straight from the browser to the provider.
- Every reply is validated with zod (one automatic repair attempt), then passed through a claim
  guard that removes sentences saying the reader is eligible or telling them to change treatment.
- AI output is always shown next to the official text and labelled "may contain mistakes".

## Data attribution

Trial data from [ClinicalTrials.gov](https://clinicaltrials.gov), a service of the U.S. National
Library of Medicine (NLM) at the National Institutes of Health (NIH). TrialSignpost is not
affiliated with or endorsed by NIH or NLM. Map data © OpenStreetMap contributors (ODbL), tiles by
[OpenFreeMap](https://openfreemap.org), geocoding by [Nominatim](https://nominatim.org).

## Develop

```bash
npm ci
npm run dev          # http://localhost:3202
npm run lint         # ESLint, zero warnings
npm run typecheck
npm test             # Vitest + Testing Library
npm run build        # static export to ./out
npm run test:e2e     # Playwright smoke tests against ./out, every API mocked
```

Requires Node 22+. `predev`/`prebuild` copy MapLibre's web worker into `public/vendor/` so the map
loads it from the site's own origin (`worker-src 'self'`).

Project layout:

| Path                             | What                                                                                    |
| -------------------------------- | --------------------------------------------------------------------------------------- |
| `src/lib/ctgov/`                 | API client, param builder, zod schemas, parser, eligibility splitter, ranking, fixtures |
| `src/lib/ai/`                    | BYOK providers, prompts, output schemas, claim guard, "what is sent" context            |
| `src/lib/geo/`                   | Haversine distance, geocoding, pin fan-out                                              |
| `src/lib/crypto/`, `src/lib/db/` | Encrypted key store, IndexedDB wrapper                                                  |
| `src/features/`                  | Search, trial, AI panels, compare, saved, doctor summary, settings, hero                |
| `src/app/`                       | Routes (static export)                                                                  |
| `e2e/`                           | Playwright smoke tests and network mocks; `e2e/shots/` takes review screenshots         |

## Deploy to Render

`render.yaml` is a Render Blueprint for a free Static Site: build `npm ci && npm run build`, publish
`./out`, clean-URL rewrites, security headers (CSP, HSTS, Permissions-Policy with
`geolocation=(self)`) and long caching for hashed assets.

1. Push the repository to GitHub and choose **New → Blueprint** on Render.
2. Set `NEXT_PUBLIC_SITE_URL` if you deploy somewhere other than `https://trialsignpost.com`.
3. Add the custom domain and point DNS at Render (apex `A`/`ALIAS`, `www` `CNAME`).

## Support

TrialSignpost is free. If it helped you, consider [supporting the project](https://trialsignpost.com/support)
or starring the repository. Developed by **Dr. Nilesh Panchal** · Open source · MIT.
