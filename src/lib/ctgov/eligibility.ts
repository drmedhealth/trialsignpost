/**
 * Splits the free-text `eligibilityCriteria` field into inclusion and exclusion lists.
 *
 * The field is loosely formatted Markdown typed by thousands of different study teams: headings
 * vary ("Inclusion Criteria:", "Key Inclusion Criteria", "**Exclusion criteria**"), bullets mix
 * `*`, `-`, `•` and numbers, numbers are often escaped (`1\.`) and long items wrap onto indented
 * continuation lines. The parser is deliberately forgiving: anything it cannot place is kept in
 * an "other" section, so no official text is ever dropped.
 */

export type CriteriaKind = "inclusion" | "exclusion" | "other";

export interface Criterion {
  /** Stable reference such as "I3" or "E1" (used to link AI notes back to the official text). */
  id: string;
  text: string;
  /** 0 for top-level items, 1 for sub-items. */
  depth: 0 | 1;
}

export interface CriteriaSection {
  kind: CriteriaKind;
  heading: string;
  items: Criterion[];
}

const HEADING =
  /^\s*(?:[#>*_\s]*)(?:key\s+|main\s+|general\s+)?(inclusion|exclusion)\s+criteri(?:a|on)\b([^:]*):?[*_\s]*$/i;
const BULLET = /^(\s*)([*\-•+])\s+(.*)$/;
const NUMBERED = /^(\s*)(?:\(?(\d{1,3}|[a-z]|[ivx]{1,4})[.)])\s+(.*)$/i;
const SUBHEADING = /^[^*\-•+\d].{2,120}:\s*$/;

/** Removes Markdown escapes and entities the registry stores literally. */
export function unescapeRegistryText(raw: string): string {
  return raw
    .replace(/\r\n?/g, "\n")
    .replace(/\\([\\`*_{}[\]()#+\-.!<>|~=^])/g, "$1")
    .replace(/&gt;/g, ">")
    .replace(/&lt;/g, "<")
    .replace(/&amp;/g, "&")
    .replace(/ /g, " ");
}

function clean(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

/** Strips a leading number after a bullet: "* 1. Able to consent" -> "Able to consent". */
function stripInnerNumber(text: string): string {
  return text.replace(/^(?:\(?\d{1,3}[.)])\s+/, "");
}

export function splitEligibility(raw: string): CriteriaSection[] {
  const text = unescapeRegistryText(raw ?? "").trim();
  if (!text) return [];

  const sections: CriteriaSection[] = [];
  let current: CriteriaSection = { kind: "other", heading: "", items: [] };
  // `as` keeps TS from narrowing to `null`: `last` is reassigned inside the helpers below.
  let last = null as Criterion | null;
  const counters: Record<CriteriaKind, number> = { inclusion: 0, exclusion: 0, other: 0 };
  const prefix: Record<CriteriaKind, string> = { inclusion: "I", exclusion: "E", other: "O" };

  const push = (kind: CriteriaKind, body: string, depth: 0 | 1) => {
    const cleaned = clean(body);
    if (!cleaned) return;
    counters[kind] += 1;
    last = { id: `${prefix[kind]}${counters[kind]}`, text: cleaned, depth };
    current.items.push(last);
  };

  const startSection = (kind: CriteriaKind, heading: string) => {
    if (current.items.length > 0 || current.heading) sections.push(current);
    current = { kind, heading, items: [] };
    last = null;
  };

  for (const line of text.split("\n")) {
    if (!line.trim()) continue;

    const heading = HEADING.exec(line);
    if (heading?.[1]) {
      const kind = heading[1].toLowerCase() === "inclusion" ? "inclusion" : "exclusion";
      startSection(kind, clean(line.replace(/[#>*_]/g, "")).replace(/:$/, ""));
      continue;
    }

    const bullet = BULLET.exec(line);
    if (bullet) {
      const indent = bullet[1]?.length ?? 0;
      push(current.kind, stripInnerNumber(bullet[3] ?? ""), indent >= 2 && last ? 1 : 0);
      continue;
    }

    const numbered = NUMBERED.exec(line);
    if (numbered) {
      const indent = numbered[1]?.length ?? 0;
      const marker = numbered[2] ?? "";
      // Letters and roman numerals under a numbered item are sub-items; deep indents too.
      const nested = (/^[a-z]+$/i.test(marker) && last !== null) || indent >= 4;
      push(current.kind, numbered[3] ?? "", nested ? 1 : 0);
      continue;
    }

    if (SUBHEADING.test(line.trim()) && current.kind !== "other") {
      push(current.kind, line, 0);
      continue;
    }

    // Wrapped continuation of the previous item, or free prose.
    const previous: Criterion | null = last;
    if (previous && /^\s{2,}/.test(line)) {
      previous.text = clean(`${previous.text} ${line}`);
    } else {
      push(current.kind, line, 0);
    }
  }
  sections.push(current);

  return sections.filter((s) => s.items.length > 0);
}

/** All criteria in reading order, with their section kind. */
export function flattenCriteria(sections: readonly CriteriaSection[]) {
  return sections.flatMap((s) => s.items.map((item) => ({ ...item, kind: s.kind })));
}
