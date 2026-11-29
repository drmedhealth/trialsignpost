"use client";

import { Bookmark, Heart, Menu, Settings, Star, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

import { SITE } from "@/lib/config/site";
import { cn } from "@/lib/utils/cn";
import { useSavedStore } from "@/stores/savedStore";
import { selectIsProviderReady, useSettingsStore } from "@/stores/settingsStore";

import { GithubMark } from "./GithubMark";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";

const NAV = [
  { href: "/search", label: "Find trials" },
  { href: "/learn", label: "How trials work" },
  { href: "/compare", label: "Compare" },
  { href: "/saved", label: "Saved" },
] as const;

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Header() {
  const pathname = usePathname();
  const savedCount = useSavedStore((s) => s.trials.length);
  const ready = useSettingsStore(selectIsProviderReady);
  const keysLoaded = useSettingsStore((s) => s.keysLoaded);
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const menuButton = useRef<HTMLButtonElement>(null);

  // Close the mobile menu on navigation and on Escape.
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      menuButton.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const linkClass = (href: string) =>
    cn(
      "relative rounded-full px-3.5 py-2 text-sm font-semibold transition-colors",
      isActive(pathname, href)
        ? "bg-sky-soft text-primary"
        : "text-muted hover:bg-ink/[0.05] hover:text-ink",
    );

  return (
    <header className="no-print sticky top-0 z-40 border-b border-line/25 bg-canvas/90 backdrop-blur-xl">
      <a
        href="#main"
        className="sr-only z-50 rounded-full bg-primary px-4 py-2 font-bold text-primary-ink focus:not-sr-only focus:absolute focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <div className="container-page flex h-16 items-center gap-2">
        <Link href="/" aria-label="TrialSignpost home" className="mr-2 shrink-0 rounded-xl">
          <Logo compact />
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-0.5 lg:flex">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={linkClass(item.href)}
              aria-current={isActive(pathname, item.href) ? "page" : undefined}
            >
              {item.label}
              {item.href === "/saved" && savedCount > 0 ? (
                <span className="ml-1.5 inline-grid min-w-5 place-items-center rounded-full bg-pop px-1.5 text-[11px] leading-5 font-extrabold text-navy">
                  {savedCount}
                  <span className="sr-only"> saved</span>
                </span>
              ) : null}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1.5">
          <a
            href={SITE.repoUrl}
            target="_blank"
            rel="noreferrer"
            className="btn btn-outline btn-sm hidden md:inline-flex"
          >
            <GithubMark />
            <Star aria-hidden className="size-3.5 fill-sun text-sun-ink" />
            Star on GitHub
            <span className="sr-only">(opens in a new tab)</span>
          </a>
          <Link href="/support" className="btn btn-sun btn-sm hidden sm:inline-flex">
            <Heart aria-hidden className="size-4 fill-pop text-pop" />
            Support
          </Link>
          <Link
            href="/settings"
            className={cn(
              "btn btn-ghost btn-icon relative",
              isActive(pathname, "/settings") && "bg-sky-soft text-primary",
            )}
            aria-label={`Settings${keysLoaded ? (ready ? " (AI key added)" : " (no AI key)") : ""}`}
            title="Settings"
          >
            <Settings aria-hidden className="size-5" />
            {keysLoaded ? (
              <span
                aria-hidden
                className={cn(
                  "absolute top-1.5 right-1.5 size-2.5 rounded-full ring-2 ring-canvas",
                  ready ? "bg-ok" : "bg-line",
                )}
              />
            ) : null}
          </Link>
          <ThemeToggle />
          <button
            ref={menuButton}
            type="button"
            className="btn btn-ghost btn-icon lg:hidden"
            aria-expanded={open}
            aria-controls={menuId}
            aria-label="Menu"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X aria-hidden className="size-5" /> : <Menu aria-hidden className="size-5" />}
          </button>
        </div>
      </div>

      <nav
        id={menuId}
        aria-label="Menu"
        hidden={!open}
        className="border-t border-line/25 bg-surface lg:hidden"
      >
        <ul className="container-page grid gap-1 py-3">
          {NAV.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className={cn(linkClass(item.href), "flex items-center gap-2 py-3")}
                aria-current={isActive(pathname, item.href) ? "page" : undefined}
              >
                {item.href === "/saved" ? <Bookmark aria-hidden className="size-4" /> : null}
                {item.label}
                {item.href === "/saved" && savedCount > 0 ? ` (${savedCount})` : ""}
              </Link>
            </li>
          ))}
          <li className="flex flex-wrap gap-2 px-1 pt-2">
            <Link href="/support" className="btn btn-sun btn-sm">
              <Heart aria-hidden className="size-4 fill-pop text-pop" />
              Support
            </Link>
            <a
              href={SITE.repoUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-outline btn-sm"
            >
              <GithubMark />
              Star on GitHub
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          </li>
        </ul>
      </nav>
    </header>
  );
}
