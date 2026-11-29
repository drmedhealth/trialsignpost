/**
 * Everything that needs an absolute URL (canonical links, OpenGraph, sitemap, robots) reads
 * `SITE_URL`: the production domain by default, overridable with `NEXT_PUBLIC_SITE_URL`
 * (for example for a staging or pull-request preview site).
 */
export const DEFAULT_SITE_URL = "https://trialsignpost.com";
export const REPO_URL = "https://github.com/drmedhealth/trialsignpost";

const LOCAL_HOST = /^https?:\/\/(?:localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(?::\d+)?(?:\/|$)/i;

/** Resolves the public site URL. A production build never points at localhost. */
export function resolveSiteUrl(envUrl: string | undefined, nodeEnv: string | undefined): string {
  const candidate = envUrl?.trim();
  if (!candidate) return DEFAULT_SITE_URL;
  if (nodeEnv === "production" && LOCAL_HOST.test(candidate)) return DEFAULT_SITE_URL;
  try {
    const url = new URL(candidate);
    if (url.protocol !== "https:" && url.protocol !== "http:") return DEFAULT_SITE_URL;
  } catch {
    return DEFAULT_SITE_URL;
  }
  return candidate.replace(/\/+$/, "");
}

export const SITE_URL = resolveSiteUrl(process.env.NEXT_PUBLIC_SITE_URL, process.env.NODE_ENV);

export const SITE = {
  name: "TrialSignpost",
  title: "TrialSignpost: find and understand clinical trials",
  tagline: "Find clinical trials near you, in plain language.",
  description:
    "Search ClinicalTrials.gov by condition and location, see trials on a map, and understand each one in plain language. Free, open source and designed to keep your information on your device.",
  url: SITE_URL,
  repoUrl: REPO_URL,
  issuesUrl: `${REPO_URL}/issues`,
  newIssueUrl: `${REPO_URL}/issues/new/choose`,
  developer: "Dr. Nilesh Panchal",
  license: "MIT",
} as const;

export const DISCLAIMER =
  "Not medical advice. Talk to your doctor before joining a trial. Only the study team decides eligibility.";

export const ATTRIBUTION =
  "Trial data from ClinicalTrials.gov, a service of the U.S. National Library of Medicine (NLM) at the National Institutes of Health (NIH). TrialSignpost is not affiliated with or endorsed by NIH or NLM.";
