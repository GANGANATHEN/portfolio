"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Html, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { CODEVERSE_PALETTE, DRACO_DECODER_PATH } from "../constants";
import type { DeviceQualityProfile, ExperienceStage } from "../types";

interface OriginCoreZoneProps {
  position: [number, number, number];
  quality: DeviceQualityProfile;
  stage: ExperienceStage;
  isActive: boolean;
  onActivateCore: () => void;
  onSelectMilestone: (index: number) => void;
}

const ORIGIN_MILESTONES = [
  { label: "IMUII Tech", sub: "Front-End Dev (Apr 2025–Present)", angle: 0.4 },
  { label: "B.E. CSE", sub: "P.S.R. Engg • 9.1 CGPA", angle: 1.95 },
  { label: "Eminent", sub: "Web Dev Internship", angle: 3.55 },
  { label: "6+ Certs", sub: "AWS • IBM • Cisco • Red Hat", angle: 5.1 },
];

export default function OriginCoreZone({
  position,
  quality,
  stage,
  isActive,
  onActivateCore,
  onSelectMilestone,
}: OriginCoreZoneProps) {
  const { scene: platformScene } = useGLTF("/models/scifi-platform-center.glb", DRACO_DECODER_PATH);
  const { scene: columnScene } = useGLTF("/models/scifi-column-astra.glb", DRACO_DECODER_PATH);
  const { scene: computerScene } = useGLTF("/models/scifi-computer.glb", DRACO_DECODER_PATH);
  const { scene: crystalScene } = useGLTF("/models/crystal-cluster.glb", DRACO_DECODER_PATH);

  const platform = useMemo(() => platformScene.clone(true), [platformScene]);
  const columns = useMemo(
    () => [0, 1, 2, 3].map(() => columnScene.clone(true)),
    [columnScene]
  );
  const terminal = useMemo(() => computerScene.clone(true), [computerScene]);
  const crystal = useMemo(() => crystalScene.clone(true), [crystalScene]);

  const crystalRef = useRef<THREE.Group>(null);
  const haloRef = useRef<THREE.Mesh>(null);
  const [coreHovered, setCoreHovered] = useState(false);
  const [hoveredMilestone, setHoveredMilestone] = useState<number | null>(null);

  useEffect(() => {
    [platform, ...columns, terminal, crystal].forEach((obj) => {
      obj.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          child.castShadow = quality.enableShadows;
          child.receiveShadow = quality.enableShadows;
        }
      });
    });
  }, [platform, columns, terminal, crystal, quality.enableShadows]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    if (crystalRef.current && !quality.reducedMotion) {
      crystalRef.current.rotation.y += dt * (isActive || coreHovered ? 0.95 : 0.35);
      crystalRef.current.position.y = 2.0 + Math.sin(t * 1.8) * 0.16;
    }
    if (haloRef.current && !quality.reducedMotion) {
      haloRef.current.rotation.z -= dt * 0.45;
    }
  });

  return (
    <group position={position} name="Zone01_OriginCore">
      {/* Main Sanctuary Platform */}
      <primitive object={platform} scale={2.5} position={[0, -0.2, 0]} />

      {/* 4 Framing Astra Columns */}
      {columns.map((col, idx) => {
        const a = (idx / 4) * Math.PI * 2 + Math.PI / 4;
        const r = 4.2;
        return (
          <primitive
            key={idx}
            object={col}
            position={[Math.cos(a) * r, -0.1, Math.sin(a) * r]}
            rotation={[0, -a + Math.PI / 2, 0]}
            scale={0.85}
          />
        );
      })}

      {/* Identity Terminal Console */}
      <primitive
        object={terminal}
        position={[0, 0.05, 3.1]}
        rotation={[0, Math.PI, 0]}
        scale={1.15}
      />

      {/* Interactive Central Resonance Crystal Core */}
      <group
        ref={crystalRef}
        position={[0, 2.0, 0]}
        onClick={(e) => {
          e.stopPropagation();
          if (stage === "entered") onActivateCore();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          if (stage === "entered") {
            setCoreHovered(true);
            document.body.style.cursor = "pointer";
          }
        }}
        onPointerOut={() => {
          setCoreHovered(false);
          document.body.style.cursor = "auto";
        }}
      >
        <primitive object={crystal} scale={0.75} />
        <mesh>
          <octahedronGeometry args={[1.15, 0]} />
          <meshBasicMaterial
            color={CODEVERSE_PALETTE.cyan}
            wireframe
            transparent
            opacity={isActive || coreHovered ? 0.55 : 0.22}
          />
        </mesh>
      </group>

      {/* Orbital Sanctuary Halo */}
      <mesh ref={haloRef} position={[0, 0.14, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.3, 2.45, 48]} />
        <meshBasicMaterial
          color={CODEVERSE_PALETTE.cyan}
          transparent
          opacity={isActive ? 0.85 : 0.45}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Interactive Career & Education Milestone Pylons */}
      {ORIGIN_MILESTONES.map((m, idx) => {
        const r = 3.1;
        const x = Math.cos(m.angle) * r;
        const z = Math.sin(m.angle) * r;
        const hovered = hoveredMilestone === idx;
        return (
          <group
            key={m.label}
            position={[x, 1.0, z]}
            onClick={(e) => {
              e.stopPropagation();
              if (stage === "entered") onSelectMilestone(idx);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              if (stage === "entered") {
                setHoveredMilestone(idx);
                document.body.style.cursor = "pointer";
              }
            }}
            onPointerOut={() => {
              setHoveredMilestone((p) => (p === idx ? null : p));
              document.body.style.cursor = "auto";
            }}
          >
            <mesh>
              <cylinderGeometry args={[0.18, 0.26, 1.4, 8]} />
              <meshStandardMaterial
                color="#0f172a"
                metalness={0.85}
                roughness={0.22}
              />
            </mesh>
            <mesh position={[0, 0.95, 0]}>
              <octahedronGeometry args={[hovered ? 0.28 : 0.2, 0]} />
              <meshStandardMaterial
                color={CODEVERSE_PALETTE.cyan}
                emissive={CODEVERSE_PALETTE.cyan}
                emissiveIntensity={hovered ? 1.8 : 0.9}
              />
            </mesh>
            {(isActive || hovered) && stage === "entered" && (
              <Html position={[0, 1.55, 0]} center distanceFactor={14}>
                <div className="pointer-events-none select-none px-2.5 py-1 rounded-lg bg-[#070b16]/90 border border-cyan-400/40 text-center whitespace-nowrap shadow-lg">
                  <span className="block text-[10px] font-mono font-bold text-cyan-300">
                    {m.label}
                  </span>
                  <span className="block text-[9px] text-gray-300">{m.sub}</span>
                </div>
              </Html>
            )}
          </group>
        );
      })}

      <pointLight
        position={[0, 2.8, 0]}
        intensity={isActive ? 3.2 : 1.6}
        distance={14}
        color={CODEVERSE_PALETTE.cyan}
      />

      {stage === "entered" && !isActive && (
        <Html position={[0, 4.2, 0]} center distanceFactor={20}>
          <div className="pointer-events-none select-none px-3 py-1 rounded-full bg-[#070b16]/85 border border-cyan-400/40 text-[10px] font-mono text-cyan-300 whitespace-nowrap">
            01 • Origin Core (About Me)
          </div>
        </Html>
      )}
    </group>
  );
}
