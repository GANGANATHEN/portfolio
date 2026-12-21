import type { CodeverseZoneMeta, DeviceQualityProfile } from "./types";

export const CODEVERSE_STORAGE_KEYS = {
  introSeen: "codeverse_intro_seen_v1",
  viewMode: "codeverse_view_mode_v1",
  discoveredZones: "codeverse_discovered_zones_v1",
} as const;

export const DRACO_DECODER_PATH = "/draco/";

export const CODEVERSE_PALETTE = {
  voidBg: "#03050d",
  fogColor: "#040715",
  cyan: "#22d3ee",
  electricBlue: "#3b82f6",
  violet: "#8b5cf6",
  amber: "#f59e0b",
  emerald: "#10b981",
  obsidian: "#0b1120",
  metallicSlate: "#162038",
} as const;

export const HUB_CAMERA_DEFAULT = {
  position: [0, 5.2, 18.5] as [number, number, number],
  target: [0, 2.0, 0] as [number, number, number],
};

export const INTRO_CAMERA_START = {
  position: [0, 16, 38] as [number, number, number],
  target: [0, 1.8, 0] as [number, number, number],
};

export const INTRO_CAMERA_PORTAL = {
  position: [0, 3.6, 13.5] as [number, number, number],
  target: [0, 2.2, 0] as [number, number, number],
};

export const CODEVERSE_ZONES: CodeverseZoneMeta[] = [
  {
    id: "hub",
    code: "00",
    name: "Central Nexus",
    subtitle: "Gateway & Orientation",
    description:
      "The architectural heart of CODEVERSE — a monumental sci-fi gateway powered by the Primary Ion Drive, linking all five zones.",
    accentHex: "#22d3ee",
    position: [0, 0, 0],
    cameraTarget: HUB_CAMERA_DEFAULT.target,
    cameraPosition: HUB_CAMERA_DEFAULT.position,
  },
  {
    id: "origin-core",
    code: "01",
    name: "Origin Core",
    subtitle: "About Me & Experience",
    description:
      "Sanctuary Observatory showcasing Ganganathan's developer story, B.E. CSE (9.1 CGPA) foundation, certifications, and Front-End engineering role at IMUII Technology.",
    accentHex: "#22d3ee",
    position: [-25, 1.2, -16],
    cameraTarget: [-25, 2.6, -16],
    cameraPosition: [-15, 6.2, -6],
  },
  {
    id: "skill-network",
    code: "02",
    name: "Skill Network",
    subtitle: "Technologies Constellation",
    description:
      "Bio-celestial sky terrace uniting frontend craft and backend knowledge biomes across Next.js, React, TypeScript, Three.js, Tailwind, Node.js, Express, and MongoDB.",
    accentHex: "#3b82f6",
    position: [25, 2.0, -16],
    cameraTarget: [25, 3.4, -16],
    cameraPosition: [14.5, 7.2, -5.5],
  },
  {
    id: "project-vault",
    code: "03",
    name: "Project Vault",
    subtitle: "Interactive 3D Artifacts",
    description:
      "Exhibition hall of glass vitrines and holographic displays housing Ganganathan's real shipped projects, live links, and source repositories.",
    accentHex: "#8b5cf6",
    position: [26, 0.8, 15],
    cameraTarget: [26, 2.2, 15],
    cameraPosition: [14.5, 6.2, 22],
  },
  {
    id: "process-dimension",
    code: "04",
    name: "Process Dimension",
    subtitle: "Engineering Craft",
    description:
      "Kinetic engineering foundry illustrating architecture, problem solving, performance optimization, frontend engineering, backend integration, and workflow.",
    accentHex: "#f59e0b",
    position: [-26, 1.0, 15],
    cameraTarget: [-26, 2.4, 15],
    cameraPosition: [-14.5, 6.2, 22],
  },
  {
    id: "connection-gate",
    code: "05",
    name: "Connection Gate",
    subtitle: "Live Chat & Contact Portal",
    description:
      "Subspace transmission gate with animated airlock doors, integrated directly with Supabase Live Chat, AI Assistant, and Contact messaging.",
    accentHex: "#10b981",
    position: [0, 1.4, -30],
    cameraTarget: [0, 3.2, -30],
    cameraPosition: [0, 5.8, -17.5],
  },
];

export function getDeviceQualityProfile(
  width: number,
  reducedMotion: boolean
): DeviceQualityProfile {
  if (width <= 640) {
    return {
      tier: "mobile",
      isMobile: true,
      isTablet: false,
      reducedMotion,
      dpr: [1, 1.5],
      starCount: reducedMotion ? 280 : 520,
      flowMoteCount: reducedMotion ? 36 : 72,
      enableShadows: false,
      enablePostProcessing: false,
      highDetailMaterials: false,
    };
  }

  if (width <= 1024) {
    return {
      tier: "tablet",
      isMobile: false,
      isTablet: true,
      reducedMotion,
      dpr: [1, 1.75],
      starCount: reducedMotion ? 480 : 900,
      flowMoteCount: reducedMotion ? 60 : 120,
      enableShadows: true,
      enablePostProcessing: false,
      highDetailMaterials: false,
    };
  }

  return {
    tier: "desktop",
    isMobile: false,
    isTablet: false,
    reducedMotion,
    dpr: [1, 2],
    starCount: reducedMotion ? 600 : 1400,
    flowMoteCount: reducedMotion ? 90 : 200,
    enableShadows: true,
    enablePostProcessing: true,
    highDetailMaterials: true,
  };
}
