"use client";
import React, { useEffect, useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";

const emptySubscribe = () => () => {};

/**
 * Hydration-safe mounted hook without synchronous setState in useEffect.
 */
export function useHasMounted(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

/**
 * Error boundary safe inside React Three Fiber's custom reconciler tree.
 * Returns null inside the Three scene graph and notifies parent DOM fallback state.
 */
export class ThreeErrorBoundary extends React.Component<
  { onError?: () => void; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { onError?: () => void; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.warn("[WebGL Scene Error]:", error);
    this.props.onError?.();
  }

  render() {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}

/**
 * Minimal no-op renderer stub returned ONLY during the single commit before
 * React unmounts <Canvas> upon WebGL failure, preventing R3F's async configure()
 * promise from throwing an uncaught promise rejection.
 */
function createNoopWebGLRenderer(
  canvas: HTMLCanvasElement | EventTarget
): THREE.WebGLRenderer {
  const clearColor = new THREE.Color(0x000000);
  const noop = () => {};

  const stub = {
    domElement: canvas as HTMLCanvasElement,
    isNoopRenderer: true,
    outputColorSpace: THREE.SRGBColorSpace,
    toneMapping: THREE.ACESFilmicToneMapping,
    toneMappingExposure: 1,
    autoClear: true,
    shadowMap: {
      enabled: false,
      type: THREE.PCFSoftShadowMap,
      needsUpdate: false,
    },
    xr: {
      enabled: false,
      isPresenting: false,
      addEventListener: noop,
      removeEventListener: noop,
      setAnimationLoop: noop,
    },
    renderLists: {
      dispose: noop,
    },
    capabilities: {
      maxTextures: 16,
      maxVertexTextures: 16,
      getMaxAnisotropy: () => 1,
    },
    extensions: {
      get: () => null,
      has: () => false,
    },
    info: {
      render: { frame: 0, calls: 0, triangles: 0, points: 0, lines: 0 },
      memory: { geometries: 0, textures: 0 },
      reset: noop,
    },
    state: {
      buffers: {
        depth: { setMask: noop },
      },
    },
    render: noop,
    compile: noop,
    clear: noop,
    setSize: noop,
    setPixelRatio: noop,
    setClearColor: noop,
    getClearColor: (target: THREE.Color) => target.copy(clearColor),
    getClearAlpha: () => 0,
    setViewport: noop,
    setScissor: noop,
    setScissorTest: noop,
    getRenderTarget: () => null,
    setRenderTarget: noop,
    getActiveCubeFace: () => 0,
    getActiveMipmapLevel: () => 0,
    getContext: () => null,
    dispose: noop,
    forceContextLoss: noop,
  };

  return stub as unknown as THREE.WebGLRenderer;
}

export type SafeRendererDefaultProps = Omit<THREE.WebGLRendererParameters, "canvas"> & {
  canvas: HTMLCanvasElement | EventTarget;
};

/**
 * Safely instantiates THREE.WebGLRenderer inside R3F's gl factory.
 * Logs errors explicitly and delegates to fallback state if WebGL context
 * creation is blocked or unavailable on the device.
 */
export function createSafeWebGLRenderer(
  defaultProps: SafeRendererDefaultProps,
  options: THREE.WebGLRendererParameters = {},
  onInitError?: (error: unknown) => void
): THREE.WebGLRenderer {
  if (typeof window === "undefined" || typeof WebGLRenderingContext === "undefined") {
    const err = new Error("WebGLRenderingContext is unavailable in this environment.");
    console.warn("[WebGL] Context unavailable:", err.message);
    onInitError?.(err);
    return createNoopWebGLRenderer(defaultProps.canvas);
  }

  try {
    return new THREE.WebGLRenderer({
      ...defaultProps,
      failIfMajorPerformanceCaveat: false,
      ...options,
    });
  } catch (err) {
    console.warn("[WebGL] Error creating WebGL context; activating fallback UI:", err);
    onInitError?.(err);
    return createNoopWebGLRenderer(defaultProps.canvas);
  }
}

interface WebGLContextGuardProps {
  onContextLost?: () => void;
  onContextRestored?: () => void;
  onPermanentLoss?: () => void;
  disposeProceduralObjects?: boolean;
}

/**
 * Manages WebGL context loss/restoration events and proper GPU resource disposal
 * on component unmount.
 */
export function WebGLContextGuard({
  onContextLost,
  onContextRestored,
  onPermanentLoss,
  disposeProceduralObjects = false,
}: WebGLContextGuardProps) {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const invalidate = useThree((state) => state.invalidate);

  const callbacksRef = useRef({ onContextLost, onContextRestored, onPermanentLoss });
  useEffect(() => {
    callbacksRef.current = { onContextLost, onContextRestored, onPermanentLoss };
  });

  useEffect(() => {
    const isStub = (gl as unknown as { isNoopRenderer?: boolean }).isNoopRenderer;
    const canvas = gl?.domElement;
    if (isStub || !canvas) return;

    let isDisposing = false;
    let recoveryTimer: ReturnType<typeof setTimeout> | null = null;

    const handleContextLost = (event: Event) => {
      if (isDisposing) return;
      // Required by the WebGL spec so the browser attempts context restoration
      event.preventDefault();
      console.warn("[WebGL] Context lost. Waiting for GPU restoration...");
      callbacksRef.current.onContextLost?.();

      if (recoveryTimer) clearTimeout(recoveryTimer);
      recoveryTimer = setTimeout(() => {
        if (!isDisposing) {
          console.warn("[WebGL] Context was not restored; switching to fallback UI.");
          callbacksRef.current.onPermanentLoss?.();
        }
      }, 1500);
    };

    const handleContextRestored = () => {
      if (isDisposing) return;
      if (recoveryTimer) {
        clearTimeout(recoveryTimer);
        recoveryTimer = null;
      }
      console.info("[WebGL] Context restored.");
      invalidate();
      callbacksRef.current.onContextRestored?.();
    };

    canvas.addEventListener("webglcontextlost", handleContextLost, false);
    canvas.addEventListener("webglcontextrestored", handleContextRestored, false);

    return () => {
      isDisposing = true;
      if (recoveryTimer) {
        clearTimeout(recoveryTimer);
        recoveryTimer = null;
      }

      canvas.removeEventListener("webglcontextlost", handleContextLost, false);
      canvas.removeEventListener("webglcontextrestored", handleContextRestored, false);

      if (disposeProceduralObjects && scene) {
        try {
          scene.traverse((obj) => {
            const mesh = obj as THREE.Mesh;
            if (mesh.geometry && typeof mesh.geometry.dispose === "function") {
              mesh.geometry.dispose();
            }
            if (mesh.material) {
              const materials = Array.isArray(mesh.material)
                ? mesh.material
                : [mesh.material];
              for (const mat of materials) {
                if (mat && typeof mat.dispose === "function") {
                  mat.dispose();
                }
              }
            }
          });
        } catch {
          // Ignore disposal errors during unmount
        }
      }

      try {
        gl.renderLists?.dispose?.();
        gl.dispose?.();
      } catch {
        // Ignore renderer disposal errors during unmount
      }
    };
  }, [gl, scene, invalidate, disposeProceduralObjects]);

  return null;
}
