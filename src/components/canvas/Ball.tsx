"use client";
import React, { Suspense, useState } from "react";
import { Canvas } from "@react-three/fiber";
import {
  Decal,
  Float,
  OrbitControls,
  PerspectiveCamera,
  View,
  useTexture,
} from "@react-three/drei";
import CanvasLoader from "../Loader";
import {
  createSafeWebGLRenderer,
  CanvasPreload,
  ThreeErrorBoundary,
  useHasMounted,
  useWebGLAvailability,
  useCanvasLifecycleDiagnostics,
  WebGLContextGuard,
} from "./webglUtils";

const Ball = ({ imgUrl }: { imgUrl: string | { src: string } }) => {
  const texturePath = typeof imgUrl === "object" ? imgUrl.src : imgUrl;

  const [decal] = useTexture([texturePath]);

  return (
    <Float speed={1.75} rotationIntensity={1} floatIntensity={2}>
      <ambientLight intensity={0.85} />
      <directionalLight position={[0, 0, 1.2]} intensity={1.8} />
      <directionalLight position={[0, 1, -1]} intensity={0.8} />
      <mesh castShadow receiveShadow scale={2.75}>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial
          color="#ffffff"
          roughness={0.25}
          metalness={0.08}
          polygonOffset
          polygonOffsetFactor={-5}
          flatShading
        />
        <Decal
          position={[0, 0, 1]}
          rotation={[2 * Math.PI, 0, 6.25]}
          scale={1}
          map={decal}
        />
      </mesh>
    </Float>
  );
};

/**
 * Renders a single interactive 3D tech ball inside a shared WebGL Canvas via <View>.
 * Avoids allocating 14 separate WebGL contexts on the page.
 */
export const BallViewSlot = ({
  icon,
  fallback,
}: {
  icon: string;
  fallback: React.ReactNode;
}) => {
  const [slotEl, setSlotEl] = useState<HTMLDivElement | null>(null);
  const [textureFailed, setTextureFailed] = useState(false);

  if (textureFailed) {
    return <>{fallback}</>;
  }

  return (
    <div
      ref={setSlotEl}
      className="w-full h-full relative"
      style={{ touchAction: "pan-y" }}
    >
      <View className="w-full h-full">
        <ThreeErrorBoundary onError={() => setTextureFailed(true)}>
          <Suspense fallback={null}>
            <PerspectiveCamera makeDefault position={[0, 0, 5]} fov={75} />
            {slotEl && <OrbitControls enableZoom={false} domElement={slotEl} />}
            <Ball imgUrl={icon} />
          </Suspense>
        </ThreeErrorBoundary>
      </View>
    </div>
  );
};

/**
 * Single shared WebGL Canvas serving all BallViewSlot instances in the Tech section.
 */
export const TechBallsCanvas = ({
  eventSource,
  isInView,
  onWebGLError,
}: {
  eventSource: HTMLElement | null;
  isInView: boolean;
  onWebGLError: () => void;
}) => {
  const mounted = useHasMounted();
  const webglAvailable = useWebGLAvailability();
  const [hasContext, setHasContext] = useState(true);
  useCanvasLifecycleDiagnostics("Tech Balls", mounted && webglAvailable === true && Boolean(eventSource) && hasContext);

  if (!mounted || webglAvailable !== true || !eventSource || !hasContext) {
    return null;
  }

  const handleFailure = () => {
    setHasContext(false);
    onWebGLError();
  };

  return (
    <div className="fixed inset-0 pointer-events-none z-10" aria-hidden="true">
      <Canvas
        frameloop={isInView ? "always" : "demand"}
        dpr={[1, 2]}
        eventSource={eventSource}
        gl={(defaultProps) =>
          createSafeWebGLRenderer(
            defaultProps,
            {
              antialias: true,
              alpha: true,
              preserveDrawingBuffer: false,
              powerPreference: "high-performance",
              failIfMajorPerformanceCaveat: false,
            },
            handleFailure
          )
        }
        onCreated={(state) => {
          state.gl.setClearColor(0x000000, 0);
        }}
        style={{
          width: "100%",
          height: "100%",
          pointerEvents: "none",
          background: "transparent",
        }}
      >
        <WebGLContextGuard onPermanentLoss={handleFailure} />
        <View.Port />
        <CanvasPreload all />
      </Canvas>
    </div>
  );
};

/**
 * Standalone single-ball Canvas preserved for backwards compatibility.
 */
const BallCanvas = ({
  icon,
  fallback,
}: {
  icon: string;
  fallback?: React.ReactNode;
}) => {
  const mounted = useHasMounted();
  const webglAvailable = useWebGLAvailability();
  const [webglFailed, setWebglFailed] = useState(false);
  useCanvasLifecycleDiagnostics("Standalone Ball", mounted && webglAvailable === true && !webglFailed);

  if (!mounted || webglAvailable === null) {
    return null;
  }

  if (!webglAvailable || webglFailed) {
    return <>{fallback ?? null}</>;
  }

  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 2]}
      gl={(defaultProps) =>
        createSafeWebGLRenderer(
          defaultProps,
          {
            preserveDrawingBuffer: false,
            antialias: true,
            alpha: true,
            powerPreference: "high-performance",
            failIfMajorPerformanceCaveat: false,
          },
          () => setWebglFailed(true)
        )
      }
      onCreated={(state) => {
        state.gl.setClearColor(0x000000, 0);
        state.gl.domElement.style.setProperty("touch-action", "pan-y", "important");
      }}
      style={{ touchAction: "pan-y" }}
    >
      <WebGLContextGuard onPermanentLoss={() => setWebglFailed(true)} />
      <ThreeErrorBoundary onError={() => setWebglFailed(true)}>
        <Suspense fallback={<CanvasLoader />}>
          <OrbitControls enableZoom={false} />
          <Ball imgUrl={icon} />
        </Suspense>
        <CanvasPreload all />
      </ThreeErrorBoundary>
    </Canvas>
  );
};

export default BallCanvas;
