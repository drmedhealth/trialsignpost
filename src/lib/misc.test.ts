import { describe, expect, it } from "vitest";

import { buildLinks, buildNodes } from "@/features/hero/constellation";
import { DEFAULT_SITE_URL, resolveSiteUrl } from "@/lib/config/site";
import { SUPPORT, isConfiguredLink, supportLinks } from "@/lib/support";
import { formatDate } from "@/lib/utils/format";

describe("support links", () => {
  it("pins the donation addresses exactly", () => {
    expect(SUPPORT.btc).toBe("bc1q9zzd3725w54uxh6wuty4cw2ua0myk8m42hr86t");
    expect(SUPPORT.eth).toBe("0xDaE66ac4dB7FF14EE7ceEEBaAa6d5a916fB30E0d");
  });

  it("hides placeholder links", () => {
    expect(isConfiguredLink("https://ko-fi.com/KOFI_USERNAME")).toBe(false);
    expect(
      supportLinks({
        githubSponsors: "https://github.com/sponsors/x",
        kofi: "https://ko-fi.com/KOFI_USERNAME",
        buyMeACoffee: "",
      }),
    ).toHaveLength(1);
  });
});

describe("resolveSiteUrl", () => {
  it("defaults to the production domain", () => {
    expect(DEFAULT_SITE_URL).toBe("https://trialsignpost.com");
    expect(resolveSiteUrl(undefined, "production")).toBe(DEFAULT_SITE_URL);
  });

  it("honours an override but never localhost in production", () => {
    expect(resolveSiteUrl("https://preview.example.org/", "production")).toBe(
      "https://preview.example.org",
    );
    expect(resolveSiteUrl("http://localhost:3202", "production")).toBe(DEFAULT_SITE_URL);
    expect(resolveSiteUrl("http://localhost:3202", "development")).toBe("http://localhost:3202");
    expect(resolveSiteUrl("javascript:alert(1)", "development")).toBe(DEFAULT_SITE_URL);
  });
});

describe("formatDate", () => {
  it("formats registry dates", () => {
    expect(formatDate("2026-11-27")).toBe("Nov 27, 2026");
    expect(formatDate("2026-11")).toBe("Nov 2026");
    expect(formatDate("")).toBe("not stated");
  });
});

describe("hero constellation", () => {
  it("is deterministic and links every node", () => {
    const a = buildNodes(30, 2);
    expect(buildNodes(30, 2)).toEqual(a);
    const linked = new Set(buildLinks(a, 2).flat());
    expect(linked.size).toBe(30);
  });
});
