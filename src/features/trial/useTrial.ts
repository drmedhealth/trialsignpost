"use client";

import { useEffect, useState } from "react";

import { CtgovError, getTrial } from "@/lib/ctgov/client";
import { isNctId } from "@/lib/ctgov/parse";
import type { TrialDetail } from "@/lib/ctgov/types";

export type TrialState =
  | { status: "loading" }
  | { status: "ready"; trial: TrialDetail }
  | { status: "error"; message: string; notFound: boolean };

export function useTrial(id: string | null): TrialState {
  const valid = isNctId(id);
  const [state, setState] = useState<{ id: string | null; value: TrialState }>({
    id: null,
    value: { status: "loading" },
  });

  useEffect(() => {
    if (!valid || !id) return;
    const controller = new AbortController();
    getTrial(id, { signal: controller.signal })
      .then((trial) => setState({ id, value: { status: "ready", trial } }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          id,
          value: {
            status: "error",
            notFound: error instanceof CtgovError && error.kind === "not_found",
            message: error instanceof Error ? error.message : "Couldn't load this study.",
          },
        });
      });
    return () => controller.abort();
  }, [id, valid]);

  if (!valid) {
    return {
      status: "error",
      notFound: true,
      message: "That doesn't look like an NCT number (NCT followed by 8 digits).",
    };
  }
  return state.id === id ? state.value : { status: "loading" };
}
