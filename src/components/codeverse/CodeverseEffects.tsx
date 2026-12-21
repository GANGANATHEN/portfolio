"use client";
import React, { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import type { DeviceQualityProfile } from "./types";

/**
 * Loads the Poly Haven CC0 HDRI (/textures/night_env_1k.hdr) via PMREMGenerator
 * directly on the active WebGLRenderer, avoiding Drei's CubeCamera preload path.
 */
export function CodeverseHDREnvironment() {
  const { gl, scene } = useThree();

  useEffect(() => {
    const isNoop = Boolean(
      (gl as THREE.WebGLRenderer & { isNoopRenderer?: boolean }).isNoopRenderer
    );
    if (isNoop) return;

    let disposed = false;
    const pmrem = new THREE.PMREMGenerator(gl);
    pmrem.compileEquirectangularShader();

    let envRenderTarget: THREE.WebGLRenderTarget | null = null;
    const loader = new RGBELoader();

    loader.load(
      "/textures/night_env_1k.hdr",
      (hdrTexture) => {
        if (disposed) {
          hdrTexture.dispose();
          return;
        }
        envRenderTarget = pmrem.fromEquirectangular(hdrTexture);
        hdrTexture.dispose();
        scene.environment = envRenderTarget.texture;
        if ("environmentIntensity" in scene) {
          (scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity = 0.85;
        }
      },
      undefined,
      () => {
        // Non-fatal fallback: scene lights continue illuminating normally
      }
    );

    return () => {
      disposed = true;
      scene.environment = null;
      envRenderTarget?.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  return null;
}

function ActiveBloomComposer() {
  const { gl, scene, camera, size } = useThree();
  const composerRef = useRef<EffectComposer | null>(null);

  useEffect(() => {
    const isNoop = Boolean(
      (gl as THREE.WebGLRenderer & { isNoopRenderer?: boolean }).isNoopRenderer
    );
    if (isNoop) {
      composerRef.current = null;
      return;
    }

    const composer = new EffectComposer(gl);
    const renderPass = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(size.width, size.height),
      0.32,
      0.55,
      0.86
    );
    const outputPass = new OutputPass();

    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    composer.addPass(outputPass);
    composerRef.current = composer;

    return () => {
      composerRef.current = null;
      composer.dispose();
    };
  }, [gl, scene, camera, size.width, size.height]);

  useEffect(() => {
    if (composerRef.current) {
      composerRef.current.setSize(size.width, size.height);
    }
  }, [size.width, size.height]);

  useFrame(() => {
    if (composerRef.current) {
      composerRef.current.render();
    }
  }, 1);

  return null;
}

/**
 * Subtle selective Bloom post-processing using Three.js native EffectComposer.
 * Only mounts ActiveBloomComposer on desktop so mobile/tablet keep R3F default render.
 */
export function CodeversePostProcessing({
  quality,
}: {
  quality: DeviceQualityProfile;
}) {
  if (!quality.enablePostProcessing || quality.reducedMotion) {
    return null;
  }
  return <ActiveBloomComposer />;
}
