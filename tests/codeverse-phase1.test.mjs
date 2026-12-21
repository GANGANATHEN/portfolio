import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("CODEVERSE Phase 1 Architecture, WebGL Safety, Intro & Paimon Guide Suite", async (t) => {
  const root = process.cwd();
  const codeverseDir = path.join(root, "src/components/codeverse");

  const requiredFiles = [
    "types.ts",
    "constants.ts",
    "paimonDialogue.ts",
    "ClassicPortfolio.tsx",
    "LoadingScreen.tsx",
    "WebGLFallback.tsx",
    "WorldEnvironment.tsx",
    "CinematicIntro.tsx",
    "PaimonGuide.tsx",
    "ExperienceHUD.tsx",
    "CodeverseScene.tsx",
    "CodeverseExperience.tsx",
  ];

  await t.test("1. All modular Phase 1 Codeverse components exist", () => {
    for (const file of requiredFiles) {
      const fullPath = path.join(codeverseDir, file);
      assert.ok(fs.existsSync(fullPath), `Missing Phase 1 file: ${file}`);
    }
  });

  await t.test("2. WebGL safety guards prevent Preload on noop renderer and guard CodeverseScene", () => {
    const webglUtils = fs.readFileSync(
      path.join(root, "src/components/canvas/webglUtils.tsx"),
      "utf-8"
    );
    const scene = fs.readFileSync(
      path.join(codeverseDir, "CodeverseScene.tsx"),
      "utf-8"
    );
    const experience = fs.readFileSync(
      path.join(codeverseDir, "CodeverseExperience.tsx"),
      "utf-8"
    );

    assert.ok(
      webglUtils.includes("if (isNoopRenderer)") && webglUtils.includes("return null"),
      "CanvasPreload must short-circuit when gl is the noop fallback renderer"
    );
    assert.ok(
      scene.includes("createSafeWebGLRenderer"),
      "CodeverseScene must use createSafeWebGLRenderer"
    );
    assert.ok(
      scene.includes("WebGLContextGuard"),
      "CodeverseScene must mount WebGLContextGuard"
    );
    assert.ok(
      scene.includes("ThreeErrorBoundary"),
      "CodeverseScene must wrap 3D tree in ThreeErrorBoundary"
    );
    assert.ok(
      experience.includes("useWebGLAvailability"),
      "CodeverseExperience must probe WebGL availability before mounting 3D scene"
    );
    assert.ok(
      experience.includes("dynamic(() => import(\"./CodeverseScene\")"),
      "CodeverseExperience must lazy-load CodeverseScene"
    );
  });

  await t.test("3. Cinematic Intro includes title, tagline, CTA, skip, and returning-visitor handling", () => {
    const intro = fs.readFileSync(
      path.join(codeverseDir, "CinematicIntro.tsx"),
      "utf-8"
    );
    const experience = fs.readFileSync(
      path.join(codeverseDir, "CodeverseExperience.tsx"),
      "utf-8"
    );

    assert.ok(intro.includes("CODEVERSE"), "Intro must reveal CODEVERSE title");
    assert.ok(
      intro.includes("A DIGITAL UNIVERSE BUILT THROUGH CODE."),
      "Intro must include required introduction tagline"
    );
    assert.ok(
      intro.includes("ENTER EXPERIENCE"),
      "Intro must include ENTER EXPERIENCE CTA"
    );
    assert.ok(intro.includes("Skip Intro"), "Intro must include Skip Intro control");
    assert.ok(
      experience.includes("isReturningVisitor"),
      "CodeverseExperience must handle returning visitors"
    );
    assert.ok(
      experience.includes("prefers-reduced-motion"),
      "CodeverseExperience must respect prefers-reduced-motion"
    );
  });

  await t.test("4. Original Paimon guide uses local dialogue and avoids blocking screen", () => {
    const paimon = fs.readFileSync(
      path.join(codeverseDir, "PaimonGuide.tsx"),
      "utf-8"
    );
    const dialogue = fs.readFileSync(
      path.join(codeverseDir, "paimonDialogue.ts"),
      "utf-8"
    );

    assert.ok(paimon.includes("Paimon3DEntity"), "Must define 3D Paimon entity");
    assert.ok(paimon.includes("PaimonDialogueCard"), "Must define compact dialogue card");
    assert.ok(dialogue.includes("PAIMON"), "Local dialogue must define PAIMON entries");
    assert.ok(
      !dialogue.includes("openai") && !dialogue.includes("groq"),
      "Paimon guide must use local dialogue logic without paid AI APIs"
    );
  });

  await t.test("5. Existing portfolio features, chat, and music player remain preserved", () => {
    const page = fs.readFileSync(path.join(root, "src/app/page.tsx"), "utf-8");
    const classic = fs.readFileSync(
      path.join(codeverseDir, "ClassicPortfolio.tsx"),
      "utf-8"
    );
    const hud = fs.readFileSync(
      path.join(codeverseDir, "ExperienceHUD.tsx"),
      "utf-8"
    );

    assert.ok(page.includes("UnifiedChatModal"), "Home page must preserve UnifiedChatModal");
    assert.ok(hud.includes("MusicPlayer"), "3D HUD must preserve MusicPlayer");
    for (const section of ["Hero", "About", "Experience", "Tech", "Works", "Commands", "Contact"]) {
      assert.ok(classic.includes(section), `ClassicPortfolio must preserve ${section}`);
    }
  });
});
