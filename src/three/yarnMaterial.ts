import { Color, MeshPhysicalMaterial } from 'three'

export interface YarnUniforms {
  uTime: { value: number }; uIntro: { value: number }; uBurst: { value: number }; uUnwind: { value: number }; uPeel: { value: number }
}

/** Matte wool: Charlie sheen + three-ply helical normals + groove/layer occlusion, intro winding, burst, peel. */
export function createYarnMaterial(color = '#F29CB7', sheen = '#F8CCD8') {
  const uniforms: YarnUniforms = { uTime: { value: 0 }, uIntro: { value: 1 }, uBurst: { value: 0 }, uUnwind: { value: 0 }, uPeel: { value: 0 } }
  const m = new MeshPhysicalMaterial({ color, roughness: 1, metalness: 0, sheen: 1, sheenRoughness: 0.8, sheenColor: new Color(sheen) })
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float aSeed; attribute float aT; attribute float aAO; attribute float aRank; attribute vec3 aTangent;
        uniform float uTime; uniform float uIntro; uniform float uBurst; uniform float uPeel;
        varying float vSeed; varying float vT; varying float vAO; varying float vK; varying vec3 vTan; varying vec2 vYarnUv;
        float hash(float n){ return fract(sin(n) * 43758.5453123); }`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vSeed = aSeed; vT = aT; vAO = aAO; vYarnUv = uv; vTan = normalize(normalMatrix * aTangent);
        // peel: outer layers come off first; lift the strand at the peel front
        vK = clamp((uPeel - aRank * 0.85) / 0.15, 0.0, 1.0);
        transformed += normalize(position) * smoothstep(vK - 0.12, vK, aT) * step(0.001, vK) * (1.0 - step(1.0, vK)) * 0.07;
        // intro: strands start flung out and wind in
        float wind = smoothstep(aSeed * 0.35, 0.55 + aSeed * 0.45, uIntro);
        transformed *= mix(1.0 + 0.45 * aSeed, 1.0, wind);
        // burst: fibres ruffle outward, springs back
        transformed += normalize(position) * uBurst * (0.05 + 0.22 * hash(aSeed * 13.0 + aT * 5.0)) * sin(aT * 12.0 + uTime * 9.0 + aSeed * 6.0);`)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uIntro; uniform float uUnwind;
        varying float vSeed; varying float vT; varying float vAO; varying float vK; varying vec3 vTan; varying vec2 vYarnUv;`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        if (vT > uIntro * 1.25 - vSeed * 0.25) discard;
        if (vT > 1.0 - uUnwind * (0.3 + 0.6 * vSeed)) discard;
        if (vT < vK) discard;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec3 yT = normalize(vTan - normal * dot(vTan, normal));
        vec3 yB = normalize(cross(normal, yT));
        float turns = vYarnUv.y - vYarnUv.x * 0.12;           // helix: around minus along
        float ply = fract(turns * 3.0) * 2.0 - 1.0;            // three plies, -1..1 across each
        normal = normalize(normal + yB * ply * 0.42);
        normal = normalize(normal + yT * sin(vYarnUv.x * 38.0 + turns * 43.98) * 0.05);
        float groove = smoothstep(1.0, 0.6, abs(ply));
        diffuseColor.rgb *= (0.9 + 0.12 * vSeed) * mix(0.84, 1.0, groove) * mix(0.8, 1.0, vAO);`)
  }
  m.customProgramCacheKey = () => 'yarn-v3'
  return { material: m, uniforms }
}
