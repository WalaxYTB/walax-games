// Monde : île viking, fjord, eau, ciel, village, zones
import { THREE, G, rand, randi, pick, clamp, lerp, emit } from './core.js';
import A, { spawn, windify } from './assets.js';
import { ZONES } from './data.js';

export const W = { plots: {}, decor: {}, zoneGroups: {}, npcs: [], dock: { x0: -2.1, x1: 2.1, z0: 41, z1: 75, h: 1.05 } };
export const PLAZA = new THREE.Vector3(0, 0, 10);
export const AX = 3000; // position de la cité engloutie
// Îles lointaines : on y va en drakkar, les prises y sont plus rares
export const ISLANDS = [
  { id: 1, name: 'Île des Corbeaux', x: 520, z: 330, R: 42, H: 14, luck: .3, desc: 'Chance +30 %' },
  { id: 2, name: 'Skerry des Phoques', x: -560, z: 300, R: 34, H: 9, luck: .5, desc: 'Chance +50 %' },
  { id: 3, name: 'Île du Dragon', x: 120, z: 760, R: 55, H: 22, luck: .8, desc: 'Chance +80 %' },
  { id: 4, name: 'Rocher d\'Ymir', x: -700, z: 820, R: 40, H: 30, luck: 1.3, desc: 'Chance +130 %' },
];

// ---------- Terrain ----------
function hash(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  return lerp(lerp(hash(xi, zi), hash(xi + 1, zi), u), lerp(hash(xi, zi + 1), hash(xi + 1, zi + 1), u), v);
}
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function abyssH(x, z) {
  const r = Math.hypot(x, z + 28), R = Math.hypot(x, z);
  let h = (vnoise(x * .08, z * .08) - .5) * 2.4 + (vnoise(x * .3, z * .3) - .5) * .5;
  h -= 42 * ss(19, 14, r);            // le gouffre abyssal
  h += 32 * ss(70, 95, R);            // parois de la fosse
  return h;
}
function islandH(x, z) {
  let best = -1e9;
  for (const is of ISLANDS) {
    const d = Math.hypot(x - is.x, z - is.z); if (d > is.R + 45) continue;
    let h = -7 + (is.H + 7) * ss(is.R + 30, is.R * .25, d) + (vnoise(x * .07 + is.id * 9, z * .07) - .5) * 5 * ss(is.R + 5, is.R * .4, d);
    best = Math.max(best, h);
  }
  return best;
}
export function terrainH(x, z) {
  if (x < -2000) return 0; // intérieurs des maisons
  if (x > 2000) return abyssH(x - AX, z);
  if (Math.hypot(x, z) > 200) { const ih = islandH(x, z); return ih > -1e8 ? ih : -7; }
  const r = Math.hypot(x * 1.0, (z - 4) * 1.08);
  let h = -7 + 13 * ss(62, 36, r);
  h += (vnoise(x * .06, z * .06) - .5) * 5 * ss(50, 28, r);
  h += (vnoise(x * .18, z * .18) - .5) * 1.2;
  h += 16 * Math.exp(-((x + 6) ** 2 + (z + 40) ** 2) / 380) + 9 * Math.exp(-((x - 30) ** 2 + (z + 22) ** 2) / 220) + 7 * Math.exp(-((x + 34) ** 2 + (z + 10) ** 2) / 200);
  const flat = ss(36, 26, Math.hypot(x, z - 6));
  h = lerp(h, 3.0 + (vnoise(x * .3, z * .3) - .5) * .3, flat * .92);
  // plage vers le quai
  const beach = ss(14, 4, Math.abs(x)) * ss(30, 44, z);
  h = lerp(h, lerp(3, -2, ss(32, 54, z)), beach * .8);
  return h;
}
// limite jouable de l'île principale : derrière les collines, un mur de falaises
export const inBounds = (x, z) => { const r = Math.hypot(x, (z - 4) * 1.08); return r > 110 || !(z < -8 && r > 50.5); };
export function groundAt(x, z) {
  let h = terrainH(x, z);
  if (W.deckTest) { const dh = W.deckTest(x, z); if (dh !== null) h = Math.max(h, dh); }
  const d = W.dock; if (x > d.x0 && x < d.x1 && z > d.z0 && z < d.z1) h = Math.max(h, d.h);
  return h;
}
G.groundAt = groundAt;

// Vagues (partagées shader / JS)
export function waveH(x, z, t) {
  if (x > 2000) return -.4 + Math.sin(t * 1.3 + x * .2) * .05;
  return Math.sin(x * .18 + t * 1.1) * .12 + Math.cos(z * .21 + t * .9) * .1 + Math.sin((x + z) * .37 + t * 1.7) * .05;
}

let terrain, terrainBaseCols, water, waterMat, sky, skyMat, sun, hemi, clouds = [], birds = [], grassInst = [];

export function buildWorld(scene) {
  scene.fog = new THREE.Fog(0xbcd6e8, 60, 260);
  // Lumières
  hemi = new THREE.HemisphereLight(0xdfefff, 0x5a6a3a, 1.35); scene.add(hemi);
  sun = new THREE.DirectionalLight(0xfff1d6, 2.6); sun.position.set(40, 70, 25); sun.castShadow = true;
  sun.shadow.camera.left = sun.shadow.camera.bottom = -55; sun.shadow.camera.right = sun.shadow.camera.top = 55;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 200; sun.shadow.bias = -0.0006; sun.shadow.normalBias = .04;
  scene.add(sun); scene.add(sun.target);

  // Ciel
  skyMat = new THREE.ShaderMaterial({
    uniforms: { top: { value: new THREE.Color(0x7fb6e6) }, bot: { value: new THREE.Color(0xe9f2f7) }, sunDir: { value: new THREE.Vector3(.5, .6, .3).normalize() }, sunCol: { value: new THREE.Color(0xfff1d6) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: `uniform vec3 top; uniform vec3 bot; uniform vec3 sunDir; uniform vec3 sunCol; varying vec3 vP;
      void main(){ float h = clamp(vP.y*1.4+0.15,0.0,1.0); vec3 c = mix(bot, top, pow(h,0.8));
      float s = max(dot(vP, sunDir),0.0); c += sunCol*pow(s,600.0)*2.0 + sunCol*pow(s,8.0)*0.25;
      gl_FragColor = vec4(c,1.0); }`,
    side: THREE.BackSide, depthWrite: false, fog: false,
  });
  sky = new THREE.Mesh(new THREE.SphereGeometry(800, 32, 16), skyMat); scene.add(sky);

  buildTerrain(scene);
  buildWater(scene);
  buildFjord(scene);
  buildVillage(scene);
  buildBackWall(scene); buildVegetation(scene);
  buildIslands(scene);
  buildSkyLife(scene);
}

const terrains = [];
function makeTerrain(scene, cx, cz, S, N) {
  let g = new THREE.PlaneGeometry(S, S, N, N); g.rotateX(-Math.PI / 2); g.translate(cx, 0, cz);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, terrainH(p.getX(i), p.getZ(i)));
  g = g.toNonIndexed(); g.computeVertexNormals();
  const pos = g.attributes.position, nrm = g.attributes.normal;
  const cols = new Float32Array(pos.count * 3); const types = new Uint8Array(pos.count / 3);
  for (let i = 0; i < pos.count; i += 3) {
    const h = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3;
    const ny = (nrm.getY(i) + nrm.getY(i + 1) + nrm.getY(i + 2)) / 3;
    let type = 0; // 0 herbe 1 sable 2 roche 3 fond 4 herbe foncée
    if (h < -1.2) type = 3; else if (h < 1.3) type = 1; else if (ny < .78) type = 2; else type = (hash(i * .1, h) > .5 ? 4 : 0);
    types[i / 3] = type;
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const mesh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  mesh.receiveShadow = true; scene.add(mesh); terrains.push({ mesh, types });
  return mesh;
}
function buildTerrain(scene) {
  terrain = makeTerrain(scene, 0, 0, 300, 150);
  for (const is of ISLANDS) makeTerrain(scene, is.x, is.z, is.R * 2 + 90, Math.round((is.R * 2 + 90) / 2.2));
  colorTerrain(0);
}
const PAL = [
  { grass: 0x7aa646, grass2: 0x6a9a3e, sand: 0xe2cf98, rock: 0x9b9a92, floor: 0xb9a978 },
  { grass: 0xf2f6fb, grass2: 0xdfe9f3, sand: 0xd9dfe6, rock: 0x8a96a6, floor: 0x9eb0bf },
  { grass: 0x4f6450, grass2: 0x445a48, sand: 0x7d8a7c, rock: 0x4e5651, floor: 0x3f4a44 },
  { grass: 0x3b2e2a, grass2: 0x2e2420, sand: 0x5a3a2a, rock: 0x2a2020, floor: 0x3a1a10 },
  { grass: 0x9ad65a, grass2: 0xb8e070, sand: 0xffe9a8, rock: 0xd8d0c0, floor: 0xe8d090 },
];
function colorTerrain(z) {
  const P = PAL[z]; const col = new THREE.Color();
  for (const T of terrains) {
    const c = T.mesh.geometry.attributes.color;
    for (let f = 0; f < T.types.length; f++) {
      col.set([P.grass, P.sand, P.rock, P.floor, P.grass2][T.types[f]]);
      col.offsetHSL(0, 0, (hash(f, 3) - .5) * .06);
      for (let k = 0; k < 3; k++) c.setXYZ(f * 3 + k, col.r, col.g, col.b);
    }
    c.needsUpdate = true;
  }
}

function buildWater(scene) {
  const g = new THREE.PlaneGeometry(1400, 1400, 160, 160); g.rotateX(-Math.PI / 2);
  waterMat = new THREE.MeshPhongMaterial({ color: 0x2f7fa8, transparent: true, opacity: .86, shininess: 90, specular: 0x99ccee, flatShading: true });
  waterMat.onBeforeCompile = sh => {
    sh.uniforms.uTime = G.windUniform;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vec4 wpw = modelMatrix * vec4(position,1.0);
      float wh = sin(wpw.x*.18 + uTime*1.1)*.12 + cos(wpw.z*.21 + uTime*.9)*.1 + sin((wpw.x+wpw.z)*.37 + uTime*1.7)*.05;
      transformed.y += wh; vWH = wh; vWP = wpw.xyz;
    `).replace('void main() {', 'varying float vWH; varying vec3 vWP;\nvoid main() {');
    // fragment : écume sur les crêtes des vagues + scintillement du soleil + eau plus claire vue de biais
    sh.fragmentShader = 'uniform float uTime; varying float vWH; varying vec3 vWP;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', `
      #include <dithering_fragment>
      float crete = smoothstep(.17, .27, vWH + sin(vWP.x*1.7 + uTime*2.0)*.03 + cos(vWP.z*1.3 - uTime*1.6)*.03);
      gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.92,.97,1.0), crete*.55);
      float sc = pow(max(0.0, sin(vWP.x*2.3 + uTime*3.1) * sin(vWP.z*2.9 - uTime*2.7)), 18.0);
      gl_FragColor.rgb += vec3(1.0,.95,.8) * sc * .6 * uSun;
      vec3 vd = normalize(cameraPosition - vWP); float fr = pow(1.0 - clamp(vd.y, 0.0, 1.0), 3.0);
      gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb*1.25 + vec3(.05,.08,.1), fr*.5);
      gl_FragColor.a = mix(gl_FragColor.a, 1.0, fr*.6);
    `);
    sh.uniforms.uSun = G.sunUniform; sh.fragmentShader = 'uniform float uSun;\n' + sh.fragmentShader;
  };
  water = new THREE.Mesh(g, waterMat); water.receiveShadow = true; water.renderOrder = 1; scene.add(water);
}

function buildFjord(scene) {
  // falaises du fjord en anneau
  const grp = new THREE.Group();
  for (let i = 0; i < 34; i++) {
    const a = i / 34 * Math.PI * 2; if (Math.sin(a) > -.25) continue; // falaises au nord, la mer s'ouvre au sud
    const r = rand(175, 215);
    const m = spawn(pick(['SM_Rock_Cliff_01_A', 'SM_Rock_Cliff_02_A', 'SM_Rock_Cliff_03_A']), { shadow: false });
    m.position.set(Math.cos(a) * r, -6, Math.sin(a) * r); m.rotation.y = rand(0, 6); m.scale.setScalar(rand(3, 5.5));
    grp.add(m);
  }
  // montagnes lointaines
  const mg = new THREE.ConeGeometry(1, 1, 6, 1); const mm = new THREE.MeshLambertMaterial({ color: 0x8a9ab0, flatShading: true });
  for (let i = 0; i < 22; i++) {
    const a = i / 22 * Math.PI * 2 + rand(-.1, .1), r = rand(1050, 1200);
    const m = new THREE.Mesh(mg, mm); m.position.set(Math.cos(a) * r, -5, Math.sin(a) * r); m.scale.set(rand(160, 260), rand(220, 380), rand(160, 260)); m.rotation.y = rand(0, 3); m.material.fog = false;
    grp.add(m); W.mountains = mm;
  }
  // îlots rocheux près de l'île
  for (let i = 0; i < 10; i++) {
    const a = rand(0, Math.PI * 2), r = rand(80, 140);
    const m = spawn(pick(['SM_Rock_Cliff_01_A', 'SM_Rock_Cliff_03_A', 'SM_Rock_01_Group_A']));
    m.position.set(Math.cos(a) * r, -2.5, Math.sin(a) * r); m.scale.setScalar(rand(.6, 1.4)); m.rotation.y = rand(0, 6); grp.add(m);
    G.colliders.push({ x: m.position.x, z: m.position.z, r: 4 * m.scale.x, bounce: true, y: 6 });
  }
  scene.add(grp);
}

// collision en boîte orientée qui suit la forme exacte d'un bâtiment
export function addBoxCollider(m, shrink = .9, h = 8) {
  const bb = m.userData.bbox; if (!bb) return null; const s = m.scale.x, ry = m.rotation.y;
  const cx = (bb.min.x + bb.max.x) / 2 * s, cz = (bb.min.z + bb.max.z) / 2 * s;
  const c = Math.cos(ry), sn = Math.sin(ry);
  const col = { box: true, x: m.position.x + cx * c + cz * sn, z: m.position.z - cx * sn + cz * c, hw: (bb.max.x - bb.min.x) / 2 * s * shrink, hd: (bb.max.z - bb.min.z) / 2 * s * shrink, rot: ry, y: h };
  col.r = Math.max(col.hw, col.hd); col.house = /House|Long_House/.test(m.name); G.colliders.push(col); m.userData.collider = col; return col;
}
// pose un objet sur le sol : on mesure le sol sous ses coins et on l'assoit au point le plus bas
const _bb = new THREE.Box3();
export function settle(m, sink = .12) {
  m.updateMatrixWorld(true); _bb.setFromObject(m);
  const xs = [_bb.min.x, _bb.max.x, (_bb.min.x + _bb.max.x) / 2], zs = [_bb.min.z, _bb.max.z, (_bb.min.z + _bb.max.z) / 2];
  let mn = Infinity; for (const x of xs) for (const z of zs) mn = Math.min(mn, groundAt(x, z));
  m.position.y += (mn - _bb.min.y) - sink; return m;
}
// bâtiment : posé au point le plus haut du terrain, sur une fondation de pierre qui descend jusqu'au sol
const foundMat = new THREE.MeshLambertMaterial({ color: 0x8a8578, flatShading: true });
export function settleBuilding(m, parent = G.scene) {
  m.updateMatrixWorld(true); _bb.setFromObject(m);
  const w = _bb.max.x - _bb.min.x, d = _bb.max.z - _bb.min.z; const ix = w * .3, iz = d * .3, cx = (_bb.min.x + _bb.max.x) / 2, cz = (_bb.min.z + _bb.max.z) / 2;
  let mx = -Infinity, mn = Infinity;
  for (const x of [cx - ix, cx, cx + ix]) for (const z of [cz - iz, cz, cz + iz]) { const h = groundAt(x, z); mx = Math.max(mx, h); mn = Math.min(mn, h); }
  m.position.y += (mx - _bb.min.y) - .08;
  const drop = mx - mn;
  if (drop > .25) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(w * .72, drop + .6, d * .72, 2, 1, 2), foundMat);
    const fp = f.geometry.attributes.position; for (let i = 0; i < fp.count; i++) { fp.setX(i, fp.getX(i) * (1 + (Math.sin(i * 12.9) * .04))); fp.setZ(i, fp.getZ(i) * (1 + (Math.cos(i * 7.3) * .04))); }
    f.geometry.computeVertexNormals(); f.position.set(cx, mx - (drop + .6) / 2 + .05, cz); f.castShadow = f.receiveShadow = true; parent.add(f);
    m.userData.foundation = f;
  }
  return m;
}
export function place(name, x, z, ry = 0, s = 1, opts = {}) {
  const m = spawn(name, opts); m.position.set(x, opts.y ?? groundAt(x, z), z); m.rotation.y = ry; m.scale.setScalar(s);
  if (opts.y === undefined && opts.settle !== false) { m.position.y = 0; if (opts.building || /House|Tower|Tent_0[13]|Church|Long/.test(name)) settleBuilding(m); else settle(m, opts.sink ?? .12); }
  G.scene.add(m);
  const isBuilding = opts.building || /House|Tower|Tent_0[13]|Church|Long|Boat_House/.test(name);
  if (opts.col) {
    if (isBuilding) addBoxCollider(m, .88, 9);
    else if (/Tree_0|Tree_Dead/.test(name)) { const c = { x, z, r: opts.col, y: opts.colH ?? 4, tree: true }; G.colliders.push(c); m.userData.collider = c; }
    else if (NOCOL.test(name)) m.userData.noCol = true;
    else if (!addBoxCollider(m, .85, opts.colH ?? 4)) { const c = { x, z, r: opts.col, y: opts.colH ?? 4 }; G.colliders.push(c); m.userData.collider = c; }
  }
  return m;
}
// tout objet solide posé dans le monde reçoit une collision qui suit sa vraie forme
const NOCOL = /Grass|Flower|Plant|Mushroom|Bush|Path|Dock|Pier|Bridge|Stair|Plank|Rug|Carpet|Fish|Torch|Flag|Lamp|Ship|Drakkar|Water|Cloud|Horn|Coin|Lea[fv]|Banner|Rope|Chain|Sign|Candle|Cup|Plate|Bottle|Book|Scroll|Skull|Bone|Shovel|Hammer|WP_/;
export function autoColliders(root = G.scene) {
  let n = 0;
  for (const m of root.children) {
    const bb = m.userData && m.userData.bbox; if (!bb || !m.name || m.userData.collider || m.userData.noCol || m.position.x < -2000) continue;
    if (/^SM_Boat_0|^SM_Boat_Big|Viking_Ship/.test(m.name)) continue;
    if (NOCOL.test(m.name)) { m.userData.noCol = true; continue; }
    const s = m.scale.x, w = (bb.max.x - bb.min.x) * s, d = (bb.max.z - bb.min.z) * s, h = (bb.max.y - bb.min.y) * s;
    if (h < .45 || Math.max(w, d) < .3) { m.userData.noCol = true; continue; }
    if (/Tree_0|Tree_Dead/.test(m.name)) { const c = { x: m.position.x, z: m.position.z, r: .45 * s, y: 8, tree: true }; G.colliders.push(c); m.userData.collider = c; n++; continue; }
    addBoxCollider(m, .85, Math.min(h + .3, 10)); n++;
  }
  return n;
}

function buildVillage(scene) {
  // quai en planches : la surface praticable est calculée à partir des vraies planches
  const d = W.dock; const dockBox = new THREE.Box3(); const tmpB = new THREE.Box3();
  for (let z = 44; z < 74; z += 8.2) {
    const m = spawn('SM_Wood_Path_8m_A'); m.rotation.y = Math.PI / 2; scene.add(m);
    m.position.set(0, 0, 0); m.updateMatrixWorld(true); tmpB.setFromObject(m);
    const c = tmpB.getCenter(new THREE.Vector3());
    m.position.set(-c.x, d.h - tmpB.max.y, z - c.z); m.updateMatrixWorld(true);
    tmpB.setFromObject(m); dockBox.union(tmpB);
  }
  d.x0 = dockBox.min.x + .15; d.x1 = dockBox.max.x - .15; d.z0 = dockBox.min.z; d.z1 = dockBox.max.z - .2;
  for (let z = d.z0 + 2; z < d.z1; z += 4.1) for (const sx of [d.x0 + .1, d.x1 - .1]) { const p = spawn('SM_Wood_Dock_Pole_A'); p.position.set(sx, -5.2, z); p.scale.y = .95; scene.add(p); }
  place('SM_Barrel_01', 1.5, 52, 0, 1, { y: d.h }); place('SM_Crate_01', -1.5, 58, .3, 1, { y: d.h }); place('SM_Fish_03_Bucket', 1.4, 66, 0, 1, { y: d.h });
  place('SM_Lamp_01', d.x0 - .1, d.z0 + 1, Math.PI / 2, 1, { y: d.h });
  // drakkar amarré (déco)
  const boat = spawn('SM_Boat_01_A'); boat.position.set(-8, -.6, 64); boat.rotation.y = Math.PI / 2; scene.add(boat); W.boat = boat;
  G.colliders.push({ x: -8, z: 64, r: 5, y: 4, bounce: true }); G.colliders.push({ x: -8, z: 58, r: 4, y: 4, bounce: true }); G.colliders.push({ x: -8, z: 70, r: 4, y: 4, bounce: true });

  // place centrale
  place('SM_Firepit_01', PLAZA.x, PLAZA.z, 0, 1.4, { col: 1.2 });
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; place('SM_Rock_Path_01_A', PLAZA.x + Math.cos(a) * 3, PLAZA.z + Math.sin(a) * 3, a, 1.4, { shadow: false }); }
  // chemin vers le quai
  for (let z = 14; z < 42; z += 2.2) place('SM_Rock_Path_01_A', rand(-.4, .4), z, rand(0, 3), 1.6, { shadow: false });

  // décor : maisons du village (non construisibles)
  place('SM_House_02_A', -30, -20, .6, .8, { col: 5 });
  place('SM_Small_House_02_A', 28, -10, -.9, .8, { col: 4.5 });
  place('SM_Rock_House_01', -34, 6, 1.3, .9, { col: 4 });
  place('SM_House_03_A', 30, 6, -1.4, .75, { col: 4 });
  place('SM_Boat_House_01', 24, 40, -.4, .8, { col: 5 });
  place('SM_Village_House_02', 6, -28, 0, .7, { col: 5 });
  place('SM_Tent_01', -36, -4, 1, 1, { col: 2 });

  // props éparpillés
  const props = [['SM_Barrel_01', 1], ['SM_Barrel_06_Wine', 1], ['SM_Crate_01', 1], ['SM_Sack_01_A', 1], ['SM_Hay_01_A', 1], ['SM_Basket_01', 1], ['SM_Cart', 1], ['SM_Wood_Pile_01_A', 1], ['SM_Bench_01', 1]];
  const spots = [[-6, 30], [7, 29], [-12, 4], [12, 2], [-4, -6], [5, -8], [-20, 18], [20, 18], [-14, 30], [15, 31], [-22, -8], [22, -12]];
  for (const [x, z] of spots) { const [n] = pick(props); place(n, x + rand(-1, 1), z + rand(-1, 1), rand(0, 6), 1, { col: .6 }); }
  for (const [x, z] of [[-4, 40], [4, 40], [-10, 14], [10, 14], [-6, 2], [6, 2]]) place('SM_Torch', x, z, 0, 1.4);
  for (const [x, z, f] of [[-3, 42, 'SM_Flag_01_A'], [3, 42, 'SM_Flag_02_A'], [-14, -14, 'SM_Flag_02_A'], [14, -14, 'SM_Flag_01_A']]) place(f, x, z, 0, 1.6);
  place('SM_Grave_Stone_02_A', -40, -18, .4, 1.2); place('SM_Grave_Stone_01_A', -38, -21, 1, 1.2); place('SM_Skull_Deer_01', -36, -20, .4, 1);
  place('SM_Weapon_Rack_01_A', 9.5, 35, -.2, 1, { col: 1 });
  place('SM_Dragon_Pillar_01', -3.5, -2, 0, 1, { col: .7 }); place('SM_Dragon_Pillar_01', 3.5, -2, Math.PI, 1, { col: .7 });
  // palissade
  for (let i = 0; i < 26; i++) {
    const a = Math.PI * .1 + i / 26 * Math.PI * .8 + Math.PI; const r = 44;
    const x = Math.cos(a) * r, z = Math.sin(a) * r * .9 + 4; if (groundAt(x, z) < 1) continue;
    place('SM_Fence_02_A', x, z, -a + Math.PI / 2, 1.2);
  }
}

function buildBackWall(scene) {
  // falaises naturelles derrière les collines : on ne peut plus descendre la pente vers la mer
  const pieces = ['SM_Rock_Cliff_01_A', 'SM_Rock_Cliff_02_A', 'SM_Rock_Cliff_03_A'];
  let i = 0;
  for (let a = Math.PI * 1.02; a < Math.PI * 1.98; a += .075) {
    const R = 53; const x = Math.cos(a) * R, z = 4 + Math.sin(a) * R / 1.08; if (z > -6) continue;
    // hauteur du sol juste à l'intérieur de la limite : la falaise s'élève au-dessus de la crête
    const xi = Math.cos(a) * 50, zi = 4 + Math.sin(a) * 50 / 1.08; const hIn = Math.max(terrainH(xi, zi), terrainH(x, z));
    if (hIn < -1.5) continue;
    const name = pieces[i++ % 3]; const m = spawn(name); const bb = m.userData.bbox; const bh = bb.max.y - bb.min.y, bw = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z);
    const sc = Math.min(9 / bh, 8 / bw) * (.9 + Math.sin(i * 7.7) * .15);
    m.scale.setScalar(sc); m.rotation.y = -a + Math.PI / 2 + Math.sin(i * 3.1) * .4;
    m.position.set(x, hIn - 2.5 - bb.min.y * sc, z); scene.add(m); m.userData.noCol = true;
  }
  // une seule collision continue qui suit la ligne de falaises (voir inBounds)
}

function buildVegetation(scene) {
  const dens = G.settings.vegetation;
  const ok = (x, z) => {
    const h = terrainH(x, z); if (h < 1.6) return false;
    if (Math.hypot(x, z - 8) < 27) return false; // village
    if (Math.abs(x) < 4 && z > 10) return false;
    if (!inBounds(x, z) || !inBounds(x, z - 4)) return false;
    return true;
  };
  let n = 0;
  for (let i = 0; i < 260 && n < 130; i++) {
    const x = rand(-75, 75), z = rand(-75, 55); if (!ok(x, z)) continue;
    const t = pick(['SM_Tree_01_A', 'SM_Tree_01_C', 'SM_Tree_02_A', 'SM_Tree_02_C', 'SM_Tree_01_C']);
    const s = rand(.8, 1.4); place(t, x, z, rand(0, 6), s, { col: .5 * s, colH: 8, settle: false, y: groundAt(x, z) - .15 }); n++;
  }
  for (let i = 0; i < 60; i++) {
    const x = rand(-60, 60), z = rand(-60, 50); if (terrainH(x, z) < 1 || Math.hypot(x, z - 8) < 18) continue;
    place(pick(['SM_Rock_01_A', 'SM_Rock_02_A', 'SM_Rock_03_A', 'SM_Rock_01_Group_A', 'SM_Tree_Stump_01_A', 'SM_Bush_01_A', 'SM_Bush_Flower_01_A', 'SM_Tree_Log_01']), x, z, rand(0, 6), rand(.8, 1.6), { col: .7 });
  }
  // herbe instanciée
  const kinds = [['SM_Grass_01_A', 900], ['SM_Grass_02_A', 260], ['SM_Flower_01_A', 160], ['SM_Flower_Ground_01_A', 200], ['SM_Mushroom_01_A', 40], ['SM_Plant_01_A', 120]];
  const dm = new THREE.Object3D();
  for (const [name, count0] of kinds) {
    const md = A.models[name]; if (!md) continue; const count = Math.floor(count0 * dens);
    for (const part of md.parts) {
      const mesh = new THREE.InstancedMesh(part.geo, A.mats[part.mat], count); mesh.receiveShadow = true; mesh.castShadow = false;
      let k = 0, tries = 0;
      while (k < count && tries++ < count * 6) {
        const x = rand(-70, 70), z = rand(-70, 46); const h = terrainH(x, z); if (h < 1.5) continue;
        if (Math.abs(x) < 2.5 && z > 12) continue;
        dm.position.set(x, h - .05, z); dm.rotation.set(0, rand(0, 6), 0); dm.scale.setScalar(rand(.8, 1.6)); dm.updateMatrix(); mesh.setMatrixAt(k++, dm.matrix);
      }
      mesh.count = k; scene.add(mesh); grassInst.push(mesh);
    }
  }
}

let stars, moon; const nightLights = [];
function buildNight(scene) {
  const n = 900, p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u); p[i * 3] = Math.cos(a) * r * 700; p[i * 3 + 1] = Math.abs(u) * 700; p[i * 3 + 2] = Math.sin(a) * r * 700; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  stars = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); scene.add(stars);
  moon = new THREE.Mesh(new THREE.IcosahedronGeometry(18, 1), new THREE.MeshBasicMaterial({ color: 0xe8f0ff, fog: false, transparent: true })); scene.add(moon);
  for (const [x, z, c] of [[PLAZA.x, PLAZA.z, 0xff8a3a], [-7, 33, 0xffb060], [8, 33, 0xff9a4a], [0, 44, 0xffc070], [0, 70, 0xffc070], [-25, 30, 0xb080ff], [0, -3, 0xffd34a]]) {
    const l = new THREE.PointLight(c, 0, 22, 1.5); l.position.set(x, groundAt(x, z) + 2.5, z); scene.add(l); nightLights.push(l);
  }
}
function buildSkyLife(scene) {
  buildNight(scene);
  for (let i = 0; i < 10; i++) {
    const c = spawn(pick(['SM_Cloud_01', 'SM_Cloud_02', 'SM_Cloud_03']), { shadow: false, receive: false });
    const a = rand(0, Math.PI * 2), r = rand(90, 300); c.position.set(Math.cos(a) * r, rand(55, 95), Math.sin(a) * r); c.rotation.y = rand(0, 6); c.scale.setScalar(rand(.8, 1.6));
    c.userData.speed = rand(.6, 1.6); scene.add(c); clouds.push(c);
  }
  for (let i = 0; i < 7; i++) {
    const b = spawn('SM_Bird', { shadow: false }); b.userData = { r: rand(20, 60), h: rand(18, 35), sp: rand(.15, .35) * (Math.random() < .5 ? 1 : -1), ph: rand(0, 6), cx: rand(-20, 20), cz: rand(-10, 40) };
    b.scale.setScalar(.6); scene.add(b); birds.push(b);
  }
}

// ---------- Zones ----------
let snow = null, embers = null;
export function applyZone(z, instant = false) {
  const Z = ZONES[z]; G.zone = z;
  skyMat.uniforms.top.value.set(Z.sky[0]); skyMat.uniforms.bot.value.set(Z.sky[1]); skyMat.uniforms.sunCol.value.set(Z.sun);
  W.base = { top: new THREE.Color(Z.sky[0]), bot: new THREE.Color(Z.sky[1]), fog: new THREE.Color(Z.fog) };
  G.scene.fog.color.set(Z.fog); waterMat.color.set(Z.water); sun.color.set(Z.sun);
  waterMat.emissive = new THREE.Color(z === 3 ? 0x5a1000 : 0x000000);
  hemi.color.set(z === 2 ? 0x9fc8b0 : z === 3 ? 0xffa070 : z === 4 ? 0xfff0d0 : z === 5 ? 0x6ad8ff : 0xdfefff);
  hemi.intensity = z === 2 ? .9 : z === 3 ? 1.0 : z === 5 ? 1.1 : 1.35; sun.intensity = z === 2 ? 1.2 : z === 3 ? 1.8 : z === 5 ? 1.1 : 2.6;
  if (W.mountains) W.mountains.color.set([0x8a9ab0, 0xdbe6f2, 0x3e4a46, 0x2a1a18, 0xb0b8ff][z]);
  colorTerrain(Math.min(z, 4));
  water.visible = !Z.abyss && !(G.interior && G.interior.cur);
  for (const k in W.zoneGroups) W.zoneGroups[k].visible = (+k === z);
  if (!W.zoneGroups[z]) W.zoneGroups[z] = buildZoneDecor(z);
  W.zoneGroups[z].visible = true;
  W.hemiBase = hemi.intensity; W.sunBase = sun.intensity;
  applyFog();
}
export function setIndoors(v) { water.visible = !v && !ZONES[G.zone].abyss; }
export function applyFog() {
  const s = G.settings; const z = G.zone;
  const far = z === 5 ? Math.min(s.viewDist, 95) : s.viewDist * (z === 2 ? .55 : z === 3 ? .7 : 1);
  G.scene.fog.near = s.fog ? far * .25 : 1e5; G.scene.fog.far = s.fog ? far : 1e5 + 1; W.fogNear = G.scene.fog.near; W.fogFar = G.scene.fog.far;
  if (G.camera) { G.camera.far = Math.max(2400, far + 100); G.camera.updateProjectionMatrix(); }
}
function buildZoneDecor(z) {
  const g = new THREE.Group(); G.scene.add(g);
  if (z === 1) {
    const mat = new THREE.MeshLambertMaterial({ color: 0xeaf6ff, flatShading: true, emissive: 0x223344, emissiveIntensity: .3 });
    for (let i = 0; i < 26; i++) {
      const a = rand(0, Math.PI * 2), r = rand(65, 160);
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), mat); const s = rand(2, 7);
      m.scale.set(s * rand(.8, 1.5), s * rand(.6, 1.3), s * rand(.8, 1.5)); m.position.set(Math.cos(a) * r, s * .2, Math.sin(a) * r); m.rotation.set(rand(0, 1), rand(0, 6), 0);
      m.castShadow = true; g.add(m); m.userData.float = rand(0, 6);
    }
    snow = makeWeather(0xffffff, 900, -2.2, .09); g.add(snow);
  } else if (z === 2) {
    for (let i = 0; i < 9; i++) {
      const a = rand(0, Math.PI * 2), r = rand(70, 130); const x = Math.cos(a) * r, zz = Math.sin(a) * r;
      const rock = spawn('SM_Rock_Cliff_03_A'); rock.position.set(x, -4, zz); rock.scale.setScalar(.35); g.add(rock);
      const t = spawn('SM_Tree_Dead_01_A'); t.position.set(x, 1.5, zz); t.scale.setScalar(1.5); g.add(t);
      const gs = spawn('SM_Grave_Stone_02_A'); gs.position.set(x + 2, 1.2, zz + 1); g.add(gs);
    }
    embers = makeWeather(0x7dffc0, 300, .25, .12, true); g.add(embers);
  } else if (z === 3) {
    const rockM = new THREE.MeshLambertMaterial({ color: 0x241a18, flatShading: true });
    const lavaM = new THREE.MeshBasicMaterial({ color: 0xff5a10 });
    for (let i = 0; i < 30; i++) {
      const a = rand(0, Math.PI * 2), r = rand(60, 170); const s = rand(3, 12);
      const m = new THREE.Mesh(new THREE.ConeGeometry(1, 2.5, 5), rockM); m.scale.set(s, s, s); m.position.set(Math.cos(a) * r, s * .6, Math.sin(a) * r); m.castShadow = true; g.add(m);
      if (Math.random() < .5) { const l = new THREE.Mesh(new THREE.IcosahedronGeometry(.4, 0), lavaM); l.scale.setScalar(s * .9); l.position.copy(m.position).setY(s * 2.2); g.add(l); }
    }
    embers = makeWeather(0xff7a2a, 600, .7, .12, true); g.add(embers);
  } else if (z === 4) {
    // Bifröst
    const tg = new THREE.TorusGeometry(220, 9, 6, 64, Math.PI); const cols = []; const p = tg.attributes.position;
    const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i)); const d = (v.length() - 211) / 18; c.setHSL(clamp(d, 0, 1) * .8, 1, .6); cols.push(c.r, c.g, c.b); }
    tg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    const bif = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    bif.position.set(-40, -20, -120); bif.rotation.y = .4; g.add(bif);
    for (let i = 0; i < 12; i++) {
      const a = rand(0, Math.PI * 2), r = rand(80, 170);
      const m = spawn(pick(['SM_Rock_Cliff_01_A', 'SM_Rock_Cliff_03_A'])); m.rotation.x = Math.PI; m.position.set(Math.cos(a) * r, rand(25, 60), Math.sin(a) * r); m.scale.setScalar(rand(.25, .5)); m.userData.float = rand(0, 6); g.add(m);
    }
    embers = makeWeather(0xffe58a, 400, .15, .1, true); g.add(embers);
  } else if (z === 5) buildAbyss(g);
  return g;
}
function makeWeather(color, n, fall, size, glow = false) {
  const g = new THREE.BufferGeometry(); const p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { p[i * 3] = rand(-40, 40); p[i * 3 + 1] = rand(0, 30); p[i * 3 + 2] = rand(-40, 40); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ color, size: size * 2.2, transparent: true, opacity: .9, depthWrite: false, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending }));
  m.userData = { fall, n }; m.frustumCulled = false; return m;
}

// ---------- Mise à jour ----------
const _tmpC = new THREE.Color(), NIGHT_TOP = new THREE.Color(0x050a1e), NIGHT_BOT = new THREE.Color(0x101a3a), NIGHT_FOG = new THREE.Color(0x0a1020);
W.light = 1; W.night = false; G.world = W;
let lantern = null;
export function updateWorld(dt, t) {
  G.windUniform.value = t; if (G.sunUniform) G.sunUniform.value = W.light ?? 1;
  // ---- cycle jour / nuit ----
  const day = G.slot ? G.slot.day : .38; const ang = (day - .25) * Math.PI * 2; const elev = Math.sin(ang);
  const light = G.zone === 5 ? 1 : clamp(elev * 3 + .45, 0, 1); W.light = light; W.night = light < .35; W.elev = elev;
  if (W.base && skyMat) {
    skyMat.uniforms.top.value.copy(NIGHT_TOP).lerp(W.base.top, light);
    const dusk = clamp(1 - Math.abs(elev) * 4, 0, 1) * (G.zone === 5 ? 0 : 1);
    skyMat.uniforms.bot.value.copy(NIGHT_BOT).lerp(W.base.bot, light).lerp(_tmpC.set(0xff8a4a), dusk * .45);
    G.scene.fog.color.copy(NIGHT_FOG).lerp(W.base.fog, light).lerp(_tmpC.set(0xd8784a), dusk * .25);
    hemi.intensity = (W.hemiBase || 1.3) * (.22 + .78 * light); sun.intensity = (W.sunBase || 2.6) * Math.max(0, light * 1.05 - .05);
    if (W.dim) {   // météo : ciel couvert (ambiance.js)
      hemi.intensity *= 1 - W.dim * .35; sun.intensity *= 1 - W.dim * .75;
      _tmpC.set(0x5a6472); skyMat.uniforms.top.value.lerp(_tmpC, W.dim * .7); skyMat.uniforms.bot.value.lerp(_tmpC.set(0x8a93a0), W.dim * .6);
    }
    if (stars) { stars.material.opacity = clamp(1 - light * 1.6, 0, 1) * (G.zone === 5 ? 0 : 1); stars.position.copy(G.camera.position); stars.rotation.y = day * 2; }
    if (moon) { moon.position.copy(G.camera.position).add(new THREE.Vector3(Math.cos(ang + Math.PI) * 500, Math.sin(ang + Math.PI) * 500, -200)); moon.material.opacity = clamp(1 - light * 1.5, 0, 1); moon.visible = moon.material.opacity > .02 && G.zone !== 5; }
    for (const l of nightLights) l.intensity = clamp(1 - light * 1.4, 0, 1) * (3 + Math.sin(t * 11 + l.position.x) * .4);
  }
  // lanterne la nuit
  const hasL = G.slot && G.slot.owned && G.slot.owned.lanterne && W.night;
  if (hasL && !lantern) { lantern = new THREE.PointLight(0xffc070, 3, 22, 1.4); G.scene.add(lantern); }
  if (lantern) { lantern.visible = !!hasL; if (hasL) lantern.position.copy(G.camera.position).add(new THREE.Vector3(.4, -.3, 0)); }
  const cp = G.camera.position;
  sky.position.copy(cp);
  water.position.x = Math.round(cp.x / 20) * 20; water.position.z = Math.round(cp.z / 20) * 20;
  const sd = new THREE.Vector3(Math.cos((W.elev !== undefined ? ((G.slot ? G.slot.day : .38) - .25) * Math.PI * 2 : .9)) * .7, Math.max(.08, W.elev ?? .62), .35).normalize(); skyMat.uniforms.sunDir.value.copy(sd);
  sun.position.copy(cp).addScaledVector(sd, 90); sun.target.position.copy(cp);
  for (const c of clouds) { c.position.x += c.userData.speed * dt; if (c.position.x > 320) c.position.x = -320; }
  for (const b of birds) { const u = b.userData; u.ph += u.sp * dt; b.position.set(u.cx + Math.cos(u.ph) * u.r, u.h + Math.sin(u.ph * 3) * 1.5, u.cz + Math.sin(u.ph) * u.r); b.rotation.y = -u.ph + (u.sp > 0 ? 0 : Math.PI); b.rotation.z = Math.sin(t * 9 + u.ph) * .3; }
  const zg = W.zoneGroups[G.zone];
  if (zg) zg.children.forEach(m => { if (m.userData.float !== undefined) { m.position.y += Math.sin(t * .6 + m.userData.float) * .004; m.rotation.y += dt * .02; } });
  for (const pts of [snow, embers]) {
    if (!pts || !pts.parent || !pts.parent.visible) continue;
    pts.position.set(cp.x, cp.y - 8, cp.z);
    const p = pts.geometry.attributes.position; const f = pts.userData.fall;
    for (let i = 0; i < p.count; i++) {
      let y = p.getY(i) + (f < 0 ? f : f) * dt * (f < 0 ? 1 : 1) * (f < 0 ? 1 : 1);
      let x = p.getX(i) + Math.sin(t + i) * dt * .5;
      if (f < 0 && y < 0) y = 30; if (f > 0 && y > 30) y = 0;
      p.setXY(i, x, y);
    }
    p.needsUpdate = true;
  }
  updateAbyss(dt, t); updateExpansions(dt);
  if (W.boat) { W.boat.position.y = -.6 + waveH(-8, 64, t) * .8; W.boat.rotation.z = Math.sin(t * .8) * .03; }
  for (const k in W.plots) { const pl = W.plots[k]; if (pl.floaty && pl.mesh) { pl.mesh.position.y = pl.baseY + waveH(pl.x, pl.z, t) * .8; pl.mesh.rotation.z = Math.sin(t * .9 + pl.x) * .03; } }
}
export function setShadowQuality(q) {
  sun.castShadow = q > 0;
  const size = [512, 1024, 2048, 4096][q] || 1024;
  if (sun.shadow.mapSize.x !== size) { sun.shadow.mapSize.set(size, size); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  const ext = [30, 40, 55, 70][q] || 50;
  sun.shadow.camera.left = sun.shadow.camera.bottom = -ext; sun.shadow.camera.right = sun.shadow.camera.top = ext; sun.shadow.camera.updateProjectionMatrix();
}

// ---------- Abysses de Rán : la cité engloutie ----------
let abyssAnim = [];
function buildAbyss(g) {
  const S = 220, N = 110;
  let geo = new THREE.PlaneGeometry(S, S, N, N); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, abyssH(p.getX(i), p.getZ(i)));
  geo = geo.toNonIndexed(); geo.computeVertexNormals();
  const pos = geo.attributes.position; const cols = new Float32Array(pos.count * 3); const c = new THREE.Color();
  for (let i = 0; i < pos.count; i += 3) {
    const h = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3;
    c.set(h < -6 ? 0x0a1a2a : h > 6 ? 0x2a4a5a : (hash(i, 7) > .5 ? 0x3a7a7a : 0x4a8a80)); c.offsetHSL(0, 0, (hash(i, 3) - .5) * .05);
    for (let k = 0; k < 3; k++) cols.set([c.r, c.g, c.b], (i + k) * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const floor = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })); floor.position.x = AX; floor.receiveShadow = true; g.add(floor);
  // surface vue d'en dessous
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(400, 400, 40, 40), new THREE.MeshBasicMaterial({ color: 0x7fe8ff, transparent: true, opacity: .35, side: THREE.DoubleSide, fog: false }));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(AX, 38, 0); g.add(ceil);
  // lueur du gouffre
  const glow = new THREE.Mesh(new THREE.CircleGeometry(15.5, 32), new THREE.MeshBasicMaterial({ color: 0x2affd8, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.rotation.x = -Math.PI / 2; glow.position.set(AX, -.4, -28); g.add(glow); abyssAnim.push({ m: glow, k: 'glow' });
  const ringM = new THREE.Mesh(new THREE.RingGeometry(15.5, 17, 40), new THREE.MeshBasicMaterial({ color: 0x9affff, transparent: true, opacity: .4, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
  ringM.rotation.x = -Math.PI / 2; ringM.position.set(AX, -.35, -28); g.add(ringM); abyssAnim.push({ m: ringM, k: 'ring' });
  // rayons de lumière
  const shaftM = new THREE.MeshBasicMaterial({ color: 0x9fefff, transparent: true, opacity: .07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  for (let i = 0; i < 14; i++) { const sh = new THREE.Mesh(new THREE.ConeGeometry(rand(3, 7), 40, 6, 1, true), shaftM); sh.position.set(AX + rand(-60, 60), 18, rand(-70, 50)); sh.rotation.z = rand(-.25, .25); g.add(sh); abyssAnim.push({ m: sh, k: 'shaft', ph: rand(0, 6) }); }
  // la cité engloutie
  const put = (name, x, z, ry, s, tilt = .15, tint) => { const m = spawn(name, { tint }); m.position.set(AX + x, 0, z); m.rotation.set(rand(-tilt, tilt), ry, rand(-tilt, tilt)); m.scale.setScalar(s); m.position.y = 0; settle(m, .6); g.add(m); if (/House|Boat/.test(name)) addBoxCollider(m, .85, 7); else G.colliders.push({ x: AX + x, z, r: Math.min(3, 1.2 * s), y: 6 }); return m; };
  put('SM_Long_House_01_A', 0, 30, 0, 1.0, .02, 'noye');
  put('SM_Dragon_Pillar_01', -6, 18, 0, 2, 0, 'runes'); put('SM_Dragon_Pillar_01', 6, 18, Math.PI, 2, 0, 'runes');
  const houses = ['SM_House_01_A', 'SM_House_02_A', 'SM_Small_House_02_A', 'SM_Small_House_04_A', 'SM_House_03_A', 'SM_Rock_House_01'];
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + .3; const r = rand(36, 52); const x = Math.cos(a) * r, zz = Math.sin(a) * r; if (Math.hypot(x, zz + 28) < 24) continue; put(houses[i % houses.length], x, zz, -a + Math.PI / 2, .8, .25, 'noye'); }
  for (let i = 0; i < 5; i++) { const a = rand(0, 6), r = rand(25, 55); const m = put(pick(['SM_Boat_01_A', 'SM_Boat_Broken_01', 'SM_Boat_Fishing_01_A']), Math.cos(a) * r, Math.sin(a) * r, rand(0, 6), .9, .45); m.position.y -= .8; }
  // coraux, algues, méduses
  const coralT = ['jade', 'rubis', 'amethyste', 'aurore', 'ambre'];
  for (let i = 0; i < 40; i++) { const a = rand(0, 6), r = rand(20, 70); const x = Math.cos(a) * r, zz = Math.sin(a) * r; if (Math.hypot(x, zz + 28) < 19) continue; const m = spawn(pick(['SM_Rock_01_A', 'SM_Rock_02_A', 'SM_Rock_03_A', 'SM_Mushroom_01_A', 'SM_Bush_Flower_01_A']), { tint: pick(coralT) }); m.position.set(AX + x, 0, zz); m.scale.setScalar(rand(1, 2.6)); settle(m, .2); g.add(m); }
  const kelpM = new THREE.MeshLambertMaterial({ color: 0x2a8a4a, flatShading: true, side: THREE.DoubleSide }); windify(kelpM, 2);
  for (let i = 0; i < 45; i++) { const a = rand(0, 6), r = rand(18, 75); const x = Math.cos(a) * r, zz = Math.sin(a) * r; if (Math.hypot(x, zz + 28) < 18) continue; const h = rand(1.5, 4.5); const k = new THREE.Mesh(new THREE.PlaneGeometry(.35, h, 1, 5).translate(0, h / 2, 0), kelpM); k.position.set(AX + x, groundAt(AX + x, zz) - .1, zz); k.rotation.y = rand(0, 6); g.add(k); }
  const jellyC = [0xff6ad8, 0x6affff, 0xb08aff, 0xffd86a];
  for (let i = 0; i < 24; i++) {
    const col = pick(jellyC); const j = new THREE.Group();
    const bell = new THREE.Mesh(new THREE.SphereGeometry(.7, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .75 })); j.add(bell);
    for (let k = 0; k < 4; k++) { const t = new THREE.Mesh(new THREE.BoxGeometry(.05, 1.6, .05).translate(0, -.8, 0), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .5 })); t.position.set(Math.cos(k * 1.57) * .35, 0, Math.sin(k * 1.57) * .35); j.add(t); }
    j.position.set(AX + rand(-60, 60), rand(6, 26), rand(-70, 50)); j.scale.setScalar(rand(.6, 1.6)); g.add(j); abyssAnim.push({ m: j, k: 'jelly', ph: rand(0, 6), y0: j.position.y });
  }
  const bub = makeWeather(0xbff8ff, 500, .9, .08, true); g.add(bub); W.bubbles = bub;
  emit('abyssBuilt');
}
export function updateAbyss(dt, t) {
  if (G.zone !== 5) return;
  for (const a of abyssAnim) {
    if (a.k === 'glow') a.m.material.opacity = .45 + Math.sin(t * 2) * .15;
    else if (a.k === 'ring') a.m.scale.setScalar(1 + Math.sin(t * 1.5) * .04);
    else if (a.k === 'shaft') a.m.material.opacity = .05 + Math.sin(t * .7 + a.ph) * .03;
    else if (a.k === 'jelly') { const s = Math.sin(t * 2 + a.ph); a.m.position.y = a.y0 + Math.sin(t * .4 + a.ph) * 2 + s * .3; a.m.children[0].scale.set(1 + s * .15, 1 - s * .2, 1 + s * .15); a.m.position.x += Math.sin(t * .2 + a.ph) * dt * .6; }
  }
  const bub = W.bubbles; if (bub) { const p = bub.geometry.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i) + dt * 1.2; if (y > 30) y = 0; p.setY(i, y); } p.needsUpdate = true; bub.position.set(G.camera.position.x, G.camera.position.y - 8, G.camera.position.z); }
}

// ---------- Agrandissement de la ville ----------
const EXP_SETS = [
  [],
  [['SM_House_01_A', .85], ['SM_Small_House_02_A', .8], ['SM_Small_House_04_A', 1], ['SM_House_03_A', .75], ['SM_Small_House_03_A', .85], ['SM_Cart', 1], ['SM_Hay_01_A', 1.2], ['SM_Fence_01_A', 1.3]],
  [['SM_Village_House_01_A', .8], ['SM_Village_House_02', .75], ['SM_House_02_A', .75], ['SM_Tent_01', 1], ['SM_Crane_01', 1], ['SM_Flag_02_A', 1.8], ['SM_Small_House_02_A', .9], ['SM_Barrel_06_Wine', 1.3]],
  [['SM_Long_House_01_A', .6], ['SM_Watch_Tower_01_A', 1.1], ['SM_House_04_A', .75], ['SM_Brazier_01_A', 2], ['SM_Dragon_Pillar_01', 1.2], ['SM_Village_House_01_A', .8], ['SM_Flag_01_A', 1.8]],
  [['SM_House_02_A', .9], ['SM_Long_House_01_A', .65], ['SM_Watch_Tower_01_A', 1.3], ['SM_House_04_A', .85], ['SM_Rock_House_01', 1], ['SM_Brazier_01_A', 2.2], ['SM_Weapon_Rack_01_A', 1.5]],
  [['SM_House_01_A', 1, 'dore'], ['SM_Village_House_02', .9, 'dore'], ['SM_Long_House_01_A', .7, 'divin'], ['SM_Dragon_Pillar_01', 3, 'valhalla'], ['SM_Watch_Tower_01_A', 1.4, 'dore'], ['SM_Coin_Treasure_Chest_01', 6]],
];
const COUNTS = [0, 12, 14, 14, 16, 14];
const expObjs = {};
export function buildExpansion(tier, animate) {
  if (expObjs[tier]) { expObjs[tier].forEach(o => { o.visible = true; if (o.userData.foundation) o.userData.foundation.visible = true; if (o.userData.collider) o.userData.collider.off = false; }); return; }
  let seed = tier * 977 + 13; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const list = []; const taken = [];
  const free = (x, z, r) => { if (Math.hypot(x, z - 8) < 26) return false; if (!inBounds(x, z) || !inBounds(x + r * .7, z - r * .7) || !inBounds(x - r * .7, z - r * .7)) return false; if (Math.abs(x) < 6 && z > 20) return false; for (const t of taken) if (Math.hypot(t[0] - x, t[1] - z) < t[2] + r) return false; for (const k in W.plots) { const p = W.plots[k]; if (Math.hypot(p.x - x, p.z - z) < 9) return false; } for (const c of G.colliders) if (c.r > 2 && Math.hypot(c.x - x, c.z - z) < c.r + r) return false; return true; };
  for (let n = 0, tries = 0; n < COUNTS[tier] && tries < 600; tries++) {
    const a = rnd() * Math.PI * 2, r = 26 + rnd() * (16 + tier * 8); const x = Math.cos(a) * r, z = Math.sin(a) * r * .95 + 2;
    const h = terrainH(x, z); if (h < 1.8) continue;
    const slope = Math.abs(terrainH(x + 3, z) - terrainH(x - 3, z)) + Math.abs(terrainH(x, z + 3) - terrainH(x, z - 3)); if (slope > 4.5) continue;
    const [name, sc, tint] = EXP_SETS[tier][n % EXP_SETS[tier].length];
    const big = /House|Tower|Tent/.test(name); const rad = big ? 5 * sc : 1.2;
    if (!free(x, z, rad)) continue;
    const m = place(name, x, z, Math.atan2(-x, -(z - 8)) + Math.PI, sc, { tint, col: big ? Math.min(5, 3.5 * sc) : .6, sink: big ? .4 : .1 });
    taken.push([x, z, rad]); list.push(m); n++;
    if (animate) { m.userData.popT = -n * .12; m.userData.finalY = m.position.y; m.position.y -= 25; if (m.userData.foundation) m.userData.foundation.visible = false; }
  }
  expObjs[tier] = list; if (animate) popping.push(...list);
}
export function hideExpansions() { for (const k in expObjs) expObjs[k].forEach(o => { o.visible = false; if (o.userData.foundation) o.userData.foundation.visible = false; if (o.userData.collider) o.userData.collider.off = true; }); }
const popping = [];
export function updateExpansions(dt) {
  for (let i = popping.length - 1; i >= 0; i--) {
    const m = popping[i]; m.userData.popT += dt; const t = m.userData.popT; if (t < 0) continue;
    const k = Math.min(1, t / .9); const e = 1 - Math.pow(1 - k, 3);
    m.position.y = m.userData.finalY - 25 * (1 - e) + Math.sin(k * Math.PI) * 1.5;
    if (Math.random() < .3 && k < 1) { import('./fx.js').then(f => f.burst(m.position.x, m.userData.finalY + .3, m.position.z, 3, { color: 0xc8b088, speed: 3, up: 3, size: .3 })); }
    if (k >= 1) { m.position.y = m.userData.finalY; if (m.userData.foundation) m.userData.foundation.visible = true; popping.splice(i, 1); }
  }
}

// ---------- Décor des îles lointaines ----------
function buildIslands(scene) {
  for (const is of ISLANDS) {
    let seed = is.id * 7919; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const at = (r, a) => [is.x + Math.cos(a) * r, is.z + Math.sin(a) * r];
    for (let i = 0; i < 26; i++) { const [x, z] = at(rnd() * is.R * .9, rnd() * 6.3); if (terrainH(x, z) < 2) continue; place(pick(['SM_Tree_01_C', 'SM_Tree_02_C', 'SM_Tree_01_A', 'SM_Tree_Dead_01_A']), x, z, rnd() * 6, .9 + rnd() * .6, { settle: false, y: terrainH(x, z) - .15, col: .6, colH: 8 }); }
    for (let i = 0; i < 14; i++) { const [x, z] = at(is.R * (.4 + rnd() * .7), rnd() * 6.3); place(pick(['SM_Rock_01_Group_A', 'SM_Rock_02_A', 'SM_Rock_03_A', 'SM_Bush_01_A', 'SM_Grave_Stone_02_A']), x, z, rnd() * 6, 1 + rnd() * 1.5, { col: .8 }); }
    // phare : brasero + colonne de lumière visible de loin
    const top = (() => { let bx = is.x, bz = is.z, bh = -1e9; for (let i = 0; i < 40; i++) { const [x, z] = at(rnd() * is.R * .5, rnd() * 6.3); const h = terrainH(x, z); if (h > bh) { bh = h; bx = x; bz = z; } } return [bx, bz, bh]; })();
    place('SM_Brazier_Pillar_01' in {} ? 'SM_Brazier_01_A' : 'SM_Brazier_01_A', top[0], top[1], 0, 2.5);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 160, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xffc85a, transparent: true, opacity: .18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    beam.position.set(top[0], top[2] + 80, top[1]); scene.add(beam);
    const [hx, hz] = at(is.R * .45, 1 + is.id); place(pick(['SM_Rock_House_01', 'SM_Tent_03_A', 'SM_House_03_A']), hx, hz, rnd() * 6, .8, { col: 4 });
    place('SM_Boat_Broken_01', ...at(is.R + 6, 2 + is.id), rnd() * 6, 1.2, { col: 3 });
  }
}
