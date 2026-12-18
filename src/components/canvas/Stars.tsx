'use client';
import { useState, useRef, Suspense } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Points, PointMaterial } from "@react-three/drei";
import * as random from "maath/random";
import type * as THREE from "three";
import {
  createSafeWebGLRenderer,
  CanvasPreload,
  ThreeErrorBoundary,
  useHasMounted,
  useWebGLAvailability,
  useCanvasLifecycleDiagnostics,
  WebGLContextGuard,
} from "./webglUtils";

const Stars = (props: React.ComponentPropsWithoutRef<typeof Points>) => {
  const ref = useRef<THREE.Points>(null);
  // Initial stars sphere setup
  const [sphere] = useState(() =>
    random.inSphere(new Float32Array(5000), { radius: 1.2 }) as Float32Array
  );

  useFrame((_state, delta) => {
    if (ref.current) {
      ref.current.rotation.x -= delta / 10;
      ref.current.rotation.y -= delta / 15;
    }
  });

  return (
    <group rotation={[0, 0, Math.PI / 4]}>
      <Points ref={ref} positions={sphere} stride={3} frustumCulled {...props}>
        <PointMaterial
          transparent
          color="#f272c8"
          size={0.002}
          sizeAttenuation={true}
          depthWrite={false}
        />
      </Points>
    </group>
  );
};

const StarsCanvas = () => {
  const mounted = useHasMounted();
  const webglAvailable = useWebGLAvailability();
  const [webglFailed, setWebglFailed] = useState(false);
  useCanvasLifecycleDiagnostics("Stars", mounted && webglAvailable === true && !webglFailed);

  if (!mounted || webglAvailable !== true || webglFailed) {
    return null;
  }

  return (
    <div className="w-full h-auto absolute inset-0 z-[-1]">
      <Canvas
        camera={{ position: [0, 0, 1] }}
        gl={(defaultProps) =>
          createSafeWebGLRenderer(
            defaultProps,
            {
              preserveDrawingBuffer: false,
              failIfMajorPerformanceCaveat: false,
            },
            () => setWebglFailed(true)
          )
        }
      >
        <WebGLContextGuard onPermanentLoss={() => setWebglFailed(true)} />
        <ThreeErrorBoundary onError={() => setWebglFailed(true)}>
          <Suspense fallback={null}>
            <Stars />
          </Suspense>
          <CanvasPreload all />
        </ThreeErrorBoundary>
      </Canvas>
    </div>
  );
};

export default StarsCanvas;
