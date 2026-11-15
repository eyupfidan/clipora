"use client";

import { useLayoutEffect, type RefObject } from "react";

export function useMobileOverlay(
  overlayRef: RefObject<HTMLDivElement | null>,
  panelRef: RefObject<HTMLElement | null>,
  desktopInputRef?: RefObject<HTMLInputElement | null>,
  enabled = true
) {
  useLayoutEffect(() => {
    if (!enabled) return;
    const overlay = overlayRef.current;
    const panel = panelRef.current;
    if (!overlay || !panel) return;

    const mobile = window.matchMedia("(max-width: 639px)");
    const viewport = window.visualViewport;
    const trigger = document.activeElement;
    const openedOnMobile = mobile.matches;

    if (openedOnMobile) panel.focus({ preventScroll: true });
    else desktopInputRef?.current?.focus();

    const updateViewport = () => {
      if (mobile.matches && viewport?.scale === 1) {
        overlay.style.setProperty("--overlay-top", `${viewport.offsetTop}px`);
        overlay.style.setProperty("--overlay-height", `${viewport.height}px`);
      } else {
        overlay.style.removeProperty("--overlay-top");
        overlay.style.removeProperty("--overlay-height");
      }
    };

    updateViewport();
    mobile.addEventListener("change", updateViewport);
    viewport?.addEventListener("resize", updateViewport);
    viewport?.addEventListener("scroll", updateViewport);
    return () => {
      mobile.removeEventListener("change", updateViewport);
      viewport?.removeEventListener("resize", updateViewport);
      viewport?.removeEventListener("scroll", updateViewport);
      if (openedOnMobile && trigger instanceof HTMLElement && panel.contains(document.activeElement)) {
        trigger.focus({ preventScroll: true });
      }
    };
  }, [desktopInputRef, enabled, overlayRef, panelRef]);
}
