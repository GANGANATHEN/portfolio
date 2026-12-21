export type ExperienceStage = "loading" | "intro" | "portal_ready" | "entered";

export type ZoneId =
  | "hub"
  | "origin-core"
  | "skill-network"
  | "project-vault"
  | "process-dimension"
  | "connection-gate";

export interface CodeverseZoneMeta {
  id: ZoneId;
  code: string;
  name: string;
  subtitle: string;
  description: string;
  accentHex: string;
  position: [number, number, number];
  cameraTarget: [number, number, number];
  cameraPosition: [number, number, number];
}

export type PaimonTopicId =
  | "welcome"
  | "navigation"
  | "zones"
  | "developer"
  | "controls";

export interface PaimonDialogueEntry {
  id: PaimonTopicId;
  label: string;
  title: string;
  lines: string[];
  mood: "curious" | "happy" | "focused" | "excited";
}

export type CompanionAction = "Idle" | "Wave" | "Yes" | "Walk" | "Jump";

export interface DeviceQualityProfile {
  tier: "mobile" | "tablet" | "desktop";
  isMobile: boolean;
  isTablet: boolean;
  reducedMotion: boolean;
  dpr: [number, number];
  starCount: number;
  flowMoteCount: number;
  enableShadows: boolean;
  enablePostProcessing: boolean;
  highDetailMaterials: boolean;
}

export interface AssetManifestEntry {
  id: string;
  name: string;
  localPath: string;
  sourceUrl: string;
  creator: string;
  license: string;
  format: "GLB" | "HDR" | "JPG" | "WAV";
  usage: string;
  notes?: string;
}
