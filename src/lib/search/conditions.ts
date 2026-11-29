/**
 * Bundled condition names: instant local suggestions while the live ClinicalTrials.gov suggest
 * endpoint answers (and the fallback when it can't be reached), plus the home page shortcuts.
 */
export const COMMON_CONDITIONS = [
  "Alzheimer Disease",
  "Amyotrophic Lateral Sclerosis",
  "Anxiety Disorders",
  "Asthma",
  "Atrial Fibrillation",
  "Autism Spectrum Disorder",
  "Breast Cancer",
  "Chronic Kidney Disease",
  "Chronic Obstructive Pulmonary Disease",
  "Colorectal Cancer",
  "Crohn Disease",
  "Cystic Fibrosis",
  "Depression",
  "Diabetes Mellitus, Type 1",
  "Diabetes Mellitus, Type 2",
  "Epilepsy",
  "Fibromyalgia",
  "Glioblastoma",
  "Heart Failure",
  "Hepatitis B",
  "HIV Infections",
  "Hypertension",
  "Leukemia",
  "Long COVID",
  "Lung Cancer",
  "Lupus Erythematosus, Systemic",
  "Lymphoma",
  "Melanoma",
  "Migraine",
  "Multiple Myeloma",
  "Multiple Sclerosis",
  "Obesity",
  "Osteoarthritis",
  "Ovarian Cancer",
  "Pancreatic Cancer",
  "Parkinson Disease",
  "Prostate Cancer",
  "Psoriasis",
  "Rheumatoid Arthritis",
  "Schizophrenia",
  "Sickle Cell Disease",
  "Sleep Apnea",
  "Stroke",
  "Ulcerative Colitis",
] as const;

export function localSuggestions(input: string, limit = 6): string[] {
  const q = input.trim().toLowerCase();
  if (q.length < 2) return [];
  const starts: string[] = [];
  const contains: string[] = [];
  for (const name of COMMON_CONDITIONS) {
    const lower = name.toLowerCase();
    if (lower.startsWith(q)) starts.push(name);
    else if (lower.includes(q)) contains.push(name);
  }
  return [...starts, ...contains].slice(0, limit);
}

/** Merges live and local suggestions, case-insensitively de-duplicated, live first. */
export function mergeSuggestions(live: readonly string[], local: readonly string[], limit = 8) {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const s of [...live, ...local]) {
    const key = s.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(s);
    if (out.length >= limit) break;
  }
  return out;
}

export const FEATURED_CONDITIONS = [
  { label: "Breast cancer", query: "Breast Cancer", tone: "pop" },
  { label: "Type 2 diabetes", query: "Diabetes Mellitus, Type 2", tone: "sun" },
  { label: "Alzheimer's disease", query: "Alzheimer Disease", tone: "blue" },
  { label: "Long COVID", query: "Long COVID", tone: "pop" },
  { label: "Heart failure", query: "Heart Failure", tone: "blue" },
  { label: "Parkinson's disease", query: "Parkinson Disease", tone: "sun" },
  { label: "Depression", query: "Depression", tone: "blue" },
  { label: "Lung cancer", query: "Lung Cancer", tone: "pop" },
] as const;
