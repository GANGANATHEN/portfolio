"use client";
import React, { Suspense, lazy, useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useAnimations, useGLTF, useTexture } from "@react-three/drei";
import * as THREE from "three";
import { ThreeErrorBoundary } from "../canvas/webglUtils";
import { CODEVERSE_PALETTE, CODEVERSE_ZONES, DRACO_DECODER_PATH } from "./constants";
import { createEnergyFlowMaterial, createPortalVortexMaterial } from "./shaders";
import type { CodeverseZoneMeta, DeviceQualityProfile, ExperienceStage, ZoneId } from "./types";

const OriginCoreZone = lazy(() => import("./zones/OriginCoreZone"));
const SkillNetworkZone = lazy(() => import("./zones/SkillNetworkZone"));
const ProjectVaultZone = lazy(() => import("./zones/ProjectVaultZone"));
const ProcessDimensionZone = lazy(() => import("./zones/ProcessDimensionZone"));
const ConnectionGateZone = lazy(() => import("./zones/ConnectionGateZone"));

interface WorldEnvironmentProps {
  quality: DeviceQualityProfile;
  stage: ExperienceStage;
  introProgressRef: React.MutableRefObject<number>;
  activeZone: ZoneId;
  selectedSkill: string | null;
  selectedProjectName: string | null;
  selectedProcessId: string;
  isGateOpen: boolean;
  onSelectZone: (zone: CodeverseZoneMeta) => void;
  onSelectSkill: (skill: string) => void;
  onSelectProject: (name: string) => void;
  onSelectProcess: (id: string) => void;
  onToggleGate: () => void;
}

const TEMP_MATRIX = new THREE.Matrix4();
const TEMP_POS = new THREE.Vector3();
const TEMP_QUAT = new THREE.Quaternion();
const TEMP_EULER = new THREE.Euler();
const TEMP_SCALE = new THREE.Vector3(1, 1, 1);

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function easeOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - clamped, 3);
}

/** Procedural deep-space starfield & orbiting energy motes. */
function CosmicParticles({
  quality,
  introProgressRef,
}: {
  quality: DeviceQualityProfile;
  introProgressRef: React.MutableRefObject<number>;
}) {
  const starPointsRef = useRef<THREE.Points>(null);
  const flowPointsRef = useRef<THREE.Points>(null);

  const { starGeometry, starMaterial } = useMemo(() => {
    const rand = seededRandom(42079);
    const count = quality.starCount;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const palette = [
      new THREE.Color("#e0f2fe"),
      new THREE.Color(CODEVERSE_PALETTE.cyan),
      new THREE.Color(CODEVERSE_PALETTE.electricBlue),
      new THREE.Color(CODEVERSE_PALETTE.violet),
      new THREE.Color(CODEVERSE_PALETTE.amber),
    ];

    for (let i = 0; i < count; i++) {
      const radius = 38 + rand() * 72;
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.cos(phi) * 0.72 + 4;
      positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);

      const roll = rand();
      const chosen =
        roll < 0.45
          ? palette[0]
          : roll < 0.7
            ? palette[1]
            : roll < 0.85
              ? palette[2]
              : roll < 0.95
                ? palette[3]
                : palette[4];

      colors[i * 3] = chosen.r;
      colors[i * 3 + 1] = chosen.g;
      colors[i * 3 + 2] = chosen.b;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geom.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: quality.isMobile ? 0.28 : 0.22,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });

    return { starGeometry: geom, starMaterial: mat };
  }, [quality.isMobile, quality.starCount]);

  const { flowGeometry, flowMaterial, flowMeta } = useMemo(() => {
    const rand = seededRandom(99173);
    const count = quality.flowMoteCount;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const radii = new Float32Array(count);
    const angles = new Float32Array(count);
    const speeds = new Float32Array(count);
    const yOffsets = new Float32Array(count);

    const cCyan = new THREE.Color(CODEVERSE_PALETTE.cyan);
    const cViolet = new THREE.Color(CODEVERSE_PALETTE.violet);
    const cAmber = new THREE.Color(CODEVERSE_PALETTE.amber);

    for (let i = 0; i < count; i++) {
      const r = 8 + rand() * 28;
      const a = rand() * Math.PI * 2;
      const y = (rand() - 0.5) * 9 + 2.5;

      radii[i] = r;
      angles[i] = a;
      speeds[i] = (0.06 + rand() * 0.14) * (i % 2 === 0 ? 1 : -0.7);
      yOffsets[i] = y;

      positions[i * 3] = Math.cos(a) * r;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = Math.sin(a) * r;

      const c = i % 7 === 0 ? cAmber : i % 3 === 0 ? cViolet : cCyan;
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geom.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: quality.isMobile ? 0.2 : 0.16,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });

    return {
      flowGeometry: geom,
      flowMaterial: mat,
      flowMeta: { count, radii, angles, speeds, yOffsets },
    };
  }, [quality.flowMoteCount, quality.isMobile]);

  useEffect(() => {
    return () => {
      starGeometry.dispose();
      starMaterial.dispose();
      flowGeometry.dispose();
      flowMaterial.dispose();
    };
  }, [starGeometry, starMaterial, flowGeometry, flowMaterial]);

  useFrame((state, delta) => {
    const progress = introProgressRef.current;
    const clampedDelta = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    if (starPointsRef.current) {
      const mat = starPointsRef.current.material as THREE.PointsMaterial;
      mat.opacity = 0.25 + easeOutCubic(progress) * 0.65;
      if (!quality.reducedMotion) {
        starPointsRef.current.rotation.y += clampedDelta * 0.01;
      }
    }

    if (flowPointsRef.current) {
      const mat = flowPointsRef.current.material as THREE.PointsMaterial;
      mat.opacity = easeOutCubic(Math.max(0, (progress - 0.12) / 0.88)) * 0.78;
      if (!quality.reducedMotion) {
        const posAttr = flowPointsRef.current.geometry.getAttribute(
          "position"
        ) as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        for (let i = 0; i < flowMeta.count; i++) {
          const a = flowMeta.angles[i] + flowMeta.speeds[i] * t;
          const r = flowMeta.radii[i];
          arr[i * 3] = Math.cos(a) * r;
          arr[i * 3 + 1] = flowMeta.yOffsets[i] + Math.sin(t * 0.55 + i * 0.35) * 0.4;
          arr[i * 3 + 2] = Math.sin(a) * r;
        }
        posAttr.needsUpdate = true;
      }
    }
  });

  return (
    <group name="CosmicAtmosphere">
      <points ref={starPointsRef} geometry={starGeometry} material={starMaterial} frustumCulled={false} />
      <points ref={flowPointsRef} geometry={flowGeometry} material={flowMaterial} frustumCulled={false} />
    </group>
  );
}

/**
 * Central Nexus Hub built with real PBR-textured Quaternius + Kenney GLB models,
 * animated Primary Ion Drive reactor core, Poly Haven PBR surfaces, and GLSL shaders.
 */
function CentralNexusHub({
  quality,
  introProgressRef,
}: {
  quality: DeviceQualityProfile;
  introProgressRef: React.MutableRefObject<number>;
}) {
  const { scene: ionScene, animations: ionAnims } = useGLTF(
    "/models/primary-ion-drive.glb",
    DRACO_DECODER_PATH
  );
  const { scene: doorFrameScene } = useGLTF(
    "/models/scifi-door-frame.glb",
    DRACO_DECODER_PATH
  );
  const { scene: centerPlateScene } = useGLTF(
    "/models/scifi-platform-center.glb",
    DRACO_DECODER_PATH
  );
  const { scene: columnScene } = useGLTF(
    "/models/scifi-column-astra.glb",
    DRACO_DECODER_PATH
  );
  const { scene: corridorScene } = useGLTF(
    "/models/kenney-corridor-wide.glb",
    DRACO_DECODER_PATH
  );
  const { scene: prismScene } = useGLTF(
    "/models/crystal-prism.glb",
    DRACO_DECODER_PATH
  );

  // Poly Haven CC0 PBR surface maps
  const [
    metalDiff,
    metalNor,
    metalRough,
    slateDiff,
    slateNor,
    slateRough,
  ] = useTexture([
    "/textures/blue_metal_diff_1k.jpg",
    "/textures/blue_metal_nor_1k.jpg",
    "/textures/blue_metal_rough_1k.jpg",
    "/textures/slate_diff_1k.jpg",
    "/textures/slate_nor_1k.jpg",
    "/textures/slate_rough_1k.jpg",
  ]);

  const ionGroupRef = useRef<THREE.Group>(null);
  const hubGroupRef = useRef<THREE.Group>(null);
  const vortexMeshRef = useRef<THREE.Mesh>(null);
  const conduitsGroupRef = useRef<THREE.Group>(null);
  const metalMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const slateMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const instancedShardsRef = useRef<THREE.InstancedMesh>(null);
  const { actions: ionActions, names: ionNames } = useAnimations(ionAnims, ionGroupRef);

  useEffect(() => {
    const metalMat = metalMatRef.current;
    if (metalMat) {
      if (metalMat.map) metalMat.map.colorSpace = THREE.SRGBColorSpace;
      [metalMat.map, metalMat.normalMap, metalMat.roughnessMap].forEach((tex) => {
        if (!tex) return;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(3, 3);
        tex.needsUpdate = true;
      });
    }
    const slateMat = slateMatRef.current;
    if (slateMat) {
      if (slateMat.map) slateMat.map.colorSpace = THREE.SRGBColorSpace;
      [slateMat.map, slateMat.normalMap, slateMat.roughnessMap].forEach((tex) => {
        if (!tex) return;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(2, 6);
        tex.needsUpdate = true;
      });
    }
  }, []);

  const archFrame = useMemo(() => doorFrameScene.clone(true), [doorFrameScene]);
  const basePlate = useMemo(() => centerPlateScene.clone(true), [centerPlateScene]);
  const approachCorridor = useMemo(() => corridorScene.clone(true), [corridorScene]);
  const spireColumns = useMemo(
    () => [0, 1, 2, 3, 4, 5].map(() => columnScene.clone(true)),
    [columnScene]
  );
  const spireCrystals = useMemo(
    () => [0, 1, 2, 3, 4, 5].map(() => prismScene.clone(true)),
    [prismScene]
  );

  // Extract first mesh geometry from crystal-prism for InstancedMesh floating cosmic shards
  const shardGeometry = useMemo(() => {
    let geom: THREE.BufferGeometry | null = null;
    prismScene.traverse((c) => {
      if (!geom && (c as THREE.Mesh).isMesh) {
        geom = (c as THREE.Mesh).geometry;
      }
    });
    return geom ?? new THREE.OctahedronGeometry(0.25, 0);
  }, [prismScene]);

  const vortexMat = useMemo(
    () => createPortalVortexMaterial(CODEVERSE_PALETTE.cyan, CODEVERSE_PALETTE.violet),
    []
  );

  const conduitData = useMemo(() => {
    return CODEVERSE_ZONES.filter((z) => z.id !== "hub").map((zone) => {
      const start = new THREE.Vector3(0, -0.25, 0);
      const end = new THREE.Vector3(zone.position[0], zone.position[1] - 0.35, zone.position[2]);
      const mid = start.clone().lerp(end, 0.5);
      mid.y -= 1.4;
      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      return {
        id: zone.id,
        geometry: new THREE.TubeGeometry(curve, quality.isMobile ? 22 : 36, 0.08, 8, false),
        material: createEnergyFlowMaterial(zone.accentHex),
      };
    });
  }, [quality.isMobile]);

  // Play Primary Ion Drive embedded GLB animation
  useEffect(() => {
    const clip = ionNames[0] ? ionActions[ionNames[0]] : null;
    if (!clip || quality.reducedMotion) return;
    clip.reset().fadeIn(0.4).play();
    return () => {
      clip.fadeOut(0.3);
    };
  }, [ionActions, ionNames, quality.reducedMotion]);

  // Configure shadows on Hub meshes
  useEffect(() => {
    [ionScene, archFrame, basePlate, approachCorridor, ...spireColumns].forEach((obj) => {
      obj.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) {
          c.castShadow = quality.enableShadows;
          c.receiveShadow = quality.enableShadows;
        }
      });
    });
  }, [ionScene, archFrame, basePlate, approachCorridor, spireColumns, quality.enableShadows]);

  // Position 18 instanced crystal shards orbiting the outer cosmic canopy
  const shardCount = 18;
  useEffect(() => {
    const inst = instancedShardsRef.current;
    if (!inst) return;
    const rand = seededRandom(7731);
    for (let i = 0; i < shardCount; i++) {
      const a = (i / shardCount) * Math.PI * 2;
      const r = 13 + rand() * 8;
      const y = 3.5 + rand() * 6.5;
      TEMP_POS.set(Math.cos(a) * r, y, Math.sin(a) * r);
      TEMP_EULER.set(rand() * 0.6, a, rand() * 0.6);
      TEMP_QUAT.setFromEuler(TEMP_EULER);
      const s = 0.28 + rand() * 0.35;
      TEMP_SCALE.set(s, s, s);
      TEMP_MATRIX.compose(TEMP_POS, TEMP_QUAT, TEMP_SCALE);
      inst.setMatrixAt(i, TEMP_MATRIX);
    }
    inst.instanceMatrix.needsUpdate = true;
  }, []);

  useEffect(() => {
    return () => {
      vortexMat.dispose();
      conduitData.forEach((c) => {
        c.geometry.dispose();
        c.material.dispose();
      });
    };
  }, [vortexMat, conduitData]);

  useFrame((state) => {
    const p = introProgressRef.current;
    const reveal = easeOutCubic(Math.max(0, (p - 0.15) / 0.85));
    const t = state.clock.elapsedTime;

    if (vortexMeshRef.current) {
      const mat = vortexMeshRef.current.material as THREE.ShaderMaterial;
      mat.uniforms.uTime.value = t;
      mat.uniforms.uIntensity.value = 0.4 + reveal * 0.75;
    }

    if (conduitsGroupRef.current) {
      conduitsGroupRef.current.children.forEach((child) => {
        const mesh = child as THREE.Mesh;
        const mat = mesh.material as THREE.ShaderMaterial;
        if (mat?.uniforms?.uTime) {
          mat.uniforms.uTime.value = t;
          mat.uniforms.uActive.value = 0.25 + reveal * 0.65;
        }
      });
    }

    if (hubGroupRef.current) {
      hubGroupRef.current.position.y = -1.6 + reveal * 1.6;
    }

    if (instancedShardsRef.current && !quality.reducedMotion) {
      instancedShardsRef.current.rotation.y = t * 0.04;
    }
  });

  return (
    <group ref={hubGroupRef} name="CentralNexusHub">
      {/* Main PBR Blue-Metal Orbital Nexus Deck */}
      <mesh position={[0, -0.35, 0]} receiveShadow={quality.enableShadows}>
        <cylinderGeometry args={[7.4, 8.2, 0.5, 16]} />
        <meshStandardMaterial
          ref={metalMatRef}
          map={metalDiff}
          normalMap={metalNor}
          roughnessMap={metalRough}
          color="#64748b"
          metalness={0.82}
          roughness={0.32}
        />
      </mesh>

      {/* Quaternius Center Platform Plate */}
      <primitive object={basePlate} scale={3.2} position={[0, -0.1, 0]} />

      {/* Reflective Obsidian / Slate Approach Walkway (Ref 4 Top-Left Inspired) */}
      <mesh position={[0, -0.16, 8.8]} receiveShadow={quality.enableShadows}>
        <boxGeometry args={[4.4, 0.22, 13.5]} />
        <meshStandardMaterial
          ref={slateMatRef}
          map={slateDiff}
          normalMap={slateNor}
          roughnessMap={slateRough}
          color="#475569"
          metalness={0.55}
          roughness={0.22}
        />
      </mesh>

      {/* Walkway Controlled Amber & Cyan Trim Lights */}
      <mesh position={[-2.1, -0.04, 8.8]}>
        <boxGeometry args={[0.08, 0.04, 13.2]} />
        <meshBasicMaterial color={CODEVERSE_PALETTE.amber} />
      </mesh>
      <mesh position={[2.1, -0.04, 8.8]}>
        <boxGeometry args={[0.08, 0.04, 13.2]} />
        <meshBasicMaterial color={CODEVERSE_PALETTE.cyan} />
      </mesh>

      {/* Kenney Wide Sci-Fi Approach Portal Frame */}
      <primitive
        object={approachCorridor}
        position={[0, -0.1, 10.5]}
        scale={[1.8, 1.8, 2.2]}
      />

      {/* Monumental Quaternius Portal Arch */}
      <primitive
        object={archFrame}
        position={[0, -0.1, -1.5]}
        scale={[2.1, 2.1, 1.8]}
      />

      {/* Animated Primary Ion Drive Reactor Core (CC-BY-4.0) */}
      <group ref={ionGroupRef} position={[0, 2.4, -0.2]}>
        <primitive object={ionScene} scale={1.15} />
      </group>

      {/* Custom GLSL Cosmic Portal Vortex Behind Core */}
      <mesh ref={vortexMeshRef} position={[0, 2.5, -1.45]} material={vortexMat}>
        <circleGeometry args={[3.4, 56]} />
      </mesh>

      {/* 6 Flanking Astra Spires Crowned with Crystal Prisms */}
      {spireColumns.map((col, idx) => {
        const angle = (idx / 6) * Math.PI * 2 + Math.PI / 6;
        const r = 7.6;
        const x = Math.cos(angle) * r;
        const z = Math.sin(angle) * r;
        return (
          <group key={idx} position={[x, -0.1, z]} rotation={[0, -angle + Math.PI / 2, 0]}>
            <primitive object={col} scale={0.9} />
            <primitive
              object={spireCrystals[idx]}
              position={[0, 4.4, 0]}
              scale={0.35}
            />
          </group>
        );
      })}

      {/* Instanced Floating Crystal Shards in Cosmic Canopy */}
      <instancedMesh
        ref={instancedShardsRef}
        args={[shardGeometry, undefined, shardCount]}
      >
        <meshStandardMaterial
          color="#a5f3fc"
          emissive={CODEVERSE_PALETTE.cyan}
          emissiveIntensity={0.65}
          metalness={0.35}
          roughness={0.18}
          transparent
          opacity={0.85}
        />
      </instancedMesh>

      {/* Five Animated GLSL Conduit Pathways Linking Zones */}
      <group ref={conduitsGroupRef}>
        {conduitData.map((c) => (
          <mesh key={c.id} geometry={c.geometry} material={c.material} />
        ))}
      </group>
    </group>
  );
}

export default function WorldEnvironment({
  quality,
  stage,
  introProgressRef,
  activeZone,
  selectedSkill,
  selectedProjectName,
  selectedProcessId,
  isGateOpen,
  onSelectZone,
  onSelectSkill,
  onSelectProject,
  onSelectProcess,
  onToggleGate,
}: WorldEnvironmentProps) {
  const zoneMap = useMemo(() => {
    const m = new Map<ZoneId, CodeverseZoneMeta>();
    CODEVERSE_ZONES.forEach((z) => m.set(z.id, z));
    return m;
  }, []);

  const originMeta = zoneMap.get("origin-core")!;
  const skillMeta = zoneMap.get("skill-network")!;
  const projectMeta = zoneMap.get("project-vault")!;
  const processMeta = zoneMap.get("process-dimension")!;
  const gateMeta = zoneMap.get("connection-gate")!;

  return (
    <>
      <color attach="background" args={[CODEVERSE_PALETTE.voidBg]} />
      <fogExp2 attach="fog" args={[CODEVERSE_PALETTE.fogColor, 0.011]} />

      {/* Calibrated Cosmic Lighting */}
      <ambientLight intensity={0.45} color="#cbd5e1" />
      <hemisphereLight args={["#38bdf8", "#050814", 0.65]} />
      <directionalLight
        position={[18, 28, 16]}
        intensity={1.75}
        color="#bae6fd"
        castShadow={quality.enableShadows}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={1}
        shadow-camera-far={85}
        shadow-camera-left={-28}
        shadow-camera-right={28}
        shadow-camera-top={28}
        shadow-camera-bottom={-28}
      />
      <pointLight position={[0, 3.2, 0.5]} intensity={3.5} distance={24} color="#22d3ee" />
      <pointLight position={[0, 2.2, 10]} intensity={1.1} distance={16} color="#f59e0b" />

      <CosmicParticles quality={quality} introProgressRef={introProgressRef} />

      <ThreeErrorBoundary>
        <Suspense fallback={null}>
          <CentralNexusHub quality={quality} introProgressRef={introProgressRef} />
        </Suspense>
      </ThreeErrorBoundary>

      {/* Lazy-Loaded Five Distinct Codeverse Zones */}
      <ThreeErrorBoundary>
        <Suspense fallback={null}>
          <OriginCoreZone
            position={originMeta.position}
            quality={quality}
            stage={stage}
            isActive={activeZone === "origin-core"}
            onActivateCore={() => onSelectZone(originMeta)}
            onSelectMilestone={() => onSelectZone(originMeta)}
          />
        </Suspense>
      </ThreeErrorBoundary>

      <ThreeErrorBoundary>
        <Suspense fallback={null}>
          <SkillNetworkZone
            position={skillMeta.position}
            quality={quality}
            stage={stage}
            isActive={activeZone === "skill-network"}
            selectedSkill={selectedSkill}
            onSelectSkill={(name) => {
              onSelectSkill(name);
              if (activeZone !== "skill-network") onSelectZone(skillMeta);
            }}
          />
        </Suspense>
      </ThreeErrorBoundary>

      <ThreeErrorBoundary>
        <Suspense fallback={null}>
          <ProjectVaultZone
            position={projectMeta.position}
            quality={quality}
            stage={stage}
            isActive={activeZone === "project-vault"}
            selectedProjectName={selectedProjectName}
            onSelectProject={(name) => {
              onSelectProject(name);
              if (activeZone !== "project-vault") onSelectZone(projectMeta);
            }}
          />
        </Suspense>
      </ThreeErrorBoundary>

      <ThreeErrorBoundary>
        <Suspense fallback={null}>
          <ProcessDimensionZone
            position={processMeta.position}
            quality={quality}
            stage={stage}
            isActive={activeZone === "process-dimension"}
            selectedStageId={selectedProcessId}
            onSelectStage={(id) => {
              onSelectProcess(id);
              if (activeZone !== "process-dimension") onSelectZone(processMeta);
            }}
          />
        </Suspense>
      </ThreeErrorBoundary>

      <ThreeErrorBoundary>
        <Suspense fallback={null}>
          <ConnectionGateZone
            position={gateMeta.position}
            quality={quality}
            stage={stage}
            isActive={activeZone === "connection-gate"}
            isGateOpen={isGateOpen}
            onToggleGate={() => {
              onToggleGate();
              if (activeZone !== "connection-gate") onSelectZone(gateMeta);
            }}
          />
        </Suspense>
      </ThreeErrorBoundary>
    </>
  );
}
