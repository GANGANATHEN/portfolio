"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Html, Line, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { technologies } from "@/constants";
import { CODEVERSE_PALETTE, DRACO_DECODER_PATH } from "../constants";
import type { DeviceQualityProfile, ExperienceStage } from "../types";

interface SkillNetworkZoneProps {
  position: [number, number, number];
  quality: DeviceQualityProfile;
  stage: ExperienceStage;
  isActive: boolean;
  selectedSkill: string | null;
  onSelectSkill: (skillName: string) => void;
}

export default function SkillNetworkZone({
  position,
  quality,
  stage,
  isActive,
  selectedSkill,
  onSelectSkill,
}: SkillNetworkZoneProps) {
  const { scene: roundScene } = useGLTF("/models/scifi-platform-round.glb", DRACO_DECODER_PATH);
  const { scene: baseScene } = useGLTF("/models/kenney-platform-large.glb", DRACO_DECODER_PATH);
  const { scene: treeScene } = useGLTF("/models/stylized-tree.glb", DRACO_DECODER_PATH);
  const { scene: bookScene } = useGLTF("/models/fantasy-book-stand.glb", DRACO_DECODER_PATH);

  const deckA = useMemo(() => roundScene.clone(true), [roundScene]);
  const deckB = useMemo(() => baseScene.clone(true), [baseScene]);
  const tree = useMemo(() => treeScene.clone(true), [treeScene]);
  const bookStand = useMemo(() => bookScene.clone(true), [bookScene]);

  const nodesGroupRef = useRef<THREE.Group>(null);
  const [hoveredSkill, setHoveredSkill] = useState<string | null>(null);

  useEffect(() => {
    [deckA, deckB, tree, bookStand].forEach((obj) => {
      obj.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          child.castShadow = quality.enableShadows;
          child.receiveShadow = quality.enableShadows;
        }
      });
    });
  }, [deckA, deckB, tree, bookStand, quality.enableShadows]);

  // Compute orbital coordinates for all 14 real skills
  const skillNodes = useMemo(() => {
    return technologies.map((tech, idx) => {
      const ring = idx < 7 ? 0 : 1;
      const countInRing = 7;
      const localIdx = idx % countInRing;
      const angle = (localIdx / countInRing) * Math.PI * 2 + ring * 0.42;
      const radius = ring === 0 ? 4.3 : 6.1;
      const y = ring === 0 ? 2.2 : 1.35;
      return {
        name: tech.name,
        pos: [Math.cos(angle) * radius, y, Math.sin(angle) * radius] as [
          number,
          number,
          number,
        ],
        anchor: (ring === 0 ? [-1.8, 1.4, 0] : [1.8, 1.4, 0]) as [
          number,
          number,
          number,
        ],
        color: ring === 0 ? CODEVERSE_PALETTE.cyan : CODEVERSE_PALETTE.electricBlue,
      };
    });
  }, []);

  useFrame((state) => {
    if (!nodesGroupRef.current || quality.reducedMotion) return;
    const t = state.clock.elapsedTime;
    nodesGroupRef.current.children.forEach((child, idx) => {
      const node = skillNodes[idx];
      if (!node) return;
      child.position.y = node.pos[1] + Math.sin(t * 1.6 + idx * 0.6) * 0.16;
      child.rotation.y = t * 0.45 + idx;
    });
  });

  return (
    <group position={position} name="Zone02_SkillNetwork">
      {/* Main Sky-Terrace Deck */}
      <primitive object={deckA} scale={2.4} position={[0, -0.3, 0]} />
      <primitive object={deckB} scale={1.8} position={[0, -0.55, 0]} />

      {/* Left Containment Biome: Stylized Tree (UI & Frontend Living Ecosystem) */}
      <group position={[-1.8, 0.35, 0]}>
        <primitive object={tree} scale={0.42} position={[0, -0.25, 0]} />
        <mesh position={[0, 1.05, 0]}>
          <sphereGeometry args={[1.45, 24, 20]} />
          <meshPhysicalMaterial
            color="#67e8f9"
            transparent
            opacity={0.22}
            roughness={0.08}
            metalness={0.05}
            ior={1.35}
          />
        </mesh>
      </group>

      {/* Right Containment Biome: Arcane Tome Lectern (Backend & CS Engineering Core) */}
      <group position={[1.8, 0.35, 0]}>
        <primitive object={bookStand} scale={0.85} position={[0, -0.15, 0]} />
        <mesh position={[0, 1.05, 0]}>
          <sphereGeometry args={[1.35, 24, 20]} />
          <meshPhysicalMaterial
            color="#a78bfa"
            transparent
            opacity={0.22}
            roughness={0.08}
            metalness={0.05}
            ior={1.35}
          />
        </mesh>
      </group>

      {/* Neural Connection Lines */}
      {skillNodes.map((node) => {
        const active = selectedSkill === node.name || hoveredSkill === node.name;
        return (
          <Line
            key={`line-${node.name}`}
            points={[node.anchor, node.pos]}
            color={active ? "#ffffff" : node.color}
            lineWidth={active ? 2 : 1}
            transparent
            opacity={active ? 0.9 : 0.3}
          />
        );
      })}

      {/* 14 Interactive Floating Skill Node Pods */}
      <group ref={nodesGroupRef}>
        {skillNodes.map((node) => {
          const isSelected = selectedSkill === node.name;
          const isHovered = hoveredSkill === node.name;
          const highlighted = isSelected || isHovered;
          return (
            <group
              key={node.name}
              position={node.pos}
              onClick={(e) => {
                e.stopPropagation();
                if (stage === "entered") onSelectSkill(node.name);
              }}
              onPointerOver={(e) => {
                e.stopPropagation();
                if (stage === "entered") {
                  setHoveredSkill(node.name);
                  document.body.style.cursor = "pointer";
                }
              }}
              onPointerOut={() => {
                setHoveredSkill((p) => (p === node.name ? null : p));
                document.body.style.cursor = "auto";
              }}
            >
              <mesh>
                <icosahedronGeometry args={[highlighted ? 0.42 : 0.32, 0]} />
                <meshStandardMaterial
                  color={node.color}
                  emissive={node.color}
                  emissiveIntensity={highlighted ? 1.8 : 0.75}
                  metalness={0.4}
                  roughness={0.2}
                />
              </mesh>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.48, 0.025, 8, 24]} />
                <meshBasicMaterial
                  color={highlighted ? "#ffffff" : node.color}
                  transparent
                  opacity={highlighted ? 0.9 : 0.45}
                />
              </mesh>
              {(isActive || highlighted) && stage === "entered" && (
                <Html position={[0, 0.72, 0]} center distanceFactor={16}>
                  <div
                    className={`pointer-events-none select-none px-2 py-0.5 rounded-md border text-[10px] font-mono whitespace-nowrap shadow-md ${
                      highlighted
                        ? "bg-cyan-400 text-slate-950 border-white font-bold"
                        : "bg-[#070b16]/85 text-cyan-200 border-cyan-400/30"
                    }`}
                  >
                    {node.name}
                  </div>
                </Html>
              )}
            </group>
          );
        })}
      </group>

      <pointLight
        position={[0, 3.6, 0]}
        intensity={isActive ? 3.0 : 1.5}
        distance={16}
        color={CODEVERSE_PALETTE.electricBlue}
      />

      {stage === "entered" && !isActive && (
        <Html position={[0, 4.4, 0]} center distanceFactor={20}>
          <div className="pointer-events-none select-none px-3 py-1 rounded-full bg-[#070b16]/85 border border-blue-400/40 text-[10px] font-mono text-blue-300 whitespace-nowrap">
            02 • Skill Network (Technologies)
          </div>
        </Html>
      )}
    </group>
  );
}
