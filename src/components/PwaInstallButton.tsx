"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Download, ExternalLink, Smartphone, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

declare global {
  interface Window {
    __deferredPwaPrompt?: BeforeInstallPromptEvent | null;
  }
}

interface PwaInstallButtonProps {
  variant?: "compact" | "sidebar";
}

export default function PwaInstallButton({
  variant = "compact",
}: PwaInstallButtonProps) {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [inIframe, setInIframe] = useState(false);
  const [platform, setPlatform] = useState<"ios" | "mac-safari" | "other">(
    "other"
  );
  const [showGuideModal, setShowGuideModal] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const checkStandalone = () =>
      window.matchMedia("(display-mode: standalone)").matches ||
      window.matchMedia("(display-mode: window-controls-overlay)").matches ||
      Boolean(
        (window.navigator as unknown as { standalone?: boolean }).standalone
      );

    setIsStandalone(checkStandalone());

    try {
      setInIframe(window.self !== window.top);
    } catch {
      setInIframe(true);
    }

    const ua = window.navigator.userAgent.toLowerCase();
    const isIosDevice =
      /iphone|ipad|ipod/.test(ua) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const isMacSafari =
      !isIosDevice &&
      ua.includes("macintosh") &&
      ua.includes("safari") &&
      !ua.includes("chrome") &&
      !ua.includes("chromium") &&
      !ua.includes("edg");

    if (isIosDevice) setPlatform("ios");
    else if (isMacSafari) setPlatform("mac-safari");
    else setPlatform("other");

    // Pick up prompt captured before React mounted
    if (window.__deferredPwaPrompt) {
      setDeferredPrompt(window.__deferredPwaPrompt);
    }

    const syncPrompt = () => {
      setDeferredPrompt(window.__deferredPwaPrompt ?? null);
    };
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      const evt = e as BeforeInstallPromptEvent;
      window.__deferredPwaPrompt = evt;
      setDeferredPrompt(evt);
    };
    const onInstalled = () => {
      window.__deferredPwaPrompt = null;
      setDeferredPrompt(null);
      setIsStandalone(true);
      setShowGuideModal(false);
    };

    window.addEventListener("pwa-prompt-ready", syncPrompt);
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("pwa-installed", onInstalled);
    window.addEventListener("appinstalled", onInstalled);

    return () => {
      window.removeEventListener("pwa-prompt-ready", syncPrompt);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("pwa-installed", onInstalled);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  // Hide once running inside the installed standalone app window
  if (isStandalone) {
    return null;
  }

  const handleInstallClick = async () => {
    const activePrompt = deferredPrompt || window.__deferredPwaPrompt;
    if (activePrompt && !inIframe) {
      try {
        await activePrompt.prompt();
        const choice = await activePrompt.userChoice;
        if (choice.outcome === "accepted") {
          window.__deferredPwaPrompt = null;
          setDeferredPrompt(null);
        }
        return;
      } catch {
        // Fall back to instructions modal if prompt was already used
      }
    }
    setShowGuideModal(true);
  };

  return (
    <>
      {variant === "sidebar" ? (
        <button
          type="button"
          onClick={handleInstallClick}
          className="flex w-full items-center justify-between rounded-2xl border border-cyan-500/30 bg-cyan-500/10 p-3.5 text-left transition hover:bg-cyan-500/20"
        >
          <div>
            <p className="text-xs font-semibold text-white">Install IronPulse</p>
            <p className="text-[11px] text-cyan-200/80">
              {deferredPrompt && !inIframe
                ? "1-click install to device"
                : "Add app to Home Screen / PC"}
            </p>
          </div>
          <Download className="h-4 w-4 shrink-0 text-cyan-400" />
        </button>
      ) : (
        <button
          type="button"
          onClick={handleInstallClick}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-cyan-500/35 bg-cyan-500/15 px-3 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500/25"
        >
          <Download className="h-3.5 w-3.5" />
          <span className="sm:hidden">Install</span>
          <span className="hidden sm:inline">Install App</span>
        </button>
      )}

      {showGuideModal &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="safe-bottom relative max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl sm:rounded-2xl">
            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              aria-label="Close install guide"
              className="absolute right-4 top-4 rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-900 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400">
                <Smartphone className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">
                  Install IronPulse App
                </h3>
                <p className="text-xs text-zinc-400">
                  Launch full-screen from your Home Screen, Dock, or Desktop
                </p>
              </div>
            </div>

            {inIframe ? (
              <div className="mt-4 space-y-3 rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-4 text-xs text-zinc-200">
                <p>
                  Browsers disable app installation inside embedded preview
                  frames. Open the live URL in a regular browser tab to install
                  with one click:
                </p>
                <a
                  href="https://gym-tracker-xi-umber.vercel.app/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-cyan-500 py-2.5 font-semibold text-zinc-950 transition hover:bg-cyan-400"
                >
                  <span>Open Live App in Browser</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            ) : platform === "ios" ? (
              <div className="mt-4 space-y-2.5 rounded-xl border border-zinc-800 bg-zinc-900/70 p-4 text-xs text-zinc-200">
                <p className="font-semibold text-amber-300">
                  Use Safari (not Chrome or in-app browsers) so iPhone installs it as a full-screen app instead of a browser shortcut:
                </p>
                <ol className="list-decimal space-y-2 pl-4">
                  <li>
                    Open <strong>gym-tracker-xi-umber.vercel.app</strong> in{" "}
                    <strong>Safari</strong>.
                  </li>
                  <li>
                    Tap the <strong>Share</strong> icon (square with up-arrow) in
                    Safari&apos;s toolbar.
                  </li>
                  <li>
                    Scroll down and tap <strong>Add to Home Screen</strong>.
                  </li>
                  <li>
                    Make sure <strong>Open as Web App</strong> is toggled{" "}
                    <strong>ON</strong>, then tap <strong>Add</strong>.
                  </li>
                </ol>
              </div>
            ) : platform === "mac-safari" ? (
              <ol className="mt-4 list-decimal space-y-2.5 rounded-xl border border-zinc-800 bg-zinc-900/70 p-4 pl-8 text-xs text-zinc-200">
                <li>
                  In Safari&apos;s top menu bar, click <strong>File</strong> (or
                  the <strong>Share</strong> button).
                </li>
                <li>
                  Click <strong>Add to Dock…</strong> and confirm{" "}
                  <strong>Add</strong>.
                </li>
              </ol>
            ) : (
              <div className="mt-4 space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/70 p-4 text-xs text-zinc-200">
                <p className="font-semibold text-white">
                  Install in Chrome, Edge, Brave, or Android:
                </p>
                <ol className="list-decimal space-y-2 pl-4 text-zinc-300">
                  <li>
                    Look at the right side of your browser&apos;s{" "}
                    <strong>address bar</strong> and click the{" "}
                    <strong>Install icon</strong> (monitor with a down-arrow),{" "}
                    <em>or</em>
                  </li>
                  <li>
                    Open the browser menu (<strong>⋮</strong> or{" "}
                    <strong>⋯</strong>) →{" "}
                    <strong>Install IronPulse</strong> (on mobile:{" "}
                    <strong>Add to Home screen / Install app</strong>).
                  </li>
                </ol>
              </div>
            )}
          </div>
        </div>,
          document.body
        )}
    </>
  );
}
