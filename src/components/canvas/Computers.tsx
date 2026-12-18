"use client";
import React, { Suspense, useEffect, useRef, useState, type FC } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, useGLTF } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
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

type ComputersProps = {
  isMobile: boolean;
  isTablet: boolean;
  setHovered: (v: boolean) => void;
};

const Computers: FC<ComputersProps> = ({
  isMobile,
  isTablet,
  setHovered,
}) => {
  const { scene } = useGLTF("/desktop_pc/scene.gltf");

  // Dynamic Scale & Position logic
  const getScale = () => {
    if (isMobile) return 0.35;
    if (isTablet) return 0.5;
    return 0.8;
  };

  const getPosition = (): [number, number, number] => {
    if (isMobile) return [0, -2, -0.48];
    if (isTablet) return [0, -3.25, -1];
    return [0, -3.75, -1.5];
  };

  return (
    <group
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      <ambientLight intensity={1.6} />
      <hemisphereLight intensity={2.2} groundColor="#dedede" color="#ffffff" />
      <directionalLight position={[10, 15, 10]} intensity={2.4} castShadow />
      <directionalLight position={[-10, 10, -5]} intensity={1.2} />
      <spotLight
        position={[-20, 50, 30]}
        angle={0.25}
        penumbra={1}
        intensity={3.5}
        castShadow
        shadow-mapSize={1024}
      />
      <pointLight position={[0, 1, 0]} intensity={2.0} />
      <primitive
        object={scene}
        scale={getScale()}
        position={getPosition()}
        rotation={[-0.01, -0.2, -0.12]}
      />
    </group>
  );
};

const WorkstationFallback = () => (
  <div className="w-full h-full flex flex-col items-center justify-center p-6 select-none pointer-events-none">
    <div className="relative w-64 sm:w-84 h-44 sm:h-56 rounded-2xl bg-linear-to-b from-[#151030] to-[#050816] border border-cyan-500/30 shadow-2xl shadow-cyan-500/10 flex flex-col items-center justify-center p-4">
      <div className="w-full h-full rounded-xl bg-black/85 border border-white/10 p-3.5 flex flex-col justify-between font-mono">
        <div className="flex items-center justify-between pb-2 border-b border-white/10">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
          </div>
          <span className="text-[10px] text-cyan-400">~/ganganathan/terminal</span>
        </div>
        <div className="space-y-1.5 text-[11px] text-gray-300">
          <p className="text-cyan-300">$ npx portfolio --interactive</p>
          <p className="text-emerald-400 font-semibold">✔ Full-Stack Architecture Ready</p>
          <p className="text-gray-400">⚡ Next.js • TypeScript • 3D Experiences</p>
        </div>
        <div className="text-[10px] text-gray-500 flex items-center justify-between pt-1 border-t border-white/5">
          <span>Workstation Ready</span>
          <span className="animate-pulse text-cyan-400 font-bold">ONLINE</span>
        </div>
      </div>
      <div className="w-20 h-3 bg-linear-to-b from-gray-700 to-gray-900 rounded-b-md mx-auto" />
      <div className="w-32 h-1 bg-cyan-400/50 rounded-full mx-auto mt-0.5 shadow-xs shadow-cyan-400" />
    </div>
  </div>
);

class ComputersErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return <WorkstationFallback />;
    }
    return this.props.children;
  }
}

interface ControlledOrbitProps {
  onDragChange: (dragging: boolean) => void;
}

const ControlledOrbit: FC<ControlledOrbitProps> = ({ onDragChange }) => {
  const controlsRef = useRef<OrbitControlsImpl>(null);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;

    const domElement = controls.domElement;
    if (!domElement) return;

    // Enforce touch-action: pan-y so mobile browsers natively handle vertical page scrolling
    domElement.style.setProperty("touch-action", "pan-y", "important");

    let startX = 0;
    let startY = 0;
    let isTouch = false;
    let gestureLocked: "horizontal" | "vertical" | null = null;

    const handlePointerDown = (e: PointerEvent) => {
      if (e.pointerType === "touch") {
        isTouch = true;
        startX = e.clientX;
        startY = e.clientY;
        gestureLocked = null;
      } else {
        isTouch = false;
        controls.enableRotate = true;
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!isTouch || gestureLocked !== null) return;

      const deltaX = Math.abs(e.clientX - startX);
      const deltaY = Math.abs(e.clientY - startY);

      // Threshold to detect user intent before locking
      if (deltaX > 6 || deltaY > 6) {
        if (deltaY > deltaX) {
          // Predominantly vertical swipe -> allow page scrolling, disable 3D rotation
          gestureLocked = "vertical";
          controls.enableRotate = false;
        } else {
          // Predominantly horizontal swipe -> intentional 3D computer rotation
          gestureLocked = "horizontal";
          controls.enableRotate = true;
        }
      }
    };

    const handlePointerEnd = () => {
      isTouch = false;
      gestureLocked = null;
      // Re-enable rotation for next interaction
      controls.enableRotate = true;
      onDragChange(false);
    };

    domElement.addEventListener("pointerdown", handlePointerDown, { passive: true });
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerup", handlePointerEnd, { passive: true });
    window.addEventListener("pointercancel", handlePointerEnd, { passive: true });

    return () => {
      domElement.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerEnd);
      window.removeEventListener("pointercancel", handlePointerEnd);
    };
  }, [onDragChange]);

  return (
    <OrbitControls
      ref={controlsRef}
      enableZoom={false}
      enablePan={false}
      enableRotate={true}
      onStart={() => onDragChange(true)}
      onEnd={() => onDragChange(false)}
      maxPolarAngle={Math.PI / 2}
      minPolarAngle={Math.PI / 2}
    />
  );
};

const ComputersCanvas = () => {
  const mounted = useHasMounted();
  const webglAvailable = useWebGLAvailability();
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth <= 500 : false
  );
  const [isTablet, setIsTablet] = useState(() =>
    typeof window !== "undefined"
      ? window.innerWidth <= 1024 && window.innerWidth > 500
      : false
  );
  const [isHovered, setIsHovered] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  useCanvasLifecycleDiagnostics("Computers", mounted && webglAvailable === true && !webglFailed);

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth <= 500;
      const tablet = window.innerWidth <= 1024 && window.innerWidth > 500;
      setIsMobile(mobile);
      setIsTablet(tablet);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  if (!mounted || webglAvailable === null) {
    return (
      <div className="w-full h-full flex items-center justify-center">
        <div className="w-48 h-48 sm:w-64 sm:h-64 rounded-full bg-cyan-500/10 border border-cyan-500/20 animate-pulse" />
      </div>
    );
  }

  if (!webglAvailable || webglFailed) {
    return <WorkstationFallback />;
  }

  return (
    <ComputersErrorBoundary>
      <Canvas
        frameloop="demand"
        shadows
        dpr={[1, 2]}
        camera={{
          position: isMobile ? [15, 3, 5] : [20, 3, 5],
          fov: isMobile ? 35 : 25,
        }}
        gl={(defaultProps) =>
          createSafeWebGLRenderer(
            defaultProps,
            {
              antialias: true,
              preserveDrawingBuffer: false,
              powerPreference: "high-performance",
              alpha: true,
              failIfMajorPerformanceCaveat: false,
            },
            () => setWebglFailed(true)
          )
        }
        onCreated={(state) => {
          // Explicitly clear to dark background with alpha 0 to prevent mobile white flash
          state.gl.setClearColor(0x050816, 0);
          state.gl.domElement.style.setProperty("touch-action", "pan-y", "important");
        }}
        style={{
          cursor: isHovered ? (isDragging ? "grabbing" : "grab") : "auto",
          background: "transparent",
          touchAction: "pan-y",
        }}
      >
        <WebGLContextGuard onPermanentLoss={() => setWebglFailed(true)} />
        <ThreeErrorBoundary onError={() => setWebglFailed(true)}>
          <Suspense fallback={<CanvasLoader />}>
            <ControlledOrbit onDragChange={setIsDragging} />
            <Computers
              isMobile={isMobile}
              isTablet={isTablet}
              setHovered={setIsHovered}
            />
          </Suspense>
          <CanvasPreload all />
        </ThreeErrorBoundary>
      </Canvas>
    </ComputersErrorBoundary>
  );
};

export default ComputersCanvas;
