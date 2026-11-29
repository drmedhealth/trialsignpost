# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [0.1.0] - 2026-11-28

### Added

- Search ClinicalTrials.gov API v2 by condition (with autocomplete), city/ZIP or device location
  (with consent), radius, status, phase, study type, sex and age group; URL-synced filters that
  never include location.
- Results list and MapLibre map (OpenFreeMap tiles) with linked pins, sort by best match, nearest
  site or last update, and "load more" pagination.
- Trial page with official summary, eligibility split into inclusion/exclusion lists, interventions,
  outcomes, sites with distance, published contacts and links to the official record.
- Optional bring-your-own-key AI (Anthropic default, OpenAI, Gemini, OpenRouter): plain-language
  explanation, questions for the study team, 12 output languages and a private pre-screen, with a
  "What is sent?" preview and a guard against eligibility or treatment claims.
- Saved trials (memory by default, optional IndexedDB with one-click delete), compare 2–3 trials,
  printable summary for my doctor.
- "How clinical trials work" explainer, privacy, terms and accessibility, support pages.
- Encrypted key storage, strict CSP, Render blueprint, CI, unit tests and mocked Playwright smoke
  tests.
