"use client";
import React, { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import * as THREE from "three";
import { ArrowRight, FastForward, Layers } from "lucide-react";
import {
  HUB_CAMERA_DEFAULT,
  INTRO_CAMERA_PORTAL,
  INTRO_CAMERA_START,
} from "./constants";
import type { DeviceQualityProfile, ExperienceStage } from "./types";

const START_POS = new THREE.Vector3(...INTRO_CAMERA_START.position);
const PORTAL_POS = new THREE.Vector3(...INTRO_CAMERA_PORTAL.position);
const HUB_POS = new THREE.Vector3(...HUB_CAMERA_DEFAULT.position);
const START_TARGET = new THREE.Vector3(...INTRO_CAMERA_START.target);
const PORTAL_TARGET = new THREE.Vector3(...INTRO_CAMERA_PORTAL.target);

const DESIRED_POS = new THREE.Vector3();
const DESIRED_TARGET = new THREE.Vector3();
const FORWARD_VEC = new THREE.Vector3();
const RIGHT_VEC = new THREE.Vector3();
const UP_VEC = new THREE.Vector3(0, 1, 0);

interface CinematicCameraRigProps {
  stage: ExperienceStage;
  quality: DeviceQualityProfile;
  introProgressRef: React.MutableRefObject<number>;
  onIntroComplete: () => void;
  focusRequest: {
    position: [number, number, number];
    target: [number, number, number];
    nonce: number;
  } | null;
}

/**
 * Drives the cinematic entrance camera flight, portal hover breath,
 * smooth entry dive, and hybrid OrbitControls + keyboard exploration.
 */
export function CinematicCameraRig({
  stage,
  quality,
  introProgressRef,
  onIntroComplete,
  focusRequest,
}: CinematicCameraRigProps) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const introElapsedRef = useRef(0);
  const introCompletedRef = useRef(false);
  const pendingStageSyncRef = useRef<ExperienceStage | null>(stage);
  const lastFocusNonceRef = useRef<number | null>(null);
  const enterAnimRef = useRef<{ active: boolean; elapsed: number }>({
    active: false,
    elapsed: 0,
  });
  const focusAnimRef = useRef<{
    active: boolean;
    elapsed: number;
    fromPos: THREE.Vector3;
    fromTarget: THREE.Vector3;
    toPos: THREE.Vector3;
    toTarget: THREE.Vector3;
  }>({
    active: false,
    elapsed: 0,
    fromPos: new THREE.Vector3(),
    fromTarget: new THREE.Vector3(),
    toPos: new THREE.Vector3(),
    toTarget: new THREE.Vector3(),
  });
  const keysPressedRef = useRef<Set<string>>(new Set());

  // Mark stage change to be applied cleanly inside useFrame
  useEffect(() => {
    pendingStageSyncRef.current = stage;
  }, [stage]);

  // Keyboard navigation listener (WASD / Arrow keys when entered)
  useEffect(() => {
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
      keysPressedRef.current.add(e.key.toLowerCase());
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysPressedRef.current.delete(e.key.toLowerCase());
    };
    const onBlur = () => keysPressedRef.current.clear();

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const cam = state.camera;

    // Apply stage transition cleanly on the first frame after stage prop changes
    if (pendingStageSyncRef.current !== null) {
      const nextStage = pendingStageSyncRef.current;
      pendingStageSyncRef.current = null;

      if (nextStage === "intro") {
        introElapsedRef.current = 0;
        introCompletedRef.current = false;
        introProgressRef.current = 0;
        enterAnimRef.current.active = false;
        cam.position.copy(START_POS);
        cam.lookAt(START_TARGET);
      } else if (nextStage === "portal_ready") {
        introProgressRef.current = 1;
        introCompletedRef.current = true;
        enterAnimRef.current.active = false;
        cam.position.copy(PORTAL_POS);
        cam.lookAt(PORTAL_TARGET);
      } else if (nextStage === "entered") {
        introProgressRef.current = 1;
        enterAnimRef.current = {
          active: !quality.reducedMotion,
          elapsed: 0,
        };
        if (quality.reducedMotion) {
          cam.position.copy(HUB_POS);
          if (controlsRef.current) {
            controlsRef.current.target.set(...HUB_CAMERA_DEFAULT.target);
            controlsRef.current.update();
          }
        }
      }
    }

    // Apply pending focus glide request when visitor selects a zone or Reset Hub
    if (
      focusRequest &&
      stage === "entered" &&
      focusRequest.nonce !== lastFocusNonceRef.current
    ) {
      lastFocusNonceRef.current = focusRequest.nonce;
      enterAnimRef.current.active = false;

      const currentTarget = controlsRef.current
        ? controlsRef.current.target
        : PORTAL_TARGET;

      if (quality.reducedMotion) {
        cam.position.set(...focusRequest.position);
        if (controlsRef.current) {
          controlsRef.current.target.set(...focusRequest.target);
          controlsRef.current.update();
        }
      } else {
        focusAnimRef.current.fromPos.copy(cam.position);
        focusAnimRef.current.fromTarget.copy(currentTarget);
        focusAnimRef.current.toPos.set(...focusRequest.position);
        focusAnimRef.current.toTarget.set(...focusRequest.target);
        focusAnimRef.current.elapsed = 0;
        focusAnimRef.current.active = true;
      }
    }

    if (stage === "intro") {
      const duration = 3.8;
      introElapsedRef.current = Math.min(duration, introElapsedRef.current + dt);
      const rawT = introElapsedRef.current / duration;
      introProgressRef.current = rawT;

      // Smooth cubic ease-in-out for camera approach
      const eased =
        rawT < 0.5
          ? 4 * rawT * rawT * rawT
          : 1 - Math.pow(-2 * rawT + 2, 3) / 2;

      DESIRED_POS.lerpVectors(START_POS, PORTAL_POS, eased);
      DESIRED_POS.x += Math.sin(rawT * Math.PI) * 3.4;
      DESIRED_TARGET.lerpVectors(START_TARGET, PORTAL_TARGET, eased);

      cam.position.copy(DESIRED_POS);
      cam.lookAt(DESIRED_TARGET);

      if (rawT >= 1 && !introCompletedRef.current) {
        introCompletedRef.current = true;
        onIntroComplete();
      }
      return;
    }

    if (stage === "portal_ready") {
      const t = state.clock.elapsedTime;
      if (!quality.reducedMotion) {
        cam.position.set(
          PORTAL_POS.x + Math.sin(t * 0.35) * 0.45,
          PORTAL_POS.y + Math.cos(t * 0.45) * 0.18,
          PORTAL_POS.z
        );
      }
      cam.lookAt(PORTAL_TARGET);
      return;
    }

    if (stage === "entered") {
      if (enterAnimRef.current.active) {
        const dur = 1.25;
        enterAnimRef.current.elapsed = Math.min(
          dur,
          enterAnimRef.current.elapsed + dt
        );
        const p = enterAnimRef.current.elapsed / dur;
        const eased = 1 - Math.pow(1 - p, 3);
        cam.position.lerpVectors(PORTAL_POS, HUB_POS, eased);
        if (controlsRef.current) {
          controlsRef.current.target.set(...HUB_CAMERA_DEFAULT.target);
          controlsRef.current.update();
        }
        if (p >= 1) {
          enterAnimRef.current.active = false;
        }
        return;
      }

      if (focusAnimRef.current.active) {
        const dur = 1.1;
        focusAnimRef.current.elapsed = Math.min(
          dur,
          focusAnimRef.current.elapsed + dt
        );
        const p = focusAnimRef.current.elapsed / dur;
        const eased = 1 - Math.pow(1 - p, 3);
        cam.position.lerpVectors(
          focusAnimRef.current.fromPos,
          focusAnimRef.current.toPos,
          eased
        );
        if (controlsRef.current) {
          controlsRef.current.target.lerpVectors(
            focusAnimRef.current.fromTarget,
            focusAnimRef.current.toTarget,
            eased
          );
          controlsRef.current.update();
        }
        if (p >= 1) {
          focusAnimRef.current.active = false;
        }
        return;
      }

      // Keyboard WASD / Arrow navigation
      const keys = keysPressedRef.current;
      if (keys.size > 0 && controlsRef.current) {
        const moveSpeed = 9 * dt;
        cam.getWorldDirection(FORWARD_VEC);
        FORWARD_VEC.y = 0;
        if (FORWARD_VEC.lengthSq() > 0.0001) FORWARD_VEC.normalize();
        RIGHT_VEC.crossVectors(FORWARD_VEC, UP_VEC).normalize();

        let dx = 0;
        let dz = 0;
        if (keys.has("w") || keys.has("arrowup")) {
          dx += FORWARD_VEC.x * moveSpeed;
          dz += FORWARD_VEC.z * moveSpeed;
        }
        if (keys.has("s") || keys.has("arrowdown")) {
          dx -= FORWARD_VEC.x * moveSpeed;
          dz -= FORWARD_VEC.z * moveSpeed;
        }
        if (keys.has("d") || keys.has("arrowright")) {
          dx += RIGHT_VEC.x * moveSpeed;
          dz += RIGHT_VEC.z * moveSpeed;
        }
        if (keys.has("a") || keys.has("arrowleft")) {
          dx -= RIGHT_VEC.x * moveSpeed;
          dz -= RIGHT_VEC.z * moveSpeed;
        }

        if (dx !== 0 || dz !== 0) {
          const nextTargetX = THREE.MathUtils.clamp(
            controlsRef.current.target.x + dx,
            -38,
            38
          );
          const nextTargetZ = THREE.MathUtils.clamp(
            controlsRef.current.target.z + dz,
            -40,
            32
          );
          const appliedDx = nextTargetX - controlsRef.current.target.x;
          const appliedDz = nextTargetZ - controlsRef.current.target.z;

          controlsRef.current.target.x += appliedDx;
          controlsRef.current.target.z += appliedDz;
          cam.position.x += appliedDx;
          cam.position.z += appliedDz;
          controlsRef.current.update();
        }
      }
    }
  });

  if (stage !== "entered") return null;

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.06}
      enablePan={!quality.isMobile}
      panSpeed={0.65}
      rotateSpeed={quality.isMobile ? 0.65 : 0.78}
      zoomSpeed={0.85}
      minDistance={4.5}
      maxDistance={48}
      minPolarAngle={0.28}
      maxPolarAngle={Math.PI / 2 - 0.06}
      target={HUB_CAMERA_DEFAULT.target}
      onStart={() => {
        focusAnimRef.current.active = false;
        enterAnimRef.current.active = false;
      }}
    />
  );
}

interface CinematicIntroOverlayProps {
  stage: ExperienceStage;
  isReturningVisitor: boolean;
  onSkipIntro: () => void;
  onEnterExperience: () => void;
  onSwitchTo2D: () => void;
}

export default function CinematicIntroOverlay({
  stage,
  isReturningVisitor,
  onSkipIntro,
  onEnterExperience,
  onSwitchTo2D,
}: CinematicIntroOverlayProps) {
  useEffect(() => {
    if (stage !== "portal_ready") return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag !== "BUTTON" && tag !== "A") {
          e.preventDefault();
          onEnterExperience();
        }
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [stage, onEnterExperience]);

  if (stage === "entered" || stage === "loading") return null;

  return (
    <div className="fixed inset-0 z-30 pointer-events-none flex flex-col justify-between p-4 sm:p-8 select-none">
      {/* Top Bar Spacer + Skip Control during active camera flight */}
      <div className="flex items-start justify-end pt-14 sm:pt-16">
        {stage === "intro" && (
          <button
            type="button"
            onClick={onSkipIntro}
            className="pointer-events-auto inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#070b16]/80 hover:bg-[#0f172a] border border-white/15 hover:border-cyan-400/50 text-xs font-mono text-gray-200 hover:text-cyan-300 backdrop-blur-md shadow-xl transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-cyan-400"
          >
            <span>Skip Intro</span>
            <FastForward className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Portal Reveal Lockup */}
      {stage === "portal_ready" && (
        <div className="my-auto flex flex-col items-center text-center px-2 animate-in fade-in duration-700">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#070b16]/75 border border-cyan-400/30 backdrop-blur-md mb-4">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
            <span className="text-[10px] sm:text-xs font-mono uppercase tracking-[0.28em] text-cyan-300">
              {isReturningVisitor ? "Welcome Back, Explorer" : "Dimensional Gateway Online"}
            </span>
          </div>

          <h1 className="text-4xl sm:text-6xl md:text-7xl font-black tracking-[0.22em] text-white drop-shadow-[0_4px_32px_rgba(34,211,238,0.35)] pl-[0.22em]">
            CODEVERSE
          </h1>

          <div className="w-32 sm:w-44 h-px bg-linear-to-r from-transparent via-cyan-400 to-transparent my-4 opacity-80" />

          <p className="text-xs sm:text-sm md:text-base font-mono tracking-[0.24em] text-cyan-100/90 uppercase max-w-xl">
            A DIGITAL UNIVERSE BUILT THROUGH CODE.
          </p>

          <p className="mt-3 text-xs sm:text-sm text-gray-300/85 max-w-md font-sans">
            Interactive 3D developer universe of{" "}
            <span className="text-white font-semibold">Ganganathan</span> —
            Full-Stack &amp; 3D Web Engineer.
          </p>

          <div className="mt-7 flex flex-col sm:flex-row items-center gap-3 pointer-events-auto">
            <button
              type="button"
              onClick={onEnterExperience}
              className="group relative inline-flex items-center gap-3 px-7 py-3.5 rounded-full bg-linear-to-r from-cyan-400 via-blue-500 to-violet-500 text-slate-950 font-mono font-extrabold text-xs sm:text-sm tracking-[0.2em] uppercase shadow-[0_0_32px_rgba(34,211,238,0.45)] hover:shadow-[0_0_44px_rgba(34,211,238,0.7)] hover:scale-[1.03] active:scale-[0.98] transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-cyan-300"
            >
              <span>ENTER EXPERIENCE</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </button>

            <button
              type="button"
              onClick={onSwitchTo2D}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-[#070b16]/80 hover:bg-white/10 border border-white/15 text-xs font-mono text-gray-300 hover:text-white backdrop-blur-md transition-colors cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5 text-cyan-400" />
              <span>Classic 2D View</span>
            </button>
          </div>
        </div>
      )}

      {/* Bottom Cinematic Cue */}
      <div className="pb-2 text-center">
        {stage === "intro" ? (
          <p className="text-[11px] font-mono tracking-[0.25em] uppercase text-cyan-300/75 animate-pulse">
            Aligning Nexus Architecture...
          </p>
        ) : (
          <p className="text-[10px] font-mono tracking-widest uppercase text-gray-400/80">
            Press Enter or click above to enter the Nexus
          </p>
        )}
      </div>
    </div>
  );
}
