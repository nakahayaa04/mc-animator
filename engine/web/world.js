// Voxel world: vanilla 26.1 block textures, face-culled mesher with Minecraft-style smooth-lighting AO.
import * as THREE from './vendor/three.module.js';

export const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('img ' + src)); i.src = src; });

export function texFrom(img) {
  const t = new THREE.Texture(img);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter;
  t.anisotropy = 8; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
// first 16x16 frame of an animated strip, optionally multiplied by a biome tint, optionally drawn over a base
export function layer(imgs, tints = []) {
  const s = imgs[0].width, c = cv(s, s), g = c.getContext('2d');
  imgs.forEach((img, i) => {
    const tmp = cv(s, s), tg = tmp.getContext('2d'); tg.drawImage(img, 0, 0, s, s, 0, 0, s, s);
    if (tints[i]) {
      const d = tg.getImageData(0, 0, s, s), [r, gg, b] = tints[i];
      for (let p = 0; p < d.data.length; p += 4) { d.data[p] *= r; d.data[p + 1] *= gg; d.data[p + 2] *= b; }
      tg.putImageData(d, 0, 0);
    }
    g.drawImage(tmp, 0, 0);
  });
  return c;
}
const hex = h => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
export const GRASS = hex(0x91BD59), FOLIAGE = hex(0x77AB2F);

const NAMES = ['cobblestone', 'mossy_cobblestone', 'dirt', 'dirt_path_side', 'dirt_path_top', 'glass', 'grass_block_side', 'grass_block_side_overlay', 'grass_block_top',
  'oak_log', 'oak_log_top', 'oak_planks', 'spruce_log', 'spruce_log_top', 'spruce_planks', 'stripped_oak_log', 'stripped_oak_log_top', 'stone_bricks', 'oak_door_bottom', 'oak_door_top',
  'lantern', 'hay_block_side', 'hay_block_top', 'oak_leaves', 'short_grass', 'poppy', 'dandelion', 'composter_side', 'composter_top', 'gravel', 'farmland_moist', 'wheat_stage7', 'white_wool', 'torch',
  'stone', 'coarse_dirt', 'rooted_dirt', 'hanging_roots', 'cornflower', 'azure_bluet', 'oxeye_daisy', 'oak_sapling', 'white_concrete', 'smooth_stone', 'oak_trapdoor'];

export async function loadBlockTextures() {
  const img = {};
  await Promise.all(NAMES.map(async n => { img[n] = await loadImg(`tex/${n}.png`); }));
  const T = {};
  for (const n of NAMES) T[n] = texFrom(layer([img[n]]));
  T.grass_top = texFrom(layer([img.grass_block_top], [GRASS]));
  T.grass_side = texFrom(layer([img.grass_block_side, img.grass_block_side_overlay], [null, GRASS]));
  T.leaves = texFrom(layer([img.oak_leaves], [FOLIAGE]));
  T.tall = texFrom(layer([img.short_grass], [GRASS]));
  return T;
}

// block id -> faces
export const BLOCKS = {
  grass: { top: 'grass_top', side: 'grass_side', bottom: 'dirt' },
  dirt: { all: 'dirt' },
  path: { top: 'dirt_path_top', side: 'dirt_path_side', bottom: 'dirt', h: 15 / 16 },
  farm: { top: 'farmland_moist', side: 'dirt', bottom: 'dirt', h: 15 / 16 },
  cobble: { all: 'cobblestone' }, mossy: { all: 'mossy_cobblestone' }, bricks: { all: 'stone_bricks' },
  planks: { all: 'oak_planks' }, spruce: { all: 'spruce_planks' },
  log: { top: 'oak_log_top', side: 'oak_log' }, slog: { top: 'spruce_log_top', side: 'spruce_log' },
  strip: { top: 'stripped_oak_log_top', side: 'stripped_oak_log' },
  hay: { top: 'hay_block_top', side: 'hay_block_side' },
  compost: { top: 'composter_top', side: 'composter_side', bottom: 'composter_side' },
  gravel: { all: 'gravel' }, wool: { all: 'white_wool' },
  stone: { all: 'stone' }, coarse: { all: 'coarse_dirt' }, rooted: { all: 'rooted_dirt' },
  glass: { all: 'glass', cut: true, selfCull: true },
  leaves: { all: 'leaves', cut: true },
};

const FACES = [
  { n: [-1, 0, 0], c: [[0, 1, 0, 0, 1], [0, 0, 0, 0, 0], [0, 1, 1, 1, 1], [0, 0, 1, 1, 0]], k: 'side' },
  { n: [1, 0, 0], c: [[1, 1, 1, 0, 1], [1, 0, 1, 0, 0], [1, 1, 0, 1, 1], [1, 0, 0, 1, 0]], k: 'side' },
  { n: [0, -1, 0], c: [[1, 0, 1, 1, 0], [0, 0, 1, 0, 0], [1, 0, 0, 1, 1], [0, 0, 0, 0, 1]], k: 'bottom' },
  { n: [0, 1, 0], c: [[0, 1, 1, 1, 1], [1, 1, 1, 0, 1], [0, 1, 0, 1, 0], [1, 1, 0, 0, 0]], k: 'top' },
  { n: [0, 0, -1], c: [[1, 0, 0, 0, 0], [0, 0, 0, 1, 0], [1, 1, 0, 0, 1], [0, 1, 0, 1, 1]], k: 'side' },
  { n: [0, 0, 1], c: [[0, 0, 1, 0, 0], [1, 0, 1, 1, 0], [0, 1, 1, 0, 1], [1, 1, 1, 1, 1]], k: 'side' },
];
const AO = [0.42, 0.62, 0.8, 1.0];

export class World {
  constructor() { this.m = new Map(); this.extra = []; }
  key(x, y, z) { return x + ',' + y + ',' + z; }
  set(x, y, z, id) { if (id) this.m.set(this.key(x, y, z), id); else this.m.delete(this.key(x, y, z)); }
  get(x, y, z) { return this.m.get(this.key(x, y, z)); }
  fill(x0, y0, z0, x1, y1, z1, id) { for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) this.set(x, y, z, id); }
  solid(x, y, z) { const b = this.get(x, y, z); if (!b) return false; const d = BLOCKS[b]; return !d.cut && !d.h; }
  occl(x, y, z) { const b = this.get(x, y, z); return !!b && !BLOCKS[b].cut && b !== 'path' && b !== 'farm'; }

  build(T) {
    const buckets = {};
    const B = (tex) => buckets[tex] ||= { pos: [], nor: [], uv: [], col: [], idx: [] };
    for (const [k, id] of this.m) {
      const [x, y, z] = k.split(',').map(Number), d = BLOCKS[id], h = d.h || 1;
      for (const f of FACES) {
        const [nx, ny, nz] = f.n, nb = this.get(x + nx, y + ny, z + nz);
        if (nb && !(ny === 1 && d.h)) {
          const nd = BLOCKS[nb];
          if (!nd.cut && !nd.h) continue;           // full opaque neighbour hides the face
          if (d.selfCull && nb === id) continue;    // glass next to glass
        }
        if (ny === -1 && y <= -1) continue; // ground underside never seen
        const tex = d.all || d[f.k] || d.side;
        const b = B(tex), base = b.pos.length / 3, ao = [];
        for (const [cx, cy, cz, u, v] of f.c) {
          b.pos.push(x + cx, y + cy * h, z + cz);
          b.nor.push(nx, ny, nz);
          b.uv.push(u, f.k === 'side' && cy === 1 ? h : v);
          // AO: sample the layer in front of the face
          const qx = x + nx, qy = y + ny, qz = z + nz;
          const off = [cx ? 1 : -1, cy ? 1 : -1, cz ? 1 : -1];
          const ax = [0, 1, 2].filter(a => f.n[a] === 0);
          const s1 = [qx, qy, qz], s2 = [qx, qy, qz];
          s1[ax[0]] += off[ax[0]]; s2[ax[1]] += off[ax[1]];
          const cc = [qx, qy, qz]; cc[ax[0]] += off[ax[0]]; cc[ax[1]] += off[ax[1]];
          const a1 = this.occl(...s1), a2 = this.occl(...s2), a3 = this.occl(...cc);
          const lvl = a1 && a2 ? 0 : 3 - (a1 + a2 + a3);
          ao.push(lvl); const c = d.cut ? 1 : AO[lvl]; b.col.push(c, c, c);
        }
        if (ao[0] + ao[3] < ao[1] + ao[2]) b.idx.push(base, base + 1, base + 3, base, base + 3, base + 2);
        else b.idx.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
      }
    }
    const group = new THREE.Group();
    for (const [tex, b] of Object.entries(buckets)) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
      g.setIndex(b.idx);
      const cut = tex === 'glass' || tex === 'leaves';
      const mat = new THREE.MeshLambertMaterial({ map: T[tex], vertexColors: true, alphaTest: cut ? 0.5 : 0, side: cut ? THREE.DoubleSide : THREE.FrontSide });
      const mesh = new THREE.Mesh(g, mat); mesh.castShadow = true; mesh.receiveShadow = true;
      group.add(mesh);
    }
    return group;
  }
}

// small boxes (stairs, door frames, lanterns) with block-aligned uvs
export function boxMesh(boxes, mat) {
  const pos = [], nor = [], uv = [], idx = [];
  for (const [x0, y0, z0, x1, y1, z1] of boxes) {
    for (const f of FACES) {
      const base = pos.length / 3;
      for (const [cx, cy, cz] of f.c) {
        const px = cx ? x1 : x0, py = cy ? y1 : y0, pz = cz ? z1 : z0;
        pos.push(px, py, pz); nor.push(...f.n);
        if (f.n[1] !== 0) uv.push(px - Math.floor(x0), pz - Math.floor(z0));
        else if (f.n[0] !== 0) uv.push(pz - Math.floor(z0), py - Math.floor(y0));
        else uv.push(px - Math.floor(x0), py - Math.floor(y0));
      }
      idx.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; return m;
}

// crossed-quad plants; tops sway, and bend away from / swirl around PLANT_U.center with strength PLANT_U.str
export const PLANT_U = { uC: { value: new THREE.Vector3(0, 0, 1e5) }, uS: { value: 0 }, uT: { value: 0 } };
function bendable(m) {
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, PLANT_U);
    sh.vertexShader = 'uniform vec3 uC; uniform float uS; uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float top = uv.y;
      vec2 dd = transformed.xz - uC.xz; float dist = max(length(dd), 0.001); vec2 dir = dd / dist;
      float k = min(0.65, uS / (1.0 + dist * dist * 0.025));
      transformed.xz += (dir * k + vec2(dir.y, -dir.x) * k * 0.7) * top;
      transformed.y -= k * 0.35 * top;
      transformed.x += sin(uT * 1.7 + position.x * 0.7 + position.z * 0.3) * 0.035 * top;
      transformed.z += sin(uT * 1.3 + position.z * 0.9) * 0.025 * top;`);
  };
  return m;
}
export function plants(list, T) {
  const byTex = {};
  for (const [x, z, tex, s = 1, y0 = 0] of list) {
    const b = byTex[tex] ||= { pos: [], uv: [], idx: [] };
    for (const [dx, dz] of [[1, 1], [1, -1]]) {
      const base = b.pos.length / 3, h = 0.45 * s * 1.414 * 0.5;
      const ax = x - dx * h, az = z - dz * h, bx = x + dx * h, bz = z + dz * h;
      b.pos.push(ax, y0, az, bx, y0, bz, ax, y0 + s, az, bx, y0 + s, bz);
      b.uv.push(0, 0, 1, 0, 0, 1, 1, 1);
      b.idx.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
    }
  }
  const g = new THREE.Group();
  for (const [tex, b] of Object.entries(byTex)) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    geo.setIndex(b.idx); geo.computeVertexNormals();
    const n = geo.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
    const m = new THREE.Mesh(geo, bendable(new THREE.MeshLambertMaterial({ map: T[tex], alphaTest: 0.5, side: THREE.DoubleSide })));
    m.receiveShadow = true; g.add(m);
  }
  return g;
}
