/* Real-time 3D tower: 25 floors, 13 shops, 60 amenity markers. Exposes window.createTowerModel */
window.createTowerModel = (canvas, options) => {
  'use strict';
  const { calm } = options;
  const T = window.THREE;
  if (!T) return null;
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch (error) {
    canvas.hidden = true;
    return null;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(32, 1, 0.1, 120);
  const model = new T.Group();
  scene.add(model);
  scene.add(new T.HemisphereLight(0xa6c2e4, 0x1c2a18, 1.5));
  const sun = new T.DirectionalLight(0xffc477, 4.2);
  sun.position.set(-10, 13, 11);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 14, bottom: -10, near: 1, far: 45 });
  sun.shadow.normalBias = 0.04;
  scene.add(sun);
  const rim = new T.DirectionalLight(0x6f9dff, 2.2);
  rim.position.set(12, 8, -12);
  scene.add(rim);

  const standard = (color, extra = {}) => new T.MeshStandardMaterial({ color, roughness: 0.8, ...extra });
  const add = (geometry, material, x, y, z, parent = model) => {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const dummy = new T.Object3D();
  const instances = (geometry, material, count, place) => {
    const mesh = new T.InstancedMesh(geometry, material, count);
    for (let i = 0; i < count; i += 1) {
      dummy.position.set(0, 0, 0); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1);
      place(dummy, i);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    model.add(mesh);
    return mesh;
  };
  let seed = 7;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  /* Ground */
  add(new T.CylinderGeometry(8.6, 8.2, 0.7, 96), standard(0x2b437a), 0, -0.36, 0);
  add(new T.CylinderGeometry(8.35, 8.35, 0.06, 96), standard(0x49672e), 0, 0.02, 0);
  const deckMaterial = standard(0xc9b79a, { emissive: 0xffb81c, emissiveIntensity: 0 });
  const deck = add(new T.RingGeometry(4.9, 5.9, 96), deckMaterial, 0, 0.07, 0);
  deck.rotation.x = -Math.PI / 2;
  const court = add(new T.CylinderGeometry(1.7, 1.7, 0.04, 48), deckMaterial, 4.2, 0.08, 3.4);
  const pool = add(new T.CylinderGeometry(0.9, 0.9, 0.05, 48), standard(0x3fa7d6, { roughness: 0.15, metalness: 0.2 }), 4.2, 0.1, 3.4);
  court.castShadow = false; pool.castShadow = false; deck.castShadow = false;

  /* Podium with 13 shops */
  add(new T.BoxGeometry(7.6, 0.62, 3.9), standard(0xe9eef6), 0, 0.36, 0);
  const shopMaterial = new T.MeshBasicMaterial({ color: 0xd9a24a });
  for (let i = 0; i < 13; i += 1) {
    const shop = add(new T.BoxGeometry(0.47, 0.4, 0.12), shopMaterial, -3.42 + i * 0.57, 0.3, 1.97);
    shop.castShadow = false;
    add(new T.BoxGeometry(0.53, 0.04, 0.34), standard(0xffffff), -3.42 + i * 0.57, 0.55, 2.08);
  }

  /* Tower: rounded plan, a slab per floor, white fins */
  const floors = 25;
  const storey = 0.34;
  const baseY = 0.68;
  const plan = (inset) => {
    const w = 2.1 - inset; const d = 1.35 - inset; const r = 1.1 - inset;
    const shape = new T.Shape();
    shape.moveTo(-w, -d); shape.lineTo(w, -d); shape.lineTo(w, d - r);
    shape.absarc(w - r, d - r, r, 0, Math.PI / 2, false);
    shape.lineTo(-w, d); shape.closePath();
    return shape;
  };
  const extrude = (shape, depth) => new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 20 });
  const body = add(extrude(plan(0.16), floors * storey), standard(0x1a2747, { roughness: 0.25, metalness: 0.5 }), 0, baseY + floors * storey, 0);
  body.rotation.x = Math.PI / 2;
  const slabs = instances(extrude(plan(0), 0.07), standard(0xf2ece2), floors + 1, (node, i) => {
    node.position.y = baseY + i * storey + 0.07; node.rotation.x = Math.PI / 2;
  });
  slabs.castShadow = true; slabs.receiveShadow = true;
  const fin = standard(0xffffff);
  [[-2.02, 1.4], [-0.35, 1.4], [-2.02, -1.4], [0.5, -1.4], [2.02, -1.4]].forEach(([x, z]) =>
    add(new T.BoxGeometry(0.26, floors * storey + 0.7, 0.2), fin, x, baseY + (floors * storey + 0.4) / 2, z));
  add(new T.BoxGeometry(1.5, 0.45, 1), fin, -0.5, baseY + floors * storey + 0.28, 0);

  /* Windows: position, then a home type by bay */
  const spots = [];
  for (let floor = 0; floor < floors; floor += 1) {
    const y = baseY + floor * storey + 0.2;
    [-1.62, -1.24, -0.86, 0.06, 0.44, 0.82].forEach((x, bay) => spots.push({ floor, x, y, z: 1.2, turn: 0, type: bay < 2 ? 0 : bay < 4 ? 1 : 2 }));
    [18, 42, 66].forEach((angle) => {
      const a = (angle * Math.PI) / 180;
      spots.push({ floor, x: 1 + Math.sin(a) * 0.955, y, z: 0.25 + Math.cos(a) * 0.955, turn: a, type: 2 });
    });
    [-1.6, -1.2, -0.8, -0.4, 0, 0.95, 1.35].forEach((x, bay) => spots.push({ floor, x, y, z: -1.2, turn: Math.PI, type: bay < 2 ? 0 : bay < 5 ? 1 : 2 }));
    [-0.85, -0.4, 0.05].forEach((z) => spots.push({ floor, x: 1.95, y, z, turn: Math.PI / 2, type: 2 }));
    [-0.85, -0.3, 0.3, 0.85].forEach((z) => spots.push({ floor, x: -1.95, y, z, turn: -Math.PI / 2, type: 0 }));
  }
  spots.forEach((spot) => { spot.chance = random(); });
  const windows = instances(new T.PlaneGeometry(0.3, 0.2), new T.MeshBasicMaterial({ color: 0xffffff }), spots.length, (node, i) => {
    const s = spots[i]; node.position.set(s.x, s.y, s.z); node.rotation.y = s.turn;
  });
  const warm = [new T.Color(0xffc55c), new T.Color(0xffe0a0), new T.Color(0xf5a63a)];
  const dark = new T.Color(0x24375f);
  const types = [new T.Color(0xffa800), new T.Color(0xffffff), new T.Color(0x4aa3ff)];
  let painted = '';
  const paint = (step, lit) => {
    const key = `${step === 1}-${lit}`;
    if (key === painted) return;
    painted = key;
    spots.forEach((s, i) => {
      const on = s.floor < lit;
      windows.setColorAt(i, step === 1 ? types[s.type] : on && s.chance > 0.26 ? warm[i % 3] : dark);
    });
    windows.instanceColor.needsUpdate = true;
  };

  /* Trees and amenity markers */
  const free = (x, z) => !(z > 0 && Math.abs(x) < 4.4) && !(Math.abs(x) < 4.2 && Math.abs(z) < 2.6) && Math.hypot(x - 4.2, z - 3.4) > 1.9;
  const trees = [];
  while (trees.length < 230) {
    const a = random() * Math.PI * 2; const r = 2.8 + random() * 5.4;
    const x = Math.cos(a) * r; const z = Math.sin(a) * r;
    if (free(x, z) && (r < 4.75 || r > 6.05)) trees.push([x, z, 0.2 + random() * 0.24]);
  }
  const crown = instances(new T.IcosahedronGeometry(1, 1), standard(0xffffff, { flatShading: true }), trees.length, (node, i) => {
    const [x, z, size] = trees[i]; node.position.set(x, size * 1.25, z); node.scale.set(size, size * 1.25, size); node.rotation.y = i;
  });
  const greens = [0x3f6b2a, 0x5a8233, 0x2f5526, 0x84933a, 0xc98a35];
  trees.forEach((_, i) => crown.setColorAt(i, new T.Color(greens[i % 11 === 0 ? 4 : i % 4])));
  crown.castShadow = true; crown.receiveShadow = true;

  const pins = Array.from({ length: 60 }, (_, i) => {
    const a = (i / 60) * Math.PI * 2; const r = i % 2 ? 5.15 : 5.65;
    return add(new T.SphereGeometry(0.13, 16, 12), new T.MeshBasicMaterial({ color: 0xffb81c }), Math.cos(a) * r, 0.5, Math.sin(a) * r);
  });

  /* Camera poses per figure: turn, height, distance, look-at height */
  const poses = [
    { turn: -0.55, height: 6.5, distance: 25, look: 4.4 },
    { turn: 0.42, height: 7.5, distance: 17, look: 5.6 },
    { turn: 1.05, height: 15, distance: 21, look: 1.6 },
    { turn: 1.75, height: 21, distance: 17, look: 1 },
    { turn: 0.3, height: 2.6, distance: 14, look: 1.9 },
  ];
  const phoneLayout = matchMedia('(max-width: 1023px) and (orientation: portrait), (max-width: 699px)');
  const phonePoses = [{ distance: 45 }, { distance: 41, look: 4.6 }, { distance: 43, height: 24 }, { distance: 42, height: 32 }, { distance: 41, height: 7, look: 4.6 }];
  const now = { ...poses[0], pin: 0, deck: 0, shop: 0 };
  const state = { step: 0, lit: calm ? floors : 0, drag: 0, visible: false, width: 0, height: 0 };

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || (w === state.width && h === state.height)) return;
    state.width = w; state.height = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Wide screens keep the text on the left, phones keep it below
    if (!phoneLayout.matches) camera.setViewOffset(w, h, -w * 0.2, 0, w, h); else camera.setViewOffset(w, h, 0, h * 0.21, w, h);
    camera.updateProjectionMatrix();
  };
  const ease = (key, target, speed) => { now[key] += (target - now[key]) * speed; };
  let before = 0;
  const render = (time) => {
    resize();
    const frames = Math.min(6, Math.max(0.2, (time - before) / 16.7));
    before = time;
    const pose = phoneLayout.matches ? { ...poses[state.step], ...phonePoses[state.step] } : poses[state.step];
    const speed = calm ? 1 : 1 - 0.94 ** frames;
    const quick = calm ? 1 : 1 - 0.9 ** frames;
    ['turn', 'height', 'distance', 'look'].forEach((key) => ease(key, pose[key], speed));
    ease('pin', state.step === 2 ? 1 : 0, quick);
    ease('deck', state.step === 3 ? 1 : 0, quick);
    ease('shop', state.step === 4 ? 1 : 0, quick);
    paint(state.step, Math.round(state.lit));
    model.rotation.y = -now.turn + state.drag + (calm ? 0 : Math.sin(time / 3800) * 0.07);
    camera.position.set(0, now.height, now.distance);
    camera.lookAt(0, now.look, 0);
    pins.forEach((pin, i) => {
      const size = Math.max(0.0001, Math.min(1, now.pin * 2.2 - (i / 60) * 1.2));
      pin.scale.setScalar(size); pin.position.y = 0.45 + size * 0.25 + (calm ? 0 : Math.sin(time / 420 + i) * 0.06 * size);
    });
    deckMaterial.emissiveIntensity = now.deck * 0.9;
    shopMaterial.color.setRGB(0.55 + now.shop * 1.1, 0.33 + now.shop * 0.62, 0.1 + now.shop * 0.12);
    renderer.render(scene, camera);
  };

  let grab = null;
  canvas.addEventListener('pointerdown', (event) => { grab = { x: event.clientX, drag: state.drag }; canvas.setPointerCapture(event.pointerId); });
  canvas.addEventListener('pointermove', (event) => { if (grab) { state.drag = grab.drag + (event.clientX - grab.x) / 160; if (calm) render(0); } });
  ['pointerup', 'pointercancel'].forEach((type) => canvas.addEventListener(type, () => { grab = null; }));

  const loop = (time) => {
    if (!state.visible) return;
    if (!grab) state.drag *= 0.985;
    render(time);
    requestAnimationFrame(loop);
  };
  if (calm) {
    addEventListener('resize', () => render(0));
    render(0);
  } else {
    new IntersectionObserver(([entry]) => {
      const start = entry.isIntersecting && !state.visible;
      state.visible = entry.isIntersecting;
      if (start) requestAnimationFrame(loop);
    }, { rootMargin: '20%' }).observe(canvas);
  }
  return {
    setStep: (step) => { state.step = step; if (calm) render(0); },
    setLit: (lit) => { state.lit = lit; },
  };
};
