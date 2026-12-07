import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { seeded, surface, groundHeight } from './tree';
import { rainGLSL } from './rain';
import basaltUrl from './materials/basalt.webp';
import mossUrl from './materials/moss.webp';
import metalUrl from './materials/metal.webp';

type XYZ = [number, number, number];
const vec = (p: XYZ) => new T.Vector3(...p);
function steel(col: string, map?: T.Texture) {
  return new T.MeshStandardMaterial({
    color: col,
    map: map ?? null,
    roughness: 0.47,
    metalness: 0.63,
    envMapIntensity: 0.72,
  });
}
function neon(col: string) {
  return new T.MeshBasicMaterial({ color: col, toneMapped: false });
}

function facade(seed: number) {
  const r = seeded(seed),
    c = document.createElement('canvas');
  c.width = 384;
  c.height = 768;
  const p = c.getContext('2d')!,
    e = document.createElement('canvas');
  e.width = c.width;
  e.height = c.height;
  const lit = e.getContext('2d')!;
  lit.fillStyle = '#010307';
  lit.fillRect(0, 0, 384, 768);
  p.fillStyle = ['#283445', '#313846', '#1f3543', '#383d4b', '#273746'][seed % 5]!;
  p.fillRect(0, 0, 384, 768);
  // Buildings have different bay widths, blind heights and lit office interiors.
  const cw = [24, 32, 20, 28][seed % 4]!,
    ch = [18, 24, 20][seed % 3]!;
  for (let y = 0; y < 768; y += ch) {
    p.fillStyle = 'rgba(7,15,21,.68)';
    p.fillRect(0, y, 384, 3);
    p.fillStyle = 'rgba(138,161,167,.14)';
    p.fillRect(0, y + 3, 384, 1);
    const lightsOn = r() > 0.28;
    for (let x = 0; x < 384; x += cw) {
      const w = cw - 3,
        h = ch - 6;
      p.fillStyle = '#152735';
      p.fillRect(x + 1, y + 4, w, h);
      if (lightsOn && r() > 0.57) {
        const color = ['#c3b192', '#d6a579', '#b7ced1', '#d4c6ac', '#8aa8c4', '#9da8c2', '#e2ba80'][
          Math.floor(r() * 7)
        ]!;
        lit.fillStyle = color;
        lit.globalAlpha = 0.35 + r() * 0.64;
        lit.fillRect(x + 2, y + 5, w - 2, h - 2);
        lit.globalAlpha = 1;
        const glass = lit.createLinearGradient(x, y + 5, x, y + ch);
        glass.addColorStop(0, '#0d1e2970');
        glass.addColorStop(0.64, '#0b182520');
        glass.addColorStop(1, '#081323b3');
        lit.fillStyle = glass;
        lit.fillRect(x + 2, y + 5, w - 2, h - 2);
        if (r() > 0.67) {
          lit.fillStyle = '#1e2c36';
          lit.fillRect(x + 4, y + h * 0.81, w * 0.64, 1);
          lit.fillRect(x + w * 0.43, y + h * 0.6, w * 0.19, h * 0.21);
        }
        lit.fillStyle = '#111d28';
        if (r() > 0.46) lit.fillRect(x + 4 + r() * 4, y + 5, 2, h);
        if (r() > 0.65) lit.fillRect(x + 2, y + 5, w - 2, 2 + r() * 5);
      }
      p.fillStyle = '#647581';
      p.fillRect(x + 1, y + ch - 2, w, 1);
      if (x % (cw * 6) === 0) {
        p.fillStyle = '#475763';
        p.fillRect(x, y, 3, ch);
      }
    }
  }
  function tex(c: HTMLCanvasElement) {
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  return new T.MeshStandardMaterial({
    color: 0x7586a1,
    map: tex(c),
    emissiveMap: tex(e),
    emissive: 0xffffff,
    emissiveIntensity: 0.42,
    roughness: 0.68,
    metalness: 0.25,
  });
}
export function makeRoof(scene: T.Scene, roots: T.Vector3[][]) {
  const random = seeded(43618),
    batch = new Map<T.Material, T.BufferGeometry[]>(),
    distant = new Set<T.Material>();
  function add(g: T.BufferGeometry, m: T.Material, p: XYZ, rx = 0, ry = 0, rz = 0) {
    g.rotateX(rx);
    g.rotateY(ry);
    g.rotateZ(rz);
    g.translate(...p);
    const buf = g.index ? g.toNonIndexed() : g;
    if (buf !== g) g.dispose();
    if (!batch.has(m)) batch.set(m, []);
    batch.get(m)!.push(buf);
  }
  function box(m: T.Material, p: XYZ, size: XYZ, ry = 0) {
    add(new T.BoxGeometry(...size), m, p, 0, ry);
  }
  function pipe(m: T.Material, points: XYZ[], radius: number) {
    add(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map(vec)),
        Math.max(4, points.length * 4),
        radius,
        9,
        false,
      ),
      m,
      [0, 0, 0],
    );
  }
  const metal = surface(metalUrl, 1.6),
    basalt = surface(basaltUrl, 2.8),
    moss = surface(mossUrl, 2.2);
  const iron = steel('#50606a', metal),
    dark = steel('#28373e', metal),
    copper = steel('#95684b', metal),
    chrome = steel('#95a6a7');
  const rock = new T.MeshStandardMaterial({
    color: '#82848a',
    map: basalt,
    bumpMap: basalt,
    bumpScale: 0.035,
    roughness: 0.73,
    vertexColors: true,
  });
  const mossMat = new T.MeshStandardMaterial({
    color: '#849248',
    map: moss,
    bumpMap: moss,
    bumpScale: 0.024,
    roughness: 0.98,
    vertexColors: true,
  });
  const aqua = neon('#72fcf3'),
    amber = neon('#ffb96d'),
    pink = neon('#ff65b9'),
    ice = neon('#a5ddff');
  const deckMap = surface(basaltUrl, 13),
    floorMat = new T.MeshStandardMaterial({
      color: '#57616b',
      map: deckMap,
      bumpMap: deckMap,
      bumpScale: 0.014,
      roughness: 0.56,
      metalness: 0.26,
    });
  const floor = new T.Mesh(new T.PlaneGeometry(14.2, 10.56), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -0.083, 0.4);
  floor.receiveShadow = true;
  scene.add(floor);
  const stoneLip = new T.LatheGeometry(
    [
      [2.18, -0.09],
      [2.31, -0.02],
      [2.33, 0.1],
      [2.32, 0.21],
      [2.27, 0.26],
      [2.19, 0.26],
    ].map(([x, y]) => new T.Vector2(x, y)),
    128,
  );
  add(stoneLip, dark, [0, 0, 0]);
  const bed = new T.SphereGeometry(1, 96, 24, 0, Math.PI * 2, 0, Math.PI / 2);
  const bp = bed.attributes.position!,
    bu = bed.attributes.uv!;
  for (let i = 0; i < bp.count; i++) {
    const x = bp.getX(i),
      z = bp.getZ(i),
      r = Math.hypot(x, z);
    bu.setXY(i, x * 0.5 + 0.5, z * 0.5 + 0.5);
    bp.setXYZ(
      i,
      x * 2.27,
      0.3 * Math.max(0, 1 - r ** 1.6) + 0.018 * Math.sin(x * 15 + z * 6) * Math.sin(z * 14),
      z * 2.27,
    );
  }
  bed.computeVertexNormals();
  const stones: { x: number; z: number; size: number }[] = [];
  for (let j = 0; j < 9; j++)
    add(
      new T.TorusGeometry(2.322, 0.014, 6, 24, (Math.PI * 2) / 9 - 0.09),
      aqua,
      [0, 0.104, 0],
      Math.PI / 2,
      (j * Math.PI * 2) / 9,
    );
  for (let i = 0; i < 48; i++) {
    const a = random() * Math.PI * 2,
      r = 0.51 + random() * 1.64,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    const g = new T.IcosahedronGeometry(1, 3),
      p = g.attributes.position!,
      s = 0.06 + random() ** 2 * 0.28;
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k),
        y = p.getY(k),
        z = p.getZ(k);
      const irregular = 1 + 0.075 * Math.sin(x * 5 + y * 4 + z * 6 + i) + 0.033 * Math.cos(x * 10 - z * 7 + i);
      p.setXYZ(k, x * s * 1.35 * irregular, y * s * 0.7 * irregular, z * s * irregular);
    }
    g.computeVertexNormals();
    const normals = g.attributes.normal!,
      face = new T.Vector3(),
      smooth = new T.Vector3();
    const stoneColors: number[] = [];
    for (let k = 0; k < p.count; k++) {
      // Keep chipped planes at the bottom and soften the rain-worn upper faces.
      face.fromBufferAttribute(normals, k);
      smooth.set(p.getX(k) / (1.35 * 1.35), p.getY(k) / (0.7 * 0.7), p.getZ(k)).normalize();
      face.lerp(smooth, 0.5 + 0.36 * Math.max(0, smooth.y)).normalize();
      normals.setXYZ(k, face.x, face.y, face.z);
      const exposure = 0.66 + 0.34 * Math.min(1, Math.max(0, (p.getY(k) / s + 0.34) * 1.2));
      stoneColors.push(exposure, exposure, exposure);
    }
    stones.push({ x, z, size: s });
    g.setAttribute('color', new T.Float32BufferAttribute(stoneColors, 3));
    add(g, i % 5 === 0 ? mossMat : rock, [x, groundHeight(x, z), z], 0, random() * 6);
  }
  // Bake soft contact shading into the soil around the actual root paths and stones.
  // It stays fixed to the mound from every viewing angle.
  const mossColors: number[] = [];
  for (let i = 0; i < bp.count; i++) {
    const x = bp.getX(i),
      z = bp.getZ(i);
    let cover = 0.54 * Math.exp(-((x + 0.1) ** 2 + z * z) / 0.26);
    for (const stone of stones) {
      const dx = x - stone.x,
        dz = z - stone.z,
        radius = stone.size * 1.32;
      cover = Math.max(cover, 0.68 * Math.exp(-(dx * dx + dz * dz) / (radius * radius)));
    }
    for (const root of roots)
      for (let k = 1; k < root.length; k++) {
        const a = root[k - 1]!,
          b = root[k]!,
          dx = b.x - a.x,
          dz = b.z - a.z;
        const along = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)));
        const distance = (x - a.x - along * dx) ** 2 + (z - a.z - along * dz) ** 2;
        const width = 0.23 - (0.13 * (k - 1 + along)) / (root.length - 1);
        cover = Math.max(cover, 0.52 * Math.exp(-distance / (width * width)));
      }
    const open = 1 - cover;
    mossColors.push(open, open * (1 - cover * 0.09), open * (1 - cover * 0.18));
  }
  bed.setAttribute('color', new T.Float32BufferAttribute(mossColors, 3));
  add(bed, mossMat, [0, 0.24, 0]);
  // Small ground-cover tufts break the outline of the basin at close range.
  const grass = new T.MeshStandardMaterial({ color: '#767f3d', roughness: 0.94, side: T.DoubleSide });
  const blades: number[] = [],
    texCoords: number[] = [];
  const garden = seeded(950);
  for (let i = 0; i < 150; i++) {
    const a = garden() * 6.283,
      r = 0.42 + garden() * 1.78,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    const y = groundHeight(x, z) + 0.005;
    for (let j = 0; j < 8; j++) {
      const turn = garden() * 6.283,
        dx = Math.cos(turn),
        dz = Math.sin(turn),
        len = 0.04 + garden() * 0.1;
      const ox = x + dx * garden() * 0.035,
        oz = z + dz * garden() * 0.035;
      blades.push(
        ox - dz * 0.004,
        y,
        oz + dx * 0.004,
        ox + dz * 0.004,
        y,
        oz - dx * 0.004,
        ox + dx * len * 0.6,
        y + len,
        oz + dz * len * 0.6,
      );
      texCoords.push(0, 0, 1, 0, 0.5, 1);
    }
  }
  const sprouts = new T.BufferGeometry();
  sprouts.setAttribute('position', new T.Float32BufferAttribute(blades, 3));
  sprouts.setAttribute('uv', new T.Float32BufferAttribute(texCoords, 2));
  sprouts.computeVertexNormals();
  add(sprouts, grass, [0, 0, 0]);
  // Grout, drainage slots, equipment and insulated pipes are real geometry at rooftop scale.
  for (let i = -6; i <= 6; i += 2) {
    box(dark, [i, -0.079, 0.4], [0.012, 0.003, 10.54]);
    if (Math.abs(i) < 5) box(dark, [0, -0.079, i], [14.2, 0.003, 0.012]);
  }
  for (const x of [-3.5, 3.7])
    for (let k = 0; k < 22; k++) box(dark, [x + k * 0.045, -0.07, 2.7], [0.023, 0.005, 0.26]);
  for (const z of [-4.8, 5.6]) {
    box(iron, [0, 0.14, z], [15, 0.45, 0.13]);
    for (let x = -7; x < 8; x += 1.5) {
      box(chrome, [x, 0.45, z], [0.033, 0.93, 0.036]);
      if (Math.abs(x) % 3 < 1) box(amber, [x, 0.19, z + (z < 0 ? 0.077 : -0.077)], [0.22, 0.027, 0.025]);
    }
    pipe(
      chrome,
      [
        [-7, 0.91, z],
        [0, 0.91, z],
        [7, 0.91, z],
      ],
      0.021,
    );
    pipe(
      iron,
      [
        [-7, 0.68, z],
        [0, 0.68, z],
        [7, 0.68, z],
      ],
      0.012,
    );
  }
  for (const x of [-7, 7]) {
    box(iron, [x, 0.15, 0.4], [0.16, 0.45, 10.3]);
    pipe(
      chrome,
      [
        [x, 0.91, -4.8],
        [x, 0.91, 5.6],
      ],
      0.021,
    );
  }
  for (const x of [-5.6, 4.9]) {
    box(iron, [x, 0.49, -4.0], [1.5, 1.03, 0.96]);
    box(dark, [x, 0.53, -3.49], [1.15, 0.71, 0.045]);
    for (let fan = 0; fan < 2; fan++) {
      const fx = x - 0.34 + fan * 0.67;
      add(new T.CylinderGeometry(0.27, 0.27, 0.04, 32), dark, [fx, 1.029, -3.92]);
      for (let l = 0; l < 4; l++)
        add(new T.TorusGeometry(0.075 + l * 0.053, 0.007, 4, 32), chrome, [fx, 1.062, -3.92], Math.PI / 2);
      for (let l = 0; l < 3; l++) box(iron, [fx, 1.072, -3.92], [0.51, 0.014, 0.012], (l * Math.PI) / 3);
    }
    for (let j = 0; j < 11; j++) box(chrome, [x, 0.23 + j * 0.054, -3.456], [1.12, 0.016, 0.043]);
    for (let j = 0; j < 2; j++)
      pipe(
        j ? iron : copper,
        [
          [x + 0.35 * j, 1.0, -4.19],
          [x + 0.35 * j, 1.32, -4.19],
          [x + 0.55 + 0.35 * j, 1.4, -4.21],
          [x + 0.72 + 0.35 * j, 1.0, -4.21],
        ],
        0.069,
      );
  }
  for (let i = 0; i < 4; i++) {
    const x = -5.2 + i * 0.22;
    pipe(
      i % 2 ? copper : iron,
      [
        [x, 0.12, -2.6],
        [x, 0.12, -0.8],
        [x + 0.6, 0.12, 0.45],
        [x + 0.58, 0.12, 3.9],
      ],
      0.06,
    );
  }
  for (let i = 0; i < 2; i++)
    pipe(
      dark,
      [
        [-9, 7 + i * 0.28, -8],
        [-4, 5.7 + i * 0.22, -8.3],
        [1, 5.55 + i * 0.22, -8.5],
        [8, 7.3 + i * 0.29, -9],
      ],
      0.018,
    );
  const faces = Array.from({ length: 7 }, (_, i) => facade(i + 21));
  faces.forEach((m) => distant.add(m));
  const towerMetal = steel('#3a4652'),
    spire = steel('#596676');
  distant.add(towerMetal);
  distant.add(spire);
  function officeBlock(
    m: T.Material,
    x: number,
    z: number,
    w: number,
    d: number,
    h: number,
    base: number,
    chamfer: boolean,
  ) {
    if (!chamfer) {
      box(m, [x, base + h / 2, z], [w, h, d]);
      return;
    }
    const hw = w / 2,
      hd = d / 2,
      cut = Math.min(w, d) * 0.14;
    const outline = [
      [-hw + cut, -hd],
      [hw - cut, -hd],
      [hw, -hd + cut],
      [hw, hd - cut],
      [hw - cut, hd],
      [-hw + cut, hd],
      [-hw, hd - cut],
      [-hw, -hd + cut],
    ];
    const vertices: number[] = [],
      uvs: number[] = [];
    for (let j = 0; j < outline.length; j++) {
      const a = outline[j]!,
        b = outline[(j + 1) % outline.length]!;
      const span = Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!) / w;
      vertices.push(
        a[0]!,
        0,
        a[1]!,
        a[0]!,
        h,
        a[1]!,
        b[0]!,
        0,
        b[1]!,
        b[0]!,
        0,
        b[1]!,
        a[0]!,
        h,
        a[1]!,
        b[0]!,
        h,
        b[1]!,
      );
      uvs.push(0, 0, 0, 1, span, 0, span, 0, 0, 1, span, 1);
    }
    const walls = new T.BufferGeometry();
    walls.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    walls.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
    walls.computeVertexNormals();
    add(walls, m, [x, base, z]);
  }
  function tower(x: number, z: number, w: number, d: number, h: number, i: number) {
    const m = faces[i % faces.length]!,
      y = -9,
      roof = y + h;
    officeBlock(m, x, z, w, d, h, y, i % 5 === 2);
    box(towerMetal, [x, roof + 0.07, z], [w * 1.015, 0.14, d * 1.015]);
    if (i % 3 !== 0) {
      const top = 1.0 + random() * 2.5;
      box(m, [x + 0.05, roof + top / 2, z], [w * 0.69, top, d * 0.72]);
      box(towerMetal, [x, roof + top + 0.09, z], [w * 0.71, 0.16, d * 0.74]);
      if (i % 4 !== 0) {
        const ph = 0.9 + random() * 2.4;
        box(spire, [x, roof + top + ph / 2, z], [0.035, ph, 0.035]);
        box(pink, [x, roof + top + ph, z], [0.065, 0.05, 0.065]);
      }
    }
    if (i % 5 === 0) {
      const tankHeight = 0.34 + d * 0.12;
      add(new T.CylinderGeometry(0.26, 0.28, tankHeight, 18), spire, [
        x + w * 0.32,
        roof + tankHeight * 0.5 + 0.19,
        z + d * 0.33,
      ]);
      for (const dy of [0.23, 0.23 + tankHeight * 0.77])
        add(
          new T.TorusGeometry(0.274, 0.014, 5, 18),
          towerMetal,
          [x + w * 0.32, roof + dy, z + d * 0.33],
          Math.PI / 2,
        );
    }
    if (i % 6 === 2 || i % 6 === 4) {
      for (let k = 0; k < 3; k++) {
        const by = roof - 0.65 - k * 0.73;
        box(towerMetal, [x - w * 0.2, by, z + d * 0.53], [w * 0.43, 0.055, d * 0.16]);
        box(spire, [x - w * 0.2, by + 0.14, z + d * 0.6], [w * 0.42, 0.019, 0.02]);
        for (const side of [-1, 1])
          box(spire, [x - w * 0.2 + side * w * 0.2, by + 0.07, z + d * 0.6], [0.018, 0.14, 0.018]);
      }
    }
    if (i % 3 === 1) {
      const light = i % 2 ? pink : aqua;
      box(light, [x - w * 0.43, roof - h * 0.29, z + d * 0.503], [0.035, h * 0.49, 0.025]);
    }
    if (i % 4 === 0) {
      box(ice, [x, roof - 0.46, z + d * 0.505], [w * 0.94, 0.025, 0.018]);
      box(towerMetal, [x, roof - h * 0.27, z], [w * 1.02, 0.16, d * 1.02]);
    }
  }
  let count = 0;
  for (let ring = 0; ring < 3; ring++) {
    const radius = 13.6 + ring * 12,
      num = ring === 0 ? 22 : 31;
    for (let j = 0; j < num; j++) {
      const a = ((j + random() * 0.38) * 6.283) / num + 0.28 * ring,
        x = Math.cos(a) * radius,
        z = Math.sin(a) * radius;
      const canopyGap = Math.max(0, 1 - Math.abs(x) / (radius * 0.72));
      const top = -2.1 + random() * 4.0 + (1 - canopyGap) * 8.6 + ring * (1.9 + random() * 1.7);
      tower(x, z, 1.5 + random() * 2.4, 1.5 + random() * 2.3, 9 + top, count++);
    }
  }
  function sign(text: string, p: XYZ, tint: string, h: number, angle = 0) {
    const c = document.createElement('canvas');
    c.width = 192;
    c.height = 768;
    const b = c.getContext('2d')!;
    b.fillStyle = '#0c1622';
    b.fillRect(0, 0, c.width, c.height);
    b.strokeStyle = tint;
    b.lineWidth = 3;
    b.strokeRect(10, 12, 172, 742);
    b.shadowColor = tint;
    b.shadowBlur = 21;
    b.fillStyle = tint;
    b.font = 'bold 115px sans-serif';
    b.textAlign = 'center';
    b.textBaseline = 'middle';
    Array.from(text).forEach((s, i) => b.fillText(s, 96, 112 + i * 142));
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
    const sm = new T.MeshBasicMaterial({ map: tex, color: 0xffffff, toneMapped: false });
    const w = h * 0.25;
    box(dark, [p[0], p[1], p[2] - 0.12], [w + 0.12, h + 0.13, 0.19], angle);
    add(new T.PlaneGeometry(w, h), sm, p, 0, angle);
  }
  // Each lightbox has a housing, a printed face and a translucent pool of light in the air around it.
  function halo(p: XYZ, width: number, height: number, color: string) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 256;
    const b = c.getContext('2d')!;
    const grad = b.createRadialGradient(64, 128, 2, 64, 128, 64);
    grad.addColorStop(0, color);
    grad.addColorStop(0.37, color + '71');
    grad.addColorStop(1, color + '00');
    b.scale(1, 2);
    b.translate(0, -64);
    b.fillStyle = grad;
    b.fillRect(0, 64, 128, 128);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    const mat = new T.MeshBasicMaterial({
      map: t,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      opacity: 0.39,
      toneMapped: false,
    });
    const light = new T.Mesh(new T.PlaneGeometry(width, height), mat);
    light.position.set(...p);
    scene.add(light);
  }
  function lantern(label: string, x: number, z: number, h: number, height: number, color: string) {
    sign(label, [x, h, z], color, height);
    halo([x, h, z + 0.05], height * 0.74, height * 1.39, color);
    for (const dy of [-0.36, 0.34]) {
      box(iron, [x, h + height * dy, z - 0.51], [height * 0.21, 0.085, 0.94]);
    }
  }
  // Two neighboring rooftop service towers carry the illuminated signs on steel brackets.
  for (const [x, z, h] of [
    [5.65, -7.37, 5.46],
    [-6.35, -7.18, 4.81],
  ] as const) {
    box(faces[x > 0 ? 4 : 1]!, [x, (h - 8) / 2, z], [1.45, h + 8, 1.86]);
    box(towerMetal, [x, h + 0.09, z], [1.55, 0.18, 1.96]);
    for (const side of [-1, 1]) {
      box(spire, [x + side * 0.7, h * 0.43, z + 0.95], [0.076, h * 1.1, 0.055]);
      box(x > 0 ? pink : aqua, [x + side * 0.7, h * 0.78, z + 0.982], [0.021, h * 0.29, 0.015]);
    }
    box(iron, [x + 0.2, h + 0.24, z - 0.1], [0.67, 0.34, 0.69]);
  }
  lantern('夜間電力', 5.65, -5.9, 3.42, 3.55, '#ff55ac');
  lantern('循環水路', -6.35, -5.7, 2.99, 2.89, '#61f9f1');
  lantern('東雲電鉄', -8.0, -17.4, 5.22, 4.5, '#ff9567');
  // Working lamps and pipe fittings give the eye a physical scale on the observation deck.
  for (const side of [-1, 1]) {
    const x = side * 4.05,
      z = -3.85;
    box(iron, [x, 0.85, z], [0.065, 1.85, 0.065]);
    box(dark, [x, 1.8, z], [0.46, 0.15, 0.24]);
    box(aqua, [x, 1.735, z + 0.08], [0.4, 0.025, 0.1]);
    halo([x, 1.73, z + 0.15], 0.68, 0.25, '#79ffff');
    for (let j = 0; j < 4; j++) {
      const xx = side * (2.82 + j * 0.18);
      box(dark, [xx, 0.13, 2.84], [0.105, 0.32, 0.12]);
      box(j % 3 === 0 ? amber : aqua, [xx, 0.22, 2.912], [0.064, 0.027, 0.01]);
    }
  }
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 6; j++) {
      const x = -5.2 + i * 0.22,
        z = -2.35 + j * 0.36;
      add(new T.TorusGeometry(0.064, 0.01, 5, 12), chrome, [x, 0.12, z]);
    }
  for (const [m, geos] of batch) {
    const merged = mergeGeometries(geos);
    if (!merged) continue;
    const mesh = new T.Mesh(merged, m);
    mesh.receiveShadow = !distant.has(m);
    mesh.castShadow = !distant.has(m) && m !== mossMat && m instanceof T.MeshStandardMaterial;
    scene.add(mesh);
    geos.forEach((g) => g.dispose());
  }
  const water = new Reflector(new T.PlaneGeometry(14.18, 10.54), {
    textureWidth: 640,
    textureHeight: 384,
    clipBias: 0.003,
    color: 0x94a2a7,
    multisample: 0,
  });
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -0.066, 0.4);
  const wm = water.material as T.ShaderMaterial;
  wm.transparent = true;
  wm.depthWrite = false;
  wm.uniforms.wet = { value: 0.5 };
  wm.uniforms.tick = { value: 0 };
  wm.uniforms.rain = { value: 0 };
  wm.vertexShader =
    'varying vec2 roofUV;\n' +
    wm.vertexShader.replace(
      'vUv = textureMatrix',
      'roofUV = (modelMatrix*vec4(position,1.)).xz; vUv = textureMatrix',
    );
  wm.fragmentShader =
    'varying vec2 roofUV;uniform float wet,tick,rain;\n' +
    rainGLSL +
    wm.fragmentShader
      .replace(
        'vec4 base = texture2DProj( tDiffuse, vUv );',
        `
   float pool=sin(roofUV.x*2.17+.7*cos(roofUV.y*3.5))+sin(roofUV.y*3.9-roofUV.x*.7)+.28*sin(roofUV.x*16.+roofUV.y*8.);
   vec3 sight=normalize(cameraPosition-vec3(roofUV.x,-.066,roofUV.y));
   float grazing=pow(1.-abs(sight.y),3.);
   float alpha=smoothstep(1.6-2.3*wet,2.1-2.3*wet,pool)*wet*(.29+.52*grazing);
   if(alpha<.015)discard;
   vec2 cell=floor(roofUV/rainCellSize);float sequence=rainSequence(cell,tick);
   float age=fract(sequence),seed=rainSeed(cell);
   vec2 delta=roofUV-impactPoint(cell,floor(sequence));
   float radius=length(delta),front=radius-.235*age;
   float ring=sin(front*215.)*exp(-front*front/.00032)*(1.-smoothstep(.27,.68,age));
   float coverage=smoothstep(seed,seed+.10,rain)*smoothstep(.002,.045,age);
   float pixelSize=max(fwidth(radius),.0001);
   vec2 slope=delta/max(.002,radius)*ring*coverage*(1.-smoothstep(.007,.028,pixelSize));
   vec3 tilt=mat3(viewMatrix)*vec3(slope.x,0.,slope.y);
   vec4 coord=vUv;coord.xy+=tilt.xy*.024*coord.w;
   vec4 base=texture2DProj(tDiffuse,coord);`,
      )
      .replace('blendOverlay( base.rgb, color ), 1.0', 'blendOverlay( base.rgb, color ), alpha');
  scene.add(water);
  return { floorMat, mossMat, rock, iron, water, wm };
}
