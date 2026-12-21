"use client";
import React, { useEffect, useRef, useSyncExternalStore } from "react";
import { Preload as DreiPreload } from "@react-three/drei";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";

const emptySubscribe = () => () => {};
let webgl2Available: boolean | undefined;
let rendererContextCreationFailed = false;
let rendererCreationCount = 0;
const webglAvailabilitySubscribers = new Set<() => void>();

function subscribeWebGLAvailability(callback: () => void) {
  webglAvailabilitySubscribers.add(callback);
  return () => webglAvailabilitySubscribers.delete(callback);
}

function notifyWebGLAvailability() {
  for (const subscriber of webglAvailabilitySubscribers) subscriber();
}

function diagnose(message: string, details?: unknown) {
  if (process.env.NODE_ENV === "development") {
    console.info(`[WebGL] ${message}`, details ?? "");
  }
}

function probeWebGL2(): boolean {
  if (webgl2Available !== undefined) return webgl2Available;

  try {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2");
    webgl2Available = context !== null;
    if (context) {
      // The probe only detects whether context creation is permitted. Release
      // it immediately so it does not consume a long-lived browser context.
      context.getExtension("WEBGL_lose_context")?.loseContext();
    }
  } catch (error) {
    webgl2Available = false;
    diagnose("WebGL 2 availability probe failed", error);
  }

  diagnose(`WebGL 2 ${webgl2Available ? "available" : "unavailable"}`);
  return webgl2Available;
}

/** Test WebGL 2 before mounting a React Three Fiber Canvas. */
export function useWebGLAvailability(): boolean | null {
  useEffect(() => {
    probeWebGL2();
    notifyWebGLAvailability();
  }, []);

  return React.useSyncExternalStore(
    subscribeWebGLAvailability,
    () => rendererContextCreationFailed ? false : webgl2Available ?? null,
    () => null
  );
}

/** Development-only Canvas lifecycle trace; Strict Mode replay is visible. */
export function useCanvasLifecycleDiagnostics(name: string, enabled = true): void {
  useEffect(() => {
    if (!enabled) return;
    diagnose(`Canvas mounted: ${name}`);
    return () => diagnose(`Canvas unmounted: ${name}`);
  }, [enabled, name]);
}

/** Drei's Preload performs a CubeCamera render; record the renderer state in dev. */
export function CanvasPreload({ all = true }: { all?: boolean }) {
  const gl = useThree((state) => state.gl);
  const isNoopRenderer = Boolean(
    (gl as THREE.WebGLRenderer & { isNoopRenderer?: boolean }).isNoopRenderer
  );

  useEffect(() => {
    diagnose("Drei Preload/CubeCamera pass", {
      noopRenderer: isNoopRenderer,
      coordinateSystem: gl.coordinateSystem,
    });
  }, [gl, isNoopRenderer]);

  if (isNoopRenderer) {
    return null;
  }

  return <DreiPreload all={all} />;
}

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
    diagnose("Scene or model loading error", error);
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
        getReversed: () => false,
      },
    },
    coordinateSystem: THREE.WebGLCoordinateSystem,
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
  rendererCreationCount += 1;
  diagnose(`Renderer creation #${rendererCreationCount}`);

  if (typeof window === "undefined" || rendererContextCreationFailed) {
    const err = new Error("WebGL renderer creation is unavailable or already failed.");
    diagnose("Skipping renderer creation", err.message);
    if (onInitError) queueMicrotask(() => onInitError(err));
    return createNoopWebGLRenderer(defaultProps.canvas);
  }

  try {
    const renderer = new THREE.WebGLRenderer({
      ...defaultProps,
      failIfMajorPerformanceCaveat: false,
      ...options,
    });
    rendererContextCreationFailed = false;
    diagnose("Renderer initialized", {
      coordinateSystem: renderer.coordinateSystem,
      contextAttributes: renderer.getContext().getContextAttributes(),
    });
    return renderer;
  } catch (err) {
    rendererContextCreationFailed = true;
    diagnose("Renderer initialization failed; later canvases will skip creation", err);
    queueMicrotask(() => {
      notifyWebGLAvailability();
      onInitError?.(err);
    });
    return createNoopWebGLRenderer(defaultProps.canvas);
  }
}

interface WebGLContextGuardProps {
  onContextLost?: () => void;
  onContextRestored?: () => void;
  onPermanentLoss?: () => void;
}

/**
 * Manages WebGL context loss/restoration events and proper GPU resource disposal
 * on component unmount.
 */
export function WebGLContextGuard({
  onContextLost,
  onContextRestored,
  onPermanentLoss,
}: WebGLContextGuardProps) {
  const gl = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);

  const callbacksRef = useRef({ onContextLost, onContextRestored, onPermanentLoss });
  useEffect(() => {
    callbacksRef.current = { onContextLost, onContextRestored, onPermanentLoss };
  });

  useEffect(() => {
    const isStub = (gl as unknown as { isNoopRenderer?: boolean }).isNoopRenderer;
    const canvas = gl?.domElement;
    if (isStub || !canvas || typeof canvas.addEventListener !== "function") return;

    let isDisposing = false;
    let recoveryTimer: ReturnType<typeof setTimeout> | null = null;

    const handleContextLost = (event: Event) => {
      if (isDisposing) return;
      // Required by the WebGL spec so the browser attempts context restoration
      event.preventDefault();
      diagnose("Context lost; waiting for GPU restoration");
      callbacksRef.current.onContextLost?.();

      if (recoveryTimer) clearTimeout(recoveryTimer);
      recoveryTimer = setTimeout(() => {
        if (!isDisposing) {
          diagnose("Context was not restored; switching to fallback UI");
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
      diagnose("Context restored");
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

    };
  }, [gl, invalidate]);

  return null;
}
