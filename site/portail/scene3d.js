// Walax Games — scène 3D de l'accueil (terrain de blocs animé, cubes lumineux, étincelles).
// Légère : 1 seul rendu WebGL, pause quand elle n'est pas visible, résolution réduite si l'ordi rame.
import * as THREE from './vendor/three.module.min.js';

let cur = null;

function mount(host) {
  unmount();
  if (!host) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'high-performance' }); }
  catch (e) { return; }
  // pas de rendu 3D si le navigateur dessine sans carte graphique (rendu logiciel = lent)
  try {
    const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
    const r = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '';
    if (/SwiftShader|Basic Render|llvmpipe|Software/i.test(r) && !/force3d/.test(location.search)) { renderer.dispose(); return; }
  } catch (e) { }
  const cv = renderer.domElement; cv.className = 'bg3d'; cv.setAttribute('aria-hidden', 'true');
  host.prepend(cv);
  let dpr = Math.min(devicePixelRatio || 1, 1.5);
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x07080d, 26, 62);
  const cam = new THREE.PerspectiveCamera(48, 1, .1, 120);
  cam.position.set(0, 9, 22); cam.lookAt(0, 0, -6);

  scene.add(new THREE.HemisphereLight(0x8fa6ff, 0x120a1c, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 1.3); sun.position.set(-6, 14, 8); scene.add(sun);
  const pA = new THREE.PointLight(0xff3d6e, 60, 30, 1.6); pA.position.set(-8, 5, 2); scene.add(pA);
  const pB = new THREE.PointLight(0x7b4dff, 70, 34, 1.6); pB.position.set(10, 6, -6); scene.add(pB);
  const pC = new THREE.PointLight(0x38e6ff, 40, 26, 1.6); pC.position.set(2, 4, 8); scene.add(pC);

  // --- terrain de blocs ---
  const W = innerWidth < 760 ? 34 : 64, D = innerWidth < 760 ? 30 : 42, N = W * D;
  const geo = new THREE.BoxGeometry(.92, 1, .92); geo.translate(0, .5, 0);
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const grid = new THREE.InstancedMesh(geo, mat, N);
  const base = [], c = new THREE.Color(), cA = new THREE.Color(0xff8a1f), cB = new THREE.Color(0xff3d6e), cC = new THREE.Color(0xb44dff), dark = new THREE.Color(0x151826);
  let i = 0;
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    const px = x - W / 2 + .5, pz = -z + 14;   // les premières rangées passent sous le bas de l'écran
    base.push([px, pz, Math.random() * 6.28]);
    const t = x / (W - 1);
    const g = t < .5 ? cA.clone().lerp(cB, t * 2) : cB.clone().lerp(cC, (t - .5) * 2);
    c.copy(dark).lerp(g, .18 + Math.random() * .14);
    grid.setColorAt(i++, c);
  }
  grid.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(grid);

  // --- cubes lumineux qui montent ---
  const glowGeo = new THREE.BoxGeometry(.55, .55, .55);
  const glowCols = [0xff8a1f, 0xff3d6e, 0xb44dff, 0x38e6ff, 0xffd36b];
  const glows = [];
  for (let k = 0; k < (innerWidth < 760 ? 10 : 22); k++) {
    const m = new THREE.Mesh(glowGeo, new THREE.MeshBasicMaterial({ color: glowCols[k % glowCols.length], transparent: true, opacity: .95, fog: true }));
    const o = { m, x: (Math.random() - .5) * W * .8, z: -Math.random() * D * .8 + 4, y: Math.random() * 12, v: .4 + Math.random() * .9, r: Math.random() * 2, s: .5 + Math.random() * .9 };
    m.scale.setScalar(o.s); scene.add(m); glows.push(o);
  }

  // --- étincelles ---
  const PN = innerWidth < 760 ? 160 : 380, pos = new Float32Array(PN * 3);
  for (let k = 0; k < PN; k++) { pos[k * 3] = (Math.random() - .5) * W; pos[k * 3 + 1] = Math.random() * 16; pos[k * 3 + 2] = -Math.random() * D + 6; }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xffd9ec, size: .09, transparent: true, opacity: .8, sizeAttenuation: true }));
  scene.add(pts);

  // --- animation ---
  const dummy = new THREE.Object3D();
  let mx = 0, my = 0, tx = 0, ty = 0, raf = 0, visible = true, last = performance.now(), t0 = last, slow = 0;
  const onMove = e => { tx = (e.clientX / innerWidth - .5); ty = (e.clientY / innerHeight - .5); };
  addEventListener('pointermove', onMove, { passive: true });
  function size() {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(size); ro.observe(host); size();
  const io = new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible && !raf) loop(performance.now()); }, { threshold: 0 }); io.observe(host);

  function frame(now) {
    const t = (now - t0) / 1000;
    let k = 0;
    for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
      const b = base[k];
      const h = .35 + 1.25 * (Math.sin(b[0] * .32 + t * .9) * .5 + .5) * (Math.cos(b[1] * .28 - t * .7) * .5 + .5) + Math.sin(t * 1.6 + b[2]) * .08 + Math.max(0, -b[1] - 14) * .12;
      dummy.position.set(b[0], -1.2, b[1]); dummy.scale.set(1, h, 1); dummy.updateMatrix(); grid.setMatrixAt(k++, dummy.matrix);
    }
    grid.instanceMatrix.needsUpdate = true;
    for (const o of glows) {
      o.y += o.v * .016; if (o.y > 13) { o.y = -.5; o.x = (Math.random() - .5) * W * .8; }
      o.m.position.set(o.x + Math.sin(t * .6 + o.r) * .6, o.y, o.z); o.m.rotation.set(t * .7 + o.r, t * .9 + o.r, 0);
      o.m.material.opacity = Math.min(1, o.y / 2) * Math.min(1, (13 - o.y) / 3);
    }
    pts.rotation.y = Math.sin(t * .05) * .08; pts.position.y = Math.sin(t * .3) * .3;
    pA.position.x = -8 + Math.sin(t * .4) * 6; pB.position.x = 10 + Math.cos(t * .35) * 6;
    mx += (tx - mx) * .04; my += (ty - my) * .04;
    cam.position.set(mx * 5, 9 - my * 2.5, 22); cam.lookAt(mx * 2, 0, -6);
    renderer.render(scene, cam);
  }
  function loop(now) {
    raf = 0;
    if (!visible || document.hidden) return;
    const dt = now - last; last = now;
    // ordi qui rame : on baisse la résolution une fois
    if (dt > 40) { if (++slow > 45 && dpr > .75) { dpr = .75; renderer.setPixelRatio(dpr); size(); slow = 0; } } else slow = Math.max(0, slow - 1);
    frame(now);
    raf = requestAnimationFrame(loop);
  }
  const onVis = () => { if (!document.hidden && visible && !raf) { last = performance.now(); loop(last); } };
  document.addEventListener('visibilitychange', onVis);
  if (reduce) frame(performance.now()); else loop(performance.now());
  requestAnimationFrame(() => cv.classList.add('on'));

  cur = () => {
    cancelAnimationFrame(raf); raf = 0; removeEventListener('pointermove', onMove); document.removeEventListener('visibilitychange', onVis);
    ro.disconnect(); io.disconnect();
    scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    renderer.dispose(); try { renderer.forceContextLoss(); } catch (e) { } cv.remove();
  };
}
function unmount() { if (cur) { const f = cur; cur = null; f(); } }

window.Walax3D = { mount, unmount };
window.dispatchEvent(new Event('walax3d'));
