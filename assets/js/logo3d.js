// Casco Creative: the logo mark as one solid 3D object, spinning in the About section.
// Loads three.js only when the section gets close, and pauses when it's off screen.
const box = document.querySelector('.coin-wrap');
const canvas = box && box.querySelector('.coin__canvas');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

async function start() {
  const [THREE, { default: shapes }] = await Promise.all([
    import('./vendor/three.module.min.js'),
    import('./logo-shapes.js')
  ]);

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true }); }
  catch { return; } // no WebGL: the flat logo stays
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 50);
  camera.position.set(0, 0, 5.6);

  // Lighting: soft fill, a key light from the upper left, a teal rim from behind
  scene.add(new THREE.HemisphereLight(0xffffff, 0x0A2231, 1.5));
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(-3, 4, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0x22C3CF, 2.2); rim.position.set(4, -1, -4); scene.add(rim);

  const mats = {
    white: new THREE.MeshStandardMaterial({ color: 0xF7F6F3, roughness: .38, metalness: .05 }),
    teal: new THREE.MeshStandardMaterial({ color: 0x22C3CF, roughness: .3, metalness: .15 })
  };

  const logo = new THREE.Group();
  const depth = .2, bevel = { bevelEnabled: true, bevelThickness: .045, bevelSize: .03, bevelSegments: 6, curveSegments: 4, steps: 1, depth };
  for (const [color, polys] of Object.entries(shapes)) {
    for (const pts of polys) {
      const shape = new THREE.Shape();
      const v = pts.map(([x, y]) => new THREE.Vector2(x, y));
      shape.moveTo(v[0].x, v[0].y);
      shape.splineThru([...v.slice(1), v[0]]);
      const geo = new THREE.ExtrudeGeometry(shape, { ...bevel, curveSegments: 6 });
      geo.translate(0, 0, -depth / 2);
      logo.add(new THREE.Mesh(geo, mats[color]));
    }
  }
  // Spin around the logo's visual center
  const bb = new THREE.Box3().setFromObject(logo), c = bb.getCenter(new THREE.Vector3());
  logo.children.forEach(m => m.geometry.translate(-c.x, -c.y, 0));
  const pivot = new THREE.Group(); pivot.add(logo); scene.add(pivot);
  pivot.rotation.x = .12;

  const size = () => {
    const w = box.clientWidth, h = box.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  new ResizeObserver(size).observe(box); size();

  box.classList.add('is-3d');
  if (reduce) { pivot.rotation.y = -.5; renderer.render(scene, camera); return; }

  let running = false, last = 0;
  const loop = t => {
    if (!running) return;
    const dt = Math.min((t - last) / 1000 || 0, .05); last = t;
    // one full turn every 16 seconds, faster while the page is scrolling (main.js sets window.ccSpin)
    pivot.rotation.y += dt * (Math.PI * 2 / 16) * (window.ccSpin || 1);
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  };
  const play = on => { if (on && !running) { running = true; last = performance.now(); requestAnimationFrame(loop); } else if (!on) running = false; };
  let visible = false;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; play(visible && !document.hidden); }).observe(box);
  document.addEventListener('visibilitychange', () => play(visible && !document.hidden));
}

if (canvas) {
  // Start loading a little before the section scrolls into view
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); start(); } }, { rootMargin: '600px 0px' });
  io.observe(box);
}
