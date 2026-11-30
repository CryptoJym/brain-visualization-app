// Realms / Stiensgate Cinema-3D Toolkit adapted for Cortex Compass (Three.js r158)
// Studio PMREM lighting, Palomar/Clinical Neurology drafting floor, Fresnel crystal shell,
// flowing synaptic energy ribbons, Gaussian volumetric halos, ambient neural motes, and focus ripples.
import * as THREE from 'three';

export function createRealmsStudioEnv(
  renderer,
  {
    bg = 0x060b12,
    key = 0xfff2e0,
    fill = 0x38bdf8,
    rim = 0xd4ad5a,
    bounce = 0x0b1622,
    intensity = 1.15,
  } = {}
) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(bg);

  const addPanel = (color, pos, scale) => {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(scale[0], scale[1]), mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.lookAt(0, 0, 0);
    envScene.add(mesh);
  };

  addPanel(key, [8, 9, 7], [11, 7]);
  addPanel(fill, [-9, 6, 4], [12, 8]);
  addPanel(rim, [-4, 4, -10], [10, 5]);
  addPanel(bounce, [0, -7, 0], [16, 16]);

  const rt = pmrem.fromScene(envScene, 0.04);
  envScene.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) o.material.dispose();
  });
  pmrem.dispose();
  return rt;
}

export function createObservatoryStageFloor({
  radius = 8.4,
  y = -3.15,
  baseColor = '#060c13',
  gridColor = '#38bdf8',
  accentColor = '#d4ad5a',
  gridScale = 0.85,
  opacity = 0.82,
} = {}) {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uBase: { value: new THREE.Color(baseColor) },
      uGrid: { value: new THREE.Color(gridColor) },
      uAccent: { value: new THREE.Color(accentColor) },
      uScale: { value: gridScale },
      uOpacity: { value: opacity },
      uPulse: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      uniform float uTime;
      uniform vec3 uBase;
      uniform vec3 uGrid;
      uniform vec3 uAccent;
      uniform float uScale;
      uniform float uOpacity;
      uniform float uPulse;

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        if (r > 1.0) discard;

        vec2 coord = vWorldPos.xz * uScale;
        vec2 g = abs(fract(coord - 0.5) - 0.5) / max(vec2(0.002), fwidth(coord));
        float line = 1.0 - min(min(g.x, g.y), 1.0);

        float dist = length(vWorldPos.xz);
        float ring = smoothstep(0.042, 0.0, abs(fract(dist * 0.48) - 0.5));
        float brassRim = smoothstep(0.05, 0.0, abs(dist - 3.6)) + smoothstep(0.045, 0.0, abs(dist - 6.1)) * 0.7;
        float radialSpokes = smoothstep(0.014, 0.0, abs(sin(atan(vWorldPos.z, vWorldPos.x) * 4.0))) * smoothstep(0.6, 2.0, dist);

        float sheen = exp(-r * r * 3.6) * 0.36;
        float sweep = exp(-pow(fract(dist * 0.14 - uTime * 0.14) - 0.5, 2.0) * 85.0) * (0.14 + uPulse * 0.35);

        vec3 col = uBase * (0.86 + sheen);
        col += uGrid * line * 0.14;
        col += uGrid * ring * 0.17;
        col += uAccent * (radialSpokes * 0.10 + brassRim * 0.24);
        col += mix(uGrid, uAccent, 0.45) * (sheen * 0.36 + sweep);

        float edgeFade = smoothstep(1.0, 0.26, r);
        gl_FragColor = vec4(col, edgeFade * uOpacity);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const geo = new THREE.CircleGeometry(radius, 72);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI * 0.5;
  mesh.position.y = y;
  mesh.renderOrder = -2;
  return {
    mesh,
    material: mat,
    update(t, pulse = 0) {
      mat.uniforms.uTime.value = t;
      mat.uniforms.uPulse.value = pulse;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}

export function createHaloTexture(colorHex = '#38bdf8', innerWhite = 0.55) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const col = new THREE.Color(colorHex);
  const r = Math.round(col.r * 255);
  const g = Math.round(col.g * 255);
  const b = Math.round(col.b * 255);
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, `rgba(255,255,255,${innerWhite})`);
  grad.addColorStop(0.24, `rgba(${r},${g},${b},0.72)`);
  grad.addColorStop(0.56, `rgba(${r},${g},${b},0.18)`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0.0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGlowSprite(colorHex = '#38bdf8', scale = 1.0, opacity = 0.72, innerWhite = 0.55) {
  const tex = createHaloTexture(colorHex, innerWhite);
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scale, scale, 1);
  sprite.userData.__ownedTexture = tex;
  return sprite;
}

export function createNeuralMotes({
  count = 105,
  radius = 6.2,
  height = 5.4,
  yOffset = 0,
  colorA = '#38bdf8',
  colorB = '#d4ad5a',
  size = 0.19,
} = {}) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const sz = new Float32Array(count);
  const phase = new Float32Array(count);
  const cA = new THREE.Color(colorA);
  const cB = new THREE.Color(colorB);
  const tmp = new THREE.Color();

  // Deterministic pseudo-random spread so every load feels composed and balanced.
  let seed = 1337;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const rad = 2.6 + Math.sqrt(rng()) * (radius - 2.6);
    pos[i * 3] = Math.cos(a) * rad;
    pos[i * 3 + 1] = yOffset + (rng() - 0.45) * height;
    pos[i * 3 + 2] = Math.sin(a) * rad;
    tmp.copy(cA).lerp(cB, rng());
    col[i * 3] = tmp.r;
    col[i * 3 + 1] = tmp.g;
    col[i * 3 + 2] = tmp.b;
    sz[i] = size * (0.55 + rng() * 1.05);
    phase[i] = rng() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sz, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));

  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 0.68 } },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      varying vec3 vColor;
      varying float vTwinkle;
      uniform float uTime;
      void main() {
        vColor = aColor;
        vec3 p = position;
        p.y += sin(uTime * 0.45 + aPhase) * 0.16;
        p.x += cos(uTime * 0.32 + aPhase * 1.3) * 0.10;
        vTwinkle = 0.48 + 0.52 * sin(uTime * 1.45 + aPhase * 2.1);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp(aSize * (220.0 / max(1.0, -mv.z)), 1.5, 22.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying vec3 vColor;
      varying float vTwinkle;
      uniform float uOpacity;
      void main() {
        vec2 d = gl_PointCoord - 0.5;
        float r2 = dot(d, d);
        if (r2 > 0.25) discard;
        float g = exp(-r2 * 18.0);
        vec3 c = mix(vColor, vec3(1.0), exp(-r2 * 48.0) * 0.45);
        gl_FragColor = vec4(c, g * vTwinkle * uOpacity);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geo, mat);
  points.renderOrder = -1;
  return {
    points,
    update(t) {
      mat.uniforms.uTime.value = t;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}

export function createEnergyFlowMaterial({
  color = '#38bdf8',
  accent = '#fff7e0',
  speed = 1.25,
  pulses = 2.0,
  opacity = 0.86,
} = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(color) },
      uAccent: { value: new THREE.Color(accent) },
      uSpeed: { value: speed },
      uPulses: { value: pulses },
      uOpacity: { value: opacity },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying vec2 vUv;
      uniform float uTime;
      uniform vec3 uColor;
      uniform vec3 uAccent;
      uniform float uSpeed;
      uniform float uPulses;
      uniform float uOpacity;

      void main() {
        float wave = fract(vUv.x * uPulses - uTime * uSpeed);
        float head = exp(-pow((wave - 0.84) * 8.5, 2.0));
        float tail = smoothstep(0.24, 0.84, wave) * 0.55;
        float core = 0.24 + tail + head * 1.3;
        vec3 col = mix(uColor, uAccent, clamp(head * 0.84, 0.0, 1.0));
        float endFade = smoothstep(0.0, 0.06, vUv.x) * smoothstep(1.0, 0.94, vUv.x);
        gl_FragColor = vec4(col * (0.92 + head * 0.72), clamp(core * uOpacity * endFade, 0.0, 1.0));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

// Holographic Fresnel glass cortex shader injection (matches Stiensgate 00002 / 00010 crystal shell)
export function applyRealmsFresnelGhost(material, timeUniform, { rimColor = '#5ce1e6', linked = false } = {}) {
  const rim = new THREE.Color(rimColor);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uRealmsTime = timeUniform;
    shader.uniforms.uRealmsRim = { value: rim };
    shader.uniforms.uRealmsBoost = { value: linked ? 1.35 : 0.95 };
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uRealmsTime;
         uniform vec3 uRealmsRim;
         uniform float uRealmsBoost;`
      )
      .replace(
        '#include <dithering_fragment>',
        `#include <dithering_fragment>
         float ccNdotV = abs(dot(normalize(normal), normalize(vViewPosition)));
         float ccRim = pow(1.0 - clamp(ccNdotV, 0.0, 1.0), 2.1);
         float ccShimmer = 0.86 + 0.14 * sin(vViewPosition.y * 4.2 - uRealmsTime * 1.4);
         gl_FragColor.rgb = mix(gl_FragColor.rgb, uRealmsRim * (1.28 * uRealmsBoost), clamp(ccRim * 0.85, 0.0, 0.92));
         gl_FragColor.rgb += vec3(0.95, 0.98, 1.0) * pow(ccRim, 3.8) * 0.38 * uRealmsBoost;
         gl_FragColor.a = clamp(gl_FragColor.a * mix(0.32, 2.25, ccRim) * ccShimmer, 0.03, 0.88);`
      );
  };
  material.customProgramCacheKey = () => (linked ? 'cc-realms-ghost-linked' : 'cc-realms-ghost');
}

export function spawnFocusShockwave(scene, pos, colorHex = '#d4ad5a', maxRadius = 2.9, duration = 0.85) {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uProgress: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying vec2 vUv;
      uniform float uProgress;
      uniform vec3 uColor;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float tr = mix(0.08, 0.96, uProgress);
        float ring = exp(-pow((r - tr) * 14.0, 2.0));
        float fade = pow(1.0 - uProgress, 1.85);
        gl_FragColor = vec4(uColor * 1.4 + vec3(0.22), ring * fade * 0.85);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const geo = new THREE.PlaneGeometry(maxRadius * 2, maxRadius * 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(pos);
  mesh.rotation.x = -Math.PI * 0.5;
  mesh.renderOrder = -1;
  scene.add(mesh);

  let age = 0;
  return {
    update(dt) {
      age += dt;
      const p = Math.min(1, age / duration);
      mat.uniforms.uProgress.value = p;
      if (p >= 1) {
        scene.remove(mesh);
        geo.dispose();
        mat.dispose();
        return false;
      }
      return true;
    },
    dispose() {
      scene.remove(mesh);
      geo.dispose();
      mat.dispose();
    },
  };
}
