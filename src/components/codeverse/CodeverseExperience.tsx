"use client";
import React, { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { useHasMounted, useWebGLAvailability } from "../canvas/webglUtils";
import {
  CODEVERSE_STORAGE_KEYS,
  CODEVERSE_ZONES,
  HUB_CAMERA_DEFAULT,
  getDeviceQualityProfile,
} from "./constants";
import type {
  CodeverseZoneMeta,
  ExperienceStage,
  PaimonTopicId,
  ZoneId,
} from "./types";
import { codeverseAudio } from "./AudioManager";
import LoadingScreen from "./LoadingScreen";
import WebGLFallback from "./WebGLFallback";
import ClassicPortfolio from "./ClassicPortfolio";
import CinematicIntroOverlay from "./CinematicIntro";
import { PaimonDialogueCard } from "./PaimonGuide";
import ExperienceHUD from "./ExperienceHUD";
import ZoneInspectorDrawer from "./ZoneInspectorDrawer";

const LazyCodeverseScene = dynamic(() => import("./CodeverseScene"), {
  ssr: false,
});

const emptySubscribe = () => () => {};

function subscribeViewport(cb: () => void) {
  window.addEventListener("resize", cb);
  return () => window.removeEventListener("resize", cb);
}

function subscribeReducedMotion(cb: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

export default function CodeverseExperience() {
  const mounted = useHasMounted();
  const webglAvailable = useWebGLAvailability();

  const viewportWidth = useSyncExternalStore(
    subscribeViewport,
    () => window.innerWidth,
    () => 1280
  );

  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false
  );

  const isReturningVisitor = useSyncExternalStore(
    emptySubscribe,
    () => {
      try {
        return window.localStorage.getItem(CODEVERSE_STORAGE_KEYS.introSeen) === "1";
      } catch {
        return false;
      }
    },
    () => false
  );

  const savedViewMode = useSyncExternalStore<"3d" | "2d">(
    emptySubscribe,
    () => {
      try {
        return window.localStorage.getItem(CODEVERSE_STORAGE_KEYS.viewMode) === "2d"
          ? "2d"
          : "3d";
      } catch {
        return "3d";
      }
    },
    () => "3d"
  );

  const [viewModeOverride, setViewModeOverride] = useState<"3d" | "2d" | null>(null);
  const viewMode = viewModeOverride ?? savedViewMode;

  const [fallbackReason, setFallbackReason] = useState<
    "unavailable" | "context_lost" | "error" | null
  >(null);
  const [stage, setStage] = useState<ExperienceStage>("loading");
  const [loadProgress, setLoadProgress] = useState(18);
  const [isSceneReady, setIsSceneReady] = useState(false);

  const [activeZone, setActiveZone] = useState<ZoneId>("hub");
  const [discoveredZones, setDiscoveredZones] = useState<ZoneId[]>(["hub"]);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [paimonTopic, setPaimonTopic] = useState<PaimonTopicId>("welcome");
  const [sfxEnabled, setSfxEnabled] = useState(false);

  // Interactive zone selections
  const [selectedSkill, setSelectedSkill] = useState<string | null>("React JS");
  const [selectedProjectName, setSelectedProjectName] = useState<string | null>("ShaChat");
  const [selectedProcessId, setSelectedProcessId] = useState<string>("architecture");
  const [isGateOpen, setIsGateOpen] = useState(false);

  const [focusRequest, setFocusRequest] = useState<{
    position: [number, number, number];
    target: [number, number, number];
    nonce: number;
  } | null>(null);

  const quality = useMemo(
    () => getDeviceQualityProfile(viewportWidth, reducedMotion),
    [viewportWidth, reducedMotion]
  );

  // Smooth loading progression
  useEffect(() => {
    if (!mounted || webglAvailable !== true || viewMode !== "3d" || fallbackReason) {
      return;
    }
    if (stage !== "loading") return;

    const interval = setInterval(() => {
      setLoadProgress((prev) => {
        if (isSceneReady) return Math.min(100, prev + 28);
        return Math.min(88, prev + 14);
      });
    }, 90);

    return () => clearInterval(interval);
  }, [mounted, webglAvailable, viewMode, fallbackReason, stage, isSceneReady]);

  useEffect(() => {
    if (stage === "loading" && isSceneReady && loadProgress >= 100) {
      const timer = setTimeout(() => {
        if (isReturningVisitor || reducedMotion) {
          setStage("portal_ready");
        } else {
          setStage("intro");
        }
      }, 140);
      return () => clearTimeout(timer);
    }
  }, [stage, isSceneReady, loadProgress, isReturningVisitor, reducedMotion]);

  const handleSceneReady = useCallback(() => {
    setIsSceneReady(true);
  }, []);

  const handleIntroComplete = useCallback(() => {
    setStage("portal_ready");
    try {
      window.localStorage.setItem(CODEVERSE_STORAGE_KEYS.introSeen, "1");
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleSkipIntro = useCallback(() => {
    setStage("portal_ready");
    try {
      window.localStorage.setItem(CODEVERSE_STORAGE_KEYS.introSeen, "1");
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleEnterExperience = useCallback(() => {
    setStage("entered");
    setActiveZone("hub");
    setIsGuideOpen(true);
    setPaimonTopic("welcome");
    codeverseAudio.playPortalEnter();
    try {
      window.localStorage.setItem(CODEVERSE_STORAGE_KEYS.introSeen, "1");
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleReplayIntro = useCallback(() => {
    setIsGuideOpen(false);
    setActiveZone("hub");
    setStage("intro");
  }, []);

  const handleSelectZone = useCallback((zone: CodeverseZoneMeta) => {
    setActiveZone(zone.id);
    setDiscoveredZones((prev) =>
      prev.includes(zone.id) ? prev : [...prev, zone.id]
    );
    setFocusRequest({
      position: zone.cameraPosition,
      target: zone.cameraTarget,
      nonce: Date.now(),
    });
    codeverseAudio.playZoneTransition(zone.id);
  }, []);

  const handleReturnToHub = useCallback(() => {
    const hub = CODEVERSE_ZONES[0];
    setActiveZone("hub");
    setFocusRequest({
      position: HUB_CAMERA_DEFAULT.position,
      target: HUB_CAMERA_DEFAULT.target,
      nonce: Date.now(),
    });
    codeverseAudio.playZoneTransition(hub.id);
  }, []);

  const handleToggleGuide = useCallback(() => {
    setIsGuideOpen((prev) => {
      if (!prev) codeverseAudio.playCompanionChime();
      return !prev;
    });
  }, []);

  const handleToggleSfx = useCallback(() => {
    setSfxEnabled((prev) => {
      const next = !prev;
      codeverseAudio.setEnabled(next);
      if (next) codeverseAudio.playSelectClick();
      return next;
    });
  }, []);

  const handleSelectSkill = useCallback((name: string) => {
    setSelectedSkill(name);
    codeverseAudio.playSelectClick();
  }, []);

  const handleSelectProject = useCallback((name: string) => {
    setSelectedProjectName(name);
    codeverseAudio.playSelectClick();
  }, []);

  const handleSelectProcess = useCallback((id: string) => {
    setSelectedProcessId(id);
    codeverseAudio.playSelectClick();
  }, []);

  const handleToggleGate = useCallback(() => {
    setIsGateOpen((prev) => {
      const next = !prev;
      codeverseAudio.playZoneTransition(next ? "connection-gate" : "hub");
      return next;
    });
  }, []);

  const handleOpenChatTab = useCallback((tab: "chatbot" | "livechat") => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("codeverse:open-chat", { detail: { tab } })
      );
    }
  }, []);

  const handleSwitchTo2D = useCallback(() => {
    setViewModeOverride("2d");
    try {
      window.localStorage.setItem(CODEVERSE_STORAGE_KEYS.viewMode, "2d");
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleEnter3D = useCallback(() => {
    setViewModeOverride("3d");
    setFallbackReason(null);
    setStage("portal_ready");
    try {
      window.localStorage.setItem(CODEVERSE_STORAGE_KEYS.viewMode, "3d");
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleWebGLFailure = useCallback((reason: "context_lost" | "error") => {
    setFallbackReason(reason);
  }, []);

  // Keyboard shortcuts: R = Reset Hub, H = Toggle Companion, 1-5 = Jump to Zones
  useEffect(() => {
    if (stage !== "entered" || viewMode !== "3d" || fallbackReason) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      const key = e.key.toLowerCase();
      if (key === "r") {
        handleReturnToHub();
      } else if (key === "h") {
        handleToggleGuide();
      } else if (["1", "2", "3", "4", "5"].includes(key)) {
        const z = CODEVERSE_ZONES[Number(key)];
        if (z) handleSelectZone(z);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    stage,
    viewMode,
    fallbackReason,
    handleReturnToHub,
    handleToggleGuide,
    handleSelectZone,
  ]);

  if (!mounted || webglAvailable === null) {
    return (
      <LoadingScreen
        progress={12}
        statusLabel="Detecting WebGL graphics capabilities..."
      />
    );
  }

  if (webglAvailable === false || fallbackReason !== null) {
    return (
      <WebGLFallback
        reason={fallbackReason ?? "unavailable"}
        onRetry3D={webglAvailable ? () => handleEnter3D() : undefined}
      />
    );
  }

  if (viewMode === "2d") {
    return <ClassicPortfolio canEnter3D onEnter3D={handleEnter3D} />;
  }

  return (
    <main className="relative w-full h-dvh overflow-hidden bg-[#03050d] codeverse-cursor">
      {stage === "loading" && (
        <LoadingScreen
          progress={loadProgress}
          statusLabel={
            isSceneReady
              ? "Synchronizing Central Nexus..."
              : "Loading 3D models and PBR textures..."
          }
          onSkip={() => {
            setIsSceneReady(true);
            setLoadProgress(100);
            setStage("portal_ready");
          }}
          onFallback2D={handleSwitchTo2D}
        />
      )}

      <LazyCodeverseScene
        quality={quality}
        stage={stage}
        activeZone={activeZone}
        isGuideOpen={isGuideOpen}
        selectedSkill={selectedSkill}
        selectedProjectName={selectedProjectName}
        selectedProcessId={selectedProcessId}
        isGateOpen={isGateOpen}
        focusRequest={focusRequest}
        onSceneReady={handleSceneReady}
        onIntroComplete={handleIntroComplete}
        onSelectZone={handleSelectZone}
        onSelectSkill={handleSelectSkill}
        onSelectProject={handleSelectProject}
        onSelectProcess={handleSelectProcess}
        onToggleGate={handleToggleGate}
        onToggleGuide={handleToggleGuide}
        onWebGLFailure={handleWebGLFailure}
      />

      <ExperienceHUD
        stage={stage}
        quality={quality}
        activeZone={activeZone}
        discoveredZones={discoveredZones}
        isGuideOpen={isGuideOpen}
        sfxEnabled={sfxEnabled}
        onToggleSfx={handleToggleSfx}
        onToggleGuide={handleToggleGuide}
        onSelectZone={handleSelectZone}
        onReturnToHub={handleReturnToHub}
        onReplayIntro={handleReplayIntro}
        onSwitchTo2D={handleSwitchTo2D}
      />

      <CinematicIntroOverlay
        stage={stage}
        isReturningVisitor={isReturningVisitor}
        onSkipIntro={handleSkipIntro}
        onEnterExperience={handleEnterExperience}
        onSwitchTo2D={handleSwitchTo2D}
      />

      {stage === "entered" && (
        <ZoneInspectorDrawer
          activeZone={activeZone}
          selectedSkill={selectedSkill}
          selectedProjectName={selectedProjectName}
          selectedProcessId={selectedProcessId}
          isGateOpen={isGateOpen}
          onSelectSkill={handleSelectSkill}
          onSelectProject={handleSelectProject}
          onSelectProcess={handleSelectProcess}
          onToggleGate={handleToggleGate}
          onOpenChatTab={handleOpenChatTab}
          onCloseDrawer={handleReturnToHub}
        />
      )}

      <PaimonDialogueCard
        isOpen={stage === "entered" && isGuideOpen}
        topic={paimonTopic}
        activeZone={activeZone}
        onSelectTopic={setPaimonTopic}
        onClose={() => setIsGuideOpen(false)}
        onReturnToHub={handleReturnToHub}
      />
    </main>
  );
}
