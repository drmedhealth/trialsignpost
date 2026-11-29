/**
 * App preferences. Persisted in localStorage because none of it is health data: the chosen AI
 * provider and model, the explanation language, the 3D quality and whether saved trials should
 * be written to this device. API keys are never part of this store's persisted state (they live
 * encrypted in `keyStore`).
 */
import { z } from "zod";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import {
  PROVIDER_IDS,
  ProviderConfigSchema,
  ProviderIdSchema,
  type ProviderConfig,
  type ProviderId,
} from "@/lib/ai/providerId";
import { DEFAULT_PROVIDER, defaultProviderConfig } from "@/lib/ai/registry";
import { isLanguageCode, type LanguageCode } from "@/lib/ai/languages";
import {
  clearAllApiKeys,
  isSecureStorageAvailable,
  listStoredProviders,
  loadApiKey,
  removeApiKey,
  saveApiKey,
} from "@/lib/crypto/keyStore";

export const SCENE_QUALITIES = ["auto", "off"] as const;
export type SceneQuality = (typeof SCENE_QUALITIES)[number];

type ProviderConfigs = Record<ProviderId, ProviderConfig>;

function defaultConfigs(): ProviderConfigs {
  return Object.fromEntries(
    PROVIDER_IDS.map((id) => [id, defaultProviderConfig(id)]),
  ) as ProviderConfigs;
}

export const SETTINGS_STORAGE_KEY = "trialsignpost.settings.v1";

const SnapshotSchema = z.object({
  activeProvider: ProviderIdSchema,
  providers: z.partialRecord(ProviderIdSchema, ProviderConfigSchema),
  language: z.string().refine(isLanguageCode),
  sceneQuality: z.enum(SCENE_QUALITIES),
  saveToDevice: z.boolean(),
});
type Snapshot = z.infer<typeof SnapshotSchema>;

export interface SettingsState {
  activeProvider: ProviderId;
  providers: ProviderConfigs;
  language: LanguageCode;
  sceneQuality: SceneQuality;
  /** Off by default. When on, the shortlist is kept in IndexedDB on this device. */
  saveToDevice: boolean;
  /** Which providers have an encrypted key stored (runtime only, never persisted). */
  storedKeys: Partial<Record<ProviderId, true>>;
  keysLoaded: boolean;

  setActiveProvider: (id: ProviderId) => void;
  setModel: (id: ProviderId, model: string) => void;
  resetModel: (id: ProviderId) => void;
  setLanguage: (code: LanguageCode) => void;
  setSceneQuality: (value: SceneQuality) => void;
  setSaveToDevice: (value: boolean) => void;
  refreshStoredKeys: () => void;
  storeKey: (id: ProviderId, key: string) => Promise<void>;
  forgetKey: (id: ProviderId) => Promise<void>;
  clearAllKeys: () => Promise<void>;
}

function readStoredKeys(): Partial<Record<ProviderId, true>> {
  if (!isSecureStorageAvailable()) return {};
  return Object.fromEntries(listStoredProviders().map((id) => [id, true]));
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      activeProvider: DEFAULT_PROVIDER,
      providers: defaultConfigs(),
      language: "en",
      sceneQuality: "auto",
      saveToDevice: false,
      storedKeys: {},
      keysLoaded: false,

      setActiveProvider: (id) => set({ activeProvider: id }),
      setModel: (id, model) =>
        set((state) => ({ providers: { ...state.providers, [id]: { model } } })),
      resetModel: (id) =>
        set((state) => ({ providers: { ...state.providers, [id]: defaultProviderConfig(id) } })),
      setLanguage: (code) => set({ language: code }),
      setSceneQuality: (value) => set({ sceneQuality: value }),
      setSaveToDevice: (value) => set({ saveToDevice: value }),

      refreshStoredKeys: () => set({ storedKeys: readStoredKeys(), keysLoaded: true }),
      storeKey: async (id, key) => {
        await saveApiKey(id, key);
        get().refreshStoredKeys();
      },
      forgetKey: async (id) => {
        await removeApiKey(id);
        get().refreshStoredKeys();
      },
      clearAllKeys: async () => {
        await clearAllApiKeys();
        get().refreshStoredKeys();
      },
    }),
    {
      name: SETTINGS_STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (state): Snapshot => ({
        activeProvider: state.activeProvider,
        providers: state.providers,
        language: state.language,
        sceneQuality: state.sceneQuality,
        saveToDevice: state.saveToDevice,
      }),
      merge: (persisted, current) => {
        const parsed = SnapshotSchema.safeParse(persisted);
        if (!parsed.success) return current;
        return {
          ...current,
          ...parsed.data,
          language: parsed.data.language as LanguageCode,
          providers: { ...current.providers, ...parsed.data.providers },
        };
      },
    },
  ),
);

export function selectIsProviderReady(state: SettingsState): boolean {
  return Boolean(state.storedKeys[state.activeProvider]);
}

/** Runtime config for the active provider, decrypting its key on demand. */
export async function activeProviderConfig() {
  const { activeProvider, providers } = useSettingsStore.getState();
  return {
    id: activeProvider,
    model: providers[activeProvider].model,
    apiKey: await loadApiKey(activeProvider),
  };
}
