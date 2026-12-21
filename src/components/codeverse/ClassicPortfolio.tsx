"use client";
import React from "react";
import About from "@/components/About";
import MultiShapeMorph from "@/components/background/MultiShapeMorph";
import Contact from "@/components/Contact";
import Experience from "@/components/Experience";
import Hero from "@/components/Hero";
import Navbar from "@/components/Navbar";
import Tech from "@/components/Tech";
import Works from "@/components/Works";
import Commands from "@/components/Commands";
import { Sparkles } from "lucide-react";

interface ClassicPortfolioProps {
  canEnter3D?: boolean;
  onEnter3D?: () => void;
  topBanner?: React.ReactNode;
}

export default function ClassicPortfolio({
  canEnter3D = false,
  onEnter3D,
  topBanner,
}: ClassicPortfolioProps) {
  return (
    <div className="relative z-0 bg-primary min-h-screen">
      {/* Nav bar (contains Brand + MusicPlayer + Navigation Drawer) */}
      <div id="main-nav" className="fixed top-0 w-full z-50">
        <Navbar />
      </div>

      {/* Optional WebGL / Mode Banner */}
      {topBanner}

      {/* Floating Switch Back to CODEVERSE 3D (when WebGL is supported) */}
      {canEnter3D && onEnter3D && (
        <div className="fixed bottom-6 left-24 sm:left-40 z-40">
          <button
            type="button"
            onClick={onEnter3D}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-[#0b0f19]/90 backdrop-blur-md border border-cyan-400/40 hover:border-cyan-300 text-cyan-300 hover:text-white text-xs font-mono font-bold tracking-wider shadow-xl shadow-cyan-500/15 transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-cyan-400"
          >
            <Sparkles className="w-4 h-4 text-cyan-400" />
            <span>CODEVERSE 3D</span>
          </button>
        </div>
      )}

      {/* Hero Section */}
      <div className="w-full bg-hero-pattern bg-cover bg-no-repeat bg-center overflow-hidden">
        <Hero />
      </div>

      {/* Morph animation section */}
      <MultiShapeMorph>
        <About />
        <Experience />
        <Tech />
      </MultiShapeMorph>

      <Works />
      <Commands />
      <Contact />
    </div>
  );
}
