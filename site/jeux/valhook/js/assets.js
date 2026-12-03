// Chargement des modèles du pack Low Poly Viking World (convertis en bundle binaire)
import { THREE, G } from './core.js';
import { FINISHES } from './cosmetics.js';

const A = { models: {}, mats: {}, tex: {}, ready: false };
export default A;

const TEX_FOR = m => {
  if (m.startsWith('MI_Atlas') || m === 'MI_Bird') return 'atlas.png';
  if (m.startsWith('MI_Roof_01')) return 'roof_01_a.jpg';
  if (m.startsWith('MI_Roof_04')) return 'roof_04_a.jpg';
  if (m.startsWith('MI_Wall_01')) return 'wall_01_a.jpg';
  if (m.startsWith('MI_Wall_04')) return 'wall_04_a.jpg';
  return null;
};

export function windify(mat, strength = 1) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.uTime = G.windUniform;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      #ifdef USE_INSTANCING
        vec4 wp0 = modelMatrix * instanceMatrix * vec4(0.0,0.0,0.0,1.0);
      #else
        vec4 wp0 = modelMatrix * vec4(0.0,0.0,0.0,1.0);
      #endif
      float hw = max(position.y, 0.0) * ${(0.045 * strength).toFixed(4)};
      transformed.x += sin(uTime*1.7 + wp0.x*0.3 + position.y*0.6) * hw;
      transformed.z += cos(uTime*1.3 + wp0.z*0.3 + position.y*0.5) * hw*0.7;
    `);
  };
  mat.customProgramCacheKey = () => 'wind' + strength;
}

export async function loadAssets(onProgress) {
  const base = 'assets/';
  const [json, bin] = await Promise.all([
    fetch(base + 'models.json').then(r => r.json()),
    loadPackedBin(base + 'models.bin.gz.b64.txt', onProgress),
  ]);
  const loader = new THREE.TextureLoader();
  const texNames = ['atlas.png', 'roof_01_a.jpg', 'roof_04_a.jpg', 'wall_01_a.jpg', 'wall_04_a.jpg'];
  await Promise.all(texNames.map(n => new Promise(res => loader.load(base + n, t => {
    t.colorSpace = THREE.SRGBColorSpace; t.flipY = true; t.anisotropy = 4;
    if (!n.startsWith('atlas')) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
    A.tex[n] = t; res();
  }, undefined, () => res()))));

  for (const m of json.mats) {
    const tn = TEX_FOR(m);
    let mat;
    if (m === 'MI_Cloud_Wind') mat = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x8899aa, emissiveIntensity: .35, transparent: true, opacity: .95, fog: false });
    else mat = new THREE.MeshLambertMaterial({ map: A.tex[tn] || null, color: 0xffffff });
    mat.name = m;
    if (/Wind_Tree|Wind_Plant|Wind_Dead/.test(m)) windify(mat, 1);
    else if (/Wind_0[13]/.test(m)) windify(mat, .35);
    if (/Plant|Tree/.test(m)) mat.side = THREE.DoubleSide;
    A.mats[m] = mat;
  }
  for (const [name, md] of Object.entries(json.models)) {
    const parts = md.parts.map(p => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bin, p.p, p.vc * 3), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bin, p.n, p.vc * 3), 3, true));
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(bin, p.u, p.vc * 2), 2));
      g.setIndex(new THREE.BufferAttribute(p.i32 ? new Uint32Array(bin, p.i, p.ic) : new Uint16Array(bin, p.i, p.ic), 1));
      g.computeBoundingSphere();
      return { geo: g, mat: p.mat };
    });
    A.models[name] = { parts, min: new THREE.Vector3(...md.min), max: new THREE.Vector3(...md.max) };
  }
  A.ready = true;
}

// le bundle binaire est gzippé puis encodé en base64 (format texte servi partout)
async function loadPackedBin(url, onProgress) {
  const txt = new TextDecoder().decode(await fetchWithProgress(url, onProgress, 7.4e6));
  const bin = Uint8Array.from(atob(txt.trim()), c => c.charCodeAt(0));
  const ds = new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'));
  return await new Response(ds).arrayBuffer();
}
async function fetchWithProgress(url, onProgress, guess = 9.2e6) {
  const r = await fetch(url);
  const total = +r.headers.get('content-length') || guess;
  if (!r.body || !r.body.getReader) return r.arrayBuffer();
  const reader = r.body.getReader(); const chunks = []; let got = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; chunks.push(value); got += value.length; onProgress && onProgress(Math.min(1, got / total)); }
  const out = new Uint8Array(got); let o = 0; for (const c of chunks) { out.set(c, o); o += c.length; }
  return out.buffer;
}

// Teintes de skins
export const TINTS = {
  none: null,
  or: { color: 0xffd36b, emissive: 0x6b4a00, ei: .55 },
  glace: { color: 0xa8ecff, emissive: 0x1a6a9a, ei: .6 },
  lave: { color: 0xff7a3a, emissive: 0xff3a00, ei: .9 },
  runique: { color: 0x9b84ff, emissive: 0x5a2cff, ei: 1.1 },
  sang: { color: 0xff4a4a, emissive: 0x5a0000, ei: .5 },
  ombre: { color: 0x2c2c38, emissive: 0x120022, ei: .4 },
  // teintes douces pour les bâtiments : on garde les vraies textures
  dore: { color: 0xfff0c2, emissive: 0x3a2600, ei: .12 },
  divin: { color: 0xfff6dc, emissive: 0x4a3300, ei: .2, anim: 'gold' },
  mystique: { color: 0xe6dcff, emissive: 0x1a0a3a, ei: .15 },
  noye: { color: 0xc8f0e8, emissive: 0x002a2a, ei: .12 },
  jade: { color: 0x6dffb0, emissive: 0x007a3a, ei: .6 },
};
for (const f of FINISHES) if (f.r && !TINTS[f.id]) TINTS[f.id] = { color: f.color, emissive: f.em, ei: f.ei, anim: f.anim };
const tintCache = {};
const animMats = [];
// matériaux animés (lave qui pulse, arc-en-ciel du Bifröst, etc.)
const _c = new THREE.Color();
export function updateAnimMats(t) {
  for (const { m, a, base } of animMats) {
    if (a === 'pulse') m.emissiveIntensity = base * (.6 + .5 * Math.sin(t * 4));
    else if (a === 'aurora') { m.emissive.setHSL(.42 + Math.sin(t * .8) * .12, 1, .45); }
    else if (a === 'shimmer') m.emissiveIntensity = base * (.7 + .4 * Math.abs(Math.sin(t * 2.3)) + (Math.random() < .03 ? .8 : 0));
    else if (a === 'rainbow') { m.emissive.setHSL((t * .25) % 1, 1, .5); m.color.setHSL((t * .25 + .1) % 1, .8, .7); }
    else if (a === 'fire') { m.emissive.setHSL(.03 + Math.random() * .04, 1, .45 + Math.sin(t * 13) * .08); }
    else if (a === 'gold') m.emissiveIntensity = base * (.8 + .6 * Math.pow(Math.abs(Math.sin(t * 1.6)), 8));
    else if (a === 'void') { m.emissive.setHSL(.75 + Math.sin(t * 1.2) * .05, 1, .3 + Math.sin(t * 3) * .15); }
  }
}
export function finishMaterial(tint, baseOpts = {}) {
  const t = TINTS[tint]; const m = new THREE.MeshLambertMaterial({ color: t ? t.color : (baseOpts.color ?? 0xffffff), emissive: t ? t.emissive : 0, emissiveIntensity: t ? t.ei : 0, flatShading: true });
  if (t && t.anim) animMats.push({ m, a: t.anim, base: t.ei });
  return m;
}
function tintedMat(key, tint) {
  const k = key + '|' + tint; if (tintCache[k]) return tintCache[k];
  const base = A.mats[key]; const t = TINTS[tint];
  const m = base.clone(); m.onBeforeCompile = base.onBeforeCompile; m.customProgramCacheKey = base.customProgramCacheKey;
  m.color = new THREE.Color(t.color); m.emissive = new THREE.Color(t.emissive); m.emissiveIntensity = t.ei;
  if (t.anim) animMats.push({ m, a: t.anim, base: t.ei });
  return tintCache[k] = m;
}

export function spawn(name, opts = {}) {
  const md = A.models[name];
  const grp = new THREE.Group(); grp.name = name;
  if (!md) { console.warn('modèle manquant', name); return grp; }
  for (const p of md.parts) {
    const mat = opts.tint && TINTS[opts.tint] ? tintedMat(p.mat, opts.tint) : (opts.material || A.mats[p.mat]);
    const m = new THREE.Mesh(p.geo, mat);
    m.castShadow = opts.shadow !== false; m.receiveShadow = opts.receive !== false;
    grp.add(m);
  }
  if (opts.scale) grp.scale.setScalar(opts.scale);
  grp.userData.bbox = { min: md.min.clone(), max: md.max.clone() };
  return grp;
}
export function bboxOf(name) { const m = A.models[name]; return m ? { min: m.min, max: m.max } : null; }

// Centre un modèle sur son pivot (utile pour objets en main / prises)
export function spawnCentered(name, opts = {}) {
  const inner = spawn(name, opts); const md = A.models[name];
  const outer = new THREE.Group();
  if (md) { const c = md.min.clone().add(md.max).multiplyScalar(.5); inner.position.copy(c).multiplyScalar(-1); }
  outer.add(inner); outer.userData.size = md ? md.max.clone().sub(md.min) : new THREE.Vector3(1, 1, 1);
  return outer;
}

// ---------- Générateur d'icônes ----------
let iconR = null, iconScene, iconCam;
const iconCache = {};
export function iconFor(key, buildFn) {
  if (iconCache[key]) return iconCache[key];
  try {
    if (!iconR) {
      const c = document.createElement('canvas'); c.width = c.height = 128;
      iconR = new THREE.WebGLRenderer({ canvas: c, alpha: true, antialias: true, preserveDrawingBuffer: true });
      iconR.outputColorSpace = THREE.SRGBColorSpace;
      iconScene = new THREE.Scene();
      iconScene.add(new THREE.HemisphereLight(0xffffff, 0x6a5a4a, 2.2));
      const d = new THREE.DirectionalLight(0xffffff, 2.2); d.position.set(2, 3, 4); iconScene.add(d);
      iconCam = new THREE.PerspectiveCamera(30, 1, .01, 100);
    }
    const obj = buildFn();
    const box = new THREE.Box3().setFromObject(obj); const s = box.getSize(new THREE.Vector3()); const c = box.getCenter(new THREE.Vector3());
    const piv = new THREE.Group(); obj.position.sub(c); piv.add(obj); piv.rotation.set(-.35, .7, 0);
    const r = Math.max(s.x, s.y, s.z) * .5;
    iconScene.add(piv); iconCam.position.set(0, 0, r / Math.tan(15 * Math.PI / 180) * 1.25); iconCam.lookAt(0, 0, 0);
    iconR.setClearColor(0, 0); iconR.render(iconScene, iconCam);
    const url = iconR.domElement.toDataURL('image/png');
    iconScene.remove(piv);
    return iconCache[key] = url;
  } catch (e) { return ''; }
}
