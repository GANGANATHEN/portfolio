"use client";
import React from "react";

interface LoadingScreenProps {
  progress: number;
  statusLabel?: string;
  hasError?: boolean;
  onFallback2D?: () => void;
  onSkip?: () => void;
}

export default function LoadingScreen({
  progress,
  statusLabel = "Calibrating spatial matrix...",
  hasError = false,
  onFallback2D,
  onSkip,
}: LoadingScreenProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(progress)));

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading Codeverse 3D experience"
      className="fixed inset-0 z-50 bg-[#03050d] text-white flex flex-col items-center justify-center p-6 select-none overflow-hidden"
    >
      {/* Subtle Cosmic Backdrop Glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at 50% 45%, rgba(34,211,238,0.12) 0%, rgba(139,92,246,0.08) 32%, rgba(3,5,13,0.98) 72%)",
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-md flex flex-col items-center text-center gap-6">
        {/* Precision Orbital Emblem */}
        <div className="relative w-24 h-24 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full border border-cyan-400/30 animate-[spin_8s_linear_infinite]" />
          <div className="absolute inset-2 rounded-full border border-violet-400/35 border-dashed animate-[spin_5s_linear_infinite_reverse]" />
          <div className="w-8 h-8 rotate-45 bg-linear-to-br from-cyan-400 via-blue-500 to-violet-500 rounded-sm shadow-[0_0_30px_rgba(34,211,238,0.5)] animate-pulse" />
        </div>

        <div className="space-y-1.5">
          <p className="text-[11px] font-mono uppercase tracking-[0.35em] text-cyan-400/90">
            Initializing Universe
          </p>
          <h1 className="text-2xl sm:text-3xl font-black tracking-[0.22em] text-white">
            CODEVERSE
          </h1>
          <p className="text-xs font-mono text-gray-400 min-h-4">
            {hasError
              ? "3D initialization encountered a graphics issue."
              : statusLabel}
          </p>
        </div>

        {/* Progress Bar */}
        {!hasError && (
          <div className="w-full space-y-2">
            <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden border border-white/10">
              <div
                className="h-full rounded-full bg-linear-to-r from-cyan-400 via-blue-500 to-violet-500 transition-all duration-300 ease-out shadow-[0_0_12px_rgba(34,211,238,0.6)]"
                style={{ width: `${clamped}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono text-gray-400">
              <span>SYNCHRONIZING</span>
              <span className="text-cyan-300 font-bold">{clamped}%</span>
            </div>
          </div>
        )}

        {/* Graceful Controls */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          {onSkip && !hasError && (
            <button
              type="button"
              onClick={onSkip}
              className="px-4 py-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-mono text-gray-300 hover:text-white transition-colors cursor-pointer"
            >
              Skip Loading
            </button>
          )}
          {onFallback2D && (
            <button
              type="button"
              onClick={onFallback2D}
              className="px-4 py-2 rounded-full bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-xs font-mono text-cyan-300 hover:text-white transition-colors cursor-pointer"
            >
              Open 2D Portfolio
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
