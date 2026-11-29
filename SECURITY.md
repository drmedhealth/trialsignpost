# Security policy

## Reporting a vulnerability

Please report security issues **privately** using GitHub's
[private vulnerability reporting](https://github.com/drmedhealth/trialsignpost/security/advisories/new).
Do not open a public issue. You should get a reply within 7 days.

## Scope and threat model

TrialSignpost is a static website with no backend. The things worth protecting are:

- **API keys** (bring your own key). Keys are encrypted with AES-GCM under a random, non-extractable
  Web Crypto key stored in IndexedDB; only ciphertext is written to `localStorage`. Script running on
  the site's origin could still _use_ the key, so XSS is the main risk: the app renders registry
  text as plain text (never as HTML), and the Content-Security-Policy restricts scripts to the
  site's own origin.
- **What people type** (condition, place, pre-screen answers). These stay in memory, are never
  written to URLs or storage by default, and are sent only to the services listed in the README
  privacy table. AI requests contain only the trial text and answers the person chose to share.
- **Network destinations.** `connect-src` allows only ClinicalTrials.gov, Nominatim, OpenFreeMap and
  the four AI providers. Requests omit cookies; AI requests send no referrer.

Reports we are especially interested in: XSS or HTML injection from registry data or AI output, any
path where location, answers or keys leave the device unexpectedly, CSP bypasses, and supply-chain
issues in dependencies.

## Supported versions

Only the latest release on `main` (deployed at https://trialsignpost.com) receives fixes.
