"use client";

import { useEffect, useRef } from "react";

/**
 * Menggerakkan indikator kapsul liquid glass (`::before`) mengikuti elemen aktif
 * di dalam kontainer dengan kompensasi border dan efek peregangan fluida singkat.
 */
export function useLiquidPill<T extends HTMLElement>(
  activeKey: string | number | boolean,
  selector: string = "[aria-pressed='true']",
) {
  const containerRef = useRef<T>(null);
  const lastNodeRef = useRef<T | null>(null);
  const stretchTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      lastNodeRef.current = null;
      return;
    }

    const isFreshNode = lastNodeRef.current !== container;
    if (isFreshNode) {
      lastNodeRef.current = container;
    }

    const update = (animateStretch: boolean) => {
      const target = container.querySelector<HTMLElement>(selector);
      if (!target) {
        container.dataset.liquidReady = "false";
        return;
      }

      const cBox = container.getBoundingClientRect();
      const tBox = target.getBoundingClientRect();
      if (tBox.width === 0 || tBox.height === 0) return;

      const nextX = tBox.left - cBox.left - container.clientLeft;
      const nextY = tBox.top - cBox.top - container.clientTop;
      const wasReady = container.dataset.liquidReady === "true";

      const prevX = Number.parseFloat(
        container.style.getPropertyValue("--liquid-x") || `${nextX}`,
      );
      const prevY = Number.parseFloat(
        container.style.getPropertyValue("--liquid-y") || `${nextY}`,
      );

      container.style.setProperty("--liquid-x", `${nextX}px`);
      container.style.setProperty("--liquid-y", `${nextY}px`);
      container.style.setProperty("--liquid-w", `${tBox.width}px`);
      container.style.setProperty("--liquid-h", `${tBox.height}px`);

      if (!wasReady) {
        container.dataset.liquidInit = "true";
        requestAnimationFrame(() => {
          if (containerRef.current === container) {
            container.dataset.liquidReady = "true";
            delete container.dataset.liquidInit;
          }
        });
        return;
      }

      const moved = Math.hypot(nextX - prevX, nextY - prevY) > 4;
      if (animateStretch && moved) {
        const horizontal = Math.abs(nextX - prevX) >= Math.abs(nextY - prevY);
        container.dataset.liquidStretch = horizontal ? "x" : "y";
        if (stretchTimerRef.current !== null) {
          window.clearTimeout(stretchTimerRef.current);
        }
        stretchTimerRef.current = window.setTimeout(() => {
          if (containerRef.current === container) {
            delete container.dataset.liquidStretch;
          }
        }, 230);
      }
    };

    update(true);

    const observer = new ResizeObserver(() => update(false));
    observer.observe(container);
    const activeEl = container.querySelector<HTMLElement>(selector);
    if (activeEl) observer.observe(activeEl);

    return () => {
      observer.disconnect();
      if (stretchTimerRef.current !== null) {
        window.clearTimeout(stretchTimerRef.current);
      }
    };
  }, [activeKey, selector]);

  return containerRef;
}
