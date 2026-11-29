"use client";

import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";

import { useMotionOk } from "@/hooks/useMotionOk";
import { useSettingsStore } from "@/stores/settingsStore";

import { StaticConstellation } from "./StaticConstellation";

const HeroScene = dynamic(() => import("./HeroScene"), {
  ssr: false,
  loading: () => <StaticConstellation />,
});

let webglSupport: boolean | null = null;

/** Probes once for WebGL; the result never changes during a session. */
function detectWebGL(): boolean {
  if (webglSupport !== null) return webglSupport;
  try {
    const canvas = document.createElement("canvas");
    webglSupport = Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    webglSupport = false;
  }
  return webglSupport;
}

const noop = () => () => undefined;

/**
 * Decorative hero art. The 3D constellation only loads (and its ~600 kB of three.js is only
 * downloaded) when WebGL works, motion is allowed and the 3D setting is not "off"; otherwise a
 * static SVG of the same picture is shown.
 */
export function HeroVisual() {
  const motionOk = useMotionOk();
  const quality = useSettingsStore((s) => s.sceneQuality);
  const webgl = useSyncExternalStore(noop, detectWebGL, () => false);
  const use3d = motionOk && webgl && quality !== "off";
  return (
    <div aria-hidden="true" className="relative mx-auto aspect-square w-full max-w-[460px]">
      <div className="absolute inset-[12%] rounded-full border border-on-navy/10" />
      <div className="absolute inset-[2%] rounded-full border border-dashed border-on-navy/[0.08]" />
      <div className="absolute inset-0">{use3d ? <HeroScene /> : <StaticConstellation />}</div>
    </div>
  );
}
