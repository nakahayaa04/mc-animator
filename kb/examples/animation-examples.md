# Animation examples (verbatim from source, verified in shipped renders)

## Door on an inner hinge (what-if-growing `main.js` + `story.js`)
```js
export const DOOR = { hinge: [4 + 3 / 16, 1], open: [3.7, 4.05] };   // hinge on the inner corner, swings into the house
// build
const g = new THREE.Group(); g.position.set(S.DOOR.hinge[0], 0, S.DOOR.hinge[1]);
props.doorPanels = [[0.5, dmB], [1.5, dmT]].map(([y, m]) => box(3 / 16, 1, 1, m, -3 / 32, y, -0.5, g));
// per frame
props.door.rotation.y = -PI / 2 * smoother(seg(t, ...S.DOOR.open));
```

## Foot planting (what-if-growing `heroApply`)
```js
h.outer.scale.setScalar(s); h.outer.position.set(p.B[0], p.B[1] + (pL[1] + (p.baseY || 0)) * s, p.B[2]);
if (!p.noPlant) { h.outer.updateMatrixWorld(true); let lo = Infinity;
  for (const k of ['rKnee', 'lKnee']) for (const z of [-2 / 16, 2 / 16]) lo = Math.min(lo, h.rig.parts[k].localToWorld(_fv.set(0, -6 / 16, z)).y);
  h.outer.position.y += p.B[1] - lo; h.outer.updateMatrixWorld(true); }
```

## Log-scale growth curve (what-if-growing `story.js`)
```js
const GROW = { V: [[0, 0], [5.4, 0.004], [6.2, 0.07], [7.32, 0.3], [7.4, 0.643], [10.6, 0.72], [16.6, 0.82]], /* M, E, SS, G, U ... */ };
const GF = Object.fromEntries(Object.entries(GROW).map(([k, v]) => [k, monotone(v)]));
export const heroScale = t => Math.pow(10, GF[stageAt(t)](t));
```

## Smooth-skin bend (rig.js `bendRig`)
```js
const dy = r[i + 1] - py, dz = r[i + 2] - pz, s = Math.min(1, Math.max(0, (BEND_ZONE - dy) / (2 * BEND_ZONE)));
const q = ang * s * s * (3 - 2 * s), c = Math.cos(q), sn = Math.sin(q);
a[i] = r[i]; a[i + 1] = py + dy * c - dz * sn; a[i + 2] = pz + dy * sn + dz * c;
```

## Deterministic blink (face.js)
```js
v = Math.max(v, u < 0.06 ? u / 0.06 : u < 0.1 ? 1 : 1 - (u - 0.1) / 0.09);   // close 60 ms, hold 40 ms, open 90 ms
```

## Pop-in (growing main.js)
```js
const popIn = (t, t0, d = 0.22) => { if (t0 == null) return 1; const u = seg(t, t0, t0 + d); if (u <= 0) return 1e-3;
  const c1 = 2.2, c3 = c1 + 1; return Math.max(1e-3, 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2)); };
```
More: `../documentation/animation-engine.md`, full files in `../reference/source/`.
