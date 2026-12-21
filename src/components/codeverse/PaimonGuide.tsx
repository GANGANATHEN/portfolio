"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Html, useAnimations, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import {
  Compass,
  MessageCircle,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import { CODEVERSE_PALETTE, CODEVERSE_ZONES, DRACO_DECODER_PATH } from "./constants";
import { PAIMON_DIALOGUES, PAIMON_ZONE_HINTS } from "./paimonDialogue";
import type {
  CompanionAction,
  DeviceQualityProfile,
  ExperienceStage,
  PaimonTopicId,
  ZoneId,
} from "./types";

interface Paimon3DProps {
  quality: DeviceQualityProfile;
  stage: ExperienceStage;
  activeZone: ZoneId;
  isGuideOpen: boolean;
  companionModelPath?: string;
  onToggleGuide: () => void;
}

const TARGET_POS = new THREE.Vector3();
const CURRENT_POS = new THREE.Vector3(3.8, 1.4, 3.2);
const TEMP_SCALE = new THREE.Vector3();

function findClipName(available: string[], keyword: string): string | null {
  const lower = keyword.toLowerCase();
  const exact = available.find((n) => n.toLowerCase() === lower);
  if (exact) return exact;
  return available.find((n) => n.toLowerCase().includes(lower)) ?? available[0] ?? null;
}

/**
 * Modular Rigged & Animated 3D Companion Component.
 * Currently uses Quaternius's CC0 Mako GLB (58 skeletal bones, 14 animation clips)
 * with smooth crossFade blending, procedural celestial hover aura, and camera orientation.
 * Can be swapped cleanly via `companionModelPath` if a custom character GLB is supplied.
 */
export function Paimon3DEntity({
  quality,
  stage,
  activeZone,
  isGuideOpen,
  companionModelPath = "/models/companion-mako.glb",
  onToggleGuide,
}: Paimon3DProps) {
  const rootRef = useRef<THREE.Group>(null);
  const modelWrapRef = useRef<THREE.Group>(null);
  const auraRingRef = useRef<THREE.Mesh>(null);
  const { scene, animations } = useGLTF(companionModelPath, DRACO_DECODER_PATH);
  const { actions, names } = useAnimations(animations, modelWrapRef);

  const [hovered, setHovered] = useState(false);
  const [currentAction, setCurrentAction] = useState<CompanionAction>("Idle");
  const actionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevZoneRef = useRef<ZoneId>(activeZone);

  // Configure shadows & emissive highlight subtly on loaded mesh
  useEffect(() => {
    scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = quality.enableShadows;
        mesh.receiveShadow = quality.enableShadows;
      }
    });
  }, [scene, quality.enableShadows]);

  // Compute companion anchor near the currently active zone
  const desiredWorldAnchor = useMemo<[number, number, number]>(() => {
    const z = CODEVERSE_ZONES.find((item) => item.id === activeZone);
    if (!z || z.id === "hub") {
      return [3.9, 1.35, 3.4];
    }
    return [z.position[0] + 3.4, z.position[1] + 1.45, z.position[2] + 3.2];
  }, [activeZone]);

  // Trigger travel -> arrival celebration animation when zone changes
  useEffect(() => {
    if (prevZoneRef.current !== activeZone && stage === "entered") {
      prevZoneRef.current = activeZone;
      if (actionTimerRef.current) clearTimeout(actionTimerRef.current);
      const t1 = setTimeout(() => setCurrentAction("Jump"), 0);
      actionTimerRef.current = setTimeout(() => {
        setCurrentAction("Yes");
        actionTimerRef.current = setTimeout(() => {
          setCurrentAction("Idle");
        }, 1250);
      }, 650);
      return () => {
        clearTimeout(t1);
        if (actionTimerRef.current) clearTimeout(actionTimerRef.current);
      };
    }
  }, [activeZone, stage]);

  // Trigger Wave when guide opens
  useEffect(() => {
    if (isGuideOpen && stage === "entered") {
      if (actionTimerRef.current) clearTimeout(actionTimerRef.current);
      const t1 = setTimeout(() => setCurrentAction("Wave"), 0);
      actionTimerRef.current = setTimeout(() => setCurrentAction("Idle"), 1600);
      return () => {
        clearTimeout(t1);
        if (actionTimerRef.current) clearTimeout(actionTimerRef.current);
      };
    }
  }, [isGuideOpen, stage]);

  // Cross-fade skeletal animation clips smoothly
  useEffect(() => {
    const clipName = findClipName(names, currentAction);
    if (!clipName) return;
    const next = actions[clipName];
    if (!next) return;

    next.reset().fadeIn(0.28).play();
    return () => {
      next.fadeOut(0.28);
    };
  }, [actions, names, currentAction]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    if (!rootRef.current) return;

    const visible = stage === "entered" || stage === "portal_ready";
    const targetScale = visible ? (quality.isMobile ? 0.92 : 1.05) : 0.001;
    rootRef.current.scale.lerp(
      TEMP_SCALE.set(targetScale, targetScale, targetScale),
      0.14
    );

    if (!visible) return;

    // Glide smoothly toward active zone's companion anchor
    TARGET_POS.set(
      desiredWorldAnchor[0],
      desiredWorldAnchor[1] + (quality.reducedMotion ? 0 : Math.sin(t * 1.9) * 0.18),
      desiredWorldAnchor[2]
    );
    CURRENT_POS.lerp(TARGET_POS, 1 - Math.exp(-3.2 * dt));
    rootRef.current.position.copy(CURRENT_POS);

    // Orient toward visitor camera smoothly
    if (modelWrapRef.current) {
      const dx = state.camera.position.x - CURRENT_POS.x;
      const dz = state.camera.position.z - CURRENT_POS.z;
      const targetAngle = Math.atan2(dx, dz);
      // Smooth angle wrap lerp
      let diff = targetAngle - modelWrapRef.current.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      modelWrapRef.current.rotation.y += diff * Math.min(1, dt * 4.5);
    }

    if (auraRingRef.current && !quality.reducedMotion) {
      auraRingRef.current.rotation.z = t * 0.85;
    }
  });

  const handleClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    if (stage !== "entered") return;
    if (actionTimerRef.current) clearTimeout(actionTimerRef.current);
    setCurrentAction("Wave");
    actionTimerRef.current = setTimeout(() => setCurrentAction("Idle"), 1600);
    onToggleGuide();
  };

  return (
    <group
      ref={rootRef}
      position={[3.8, 1.4, 3.2]}
      name="PaimonCompanionRig"
      onClick={handleClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        if (stage === "entered") {
          setHovered(true);
          document.body.style.cursor = "pointer";
        }
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = "auto";
      }}
    >
      {/* Rigged Animated GLB Model */}
      <group ref={modelWrapRef}>
        <primitive object={scene} scale={0.78} position={[0, -0.55, 0]} />
      </group>

      {/* Subtle Celestial Levitation Halo Pedestal */}
      <mesh
        ref={auraRingRef}
        position={[0, -0.62, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <ringGeometry args={[0.42, 0.54, 32]} />
        <meshBasicMaterial
          color={hovered || isGuideOpen ? "#a5f3fc" : CODEVERSE_PALETTE.cyan}
          transparent
          opacity={hovered || isGuideOpen ? 0.85 : 0.45}
          side={THREE.DoubleSide}
        />
      </mesh>

      <pointLight
        position={[0, 0.4, 0.5]}
        intensity={hovered || isGuideOpen ? 1.8 : 0.9}
        distance={5.5}
        color={CODEVERSE_PALETTE.cyan}
      />

      {stage === "entered" && hovered && !isGuideOpen && (
        <Html position={[0, 1.35, 0]} center distanceFactor={14}>
          <div className="pointer-events-none select-none px-3 py-1 rounded-full bg-[#070b16]/90 border border-cyan-400/60 text-[10px] font-mono font-bold text-cyan-200 whitespace-nowrap shadow-xl">
            Companion Guide • Click to talk
          </div>
        </Html>
      )}
    </group>
  );
}

useGLTF.preload("/models/companion-mako.glb", DRACO_DECODER_PATH);

interface PaimonDialogueCardProps {
  isOpen: boolean;
  topic: PaimonTopicId;
  activeZone: ZoneId;
  onSelectTopic: (topic: PaimonTopicId) => void;
  onClose: () => void;
  onReturnToHub: () => void;
}

export function PaimonDialogueCard({
  isOpen,
  topic,
  activeZone,
  onSelectTopic,
  onClose,
  onReturnToHub,
}: PaimonDialogueCardProps) {
  if (!isOpen) return null;

  const entry = PAIMON_DIALOGUES[topic];
  const zoneHint = PAIMON_ZONE_HINTS[activeZone];
  const topics = Object.values(PAIMON_DIALOGUES);

  return (
    <aside
      aria-label="Guide Companion Dialogue"
      className="fixed bottom-20 left-3 right-3 sm:left-6 sm:right-auto sm:bottom-6 sm:w-96 z-40 rounded-2xl bg-[#070b16]/92 backdrop-blur-xl border border-cyan-400/35 shadow-2xl shadow-cyan-950/50 p-4 text-white animate-in fade-in slide-in-from-bottom-3 duration-200 pointer-events-auto"
    >
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-linear-to-br from-cyan-400/25 to-violet-500/25 border border-cyan-400/40 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 text-cyan-300" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-mono uppercase tracking-widest text-cyan-400 truncate">
              Modular Companion • Local Guide
            </p>
            <h2 className="text-xs sm:text-sm font-bold text-white truncate">
              {entry.title}
            </h2>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Minimize guide"
          className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5 my-2.5">
        {topics.map((item) => {
          const selected = item.id === topic;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTopic(item.id)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-mono transition-colors cursor-pointer ${
                selected
                  ? "bg-cyan-400 text-slate-950 font-bold"
                  : "bg-white/5 hover:bg-white/10 text-gray-300 border border-white/10"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="space-y-2 text-xs sm:text-[13px] text-gray-200 leading-relaxed max-h-44 overflow-y-auto custom-scrollbar pr-1">
        {zoneHint ? (
          <div className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-400/25 text-cyan-100">
            <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider text-cyan-300 mb-1">
              <Compass className="w-3 h-3" /> Active Zone Telemetry
            </span>
            <p>{zoneHint}</p>
          </div>
        ) : null}

        {entry.lines.map((line, i) => (
          <p key={i}>{line}</p>
        ))}
      </div>

      <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onReturnToHub}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-mono text-gray-200 hover:text-cyan-300 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Center Hub</span>
        </button>
        <span className="inline-flex items-center gap-1 text-[10px] font-mono text-gray-400">
          <MessageCircle className="w-3 h-3 text-cyan-400" />
          CC0 Rig • Swappable
        </span>
      </div>
    </aside>
  );
}
