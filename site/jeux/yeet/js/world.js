/* Yeet Express v2 — world: renderer, lights, merged pixel-textured map, colliders, buildings, characters */
(function () {
  const Y = window.Y, { R, pick, V, clamp } = Y;

  /* ---------- renderer & scene ---------- */
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.autoClear = false;
  Y.renderer = renderer;
  Y.$('#view').appendChild(renderer.domElement);
  const scene = new THREE.Scene(); Y.scene = scene;
  scene.background = new THREE.Color('#9fd6ff');
  scene.fog = new THREE.Fog('#cfe6f2', 70, Y.set.gfx.dist);
  const camera = new THREE.PerspectiveCamera(Y.set.fov, 1, .05, 900); Y.camera = camera;
  Y.resize = () => {
    const px = Y.set.gfx.pixel || 1, q = Y.set.gfx.quality;
    const base = q === 'low' ? .6 : q === 'med' ? .8 : 1;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2) * base / px * (Y.set.gfx.scale || 1));
    renderer.setSize(innerWidth, innerHeight);
    renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    if (Y.vmCam) { Y.vmCam.aspect = camera.aspect; Y.vmCam.updateProjectionMatrix(); }
  };
  addEventListener('resize', Y.resize);
  Y.applyGfx = () => {
    renderer.shadowMap.enabled = !!Y.set.gfx.shadows; sun.castShadow = !!Y.set.gfx.shadows;
    scene.traverse(o => { if (o.material) { const m = Array.isArray(o.material) ? o.material : [o.material]; m.forEach(mm => mm.needsUpdate = true); } });
    scene.fog.far = Y.set.gfx.dist; camera.far = Y.set.gfx.dist + 200; camera.fov = Y.set.fov; camera.updateProjectionMatrix(); Y.resize();
    const S = Y.set, gf = S.gfx, sq = gf.shadowQ || 2048; if (sun.shadow.mapSize.x !== sq) { sun.shadow.mapSize.set(sq, sq); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
    renderer.domElement.style.filter = (gf.bright !== 1 || gf.contrast !== 1 || gf.sat !== 1) ? `brightness(${gf.bright}) contrast(${gf.contrast}) saturate(${gf.sat})` : '';
    (Y.clouds || []).forEach(c => c.visible = gf.clouds !== false);
    const root = document.documentElement; root.style.setProperty('--hudz', S.hud || 1); root.style.setProperty('--xhc', S.xhCol || '#fff');
    document.body.dataset.xh = S.xh || 'cross'; document.body.classList.toggle('nocomp', S.compass === false);
    const fp = document.getElementById('fpsc'); if (fp) fp.style.display = gf.showFps ? 'block' : 'none';
    try { const fs = !!document.fullscreenElement; if (gf.full && !fs) document.documentElement.requestFullscreen().catch(() => {}); else if (!gf.full && fs) document.exitFullscreen().catch(() => {}); } catch (e) {}
  };

  const hemi = new THREE.HemisphereLight('#e4f1ff', '#b49a72', .7); scene.add(hemi); Y.hemi = hemi;
  const sun = new THREE.DirectionalLight('#fff1d8', .95); sun.position.set(60, 110, 40);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 320 }); sun.shadow.bias = -.0008; sun.shadow.normalBias = .02;
  scene.add(sun, sun.target); Y.sun = sun;
  Y.followSun = p => { sun.position.set(p.x + 60, 110, p.z + 40); sun.target.position.set(p.x, 0, p.z); };

  /* sky dome */
  {
    const g = new THREE.SphereGeometry(600, 24, 12), cols = [], top = new THREE.Color('#5aa9f0'), hor = new THREE.Color('#d8efff');
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 600; const c = hor.clone().lerp(top, Math.max(0, y) ** .6); cols.push(c.r, c.g, c.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    const sky = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })); sky.renderOrder = -10; scene.add(sky); Y.sky = sky;
  }

  /* ---------- merged geometry buckets ---------- */
  const TS = { asphalt: 6, sidewalk: 3, siding: 3, brick: 2.4, shingle: 2.5, wood: 2, concrete: 4, metal: 2, plain: 4, carpet: 3, felt: 2, tile: 3, leaves: 2, bark: 1.5, glass: 2, dirt: 4, water: 6, cardboard: 1, grass: 4 };
  const buckets = {};
  const col = new THREE.Color();
  function uvBox(g, w, h, d, ts) {
    const uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / ts, uv.getY(i) * dims[f][1] / ts); }
  }
  function paint(g, c) { col.set(c || '#ffffff'); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
  const IDM = new THREE.Matrix4();
  function push(mk, g, m) { if (m) g.applyMatrix4(m); (buckets[mk] = buckets[mk] || []).push(g.index ? g.toNonIndexed() : g); }
  /* box: material key, size, center (local), color, optional local rotY, matrix */
  function box(mk, w, h, d, x, y, z, c, ry, m) {
    const g = new THREE.BoxGeometry(w, h, d); uvBox(g, w, h, d, TS[mk] || 2); paint(g, c); if (ry) g.rotateY(ry); g.translate(x, y, z); push(mk, g, m);
  }
  function prism(mk, span, h, len, x, y, z, c, m, ry) {
    const L = len / 2, s = span / 2, ts = TS[mk] || 2, sl = Math.hypot(s, h);
    const P = [], U = [];
    const tri = (a, b, cc, ua, ub, uc) => { P.push(...a, ...b, ...cc); U.push(...ua, ...ub, ...uc); };
    const A1 = [-L, 0, -s], B1 = [-L, 0, s], C1 = [-L, h, 0], A2 = [L, 0, -s], B2 = [L, 0, s], C2 = [L, h, 0];
    tri(A1, B1, C1, [-s / ts, 0], [s / ts, 0], [0, h / ts]);
    tri(A2, C2, B2, [-s / ts, 0], [0, h / ts], [s / ts, 0]);
    tri(A1, C1, C2, [0, 0], [0, sl / ts], [len / ts, sl / ts]); tri(A1, C2, A2, [0, 0], [len / ts, sl / ts], [len / ts, 0]);
    tri(B1, B2, C2, [0, 0], [len / ts, 0], [len / ts, sl / ts]); tri(B1, C2, C1, [0, 0], [len / ts, sl / ts], [0, sl / ts]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals();
    paint(g, c); if (ry) g.rotateY(ry); g.translate(x, y, z); push(mk, g, m);
  }
  function plane(mk, w, d, x, y, z, c, m) { const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / (TS[mk] || 2), uv.getY(i) * d / (TS[mk] || 2)); paint(g, c); g.translate(x, y, z); push(mk, g, m); }
  Y.mats = {};
  const BASE = { asphalt: '#5f6471', sidewalk: '#ddd6c6', siding: '#ffffff', brick: '#c0644c', shingle: '#ffffff', wood: '#c99a64', concrete: '#d3cdc1', metal: '#bcc5cf', plain: '#ffffff', carpet: '#a3182f', felt: '#14583a', tile: '#ebe6dc', leaves: '#5fae4e', bark: '#7d5534', glass: '#9fd3ee', dirt: '#9b7653', water: '#4fb3e0', cardboard: '#c99a5e', grass: '#93c45c' };
  function bucketMat(mk) {
    if (Y.mats[mk]) return Y.mats[mk];
    if (mk === 'glow') return (Y.mats[mk] = new THREE.MeshBasicMaterial({ vertexColors: true }));
    const o = { color: BASE[mk] || '#ffffff', vertexColors: true, flatShading: true, specular: 0x000000, shininess: 0 };
    if (mk === 'shingle') o.side = THREE.DoubleSide;
    if (mk === 'water') { o.transparent = true; o.opacity = .85; o.specular = 0x555555; o.shininess = 60; }
    if (mk === 'glass') { o.specular = 0x666666; o.shininess = 80; }
    if (mk === 'carpet') { o.map = Y.pixTex('carpet'); o.color = '#ffffff'; }
    return (Y.mats[mk] = new THREE.MeshPhongMaterial(o));
  }
  function flush() {
    for (const mk in buckets) {
      const list = buckets[mk]; if (!list.length) continue;
      let n = 0; list.forEach(g => n += g.attributes.position.count);
      const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), C = new Float32Array(n * 3); let o = 0;
      list.forEach(g => { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); U.set(g.attributes.uv.array, o * 2); C.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; g.dispose(); });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
      g.computeBoundingSphere();
      const mesh = new THREE.Mesh(g, bucketMat(mk)); mesh.castShadow = mk !== 'asphalt' && mk !== 'sidewalk' && mk !== 'water' && mk !== 'carpet' && mk !== 'tile' && mk !== 'glow'; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; scene.add(mesh);
      buckets[mk] = [];
    }
  }
  Y.box = box; Y.prism = prism; Y.flushWorld = flush;

  /* ---------- colliders with spatial grid ---------- */
  const CELL = 16, grid = new Map(); Y.colliders = [];
  const key = (i, j) => i * 10007 + j;
  function addCol(minX, maxX, minY, maxY, minZ, maxZ, tag) {
    const c = { minX, maxX, minY, maxY, minZ, maxZ, tag: tag || '' }; Y.colliders.push(c);
    for (let i = Math.floor(minX / CELL); i <= Math.floor(maxX / CELL); i++) for (let j = Math.floor(minZ / CELL); j <= Math.floor(maxZ / CELL); j++) { const k = key(i, j); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(c); }
    return c;
  }
  /* collider from local box under matrix (rotation multiples of 90°) */
  const tv = V(), tv2 = V();
  function colBox(w, h, d, x, y, z, m, tag) {
    let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { tv.set(x + sx * w / 2, 0, z + sz * d / 2); if (m) tv.applyMatrix4(m); minX = Math.min(minX, tv.x); maxX = Math.max(maxX, tv.x); minZ = Math.min(minZ, tv.z); maxZ = Math.max(maxZ, tv.z); }
    return addCol(minX, maxX, y - h / 2, y + h / 2, minZ, maxZ, tag);
  }
  Y.addCol = addCol; Y.colBox = colBox;
  const qset = new Set(), qout = [];
  Y.queryCols = (x, z, r) => {
    qset.clear(); qout.length = 0;
    for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) { const l = grid.get(key(i, j)); if (l) for (const c of l) if (!qset.has(c)) { qset.add(c); qout.push(c); } }
    return qout;
  };
  /* ray vs world AABBs (returns distance or Infinity) */
  Y.rayWorld = (o, d, maxD) => {
    let best = maxD; const step = 4;
    for (let s = 0; s < maxD; s += step) {
      const px = o.x + d.x * s, pz = o.z + d.z * s; const cs = Y.queryCols(px, pz, step);
      for (const c of cs) {
        if (c.off) continue;
        let tmin = 0, tmax = best; const ax = ['x', 'y', 'z'], mn = [c.minX, c.minY, c.minZ], mx = [c.maxX, c.maxY, c.maxZ]; let ok = true;
        for (let k = 0; k < 3; k++) { const di = d[ax[k]], oi = o[ax[k]]; if (Math.abs(di) < 1e-8) { if (oi < mn[k] || oi > mx[k]) { ok = false; break; } } else { let t1 = (mn[k] - oi) / di, t2 = (mx[k] - oi) / di; if (t1 > t2) [t1, t2] = [t2, t1]; tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2); if (tmin > tmax) { ok = false; break; } } }
        if (ok && tmin < best) best = tmin;
      }
      if (best < s + step) break;
    }
    if (o.y + d.y * best < 0 || d.y < 0) { const tg = -o.y / d.y; if (d.y < 0 && tg < best) best = tg; }
    return best;
  };

  /* ---------- interactables ---------- */
  Y.inter = [];
  Y.addInter = o => { Y.inter.push(o); return o; };

  /* ---------- layout ---------- */
  const ROADS = [-150, -90, -30, 30, 90, 150], BC = [-120, -60, 0, 60, 120], RW = 10, EDGE = 165;
  Y.ROADS = ROADS; Y.EDGE = EDGE;
  const STREETZ = { '-150': 'Rue du Carton', '-90': 'Avenue du Ruban', '-30': 'Rue des Colis', '30': 'Boulevard du Klaxon', '90': 'Rue de la Palette', '150': 'Rue des Timbres' };

  /* ground */
  { const g = new THREE.PlaneGeometry(900, 900); g.rotateX(-Math.PI / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 225, uv.getY(i) * 225);
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: '#9cc964' })); m.receiveShadow = true; scene.add(m); }
  /* roads, sidewalks, markings */
  for (const r of ROADS) {
    plane('asphalt', 2 * EDGE, RW, 0, .02, r); plane('asphalt', RW, 2 * EDGE, r, .021, 0);
    for (let s = -EDGE + 4; s < EDGE; s += 7) { if (ROADS.some(q => Math.abs(s - q) < 8)) continue; box('plain', 3, .02, .25, s, .045, r, '#fff1a8'); box('plain', .25, .02, 3, r, .046, s, '#fff1a8'); }
    for (const q of ROADS) for (let k = -3; k <= 3; k++) { box('plain', .7, .02, 3.2, q + k * 1.3, .05, r - RW / 2 - 2, '#ffffff'); box('plain', 3.2, .02, .7, r - RW / 2 - 2, .05, q + k * 1.3, '#ffffff'); }
  }
  for (const bx of BC) for (const bz of BC) {
    for (const s of [-1, 1]) { box('sidewalk', 50, .18, 2.6, bx, .09, bz + s * 23.7); box('sidewalk', 2.6, .18, 44.8, bx + s * 23.7, .09, bz); }
  }
  /* street lamps */
  const lampPos = [];
  for (const r of ROADS) for (let s = -EDGE + 15; s < EDGE; s += 30) { if (ROADS.some(q => Math.abs(s - q) < 10)) continue; lampPos.push([s, r + 6.3], [r + 6.3, s]); }
  Y.lampPos = lampPos;
  lampPos.forEach(([x, z]) => { box('metal', .2, 5, .2, x, 2.5, z, '#4a4f5a'); box('metal', .2, .2, 1.4, x, 5, z - .6, '#4a4f5a'); box('plain', .5, .25, .5, x, 4.85, z - 1.2, '#fff6c8'); addCol(x - .15, x + .15, 0, 5, z - .15, z + .15); });
  /* boundary */
  for (const s of [-1, 1]) { addCol(-EDGE - 30, EDGE + 30, 0, 20, s * EDGE + (s > 0 ? 2 : -12), s * EDGE + (s > 0 ? 12 : -2)); addCol(s * EDGE + (s > 0 ? 2 : -12), s * EDGE + (s > 0 ? 12 : -2), 0, 20, -EDGE - 30, EDGE + 30); }
  for (let i = -EDGE; i <= EDGE; i += 2.5) for (const s of [-1, 1]) { box('wood', .2, 1.3, .2, i, .65, s * (EDGE + 3), '#e8dcc8'); box('wood', .2, 1.3, .2, s * (EDGE + 3), .65, i, '#e8dcc8'); }
  for (const s of [-1, 1]) { box('wood', 2 * EDGE + 6, .15, .1, 0, 1.05, s * (EDGE + 3), '#e8dcc8'); box('wood', .1, .15, 2 * EDGE + 6, s * (EDGE + 3), 1.05, 0, '#e8dcc8'); }

  /* trees */
  function tree(x, z, s, noCol) {
    s = s || R(.85, 1.3); const h = 2.6 * s;
    const tr = new THREE.CylinderGeometry(.18 * s, .3 * s, h, 6); paint(tr, '#ffffff'); tr.translate(x, h / 2, z); push('bark', tr);
    const lc = pick(['#ffffff', '#e8f5d8', '#d2ecb8', '#f0f8e0']);
    for (const [ox, oy, oz, r] of [[0, h + .9 * s, 0, 1.7 * s], [.6 * s, h + .3 * s, .3 * s, 1.1 * s], [-.5 * s, h + .5 * s, -.4 * s, 1.2 * s], [0, h + 2 * s, 0, 1.1 * s]]) { const l = new THREE.IcosahedronGeometry(r, 0); paint(l, lc); l.rotateY(R(0, 3)); l.translate(x + ox, oy, z + oz); push('leaves', l); }
    if (!noCol) addCol(x - .3 * s, x + .3 * s, 0, h, z - .3 * s, z + .3 * s, 'tree');
  }
  Y.tree = tree;
  for (let i = 0; i < 160; i++) { const a = R(0, Math.PI * 2), r = R(EDGE + 10, EDGE + 70); tree(Math.cos(a) * r, Math.sin(a) * r, R(1, 1.8), true); }
  /* distant hills */
  for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2, r = R(330, 420); const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), new THREE.MeshLambertMaterial({ color: pick(['#6db850', '#7cc25e', '#5aa844']), flatShading: true })); m.scale.set(R(50, 90), R(18, 40), R(50, 90)); m.position.set(Math.cos(a) * r, -6, Math.sin(a) * r); scene.add(m); }
  /* clouds */
  Y.clouds = [];
  for (let i = 0; i < 18; i++) { const g = new THREE.Group(); const mat = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#c8d8e8' }); for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(new THREE.BoxGeometry(R(8, 14), R(3, 5), R(6, 10)), mat); c.position.set(k * 7 - 10, R(-1, 1.5), R(-3, 3)); g.add(c); } g.position.set(R(-350, 350), R(70, 100), R(-350, 350)); scene.add(g); Y.clouds.push(g); }

  /* ---------- houses ---------- */
  Y.houses = [];
  /* cartoon "wonky suburb" palette: saturated walls, red/orange/teal roofs */
  const WALL = ['#f7d65a', '#8fd0ec', '#a6dc7e', '#f59b8f', '#c9a3dc', '#ffbf69', '#f2f2e6', '#7fd6c2', '#ffd1dc', '#e8c07d'];
  const ROOF = ['#c0392b', '#a93226', '#d35400', '#1f8a8a', '#7b3f2a', '#2e4a7a', '#8e2a4a'];
  const SHUT = ['#2e86de', '#27ae60', '#c0392b', '#8e44ad', '#16a085', '#f39c12', '#34495e'];
  const DOOR = ['#c0392b', '#2e86de', '#16a085', '#8e44ad', '#d35400', '#2c3e50', '#f1c40f'];
  const doorGeo = new THREE.BoxGeometry(1.3, 2.4, .12);
  let hid = 0;
  function house(cx, cz, rot, streetZ) {
    const m = new THREE.Matrix4().makeRotationY(rot).setPosition(cx, 0, cz);
    const w = R(11.5, 13), d = R(9.5, 10.5), h1 = 3.3, h = 6.6, wall = pick(WALL), wall2 = Math.random() < .5 ? wall : pick(WALL), roofC = pick(ROOF), useBrick = Math.random() < .25, trim = '#ffffff', shut = pick(SHUT);
    const LM = (x, y, z, ry, rz) => new THREE.Matrix4().multiplyMatrices(m, new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationY(ry || 0)).multiply(new THREE.Matrix4().makeRotationZ(rz || 0)));
    const ux = R(-.5, .5), uRy = R(-.035, .035), uRz = R(-.02, .02);
    /* ground floor */
    box(useBrick ? 'brick' : 'siding', w, h1, d, 0, h1 / 2, 0, useBrick ? '#ffffff' : wall, 0, m);
    box('plain', w + .5, .3, d + .5, 0, h1, 0, trim, 0, m);
    /* wonky overhanging upper floor */
    box('siding', w + .6, h - h1, d + .4, 0, 0, 0, wall2, 0, LM(ux, h1 + (h - h1) / 2, 0, uRy, uRz));
    box('plain', w + .8, .3, d + .6, 0, 0, 0, trim, 0, LM(ux, h + .1, 0, uRy, uRz));
    /* steep cartoon roof */
    const rh = R(4, 5.6);
    prism('shingle', d + 1.8, rh, w + 1.6, 0, 0, 0, roofC, LM(ux, h + .25, 0, uRy, uRz));
    /* crooked chimney */
    box('brick', 1.1, 3.4, 1.1, 0, 0, 0, '#ffffff', 0, LM(w * .3 + ux, h + 2.6, -d * .15, 0, R(-.12, .12)));
    box('brick', 1.4, .3, 1.4, 0, 0, 0, '#ffffff', 0, LM(w * .3 + ux, h + 4.35, -d * .15, 0, R(-.12, .12)));
    /* optional attic tower */
    if (Math.random() < .35) { const tx = -w * .32 + ux; box('siding', 3.2, 3.4, 3.2, 0, 0, 0, pick(WALL), 0, LM(tx, h + 1.7, -d * .1, R(-.05, .05), R(-.04, .04))); prism('shingle', 4, 3.2, 4, 0, 0, 0, roofC, LM(tx, h + 3.4, -d * .1, R(-.05, .05), 0)); box('glass', 1, 1.1, .1, 0, 0, 0, '#ffffff', 0, LM(tx, h + 1.9, -d * .1 + 1.65, 0, R(-.08, .08))); }
    /* foundation */
    box('concrete', w + .3, .4, d + .3, 0, .2, 0, '#ffffff', 0, m);
    /* porch */
    const dx = -w * .25, fz = d / 2;
    box('wood', 3.6, .35, 2.4, dx, .175, fz + 1.2, '#ffffff', 0, m); box('wood', 3.6, .2, 1, dx, .1, fz + 2.9, '#ffffff', 0, m);
    box('plain', 2, 2.9, .14, dx, 1.65, fz + .02, trim, 0, m);
    box('shingle', 4.2, .2, 2.6, dx, h1 - .25, fz + 1.3, roofC, 0, m);
    for (const sx of [-1.6, 1.6]) box('plain', .18, h1 - .6, .18, dx + sx, (h1 - .6) / 2 + .35, fz + 2.3, trim, 0, m);
    /* windows */
    const win = (x, y, z, ww, hh, side, tilt, shutters) => { const M = LM(x, y, z, side || 0, tilt || 0);
      box('plain', ww + .34, hh + .34, .16, 0, 0, 0, trim, 0, M); box('glass', ww, hh, .18, 0, 0, .01, '#ffffff', 0, M); box('plain', .1, hh, .2, 0, 0, .02, trim, 0, M); box('plain', ww, .1, .2, 0, 0, .02, trim, 0, M);
      box('plain', ww + .5, .14, .34, 0, -hh / 2 - .16, .1, trim, 0, M);
      if (shutters) for (const s of [-1, 1]) box('wood', .45, hh + .2, .1, s * (ww / 2 + .42), 0, .02, shut, 0, M); };
    win(w * .18, 1.8, fz + .03, 1.5, 1.5, 0, R(-.04, .04), true); win(w * .4, 1.9, fz + .03, 1, 1.7, 0, R(-.05, .05), false);
    const uz = fz + .23, winX = -w * .25 + ux;
    win(winX, 4.9, uz, 1.4, 1.4, 0, 0, true); win(w * .06 + ux, 4.9, uz, 1.2, 1.4, 0, R(-.06, .06), true); win(w * .33 + ux, 5, uz, 1, 1, 0, R(-.08, .08), false);
    box('wood', 1.9, .35, .45, winX, 4.0, uz + .3, '#a0522d', 0, m); box('leaves', 1.7, .3, .35, winX, 4.3, uz + .3, '#ff7eb6', 0, m);
    for (const s of [-1, 1]) { win(s * (w / 2 + .03), 1.8, 0, 1.4, 1.3, s * Math.PI / 2, R(-.04, .04), true); win(s * (w / 2 + .33), 4.8, 0, 1.4, 1.3, s * Math.PI / 2, R(-.05, .05), true); }
    win(0, 4.8, -fz - .23, 1.6, 1.3, Math.PI, R(-.05, .05), true);
    /* yard: driveway, path, mailbox, bushes, hedge */
    box('concrete', 3.2, .06, 6.6, w * .32, .03, fz + 3.3, '#ffffff', 0, m);
    box('sidewalk', 1.3, .07, 4.2, dx, .035, fz + 4.4, '#ffffff', 0, m);
    box('wood', .15, 1.1, .15, w * .32 - 2.2, .55, fz + 6.1, '#7a5230', 0, m); box('metal', .45, .4, .7, w * .32 - 2.2, 1.25, fz + 6.1, pick(DOOR), 0, m);
    for (const s of [-1, 1]) box('leaves', 1.4, 1, 1.2, dx + s * 2.6, .5, fz + .8, '#ffffff', 0, m);
    if (Math.random() < .7) { tv.set(-w / 2 - 2.5 + R(-.5, .5), 0, fz + R(2.5, 4.5)).applyMatrix4(m); tree(tv.x, tv.z); }
    /* collider (body + porch step) */
    colBox(w + .3, h1, d + .3, 0, h1 / 2, 0, m, 'house');
    colBox(w + 1.4, h + 5 - h1, d + .5, ux, h1 + (h + 5 - h1) / 2, 0, m, 'house');
    colBox(3.6, .35, 2.4, dx, .175, fz + 1.2, m, 'step');
    for (const sx of [-1.6, 1.6]) colBox(.2, h1, .2, dx + sx, h1 / 2, fz + 2.3, m, 'post');
    /* door (animated) */
    const pivot = new THREE.Group(); tv.set(dx - .65, 0, fz + .08).applyMatrix4(m); pivot.position.copy(tv); pivot.rotation.y = rot;
    const dm = new THREE.Mesh(doorGeo, new THREE.MeshLambertMaterial({ color: pick(DOOR), map: Y.pixTex('wood') })); dm.position.set(.65, 1.4, 0); dm.castShadow = true; pivot.add(dm);
    const knob = new THREE.Mesh(new THREE.BoxGeometry(.12, .12, .12), new THREE.MeshLambertMaterial({ color: '#ffd166' })); knob.position.set(1.15, 1.35, .1); pivot.add(knob);
    scene.add(pivot);
    /* address plate */
    const num = String(100 + hid * 2 + (rot ? 1 : 0)), name = num + ' ' + streetZ;
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(.9, .34), new THREE.MeshBasicMaterial({ map: Y.labelTex(num, '#1f3b5a', '#ffffff', 96, 36, 'bold 26px monospace') }));
    tv.set(dx + 1.45, 2.4, fz + .1).applyMatrix4(m); plate.position.copy(tv); plate.rotation.y = rot; scene.add(plate);
    const fwd = V(Math.sin(rot), 0, Math.cos(rot));
    const H = { id: hid++, name, num, street: streetZ, pos: V(cx, 0, cz), rot, fwd, pivot, door: 0, doorT: 0,
      doorSpot: V(dx, 0, fz + 1.9).applyMatrix4(m), doorPos: V(dx, 0, fz + .3).applyMatrix4(m),
      winPos: V(winX, 4.9, uz + .45).applyMatrix4(m), ladderSpot: V(winX, 0, uz + .8).applyMatrix4(m), w, d };
    Y.houses.push(H);
  }
  for (const bx of BC) for (const bz of BC) {
    const special = (bx === -60 && bz === 0) || (bx === 60 && bz === 60) || (bx === 0 && bz === -60) || (bx === 0 && bz === 0) || (bx === 60 && bz === -60);
    if (special) continue;
    for (const sz of [-1, 1]) for (const sx of [-1, 1]) house(bx + sx * 11.5, bz + sz * 11.2, sz > 0 ? 0 : Math.PI, STREETZ[String(bz + sz * 30)]);
    box('leaves', 44, 1.4, 1.2, bx, .7, bz, '#ffffff'); addCol(bx - 22, bx + 22, 0, 1.4, bz - .6, bz + .6, 'hedge');
  }

  /* ---------- characters (blocky people) ---------- */
  const partGeo = { leg: new THREE.BoxGeometry(.28, .8, .3), torso: new THREE.BoxGeometry(.66, .78, .38), arm: new THREE.BoxGeometry(.22, .74, .24), head: new THREE.BoxGeometry(.5, .5, .5), hat: new THREE.BoxGeometry(.56, .16, .56), brim: new THREE.BoxGeometry(.6, .05, .3) };
  const cm = {}; const CM = c => cm[c] || (cm[c] = new THREE.MeshLambertMaterial({ color: c }));
  Y.makeChar = o => {
    const g = new THREE.Group();
    const limb = (geo, mat, x, y, py) => { const p = new THREE.Group(); p.position.set(x, py, 0); const m = new THREE.Mesh(geo, mat); m.position.y = y - py; m.castShadow = true; p.add(m); g.add(p); return p; };
    const legL = limb(partGeo.leg, CM(o.pants), -.16, .4, .8), legR = limb(partGeo.leg, CM(o.pants), .16, .4, .8);
    const torso = new THREE.Mesh(partGeo.torso, CM(o.shirt)); torso.position.y = 1.19; torso.castShadow = true; g.add(torso);
    const armL = limb(partGeo.arm, CM(o.shirt), -.45, 1.2, 1.53), armR = limb(partGeo.arm, CM(o.shirt), .45, 1.2, 1.53);
    for (const a of [armL, armR]) { const hand = new THREE.Mesh(new THREE.BoxGeometry(.2, .18, .2), CM(o.skin)); hand.position.y = -.72; a.add(hand); }
    const skinM = CM(o.skin), faceM = new THREE.MeshLambertMaterial({ map: Y.faceTex(o.skin, o.angry ? 'angry' : o.mood) });
    const head = new THREE.Mesh(partGeo.head, [skinM, skinM, skinM, skinM, faceM, skinM]); head.position.y = 1.84; head.castShadow = true; g.add(head);
    if (o.hat) { const h = new THREE.Mesh(partGeo.hat, CM(o.hat)); h.position.y = 2.14; g.add(h); const b = new THREE.Mesh(partGeo.brim, CM(o.hat)); b.position.set(0, 2.08, .35); g.add(b); }
    if (o.mask) { const mk = new THREE.Mesh(new THREE.BoxGeometry(.52, .14, .52), CM('#151515')); mk.position.y = 1.9; g.add(mk); const e1 = new THREE.Mesh(new THREE.BoxGeometry(.08, .06, .02), CM('#ffffff')); e1.position.set(-.11, 1.9, .265); g.add(e1); const e2 = e1.clone(); e2.position.x = .11; g.add(e2); }
    if (o.bag) { const b = new THREE.Mesh(new THREE.BoxGeometry(.5, .55, .3), CM('#d9c9a8')); b.position.set(0, 1.2, -.34); g.add(b); }
    if (o.apron) { const a = new THREE.Mesh(new THREE.BoxGeometry(.6, .8, .05), CM(o.apron)); a.position.set(0, 1.0, .21); g.add(a); }
    scene.add(g);
    const setMood = m => { faceM.map = Y.faceTex(o.skin, m); faceM.needsUpdate = true; };
    return { g, legL, legR, armL, armR, head, torso, t: R(0, 6), setMood };
  };
  Y.walkAnim = (c, dt, s, amp) => { c.t += dt * s; const a = Math.sin(c.t) * (amp || .7); c.legL.rotation.x = a; c.legR.rotation.x = -a; c.armL.rotation.x = -a * .8; c.armR.rotation.x = a * .8; };
  Y.idleAnim = (c, dt) => { c.t += dt; c.legL.rotation.x *= .9; c.legR.rotation.x *= .9; c.armL.rotation.x = Math.sin(c.t * 1.5) * .05; c.armR.rotation.x = -Math.sin(c.t * 1.5) * .05; };

  /* ---------- point lights for interiors ---------- */
  Y.lamp = (x, y, z, c, i, d) => { const l = new THREE.PointLight(c || '#ffe2b0', (i || 1) * .85, (d || 18) * 1.15, 1.4); l.position.set(x, y, z); scene.add(l); return l; };

  /* ---------- walls helper (with door gaps) ---------- */
  function wallX(x0, x1, z, h, mk, c, gaps, th) { th = th || .4; let s = x0; (gaps || []).sort((a, b) => a[0] - b[0]).concat([[x1, x1]]).forEach(([g0, g1]) => { if (g0 > s) { box(mk, g0 - s, h, th, (s + g0) / 2, h / 2, z, c); addCol(s, g0, 0, h, z - th / 2, z + th / 2, 'wall'); } if (g1 < x1 && g0 < x1) { box(mk, g1 - g0, h - 3, th, (g0 + g1) / 2, 3 + (h - 3) / 2, z, c); } s = g1; }); }
  function wallZ(z0, z1, x, h, mk, c, gaps, th) { th = th || .4; let s = z0; (gaps || []).sort((a, b) => a[0] - b[0]).concat([[z1, z1]]).forEach(([g0, g1]) => { if (g0 > s) { box(mk, th, h, g0 - s, x, h / 2, (s + g0) / 2, c); addCol(x - th / 2, x + th / 2, 0, h, s, g0, 'wall'); } if (g1 < z1 && g0 < z1) { box(mk, th, h - 3, g1 - g0, x, 3 + (h - 3) / 2, (g0 + g1) / 2, c); } s = g1; }); }
  Y.wallX = wallX; Y.wallZ = wallZ;
  function sign(txt, x, y, z, ry, w, h, bg, fg, glow) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: Y.labelTex(txt, bg, fg, 512, Math.round(512 * h / w), 'bold ' + Math.round(300 * h / w) + 'px monospace'), fog: !glow }));
    m.position.set(x, y, z); m.rotation.y = ry || 0; scene.add(m); return m;
  }
  Y.sign = sign;

  /* ---------- DEPOT (block -60,0): modern warehouse + garage + parking ---------- */
  Y.depot = {};
  function bulbs(x0, x1, y, z, n, c, alongZ) { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : .5; const p = x0 + (x1 - x0) * t; if (alongZ) box('glow', .18, .18, .18, z, y, p, c); else box('glow', .18, .18, .18, p, y, z, c); } }
  Y.bulbs = bulbs;
  function bollard(x, z) { box('metal', .35, 1, .35, x, .5, z, '#f1c40f'); box('plain', .37, .12, .37, x, .75, z, '#2b2b2b'); addCol(x - .2, x + .2, 0, 1, z - .2, z + .2); }
  function pallet(x, z, boxes) { box('wood', 1.2, .15, 1.2, x, .08, z, '#ffffff'); if (boxes) for (let i = 0; i < boxes; i++) box('cardboard', R(.5, .6), R(.4, .55), R(.5, .6), x + ((i % 2) - .5) * .55, .4 + Math.floor(i / 4) * .5, z + ((i >> 1) % 2 - .5) * .55, '#ffffff'); }
  {
    const x0 = -84, x1 = -56, z0 = -20, z1 = 4, H = 8;
    /* floor + safety lines */
    box('concrete', x1 - x0, .1, z1 - z0, (x0 + x1) / 2, .05, (z0 + z1) / 2, '#a3a9b0');
    box('plain', .2, .02, 20, -74, .11, -8, '#f1c40f'); box('plain', .2, .02, 20, -64, .11, -8, '#f1c40f'); box('plain', 10, .02, .2, -69, .11, 1.5, '#f1c40f');
    for (let i = 0; i < 5; i++) box('plain', .9, .02, .3, -69 - 2 + i, .115, 2.6, i % 2 ? '#2b2b2b' : '#f1c40f');
    /* walls: dark base, corrugated metal, orange stripe, clerestory windows */
    const wall = (gx, gz) => {};
    wallX(x0, x1, z0, H, 'metal', '#dfe5ea'); wallZ(z0, z1, x0, H, 'metal', '#dfe5ea');
    wallX(x0, x1, z1, H, 'metal', '#dfe5ea', [[-71.5, -67.5], [-81, -76]]); wallZ(z0, z1, x1, H, 'metal', '#dfe5ea', [[-6, -2]]);
    for (const [a, b, c, alongZ, gaps] of [[x0, x1, z0, 0, []], [x0, x1, z1, 0, [[-81, -76], [-71.5, -67.5]]], [z0, z1, x0, 1, []], [z0, z1, x1, 1, [[-6, -2]]]]) {
      const len = b - a, mid = (a + b) / 2;
      { let s0 = a; for (const [g0, g1] of gaps.concat([[b, b]])) { if (g0 > s0) { const l = g0 - s0, m = (s0 + g0) / 2; if (alongZ) box('plain', .5, 1.2, l, c, .6, m, '#4a5260'); else box('plain', l, 1.2, .5, m, .6, c, '#4a5260'); } s0 = g1; } }
      if (alongZ) { box('plain', .5, .7, len, c, 3.4, mid, '#ff8a00'); box('glass', .5, .9, len - 2, c, 6.2, mid, '#ffffff'); }
      else { box('plain', len, .7, .5, mid, 3.4, c, '#ff8a00'); box('glass', len - 2, .9, .5, mid, 6.2, c, '#ffffff'); }
    }
    /* roof with parapet */
    box('metal', x1 - x0 + 1, .45, z1 - z0 + 1, (x0 + x1) / 2, H + .22, (z0 + z1) / 2, '#7f8a99'); addCol(x0, x1, H, H + .5, z0, z1, 'roof');
    box('plain', x1 - x0 + 1.2, .6, .3, (x0 + x1) / 2, H + .6, z1 + .5, '#2c3e50'); box('plain', x1 - x0 + 1.2, .6, .3, (x0 + x1) / 2, H + .6, z0 - .5, '#2c3e50');
    box('metal', 3, 1.2, 2, -62, H + 1, -14, '#aab4c0'); box('metal', 2, 1, 2, -78, H + .9, -6, '#aab4c0');
    /* entrance: glass door + awning */
    box('plain', 4.4, .25, 2.2, -69.5, 3.6, z1 + 1.1, '#2c3e50'); box('glow', 3.6, .05, 1.8, -69.5, 3.46, z1 + 1.1, '#fff4d6');
    /* loading dock: roll-up door (open, slats up) + bumpers */
    box('metal', 5, 1.4, .3, -78.5, H - 1.3, z1 + .1, '#c0392b'); for (let i = 0; i < 4; i++) box('plain', 5, .06, .32, -78.5, H - 1.95 + i * .35, z1 + .1, '#7b1d14');
    for (let i = 0; i < 6; i++) box('plain', .5, .5, .1, -81 + i * 1, 3.15, z1 + .18, i % 2 ? '#2b2b2b' : '#f1c40f');
    box('concrete', 6, 1, 2.2, -78.5, .5, z1 + 1.1, '#ffffff'); addCol(-81.5, -75.5, 0, 1, z1, z1 + 2.2, 'dock');
    for (const s of [-1, 1]) box('plain', .3, .7, .3, -78.5 + s * 2.2, .9, z1 + 2.3, '#1b1b1b');
    for (const bx of [-73, -66, -62]) bollard(bx, z1 + 2.2);
    /* sign with glow border */
    box('plain', 10.4, 2.2, .3, -69, 5.8, z1 + .35, '#1f2a36'); sign('YEET EXPRESS', -69, 6.05, z1 + .52, 0, 9, 1.2, '#1f2a36', '#ff9a1f', true); sign('DÉPÔT · LIVRAISON', -69, 5.15, z1 + .52, 0, 6, .5, '#1f2a36', '#ffffff', true);
    bulbs(-74, -64, 6.95, z1 + .55, 14, '#ffd166'); bulbs(-74, -64, 4.65, z1 + .55, 14, '#ffd166');
    /* interior: pallet racks full of parcels */
    for (let k = 0; k < 3; k++) {
      const sx = -82.5 + k * 7.5;
      for (const e of [0, 6.5]) for (const ez of [-19.2, -17.6]) { box('metal', .15, 5.4, .15, sx + e, 2.7, ez, '#2e5aac'); }
      for (const ly of [.15, 1.9, 3.65, 5.3]) { box('metal', 6.6, .14, .14, sx + 3.25, ly, -19.2, '#ff8a00'); box('metal', 6.6, .14, .14, sx + 3.25, ly, -17.6, '#ff8a00'); box('wood', 6.4, .06, 1.6, sx + 3.25, ly + .08, -18.4, '#ffffff'); }
      for (let r = 0; r < 3; r++) for (let q = 0; q < 5; q++) if (Math.random() < .85) { const bw = R(.6, 1), bh = R(.5, 1.1); box('cardboard', bw, bh, R(.7, 1.2), sx + .7 + q * 1.25, .25 + r * 1.75 + bh / 2, -18.4, '#ffffff'); }
      addCol(sx - .1, sx + 6.6, 0, 5.4, -19.4, -17.4, 'rack');
    }
    /* conveyor belt with parcels */
    box('metal', 1.4, .9, 12, -82.2, .45, -7, '#3d4652'); box('plain', 1.2, .06, 12, -82.2, .93, -7, '#1b1b1b'); for (let i = 0; i < 12; i++) box('metal', 1.3, .08, .08, -82.2, .95, -12.7 + i, '#8d99a6');
    for (let i = 0; i < 5; i++) box('cardboard', .6, .45, .55, -82.2, 1.2, -11.5 + i * 2.3, '#ffffff'); addCol(-82.9, -81.5, 0, 1, -13, -1, 'belt');
    /* quest pallet zone */
    box('plain', 4, .02, 4, -66, .115, -8, '#f1c40f'); box('plain', 3.6, .025, 3.6, -66, .12, -8, '#a3a9b0');
    box('wood', 2.4, .3, 2.4, -66, .15, -8, '#ffffff'); addCol(-67.2, -64.8, 0, .3, -9.2, -6.8, 'step');
    sign('COLIS DU JOUR', -66, 2.6, -10.3, 0, 2.6, .5, '#ff8a00', '#ffffff', true); box('metal', .1, 2.4, .1, -67.2, 1.2, -10.35, '#4a5260'); box('metal', .1, 2.4, .1, -64.8, 1.2, -10.35, '#4a5260');
    /* office cubicle */
    box('plain', .2, 2.6, 5, -59, 1.3, -15.5, '#f4f6f7'); box('plain', 4.8, 2.6, .2, -61.4, 1.3, -13, '#f4f6f7'); box('glass', .25, 1, 3, -59, 1.7, -15.5, '#ffffff');
    addCol(-59.1, -58.9, 0, 2.6, -18, -13); addCol(-63.8, -59, 0, 2.6, -13.1, -12.9);
    box('wood', 2, .8, 1, -61.5, .4, -16.5, '#8e5a2b'); box('plain', .7, .45, .05, -61.5, 1.05, -16.8, '#10161c'); box('glow', .6, .35, .02, -61.5, 1.05, -16.77, '#5ce1ff');
    /* ladder rack */
    box('metal', .3, 3, 3, -83.5, 1.5, 0, '#2e5aac'); sign('ÉCHELLES', -83.3, 3.3, 0, Math.PI / 2, 2, .45, '#2e5aac', '#ffffff', true);
    /* pallets around */
    pallet(-60, -4, 6); pallet(-60, -1, 3); pallet(-78, -2, 4);
    /* ceiling light panels */
    for (const lx of [-78, -70, -62]) for (const lz of [-14, -4]) box('glow', 3, .1, .8, lx, H - .1, lz, '#fffaf0');
    Y.lamp(-75, 6.5, -9, '#fff4e0', 1, 22); Y.lamp(-63, 6.5, -9, '#fff4e0', 1, 22);
    Y.depot.spawn = V(-70, 0, -11); Y.depot.spawnYaw = Math.PI;
    Y.depot.pallet = V(-66, .3, -8);
    Y.depot.ladderRack = V(-82.4, 0, 0);
    /* garage */
    const gx0 = -54, gx1 = -40, gz0 = -18, gz1 = 6, GH = 6.5;
    box('concrete', gx1 - gx0, .1, gz1 - gz0, (gx0 + gx1) / 2, .05, (gz0 + gz1) / 2, '#8f969e');
    box('plain', 3.2, .02, 9, -47, .11, -6, '#f1c40f'); box('plain', 2.8, .025, 8.6, -47, .115, -6, '#8f969e');
    wallX(gx0, gx1, gz0, GH, 'brick', '#ffffff'); wallZ(gz0, gz1, gx0, GH, 'brick', '#ffffff', [[-6, -2]]); wallZ(gz0, gz1, gx1, GH, 'brick', '#ffffff');
    for (const s of [gx0, gx1]) { box('plain', .9, GH, .9, s + (s === gx0 ? .45 : -.45), GH / 2, gz1, '#3d4652'); addCol(s + (s === gx0 ? 0 : -.9), s + (s === gx0 ? .9 : 0), 0, GH, gz1 - .45, gz1 + .45); }
    box('plain', gx1 - gx0, 1.5, .8, (gx0 + gx1) / 2, GH - .75, gz1, '#3d4652');
    box('metal', gx1 - gx0 - 2, .9, .5, (gx0 + gx1) / 2, GH - 1.95, gz1 - .2, '#dfe5ea'); for (let i = 0; i < 4; i++) box('plain', gx1 - gx0 - 2, .05, .52, (gx0 + gx1) / 2, GH - 2.35 + i * .25, gz1 - .2, '#9aa5b1');
    for (let i = 0; i < 12; i++) box('plain', 1, .35, .1, gx0 + 1.5 + i * 1, GH - 1.1, gz1 + .42, i % 2 ? '#2b2b2b' : '#f1c40f');
    box('metal', gx1 - gx0 + 1, .45, gz1 - gz0 + 1, (gx0 + gx1) / 2, GH + .22, (gz0 + gz1) / 2, '#5d6673'); addCol(gx0, gx1, GH, GH + .5, gz0, gz1, 'roof');
    box('plain', 6.4, 1.3, .3, -47, GH + .9, gz1 + .2, '#1f2a36'); sign('GARAGE', -47, GH + .9, gz1 + .37, 0, 5.6, 1, '#1f2a36', '#ffd166', true); bulbs(-50, -44, GH + 1.62, gz1 + .4, 9, '#ffd166');
    /* garage interior: workbench, tool wall, tires, drums, lift posts */
    box('wood', 4, .9, 1, -47, .45, -17.2, '#8e5a2b'); box('metal', 4, .08, 1.05, -47, .92, -17.2, '#9aa5b1'); addCol(-49, -45, 0, 1, -17.8, -16.6);
    box('plain', 5, 2.4, .1, -47, 2.4, -17.68, '#c0392b'); for (let i = 0; i < 7; i++) box('metal', .1, R(.4, .8), .08, -49.2 + i * .7, 2.4 + R(-.3, .3), -17.58, pick(['#bdc3c7', '#f1c40f', '#2e86de', '#2b2b2b']));
    for (let i = 0; i < 4; i++) { const tg = new THREE.CylinderGeometry(.42, .42, .3, 12); } for (let i = 0; i < 4; i++) box('plain', .9, .3, .9, -52.8, .16 + i * .32, -15, '#1b1b1b'); addCol(-53.3, -52.3, 0, 1.3, -15.5, -14.5);
    for (const [dx, dz, c] of [[-52.9, -11, '#2e86de'], [-52.9, -10, '#c0392b'], [-52.9, -9, '#27ae60']]) { box('metal', .8, 1.1, .8, dx, .55, dz, c); box('plain', .82, .08, .82, dx, .8, dz, '#2b2b2b'); }
    addCol(-53.3, -52.5, 0, 1.1, -11.4, -8.6);
    for (const lx of [-50.5, -43.5]) { box('metal', .3, 3.2, .3, lx, 1.6, -11, '#f1c40f'); addCol(lx - .15, lx + .15, 0, 3.2, -11.15, -10.85); }
    for (const lz of [-12, -2]) box('glow', 3, .1, .6, -47, GH - .1, lz, '#fffaf0');
    Y.lamp(-47, 5.5, -7, '#fff4e0', 1.1, 20);
    Y.depot.truckPos = V(-47, 0, -6); Y.depot.truckYaw = 0;
    /* corridor between hall and garage */
    box('concrete', 2.4, .1, 4, -55, .06, -4, '#c8ccd0'); wallX(-56, -54, -6.2, 3.2, 'metal', '#dfe5ea'); wallX(-56, -54, -1.8, 3.2, 'metal', '#dfe5ea'); box('metal', 2.2, .2, 4.6, -55, 3.3, -4, '#7f8a99');
    /* parking: lines, curb, light poles */
    plane('asphalt', 46, 18, -60, .03, 15);
    for (let i = 0; i < 7; i++) box('plain', .15, .02, 5, -80 + i * 4, .05, 18.5, '#ffffff');
    box('plain', 46, .02, .15, -60, .05, 7, '#f1c40f');
    plane('asphalt', 8, 6, -47, .031, 22);
    for (const px of [-76, -62]) { box('metal', .25, 7, .25, px, 3.5, 21, '#4a4f5a'); box('glow', 1.4, .2, .6, px, 7, 21, '#fff6d8'); addCol(px - .15, px + .15, 0, 7, 20.85, 21.15); }
  }

  /* ---------- GAS STATION (block 60,60) ---------- */
  Y.gas = { pumps: [] };
  {
    const cx = 60, cz = 60;
    plane('asphalt', 46, 40, cx, .03, cz);
    box('plain', 22, .8, 12, cx - 2, 6.4, cz + 6, '#e74c3c'); box('plain', 22.2, .3, 12.2, cx - 2, 6.85, cz + 6, '#ffffff');
    for (const [px, pz] of [[-10, 1], [8, 1], [-10, 11], [8, 11]]) { box('metal', .5, 6, .5, cx + px, 3, cz + pz, '#ecf0f1'); addCol(cx + px - .25, cx + px + .25, 0, 6, cz + pz - .25, cz + pz + .25); }
    for (const px of [-5, 3]) { box('concrete', 2.4, .3, 1.4, cx + px, .15, cz + 6, '#ffffff'); box('metal', 1, 1.8, .8, cx + px, 1.2, cz + 6, '#c0392b'); box('plain', .7, .4, .05, cx + px, 1.6, cz + 6.43, '#1b2631'); box('metal', .2, .6, .2, cx + px + .55, 1.1, cz + 6.2, '#2c3e50');
      addCol(cx + px - .7, cx + px + .7, 0, 2.2, cz + 5.4, cz + 6.6); Y.gas.pumps.push(V(cx + px, 0, cz + 6)); }
    Y.lamp(cx - 2, 6, cz + 6, '#ffffff', .8, 22);
    /* shop */
    const sx0 = cx - 18, sx1 = cx - 4, sz0 = cz - 18, sz1 = cz - 8, SH = 4.2;
    box('tile', sx1 - sx0, .1, sz1 - sz0, (sx0 + sx1) / 2, .06, (sz0 + sz1) / 2, '#ffffff');
    wallX(sx0, sx1, sz0, SH, 'brick', '#ffffff'); wallX(sx0, sx1, sz1, SH, 'brick', '#ffffff', [[cx - 10, cx - 8]]); wallZ(sz0, sz1, sx0, SH, 'brick', '#ffffff'); wallZ(sz0, sz1, sx1, SH, 'brick', '#ffffff');
    box('glass', 3, 1.6, .5, cx - 14, 2, sz1, '#ffffff'); box('glass', 2.4, 1.6, .5, cx - 5.6, 2, sz1, '#ffffff');
    box('metal', sx1 - sx0 + .6, .35, sz1 - sz0 + .6, (sx0 + sx1) / 2, SH + .17, (sz0 + sz1) / 2, '#ecf0f1');
    sign('STATION GAZ-O-RAMA', (sx0 + sx1) / 2, SH + 1, sz1 + .3, 0, 10, 1.2, '#c0392b', '#ffffff');
    box('wood', 4, 1.1, 1, cx - 14, .55, cz - 14, '#8e5a2b'); addCol(cx - 16, cx - 12, 0, 1.1, cz - 14.5, cz - 13.5);
    for (let k = 0; k < 3; k++) { box('metal', 1, 1.8, 5, cx - 6.5 + 0, .9, cz - 14 + 0, '#3d5a80'); }
    addCol(cx - 7, cx - 6, 0, 1.8, cz - 16.5, cz - 11.5);
    for (let k = 0; k < 8; k++) box('cardboard', .4, .5, .4, cx - 6.5, 2 + 0, cz - 16 + k * .55, pick(['#ff9a9a', '#9ad1ff', '#ffe08a', '#b8f2a8']));
    Y.lamp(cx - 11, 3.6, cz - 13, '#fff7e0', 1, 14);
    Y.gas.counter = V(cx - 14, 0, cz - 12.6);
    Y.gas.clerkPos = V(cx - 14, 0, cz - 15.2);
    /* big sign */
    box('metal', .6, 9, .6, cx + 18, 4.5, cz + 18, '#7f8c8d'); addCol(cx + 17.7, cx + 18.3, 0, 9, cz + 17.7, cz + 18.3);
    sign('ESSENCE 1,89 $', cx + 18, 9.5, cz + 18.35, 0, 6, 2, '#2c3e50', '#ffd166');
  }

  /* ---------- CASINO (block 0,-60): art-deco palace ---------- */
  Y.casino = { slots: [] };
  function palm(x, z) { for (let i = 0; i < 6; i++) box('bark', .55 - i * .04, 1.1, .55 - i * .04, x + i * .08, .55 + i * 1.05, z, '#ffffff'); const tx = x + .45, ty = 6.6; for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; box('leaves', 3.2, .18, .7, tx + Math.cos(a) * 1.5, ty - .3, z + Math.sin(a) * 1.5, '#ffffff', -a); } box('leaves', 1, .6, 1, tx, ty, z, '#ffffff'); addCol(x - .3, x + .3, 0, 6, z - .3, z + .3, 'tree'); }
  {
    const cx = 0, cz = -60, x0 = cx - 19, x1 = cx + 19, z0 = cz - 14, z1 = cz + 14, H = 9;
    const WINE = '#6e1f30', GOLD = '#f2c14e', DARK = '#24101a';
    plane('asphalt', 46, 7, cx, .03, cz + 19.5);
    /* plaza + red carpet + stanchions */
    box('tile', 22, .12, 5, cx, .06, z1 + 2.5, '#ffffff');
    box('carpet', 4.2, .14, 8, cx, .08, z1 + 3.6, '#ffffff');
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const px = cx + s * 2.6, pz = z1 + 1.2 + i * 1.9; box('metal', .14, 1, .14, px, .5, pz, GOLD); box('metal', .3, .12, .3, px, 1.02, pz, GOLD); if (i < 3) box('plain', .06, .06, 1.8, px, .85, pz + .95, '#b0152b'); }
    /* body walls */
    box('carpet', x1 - x0, .1, z1 - z0, cx, .06, cz, '#ffffff');
    wallX(x0, x1, z0, H, 'brick', WINE); wallZ(z0, z1, x0, H, 'brick', WINE); wallZ(z0, z1, x1, H, 'brick', WINE);
    wallX(x0, x1, z1, H, 'brick', WINE, [[cx - 2.2, cx + 2.2]]);
    /* exterior trims */
    for (const y of [.6, 4.2, H - .3]) { if (y === .6) { const L = (x1 - x0 + .6) / 2 - 2.2; for (const s of [-1, 1]) box('plain', L, 1.2, .6, cx + s * (2.2 + L / 2), y, z1 + .1, DARK); } else box('plain', x1 - x0 + .6, .35, .6, cx, y, z1 + .1, GOLD); box('plain', x1 - x0 + .6, y === .6 ? 1.2 : .35, .6, cx, y, z0 - .1, y === .6 ? DARK : GOLD); box('plain', .6, y === .6 ? 1.2 : .35, z1 - z0 + .6, x0 - .1, y, cz, y === .6 ? DARK : GOLD); box('plain', .6, y === .6 ? 1.2 : .35, z1 - z0 + .6, x1 + .1, y, cz, y === .6 ? DARK : GOLD); }
    /* glowing windows on facade */
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const wx = cx + s * (8 + i * 3.4); box('plain', 1.9, 2.8, .35, wx, 2.6, z1 + .1, GOLD); box('glow', 1.5, 2.4, .38, wx, 2.6, z1 + .12, '#ffcf7a'); box('plain', 1.5, .1, .4, wx, 2.6, z1 + .14, '#8a5a1a'); box('plain', 1.9, 2.2, .35, wx, 6.6, z1 + .1, GOLD); box('glow', 1.5, 1.8, .38, wx, 6.6, z1 + .12, '#ffcf7a'); }
    /* art-deco stepped tower */
    box('brick', 12, 5, 2, cx, H + 2.5, z1 - .2, WINE); box('brick', 8, 3, 2, cx, H + 6.5, z1 - .2, WINE); box('brick', 4, 2.2, 2, cx, H + 9.1, z1 - .2, WINE);
    for (const [w, y] of [[12.4, H + 5.1], [8.4, H + 8.1], [4.4, H + 10.3]]) box('plain', w, .35, 2.3, cx, y, z1 - .2, GOLD);
    for (const sx of [-5.2, -3.4, 3.4, 5.2]) box('plain', .3, 5, .2, cx + sx, H + 2.5, z1 + .82, GOLD);
    box('glow', .5, 1.6, .5, cx, H + 11.4, z1 - .2, '#ff4d6d');
    addCol(cx - 6, cx + 6, H, H + 10.2, z1 - 1.2, z1 + .8, 'tower');
    /* neon sign + bulb border */
    box('plain', 9.6, 2.6, .25, cx, H + 2.4, z1 + .85, DARK); sign('CASINO', cx, H + 2.45, z1 + 1.0, 0, 8.6, 2, '#24101a', '#ffd166', true);
    bulbs(cx - 4.7, cx + 4.7, H + 3.8, z1 + 1.02, 16, '#fff1b8'); bulbs(cx - 4.7, cx + 4.7, H + 1.05, z1 + 1.02, 16, '#fff1b8');
    for (let i = 0; i < 5; i++) { box('glow', .18, .18, .18, cx - 4.85, H + 1.1 + i * .67, z1 + 1.02, '#fff1b8'); box('glow', .18, .18, .18, cx + 4.85, H + 1.1 + i * .67, z1 + 1.02, '#fff1b8'); }
    sign('LE GRAND JACKPOT', cx, H + 7.2, z1 + .85, 0, 6, .8, '#24101a', '#ff6b9a', true);
    /* entrance: gold columns, marquee with bulbs, glass doors */
    for (const s of [-1, 1]) { box('plain', 1, 5.6, 1, cx + s * 3.2, 2.8, z1 + 1.6, GOLD); box('plain', 1.4, .4, 1.4, cx + s * 3.2, .2, z1 + 1.6, DARK); box('plain', 1.4, .4, 1.4, cx + s * 3.2, 5.7, z1 + 1.6, DARK); addCol(cx + s * 3.2 - .5, cx + s * 3.2 + .5, 0, 5.6, z1 + 1.1, z1 + 2.1); }
    box('plain', 9, .6, 3.6, cx, 6.2, z1 + 1.6, DARK); box('plain', 9.2, .2, 3.8, cx, 6.55, z1 + 1.6, GOLD);
    for (let r = 0; r < 3; r++) bulbs(cx - 4, cx + 4, 5.86, z1 + .5 + r * 1.1, 11, '#fff6d0');
    bulbs(cx - 4.4, cx + 4.4, 6.2, z1 + 3.45, 14, '#ffd166');
    for (const s of [-1, 1]) box('plain', .16, 3.2, .2, cx + s * 2.2, 1.6, z1, GOLD);
    box('plain', 4.4, .5, .5, cx, 3.45, z1, GOLD);
    palm(cx - 8, z1 + 3.2); palm(cx + 8, z1 + 3.2);
    for (const s of [-1, 1]) { box('concrete', 2.4, .8, 2.4, cx + s * 8, .4, z1 + 3.2, '#e8e0d0'); }
    /* roof */
    box('plain', x1 - x0 + 1, .5, z1 - z0 + 1, cx, H + .25, cz, DARK); addCol(x0, x1, H, H + .5, z0, z1, 'roof');
    /* ---- interior ---- */
    
    for (let i = -3; i <= 3; i++) box('plain', .35, .35, z1 - z0 - .8, cx + i * 5, H - .5, cz, GOLD);
    for (const [a, b, c, alongZ] of [[x0, x1, z0 + .3, 0], [z0, z1, x0 + .3, 1], [z0, z1, x1 - .3, 1]]) { const len = b - a, mid = (a + b) / 2; if (alongZ) { box('wood', .12, 1.3, len, c, .65, mid, '#5a2a14'); box('plain', .14, .12, len, c, 1.35, mid, GOLD); box('plain', .14, .12, len, c, 6.5, mid, GOLD); } else { box('wood', len, 1.3, .12, mid, .65, c, '#5a2a14'); box('plain', len, .12, .14, mid, 1.35, c, GOLD); box('plain', len, .12, .14, mid, 6.5, c, GOLD); } }
    for (const [px, pz] of [[cx - 7, cz - 5], [cx + 7, cz - 5], [cx - 7, cz + 6], [cx + 7, cz + 6]]) { box('plain', .9, H, .9, px, H / 2, pz, GOLD); box('plain', 1.3, .4, 1.3, px, .2, pz, DARK); addCol(px - .45, px + .45, 0, H, pz - .45, pz + .45); }
    /* chandeliers */
    for (const [lx, lz] of [[cx, cz - 2], [cx - 11, cz + 3], [cx + 11, cz + 3]]) {
      box('plain', .1, 1.4, .1, lx, H - 1, lz, GOLD); box('plain', 2.2, .2, 2.2, lx, H - 1.8, lz, GOLD);
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; box('glow', .2, .5, .2, lx + Math.cos(a) * 1, H - 2.2, lz + Math.sin(a) * 1, '#fff6d8'); }
      box('glow', .5, .8, .5, lx, H - 2.4, lz, '#fff1c0'); if (lx === cx) Y.lamp(lx, H - 2.8, lz, '#ffd9a0', 1.4, 24);
    }
    /* roulette table: rounded felt, rail, chips, croupier */
    const rz = cz - 2;
    box('wood', 6.4, .85, 3.2, cx, .42, rz, '#4a2010'); for (const s of [-1, 1]) { const end = new THREE.CylinderGeometry(1.6, 1.6, .85, 16); end.translate(cx + s * 3.2, .42, rz); paint(end, '#4a2010'); const u = end.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 2, u.getY(i)); push('wood', end); const ft = new THREE.CylinderGeometry(1.45, 1.45, .06, 16); ft.translate(cx + s * 3.2, .88, rz); paint(ft, '#ffffff'); push('felt', ft); }
    box('felt', 6.4, .06, 2.9, cx, .88, rz, '#ffffff'); box('plain', 6.6, .12, .2, cx, .9, rz - 1.55, '#7a3a1a'); box('plain', 6.6, .12, .2, cx, .9, rz + 1.55, '#7a3a1a');
    addCol(cx - 4.8, cx + 4.8, 0, 1, rz - 1.6, rz + 1.6);
    /* ---- real 3D European wheel: wooden bowl, 37 pockets with frets, numbered ring, gold turret ---- */
    const WX = cx - 3.3, WY = 1.02; const RORD = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26], RRED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
    const ph = (c, o) => new THREE.MeshPhongMaterial(Object.assign({ color: c, shininess: 60, specular: 0x333333 }, o || {}));
    const woodM = ph('#5a2a12', { shininess: 90, specular: 0x553322 }), woodL = ph('#7a3d1c', { shininess: 90 }), goldM = ph('#e8b84a', { shininess: 140, specular: 0xfff1c0, emissive: '#2a1a00' }), redM = ph('#b3121f', { shininess: 80 }), blkM = ph('#141414', { shininess: 80 }), grnM = ph('#0f7a3a', { shininess: 80 }), silver = ph('#d9dee5', { shininess: 160, specular: 0xffffff });
    const bowl = new THREE.Mesh(new THREE.LatheGeometry([[.84, .06], [.86, .1], [.95, .17], [1.02, .2], [1.08, .2], [1.12, .14], [1.12, -.08], [.4, -.08]].map(p => new THREE.Vector2(p[0], p[1])), 64), woodM); bowl.position.set(WX, WY, rz); scene.add(bowl);
    const track = new THREE.Mesh(new THREE.LatheGeometry([[.84, .1], [.95, .175], [1.0, .19]].map(p => new THREE.Vector2(p[0], p[1])), 64), ph('#2a120a', { shininess: 120, specular: 0x886655 })); track.position.copy(bowl.position); scene.add(track);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, d = new THREE.Mesh(new THREE.BoxGeometry(.05, .035, .1), silver); d.position.set(WX - Math.sin(a) * .9, WY + .15, rz + Math.cos(a) * .9); d.rotation.y = -a; d.rotation.x = .5; scene.add(d); }
    const rotor = new THREE.Group(); rotor.position.set(WX, WY, rz); scene.add(rotor);
    const N = 37, SEG = Math.PI * 2 / N;
    RORD.forEach((n, i) => { const m = n === 0 ? grnM : RRED.has(n) ? redM : blkM;
      const pocket = new THREE.Mesh(new THREE.CylinderGeometry(.7, .7, .04, 2, 1, false, -(i + 1) * SEG, SEG), m); pocket.position.y = .06; rotor.add(pocket);
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(.82, .8, .05, 3, 1, true, -(i + 1) * SEG, SEG), m); ring.position.y = .095; rotor.add(ring);
      const top = new THREE.Mesh(new THREE.RingGeometry(.7, .82, 3, 1, -(i + 1) * SEG - Math.PI / 2, SEG), m); top.rotation.x = -Math.PI / 2; top.position.y = .121; rotor.add(top);
      const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.font = 'bold 40px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(n), 32, 34);
      const lab = new THREE.Mesh(new THREE.PlaneGeometry(.085, .085), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true })); const th = (i + .5) * SEG; lab.position.set(-Math.sin(th) * .765, .124, Math.cos(th) * .765); lab.rotation.set(-Math.PI / 2, 0, -th); rotor.add(lab);
      const fr = new THREE.Mesh(new THREE.BoxGeometry(.008, .028, .17), silver); const tb = i * SEG; fr.position.set(-Math.sin(tb) * .61, .095, Math.cos(tb) * .61); fr.rotation.y = -tb; rotor.add(fr); });
    const cone = new THREE.Mesh(new THREE.LatheGeometry([[.52, .08], [.5, .1], [.3, .19], [.12, .22], [0, .22]].map(p => new THREE.Vector2(p[0], p[1])), 48), woodL); rotor.add(cone);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(.16, .2, .05, 24), goldM); cap.position.y = .235; rotor.add(cap);
    const spin = new THREE.Mesh(new THREE.CylinderGeometry(.035, .05, .24, 12), goldM); spin.position.y = .37; rotor.add(spin);
    for (let i = 0; i < 4; i++) { const arm = new THREE.Group(); arm.rotation.y = i * Math.PI / 2; const bar = new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, .3, 8), goldM); bar.rotation.z = Math.PI / 2; bar.position.set(.15, .42, 0); arm.add(bar); const knob = new THREE.Mesh(new THREE.SphereGeometry(.03, 12, 8), goldM); knob.position.set(.3, .42, 0); arm.add(knob); rotor.add(arm); }
    const top2 = new THREE.Mesh(new THREE.SphereGeometry(.04, 12, 8), goldM); top2.position.y = .5; rotor.add(top2);
    const wheel = rotor; Y.casino.wheel = wheel; Y.casino.feltRect = { x0: cx - 2.1, x1: cx + 2.95, z0: rz - .95, z1: rz + .95, y: .922 };
    const ballM = new THREE.Mesh(new THREE.SphereGeometry(.035, 16, 12), new THREE.MeshPhongMaterial({ color: '#ffffff', shininess: 160, specular: 0xffffff, emissive: '#333' })); scene.add(ballM); Y.casino.ball = ballM; ballM.position.set(cx - 3.3 + .75, 1.14, rz);
    Y.casino.roulette = V(cx, 0, rz + 2.1); Y.casino.croupier = V(cx, 0, rz - 2.3);
    /* slot machine row (cabinets with lit screens) */
    for (let i = 0; i < 7; i++) {
      const sx = x0 + 3.2 + i * 2.1, sz = z0 + 1.1, cc = pick(['#c0392b', '#8e44ad', '#2e86de', '#16a085']);
      box('metal', 1.5, 1.2, 1.1, sx, .6, sz, cc); box('metal', 1.5, 1.4, .8, sx, 1.9, sz - .15, cc); box('plain', 1.55, .12, 1.15, sx, 1.22, sz, GOLD);
      box('plain', 1.2, .8, .06, sx, 1.95, sz + .26, '#111111'); for (let k = -1; k <= 1; k++) box('glow', .32, .6, .07, sx + k * .37, 1.95, sz + .27, '#ffffff');
      box('glow', 1.3, .35, .1, sx, 2.85, sz - .1, pick(['#ffd166', '#ff6b9a', '#5ce1ff'])); box('plain', 1.5, .3, .9, sx, 3.15, sz - .15, GOLD);
      box('plain', .5, .08, .5, sx, .75, sz + 1.2, '#b0152b'); box('metal', .1, .7, .1, sx, .35, sz + 1.2, GOLD);
      box('plain', .3, .3, .3, sx + .82, 1.5, sz + .1, '#9aa5b1');
      addCol(sx - .75, sx + .75, 0, 3.3, sz - .6, sz + .55); Y.casino.slots.push({ p: V(sx, 0, sz + 1.5), scr: V(sx, 1.95, sz + .3), n: V(0, 0, 1), lev: V(sx + .9, 1.5, sz + .1) });
    }
    /* bar with bottles */
    box('wood', 8, 1.15, 1.3, x0 + 5.5, .58, z1 - 4.2, '#4a2010'); box('plain', 8.2, .1, 1.5, x0 + 5.5, 1.17, z1 - 4.2, GOLD); addCol(x0 + 1.5, x0 + 9.5, 0, 1.2, z1 - 4.9, z1 - 3.5);
    box('wood', 8, 3, .4, x0 + 5.5, 2.2, z1 - .8, '#3a1a0c'); for (const sy of [1.6, 2.4, 3.2]) { box('plain', 7.6, .06, .5, x0 + 5.5, sy, z1 - 1.05, GOLD); for (let i = 0; i < 12; i++) box('glow', .15, .45, .15, x0 + 2.1 + i * .6, sy + .25, z1 - 1.05, pick(['#8fd14f', '#ffb347', '#5ce1ff', '#ff6b9a', '#f7d65a'])); }
    for (let i = 0; i < 5; i++) { box('plain', .5, .08, .5, x0 + 2.5 + i * 1.5, .8, z1 - 5.6, '#b0152b'); box('metal', .1, .8, .1, x0 + 2.5 + i * 1.5, .4, z1 - 5.6, GOLD); }
    /* body-bet booth */
    box('wood', 1.3, 1.15, 5.4, x1 - 3.2, .58, cz + 4, '#2a0a0a'); box('plain', 1.5, .1, 5.6, x1 - 3.2, 1.17, cz + 4, '#7b0000'); addCol(x1 - 3.9, x1 - 2.5, 0, 1.2, cz + 1.3, cz + 6.7);
    box('plain', .2, 4.4, 6.6, x1 - .45, 2.2, cz + 4, '#3a0000'); box('glow', .1, .1, 6.6, x1 - .55, 4.35, cz + 4, '#ff2e2e');
    sign('PARI CORPOREL', x1 - .6, 3.4, cz + 4, -Math.PI / 2, 4.6, .9, '#3a0000', '#ff6b6b', true);
    for (let i = 0; i < 4; i++) box('metal', .08, .5, .08, x1 - .6, 2.1, cz + 2.2 + i * 1.2, '#cfd6de');
    Y.casino.body = V(x1 - 4.6, 0, cz + 4); Y.casino.bookie = V(x1 - 1.6, 0, cz + 4);
    /* ===== luxury interior pass: bright cream & gold, full of life ===== */
    {
      const CREAM = '#f6ead0', IVORY = '#fff8ea', VELVET = '#7a1f5c', EMER = '#0f6b4f';
      /* bright ceiling with gold coffers + LED strips */
      box('plain', x1 - x0 - .9, .25, z1 - z0 - .9, cx, H - .45, cz, '#d9c59a');
      for (let i = -3; i <= 3; i++) box('plain', .3, .3, z1 - z0 - 1, cx + i * 5, H - .7, cz, GOLD);
      for (let j = -2; j <= 2; j++) box('plain', x1 - x0 - 1, .3, .3, cx, H - .7, cz + j * 5.5, GOLD);
      for (const zz of [z0 + .8, z1 - .8]) box('glow', x1 - x0 - 2, .12, .12, cx, H - .9, zz, '#fff2c4');
      for (const xx of [x0 + .8, x1 - .8]) box('glow', .12, .12, z1 - z0 - 2, xx, H - .9, cz, '#fff2c4');
      /* cream wall panels with gold pilasters, mirrors and sconces (inner faces) */
      const panelRun = (a, b, c, alongZ, skip) => { const len = b - a; for (let k = 0; k < Math.floor(len / 4); k++) { const m = a + 2 + k * 4; if (skip && skip(m)) continue;
        if (alongZ) { box('plain', .1, 5, 3.4, c, 4, m, CREAM); box('plain', .14, 5.2, .3, c, 4, m - 1.85, GOLD); box('glow', .06, 2.6, 1.8, c + (c < cx ? .07 : -.07), 4.2, m, '#e8f4ff'); box('glow', .2, .35, .2, c + (c < cx ? .15 : -.15), 4.2, m - 1.85, '#ffe7a8'); }
        else { box('plain', 3.4, 5, .1, m, 4, c, CREAM); box('plain', .3, 5.2, .14, m - 1.85, 4, c, GOLD); box('glow', 1.8, 2.6, .06, m, 4.2, c + (c < cz ? .07 : -.07), '#e8f4ff'); box('glow', .2, .35, .2, m - 1.85, 4.2, c + (c < cz ? .15 : -.15), '#ffe7a8'); } } };
      panelRun(z0, z1, x0 + .42, true); panelRun(z0, z1, x1 - .42, true, m => m > cz + .5 && m < cz + 7.5); panelRun(x0, x1, z0 + .42, false, m => m < cx - 2);
      /* marble checker floor zones with gold borders */
      const marble = (w, d, x, z) => { box('plain', w + .4, .03, d + .4, x, .115, z, GOLD); for (let i = 0; i < Math.floor(w / 1.2); i++) for (let j = 0; j < Math.floor(d / 1.2); j++) box('plain', 1.2, .035, 1.2, x - w / 2 + .6 + i * 1.2, .12, z - d / 2 + .6 + j * 1.2, (i + j) % 2 ? '#f4f1ea' : '#2b2b30'); };
      marble(13.2, 8.4, cx, cz - 2); marble(6, 10.8, cx - 13, cz - 3); marble(4.8, 4.8, cx, cz + 8.5);
      /* centerpiece: gold dice fountain */
      { const fx = cx, fz = cz + 8.5; box('concrete', 3.6, .6, 3.6, fx, .3, fz, IVORY); box('water', 3.1, .1, 3.1, fx, .62, fz, '#ffffff'); const dGold = new THREE.MeshPhongMaterial({ color: GOLD, emissive: '#3a2600', shininess: 90, specular: 0xfff1c0, flatShading: true }), dPip = new THREE.MeshBasicMaterial({ color: '#ffffff' });
        const die = (s, x, y, z, ry, rz) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(0, ry, rz); const cube = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), dGold); cube.castShadow = true; g.add(cube); const pg = new THREE.BoxGeometry(s * .16, s * .16, s * .03), o = s * .25, f = s / 2 + .006;
          const face = (pts, pos, rot) => pts.forEach(([a, b]) => { const m = new THREE.Mesh(pg, dPip); const v = new THREE.Vector3(a * o, b * o, 0).applyEuler(rot).add(pos); m.position.copy(v); m.rotation.copy(rot); g.add(m); });
          face([[0, 0]], new THREE.Vector3(0, 0, f), new THREE.Euler()); face([[-1, -1], [0, 0], [1, 1]], new THREE.Vector3(f, 0, 0), new THREE.Euler(0, Math.PI / 2, 0)); face([[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], new THREE.Vector3(0, f, 0), new THREE.Euler(-Math.PI / 2, 0, 0));
          face([[-1, -1], [1, 1]], new THREE.Vector3(-f, 0, 0), new THREE.Euler(0, -Math.PI / 2, 0)); face([[-1, -1], [1, 1], [-1, 1], [1, -1]], new THREE.Vector3(0, 0, -f), new THREE.Euler(0, Math.PI, 0)); face([[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]], new THREE.Vector3(0, -f, 0), new THREE.Euler(Math.PI / 2, 0, 0)); scene.add(g); return g; };
        die(1.1, fx, 1.22, fz, .5, 0); die(.85, fx + .05, 2.2, fz - .05, 1.25, .12);
        for (const s of [-1, 1]) for (const t of [-1, 1]) box('glow', .12, .9, .12, fx + s * 1.5, 1, fz + t * 1.5, '#9fe8ff');
        addCol(fx - 1.8, fx + 1.8, 0, 2.8, fz - 1.8, fz + 1.8); }
      /* blackjack tables with dealer spots */
      Y.casino.dealers = [];
      for (const tz of [cz - 6, cz]) { const tx = cx - 13;
        const g1 = new THREE.CylinderGeometry(1.9, 1.9, .85, 20, 1, false, 0, Math.PI); g1.translate(tx, .42, tz); paint(g1, '#4a2010'); push('wood', g1);
        const g2 = new THREE.CylinderGeometry(1.75, 1.75, .06, 20, 1, false, 0, Math.PI); g2.translate(tx, .88, tz); paint(g2, '#ffffff'); push('felt', g2);
        box('wood', .3, .9, 3.8, tx - .05, .45, tz, '#4a2010');
        for (let k = 0; k < 5; k++) { const a = (k + .5) / 5 * Math.PI; box('plain', .25, .02, .35, tx + Math.sin(a) * 1.2, .92, tz + Math.cos(a) * 1.2, '#ffffff'); box('plain', .5, .08, .5, tx + Math.sin(a) * 2.5, .8, tz + Math.cos(a) * 2.5, '#b0152b'); box('metal', .1, .8, .1, tx + Math.sin(a) * 2.5, .4, tz + Math.cos(a) * 2.5, GOLD); }
        box('glow', .6, .02, .4, tx + .6, .925, tz, '#ffffff'); sign('BLACKJACK', tx - .3, 2.4, tz, Math.PI / 2, 2.2, .45, '#0f3d2e', '#ffd166', true);
        addCol(tx - .2, tx + 1.9, 0, .95, tz - 1.9, tz + 1.9); Y.casino.dealers.push({ p: V(tx - .9, 0, tz), yaw: Math.PI / 2 }); }
      /* poker table */
      { const px = cx + 6.2, pz = cz + 9; box('wood', 3.6, .85, 2.2, px, .42, pz, '#4a2010'); for (const s of [-1, 1]) { const e = new THREE.CylinderGeometry(1.1, 1.1, .85, 16); e.translate(px + s * 1.8, .42, pz); paint(e, '#4a2010'); push('wood', e); const f = new THREE.CylinderGeometry(.98, .98, .06, 16); f.translate(px + s * 1.8, .88, pz); paint(f, '#ffffff'); push('felt', f); }
        box('felt', 3.6, .06, 1.95, px, .88, pz, '#ffffff'); for (let k = 0; k < 5; k++) box('plain', .2, .02, .28, px - 1 + k * .5, .92, pz, '#ffffff'); addCol(px - 2.9, px + 2.9, 0, .95, pz - 1.1, pz + 1.1); sign('POKER', px, 2.4, pz - .01, 0, 1.6, .4, '#0f3d2e', '#ffd166', true); }
      /* slot island (back to back, facing ±x) */
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const sx = cx + 11 + s * .7, sz = cz - 9.5 + i * 1.9, cc = pick(['#c0392b', '#8e44ad', '#1f6fb2', '#b8860b']);
        box('metal', 1.1, 1.2, 1.5, sx, .6, sz, cc); box('metal', .8, 1.5, 1.5, sx - s * .15, 1.95, sz, cc); box('plain', 1.15, .12, 1.55, sx, 1.22, sz, GOLD);
        box('plain', .06, .8, 1.2, sx + s * .27, 1.95, sz, '#111111'); for (let k = -1; k <= 1; k++) box('glow', .07, .6, .32, sx + s * .29, 1.95, sz + k * .37, '#ffffff');
        box('glow', .1, .35, 1.3, sx + s * .2, 2.9, sz, pick(['#ffd166', '#ff6b9a', '#5ce1ff', '#7dff9a'])); box('plain', .9, .3, 1.5, sx - s * .1, 3.2, sz, GOLD);
        box('plain', .5, .08, .5, sx + s * 1.2, .75, sz, '#b0152b'); box('metal', .1, .7, .1, sx + s * 1.2, .35, sz, GOLD);
        box('plain', .3, .3, .3, sx + s * .1, 1.5, sz - s * .8, '#9aa5b1'); Y.casino.slots.push({ p: V(sx + s * 1.6, 0, sz), scr: V(sx + s * .32, 1.95, sz), n: V(s, 0, 0), lev: V(sx + s * .1, 1.5, sz - s * .86) }); }
      box('glow', .2, .2, 8, cx + 11, 3.5, cz - 6.6, '#ffd166'); addCol(cx + 10.2, cx + 11.8, 0, 3.4, cz - 10.4, cz - 2.8);
      sign('MACHINES À SOUS', cx + 11, 4.2, cz - 6.6, Math.PI / 2, 4, .6, '#24101a', '#ffd166', true); sign('MACHINES À SOUS', cx + 11, 4.2, cz - 6.6, -Math.PI / 2, 4, .6, '#24101a', '#ffd166', true);
      /* jackpot board over back slots */
      box('plain', 12.4, 2.4, .2, cx - 9.4, 5.4, z0 + .5, '#1a0b1f'); sign('JACKPOT  1 000 000 $', cx - 9.4, 5.6, z0 + .62, 0, 11.4, 1.3, '#1a0b1f', '#ff4d6d', true); bulbs(cx - 15.4, cx - 3.4, 6.7, z0 + .65, 20, '#fff1b8'); bulbs(cx - 15.4, cx - 3.4, 4.3, z0 + .65, 20, '#fff1b8');
      /* VIP velvet lounge (front-right) */
      { const lx = cx + 13.5, lz = z1 - 3.2; box('carpet', 7, .04, 5, lx, .12, lz, '#ffffff');
        box('plain', 5, .5, 1.1, lx, .45, lz + 1.6, VELVET); box('plain', 5, 1, .35, lx, .95, lz + 2.1, VELVET); for (const s of [-1, 1]) box('plain', .35, .8, 1.1, lx + s * 2.6, .6, lz + 1.6, VELVET);
        box('plain', 1.1, .5, 3, lx - 3.1, .45, lz - .2, VELVET); box('plain', .35, 1, 3, lx - 3.6, .95, lz - .2, VELVET);
        box('plain', 2, .1, 1.1, lx, .55, lz, GOLD); box('glass', 2, .06, 1.1, lx, .62, lz, '#ffffff'); box('metal', .1, .5, .1, lx, .28, lz, GOLD);
        addCol(lx - 2.9, lx + 2.9, 0, 1, lz + 1, lz + 2.3); addCol(lx - 3.8, lx - 2.5, 0, 1, lz - 1.7, lz + 1.3); addCol(lx - 1, lx + 1, 0, .6, lz - .55, lz + .55);
        sign('SALON VIP', lx, 3.6, z1 - .55, Math.PI, 3, .6, '#24101a', '#ffd166', true); Y.lamp(lx, 4.5, lz, '#ffd9b0', 1, 12); }
      /* plants */
      for (const [px, pz] of [[cx - 4, z1 - 1.3], [cx + 4, z1 - 1.3], [x0 + 1.4, cz - 10], [x1 - 1.4, cz - 10], [x0 + 1.4, cz + 1], [cx + 17, cz - 1]]) { box('plain', .8, .8, .8, px, .4, pz, GOLD); box('leaves', 1.2, 1.4, 1.2, px, 1.5, pz, '#ffffff'); box('leaves', .8, .8, .8, px, 2.4, pz, '#ffffff'); addCol(px - .45, px + .45, 0, 2.6, pz - .45, pz + .45); }
      /* velvet rope lines along entrance aisle */
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const px = cx + s * 2.2, pz = z1 - 1.6 - i * 2.2; box('metal', .12, .95, .12, px, .48, pz, GOLD); box('metal', .26, .1, .26, px, .98, pz, GOLD); if (i < 2) box('plain', .06, .06, 2.1, px, .8, pz - 1.1, '#b0152b'); }
      /* brighter lighting */
      for (const [lx, lz] of [[cx - 11, cz - 5], [cx + 10, cz - 3]]) Y.lamp(lx, H - 2, lz, '#fff2d8', 1, 22);
      /* NPC spots */
      Y.casino.npcs = [{ p: V(x0 + 3.2, 0, z0 + 2.4), yaw: Math.PI, kind: 'slot' }, { p: V(x0 + 7.4, 0, z0 + 2.4), yaw: Math.PI, kind: 'slot' }, { p: V(x0 + 11.6, 0, z0 + 2.4), yaw: Math.PI, kind: 'slot' },
        { p: V(cx + 12.6, 0, cz - 7.6), yaw: -Math.PI / 2, kind: 'slot' }, { p: V(cx + 9.4, 0, cz - 3.8), yaw: Math.PI / 2, kind: 'slot' },
        { p: V(cx - 1.5, 0, cz - 4.4), yaw: 0, kind: 'table' }, { p: V(cx + 2, 0, cz - 4.4), yaw: 0, kind: 'table' }, { p: V(cx - 10.4, 0, cz - 7), yaw: -Math.PI / 2, kind: 'table' }, { p: V(cx - 10.6, 0, cz + 1), yaw: -Math.PI / 2, kind: 'table' },
        { p: V(cx + 6.2, 0, cz + 10.7), yaw: Math.PI, kind: 'table' }, { p: V(cx + 4.8, 0, cz + 7.4), yaw: 0, kind: 'table' }, { p: V(cx + 13.5, 0, z1 - 1.6), yaw: Math.PI, kind: 'sit' }, { p: V(x0 + 4, 0, z1 - 5.9), yaw: Math.PI, kind: 'bar' }, { p: V(x0 + 7, 0, z1 - 5.9), yaw: Math.PI, kind: 'bar' }];
      Y.casino.waiter = [V(cx - 6, 0, cz + 4), V(cx + 6, 0, cz + 4), V(cx + 6, 0, cz - 9), V(cx - 6, 0, cz - 9)];
      Y.casino.guard = { p: V(cx + 3.4, 0, z1 - 1.2), yaw: Math.PI };
    }
    Y.casino.inside = (p) => p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1;
  }
  function rouletteTex() {
    const ORDER = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26], REDS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.translate(128, 128);
    x.fillStyle = '#5a2a14'; x.beginPath(); x.arc(0, 0, 128, 0, 7); x.fill(); x.fillStyle = '#f2c14e'; x.beginPath(); x.arc(0, 0, 122, 0, 7); x.fill();
    for (let i = 0; i < 37; i++) { const a0 = i / 37 * Math.PI * 2, a1 = (i + 1) / 37 * Math.PI * 2, n = ORDER[i]; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 116, a0, a1); x.closePath(); x.fillStyle = n === 0 ? '#1e8449' : REDS.has(n) ? '#c0392b' : '#151515'; x.fill(); x.strokeStyle = '#f2c14e'; x.lineWidth = 1; x.stroke(); x.save(); x.rotate((a0 + a1) / 2); x.fillStyle = '#fff'; x.font = 'bold 11px monospace'; x.textAlign = 'center'; x.fillText(n, 104, 4); x.restore(); }
    x.fillStyle = '#6b3a1f'; x.beginPath(); x.arc(0, 0, 66, 0, 7); x.fill(); x.fillStyle = '#f2c14e'; x.fillRect(-5, -40, 10, 80); x.fillRect(-40, -5, 80, 10); x.beginPath(); x.arc(0, 0, 12, 0, 7); x.fill();
    const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; return t;
  }

  /* ---------- PARK (block 0,0) ---------- */
  {
    plane('water', 20, 14, 0, .08, 2, '#ffffff'); box('concrete', 21, .4, .6, 0, .2, -5.3, '#ffffff'); box('concrete', 21, .4, .6, 0, .2, 9.3, '#ffffff'); box('concrete', .6, .4, 14.6, -10.3, .2, 2, '#ffffff'); box('concrete', .6, .4, 14.6, 10.3, .2, 2, '#ffffff');
    addCol(-10.6, 10.6, 0, .4, -5.6, 9.6, 'pond');
    box('concrete', 2, 1.2, 2, 0, .6, 2, '#ffffff'); box('concrete', .6, 2.4, .6, 0, 1.6, 2, '#ffffff'); box('water', 1.4, .2, 1.4, 0, 2.6, 2, '#ffffff');
    box('sidewalk', 3, .08, 40, 0, .04, -2, '#ffffff'); box('sidewalk', 40, .08, 3, 0, .04, -12, '#ffffff');
    for (const [bx, bz] of [[-6, -9], [6, -9], [-14, 2], [14, 2]]) { box('wood', 2.4, .15, .7, bx, .55, bz, '#ffffff'); box('wood', 2.4, .6, .12, bx, .9, bz - .3, '#ffffff'); box('metal', .1, .5, .6, bx - 1, .25, bz, '#333'); box('metal', .1, .5, .6, bx + 1, .25, bz, '#333'); }
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; tree(Math.cos(a) * R(15, 20), 2 + Math.sin(a) * R(15, 19)); }
    sign('PARC CENTRAL', 0, 3, -21, 0, 5, 1, '#2e7d32', '#ffffff'); box('wood', .2, 2.5, .2, -2.2, 1.25, -21.1, '#5d4037'); box('wood', .2, 2.5, .2, 2.2, 1.25, -21.1, '#5d4037');
  }
  /* trees on remaining empty corners */
  for (let i = 0; i < 40; i++) { const x = R(-EDGE + 5, EDGE - 5), z = R(-EDGE + 5, EDGE - 5); const near = ROADS.some(r => Math.abs(x - r) < 9 || Math.abs(z - r) < 9); if (near) continue; if (x > 42 && x < 78 && z > -78 && z < -35) continue; if (Y.queryCols(x, z, 3).length) continue; tree(x, z); }

  /* ---------- HOSPITAL (block 60,-60): repairs, prosthetics, care, blood bank, medical runs ---------- */
  {
    const cx = 60, x0 = 46, x1 = 74, z0 = -74, z1 = -50, H = 7.5, WH = '#dde3e8', BL = '#2e86de', RED = '#e53935';
    plane('asphalt', 40, 12, cx, .03, -42);
    box('tile', x1 - x0, .1, z1 - z0, cx, .06, (z0 + z1) / 2, '#b9cfc9');
    wallX(x0, x1, z0, H, 'plain', WH); wallZ(z0, z1, x0, H, 'plain', WH); wallZ(z0, z1, x1, H, 'plain', WH); wallX(x0, x1, z1, H, 'plain', WH, [[cx - 2.4, cx + 2.4]]);
    for (const s of [-1, 1]) { const L = (x1 - x0) / 2 - 2.4; box('plain', L, .5, .5, cx + s * (2.4 + L / 2), 3.6, z1 + .05, BL); }
    box('plain', x1 - x0 + .4, .5, .5, cx, H - .4, z1 + .05, BL);
    box('plain', x1 - x0 + 1, .5, z1 - z0 + 1, cx, H + .25, (z0 + z1) / 2, '#cfd8dc'); addCol(x0, x1, H, H + .5, z0, z1, 'roof');
    /* facade windows */
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const wx = cx + s * (5 + i * 3.4); box('glass', 2.2, 1.6, .2, wx, 2, z1 + .12, '#ffffff'); box('glass', 2.2, 1.6, .2, wx, 5.4, z1 + .12, '#ffffff'); }
    /* entrance canopy + sliding glass panels pushed aside */
    box('plain', 7, .3, 3, cx, 3.4, z1 + 1.5, WH); box('glow', 6, .05, 2.4, cx, 3.24, z1 + 1.5, '#ffffff');
    for (const s of [-1, 1]) { box('metal', .25, 3.2, .25, cx + s * 3.2, 1.6, z1 + 2.8, '#cfd8dc'); addCol(cx + s * 3.2 - .15, cx + s * 3.2 + .15, 0, 3.2, z1 + 2.65, z1 + 2.95); box('glass', 1.9, 2.8, .08, cx + s * 3.35, 1.45, z1 - .2, '#ffffff'); }
    /* big red cross + sign */
    box('plain', 6, 1.2, .3, cx, H + 1, z1 + .1, WH); sign('HÔPITAL', cx, H + 1, z1 + .27, 0, 5.4, 1, '#ffffff', '#e53935', true);
    box('glow', .7, 2.2, .3, cx + 8.5, H + .6, z1 + .2, RED); box('glow', 2.2, .7, .3, cx + 8.5, H + .6, z1 + .2, RED);
    box('glow', .7, 2.2, .3, cx - 8.5, H + .6, z1 + .2, RED); box('glow', 2.2, .7, .3, cx - 8.5, H + .6, z1 + .2, RED);
    /* reception desk */
    box('plain', 6, 1.1, 1, cx, .55, -56, WH); box('plain', 6.2, .08, 1.15, cx, 1.14, -56, BL); box('plain', 6, .3, .06, cx, .9, -55.47, RED);
    addCol(cx - 3, cx + 3, 0, 1.2, -56.5, -55.5);
    box('plain', 1.4, .9, .1, cx - 1.6, 1.6, -56.3, '#263238'); box('glow', 1.2, .7, .05, cx - 1.6, 1.6, -56.24, '#7fd3ff');
    sign('ACCUEIL · SOINS · PROTHÈSES', cx, 4.2, -56.6, 0, 6, .6, '#2e86de', '#ffffff', true);
    /* ward: beds with curtains */
    for (let i = 0; i < 5; i++) { const bx2 = x0 + 3 + i * 5.2, bz2 = z0 + 2.2;
      box('plain', 1.1, .5, 2.2, bx2, .45, bz2, '#cfd8dc'); box('plain', 1, .2, 2, bx2, .8, bz2, '#bde3f5'); box('plain', .8, .15, .4, bx2, .95, bz2 - .7, '#ffffff'); box('plain', 1.1, .9, .08, bx2, .9, bz2 - 1.1, '#90a4ae');
      addCol(bx2 - .55, bx2 + .55, 0, .9, bz2 - 1.1, bz2 + 1.1);
      if (i < 4) { box('plain', .05, 2.3, 2.6, bx2 + 2.6, 1.35, bz2, '#9fd3c7'); box('metal', .04, .04, 2.8, bx2 + 2.6, 2.55, bz2, '#90a4ae'); }
      box('metal', .06, 1.8, .06, bx2 + .8, .9, bz2 - .9, '#b0bec5'); box('glow', .25, .35, .12, bx2 + .8, 1.7, bz2 - .9, '#ffe0e0'); }
    /* blood bank corner */
    box('plain', 1.2, .5, 1.6, x1 - 3, .5, -60, RED); box('plain', 1.2, 1, .25, x1 - 3, 1, -60.8, RED); addCol(x1 - 3.6, x1 - 2.4, 0, 1, -60.8, -59.2);
    box('metal', .06, 1.9, .06, x1 - 2, .95, -60.6, '#b0bec5'); box('glow', .3, .45, .15, x1 - 2, 1.75, -60.6, '#ff3b3b'); sign('DON DE SANG', x1 - 3, 2.6, -61.5, 0, 2.6, .5, '#e53935', '#ffffff', true);
    /* medical runs cart */
    box('plain', 1.6, .9, .9, x0 + 3, .45, -58, '#eceff1'); for (let k = 0; k < 3; k++) box('plain', .5, .4, .5, x0 + 2.5 + k * .5, 1.1, -58, '#ffffff'); box('glow', .3, .1, .02, x0 + 3, 1.1, -57.74, RED); box('glow', .1, .3, .02, x0 + 3, 1.1, -57.74, RED);
    addCol(x0 + 2.2, x0 + 3.8, 0, 1.3, -58.45, -57.55); sign('LIVRAISONS URGENTES', x0 + 3, 2.6, -59, 0, 3, .5, '#1b5e20', '#ffffff', true);
    /* ambulance */
    { const ax = cx + 9, az = -43; box('plain', 2.4, 2.4, 5.2, ax, 1.6, az, '#ffffff'); box('plain', 2.42, .4, 5.22, ax, 1.4, az, RED); box('plain', 2.2, 1.4, 1.6, ax, 1.1, az + 3.2, '#ffffff'); box('glass', 2, .7, .1, ax, 1.5, az + 4, '#ffffff');
      box('glow', .5, .2, .4, ax - .6, 2.9, az + 2, '#ff2a2a'); box('glow', .5, .2, .4, ax + .6, 2.9, az + 2, '#3d7bff'); box('glow', .5, 1.5, .05, ax, 2.2, az - 2.62, RED); box('glow', 1.5, .5, .05, ax, 2.2, az - 2.62, RED);
      for (const [wx, wz] of [[-1.15, -1.6], [1.15, -1.6], [-1.15, 3.2], [1.15, 3.2]]) box('plain', .3, .7, .7, ax + wx, .35, az + wz, '#1b1b1b'); addCol(ax - 1.25, ax + 1.25, 0, 2.8, az - 2.6, az + 4.1); }
    for (const [lx, lz] of [[cx, -60], [cx, -68]]) Y.lamp(lx, 6.6, lz, '#f5fbff', .45, 16);
    for (const lz of [-58, -66]) for (const lx of [cx - 8, cx, cx + 8]) box('glow', 3, .08, .6, lx, H - .06, lz, '#ffffff');
    Y.hospital = { pos: V(cx, 0, -52), desk: V(cx, 1.2, -55), blood: V(x1 - 3, 1, -59), cart: V(x0 + 3, 1.2, -57.5), spawn: V(x0 + 3, 0, z0 + 5), spawnYaw: Math.PI, inside: p => p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1, nurses: [V(cx + 1.6, 0, -57.2), V(x0 + 8, 0, z0 + 4.5), V(x1 - 6, 0, z0 + 4.2)] };
  }

  flush();



  /* ---------- hinged doors with spring physics (press E) ---------- */
  Y.doors = [];
  const dmat = { glass: new THREE.MeshLambertMaterial({ color: '#cfefff', transparent: true, opacity: .45, depthWrite: false }), gold: new THREE.MeshLambertMaterial({ color: '#f2c14e', emissive: '#3a2a00' }), metal: new THREE.MeshLambertMaterial({ color: '#9aa5b1', map: Y.pixTex('metal') }), red: new THREE.MeshLambertMaterial({ color: '#c0392b' }), dark: new THREE.MeshLambertMaterial({ color: '#2c3e50' }) };
  function leaf(hx, hz, w, h, axis, dir, style) {
    const p = new THREE.Group(); p.position.set(hx, 0, hz); scene.add(p);
    const inner = new THREE.Group(); p.add(inner); if (axis === 'z') inner.rotation.y = -Math.PI / 2 * dir; else if (dir < 0) inner.rotation.y = Math.PI;
    const frameM = style === 'casino' ? dmat.gold : style === 'shop' ? dmat.red : dmat.dark;
    const add = (geo, m, x, y, z) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.castShadow = m !== dmat.glass; inner.add(me); return me; };
    add(new THREE.BoxGeometry(.12, h, .1), frameM, .06, h / 2, 0); add(new THREE.BoxGeometry(.12, h, .1), frameM, w - .06, h / 2, 0);
    add(new THREE.BoxGeometry(w, .14, .1), frameM, w / 2, h - .07, 0); add(new THREE.BoxGeometry(w, .1, .1), frameM, w / 2, .05, 0);
    if (style === 'metal') { add(new THREE.BoxGeometry(w - .2, h - .22, .06), dmat.metal, w / 2, h / 2 - .02, 0); add(new THREE.BoxGeometry(w * .5, .5, .07), dmat.glass, w / 2, h * .7, 0); }
    else add(new THREE.BoxGeometry(w - .22, h - .45, .04), dmat.glass, w / 2, h / 2 + .08, 0);
    const hd = add(new THREE.BoxGeometry(.06, .5, .08), style === 'casino' ? dmat.gold : dmat.metal, w - .25, 1.1, .08); add(new THREE.BoxGeometry(.06, .5, .08), style === 'casino' ? dmat.gold : dmat.metal, w - .25, 1.1, -.08);
    let c; if (axis === 'x') c = addCol(Math.min(hx, hx + dir * w), Math.max(hx, hx + dir * w), 0, h, hz - .08, hz + .08, 'door'); else c = addCol(hx - .08, hx + .08, 0, h, Math.min(hz, hz + dir * w), Math.max(hz, hz + dir * w), 'door');
    return { p, w, axis, dir, a: 0, v: 0, tgt: 0, col: c, hx, hz };
  }
  function doorGroup(name, leaves, cx, cz, style) { const d = { name, leaves, pos: V(cx, 1.5, cz), open: false, idle: 0, style }; Y.doors.push(d); return d; }
  doorGroup('casino', [leaf(-2.2, -46, 2.2, 3, 'x', 1, 'casino'), leaf(2.2, -46, 2.2, 3, 'x', -1, 'casino')], 0, -46, 'casino');
  doorGroup('depot', [leaf(-71.5, 4, 2, 3, 'x', 1, 'metal'), leaf(-67.5, 4, 2, 3, 'x', -1, 'metal')], -69.5, 4, 'metal');
  doorGroup('hall', [leaf(-56, -6, 2, 3, 'z', 1, 'metal'), leaf(-56, -2, 2, 3, 'z', -1, 'metal')], -56, -4, 'metal');
  /* single door set between hall and garage: the short corridor is an open passage (two sets used to collide) */
  doorGroup('shop', [leaf(50, 52, 2, 3, 'x', 1, 'shop')], 51, 52, 'shop');
  /* open away from the person: sign per leaf */
  Y.toggleDoor = (d, from, force) => {
    d.open = force != null ? force : !d.open; d.idle = 0;
    for (const L of d.leaves) {
      if (!d.open) { L.tgt = 0; continue; }
      if (L.axis === 'x') { const side = Math.sign(from.z - L.hz) || 1; L.tgt = 1.6 * side * L.dir; }
      else { const side = Math.sign(from.x - L.hx) || 1; L.tgt = -1.6 * side * L.dir; }
    }
    Y.sfx(d.open ? 'door' : 'doorShut');
  };
  Y.updateDoors = (dt, people) => {
    for (const d of Y.doors) {
      d.idle += dt; const near = people.some(p => Math.hypot(p.x - d.pos.x, p.z - d.pos.z) < 4);
      if (d.open && d.idle > 7 && !near) Y.toggleDoor(d, d.pos, false);
      for (const L of d.leaves) {
        L.v += ((L.tgt - L.a) * 60 - L.v * 7.5) * dt; L.a += L.v * dt;
        if (Math.abs(L.a) > 1.75) { L.a = Math.sign(L.a) * 1.75; L.v *= -.3; }
        if (L.tgt === 0 && Math.abs(L.a) < .02 && Math.abs(L.v) > .4) { L.v = 0; L.a = 0; if (!d.shutPlayed) { Y.sfx('doorShut'); d.shutPlayed = true; } } else if (Math.abs(L.a) > .1) d.shutPlayed = false;
        L.p.rotation.y = L.a; L.col.off = Math.abs(L.a) > .22;
      }
    }
  };
  /* ---------- floor height query (for standing on steps/porches) ---------- */
  Y.groundAt = (x, z, r, feetY) => {
    let g = 0; for (const c of Y.queryCols(x, z, r + .1)) { if (c.off) continue; if (x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ) { if (c.maxY <= feetY + .5 && c.maxY > g) g = c.maxY; } } return g;
  };
  /* resolve cylinder vs AABBs on XZ; returns pushed flag */
  Y.collideCyl = (p, r, y0, y1, ignore) => {
    let hit = false;
    for (const c of Y.queryCols(p.x, p.z, r + 1)) {
      if (c === ignore || c.off || c.maxY <= y0 + .45 || c.minY >= y1) continue;
      const cx = clamp(p.x, c.minX, c.maxX), cz = clamp(p.z, c.minZ, c.maxZ), dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
      if (d2 < r * r) { hit = true; if (d2 > 1e-8) { const d = Math.sqrt(d2); p.x = cx + dx / d * r; p.z = cz + dz / d * r; } else { const ox = Math.min(p.x - c.minX, c.maxX - p.x), oz = Math.min(p.z - c.minZ, c.maxZ - p.z); if (ox < oz) p.x = (p.x - c.minX < c.maxX - p.x) ? c.minX - r : c.maxX + r; else p.z = (p.z - c.minZ < c.maxZ - p.z) ? c.minZ - r : c.maxZ + r; } }
    }
    return hit;
  };
})();
