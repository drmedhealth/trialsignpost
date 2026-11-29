/**
 * Last line of defence for AI text. The prompts already forbid eligibility claims and medical
 * advice; this catches the common English phrasings if a model ignores them, and replaces the
 * whole sentence so a claim like "you are eligible" can never be shown.
 */

const FORBIDDEN: readonly RegExp[] = [
  /\byou(?:'re| are| would be| will be| should be| seem to be| appear to be)\s+(?:likely\s+|probably\s+)?(?:eligible|qualified|a (?:good |strong )?(?:fit|match|candidate))\b/i,
  /\byou\s+(?:qualify|meet (?:all|the) (?:criteria|requirements))\b/i,
  /\byou\s+(?:can|could|will be able to|are able to)\s+(?:definitely\s+)?(?:join|enrol|enroll|participate)\b/i,
  /\byou\s+(?:should|must|need to)\s+(?:take|stop|start|change|increase|decrease|switch)\b/i,
  /\b(?:i|we)\s+recommend\s+(?:you\s+)?(?:take|taking|stop|stopping|start|starting)\b/i,
];

export const REMOVED_NOTE =
  "[Removed: this sentence made a claim about eligibility or treatment. Only the study team can decide eligibility, and only your doctor can advise on treatment.]";

export function containsForbiddenClaim(text: string): boolean {
  return FORBIDDEN.some((pattern) => pattern.test(text));
}

/** Replaces each offending sentence in `text` with a neutral note. */
export function guardText(text: string): { text: string; removed: number } {
  if (!containsForbiddenClaim(text)) return { text, removed: 0 };
  let removed = 0;
  const sentences = text.match(/[^.!?]+[.!?]*\s*/g) ?? [text];
  const kept = sentences.map((sentence) => {
    if (!containsForbiddenClaim(sentence)) return sentence;
    removed += 1;
    return `${REMOVED_NOTE} `;
  });
  return { text: kept.join("").trim(), removed };
}

/** Applies `guardText` to every string in a validated AI result. */
export function guardOutput<T>(value: T): { value: T; removed: number } {
  let removed = 0;
  const walk = (node: unknown): unknown => {
    if (typeof node === "string") {
      const result = guardText(node);
      removed += result.removed;
      return result.text;
    }
    if (Array.isArray(node)) return node.map(walk);
    if (node && typeof node === "object") {
      return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, walk(v)]));
    }
    return node;
  };
  return { value: walk(value) as T, removed };
}
