"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Html, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { CODEVERSE_PALETTE, DRACO_DECODER_PATH } from "../constants";
import type { DeviceQualityProfile, ExperienceStage } from "../types";

export interface ProcessStageMeta {
  id: string;
  code: string;
  title: string;
  summary: string;
  details: string[];
}

export const PROCESS_STAGES: ProcessStageMeta[] = [
  {
    id: "architecture",
    code: "01",
    title: "Architecture",
    summary: "Modular component trees, clear data boundaries, and scalable Next.js App Router layouts.",
    details: [
      "Separates UI presentation, state orchestration, and API data adapters cleanly.",
      "Preserves backward compatibility and graceful fallbacks across environments.",
    ],
  },
  {
    id: "problem-solving",
    code: "02",
    title: "Problem Solving",
    summary: "Root-cause diagnostics for WebGL contexts, real-time sockets, and browser edge cases.",
    details: [
      "Designs deterministic guards for GPU context loss, viewport keyboards, and session security.",
      "Validates edge conditions with automated Node test suites.",
    ],
  },
  {
    id: "performance",
    code: "03",
    title: "Performance Optimization",
    summary: "Draco + WebP compression, instanced geometry, adaptive DPR, and lazy scene loading.",
    details: [
      "Avoids per-frame allocations and throttles off-screen animations with IntersectionObserver.",
      "Scales particle budgets and post-processing per device tier.",
    ],
  },
  {
    id: "frontend",
    code: "04",
    title: "Frontend Engineering",
    summary: "Interactive 3D worlds and responsive interfaces crafted with React, TypeScript, R3F, and GSAP.",
    details: [
      "Accessible keyboard & touch interactions from 320px mobile to wide desktop displays.",
      "Respects prefers-reduced-motion across every transition.",
    ],
  },
  {
    id: "backend",
    code: "05",
    title: "Backend Integration",
    summary: "REST APIs, authentication, real-time messaging, and persistence with Node.js, Express, MongoDB & Supabase.",
    details: [
      "Production-grade validation, single-active-session enforcement, and email webhooks.",
      "Clean API contracts connecting frontend UX to durable storage.",
    ],
  },
  {
    id: "workflow",
    code: "06",
    title: "Development Workflow",
    summary: "Incremental phased delivery, isolated branching, type safety, linting, and production builds.",
    details: [
      "Verifies TypeScript, ESLint, automated tests, and live browser behavior at every phase.",
      "Maintains clean documentation and asset provenance manifests.",
    ],
  },
];

interface ProcessDimensionZoneProps {
  position: [number, number, number];
  quality: DeviceQualityProfile;
  stage: ExperienceStage;
  isActive: boolean;
  selectedStageId: string;
  onSelectStage: (stageId: string) => void;
}

export default function ProcessDimensionZone({
  position,
  quality,
  stage,
  isActive,
  selectedStageId,
  onSelectStage,
}: ProcessDimensionZoneProps) {
  const { scene: deckScene } = useGLTF("/models/scifi-platform-dark-curve.glb", DRACO_DECODER_PATH);
  const { scene: gearsScene } = useGLTF("/models/gears.glb", DRACO_DECODER_PATH);
  const { scene: generatorScene } = useGLTF("/models/kenney-generator.glb", DRACO_DECODER_PATH);
  const { scene: cablesScene } = useGLTF("/models/kenney-cables.glb", DRACO_DECODER_PATH);
  const { scene: accessScene } = useGLTF("/models/scifi-access-point.glb", DRACO_DECODER_PATH);

  const deckA = useMemo(() => deckScene.clone(true), [deckScene]);
  const deckB = useMemo(() => deckScene.clone(true), [deckScene]);
  const gears = useMemo(() => gearsScene.clone(true), [gearsScene]);
  const generator = useMemo(() => generatorScene.clone(true), [generatorScene]);
  const cablesA = useMemo(() => cablesScene.clone(true), [cablesScene]);
  const cablesB = useMemo(() => cablesScene.clone(true), [cablesScene]);
  const nodes = useMemo(
    () => PROCESS_STAGES.map(() => accessScene.clone(true)),
    [accessScene]
  );

  const gearsGroupRef = useRef<THREE.Group>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  useEffect(() => {
    [deckA, deckB, gears, generator, cablesA, cablesB, ...nodes].forEach((obj) => {
      obj.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) {
          c.castShadow = quality.enableShadows;
          c.receiveShadow = quality.enableShadows;
          // Give gears metallic gold/amber sheen if untextured
          if (obj === gears) {
            const mesh = c as THREE.Mesh;
            mesh.material = new THREE.MeshStandardMaterial({
              color: "#f59e0b",
              metalness: 0.88,
              roughness: 0.24,
              emissive: "#b45309",
              emissiveIntensity: 0.22,
            });
          }
        }
      });
    });
  }, [deckA, deckB, gears, generator, cablesA, cablesB, nodes, quality.enableShadows]);

  useFrame((_, delta) => {
    if (!gearsGroupRef.current || quality.reducedMotion) return;
    const dt = Math.min(delta, 0.05);
    const speed = isActive ? 1.1 : 0.42;
    let idx = 0;
    gears.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.rotation.z += dt * speed * (idx % 2 === 0 ? 1 : -1.25);
        idx += 1;
      }
    });
  });

  return (
    <group position={position} name="Zone04_ProcessDimension">
      {/* Foundry Curve Bridge Decks */}
      <primitive object={deckA} scale={2.2} position={[-1.5, -0.3, 0]} />
      <primitive object={deckB} scale={2.2} position={[1.5, -0.3, 0]} rotation={[0, Math.PI, 0]} />

      {/* Power Generator & Cable Conduits */}
      <primitive object={generator} scale={1.85} position={[0, 0.05, -2.5]} />
      <primitive object={cablesA} scale={1.4} position={[-1.2, 0.02, 0.5]} />
      <primitive object={cablesB} scale={1.4} position={[1.2, 0.02, 0.5]} rotation={[0, Math.PI / 2, 0]} />

      {/* Interlocking Kinetic Gears Mechanism */}
      <group ref={gearsGroupRef} position={[0, 2.3, 0]}>
        <primitive object={gears} scale={0.75} rotation={[0.25, 0, 0]} />
      </group>

      {/* 6 Process Stage Stations */}
      {PROCESS_STAGES.map((ps, idx) => {
        const angle = (idx / PROCESS_STAGES.length) * Math.PI * 2;
        const r = 4.6;
        const x = Math.cos(angle) * r;
        const z = Math.sin(angle) * r;
        const selected = selectedStageId === ps.id;
        const hovered = hoveredId === ps.id;
        const highlighted = selected || hovered;

        return (
          <group
            key={ps.id}
            position={[x, 0.05, z]}
            onClick={(e) => {
              e.stopPropagation();
              if (stage === "entered") onSelectStage(ps.id);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              if (stage === "entered") {
                setHoveredId(ps.id);
                document.body.style.cursor = "pointer";
              }
            }}
            onPointerOut={() => {
              setHoveredId((p) => (p === ps.id ? null : p));
              document.body.style.cursor = "auto";
            }}
          >
            <primitive object={nodes[idx]} scale={1.05} rotation={[0, -angle, 0]} />
            <mesh position={[0, 1.4, 0]}>
              <octahedronGeometry args={[highlighted ? 0.34 : 0.24, 0]} />
              <meshStandardMaterial
                color={CODEVERSE_PALETTE.amber}
                emissive={CODEVERSE_PALETTE.amber}
                emissiveIntensity={highlighted ? 1.8 : 0.8}
              />
            </mesh>
            {(isActive || highlighted) && stage === "entered" && (
              <Html position={[0, 2.15, 0]} center distanceFactor={16}>
                <div
                  className={`pointer-events-none select-none px-2.5 py-0.5 rounded-md border text-[10px] font-mono whitespace-nowrap shadow-md ${
                    highlighted
                      ? "bg-amber-400 text-slate-950 border-white font-bold"
                      : "bg-[#070b16]/88 text-amber-200 border-amber-400/35"
                  }`}
                >
                  {ps.code} • {ps.title}
                </div>
              </Html>
            )}
          </group>
        );
      })}

      <pointLight
        position={[0, 3.6, 0]}
        intensity={isActive ? 3.2 : 1.5}
        distance={16}
        color={CODEVERSE_PALETTE.amber}
      />

      {stage === "entered" && !isActive && (
        <Html position={[0, 4.3, 0]} center distanceFactor={20}>
          <div className="pointer-events-none select-none px-3 py-1 rounded-full bg-[#070b16]/85 border border-amber-400/40 text-[10px] font-mono text-amber-300 whitespace-nowrap">
            04 • Process Dimension (Workflow)
          </div>
        </Html>
      )}
    </group>
  );
}
