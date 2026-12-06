"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Loader2,
  PlayCircle,
  X,
} from "lucide-react";
import { getQuickFormGuide } from "@/lib/form-guides";

interface FormGuideModalProps {
  topic: string | null;
  customSearchQuery?: string;
  customCues?: string[];
  onClose: () => void;
}

export default function FormGuideModal({
  topic,
  customSearchQuery,
  customCues,
  onClose,
}: FormGuideModalProps) {
  const [videoId, setVideoId] = useState<string | null>(null);
  const [searchUrl, setSearchUrl] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [guideError, setGuideError] = useState<string | null>(null);

  const guide = topic ? getQuickFormGuide(topic) : null;
  const effectiveQuery = customSearchQuery || guide?.searchQuery || "";

  useEffect(() => {
    if (!topic || !effectiveQuery) return;
    let cancelled = false;
    setLoading(true);
    setVideoId(null);
    setGuideError(null);

    fetch(`/api/youtube-guide?q=${encodeURIComponent(effectiveQuery)}`)
      .then(async (res) => {
        const data = await res.json();
        if (res.status === 429 || !res.ok) {
          throw new Error(
            data?.error ||
              "Video guide lookup is busy right now. Please wait a few seconds."
          );
        }
        return data;
      })
      .then((data) => {
        if (cancelled) return;
        setVideoId(typeof data?.videoId === "string" ? data.videoId : null);
        setSearchUrl(
          typeof data?.searchUrl === "string"
            ? data.searchUrl
            : `https://www.youtube.com/results?search_query=${encodeURIComponent(
                effectiveQuery
              )}`
        );
      })
      .catch((err) => {
        if (cancelled) return;
        setVideoId(null);
        if (err instanceof Error && err.message) {
          setGuideError(err.message);
        }
        setSearchUrl(
          `https://www.youtube.com/results?search_query=${encodeURIComponent(
            effectiveQuery
          )}`
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [topic, effectiveQuery]);

  if (!topic || !guide || typeof document === "undefined") return null;

  const cues = customCues && customCues.length > 0 ? customCues : guide.cues;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="safe-bottom animate-pop relative max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-white/10 bg-[#0c0c12] p-5 shadow-2xl sm:rounded-3xl sm:p-6">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close form guide"
          className="absolute right-4 top-4 rounded-xl p-2 text-zinc-400 transition hover:bg-white/[0.08] hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-3 pr-8">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400 ring-1 ring-rose-500/30">
            <PlayCircle className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-rose-400">
              10-Second Form &amp; YouTube Guide
            </p>
            <h3 className="text-base font-extrabold text-white">{topic}</h3>
          </div>
        </div>

        {/* Embedded YouTube Player */}
        <div className="mt-4 overflow-hidden rounded-2xl border border-white/10 bg-black">
          {loading ? (
            <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 text-xs text-zinc-400">
              <Loader2 className="h-6 w-6 animate-spin text-rose-400" />
              <span>Finding YouTube form guide...</span>
            </div>
          ) : videoId ? (
            <iframe
              className="aspect-video w-full"
              src={`https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1`}
              title={`${topic} form guide`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 p-4 text-center">
              <PlayCircle className="h-8 w-8 text-rose-400" />
              {guideError ? (
                <p className="max-w-xs text-xs text-amber-300">{guideError}</p>
              ) : (
                <p className="text-xs text-zinc-300">
                  Tap below to watch quick 10-second form tutorials on YouTube:
                </p>
              )}
              <a
                href={
                  searchUrl ||
                  `https://www.youtube.com/results?search_query=${encodeURIComponent(
                    effectiveQuery
                  )}`
                }
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500 px-4 py-2 text-xs font-bold text-white transition hover:bg-rose-400"
              >
                <span>Open YouTube Shorts</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          )}
        </div>

        {/* 10-Second Form Cues */}
        <div className="mt-4 space-y-2.5 rounded-2xl border border-white/[0.07] bg-white/[0.03] p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
            Quick 10-Second Cues
          </p>
          <ul className="space-y-2 text-xs leading-relaxed text-zinc-200">
            {cues.map((cue, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span>{cue}</span>
              </li>
            ))}
          </ul>

          {!customCues && (
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
              <span>
                <strong>Avoid:</strong> {guide.avoid}
              </span>
            </div>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          <a
            href={
              searchUrl ||
              `https://www.youtube.com/results?search_query=${encodeURIComponent(
                effectiveQuery
              )}`
            }
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/15 py-2.5 text-xs font-bold text-rose-300 transition hover:bg-rose-500/25"
          >
            <PlayCircle className="h-3.5 w-3.5" />
            More Guides on YouTube
            <ExternalLink className="h-3 w-3" />
          </a>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/10 bg-white/[0.06] px-4 py-2.5 text-xs font-semibold text-zinc-200 transition hover:bg-white/[0.1]"
          >
            Done
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
