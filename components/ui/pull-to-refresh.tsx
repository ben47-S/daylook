"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

// Pull-to-refresh manuel pour le mode PWA standalone, où le geste natif du
// navigateur n'est pas toujours disponible. Déclenché uniquement quand la
// page est tout en haut, puis on tire vers le bas.

const THRESHOLD = 72;
const MAX_PULL = 120;

function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    // iOS Safari PWA
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function canStartPull(target: EventTarget | null): boolean {
  if (typeof window === "undefined" || window.scrollY > 0) return false;

  let el = target instanceof HTMLElement ? target : null;
  while (el && el !== document.body) {
    // Ne pas déclencher depuis un bottomsheet/modal (portail React).
    if (el.getAttribute("role") === "dialog" || el.getAttribute("aria-modal") === "true") {
      return false;
    }

    const style = window.getComputedStyle(el);
    const overflowY = style.overflowY;
    const scrollable =
      (overflowY === "auto" || overflowY === "scroll" || overflowY === "overlay") &&
      el.scrollHeight > el.clientHeight;
    // Dans un conteneur scrollable (bottomsheet, liste…), on laisse le scroll natif.
    if (scrollable && el.scrollTop > 0) return false;
    if (scrollable) return false;
    el = el.parentElement;
  }

  return true;
}

export function PullToRefresh({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [dragging, setDragging] = useState(false);
  const startY = useRef<number | null>(null);
  const active = useRef(false);
  const pullRef = useRef(0);
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    const update = () => setEnabled(isStandalone());
    update();
    const media = window.matchMedia("(display-mode: standalone)");
    media.addEventListener("change", update);
    return () => {
      media.removeEventListener("change", update);
      if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
    };
  }, []);

  function setPullValue(value: number) {
    pullRef.current = value;
    setPull(value);
  }

  function onTouchStart(event: React.TouchEvent) {
    if (!enabled || refreshing || !canStartPull(event.target)) return;
    startY.current = event.touches[0]?.clientY ?? null;
    active.current = startY.current !== null;
    setDragging(active.current);
  }

  function onTouchMove(event: React.TouchEvent) {
    if (!enabled || !active.current || startY.current === null || refreshing) return;
    if (window.scrollY > 0) {
      active.current = false;
      setDragging(false);
      setPullValue(0);
      return;
    }

    const currentY = event.touches[0]?.clientY ?? startY.current;
    const delta = currentY - startY.current;
    if (delta <= 0) {
      setPullValue(0);
      return;
    }

    // Résistance progressive pour garder un geste naturel.
    const distance = Math.min(MAX_PULL, delta * 0.45);
    setPullValue(distance);
  }

  function endGesture() {
    if (!enabled || !active.current || refreshing) return;
    active.current = false;
    setDragging(false);
    startY.current = null;

    if (pullRef.current >= THRESHOLD) {
      setRefreshing(true);
      setPullValue(56);
      router.refresh();
      // router.refresh() ne donne pas de promesse ; on garde le loader visible
      // brièvement pour donner un retour clair, puis on le relâche.
      if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
      timeoutRef.current = window.setTimeout(() => {
        setRefreshing(false);
        setPullValue(0);
        timeoutRef.current = null;
      }, 900);
      return;
    }

    setPullValue(0);
  }

  const visible = pull > 0 || refreshing;
  const progress = Math.min(1, pull / THRESHOLD);

  return (
    <div
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={endGesture}
      onTouchCancel={endGesture}
      className="flex min-h-0 flex-1 flex-col"
    >
      <div
        aria-hidden={!visible}
        className="flex w-full justify-center overflow-hidden"
        style={{
          height: visible ? pull : 0,
          transition: dragging ? "none" : "height 180ms ease-out",
        }}
      >
        <div className="flex h-14 items-center justify-center">
          <div
            role="status"
            aria-label="Actualisation"
            className="h-6 w-6 rounded-full border-2 border-zinc-200 border-t-zinc-700"
            style={{
              opacity: refreshing ? 1 : Math.max(0.25, progress),
              transform: refreshing ? undefined : `rotate(${progress * 320}deg)`,
              animation: refreshing ? "spin 0.8s linear infinite" : "none",
            }}
          />
          <span className="sr-only">Actualisation</span>
        </div>
      </div>
      {children}
    </div>
  );
}

