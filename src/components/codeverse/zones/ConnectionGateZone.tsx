"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Html, useAnimations, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { CODEVERSE_PALETTE, DRACO_DECODER_PATH } from "../constants";
import { createPortalVortexMaterial } from "../shaders";
import type { DeviceQualityProfile, ExperienceStage } from "../types";

interface ConnectionGateZoneProps {
  position: [number, number, number];
  quality: DeviceQualityProfile;
  stage: ExperienceStage;
  isActive: boolean;
  isGateOpen: boolean;
  onToggleGate: () => void;
}

export default function ConnectionGateZone({
  position,
  quality,
  stage,
  isActive,
  isGateOpen,
  onToggleGate,
}: ConnectionGateZoneProps) {
  const { scene: gateDoorScene, animations: doorAnims } = useGLTF(
    "/models/kenney-gate-door.glb",
    DRACO_DECODER_PATH
  );
  const { scene: lasersScene } = useGLTF("/models/kenney-gate-lasers.glb", DRACO_DECODER_PATH);
  const { scene: arcaneGateScene } = useGLTF("/models/arcane-gate.glb", DRACO_DECODER_PATH);
  const { scene: dishScene } = useGLTF("/models/kenney-satellite-dish.glb", DRACO_DECODER_PATH);
  const { scene: computerScene } = useGLTF("/models/scifi-computer.glb", DRACO_DECODER_PATH);
  const { scene: platformScene } = useGLTF("/models/scifi-platform-center.glb", DRACO_DECODER_PATH);

  const doorWrapRef = useRef<THREE.Group>(null);
  const vortexMeshRef = useRef<THREE.Mesh>(null);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  // Retain useAnimations hook signature while driving LoopOnce cleanly via local mixer
  useAnimations(doorAnims, doorWrapRef);

  const lasers = useMemo(() => lasersScene.clone(true), [lasersScene]);
  const arcaneGate = useMemo(() => arcaneGateScene.clone(true), [arcaneGateScene]);
  const dishLeft = useMemo(() => dishScene.clone(true), [dishScene]);
  const dishRight = useMemo(() => dishScene.clone(true), [dishScene]);
  const terminal = useMemo(() => computerScene.clone(true), [computerScene]);
  const platform = useMemo(() => platformScene.clone(true), [platformScene]);

  const vortexMat = useMemo(
    () => createPortalVortexMaterial(CODEVERSE_PALETTE.emerald, CODEVERSE_PALETTE.cyan),
    []
  );
  const dishLeftRef = useRef<THREE.Object3D>(null);
  const dishRightRef = useRef<THREE.Object3D>(null);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    return () => {
      vortexMat.dispose();
    };
  }, [vortexMat]);

  useEffect(() => {
    [gateDoorScene, lasers, arcaneGate, dishLeft, dishRight, terminal, platform].forEach(
      (obj) => {
        obj.traverse((c) => {
          if ((c as THREE.Mesh).isMesh) {
            c.castShadow = quality.enableShadows;
            c.receiveShadow = quality.enableShadows;
          }
        });
      }
    );
  }, [
    gateDoorScene,
    lasers,
    arcaneGate,
    dishLeft,
    dishRight,
    terminal,
    platform,
    quality.enableShadows,
  ]);

  // Play real GLB 'open' / 'close' animations on kenney-gate-door.glb
  useEffect(() => {
    if (!doorWrapRef.current) return;
    const mixer = new THREE.AnimationMixer(doorWrapRef.current);
    mixerRef.current = mixer;
    const targetName = isGateOpen ? "open" : "close";
    const targetClip = doorAnims.find((c) => c.name === targetName);
    if (targetClip) {
      const act = mixer.clipAction(targetClip);
      act.reset();
      act.setLoop(THREE.LoopOnce, 1);
      act.clampWhenFinished = true;
      act.fadeIn(0.2).play();
    }
    return () => {
      mixer.stopAllAction();
      mixerRef.current = null;
    };
  }, [doorAnims, isGateOpen]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    mixerRef.current?.update(dt);

    if (vortexMeshRef.current) {
      const mat = vortexMeshRef.current.material as THREE.ShaderMaterial;
      mat.uniforms.uTime.value = t;
      mat.uniforms.uIntensity.value = isGateOpen ? 1.15 : 0.45;
    }

    if (!quality.reducedMotion) {
      if (dishLeftRef.current) {
        dishLeftRef.current.rotation.y = Math.sin(t * 0.5) * 0.4 + 0.4;
      }
      if (dishRightRef.current) {
        dishRightRef.current.rotation.y = -Math.sin(t * 0.5) * 0.4 - 0.4;
      }
    }
  });

  return (
    <group position={position} name="Zone05_ConnectionGate">
      {/* Main Subspace Platform */}
      <primitive object={platform} scale={2.6} position={[0, -0.35, 0]} />

      {/* Monumental Outer Gate Arch */}
      <primitive object={arcaneGate} scale={1.15} position={[0, -0.2, -1.8]} />

      {/* Animated Airlock Gate Door */}
      <group
        ref={doorWrapRef}
        position={[0, -0.1, 0.4]}
        onClick={(e) => {
          e.stopPropagation();
          if (stage === "entered") onToggleGate();
        }}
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
        <primitive object={gateDoorScene} scale={1.6} />
      </group>

      {/* Laser Gate Frame */}
      <primitive object={lasers} scale={1.6} position={[0, -0.1, 1.8]} />

      {/* Swirling Portal Energy Field Behind Gate */}
      <mesh ref={vortexMeshRef} position={[0, 2.3, -1.1]} material={vortexMat}>
        <circleGeometry args={[2.1, 48]} />
      </mesh>

      {/* Subspace Relay Dishes */}
      <primitive
        ref={dishLeftRef}
        object={dishLeft}
        position={[-4.2, 0.05, 0.8]}
        scale={1.4}
      />
      <primitive
        ref={dishRightRef}
        object={dishRight}
        position={[4.2, 0.05, 0.8]}
        scale={1.4}
      />

      {/* Comms Console */}
      <primitive
        object={terminal}
        position={[2.4, 0.05, 3.2]}
        rotation={[0, -0.45, 0]}
        scale={1.15}
      />

      <pointLight
        position={[0, 3.2, 0.5]}
        intensity={isGateOpen ? 3.8 : 1.8}
        distance={18}
        color={isGateOpen ? CODEVERSE_PALETTE.emerald : CODEVERSE_PALETTE.cyan}
      />

      {stage === "entered" && (hovered || !isActive) && (
        <Html position={[0, 4.7, 0]} center distanceFactor={20}>
          <div className="pointer-events-none select-none px-3 py-1 rounded-full bg-[#070b16]/88 border border-emerald-400/45 text-[10px] font-mono text-emerald-300 whitespace-nowrap">
            05 • Connection Gate ({isGateOpen ? "Portal Open" : "Click Gate to Activate"})
          </div>
        </Html>
      )}
    </group>
  );
}
