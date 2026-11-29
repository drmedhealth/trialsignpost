"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { toErrorInfo, type ErrorInfo } from "@/lib/ai/errors";
import { createProvider } from "@/lib/ai/index";
import type { LLMProvider } from "@/lib/ai/types";
import { activeProviderConfig } from "@/stores/settingsStore";

export type AiTaskState<T> =
  | { status: "idle" }
  | { status: "running" }
  | { status: "done"; value: T; removed: number }
  | { status: "error"; error: ErrorInfo };

/**
 * Runs one AI request with the person's own provider. Results live in component state only:
 * they are never stored, and they disappear when the page is left.
 */
export function useAiTask<T>(
  run: (provider: LLMProvider, signal: AbortSignal) => Promise<{ value: T; removed: number }>,
) {
  const [state, setState] = useState<AiTaskState<T>>({ status: "idle" });
  const controller = useRef<AbortController | null>(null);
  const runRef = useRef(run);
  useEffect(() => {
    runRef.current = run;
  }, [run]);
  useEffect(() => () => controller.current?.abort(), []);

  const start = useCallback(async () => {
    controller.current?.abort();
    const abort = new AbortController();
    controller.current = abort;
    setState({ status: "running" });
    try {
      const provider = await createProvider(await activeProviderConfig());
      const result = await runRef.current(provider, abort.signal);
      if (!abort.signal.aborted) setState({ status: "done", ...result });
    } catch (error) {
      if (abort.signal.aborted) return;
      setState({ status: "error", error: toErrorInfo(error) });
    }
  }, []);

  const cancel = useCallback(() => {
    controller.current?.abort();
    setState({ status: "idle" });
  }, []);

  return { state, start, cancel };
}
