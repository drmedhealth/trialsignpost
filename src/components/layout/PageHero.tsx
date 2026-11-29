import type { ReactNode } from "react";

/** Title band used by content pages: navy poster block with a dot grid and floating shapes. */
export function PageHero({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="panel-navy">
      <div aria-hidden className="dot-grid absolute inset-0 text-on-navy/[0.08]" />
      <div
        aria-hidden
        className="absolute -top-24 -right-20 size-72 animate-bob-slow rounded-full bg-electric/30"
      />
      <div
        aria-hidden
        className="absolute right-[22%] -bottom-8 hidden size-20 rotate-12 animate-bob rounded-3xl bg-pop/35 sm:block"
      />
      <div className="container-page relative py-14 sm:py-16">
        <p className="inline-flex items-center gap-2 rounded-full bg-on-navy/10 px-3 py-1 text-xs font-bold tracking-[0.14em] text-sun uppercase">
          {eyebrow}
        </p>
        <h1 className="mt-4 max-w-3xl text-4xl text-on-navy sm:text-5xl">{title}</h1>
        {children ? (
          <div className="mt-4 max-w-2xl text-lg leading-relaxed text-on-navy/85">{children}</div>
        ) : null}
      </div>
    </section>
  );
}
