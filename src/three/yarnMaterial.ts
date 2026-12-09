import { Color, MeshStandardMaterial } from 'three'

export interface YarnUniforms { uTime: { value: number }; uIntro: { value: number }; uBurst: { value: number }; uUnwind: { value: number }; uCream: { value: Color } }

/** Matte yarn: standard PBR + fuzz noise, fibre stripes, fresnel rim, intro winding and burst. */
export function createYarnMaterial(color = '#F29CB7', cream = '#F3EAD3') {
  const uniforms: YarnUniforms = { uTime: { value: 0 }, uIntro: { value: 1 }, uBurst: { value: 0 }, uUnwind: { value: 0 }, uCream: { value: new Color(cream) } }
  const m = new MeshStandardMaterial({ color, roughness: 1, metalness: 0 })
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float aSeed; attribute float aT;
        uniform float uTime; uniform float uIntro; uniform float uBurst;
        varying float vSeed; varying float vT;
        float hash(float n){ return fract(sin(n) * 43758.5453123); }`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vSeed = aSeed; vT = aT;
        // fuzz: cheap hash jitter along the normal
        transformed += normal * (hash(aT * 311.0 + aSeed * 97.0) - 0.5) * 0.014;
        // intro: strands start flung out and wind in
        float wind = smoothstep(aSeed * 0.35, 0.55 + aSeed * 0.45, uIntro);
        transformed *= mix(1.0 + 0.45 * aSeed, 1.0, wind);
        // burst: fibres ruffle outward, springs back
        transformed += normalize(position) * uBurst * (0.05 + 0.22 * hash(aSeed * 13.0 + aT * 5.0)) * sin(aT * 12.0 + uTime * 9.0 + aSeed * 6.0);`)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uIntro; uniform float uUnwind; uniform vec3 uCream; varying float vSeed; varying float vT;`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        if (vT > uIntro * 1.25 - vSeed * 0.25) discard;
        if (vT > 1.0 - uUnwind * (0.3 + 0.6 * vSeed)) discard;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float twist = sin(vYarnUv.x * 5.0 + vYarnUv.y * 6.2831 * 2.0);
        diffuseColor.rgb *= 0.62 + 0.55 * vSeed + 0.12 * twist;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float rim = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 2.6);
        totalEmissiveRadiance += uCream * rim * 0.16;`)
    // vYarnUv exists only when a map is present; define our own via the uv attribute
    shader.vertexShader = shader.vertexShader.replace('varying float vSeed;', 'varying float vSeed; varying vec2 vYarnUv;').replace('vSeed = aSeed;', 'vSeed = aSeed; vYarnUv = uv;')
    shader.fragmentShader = shader.fragmentShader.replace('varying float vSeed;', 'varying float vSeed; varying vec2 vYarnUv;')
  }
  m.customProgramCacheKey = () => 'yarn-v1'
  return { material: m, uniforms }
}
