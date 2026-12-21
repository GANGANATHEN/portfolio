import type { PaimonDialogueEntry, PaimonTopicId, ZoneId } from "./types";

export const PAIMON_DIALOGUES: Record<PaimonTopicId, PaimonDialogueEntry> = {
  welcome: {
    id: "welcome",
    label: "Welcome",
    title: "Guide Companion // Mako (CC0 Rig)",
    mood: "happy",
    lines: [
      "Welcome to CODEVERSE! I'm your animated 3D guide inside Ganganathan's digital universe (running on Quaternius's CC0 Mako rig in a modular companion slot).",
      "From this Central Nexus—powered by the animated Primary Ion Drive—you can explore all five distinct zones: Origin Core, Skill Network, Project Vault, Process Dimension, and Connection Gate.",
    ],
  },
  navigation: {
    id: "navigation",
    label: "Controls",
    title: "Exploring CODEVERSE",
    mood: "curious",
    lines: [
      "Desktop: Drag to orbit, scroll to zoom, right-drag to pan, or use WASD / Arrow keys to move. Press R to return to the Nexus or H to toggle my guide panel.",
      "Mobile & Touch: Swipe to orbit, pinch to zoom, and use the bottom Zone Navigator bar to glide smoothly between worlds!",
    ],
  },
  zones: {
    id: "zones",
    label: "5 Zones",
    title: "Dimensional Architecture",
    mood: "excited",
    lines: [
      "Each of the 5 sectors features distinct 3D architecture and interactive artifacts: Origin Core (Bio & Career), Skill Network (Tech Constellation), Project Vault (Glass Vitrines), Process Dimension (Kinetic Gears), and Connection Gate (Animated Airlock Portal).",
      "Visit all 5 zones to reach 100% Exploration Progress!",
    ],
  },
  developer: {
    id: "developer",
    label: "About Dev",
    title: "Architect: Ganganathan",
    mood: "focused",
    lines: [
      "Ganganathan is a Frontend-focused Full-Stack Developer working full-time at IMUII Technology (Apr 2025 – Present), holding a B.E. in CSE (9.1 CGPA) from P.S.R Engineering College.",
      "He builds responsive, animation-rich interfaces with Next.js, React, TypeScript, Three.js, and GSAP alongside Node.js, Express.js, and MongoDB backends.",
    ],
  },
  controls: {
    id: "controls",
    label: "Quick Help",
    title: "Audio, Credits & 2D Mode",
    mood: "happy",
    lines: [
      "Click the Audio control in the top-right to start the user-initiated Ambient Horizon soundtrack and subtle spatial chimes—or load your own audio track.",
      "Check '3D Assets' in the top bar for the full CC0/CC-BY asset manifest, open Live Chat anytime in the bottom-right, or switch to Classic 2D View.",
    ],
  },
};

export const PAIMON_ZONE_HINTS: Record<ZoneId, string> = {
  hub: "Central Nexus online. Five energy conduits link the Ion Drive Gateway to Origin Core, Skill Network, Project Vault, Process Dimension, and Connection Gate.",
  "origin-core":
    "Zone 01 — Origin Core: Click any holographic milestone pillar or the Ion Core to inspect Ganganathan's education, certifications, and IMUII Technology role.",
  "skill-network":
    "Zone 02 — Skill Network: Select any floating technology node around the bio-celestial terrace to trace real project connections across Ganganathan's stack.",
  "project-vault":
    "Zone 03 — Project Vault: Click any illuminated glass vitrine pedestal to elevate its containment dome and inspect screenshots, tech tags, GitHub links, and live deployments.",
  "process-dimension":
    "Zone 04 — Process Dimension: Activate any kinetic gear station to accelerate the foundry and examine how Ganganathan designs, optimizes, and ships full-stack systems.",
  "connection-gate":
    "Zone 05 — Connection Gate: Click 'Open Portal Gate' to animate the airlock doors and connect via Live Chat, AI Assistant, or direct message!",
};
