/** "2026-11-27" -> "Nov 27, 2026"; "2026-11" -> "Nov 2026"; "" -> "not stated". */
export function formatDate(value: string): string {
  if (!value) return "not stated";
  const parts = value.split("-").map(Number);
  const [year, month, day] = parts;
  if (!year || Number.isNaN(year)) return value;
  const date = new Date(Date.UTC(year, (month ?? 1) - 1, day ?? 1));
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    ...(day ? { day: "numeric" } : {}),
    timeZone: "UTC",
  });
}

export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count.toLocaleString("en-US")} ${count === 1 ? one : many}`;
}
