"use client";

import { Languages } from "lucide-react";
import { useId } from "react";

import { LANGUAGES, isLanguageCode } from "@/lib/ai/languages";
import { useSettingsStore } from "@/stores/settingsStore";

export function LanguagePicker() {
  const id = useId();
  const language = useSettingsStore((s) => s.language);
  const setLanguage = useSettingsStore((s) => s.setLanguage);
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <Languages aria-hidden className="size-4 text-primary" />
      <label htmlFor={id} className="text-sm font-semibold">
        Language
      </label>
      <select
        id={id}
        className="input w-auto max-w-[14rem] min-w-0 py-1.5 text-sm"
        value={language}
        onChange={(e) => {
          if (isLanguageCode(e.target.value)) setLanguage(e.target.value);
        }}
      >
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code}>
            {l.label}
            {l.native !== l.label ? ` (${l.native})` : ""}
          </option>
        ))}
      </select>
    </div>
  );
}
