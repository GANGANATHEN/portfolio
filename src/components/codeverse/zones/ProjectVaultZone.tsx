"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Html, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { projects } from "@/constants";
import { CODEVERSE_PALETTE, DRACO_DECODER_PATH } from "../constants";
import type { DeviceQualityProfile, ExperienceStage } from "../types";

interface ProjectVaultZoneProps {
  position: [number, number, number];
  quality: DeviceQualityProfile;
  stage: ExperienceStage;
  isActive: boolean;
  selectedProjectName: string | null;
  onSelectProject: (projectName: string) => void;
}

const FEATURED_ARTIFACT_MODELS = [
  "/models/vr-headset.glb",
  "/models/kenney-craft-racer.glb",
  "/models/crystal-cluster.glb",
  "/models/fantasy-book-stand.glb",
  "/models/kenney-desk-screen.glb",
  "/models/crystal-prism.glb",
];

export default function ProjectVaultZone({
  position,
  quality,
  stage,
  isActive,
  selectedProjectName,
  onSelectProject,
}: ProjectVaultZoneProps) {
  const { scene: corridorScene } = useGLTF("/models/kenney-corridor-wide.glb", DRACO_DECODER_PATH);
  const { scene: pedestalScene } = useGLTF("/models/scifi-item-holder.glb", DRACO_DECODER_PATH);
  const { scene: vrScene } = useGLTF("/models/vr-headset.glb", DRACO_DECODER_PATH);
  const { scene: racerScene } = useGLTF("/models/kenney-craft-racer.glb", DRACO_DECODER_PATH);
  const { scene: clusterScene } = useGLTF("/models/crystal-cluster.glb", DRACO_DECODER_PATH);
  const { scene: bookScene } = useGLTF("/models/fantasy-book-stand.glb", DRACO_DECODER_PATH);
  const { scene: screenScene } = useGLTF("/models/kenney-desk-screen.glb", DRACO_DECODER_PATH);
  const { scene: prismScene } = useGLTF("/models/crystal-prism.glb", DRACO_DECODER_PATH);

  const hall = useMemo(() => corridorScene.clone(true), [corridorScene]);

  // Showcase the 6 signature full-stack/3D projects on physical vitrines (all 13 remain selectable in the Vault Inspector)
  const showcaseProjects = useMemo(() => {
    const priorityNames = [
      "ShaChat",
      "Luxion",
      "Parcelynx",
      "ASTROARCADE",
      "GAMESTA",
      "Portfolio",
    ];
    const picked = priorityNames
      .map((name) => projects.find((p) => p.name === name))
      .filter((p): p is (typeof projects)[number] => Boolean(p));
    return picked.length >= 6 ? picked : projects.slice(0, 6);
  }, []);

  const vitrineData = useMemo(() => {
    const artifactPrototypes = [
      vrScene,
      racerScene,
      clusterScene,
      bookScene,
      screenScene,
      prismScene,
    ];
    const scales = [1.5, 0.72, 0.45, 0.55, 1.35, 0.5];

    return showcaseProjects.map((proj, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const x = (col - 1) * 3.5;
      const z = (row - 0.5) * 4.4;
      return {
        project: proj,
        pedestal: pedestalScene.clone(true),
        artifact: artifactPrototypes[idx % artifactPrototypes.length].clone(true),
        artifactScale: scales[idx % scales.length],
        pos: [x, 0, z] as [number, number, number],
      };
    });
  }, [
    showcaseProjects,
    pedestalScene,
    vrScene,
    racerScene,
    clusterScene,
    bookScene,
    screenScene,
    prismScene,
  ]);

  const artifactRefs = useRef<(THREE.Group | null)[]>([]);
  const domeRefs = useRef<(THREE.Mesh | null)[]>([]);
  const [hoveredName, setHoveredName] = useState<string | null>(null);

  useEffect(() => {
    hall.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) {
        c.receiveShadow = quality.enableShadows;
      }
    });
    vitrineData.forEach((v) => {
      v.pedestal.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) {
          c.castShadow = quality.enableShadows;
          c.receiveShadow = quality.enableShadows;
        }
      });
    });
  }, [hall, vitrineData, quality.enableShadows]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    vitrineData.forEach((v, idx) => {
      const isFocused =
        selectedProjectName === v.project.name || hoveredName === v.project.name;
      const art = artifactRefs.current[idx];
      if (art && !quality.reducedMotion) {
        art.rotation.y += dt * (isFocused ? 1.1 : 0.4);
        art.position.y = 1.6 + Math.sin(t * 1.7 + idx) * 0.09 + (isFocused ? 0.2 : 0);
      }
      const dome = domeRefs.current[idx];
      if (dome) {
        const targetY = isFocused ? 2.25 : 1.75;
        dome.position.y = THREE.MathUtils.lerp(dome.position.y, targetY, 0.12);
      }
    });
  });

  return (
    <group position={position} name="Zone03_ProjectVault">
      {/* Grand Gallery Hall Foundation */}
      <primitive object={hall} scale={[3.4, 2.2, 3.8]} position={[0, -0.35, 0]} />

      {/* 6 Glass Vitrine Pedestals */}
      {vitrineData.map((v, idx) => {
        const isSelected = selectedProjectName === v.project.name;
        const isHovered = hoveredName === v.project.name;
        const highlighted = isSelected || isHovered;

        return (
          <group
            key={v.project.name}
            position={v.pos}
            onClick={(e) => {
              e.stopPropagation();
              if (stage === "entered") onSelectProject(v.project.name);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              if (stage === "entered") {
                setHoveredName(v.project.name);
                document.body.style.cursor = "pointer";
              }
            }}
            onPointerOut={() => {
              setHoveredName((p) => (p === v.project.name ? null : p));
              document.body.style.cursor = "auto";
            }}
          >
            {/* Sci-Fi Item Pedestal */}
            <primitive object={v.pedestal} scale={1.15} position={[0, 0, 0]} />

            {/* Illuminated Base Ring */}
            <mesh position={[0, 0.92, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.58, 0.72, 24]} />
              <meshBasicMaterial
                color={highlighted ? CODEVERSE_PALETTE.cyan : CODEVERSE_PALETTE.violet}
                transparent
                opacity={highlighted ? 0.95 : 0.5}
                side={THREE.DoubleSide}
              />
            </mesh>

            {/* 3D Artifact Inside Glass Vitrine */}
            <group
              ref={(el) => {
                artifactRefs.current[idx] = el;
              }}
              position={[0, 1.6, 0]}
            >
              <primitive object={v.artifact} scale={v.artifactScale} />
            </group>

            {/* Beveled Refractive Glass Containment Vitrine */}
            <mesh
              ref={(el) => {
                domeRefs.current[idx] = el;
              }}
              position={[0, 1.75, 0]}
            >
              <cylinderGeometry args={[0.72, 0.72, 1.55, 6]} />
              <meshPhysicalMaterial
                color={highlighted ? "#a5f3fc" : "#c4b5fd"}
                transparent
                opacity={highlighted ? 0.28 : 0.18}
                roughness={0.08}
                metalness={0.1}
                ior={1.45}
              />
            </mesh>

            {(isActive || highlighted) && stage === "entered" && (
              <Html position={[0, 2.85, 0]} center distanceFactor={16}>
                <div
                  className={`pointer-events-none select-none px-2.5 py-1 rounded-lg border text-[10px] font-mono whitespace-nowrap shadow-lg ${
                    highlighted
                      ? "bg-violet-500 text-white border-cyan-300 font-bold"
                      : "bg-[#070b16]/88 text-violet-200 border-violet-400/35"
                  }`}
                >
                  {v.project.name}
                </div>
              </Html>
            )}
          </group>
        );
      })}

      <pointLight
        position={[0, 4.2, 0]}
        intensity={isActive ? 3.4 : 1.6}
        distance={18}
        color={CODEVERSE_PALETTE.violet}
      />

      {stage === "entered" && !isActive && (
        <Html position={[0, 4.3, 0]} center distanceFactor={20}>
          <div className="pointer-events-none select-none px-3 py-1 rounded-full bg-[#070b16]/85 border border-violet-400/40 text-[10px] font-mono text-violet-300 whitespace-nowrap">
            03 • Project Vault ({projects.length} Projects)
          </div>
        </Html>
      )}
    </group>
  );
}

export { FEATURED_ARTIFACT_MODELS };
