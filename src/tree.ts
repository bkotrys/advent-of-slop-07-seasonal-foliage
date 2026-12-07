import * as T from 'three';
import barkUrl from './materials/bark.webp';

export function seeded(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export interface Shoot {
  base: T.Vector3;
  extension: T.Vector3;
  seed: number;
  angle: number;
}
export interface Leaf {
  base: T.Vector3;
  stem: T.Vector3;
  seed: number;
  shade: number;
  angle: number;
  lift: number;
  size: number;
}
export const groundHeight = (x: number, z: number) => {
  const r = Math.hypot(x, z);
  return r < 2.27 ? 0.24 + 0.3 * Math.max(0, 1 - (r / 2.27) ** 1.6) : -0.075;
};
export function surface(url: string, repeat = 1) {
  const m = new T.TextureLoader().load(url);
  m.colorSpace = T.SRGBColorSpace;
  m.wrapS = m.wrapT = T.RepeatWrapping;
  m.repeat.setScalar(repeat);
  m.anisotropy = 8;
  return m;
}
export function buildTree() {
  const rng = seeded(20317),
    pos: number[] = [],
    uv: number[] = [],
    idx: number[] = [],
    colors: number[] = [];
  const roots: T.Vector3[][] = [];
  const shoots: Shoot[] = [],
    leaves: Leaf[] = [];
  function tube(pts: T.Vector3[], startR: number, endR: number, div: number, sides: number, root = false) {
    const curve = new T.CatmullRomCurve3(pts),
      frames = curve.computeFrenetFrames(div, false),
      offset = pos.length / 3,
      phase = rng() * 6;
    const length = curve.getLength();
    for (let i = 0; i <= div; i++) {
      const t = i / div,
        c = curve.getPointAt(t),
        a = frames.normals[i]!,
        b = frames.binormals[i]!;
      let radius = endR + (startR - endR) * (1 - t) ** 0.84;
      if (root) radius *= 1 + 0.12 * Math.sin(t * 8);
      for (let j = 0; j <= sides; j++) {
        const angle = (j / sides) * Math.PI * 2,
          groove = Math.cos(angle * 5 + t * 4 + phase) * 0.065 + Math.sin(angle * 9 - t * 3 + phase) * 0.045;
        const r = radius * (1 + groove + (root ? 0.18 * (1 - t) ** 3 * Math.cos(angle * 6) : 0));
        pos.push(
          c.x + (Math.cos(angle) * a.x + Math.sin(angle) * b.x) * r,
          c.y + (Math.cos(angle) * a.y + Math.sin(angle) * b.y) * r,
          c.z + (Math.cos(angle) * a.z + Math.sin(angle) * b.z) * r,
        );
        uv.push((j / sides) * Math.max(0.55, startR * 11), t * length * 1.9);
        const value = 0.82 + groove * 1.4;
        colors.push(value, value * 0.94, value * 0.9);
        if (i < div && j < sides) {
          const k = offset + i * (sides + 1) + j;
          idx.push(k, k + 1, k + sides + 1, k + 1, k + sides + 2, k + sides + 1);
        }
      }
    }
  }
  const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
  const trunk = [
    v(0, 0.28, 0),
    v(-0.19, 0.62, 0.06),
    v(-0.1, 0.96, 0.09),
    v(0.17, 1.31, 0.04),
    v(0.29, 1.62, -0.09),
    v(0.14, 1.86, -0.14),
    v(-0.05, 2.13, -0.09),
    v(0.04, 2.39, 0.03),
    v(0.13, 2.61, 0.04),
  ];
  tube(trunk, 0.39, 0.075, 36, 22, true);
  for (let i = 0; i < 12; i++) {
    const a = i * 0.524 + rng() * 0.28,
      len = 0.9 + rng() * 0.88,
      x = Math.cos(a),
      z = Math.sin(a);
    // Buttress roots emerge above the moss, turn across the slope and taper into it.
    const turn = Math.sin(i * 2.17) * 0.27;
    const rootPoint = (distance: number, offset: number, clearance: number) => {
      const px = x * distance - z * offset,
        pz = z * distance + x * offset;
      return v(px, groundHeight(px, pz) + clearance, pz);
    };
    const path = [
      v(-0.12, 0.78, 0.05),
      rootPoint(0.28, turn * 0.3, 0.13),
      rootPoint(len * 0.46, turn, 0.055),
      rootPoint(len * 0.78, turn * 0.52, 0.012),
      rootPoint(len, -turn * 0.21, -0.026),
    ];
    tube(path, 0.18 + rng() * 0.09, 0.009, 14, 12, true);
    roots.push(path);
  }
  function tuft(base: T.Vector3, d: T.Vector3) {
    const rootAngle = Math.atan2(d.z, d.x),
      count = 3 + Math.floor(rng() * 3);
    for (let a = 0; a < count; a++) {
      const yaw = rootAngle + (rng() - 0.5) * 2.9;
      const ext = v(
        Math.cos(yaw) * (0.12 + rng() * 0.16),
        0.045 + rng() * 0.16,
        Math.sin(yaw) * (0.13 + rng() * 0.15),
      );
      const seed = rng(),
        newShoot = { base: base.clone(), extension: ext, seed, angle: yaw };
      shoots.push(newShoot);
      const pairs = 3 + Math.floor(rng() * 4);
      for (let j = 1; j <= pairs; j++)
        for (const side of [-1, 1]) {
          const u = (j - 0.23 * rng()) / pairs,
            angle = yaw + side * (0.76 + rng() * 0.81);
          leaves.push({
            base: base.clone(),
            stem: ext.clone().multiplyScalar(u),
            seed: seed * 0.47 + rng() * 0.53,
            shade: rng(),
            angle,
            lift: -0.55 + rng() * 1.35,
            size: 0.062 + rng() * 0.084,
          });
        }
    }
  }
  function ramify(base: T.Vector3, dir: T.Vector3, len: number, r: number, depth: number) {
    const yaw = Math.atan2(dir.z, dir.x),
      bend = (rng() - 0.5) * 0.53;
    const mid = base.clone().addScaledVector(dir, len * 0.44);
    mid.y += len * (rng() - 0.47) * 0.2;
    mid.x += Math.sin(yaw) * bend * len * 0.29;
    const end = mid
      .clone()
      .addScaledVector(
        v(Math.cos(yaw + bend), dir.y + (rng() - 0.5) * 0.26, Math.sin(yaw + bend)).normalize(),
        len * 0.58,
      );
    const elbow = mid.clone().lerp(end, 0.61);
    elbow.y -= len * (0.03 + 0.039 * Math.sin(yaw * 7));
    tube([base, mid, elbow, end], r, r * 0.47, depth > 1 ? 5 : 3, depth > 1 ? 7 : 4);
    if (!depth) {
      tuft(end, dir);
      return;
    }
    const branches = depth === 2 && rng() < 0.64 ? 3 : 2;
    for (let k = 0; k < branches; k++) {
      const a = yaw + (k === 0 ? (rng() - 0.47) * 0.54 : (k === 1 ? 1 : -1) * (0.55 + rng() * 0.8));
      const rise = clampRise(dir.y * 0.39 + (rng() - 0.27) * 0.63 + (depth === 1 ? 0.08 : 0));
      const origin = k === 0 ? end : mid.clone().lerp(end, 0.19 + rng() * 0.71);
      ramify(
        origin,
        v(Math.cos(a), rise, Math.sin(a)).normalize(),
        len * (0.56 + rng() * 0.23),
        r * (k === 0 ? 0.57 : 0.45),
        depth - 1,
      );
    }
    if (depth === 1 && rng() < 0.76) tuft(mid, dir);
  }
  function clampRise(value: number) {
    return Math.min(0.94, Math.max(-0.23, value));
  }
  // Primary limbs are placed individually. The low lateral fork and off-axis crown
  // create the asymmetry of a mature maple when viewed from either side.
  const limbs = [
    [3, -1.26, 0.42, 0.29, 0.26, 1.05],
    [3, 1.11, 0.57, 0.51, 0.206, 0.99],
    [4, -0.45, 0.55, -1.06, 0.194, 0.99],
    [5, 1.03, 0.36, -0.63, 0.186, 0.94],
    [5, -0.64, 0.47, 0.91, 0.17, 0.92],
    [6, 0.3, 0.66, 1.02, 0.146, 0.82],
    [6, -1.05, 0.54, -0.3, 0.139, 0.88],
    [7, 0.82, 0.44, 0.36, 0.115, 0.84],
    [7, 0.08, 0.6, -0.84, 0.124, 0.82],
    [8, -0.65, 0.54, 0.16, 0.087, 0.71],
    [8, 0.52, 0.62, -0.16, 0.079, 0.68],
    [4, 0.38, 0.69, -0.97, 0.129, 0.82],
    [5, -0.79, 0.32, -0.79, 0.121, 0.85],
    [6, 0.91, 0.54, 0.01, 0.11, 0.78],
    [7, -0.3, 0.48, 0.65, 0.098, 0.69],
  ];
  limbs.forEach(([start, x, y, z, r, l], i) => {
    const from = trunk[start!]!,
      end = from.clone().add(v(x!, y!, z!));
    const middle = from.clone().lerp(end, 0.43);
    middle.y += i % 2 ? 0.19 : -0.11;
    middle.z += (rng() - 0.5) * 0.39;
    tube([from, middle, end], r!, r! * 0.46, 12, 11);
    const dir = v(x!, y! * 0.7, z!).normalize();
    ramify(end, dir, l!, r! * 0.48, 3);
    const side = dir.clone().applyAxisAngle(v(0, 1, 0), (i % 2 ? 1 : -1) * 0.8);
    side.y += 0.22;
    ramify(middle.clone().lerp(end, 0.37), side.normalize(), l! * 0.63, r! * 0.32, 2);
  });
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const bark = surface(barkUrl),
    material = new T.MeshStandardMaterial({
      color: 0xb2a18a,
      map: bark,
      bumpMap: bark,
      bumpScale: 0.046,
      roughness: 0.87,
      vertexColors: true,
      side: T.DoubleSide,
    });
  const wood = new T.Mesh(geo, material);
  wood.castShadow = wood.receiveShadow = true;
  return { wood, leaves, shoots, roots };
}
