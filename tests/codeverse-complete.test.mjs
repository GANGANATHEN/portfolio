import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("CODEVERSE Complete 3D Universe: Asset Integrity, Licensing, 5 Zones & Animations", async (t) => {
  const root = process.cwd();
  const codeverseDir = path.join(root, "src/components/codeverse");

  await t.test("1. All downloaded GLB models, PBR textures, HDRI, and Draco files exist and are valid", () => {
    const manifestSrc = fs.readFileSync(
      path.join(codeverseDir, "assetManifest.ts"),
      "utf-8"
    );
    const localPaths = [...manifestSrc.matchAll(/localPath:\s*"([^"]+)"/g)].map(
      (m) => m[1]
    );
    assert.ok(localPaths.length >= 25, "Manifest must list all downloaded assets");

    for (const rel of localPaths) {
      const full = path.join(root, "public", rel);
      assert.ok(fs.existsSync(full), `Missing asset file: public${rel}`);
      const stat = fs.statSync(full);
      assert.ok(stat.size > 1000, `Asset too small/corrupt: public${rel}`);

      if (rel.endsWith(".glb")) {
        const buf = Buffer.alloc(4);
        const fd = fs.openSync(full, "r");
        fs.readSync(fd, buf, 0, 4, 0);
        fs.closeSync(fd);
        assert.equal(buf.toString("utf8"), "glTF", `Invalid GLB magic header: ${rel}`);
      }
    }

    // Local Draco decoder files
    for (const dracoFile of [
      "draco_decoder.js",
      "draco_decoder.wasm",
      "draco_wasm_wrapper.js",
    ]) {
      assert.ok(
        fs.existsSync(path.join(root, "public/draco", dracoFile)),
        `Missing local Draco decoder file: ${dracoFile}`
      );
    }
  });

  await t.test("2. Asset manifest permits only CC0, CC-BY-3.0/4.0, MIT, or Original licenses (no CC-BY-NC)", () => {
    const manifestSrc = fs.readFileSync(
      path.join(codeverseDir, "assetManifest.ts"),
      "utf-8"
    );
    assert.ok(
      !manifestSrc.includes("CC-BY-NC"),
      "Manifest must never include non-commercial CC-BY-NC assets"
    );
    const licenses = [...manifestSrc.matchAll(/license:\s*"([^"]+)"/g)].map(
      (m) => m[1]
    );
    assert.ok(licenses.length >= 25);
    for (const lic of licenses) {
      assert.ok(
        /^(CC0 1\.0 Public Domain|CC-BY-3\.0|CC-BY-4\.0|MIT|Original \/ Royalty-Free)$/.test(
          lic
        ),
        `Unexpected license in manifest: ${lic}`
      );
    }
  });

  await t.test("3. All five distinct zones, rigged companion, and effects exist and use real GLBs", () => {
    const requiredModules = [
      "zones/OriginCoreZone.tsx",
      "zones/SkillNetworkZone.tsx",
      "zones/ProjectVaultZone.tsx",
      "zones/ProcessDimensionZone.tsx",
      "zones/ConnectionGateZone.tsx",
      "ZoneInspectorDrawer.tsx",
      "AudioManager.ts",
      "CodeverseEffects.tsx",
      "shaders.ts",
      "assetManifest.ts",
    ];
    for (const mod of requiredModules) {
      assert.ok(
        fs.existsSync(path.join(codeverseDir, mod)),
        `Missing Codeverse module: ${mod}`
      );
    }

    const paimonSrc = fs.readFileSync(
      path.join(codeverseDir, "PaimonGuide.tsx"),
      "utf-8"
    );
    assert.ok(
      paimonSrc.includes("useGLTF") && paimonSrc.includes("useAnimations"),
      "Companion must load rigged GLB with useAnimations"
    );
    assert.ok(
      paimonSrc.includes("companion-mako.glb"),
      "Companion must reference downloaded CC0 Mako GLB"
    );

    const gateSrc = fs.readFileSync(
      path.join(codeverseDir, "zones/ConnectionGateZone.tsx"),
      "utf-8"
    );
    assert.ok(
      gateSrc.includes("useAnimations") && gateSrc.includes("kenney-gate-door.glb"),
      "ConnectionGateZone must animate kenney-gate-door.glb"
    );
  });

  await t.test("4. WorldEnvironment lazy-loads all 5 zones and uses Poly Haven PBR textures", () => {
    const worldSrc = fs.readFileSync(
      path.join(codeverseDir, "WorldEnvironment.tsx"),
      "utf-8"
    );
    assert.ok(
      worldSrc.includes("lazy(() => import(\"./zones/OriginCoreZone\"))") &&
        worldSrc.includes("lazy(() => import(\"./zones/SkillNetworkZone\"))") &&
        worldSrc.includes("lazy(() => import(\"./zones/ProjectVaultZone\"))") &&
        worldSrc.includes("lazy(() => import(\"./zones/ProcessDimensionZone\"))") &&
        worldSrc.includes("lazy(() => import(\"./zones/ConnectionGateZone\"))"),
      "WorldEnvironment must lazy-load all five zones"
    );
    assert.ok(
      worldSrc.includes("blue_metal_diff_1k.jpg") &&
        worldSrc.includes("slate_diff_1k.jpg"),
      "WorldEnvironment must apply Poly Haven PBR textures"
    );
  });
});
