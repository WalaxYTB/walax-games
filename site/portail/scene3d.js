// Walax Games — scène 3D de l'accueil (v5)
// - Titre en vrais blocs 3D qui s'assemblent, réagissent à la souris et explosent au clic
// - Terrain de blocs qui ondule, cubes lumineux, étincelles
// - La caméra voyage quand on fait défiler la page
// Garde-fous : coupée si le navigateur dessine sans carte graphique, pause hors de l'écran / onglet caché,
// résolution réduite si l'ordi rame, rien d'animé si l'utilisateur a désactivé les animations.
import * as THREE from './vendor/three.module.min.js';

let cur = null;

// police pixel 5 × 7
const FONT = {
  V: ['10001', '10001', '10001', '10001', '01010', '01010', '00100'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
};

function mount(opts = {}) {
  unmount();
  const word = (opts.mot || 'VOXIDE').toUpperCase().replace(/[^VOXIDEWAL]/g, '');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); }
  catch (e) { return false; }
  try {
    const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
    const r = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '';
    if (/SwiftShader|Basic Render|llvmpipe|Software/i.test(r) && !/force3d/.test(location.search)) { renderer.dispose(); return false; }
  } catch (e) { }
  const cv = renderer.domElement; cv.className = 'bg3d'; cv.setAttribute('aria-hidden', 'true');
  document.body.prepend(cv);
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if (cv.__fin) return; setTimeout(() => { if (!cv.__fin && cv.isConnected) mount(opts); }, 900); });
  const mobile = innerWidth < 760;
  let dpr = Math.min(devicePixelRatio || 1, mobile ? 1.25 : 1.5);
  renderer.setPixelRatio(dpr); renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  // couleurs du thème choisi sur le site (variables CSS --a1, --a2, --a4)
  const css = k => { const v = getComputedStyle(document.documentElement).getPropertyValue(k).trim(); return /^#[0-9a-f]{6}$/i.test(v) ? parseInt(v.slice(1), 16) : null; };
  const K1 = css('--a1') ?? 0xff8a1f, K2 = css('--a2') ?? 0xff3d6e, K4 = css('--a4') ?? 0xb44dff;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x07080d, 30, 75);
  const cam = new THREE.PerspectiveCamera(46, 1, .1, 160);

  scene.add(new THREE.HemisphereLight(0x9fb0ff, 0x16091f, 1.15));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(-8, 16, 14); scene.add(sun);
  const pA = new THREE.PointLight(K2, 90, 40, 1.5); pA.position.set(-10, 6, 6); scene.add(pA);
  const pB = new THREE.PointLight(0x7b4dff, 110, 44, 1.5); pB.position.set(12, 8, 0); scene.add(pB);
  const pC = new THREE.PointLight(0x38e6ff, 50, 30, 1.6); pC.position.set(0, 3, 12); scene.add(pC);

  const cA = new THREE.Color(K1), cB = new THREE.Color(K2), cC = new THREE.Color(K4);
  const grad = t => (t < .5 ? cA.clone().lerp(cB, t * 2) : cB.clone().lerp(cC, (t - .5) * 2));

  // ---------- terrain ----------
  const W = mobile ? 37 : 71, D = mobile ? 30 : 46, N = W * D;   // nombre impair : pas de fente au centre de l'écran
  const tGeo = new THREE.BoxGeometry(.92, 1, .92); tGeo.translate(0, .5, 0);
  const terrain = new THREE.InstancedMesh(tGeo, new THREE.MeshLambertMaterial({ color: 0xffffff }), N);
  const tBase = []; const dark = new THREE.Color(0x141726), c = new THREE.Color();
  let k = 0;
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    tBase.push([x - W / 2 + .5, -z + 16, Math.random() * 6.28]);
    c.copy(dark).lerp(grad(x / (W - 1)), .16 + Math.random() * .14); terrain.setColorAt(k++, c);
  }
  terrain.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (!opts.video) scene.add(terrain);

  // ---------- titre en blocs ----------
  const cells = [];
  const LW = 5, GAP = 2; let col = 0;
  for (const ch of word) {
    const g = FONT[ch]; if (!g) continue;
    for (let r = 0; r < 7; r++) for (let q = 0; q < LW; q++) if (g[r][q] === '1') { cells.push([col + q, 6 - r, 0]); cells.push([col + q, 6 - r, -1]); }
    col += LW + GAP;
  }
  const totalW = col - GAP;
  const bGeo = new THREE.BoxGeometry(.94, .94, .94);
  const bMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .35, metalness: .15, emissive: opts.video ? 0x3a1030 : 0x220818, emissiveIntensity: 1 });
  const blocks = new THREE.InstancedMesh(bGeo, bMat, cells.length);
  blocks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const B = cells.map((cl, i) => {
    const t = cl[0] / (totalW - 1);
    c.copy(grad(t)); if (cl[2] < 0) c.multiplyScalar(.45); else c.lerp(new THREE.Color(0xffffff), .12);
    blocks.setColorAt(i, c);
    const tx = cl[0] - totalW / 2 + .5, ty = cl[1], tz = cl[2];
    const ang = Math.random() * Math.PI * 2, rad = 18 + Math.random() * 22;
    return { tx, ty, tz, x: Math.cos(ang) * rad, y: ty + (Math.random() - .3) * 26, z: tz - 10 - Math.random() * 30, rx: Math.random() * 6, ry: Math.random() * 6,
      vx: 0, vy: 0, vz: 0, push: 0, delay: reduce ? 0 : .15 + (cl[0] / totalW) * .9 + Math.random() * .35, done: reduce };
  });
  const title = new THREE.Group(); title.add(blocks); scene.add(title);

  // ---------- captures de partie qui flottent autour du titre (ordinateur seulement) ----------
  const panels = [];
  if (opts.cartes && opts.cartes.length && innerWidth >= 900) {
    const spots = [[-1, 10.4, -.32, .06], [-1, 4.4, -.26, -.05], [1, 10.0, .3, -.05], [1, 4.0, .25, .06]];
    const loader = new THREE.ImageLoader();
    opts.cartes.slice(0, 4).forEach((cd, i) => {
      const sp = spots[i]; const cvs = document.createElement('canvas'); cvs.width = 640; cvs.height = 400;
      const tex = new THREE.CanvasTexture(cvs); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 4), new THREE.MeshBasicMaterial({ map: tex, transparent: true, fog: false }));
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(6.9, 4.5), new THREE.MeshBasicMaterial({ color: [K1, K2, K4, 0x38e6ff][i % 4], transparent: true, opacity: .35, fog: false }));
      glow.position.z = -.05; const grp = new THREE.Group(); grp.add(glow, mesh);
      const o = { grp, mesh, glow, side: sp[0], y: sp[1], ry: sp[2], rz: sp[3], hov: 0, ph: Math.random() * 6, url: cd.url, t: 0 };
      grp.visible = false; scene.add(grp); panels.push(o);
      loader.load(cd.src, img => {
        const g = cvs.getContext('2d'), R = 26;
        g.save(); g.beginPath(); g.roundRect(0, 0, 640, 400, R); g.clip();
        const sc2 = Math.max(640 / img.width, 400 / img.height); g.drawImage(img, (640 - img.width * sc2) / 2, (400 - img.height * sc2) / 2, img.width * sc2, img.height * sc2);
        const gr = g.createLinearGradient(0, 230, 0, 400); gr.addColorStop(0, 'rgba(7,8,13,0)'); gr.addColorStop(1, 'rgba(7,8,13,.92)'); g.fillStyle = gr; g.fillRect(0, 0, 640, 400);
        if (cd.label) { g.font = 'italic 900 34px Rubik, Arial, sans-serif'; g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 12; g.fillText(cd.label.toUpperCase(), 28, 370); }
        g.restore();
        g.lineWidth = 6; g.strokeStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.roundRect(3, 3, 634, 394, R); g.stroke();
        tex.needsUpdate = true; grp.visible = true; o.t = performance.now();
      });
    });
  }

  // ---------- cubes lumineux ----------
  const glowGeo = new THREE.BoxGeometry(.5, .5, .5), glowCols = [K1, K2, K4, 0x38e6ff, 0xffd36b];
  const glows = [];
  for (let i = 0; i < (mobile ? 12 : 28); i++) {
    const m = new THREE.Mesh(glowGeo, new THREE.MeshBasicMaterial({ color: glowCols[i % 5], transparent: true }));
    const o = { m, x: (Math.random() - .5) * W * .8, z: -Math.random() * D * .7 + 8, y: Math.random() * 16, v: .35 + Math.random() * .8, r: Math.random() * 6, s: .4 + Math.random() * 1 };
    m.scale.setScalar(o.s); scene.add(m); glows.push(o);
  }
  // ---------- étincelles ----------
  const PN = mobile ? 200 : 520, pos = new Float32Array(PN * 3);
  for (let i = 0; i < PN; i++) { pos[i * 3] = (Math.random() - .5) * W; pos[i * 3 + 1] = Math.random() * 22; pos[i * 3 + 2] = -Math.random() * D + 14; }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xffd9ec, size: .1, transparent: true, opacity: .85 }));
  scene.add(pts);

  // ---------- interactions ----------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(9, 9), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3();
  let mx = 0, my = 0, tmx = 0, tmy = 0, over = false, boomT = -99, scrollS = 0;
  const onMove = e => { tmx = e.clientX / innerWidth - .5; tmy = e.clientY / innerHeight - .5; ndc.set(tmx * 2, -tmy * 2); };
  let hovPanel = null;
  const onDown = e => {
    if (e.button > 0 || e.target.closest('a,button,input,.h3win,.card,.m5')) return;
    if (hovPanel && hovPanel.url) { location.href = hovPanel.url; return; }
    if (!over) return;
    boomT = performance.now() / 1000; if (window.WalaxSfx) WalaxSfx.play('casse');
    for (const b of B) { const dx = b.x - hit.x, dy = b.y - hit.y, d = Math.hypot(dx, dy) + .5; const f = 14 / d; b.vx = dx / d * f + (Math.random() - .5) * 6; b.vy = dy / d * f + Math.random() * 6; b.vz = 8 + Math.random() * 12; }
  };
  const onScroll = () => { scrollS = Math.min(2.6, scrollY / Math.max(1, innerHeight)); };
  addEventListener('pointermove', onMove, { passive: true }); addEventListener('pointerdown', onDown); addEventListener('scroll', onScroll, { passive: true }); onScroll();

  function size() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    // le titre tient toujours dans la largeur de l'écran
    const dist = 26, vis = 2 * dist * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.aspect;
    const sc = Math.min(1, vis * (mobile ? .9 : .62) / totalW); title.scale.setScalar(sc); title.userData.sc = sc;
  }
  addEventListener('resize', size); size();

  // ---------- boucle ----------
  const dummy = new THREE.Object3D();
  let raf = 0, last = performance.now(), t0 = last, slow = 0;
  const ease = x => 1 - Math.pow(1 - x, 4);

  function frame(now) {
    const t = (now - t0) / 1000, dt = Math.min(.05, (now - last) / 1000 || .016);
    mx += (tmx - mx) * .05; my += (tmy - my) * .05;
    const s = scrollS;
    // caméra : elle descend vers le terrain et avance quand on fait défiler
    cam.position.set(mx * 5, 7.5 - my * 2 - s * 3.2, 26 - s * 9);
    cam.lookAt(mx * 2, 4.6 - s * 3.5, -4 - s * 4);

    // panneaux : flottent, s'inclinent avec la souris, grossissent au survol
    if (panels.length) {
      ray.setFromCamera(ndc, cam);
      const hits = ray.intersectObjects(panels.filter(p => p.grp.visible).map(p => p.mesh), false);
      const hp = hits.length ? panels.find(p => p.mesh === hits[0].object) : null;
      if (hp !== hovPanel) { hovPanel = hp; document.body.classList.toggle('panel-hov', !!hp); }
      const half = (totalW * (title.userData.sc || 1)) / 2;
      for (const p of panels) {
        if (!p.grp.visible) continue;
        const app = Math.min(1, (now - p.t) / 900), e2 = 1 - Math.pow(1 - app, 3);
        p.hov += ((p === hovPanel ? 1 : 0) - p.hov) * .12;
        const x = p.side * (half + 6.4 + (1 - e2) * 8);
        p.grp.position.set(x + mx * 1.2, p.y + Math.sin(t * .8 + p.ph) * .35 + s * 4, -5 + p.hov * 1.5 - s * 5);
        p.grp.rotation.set(-my * .15 + Math.sin(t * .6 + p.ph) * .03, p.ry - mx * .25, p.rz * (1 - p.hov));
        p.grp.scale.setScalar(e2 * 1.32 * (1 + p.hov * .1));
        p.mesh.material.opacity = e2; p.glow.material.opacity = (.25 + p.hov * .55) * e2;
      }
    }
    // titre : position, survol, explosion
    title.position.set(0, 5.6 + s * 5, s * -6); title.rotation.y = mx * .25; title.rotation.x = my * .12;
    ray.setFromCamera(ndc, cam);
    const inv = title.matrixWorld.clone().invert();
    const lray = ray.ray.clone().applyMatrix4(inv);
    over = !!lray.intersectPlane(plane, hit) && Math.abs(hit.x) < totalW / 2 + 1 && hit.y > -1.5 && hit.y < 7.5;
    const boomAge = now / 1000 - boomT;
    for (let i = 0; i < B.length; i++) {
      const b = B[i];
      if (boomAge < 1.4) { // explosion
        b.vy -= 22 * dt; b.vx *= .985; b.vz *= .985;
        b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.rx += b.vx * dt * .3; b.ry += b.vz * dt * .3;
      } else {
        const p = b.done ? 1 : ease(Math.min(1, Math.max(0, (t - b.delay) / 1.4)));
        if (p >= 1) b.done = true;
        let txx = b.tx, tyy = b.ty, tzz = b.tz;
        // vague douce + répulsion de la souris
        tzz += Math.sin(t * 1.6 + b.tx * .35) * .12;
        const d = over ? Math.hypot(b.tx - hit.x, b.ty - hit.y) : 99;
        b.push += ((d < 3.2 ? (1 - d / 3.2) * 2.4 : 0) - b.push) * .15; tzz += b.push;
        const k2 = b.done ? (boomAge < 3 ? .09 : 1) : p;
        if (b.done) { b.x += (txx - b.x) * (boomAge < 3 ? .09 : 1); b.y += (tyy - b.y) * (boomAge < 3 ? .09 : 1); b.z += (tzz - b.z) * (boomAge < 3 ? .09 : 1); b.rx *= .9; b.ry *= .9; }
        else { b.x += (txx - b.x) * p * .2; b.y += (tyy - b.y) * p * .2; b.z += (tzz - b.z) * p * .2; b.rx *= (1 - p * .2); b.ry *= (1 - p * .2); }
        void k2;
      }
      dummy.position.set(b.x, b.y, b.z); dummy.rotation.set(b.rx, b.ry, 0); dummy.scale.setScalar(1 + b.push * .08); dummy.updateMatrix(); blocks.setMatrixAt(i, dummy.matrix);
    }
    blocks.instanceMatrix.needsUpdate = true;
    bMat.emissiveIntensity = 1 + (over ? .8 : 0) + Math.sin(t * 2) * .2;


    // terrain
    k = 0; if (!opts.video)
    for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
      const b = tBase[k];
      const h = .35 + 1.4 * (Math.sin(b[0] * .3 + t * .9) * .5 + .5) * (Math.cos(b[1] * .26 - t * .7) * .5 + .5) + Math.sin(t * 1.6 + b[2]) * .08 + Math.max(0, -b[1] - 12) * .14;
      dummy.position.set(b[0], -1.2, b[1]); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, h, 1); dummy.updateMatrix(); terrain.setMatrixAt(k++, dummy.matrix);
    }
    terrain.instanceMatrix.needsUpdate = true;

    for (const o of glows) {
      o.y += o.v * dt; if (o.y > 18) { o.y = -.5; o.x = (Math.random() - .5) * W * .8; }
      o.m.position.set(o.x + Math.sin(t * .6 + o.r) * .7, o.y, o.z); o.m.rotation.set(t * .7 + o.r, t * .9 + o.r, 0);
      o.m.material.opacity = Math.min(1, o.y / 2) * Math.min(1, (18 - o.y) / 3);
    }
    pts.rotation.y = Math.sin(t * .05) * .1; pts.position.y = Math.sin(t * .3) * .4;
    pA.position.x = -10 + Math.sin(t * .4) * 7; pB.position.x = 12 + Math.cos(t * .35) * 7; pC.position.y = 3 + Math.sin(t * .8) * 1.5;
    // plus bas dans la page, la scène s'efface derrière le contenu
    cv.style.opacity = String(opts.video ? Math.max(0, 1 - s * .8) : Math.max(.28, 1 - s * .45));
    renderer.render(scene, cam);
    last = now;
  }
  function loop(now) {
    raf = 0;
    if (document.hidden) return;
    if (now - last > 40) { if (++slow > 45 && dpr > .75) { dpr = .75; renderer.setPixelRatio(dpr); size(); slow = 0; } } else slow = Math.max(0, slow - 1);
    frame(now);
    raf = requestAnimationFrame(loop);
  }
  const onVis = () => { if (!document.hidden && !raf) { last = performance.now(); loop(last); } };
  document.addEventListener('visibilitychange', onVis);
  if (reduce) { for (const b of B) { b.x = b.tx; b.y = b.ty; b.z = b.tz; b.rx = b.ry = 0; } frame(performance.now()); }
  else loop(performance.now());
  requestAnimationFrame(() => cv.classList.add('on'));
  document.body.classList.add('has3d');

  cur = () => {
    cancelAnimationFrame(raf); raf = 0;
    removeEventListener('pointermove', onMove); removeEventListener('pointerdown', onDown); removeEventListener('scroll', onScroll); removeEventListener('resize', size);
    document.removeEventListener('visibilitychange', onVis);
    scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    cv.__fin = true; renderer.dispose(); try { renderer.forceContextLoss(); } catch (e) { } cv.remove();
    document.body.classList.remove('has3d');
  };
  return true;
}
function unmount() { if (cur) { const f = cur; cur = null; f(); } }

window.Walax3D = { mount, unmount };
window.dispatchEvent(new Event('walax3d'));
