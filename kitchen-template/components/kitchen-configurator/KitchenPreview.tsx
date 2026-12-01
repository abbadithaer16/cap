"use client";

/**
 * Small 3D preview for a landing page. It renders `poster` first and only
 * loads three.js after the page is idle (or on the first interaction), so
 * the 3D never competes with the first load. On reduced motion, Save-Data,
 * slow connections, weak devices or without WebGL the poster simply stays.
 */
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";

import { hasWebGL, isLowPowerDevice, isMobileDevice, prefersReducedMotion } from "./device";
import type { KitchenConfiguratorConfig } from "./types";

const KitchenCanvas = dynamic(() => import("./KitchenCanvas"), { ssr: false, loading: () => null });

export interface KitchenPreviewProps {
  config: KitchenConfiguratorConfig;
  poster: ReactNode;
  /** Shown over the poster while the photo is visible. */
  posterLabel?: ReactNode;
  /** Shown once the 3D view is live (e.g. a drag hint and a link). */
  liveLabel?: ReactNode;
  /** Extra delay after the page becomes idle, ms. */
  delay?: number;
  className?: string;
}

type IdleWindow = Window & {
  requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  cancelIdleCallback?: (id: number) => void;
};

export function KitchenPreview({ config, poster, posterLabel, liveLabel, delay = 2500, className = "" }: KitchenPreviewProps) {
  const [load, setLoad] = useState(false);
  const [ready, setReady] = useState(false);
  const [mobile, setMobile] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion() || isLowPowerDevice()) return;
    const w = window as IdleWindow;
    let done = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let idleId: number | undefined;

    const start = () => {
      if (done) return;
      done = true;
      cleanup();
      if (!hasWebGL()) return;
      setMobile(isMobileDevice());
      setLoad(true);
    };
    const onIdle = () => {
      timer = setTimeout(start, delay);
    };
    const onLoad = () => {
      if (w.requestIdleCallback) idleId = w.requestIdleCallback(onIdle, { timeout: 4000 });
      else timer = setTimeout(onIdle, 1500);
    };
    const events = ["pointerdown", "keydown", "touchstart"] as const;
    function cleanup() {
      window.removeEventListener("load", onLoad);
      for (const e of events) window.removeEventListener(e, start);
    }

    for (const e of events) window.addEventListener(e, start, { passive: true, once: true });
    if (document.readyState === "complete") onLoad();
    else window.addEventListener("load", onLoad, { once: true });

    return () => {
      done = true;
      cleanup();
      if (timer) clearTimeout(timer);
      if (idleId !== undefined) w.cancelIdleCallback?.(idleId);
    };
  }, [delay]);

  return (
    <div className={`relative overflow-hidden ${className}`}>
      <div className={`absolute inset-0 transition-opacity duration-700 ${ready ? "opacity-0" : "opacity-100"}`}>{poster}</div>
      {load && (
        <div className={`absolute inset-0 transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}>
          <KitchenCanvas
            state={config.previewState}
            config={config}
            mode="preview"
            mobile={mobile}
            quality={mobile ? "low" : "high"}
            onReady={() => setReady(true)}
          />
        </div>
      )}
      {ready ? liveLabel : posterLabel}
    </div>
  );
}
