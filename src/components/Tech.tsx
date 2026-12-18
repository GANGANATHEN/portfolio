'use client';
import React, { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { TechBallsCanvas, BallViewSlot } from "./canvas";
import { useHasMounted, useWebGLAvailability } from "./canvas/webglUtils";
import { technologies } from "@/constants";

class CanvasErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

const Tech = () => {
  const mounted = useHasMounted();
  const webglAvailable = useWebGLAvailability();
  const [sectionEl, setSectionEl] = useState<HTMLElement | null>(null);
  const [isInView, setIsInView] = useState(true);
  const [webglFailed, setWebglFailed] = useState(false);

  const handleWebGLError = useCallback(() => {
    setWebglFailed(true);
  }, []);

  useEffect(() => {
    if (!sectionEl || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsInView(entry.isIntersecting);
        }
      },
      { rootMargin: "300px 0px" }
    );

    observer.observe(sectionEl);
    return () => observer.disconnect();
  }, [sectionEl]);

  return (
    <section
      id="tech"
      ref={setSectionEl}
      className="padding py-16 max-w-7xl mx-auto scroll-mt-24 relative"
    >
      <div className="flex flex-row flex-wrap justify-center gap-6 sm:gap-10">
        {technologies.map((technology) => {
          const fallbackOrb = (
            <div
              className="w-full h-full rounded-full bg-linear-to-b from-[#232631] to-[#100d25] border-2 border-white/10 p-3 sm:p-4 flex flex-col items-center justify-center shadow-lg hover:shadow-cyan-500/20 hover:border-cyan-400/50 transition-all duration-300 transform hover:scale-110 group select-none relative overflow-hidden"
              title={technology.name}
            >
              <div className="absolute inset-0 bg-radial from-cyan-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="relative w-8 h-8 sm:w-12 sm:h-12 flex items-center justify-center">
                <Image
                  src={technology.icon}
                  alt={technology.name}
                  width={48}
                  height={48}
                  className="object-contain filter drop-shadow group-hover:scale-105 transition-transform"
                />
              </div>
              <span className="text-[9px] sm:text-[10px] font-mono text-gray-400 group-hover:text-cyan-300 mt-1 truncate max-w-full">
                {technology.name}
              </span>
            </div>
          );

          return (
            <div
              className="w-20 h-20 sm:w-28 sm:h-28 2xl:w-32 2xl:h-32 cursor-grab active:cursor-grabbing flex items-center justify-center"
              key={technology.name}
            >
              {!mounted ? (
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white/5 border border-white/10 animate-pulse" />
              ) : webglAvailable === false || webglFailed ? (
                fallbackOrb
              ) : (
                <CanvasErrorBoundary fallback={fallbackOrb}>
                  <BallViewSlot icon={technology.icon.src} fallback={fallbackOrb} />
                </CanvasErrorBoundary>
              )}
            </div>
          );
        })}
      </div>

      {/* Single shared WebGL Canvas for all 14 Tech Balls */}
      {mounted && webglAvailable === true && !webglFailed && sectionEl && (
        <CanvasErrorBoundary fallback={null}>
          <TechBallsCanvas
            eventSource={sectionEl}
            isInView={isInView}
            onWebGLError={handleWebGLError}
          />
        </CanvasErrorBoundary>
      )}
    </section>
  );
};

export default Tech;
