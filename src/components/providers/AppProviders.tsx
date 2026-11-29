"use client";

import { MotionConfig } from "framer-motion";
import { ThemeProvider, useTheme } from "next-themes";
import { useEffect, type ReactNode } from "react";
import { Toaster } from "sonner";

import { useSavedStore } from "@/stores/savedStore";
import { useSettingsStore } from "@/stores/settingsStore";

function ThemedToaster() {
  const { resolvedTheme } = useTheme();
  return (
    <Toaster
      theme={resolvedTheme === "dark" ? "dark" : "light"}
      position="bottom-center"
      closeButton
      toastOptions={{ className: "font-sans" }}
    />
  );
}

/** Loads preferences, key status and (only if opted in) saved trials once on the client. */
function ClientBootstrap() {
  useEffect(() => {
    void Promise.resolve(useSettingsStore.persist.rehydrate()).then(() => {
      const { saveToDevice } = useSettingsStore.getState();
      void useSavedStore.getState().hydrate(saveToDevice);
    });
    useSettingsStore.getState().refreshStoredKeys();
  }, []);
  return null;
}

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <MotionConfig reducedMotion="user">
        <ClientBootstrap />
        {children}
        <ThemedToaster />
      </MotionConfig>
    </ThemeProvider>
  );
}
