import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("Three.js WebGL Context Management & Supabase Keep-Alive Suite", async (t) => {
  const webglUtilsPath = path.join(process.cwd(), "src/components/canvas/webglUtils.tsx");
  const ballPath = path.join(process.cwd(), "src/components/canvas/Ball.tsx");
  const techPath = path.join(process.cwd(), "src/components/Tech.tsx");
  const computersPath = path.join(process.cwd(), "src/components/canvas/Computers.tsx");
  const earthPath = path.join(process.cwd(), "src/components/canvas/Earth.tsx");
  const starsPath = path.join(process.cwd(), "src/components/canvas/Stars.tsx");
  const workflowPath = path.join(process.cwd(), ".github/workflows/supabase-keepalive.yml");

  const webglUtilsContent = fs.readFileSync(webglUtilsPath, "utf-8");
  const ballContent = fs.readFileSync(ballPath, "utf-8");
  const techContent = fs.readFileSync(techPath, "utf-8");
  const computersContent = fs.readFileSync(computersPath, "utf-8");
  const earthContent = fs.readFileSync(earthPath, "utf-8");
  const starsContent = fs.readFileSync(starsPath, "utf-8");
  const workflowContent = fs.readFileSync(workflowPath, "utf-8");

  await t.test("1. Tech section consolidates 14 orbs into 1 shared WebGL Canvas via View/Port", async () => {
    assert.ok(techContent.includes("TechBallsCanvas"), "Tech.tsx must render single shared TechBallsCanvas");
    assert.ok(techContent.includes("BallViewSlot"), "Tech.tsx must render BallViewSlot per technology");
    assert.ok(!techContent.includes("<BallCanvas"), "Tech.tsx must NOT spawn 14 separate BallCanvas WebGL contexts");
    assert.ok(ballContent.includes("View.Port"), "Ball.tsx TechBallsCanvas must mount View.Port");
    assert.ok(ballContent.includes("preserveDrawingBuffer: false"), "Ball.tsx must not allocate preserveDrawingBuffer across views");
  });

  await t.test("2. WebGL utilities handle context creation failure, context loss, restoration, and disposal", async () => {
    assert.ok(webglUtilsContent.includes("createSafeWebGLRenderer"), "Must provide safe WebGLRenderer factory");
    assert.ok(webglUtilsContent.includes("createNoopWebGLRenderer"), "Must prevent unhandled R3F promise rejections on init failure");
    assert.ok(webglUtilsContent.includes('addEventListener("webglcontextlost"'), "Must listen for webglcontextlost");
    assert.ok(webglUtilsContent.includes("event.preventDefault()"), "Must call preventDefault on context loss to allow restoration");
    assert.ok(webglUtilsContent.includes('addEventListener("webglcontextrestored"'), "Must listen for webglcontextrestored");
    assert.ok(!webglUtilsContent.includes("gl.dispose?.()"), "R3F Canvas owns renderer disposal; guard effect cleanup must not dispose a live renderer");
    assert.ok(webglUtilsContent.includes("}, 1500);"), "Must restore fallback when context is not restored promptly");
    assert.ok(webglUtilsContent.includes("useSyncExternalStore"), "Must use hydration-safe useHasMounted hook");
    assert.ok(webglUtilsContent.includes('canvas.getContext("webgl2")'), "Must probe WebGL 2 before mounting canvases");
    assert.ok(webglUtilsContent.includes("rendererContextCreationFailed"), "Must avoid repeated renderer creation after initialization fails");
    assert.ok(webglUtilsContent.includes("coordinateSystem: THREE.WebGLCoordinateSystem"), "No-op fallback must supply CubeCamera's expected coordinate system");
    assert.ok(webglUtilsContent.includes("useCanvasLifecycleDiagnostics"), "Must provide development-only Canvas lifecycle diagnostics");
  });

  await t.test("3. All Three.js Canvas components use safe renderer creation, context guard, and error boundaries", async () => {
    for (const [name, content] of [
      ["Computers.tsx", computersContent],
      ["Earth.tsx", earthContent],
      ["Ball.tsx", ballContent],
      ["Stars.tsx", starsContent],
    ]) {
      assert.ok(content.includes("createSafeWebGLRenderer"), `${name} must use createSafeWebGLRenderer`);
      assert.ok(content.includes("WebGLContextGuard"), `${name} must mount WebGLContextGuard`);
      assert.ok(content.includes("ThreeErrorBoundary"), `${name} must wrap scene inside ThreeErrorBoundary`);
    }
    assert.ok(computersContent.includes("WorkstationFallback"), "Computers.tsx must retain WorkstationFallback UI");
    assert.ok(earthContent.includes("EarthFallback"), "Earth.tsx must retain EarthFallback UI");
  });

  await t.test("4. EarthCanvas and TechBallsCanvas pause continuous animation when scrolled offscreen", async () => {
    assert.ok(techContent.includes("IntersectionObserver"), "Tech.tsx must pause frameloop when offscreen");
    assert.ok(earthContent.includes("IntersectionObserver"), "Earth.tsx must pause autoRotate when offscreen");
    assert.ok(earthContent.includes("autoRotate={isInView}"), "EarthCanvas OrbitControls must bind autoRotate to isInView");
  });

  await t.test("5. Supabase Keep-Alive workflow has exact cron schedule, read-only query, security, and retries", async () => {
    assert.ok(workflowContent.includes('cron: "47 0,12 * * *"'), "Workflow must run at 00:47 and 12:47 UTC");
    assert.ok(workflowContent.includes("workflow_dispatch:"), "Workflow must support manual trigger via workflow_dispatch");
    assert.ok(workflowContent.includes("secrets.SUPABASE_URL"), "Workflow must read SUPABASE_URL from secrets");
    assert.ok(workflowContent.includes("secrets.SUPABASE_ANON_KEY"), "Workflow must read SUPABASE_ANON_KEY from secrets");
    assert.ok(!workflowContent.includes("SERVICE_ROLE"), "Workflow must NEVER reference service_role key");
    assert.ok(workflowContent.includes("?select=id&limit=1"), "Workflow must run minimal read-only SELECT query");
    assert.ok(workflowContent.includes("--max-time 20"), "Workflow must enforce HTTP request timeout");
    assert.ok(workflowContent.includes("MAX_ATTEMPTS=3"), "Workflow must implement limited retries");
    assert.ok(workflowContent.includes("-o /dev/null"), "Workflow must discard response payload from logs");
  });
});
