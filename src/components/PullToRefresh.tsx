"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowDown, RefreshCw } from "lucide-react";

interface PullToRefreshProps {
  onRefresh: () => Promise<void> | void;
}

const THRESHOLD_PX = 64;
const MAX_PULL_PX = 104;

function isInsideScrollableChild(target: EventTarget | null): boolean {
  let el = target as HTMLElement | null;
  while (el && el !== document.body && el !== document.documentElement) {
    if (el.getAttribute("role") === "dialog" || el.getAttribute("aria-modal") === "true") {
      return true;
    }
    const style = window.getComputedStyle(el);
    const overflowY = style.overflowY;
    if (
      (overflowY === "auto" || overflowY === "scroll") &&
      el.scrollHeight > el.clientHeight &&
      el.scrollTop > 0
    ) {
      return true;
    }
    el = el.parentElement;
  }
  return false;
}

export default function PullToRefresh({ onRefresh }: PullToRefreshProps) {
  const [pullPx, setPullPx] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const startYRef = useRef<number | null>(null);
  const pullingRef = useRef(false);
  const pullPxRef = useRef(0);
  const refreshingRef = useRef(false);
  const onRefreshRef = useRef(onRefresh);
  onRefreshRef.current = onRefresh;

  useEffect(() => {
    const onTouchStart = (e: TouchEvent) => {
      if (refreshingRef.current || e.touches.length !== 1) return;
      if (window.scrollY > 2) return;
      if (isInsideScrollableChild(e.target)) return;

      startYRef.current = e.touches[0].clientY;
      pullingRef.current = true;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!pullingRef.current || startYRef.current === null || refreshingRef.current) {
        return;
      }
      if (window.scrollY > 2) {
        pullingRef.current = false;
        startYRef.current = null;
        pullPxRef.current = 0;
        setPullPx(0);
        return;
      }

      const deltaY = e.touches[0].clientY - startYRef.current;
      if (deltaY <= 0) {
        pullPxRef.current = 0;
        setPullPx(0);
        return;
      }

      const damped = Math.min(MAX_PULL_PX, Math.round(deltaY * 0.45));
      pullPxRef.current = damped;
      setPullPx(damped);
    };

    const onTouchEnd = async () => {
      if (!pullingRef.current) return;
      pullingRef.current = false;
      startYRef.current = null;

      const finalPull = pullPxRef.current;
      if (finalPull >= THRESHOLD_PX && !refreshingRef.current) {
        refreshingRef.current = true;
        setRefreshing(true);
        setPullPx(56);
        try {
          await onRefreshRef.current();
        } finally {
          window.setTimeout(() => {
            refreshingRef.current = false;
            setRefreshing(false);
            pullPxRef.current = 0;
            setPullPx(0);
          }, 450);
        }
      } else {
        pullPxRef.current = 0;
        setPullPx(0);
      }
    };

    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("touchcancel", onTouchEnd, { passive: true });

    return () => {
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
    };
  }, []);

  if (pullPx <= 4 && !refreshing) return null;

  const ready = pullPx >= THRESHOLD_PX;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-0 z-[90] flex justify-center pt-[calc(0.5rem+env(safe-area-inset-top,0px))]"
      style={{
        transform: `translateY(${Math.max(0, pullPx - 28)}px)`,
        transition: pullingRef.current ? "none" : "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
      }}
    >
      <div className="flex items-center gap-2 rounded-full border border-white/15 bg-zinc-950/95 px-3.5 py-1.5 text-xs font-semibold text-zinc-100 shadow-2xl backdrop-blur-xl">
        {refreshing ? (
          <>
            <RefreshCw className="h-3.5 w-3.5 animate-spin text-emerald-400" />
            <span>Refreshing...</span>
          </>
        ) : (
          <>
            <ArrowDown
              className={`h-3.5 w-3.5 transition-transform duration-200 ${
                ready ? "rotate-180 text-emerald-400" : "text-zinc-400"
              }`}
            />
            <span className={ready ? "text-emerald-300" : "text-zinc-300"}>
              {ready ? "Release to refresh" : "Pull to refresh"}
            </span>
          </>
        )}
      </div>
    </div>
  );
}
