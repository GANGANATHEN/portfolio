import * as THREE from "three";

/**
 * Animated cosmic vortex shader for the Central Nexus and Connection Gate portals.
 * Uses pure procedural trigonometric swirl + radial falloff with additive glow.
 */
export function createPortalVortexMaterial(
  primaryHex = "#22d3ee",
  secondaryHex = "#8b5cf6"
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 1.0 },
      uColorA: { value: new THREE.Color(primaryHex) },
      uColorB: { value: new THREE.Color(secondaryHex) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;

      void main() {
        vec2 centered = (vUv - 0.5) * 2.0;
        float dist = length(centered);
        if (dist > 1.0) discard;

        float angle = atan(centered.y, centered.x);
        float spiral = sin(angle * 4.0 - dist * 10.0 + uTime * 2.4) * 0.5 + 0.5;
        float rings = sin(dist * 18.0 - uTime * 3.2) * 0.5 + 0.5;
        float edgeGlow = smoothstep(1.0, 0.72, dist) * smoothstep(0.12, 0.85, dist);
        float coreGlow = smoothstep(0.55, 0.0, dist);

        vec3 col = mix(uColorA, uColorB, spiral * 0.65 + dist * 0.35);
        float alpha = (edgeGlow * (0.45 + spiral * 0.35 + rings * 0.2) + coreGlow * 0.65) * uIntensity;

        gl_FragColor = vec4(col * (1.2 + coreGlow * 0.9), clamp(alpha, 0.0, 0.95));
      }
    `,
  });
}

/**
 * Animated radial energy conduit shader for floor channels and neural links.
 */
export function createEnergyFlowMaterial(colorHex = "#22d3ee"): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
      uActive: { value: 0.6 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uActive;
      varying vec2 vUv;

      void main() {
        float pulse = fract(vUv.x * 3.0 - uTime * 0.65);
        float beam = smoothstep(0.0, 0.15, pulse) * smoothstep(0.45, 0.15, pulse);
        float base = 0.22 + beam * 0.78;
        gl_FragColor = vec4(uColor * (1.0 + beam * 0.8), base * uActive);
      }
    `,
  });
}
