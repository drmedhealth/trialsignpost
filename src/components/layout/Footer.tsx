import { Star } from "lucide-react";
import Link from "next/link";

import { ATTRIBUTION, DISCLAIMER, SITE } from "@/lib/config/site";

import { GithubMark } from "./GithubMark";
import { Logo } from "./Logo";

const LINK =
  "rounded text-sm font-medium text-on-navy/80 underline-offset-4 transition-colors hover:text-sun hover:underline";

export function Footer() {
  return (
    <footer className="no-print panel-navy mt-24">
      <div aria-hidden className="dot-grid absolute inset-0 text-on-navy/[0.07]" />
      <div className="container-page relative space-y-10 py-14">
        <div className="grid gap-10 md:grid-cols-[1.2fr_1fr]">
          <div className="space-y-4">
            <Logo onNavy />
            <p className="max-w-md text-sm leading-relaxed text-on-navy/80">
              Find clinical trials on ClinicalTrials.gov and understand them in plain language. Free
              and open source, designed to keep your information on your device.
            </p>
            <p className="max-w-md rounded-2xl border border-sun/40 bg-on-navy/[0.06] p-4 text-sm leading-relaxed font-semibold text-on-navy">
              {DISCLAIMER}
            </p>
          </div>
          <nav
            aria-label="Footer"
            className="grid grid-cols-2 content-start gap-x-8 gap-y-3 sm:grid-cols-3"
          >
            <a
              href={SITE.repoUrl}
              target="_blank"
              rel="noreferrer"
              className={`${LINK} inline-flex items-center gap-1.5`}
            >
              <GithubMark /> GitHub
            </a>
            <a
              href={SITE.repoUrl}
              target="_blank"
              rel="noreferrer"
              className={`${LINK} inline-flex items-center gap-1.5`}
            >
              <Star aria-hidden className="size-4" /> Star on GitHub
            </a>
            <a href={SITE.newIssueUrl} target="_blank" rel="noreferrer" className={LINK}>
              Report an issue
            </a>
            <Link href="/privacy" className={LINK}>
              Privacy
            </Link>
            <Link href="/terms" className={LINK}>
              Terms
            </Link>
            <Link href="/support" className={LINK}>
              Support
            </Link>
            <Link href="/learn" className={LINK}>
              How trials work
            </Link>
            <Link href="/settings" className={LINK}>
              Settings
            </Link>
          </nav>
        </div>
        <p className="max-w-3xl text-xs leading-relaxed text-on-navy/70">{ATTRIBUTION}</p>
        <p className="border-t border-on-navy/15 pt-6 text-center text-sm text-on-navy/80">
          Developed by <span className="font-bold text-on-navy">{SITE.developer}</span> · Open
          source · MIT
        </p>
      </div>
    </footer>
  );
}
