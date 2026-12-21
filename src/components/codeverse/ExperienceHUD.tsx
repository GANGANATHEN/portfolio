"use client";
import React, { useState } from "react";
import Image from "next/image";
import {
  Check,
  Compass,
  ExternalLink,
  Info,
  Layers,
  PlayCircle,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { logo } from "../../../public/assets";
import MusicPlayer from "../MusicPlayer/MusicPlayer";
import { CODEVERSE_ASSET_MANIFEST } from "./assetManifest";
import { CODEVERSE_ZONES } from "./constants";
import type {
  CodeverseZoneMeta,
  DeviceQualityProfile,
  ExperienceStage,
  ZoneId,
} from "./types";

interface ExperienceHUDProps {
  stage: ExperienceStage;
  quality: DeviceQualityProfile;
  activeZone: ZoneId;
  discoveredZones: ZoneId[];
  isGuideOpen: boolean;
  sfxEnabled: boolean;
  onToggleSfx: () => void;
  onToggleGuide: () => void;
  onSelectZone: (zone: CodeverseZoneMeta) => void;
  onReturnToHub: () => void;
  onReplayIntro: () => void;
  onSwitchTo2D: () => void;
}

export default function ExperienceHUD({
  stage,
  quality,
  activeZone,
  discoveredZones,
  isGuideOpen,
  sfxEnabled,
  onToggleSfx,
  onToggleGuide,
  onSelectZone,
  onReturnToHub,
  onReplayIntro,
  onSwitchTo2D,
}: ExperienceHUDProps) {
  const [showCredits, setShowCredits] = useState(false);

  const currentZone =
    CODEVERSE_ZONES.find((z) => z.id === activeZone) || CODEVERSE_ZONES[0];
  const isEntered = stage === "entered";
  const discoveredCount = discoveredZones.filter((id) => id !== "hub").length;

  return (
    <>
      {/* Top Bar: Brand + Zone Indicator (left) | Credits + 2D Switch + SFX + MusicPlayer (right) */}
      <header className="fixed top-0 left-0 right-0 z-40 px-3 sm:px-6 py-3 sm:py-4 pointer-events-none select-none">
        <div className="w-full flex items-center justify-between gap-2 pointer-events-auto">
          {/* Left: Brand & Active Zone + Exploration Progress */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={onReturnToHub}
              aria-label="Center Codeverse Hub"
              className="flex items-center gap-2 group cursor-pointer focus:outline-none text-left"
            >
              <div className="relative w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center rounded-xl bg-[#070b16]/85 p-1.5 border border-white/15 group-hover:border-cyan-400/60 transition-colors backdrop-blur-md shrink-0">
                <Image
                  src={logo}
                  alt="Ganganathan Logo"
                  width={36}
                  height={36}
                  className="object-contain w-full h-full"
                  priority
                />
              </div>
              <div className="hidden sm:flex flex-col min-w-0">
                <span className="text-white text-xs sm:text-sm font-extrabold tracking-wider flex items-center">
                  CODEVERSE
                  <span className="text-cyan-400 ml-1.5 text-[10px] font-mono">
                    3D
                  </span>
                </span>
                <span className="text-[10px] text-gray-400 font-mono truncate">
                  Ganganathan • Developer Universe
                </span>
              </div>
            </button>

            {isEntered && (
              <div className="hidden md:flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-[#070b16]/80 border border-cyan-400/25 backdrop-blur-md">
                <span
                  className="w-2 h-2 rounded-full animate-pulse"
                  style={{ backgroundColor: currentZone.accentHex }}
                />
                <span className="text-[11px] font-mono text-gray-200">
                  <span className="text-cyan-400 font-bold">
                    {currentZone.code}
                  </span>{" "}
                  {currentZone.name}
                </span>
                <span className="text-white/20">|</span>
                <span className="text-[10px] font-mono text-emerald-300">
                  {discoveredCount}/5 Zones
                </span>
              </div>
            )}
          </div>

          {/* Right: Credits + 2D Toggle + SFX + MusicPlayer */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowCredits(true)}
              title="View 3D Asset Manifest & Licenses"
              aria-label="View 3D Asset Manifest & Licenses"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-full bg-[#070b16]/85 hover:bg-white/10 border border-white/15 hover:border-cyan-400/50 text-[11px] font-mono text-gray-200 hover:text-cyan-300 backdrop-blur-md transition-all cursor-pointer"
            >
              <Info className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden lg:inline">3D Credits</span>
            </button>

            <button
              type="button"
              onClick={onSwitchTo2D}
              title="Switch to Classic 2D Portfolio View"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-full bg-[#070b16]/85 hover:bg-white/10 border border-white/15 hover:border-cyan-400/50 text-[11px] font-mono text-gray-200 hover:text-cyan-300 backdrop-blur-md transition-all cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden sm:inline">2D View</span>
            </button>

            <button
              type="button"
              onClick={onToggleSfx}
              title={sfxEnabled ? "Mute spatial SFX" : "Enable spatial SFX"}
              aria-label={sfxEnabled ? "Mute spatial SFX" : "Enable spatial SFX"}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 sm:py-2 rounded-full border text-[11px] font-mono backdrop-blur-md transition-all cursor-pointer ${
                sfxEnabled
                  ? "bg-cyan-500/20 border-cyan-400/50 text-cyan-300"
                  : "bg-[#070b16]/85 border-white/15 text-gray-400 hover:text-white"
              }`}
            >
              {sfxEnabled ? (
                <Volume2 className="w-3.5 h-3.5" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" />
              )}
              <span className="hidden xl:inline">SFX</span>
            </button>

            <MusicPlayer />
          </div>
        </div>
      </header>

      {/* Bottom Controls & 5-Zone Navigation Bar */}
      {isEntered && (
        <div className="fixed bottom-4 left-3 right-20 sm:left-6 sm:right-24 sm:bottom-6 z-30 pointer-events-none flex flex-col gap-2 items-start">
          {/* Desktop Keyboard Guidance */}
          <div className="hidden lg:inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#070b16]/75 border border-white/10 backdrop-blur-md text-[10px] font-mono text-gray-400">
            <span>Drag: Orbit</span>
            <span className="text-white/25">•</span>
            <span>Scroll: Zoom</span>
            <span className="text-white/25">•</span>
            <span>WASD/Arrows: Move</span>
            <span className="text-white/25">•</span>
            <span>R: Hub</span>
            <span className="text-white/25">•</span>
            <span>H: Companion</span>
          </div>

          {!isGuideOpen && (
            <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 max-w-full overflow-x-auto no-scrollbar pb-0.5">
              {/* Companion Guide Trigger */}
              <button
                type="button"
                onClick={onToggleGuide}
                aria-label="Open Companion Guide"
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-linear-to-r from-cyan-500/25 to-violet-500/25 hover:from-cyan-500/35 hover:to-violet-500/35 border border-cyan-400/50 text-cyan-200 hover:text-white text-xs font-mono font-bold backdrop-blur-md shadow-lg transition-all cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
                <span>GUIDE</span>
              </button>

              {/* Zone Selector Pills */}
              <nav
                aria-label="Codeverse 5-Zone Navigation"
                className="flex items-center gap-1 px-1.5 py-1 rounded-full bg-[#070b16]/85 border border-white/12 backdrop-blur-md"
              >
                {CODEVERSE_ZONES.map((zone) => {
                  const isActive = activeZone === zone.id;
                  const isVisited = discoveredZones.includes(zone.id);
                  return (
                    <button
                      key={zone.id}
                      type="button"
                      onClick={() => onSelectZone(zone)}
                      title={`${zone.code} ${zone.name} — ${zone.subtitle}`}
                      className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono transition-all cursor-pointer ${
                        isActive
                          ? "bg-cyan-400/25 text-cyan-200 border border-cyan-400/60 font-bold"
                          : "text-gray-300 hover:text-white hover:bg-white/10 border border-transparent"
                      }`}
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: zone.accentHex }}
                      />
                      <span>{zone.code}</span>
                      <span className="hidden md:inline">{zone.name}</span>
                      {zone.id !== "hub" && isVisited && (
                        <Check className="w-3 h-3 text-emerald-400 hidden sm:inline" />
                      )}
                    </button>
                  );
                })}
              </nav>

              {activeZone !== "hub" && (
                <button
                  type="button"
                  onClick={onReturnToHub}
                  aria-label="Return to Central Nexus"
                  className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#070b16]/85 hover:bg-white/10 border border-white/15 text-[11px] font-mono text-gray-200 hover:text-cyan-300 backdrop-blur-md transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Hub</span>
                </button>
              )}

              <button
                type="button"
                onClick={onReplayIntro}
                title="Replay Cinematic Entrance"
                aria-label="Replay Cinematic Entrance"
                className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-2 rounded-full bg-[#070b16]/85 hover:bg-white/10 border border-white/15 text-[11px] font-mono text-gray-300 hover:text-cyan-300 backdrop-blur-md transition-colors cursor-pointer"
              >
                <PlayCircle className="w-3.5 h-3.5 text-cyan-400" />
                <span className="hidden xl:inline">Replay Intro</span>
              </button>
            </div>
          )}

          {quality.isMobile && !isGuideOpen && (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#070b16]/75 border border-white/10 text-[10px] font-mono text-gray-300">
              <Compass className="w-3 h-3 text-cyan-400" />
              <span>Drag: Orbit • Pinch: Zoom • {discoveredCount}/5 Zones</span>
            </div>
          )}
        </div>
      )}

      {/* 3D Asset Manifest & CC-BY / CC0 Credits Modal */}
      {showCredits && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="CODEVERSE 3D Asset Manifest and Attributions"
          className="fixed inset-0 z-70 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
          onClick={() => setShowCredits(false)}
        >
          <div
            className="w-full max-w-3xl max-h-[82dvh] rounded-3xl bg-[#070b16] border border-cyan-500/30 shadow-2xl flex flex-col overflow-hidden text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between bg-black/40">
              <div>
                <p className="text-[10px] font-mono uppercase tracking-widest text-cyan-400">
                  Provenance &amp; Licensing
                </p>
                <h2 className="text-base sm:text-lg font-bold">
                  CODEVERSE 3D Asset Manifest ({CODEVERSE_ASSET_MANIFEST.length} Assets)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowCredits(false)}
                aria-label="Close asset manifest"
                className="p-2 rounded-xl bg-white/5 hover:bg-white/15 text-gray-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-5 overflow-y-auto custom-scrollbar space-y-2.5 text-xs">
              {CODEVERSE_ASSET_MANIFEST.map((asset) => (
                <div
                  key={asset.id}
                  className="p-3 rounded-xl bg-white/5 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-white">{asset.name}</span>
                      <span className="px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-[10px] font-mono text-cyan-300">
                        {asset.license}
                      </span>
                      <span className="text-[10px] font-mono text-gray-400">
                        {asset.format}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-300">
                      Creator: <span className="text-white">{asset.creator}</span> • {asset.usage}
                    </p>
                    {asset.notes && (
                      <p className="text-[10px] text-amber-300/90">{asset.notes}</p>
                    )}
                  </div>

                  {asset.sourceUrl.startsWith("http") && (
                    <a
                      href={asset.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-mono text-cyan-300"
                    >
                      <span>Source</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
