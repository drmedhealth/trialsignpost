import { HeartHandshake, Star, TriangleAlert } from "lucide-react";
import type { Metadata } from "next";
import QRCode from "qrcode";

import { GithubMark } from "@/components/layout/GithubMark";
import { PageHero } from "@/components/layout/PageHero";
import { CopyButton } from "@/components/ui/CopyButton";
import { DEFAULT_SITE_URL, SITE } from "@/lib/config/site";
import { SUPPORT, supportLinks } from "@/lib/support";

export const metadata: Metadata = {
  title: "Support the project",
  description:
    "TrialSignpost is free and open source. Donations help cover hosting and development.",
  alternates: { canonical: "/support" },
};

/** QR codes are rendered at build time as plain SVG with solid colours (no network, no JS). */
function qrSvg(value: string): Promise<string> {
  return QRCode.toString(value, {
    type: "svg",
    margin: 2,
    errorCorrectionLevel: "M",
    color: { dark: "#000000", light: "#ffffff" },
  });
}

const CRYPTO = [
  {
    id: "btc",
    name: "Bitcoin (BTC)",
    address: SUPPORT.btc,
    uri: `bitcoin:${SUPPORT.btc}`,
    note: "Native SegWit (bc1) address. Send only BTC on the Bitcoin network.",
  },
  {
    id: "eth",
    name: "Ethereum (ETH)",
    address: SUPPORT.eth,
    uri: `ethereum:${SUPPORT.eth}`,
    note: "Send on Ethereum mainnet only.",
  },
] as const;

export default async function SupportPage() {
  const codes = await Promise.all(CRYPTO.map((c) => qrSvg(c.address)));
  const domain = new URL(DEFAULT_SITE_URL).host;
  return (
    <>
      <PageHero
        eyebrow="Support the project"
        title={
          <>
            Support <span className="text-sun">TrialSignpost</span>
          </>
        }
      >
        TrialSignpost is free and always will be. If it helped you or someone you care for, a
        donation helps cover hosting and development time. Thank you, whatever you decide.
      </PageHero>
      <div className="container-page max-w-4xl space-y-6 pt-10">
        <section aria-labelledby="give-title" className="card-sticker p-6 sm:p-8">
          <h2 id="give-title" className="flex items-center gap-3 text-2xl">
            <span className="grid size-11 place-items-center rounded-2xl bg-pop text-navy">
              <HeartHandshake aria-hidden className="size-5" />
            </span>
            One-off or monthly
          </h2>
          <p className="mt-2 text-muted">Pick whichever is easiest for you.</p>
          <ul className="mt-5 flex flex-wrap gap-3">
            {supportLinks().map((link, i) => (
              <li key={link.id}>
                <a
                  href={link.href}
                  target="_blank"
                  rel="noreferrer"
                  className={`btn ${i === 0 ? "btn-primary" : i === 1 ? "btn-pop" : "btn-sun"}`}
                >
                  {link.label}
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <div
          role="note"
          className="flex gap-3 rounded-2xl border-2 border-warn/40 bg-warn-soft p-4 text-sm text-ink"
        >
          <TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-warn" />
          <p>
            Only send to the addresses shown on the official site ({domain}) or the official GitHub
            repository ({SITE.repoUrl.replace("https://", "")}). Forks may change them.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          {CRYPTO.map((c, i) => (
            <section
              key={c.id}
              aria-labelledby={`${c.id}-title`}
              className="card flex flex-col gap-3 p-6"
            >
              <h2 id={`${c.id}-title`} className="text-lg">
                {c.name}
              </h2>
              <a
                href={c.uri}
                role="img"
                aria-label={`QR code for the ${c.name} address`}
                className="mx-auto block w-48 rounded-xl border-2 border-ink bg-white p-1"
                // Trusted: SVG generated at build time by `qrcode` from a pinned constant.
                dangerouslySetInnerHTML={{ __html: codes[i] ?? "" }}
              />
              <code className="block rounded-lg bg-surface-2 p-2 font-mono text-xs break-all select-all">
                {c.address}
              </code>
              <p className="text-xs text-muted">{c.note}</p>
              <CopyButton
                text={c.address}
                label="Copy address"
                toastText={`${c.name} address copied`}
              />
            </section>
          ))}
        </div>

        <p className="text-muted">
          Other ways to help:{" "}
          <a
            className="link inline-flex items-center gap-1"
            href={SITE.repoUrl}
            target="_blank"
            rel="noreferrer"
          >
            <GithubMark className="size-3.5" /> <Star aria-hidden className="size-3.5" /> star the
            project on GitHub
          </a>
          , report bugs, suggest wording that is easier to read, or contribute code and
          translations.
        </p>
      </div>
    </>
  );
}
