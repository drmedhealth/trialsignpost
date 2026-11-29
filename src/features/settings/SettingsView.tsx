"use client";

import {
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  PlugZap,
  Trash2,
} from "lucide-react";
import { useTheme } from "next-themes";
import { useId, useState } from "react";
import { toast } from "sonner";

import { Switch } from "@/components/ui/Switch";
import { useIsClient } from "@/hooks/useIsClient";
import { SaveToDeviceSetting } from "@/features/saved/SavedView";
import { LanguagePicker } from "@/features/ai/LanguagePicker";
import { toErrorInfo } from "@/lib/ai/errors";
import { createProvider } from "@/lib/ai/index";
import { PROVIDER_IDS, type ProviderId } from "@/lib/ai/providerId";
import { PROVIDER_META } from "@/lib/ai/registry";
import { isSecureStorageAvailable, loadApiKey } from "@/lib/crypto/keyStore";
import { cn } from "@/lib/utils/cn";
import { useSavedStore } from "@/stores/savedStore";
import { SETTINGS_STORAGE_KEY, useSettingsStore } from "@/stores/settingsStore";

function ProviderCard({ id }: { id: ProviderId }) {
  const meta = PROVIDER_META[id];
  const active = useSettingsStore((s) => s.activeProvider === id);
  const hasKey = useSettingsStore((s) => Boolean(s.storedKeys[id]));
  const setActive = useSettingsStore((s) => s.setActiveProvider);
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-4 transition-colors",
        active ? "border-primary bg-sky-soft" : "border-line/30 hover:border-primary/40",
      )}
    >
      <input
        type="radio"
        name="provider"
        className="mt-1 size-4 accent-[rgb(var(--c-primary))]"
        checked={active}
        onChange={() => setActive(id)}
      />
      <span className="min-w-0">
        <span className="flex flex-wrap items-center gap-2 font-display font-bold">
          {meta.label}
          {id === "anthropic" ? (
            <span className="rounded-full bg-sun px-2 py-0.5 text-[11px] text-sun-ink">
              Default
            </span>
          ) : null}
          {hasKey ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-ok-soft px-2 py-0.5 text-[11px] text-ok">
              <CheckCircle2 aria-hidden className="size-3" /> Key saved
            </span>
          ) : null}
        </span>
        <span className="mt-0.5 block text-sm text-muted">{meta.note}</span>
      </span>
    </label>
  );
}

function KeyEditor() {
  const keyId = useId();
  const modelId = useId();
  const provider = useSettingsStore((s) => s.activeProvider);
  const meta = PROVIDER_META[provider];
  const model = useSettingsStore((s) => s.providers[provider].model);
  const setModel = useSettingsStore((s) => s.setModel);
  const hasKey = useSettingsStore((s) => Boolean(s.storedKeys[provider]));
  const storeKey = useSettingsStore((s) => s.storeKey);
  const forgetKey = useSettingsStore((s) => s.forgetKey);
  const [key, setKey] = useState("");
  const [show, setShow] = useState(false);
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const isCustom = !meta.modelOptions.some((o) => o.id === model);

  const test = async () => {
    setTesting(true);
    setResult(null);
    try {
      const apiKey = key.trim() || (await loadApiKey(provider));
      const llm = await createProvider({ id: provider, model, apiKey });
      await llm.testConnection();
      setResult({ ok: true, text: `Connected to ${meta.label} with ${model}.` });
    } catch (error) {
      const info = toErrorInfo(error);
      setResult({ ok: false, text: [info.message, info.hint].filter(Boolean).join(" ") });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor={modelId} className="label">
          Model
        </label>
        <select
          id={modelId}
          className="input"
          value={isCustom ? "__custom" : model}
          onChange={(e) => setModel(provider, e.target.value === "__custom" ? "" : e.target.value)}
        >
          {meta.modelOptions.map((o) => (
            <option key={o.id} value={o.id}>
              {o.id} ({o.note})
            </option>
          ))}
          <option value="__custom">Custom model…</option>
        </select>
        {isCustom ? (
          <input
            aria-label="Custom model id"
            className="input mt-2 font-mono text-sm"
            value={model}
            placeholder="model-id"
            onChange={(e) => setModel(provider, e.target.value.trim())}
          />
        ) : null}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!key.trim()) return;
          void storeKey(provider, key).then(() => {
            setKey("");
            toast.success(`${meta.label} key saved (encrypted on this device).`);
          });
        }}
      >
        <label htmlFor={keyId} className="label">
          {meta.label} API key
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <input
              id={keyId}
              type={show ? "text" : "password"}
              className="input pr-11 font-mono text-sm"
              autoComplete="off"
              spellCheck={false}
              placeholder={
                hasKey ? "A key is saved. Paste a new one to replace it." : meta.keyPlaceholder
              }
              value={key}
              onChange={(e) => setKey(e.target.value)}
            />
            <button
              type="button"
              className="absolute top-1/2 right-2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-muted hover:text-ink"
              onClick={() => setShow((v) => !v)}
              aria-label={show ? "Hide key" : "Show key"}
            >
              {show ? (
                <EyeOff aria-hidden className="size-4" />
              ) : (
                <Eye aria-hidden className="size-4" />
              )}
            </button>
          </div>
          <button type="submit" className="btn btn-primary" disabled={!key.trim()}>
            <KeyRound aria-hidden className="size-4" /> Save key
          </button>
        </div>
        <p className="mt-2 text-xs text-muted">
          Get a key at{" "}
          <a
            href={meta.keyUrl}
            target="_blank"
            rel="noreferrer"
            className="link inline-flex items-center gap-0.5"
          >
            {new URL(meta.keyUrl).host} <ExternalLink aria-hidden className="size-3" />
          </a>
          . It is encrypted with a device-only key and sent only to {meta.endpoint}.
        </p>
      </form>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => void test()}
          disabled={testing || (!hasKey && !key.trim()) || !model}
        >
          {testing ? (
            <Loader2 aria-hidden className="size-4 animate-spin" />
          ) : (
            <PlugZap aria-hidden className="size-4" />
          )}{" "}
          Test connection
        </button>
        {hasKey ? (
          <button
            type="button"
            className="btn btn-ghost btn-sm text-danger"
            onClick={() => void forgetKey(provider).then(() => toast("Key removed."))}
          >
            <Trash2 aria-hidden className="size-4" /> Remove key
          </button>
        ) : null}
      </div>
      <p aria-live="polite" className="empty:hidden">
        {result ? (
          <span
            className={cn(
              "block rounded-xl px-3 py-2 text-sm font-semibold",
              result.ok ? "bg-ok-soft text-ok" : "bg-danger-soft text-danger",
            )}
          >
            {result.text}
          </span>
        ) : null}
      </p>
    </div>
  );
}

export function SettingsView() {
  const isClient = useIsClient();
  const secure = !isClient || isSecureStorageAvailable();
  const sceneQuality = useSettingsStore((s) => s.sceneQuality);
  const setSceneQuality = useSettingsStore((s) => s.setSceneQuality);
  const clearAllKeys = useSettingsStore((s) => s.clearAllKeys);
  const clearSaved = useSavedStore((s) => s.clear);
  const { setTheme } = useTheme();

  const wipeEverything = async () => {
    await clearAllKeys();
    await clearSaved();
    useSettingsStore.getState().setSaveToDevice(false);
    await useSavedStore.getState().setPersist(false);
    try {
      localStorage.removeItem(SETTINGS_STORAGE_KEY);
      localStorage.removeItem("theme");
    } catch {
      // storage blocked: nothing stored
    }
    setTheme("system");
    toast.success("Everything TrialSignpost stored on this device has been deleted.");
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 space-y-6">
        <section aria-labelledby="ai-h" className="card space-y-5 p-5 sm:p-7">
          <div>
            <h2 id="ai-h" className="text-2xl">
              AI provider (optional)
            </h2>
            <p className="mt-1 text-muted">
              Bring your own key. Your browser calls the provider directly; there is no
              TrialSignpost server in between. Searching, maps, saving, comparing and printing all
              work without a key.
            </p>
          </div>
          {!secure ? (
            <p className="rounded-xl bg-warn-soft px-4 py-3 text-sm">
              This browser doesn&apos;t offer secure storage (Web Crypto and IndexedDB), so keys
              can&apos;t be saved here.
            </p>
          ) : null}
          <fieldset className="grid gap-3 sm:grid-cols-2">
            <legend className="sr-only">Provider</legend>
            {PROVIDER_IDS.map((id) => (
              <ProviderCard key={id} id={id} />
            ))}
          </fieldset>
          <KeyEditor />
        </section>

        <section aria-labelledby="pref-h" className="card space-y-5 p-5 sm:p-7">
          <h2 id="pref-h" className="text-2xl">
            Preferences
          </h2>
          <div>
            <LanguagePicker />
            <p className="mt-1.5 text-sm text-muted">
              Language for AI explanations. The official text always stays as published.
            </p>
          </div>
          <Switch
            checked={sceneQuality !== "off"}
            onChange={(on) => setSceneQuality(on ? "auto" : "off")}
            label="3D hero animation"
            description="Turned off automatically if your device asks for reduced motion or has no WebGL."
          />
        </section>
      </div>

      <aside className="space-y-6" aria-label="Your data">
        <SaveToDeviceSetting />
        <section aria-labelledby="wipe-h" className="card space-y-3 p-5">
          <h2 id="wipe-h" className="text-lg">
            Delete everything
          </h2>
          <p className="text-sm text-muted">
            Removes every API key (and the device encryption key), saved trials and preferences from
            this browser.
          </p>
          <button
            type="button"
            className="btn btn-outline btn-sm text-danger"
            onClick={() => void wipeEverything()}
          >
            <Trash2 aria-hidden className="size-4" /> Delete all my data
          </button>
        </section>
      </aside>
    </div>
  );
}
