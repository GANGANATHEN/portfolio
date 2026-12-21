"use client";
import React, { Suspense, useEffect, useRef } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import {
  CanvasPreload,
  ThreeErrorBoundary,
  WebGLContextGuard,
  createSafeWebGLRenderer,
  useCanvasLifecycleDiagnostics,
} from "../canvas/webglUtils";
import WorldEnvironment from "./WorldEnvironment";
import { CinematicCameraRig } from "./CinematicIntro";
import { Paimon3DEntity } from "./PaimonGuide";
import { CodeverseHDREnvironment, CodeversePostProcessing } from "./CodeverseEffects";
import { INTRO_CAMERA_START } from "./constants";
import type {
  CodeverseZoneMeta,
  DeviceQualityProfile,
  ExperienceStage,
  ZoneId,
} from "./types";

interface CodeverseSceneProps {
  quality: DeviceQualityProfile;
  stage: ExperienceStage;
  activeZone: ZoneId;
  isGuideOpen: boolean;
  selectedSkill: string | null;
  selectedProjectName: string | null;
  selectedProcessId: string;
  isGateOpen: boolean;
  focusRequest: {
    position: [number, number, number];
    target: [number, number, number];
    nonce: number;
  } | null;
  onSceneReady: () => void;
  onIntroComplete: () => void;
  onSelectZone: (zone: CodeverseZoneMeta) => void;
  onSelectSkill: (name: string) => void;
  onSelectProject: (name: string) => void;
  onSelectProcess: (id: string) => void;
  onToggleGate: () => void;
  onToggleGuide: () => void;
  onWebGLFailure: (reason: "context_lost" | "error") => void;
}

export default function CodeverseScene({
  quality,
  stage,
  activeZone,
  isGuideOpen,
  selectedSkill,
  selectedProjectName,
  selectedProcessId,
  isGateOpen,
  focusRequest,
  onSceneReady,
  onIntroComplete,
  onSelectZone,
  onSelectSkill,
  onSelectProject,
  onSelectProcess,
  onToggleGate,
  onToggleGuide,
  onWebGLFailure,
}: CodeverseSceneProps) {
  const introProgressRef = useRef(0);
  useCanvasLifecycleDiagnostics("CodeverseWorld", true);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      onSceneReady();
    });
    return () => cancelAnimationFrame(raf);
  }, [onSceneReady]);

  return (
    <div className="fixed inset-0 z-0 w-full h-dvh bg-[#03050d]">
      <Canvas
        shadows={quality.enableShadows}
        dpr={quality.dpr}
        camera={{
          position: INTRO_CAMERA_START.position,
          fov: quality.isMobile ? 56 : 46,
          near: 0.1,
          far: 220,
        }}
        gl={(defaultProps) =>
          createSafeWebGLRenderer(
            defaultProps,
            {
              antialias: !quality.isMobile,
              alpha: false,
              powerPreference: "high-performance",
              preserveDrawingBuffer: false,
              failIfMajorPerformanceCaveat: false,
            },
            () => onWebGLFailure("error")
          )
        }
        onCreated={(state) => {
          state.gl.setClearColor(0x03050d, 1);
          state.gl.toneMapping = THREE.ACESFilmicToneMapping;
          state.gl.toneMappingExposure = 1.08;
        }}
        style={{
          width: "100%",
          height: "100%",
          touchAction: "none",
        }}
      >
        <WebGLContextGuard
          onPermanentLoss={() => onWebGLFailure("context_lost")}
        />
        <ThreeErrorBoundary onError={() => onWebGLFailure("error")}>
          <CodeverseHDREnvironment />
          <Suspense fallback={null}>
            <WorldEnvironment
              quality={quality}
              stage={stage}
              introProgressRef={introProgressRef}
              activeZone={activeZone}
              selectedSkill={selectedSkill}
              selectedProjectName={selectedProjectName}
              selectedProcessId={selectedProcessId}
              isGateOpen={isGateOpen}
              onSelectZone={onSelectZone}
              onSelectSkill={onSelectSkill}
              onSelectProject={onSelectProject}
              onSelectProcess={onSelectProcess}
              onToggleGate={onToggleGate}
            />
            <Paimon3DEntity
              quality={quality}
              stage={stage}
              activeZone={activeZone}
              isGuideOpen={isGuideOpen}
              onToggleGuide={onToggleGuide}
            />
            <CinematicCameraRig
              stage={stage}
              quality={quality}
              introProgressRef={introProgressRef}
              onIntroComplete={onIntroComplete}
              focusRequest={focusRequest}
            />
          </Suspense>
          <CodeversePostProcessing quality={quality} />
          <CanvasPreload all={false} />
        </ThreeErrorBoundary>
      </Canvas>
    </div>
  );
}
