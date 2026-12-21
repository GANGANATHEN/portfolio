"use client";
import React, { useState } from "react";
import { AlertTriangle, Cpu, RefreshCw, X } from "lucide-react";
import ClassicPortfolio from "./ClassicPortfolio";

interface WebGLFallbackProps {
  reason?: "unavailable" | "context_lost" | "error";
  onRetry3D?: () => void;
}

export default function WebGLFallback({
  reason = "unavailable",
  onRetry3D,
}: WebGLFallbackProps) {
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const reasonCopy =
    reason === "context_lost"
      ? "WebGL graphics context was interrupted by the browser or GPU driver. Full 2D interactive portfolio mode is active."
      : reason === "error"
      ? "CODEVERSE 3D encountered a scene initialization error. Full 2D interactive portfolio mode is active."
      : "WebGL 2 is currently unavailable or disabled in this browser environment. Displaying the complete 2D portfolio experience.";

  const diagnosticBanner = !bannerDismissed ? (
    <div className="relative z-30 pt-20 sm:pt-24 px-4 sm:px-8 max-w-6xl mx-auto">
      <div className="rounded-2xl bg-[#0b1120]/90 backdrop-blur-md border border-cyan-500/30 p-3.5 sm:p-4 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-300 flex items-center justify-center shrink-0">
            {reason === "unavailable" ? (
              <Cpu className="w-4 h-4" />
            ) : (
              <AlertTriangle className="w-4 h-4" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-mono font-bold text-cyan-300 tracking-wide">
              CODEVERSE // 2D ACCESSIBILITY MODE
            </p>
            <p className="text-xs text-gray-300 leading-relaxed">{reasonCopy}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
          {onRetry3D && reason !== "unavailable" && (
            <button
              type="button"
              onClick={onRetry3D}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-cyan-300 text-xs font-mono cursor-pointer transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry 3D</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setBannerDismissed(true)}
            aria-label="Dismiss 2D mode notice"
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  ) : null;

  return <ClassicPortfolio topBanner={diagnosticBanner} />;
}
