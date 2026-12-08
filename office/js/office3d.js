/* المقر ثلاثي الأبعاد: غرفة، أقسام، شخصيات، ولوحة مهام. */

import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';

const W = 26;
const D = 18;

const FONT = '600 26px "Noto Sans Arabic", "Segoe UI", Tahoma, sans-serif';

function labelSprite(text, { bg = 'rgba(255,253,249,.94)', color = '#33241B', w = 1.9, h = 0.48, border = '#EFE0CC' } = {}) {
  const c = document.createElement('canvas');
  c.width = 320; c.height = 80;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  const r = 18;
  ctx.beginPath();
  ctx.moveTo(r, 2); ctx.lineTo(320 - r, 2); ctx.quadraticCurveTo(318, 2, 318, 2 + r);
  ctx.lineTo(318, 78 - r); ctx.quadraticCurveTo(318, 78, 318 - r, 78);
  ctx.lineTo(r, 78); ctx.quadraticCurveTo(2, 78, 2, 78 - r);
  ctx.lineTo(2, 2 + r); ctx.quadraticCurveTo(2, 2, r, 2);
  ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = border; ctx.stroke();
  ctx.direction = 'rtl';
  ctx.font = FONT;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 160, 42);
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(w, h, 1);
  return sp;
}

function tileTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(120,90,60,.18)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 126, 126);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(W * 1.3, D * 1.2);
  return tex;
}

function zonePositions(layout, n) {
  if (!n) return [];
  if (layout === 'circle') {
    return Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2;
      return { x: Math.cos(a) * 8, z: Math.sin(a) * 5.4 };
    });
  }
  if (layout === 'compact') {
    const cols = Math.ceil(n / 2);
    return Array.from({ length: n }, (_, i) => {
      const r = Math.floor(i / cols);
      const c = i % cols;
      return { x: (c - (cols - 1) / 2) * 6, z: (r - 0.5) * 6.4 };
    });
  }
  return Array.from({ length: n }, (_, i) => ({ x: (i - (n - 1) / 2) * 5.3, z: 0 }));
}

export function createOffice(host, { onPickPerson, onPickBoard, onReady }) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  } catch (e) {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(host.clientWidth || 800, host.clientHeight || 480, false);
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#f7e9d4');
  scene.fog = new THREE.Fog('#f7e9d4', 34, 62);

  const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 200);
  camera.position.set(0, 12.4, 18.6);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 1.1, 0.2);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 8;
  controls.maxDistance = 40;
  controls.maxPolarAngle = Math.PI / 2.35;
  controls.enablePan = false;
  controls.rotateSpeed = 0.6;
  controls.zoomSpeed = 0.8;
  controls.update();

  // إضاءة
  scene.add(new THREE.AmbientLight(0xffffff, 0.8));
  scene.add(new THREE.HemisphereLight(0xfff8ee, 0xc7ab8c, 0.95));
  const dir = new THREE.DirectionalLight(0xffffff, 1.15);
  dir.position.set(10, 16, 9);
  scene.add(dir);
  const dir2 = new THREE.DirectionalLight(0xffe9cf, 0.55);
  dir2.position.set(-12, 10, -8);
  scene.add(dir2);

  // الغرفة
  const floorMat = new THREE.MeshStandardMaterial({ color: '#e9d9c3', map: tileTexture(), roughness: 0.95 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W * 2.6, D * 2.4), floorMat);
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({ color: '#f3e6d3', roughness: 1, metalness: 0 });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(W, 6.4, 0.35), wallMat);
  backWall.position.set(0, 3.2, -D / 2);
  scene.add(backWall);
  const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 6.4, D * 0.72), wallMat);
  sideWall.position.set(-W / 2, 3.2, -D * 0.14);
  scene.add(sideWall);

  // استقبال
  const reception = new THREE.Group();
  const deskMat = new THREE.MeshStandardMaterial({ color: '#8B5A2B', roughness: 0.7 });
  const desk = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.1, 1.3), deskMat);
  desk.position.y = 0.55;
  reception.add(desk);
  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.14, 1.5), new THREE.MeshStandardMaterial({ color: '#d9b98d', roughness: 0.6 }));
  counter.position.y = 1.16;
  reception.add(counter);
  const recLabel = labelSprite('استقبال', { bg: 'rgba(217,56,30,.94)', color: '#fff', border: '#b92f16' });
  recLabel.position.set(0, 2.15, 0);
  reception.add(recLabel);
  reception.position.set(-6.4, 0, 6.9);
  reception.rotation.y = 0.12;
  reception.scale.setScalar(0.92);
  scene.add(reception);

  // شباك على الحيطة الخلفية
  const winGroup = new THREE.Group();
  const glassPane = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 2.2), new THREE.MeshBasicMaterial({ color: '#d8ecf7' }));
  winGroup.add(glassPane);
  const frameMat = new THREE.MeshStandardMaterial({ color: '#e6d3b6', roughness: 0.7 });
  [[0, 1.16, 5.4, 0.14], [0, -1.16, 5.4, 0.14], [2.66, 0, 0.14, 2.4], [-2.66, 0, 0.14, 2.4], [0, 0, 0.1, 2.2]].forEach(([x, y, w, h]) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), frameMat);
    bar.position.set(x, y, 0.04);
    winGroup.add(bar);
  });
  winGroup.position.set(-7.6, 3.5, -D / 2 + 0.22);
  winGroup.scale.set(0.85, 1, 1);
  scene.add(winGroup);

  // نباتات
  function plant(x, z, scale = 1) {
    const g = new THREE.Group();
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.55, 14), new THREE.MeshStandardMaterial({ color: '#b4653f', roughness: 0.9 }));
    pot.position.y = 0.28;
    g.add(pot);
    const leafMat = new THREE.MeshStandardMaterial({ color: '#3f7d52', roughness: 0.9 });
    [[0, 1.0, 0, 0.5], [0.28, 0.85, 0.1, 0.34], [-0.26, 0.9, -0.12, 0.32]].forEach(([lx, ly, lz, r]) => {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), leafMat);
      leaf.position.set(lx, ly, lz);
      g.add(leaf);
    });
    g.position.set(x, 0, z);
    g.scale.setScalar(scale);
    scene.add(g);
  }
  plant(-11.6, -7.2, 1.1);
  plant(11.4, -7.4, 1.1);
  plant(-11.8, 3.2, 0.9);
  plant(11.9, 3.4, 0.85);
  plant(3.4, -7.6, 1);

  // غرفة الاجتماعات
  const meeting = new THREE.Group();
  const glass = new THREE.MeshPhysicalMaterial({ color: '#cfe6f2', transparent: true, opacity: 0.28, roughness: 0.1, metalness: 0, side: THREE.DoubleSide });
  const mw = 6.4, md = 5.2, mh = 3.1;
  const panel = (w, h, d, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), glass);
    m.position.set(x, y, z);
    meeting.add(m);
  };
  panel(mw, mh, 0.1, 0, mh / 2, -md / 2);
  panel(mw, mh, 0.1, 0, mh / 2, md / 2);
  panel(0.1, mh, md, -mw / 2, mh / 2, 0);
  panel(0.1, mh, md, mw / 2, mh / 2, 0);
  const table = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.14, 28), new THREE.MeshStandardMaterial({ color: '#f0e3d0', roughness: 0.5 }));
  table.position.y = 0.78;
  meeting.add(table);
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.78, 12), new THREE.MeshStandardMaterial({ color: '#b9a184' }));
  leg.position.y = 0.39;
  meeting.add(leg);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const chair = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.7, 14), new THREE.MeshStandardMaterial({ color: '#7f9aa8', roughness: 0.8 }));
    chair.position.set(Math.cos(a) * 2.1, 0.35, Math.sin(a) * 2.1);
    meeting.add(chair);
  }
  const meetLabel = labelSprite('غرفة الاجتماعات', { bg: 'rgba(44,110,155,.94)', color: '#fff', border: '#255c82', w: 2.5 });
  meetLabel.position.set(0, 3.6, 0);
  meeting.add(meetLabel);
  meeting.position.set(9.2, 0, -4.4);
  scene.add(meeting);

  // لوحة المهام على الحيطة
  const boardCanvas = document.createElement('canvas');
  boardCanvas.width = 760; boardCanvas.height = 380;
  const boardTex = new THREE.CanvasTexture(boardCanvas);
  const boardMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(7.4, 3.7),
    new THREE.MeshBasicMaterial({ map: boardTex })
  );
  boardMesh.position.set(0.2, 2.7, -D / 2 + 0.24);
  boardMesh.userData = { type: 'board' };
  scene.add(boardMesh);

  function paintBoard(tasks) {
    const ctx = boardCanvas.getContext('2d');
    ctx.clearRect(0, 0, 760, 380);
    ctx.fillStyle = '#fffdf9';
    ctx.fillRect(0, 0, 760, 380);
    ctx.strokeStyle = '#EFE0CC';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 754, 374);
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#87350D';
    ctx.font = '700 40px "Noto Sans Arabic", "Segoe UI", Tahoma, sans-serif';
    ctx.fillText('لوحة المهام', 380, 62);
    const cols = [
      ['جديدة', '#8a6d3b'],
      ['قيد التنفيذ', '#1f6feb'],
      ['بانتظار المراجعة', '#c47a00'],
      ['مكتملة', '#1f8a52'],
    ];
    const keys = ['new', 'in_progress', 'review', 'done'];
    cols.forEach((c, i) => {
      const x = 660 - i * 172;
      const count = tasks.filter((t) => t.status === keys[i]).length;
      ctx.fillStyle = c[1];
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(x - 76, 100, 152, 220, 16) : ctx.rect(x - 76, 100, 152, 220);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.92)';
      ctx.font = '700 44px "Noto Sans Arabic", "Segoe UI", Tahoma, sans-serif';
      ctx.fillText(String(count), x, 190);
      ctx.font = '600 22px "Noto Sans Arabic", "Segoe UI", Tahoma, sans-serif';
      const words = c[0].split(' ');
      words.forEach((wd, k) => ctx.fillText(wd, x, 236 + k * 30));
    });
    boardTex.needsUpdate = true;
  }

  // المحتوى المتغيّر
  const dynamic = new THREE.Group();
  scene.add(dynamic);
  const pickables = [];
  let avatars = [];

  function clearDynamic() {
    while (dynamic.children.length) {
      const o = dynamic.children.pop();
      o.traverse((n) => {
        if (n.geometry) n.geometry.dispose();
        if (n.material) {
          if (n.material.map) n.material.map.dispose();
          n.material.dispose();
        }
      });
      dynamic.remove(o);
    }
    pickables.length = 0;
    avatars = [];
  }

  function buildPod(d, pos) {
    const g = new THREE.Group();
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 3.4), new THREE.MeshStandardMaterial({ color: d.color, transparent: true, opacity: 0.14, roughness: 1 }));
    rug.rotation.x = -Math.PI / 2;
    rug.position.y = 0.015;
    g.add(rug);

    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.12, 1.15), new THREE.MeshStandardMaterial({ color: '#fdf6ec', roughness: 0.6 }));
    deskTop.position.set(0, 0.78, 0);
    g.add(deskTop);
    [-1.3, 1.3].forEach((x) => {
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.78, 1.0), new THREE.MeshStandardMaterial({ color: '#c9a983' }));
      l.position.set(x, 0.39, 0);
      g.add(l);
    });
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.55, 0.06), new THREE.MeshStandardMaterial({ color: '#4b5a63', roughness: 0.4 }));
    screen.position.set(0, 1.15, -0.25);
    g.add(screen);

    const lab = labelSprite(d.name, { bg: 'rgba(255,253,249,.95)', border: d.color });
    lab.position.set(0, 2.3, -0.4);
    g.add(lab);

    g.position.set(pos.x, 0, pos.z);
    dynamic.add(g);
    const hit = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.4, 3.4), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(pos.x, 1.2, pos.z);
    hit.userData = { type: 'dept', id: d.id };
    dynamic.add(hit);
    pickables.push(hit);
  }

  function buildAvatar(p, x, z, color) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.27, 0.58, 4, 12),
      new THREE.MeshStandardMaterial({ color, roughness: 0.6 })
    );
    body.position.y = 0.9;
    body.userData = { type: 'person', id: p.id };
    g.add(body);
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.21, 18, 14),
      new THREE.MeshStandardMaterial({ color: '#f2cfae', roughness: 0.7 })
    );
    head.position.y = 1.56;
    head.userData = { type: 'person', id: p.id };
    g.add(head);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.34, 0.46, 26),
      new THREE.MeshBasicMaterial({ color: (window.__availColor && window.__availColor[p.availability]) || '#1f8a52', transparent: true, opacity: 0.9, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
    ring.userData = { type: 'person', id: p.id };
    g.add(ring);
    const nameTag = labelSprite(p.name, { w: 1.5, h: 0.38, bg: 'rgba(51,36,27,.82)', color: '#fff', border: 'rgba(255,255,255,.25)' });
    nameTag.position.y = 2.06;
    g.add(nameTag);
    g.position.set(x, 0, z);
    g.userData = { type: 'person', id: p.id };
    dynamic.add(g);
    pickables.push(body, head, ring);
    avatars.push(g);
  }

  let theme = { floorColor: '#e9d9c3', wallColor: '#f3e6d3' };

  function update(state, helpers) {
    clearDynamic();
    const layout = state.settings.layout || 'wide';
    const depts = state.departments;
    const positions = zonePositions(layout, depts.length);
    const availColor = (helpers && helpers.availColor) || {};
    window.__availColor = availColor;

    depts.forEach((d, i) => {
      const pos = positions[i] || { x: 0, z: 0 };
      buildPod(d, pos);
      const members = state.people.filter((p) => (p.roles || [])[0] === d.id);
      members.forEach((p, k) => {
        const off = (k - (members.length - 1) / 2) * 1.0;
        buildAvatar(p, pos.x + off, pos.z + 2.15, d.color);
      });
    });

    // أشخاص من غير قسم معروف: قدام لوحة المهام
    state.people.forEach((p, i) => {
      const has = depts.some((d) => (p.roles || []).includes(d.id));
      if (!has) buildAvatar(p, -2 + i * 1.1, -5.2, '#8B7565');
    });

    paintBoard(state.tasks);
    applyTheme(state.settings);
  }

  function applyTheme(settings) {
    theme = { floorColor: settings.floorColor || theme.floorColor, wallColor: settings.wallColor || theme.wallColor };
    floorMat.color.set(theme.floorColor);
    wallMat.color.set(theme.wallColor);
    scene.background.set(new THREE.Color(theme.wallColor).lerp(new THREE.Color('#ffffff'), 0.35));
    scene.fog.color.copy(scene.background);
  }

  function resetCamera() {
    camera.position.set(0, 12.4, 18.6);
    controls.target.set(0, 1.1, 0.2);
    controls.update();
  }

  function focusDept(id, state) {
    const layout = state.settings.layout || 'wide';
    const idx = state.departments.findIndex((d) => d.id === id);
    const pos = zonePositions(layout, state.departments.length)[idx];
    if (!pos) return;
    controls.target.set(pos.x, 1, pos.z);
    camera.position.set(pos.x * 0.7, 9, pos.z + 12);
    controls.update();
  }

  // تفاعل
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let down = null;

  function toPointer(ev) {
    const r = renderer.domElement.getBoundingClientRect();
    pointer.x = ((ev.clientX - r.left) / r.width) * 2 - 1;
    pointer.y = -((ev.clientY - r.top) / r.height) * 2 + 1;
  }

  function hitTest(ev) {
    toPointer(ev);
    ray.setFromCamera(pointer, camera);
    const hits = ray.intersectObjects(pickables.concat([boardMesh]), false);
    return hits.length ? hits[0].object.userData : null;
  }

  renderer.domElement.addEventListener('pointerdown', (ev) => { down = { x: ev.clientX, y: ev.clientY }; });
  renderer.domElement.addEventListener('pointerup', (ev) => {
    if (!down) return;
    const moved = Math.hypot(ev.clientX - down.x, ev.clientY - down.y);
    down = null;
    if (moved > 8) return;
    const hit = hitTest(ev);
    if (!hit) return;
    if (hit.type === 'person' && onPickPerson) onPickPerson(hit.id);
    if (hit.type === 'board' && onPickBoard) onPickBoard();
    if (hit.type === 'dept' && onPickPerson) onPickPerson(null, hit.id);
  });
  renderer.domElement.addEventListener('pointermove', (ev) => {
    if (ev.pointerType === 'touch') return;
    const hit = hitTest(ev);
    renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
  });

  // حجم
  function resize() {
    const w = host.clientWidth || 800;
    const h = host.clientHeight || 480;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const fit = Math.min(1.7, Math.max(1, 1.28 / Math.max(0.4, camera.aspect)));
    camera.fov = 46 * fit;
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();

  // حلقة الرسم
  let raf = 0;
  const clock = new THREE.Clock();
  function loop() {
    raf = requestAnimationFrame(loop);
    const t = clock.getElapsedTime();
    avatars.forEach((g, i) => { g.position.y = Math.sin(t * 1.4 + i) * 0.025; });
    controls.update();
    renderer.render(scene, camera);
  }
  loop();
  if (onReady) onReady();

  return {
    update,
    applyTheme,
    resetCamera,
    focusDept,
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      clearDynamic();
      renderer.dispose();
      if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
    },
  };
}
