/* مطبخ ع الحلة ثلاثي الأبعاد: أقسام المطبخ، أدواته، والشخصيات. */

import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';

const W = 26;
const D = 18;

const FONT = '600 26px "Noto Sans Arabic", "Segoe UI", Tahoma, sans-serif';

const STEEL = { color: '#cdd5d8', roughness: 0.35, metalness: 0.55 };
const STEEL_DARK = { color: '#9aa6ab', roughness: 0.4, metalness: 0.5 };
const WOOD = { color: '#c9a06a', roughness: 0.85 };
const CARD = { color: '#d8b483', roughness: 0.95 };

/* نسيج البخار (يتعمل مرة واحدة ومش بيتشال مع إعادة بناء المشهد) */
const keepTex = new Set();
function makeSteamTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,.9)');
  g.addColorStop(0.5, 'rgba(255,255,255,.32)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  keepTex.add(t);
  return t;
}
const STEAM_TEX = makeSteamTexture();

function labelSprite(text, { bg = 'rgba(255,253,249,.95)', color = '#33241B', w = 2.1, h = 0.5, border = '#EFE0CC' } = {}) {
  const c = document.createElement('canvas');
  c.width = 360; c.height = 80;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  const r = 18;
  ctx.beginPath();
  ctx.moveTo(r, 2); ctx.lineTo(360 - r, 2); ctx.quadraticCurveTo(358, 2, 358, 2 + r);
  ctx.lineTo(358, 78 - r); ctx.quadraticCurveTo(358, 78, 358 - r, 78);
  ctx.lineTo(r, 78); ctx.quadraticCurveTo(2, 78, 2, 78 - r);
  ctx.lineTo(2, 2 + r); ctx.quadraticCurveTo(2, 2, r, 2);
  ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = border; ctx.stroke();
  ctx.direction = 'rtl';
  ctx.font = FONT;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 180, 42);
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sp.scale.set(w, h, 1);
  return sp;
}

function tileTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(110,100,90,.22)';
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
      return { x: Math.cos(a) * 8.4, z: Math.sin(a) * 5.4 };
    });
  }
  if (layout === 'wide') {
    const step = Math.min(5.6, (W - 9) / Math.max(1, n - 1));
    return Array.from({ length: n }, (_, i) => ({ x: (i - (n - 1) / 2) * step, z: 0 }));
  }
  const cols = Math.ceil(n / 2);
  return Array.from({ length: n }, (_, i) => {
    const r = Math.floor(i / cols);
    const c = i % cols;
    return { x: (c - (cols - 1) / 2) * 6.8, z: (r - 0.5) * 6.6 };
  });
}

export function createOffice(host, { onPickPerson, onPickBoard, onReady }) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true });
  } catch (e) {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(host.clientWidth || 800, host.clientHeight || 480, false);
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#f6ece0');
  scene.fog = new THREE.Fog('#f6ece0', 40, 70);

  const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 200);
  camera.position.set(0, 12.6, 19);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0.9, 0.6);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 2.6;
  controls.maxDistance = 44;
  controls.maxPolarAngle = Math.PI / 2.15;
  controls.enablePan = true;
  controls.panSpeed = 0.9;
  controls.screenSpacePanning = true;
  controls.rotateSpeed = 0.6;
  controls.zoomSpeed = 0.8;
  controls.update();

  scene.add(new THREE.AmbientLight(0xffffff, 0.85));
  scene.add(new THREE.HemisphereLight(0xfff8ee, 0xc7ab8c, 0.9));
  const dir = new THREE.DirectionalLight(0xffffff, 1.05);
  dir.position.set(10, 16, 9);
  scene.add(dir);
  const dir2 = new THREE.DirectionalLight(0xffeeda, 0.5);
  dir2.position.set(-12, 10, -8);
  scene.add(dir2);

  /* ---------- الغرفة ---------- */
  const floorMat = new THREE.MeshStandardMaterial({ color: '#e6ded2', map: tileTexture(), roughness: 0.9 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W * 2.6, D * 2.4), floorMat);
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({ color: '#f4ece0', roughness: 1 });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(W, 6.4, 0.35), wallMat);
  backWall.position.set(0, 3.2, -D / 2);
  scene.add(backWall);
  const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 6.4, D * 0.72), wallMat);
  sideWall.position.set(-W / 2, 3.2, -D * 0.14);
  scene.add(sideWall);

  // شباك
  const winGroup = new THREE.Group();
  winGroup.add(new THREE.Mesh(new THREE.PlaneGeometry(5.2, 2.2), new THREE.MeshBasicMaterial({ color: '#d8ecf7' })));
  const frameMat = new THREE.MeshStandardMaterial({ color: '#e6d3b6', roughness: 0.7 });
  [[0, 1.16, 5.4, 0.14], [0, -1.16, 5.4, 0.14], [2.66, 0, 0.14, 2.4], [-2.66, 0, 0.14, 2.4], [0, 0, 0.1, 2.2]].forEach(([x, y, w, h]) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), frameMat);
    bar.position.set(x, y, 0.04);
    winGroup.add(bar);
  });
  winGroup.position.set(-7.2, 3.6, -D / 2 + 0.22);
  winGroup.scale.set(0.8, 1, 1);
  scene.add(winGroup);

  // لوحة اللوجو على الحيطة (كارت مرسوم على canvas)
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 640; signCanvas.height = 640;
  const signTex = new THREE.CanvasTexture(signCanvas);
  const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 2.9), new THREE.MeshBasicMaterial({ map: signTex }));
  signMesh.position.set(-2.7, 3.4, -D / 2 + 0.3);
  scene.add(signMesh);

  (function drawSign() {
    const ctx = signCanvas.getContext('2d');
    const paint = (img) => {
      ctx.clearRect(0, 0, 640, 640);
      ctx.fillStyle = '#FFFDF9';
      ctx.strokeStyle = '#E8A33D';
      ctx.lineWidth = 10;
      const r = 40;
      ctx.beginPath();
      ctx.moveTo(r, 6); ctx.lineTo(640 - r, 6); ctx.quadraticCurveTo(634, 6, 634, 6 + r);
      ctx.lineTo(634, 634 - r); ctx.quadraticCurveTo(634, 634, 634 - r, 634);
      ctx.lineTo(r, 634); ctx.quadraticCurveTo(6, 634, 6, 634 - r);
      ctx.lineTo(6, 6 + r); ctx.quadraticCurveTo(6, 6, r, 6);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      if (img && img.width) {
        const size = 470;
        const x = (640 - size) / 2;
        const y = (640 - size) / 2 - 10;
        ctx.save();
        ctx.beginPath();
        ctx.arc(320, y + size / 2, size / 2, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(img, x, y, size, size);
        ctx.restore();
      } else {
        ctx.fillStyle = '#D9381E';
        ctx.font = '800 180px "Noto Sans Arabic", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('ع', 320, 380);
      }
      ctx.direction = 'rtl';
      ctx.fillStyle = '#87350D';
      ctx.font = '700 44px "Noto Sans Arabic", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('مطبخ ع الحلة', 320, 596);
      signTex.needsUpdate = true;
    };
    const img = new Image();
    img.onload = () => paint(img);
    img.onerror = () => paint(null);
    img.src = '../logo.webp';
    paint(null);
  })();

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
  plant(-12.2, 7.6, 1.05);
  plant(12.2, 7.4, 1.05);
  plant(12.3, -7.6, 1);

  /* ---------- لوحة المهام ---------- */
  const boardCanvas = document.createElement('canvas');
  boardCanvas.width = 760; boardCanvas.height = 380;
  const boardTex = new THREE.CanvasTexture(boardCanvas);
  const boardMesh = new THREE.Mesh(new THREE.PlaneGeometry(7, 3.5), new THREE.MeshBasicMaterial({ map: boardTex }));
  boardMesh.position.set(3.6, 3.2, -D / 2 + 0.24);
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
    const cols = [['جديدة', '#8a6d3b'], ['قيد التنفيذ', '#1f6feb'], ['بانتظار المراجعة', '#c47a00'], ['مكتملة', '#1f8a52']];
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
      c[0].split(' ').forEach((wd, k) => ctx.fillText(wd, x, 236 + k * 30));
    });
    boardTex.needsUpdate = true;
  }

  /* ---------- الأقسام (محطات المطبخ) ---------- */
  const dynamic = new THREE.Group();
  scene.add(dynamic);
  const pickables = [];
  let avatars = [];
  let steamSys = [];
  let fires = [];
  let sheens = [];
  let walkers = [];
  let stationPos = {};

  function clearDynamic() {
    while (dynamic.children.length) {
      const o = dynamic.children.pop();
      o.traverse((n) => {
        if (n.geometry) n.geometry.dispose();
        if (n.material) {
          if (n.material.map && !keepTex.has(n.material.map)) n.material.map.dispose();
          n.material.dispose();
        }
      });
      dynamic.remove(o);
    }
    pickables.length = 0;
    avatars = [];
    steamSys.length = 0;
    fires.length = 0;
    sheens.length = 0;
    walkers.length = 0;
    stationPos = {};
  }

  const box = (w, h, d, mat, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial(mat));
    m.position.set(x, y, z);
    return m;
  };

  function steelTable(g) {
    g.add(box(3.4, 0.12, 1.35, STEEL, 0, 0.88, 0));
    g.add(box(3.4, 0.1, 1.35, STEEL_DARK, 0, 0.34, 0));
    [[-1.55, -0.55], [1.55, -0.55], [-1.55, 0.55], [1.55, 0.55]].forEach(([x, z]) => {
      g.add(box(0.1, 0.86, 0.1, STEEL_DARK, x, 0.43, z));
    });
  }

  function stationProps(kind, g) {
    if (kind === 'orders') {
      const tablet = box(0.7, 0.06, 0.5, { color: '#3c4a52', roughness: 0.4 }, -0.9, 1.02, 0.1);
      tablet.rotation.x = -0.35;
      g.add(tablet);
      g.add(box(0.5, 0.35, 0.4, CARD, 0.9, 1.12, 0));
      g.add(box(0.5, 0.3, 0.4, CARD, 0.9, 1.44, 0.02));
      g.add(box(0.9, 0.02, 0.6, { color: '#ffffff', roughness: 0.9 }, -0.2, 0.96, 0.35));
    }
    if (kind === 'mahshi') {
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.42, 0.34, 20), new THREE.MeshStandardMaterial({ color: '#efe7d8', roughness: 0.7 }));
      bowl.position.set(-0.8, 1.1, 0);
      g.add(bowl);
      const leaves = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), new THREE.MeshStandardMaterial({ color: '#4c8b52', roughness: 0.9 }));
      leaves.position.set(-0.8, 1.26, 0);
      leaves.scale.set(1, 0.45, 1);
      g.add(leaves);
      [[0.2, 0], [1.1, 0.05]].forEach(([x, z]) => {
        const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 18), new THREE.MeshStandardMaterial(STEEL));
        tray.position.set(x, 0.99, z);
        g.add(tray);
      });
    }
    if (kind === 'tawagen') {
      // بوتاجاز + فرن
      const stove = new THREE.Group();
      stove.add(box(2.3, 0.9, 1.2, { color: '#e9e4dc', roughness: 0.6 }, 0, 0.45, 0));
      stove.add(box(2.1, 0.5, 0.1, { color: '#4a4a4a', roughness: 0.4 }, 0, 0.5, 0.6));
      [[-0.7, -0.3], [0.1, -0.3], [-0.7, 0.3], [0.1, 0.3]].forEach(([x, z]) => {
        const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 16), new THREE.MeshStandardMaterial({ color: '#2f2f2f' }));
        burner.position.set(x, 0.93, z);
        stove.add(burner);
      });
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.42, 20), new THREE.MeshStandardMaterial(STEEL));
      pot.position.set(0.6, 1.15, 0.3);
      stove.add(pot);
      stove.position.set(2.6, 0, -0.1);
      g.add(stove);
      [0, 1, 2].forEach((i) => {
        const tray = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.09, 0.6), new THREE.MeshStandardMaterial({ color: '#8d6b4a', roughness: 0.6 }));
        tray.position.set(-1.1 + i * 0.02, 0.98 + i * 0.1, 0.2);
        g.add(tray);
      });
    }
    if (kind === 'freezer') {
      const fr = box(2.1, 1.0, 1.1, { color: '#f2f5f6', roughness: 0.4 }, 2.4, 0.5, 0);
      g.add(fr);
      g.add(box(2.0, 0.08, 1.0, { color: '#dfe6e9', roughness: 0.5 }, 2.4, 1.02, 0));
      const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.7, 14), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 }));
      roll.rotation.z = Math.PI / 2;
      roll.position.set(-0.9, 1.06, -0.2);
      g.add(roll);
      [[-0.2, 0.25], [0.5, 0.2], [1.2, 0.3]].forEach(([x, z]) => {
        g.add(box(0.34, 0.24, 0.22, { color: '#eef2f4', roughness: 0.9 }, x, 1.02, z));
      });
    }
    if (kind === 'prep') {
      const sink = box(1.5, 0.28, 1.0, STEEL, -0.8, 0.95, 0);
      g.add(sink);
      g.add(box(1.2, 0.1, 0.7, { color: '#8fa0a6', roughness: 0.3, metalness: 0.6 }, -0.8, 1.02, 0));
      const tap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 10), new THREE.MeshStandardMaterial(STEEL));
      tap.position.set(-0.8, 1.3, -0.42);
      g.add(tap);
      g.add(box(0.06, 0.06, 0.3, STEEL, -0.8, 1.52, -0.3));
      [[0.4, 0], [1.0, 0]].forEach(([x, z]) => {
        g.add(box(0.42, 0.06, 0.42, { color: '#e8e2d6', roughness: 0.9 }, x, 0.97, z));
      });
    }
    if (kind === 'delivery') {
      [[-1.0, 0], [-0.3, 0.1], [0.4, 0]].forEach(([x, z], i) => {
        const bag = box(0.62, 0.5, 0.4, { color: i === 1 ? '#b8301a' : '#D9381E', roughness: 0.9 }, x, 1.2, z);
        g.add(bag);
        const handle = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.025, 8, 14, Math.PI), new THREE.MeshStandardMaterial({ color: '#7d2312' }));
        handle.position.set(x, 1.46, z);
        g.add(handle);
      });
      const cart = new THREE.Group();
      cart.add(box(0.1, 1.1, 0.1, STEEL_DARK, 0, 0.55, 0));
      cart.add(box(0.1, 1.1, 0.1, STEEL_DARK, 0.5, 0.55, 0));
      cart.add(box(0.7, 0.08, 0.4, STEEL_DARK, 0.25, 0.08, 0));
      cart.position.set(1.7, 0, 0.1);
      g.add(cart);
    }
  }


  /* ---------- تفاصيل المطبخ الحية ---------- */
  function addSteam(g, x, y, z, n, scale) {
    for (let i = 0; i < n; i++) {
      const mat = new THREE.SpriteMaterial({ map: STEAM_TEX, transparent: true, opacity: 0, depthWrite: false });
      const sp = new THREE.Sprite(mat);
      sp.position.set(x + (Math.random() - 0.5) * 0.34, y, z + (Math.random() - 0.5) * 0.34);
      sp.scale.setScalar(scale);
      g.add(sp);
      steamSys.push({ sp, base: y, ph: Math.random(), speed: 0.22 + Math.random() * 0.22, scale });
    }
  }

  function addKitchenExtras(kind, g) {
    // لمعة خفيفة بتتحرك على السطح الستانلس
    const sheen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 0.62),
      new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    sheen.rotation.x = -Math.PI / 2;
    sheen.position.set(0, 0.951, 0);
    g.add(sheen);
    sheens.push(sheen);

    if (kind === 'tawagen') {
      // بوتاجاز + حلة كبيرة على نار
      g.add(box(1.9, 0.12, 1.05, { color: '#3b3f42', roughness: 0.55, metalness: 0.3 }, 0.55, 1.0, -0.05));
      g.add(box(1.9, 0.5, 1.05, { color: '#4a5054', roughness: 0.6, metalness: 0.25 }, 0.55, 0.7, -0.05));
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.3, 0.5, 14),
        new THREE.MeshBasicMaterial({ color: '#ff7a1a', transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      flame.position.set(0.55, 1.28, -0.05);
      g.add(flame);
      const fireLight = new THREE.PointLight(0xff8a3d, 1.1, 5.5, 2);
      fireLight.position.set(0.55, 1.45, -0.05);
      g.add(fireLight);
      fires.push({ mesh: flame, light: fireLight });
      const pot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.46, 0.4, 0.6, 26, 1, true),
        new THREE.MeshStandardMaterial({ color: '#b9c2c6', roughness: 0.3, metalness: 0.7, side: THREE.DoubleSide })
      );
      pot.position.set(0.55, 1.82, -0.05);
      g.add(pot);
      g.add(new THREE.Mesh(new THREE.CircleGeometry(0.4, 24), new THREE.MeshStandardMaterial({ color: '#8d3a1c', roughness: 0.6 })).translateX(0.55).translateY(1.84).translateZ(-0.05));
      addSteam(g, 0.55, 2.16, -0.05, 8, 0.85);
    }

    if (kind === 'mahshi') {
      // صينية محشي + بخار
      g.add(box(1.5, 0.1, 0.9, { color: '#9aa6ab', roughness: 0.35, metalness: 0.55 }, 0.1, 1.0, 0.1));
      for (let i = 0; i < 7; i++) {
        const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.3, 10), new THREE.MeshStandardMaterial({ color: '#4e6b3a', roughness: 0.85 }));
        roll.rotation.z = Math.PI / 2;
        roll.position.set(-0.5 + (i % 4) * 0.34, 1.09, -0.1 + Math.floor(i / 4) * 0.28);
        g.add(roll);
      }
      addSteam(g, 0.1, 1.2, 0.1, 4, 0.45);
    }

    if (kind === 'prep') {
      // حوضين غسيل وحنفية
      g.add(box(0.9, 0.16, 0.7, { color: '#dfe6e9', roughness: 0.25, metalness: 0.5 }, -0.9, 1.02, 0.05));
      g.add(box(0.9, 0.16, 0.7, { color: '#dfe6e9', roughness: 0.25, metalness: 0.5 }, 0.1, 1.02, 0.05));
      const tap = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.5, 10), new THREE.MeshStandardMaterial({ color: '#b6c0c4', roughness: 0.3, metalness: 0.7 }));
      tap.position.set(-0.4, 1.28, -0.25);
      g.add(tap);
      const water = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.55), new THREE.MeshBasicMaterial({ color: '#9fd3e8', transparent: true, opacity: 0.28, depthWrite: false }));
      water.rotation.x = -Math.PI / 2;
      water.position.set(-0.9, 1.11, 0.05);
      g.add(water);
      sheens.push(water);
    }

    if (kind === 'freezer') {
      // فريزر
      g.add(box(1.25, 1.35, 0.95, { color: '#e8eef1', roughness: 0.35, metalness: 0.25 }, 1.35, 0.68, -0.1));
      g.add(box(0.06, 0.5, 0.06, { color: '#9aa6ab', roughness: 0.4, metalness: 0.6 }, 0.78, 1.0, -0.05));
      // أكياس تغليف
      for (let i = 0; i < 4; i++) {
        g.add(box(0.3, 0.06, 0.22, { color: '#f2e3c6', roughness: 0.95 }, -1.1 + (i % 2) * 0.34, 1.0 + Math.floor(i / 2) * 0.07, 0.15));
      }
    }

    if (kind === 'delivery') {
      // شنط التوصيل وكراتين
      g.add(box(0.75, 0.6, 0.6, { color: '#c8432a', roughness: 0.9 }, -1.0, 1.25, 0));
      g.add(box(0.75, 0.6, 0.6, { color: '#d9563b', roughness: 0.9 }, -0.95, 1.85, 0.04));
      g.add(box(0.6, 0.42, 0.5, { color: '#d8b483', roughness: 0.95 }, 0.9, 1.16, 0.05));
    }

    if (kind === 'orders') {
      // تليفون ودفتر الأوردرات
      g.add(box(0.22, 0.02, 0.32, { color: '#2f3a41', roughness: 0.35 }, -1.2, 0.96, 0.42));
      g.add(box(0.5, 0.08, 0.36, { color: '#f7f1e6', roughness: 0.95 }, 0.3, 0.99, 0.4));
    }
  }

  function registerWalk(g, home, work) {
    walkers.push({
      g,
      home: { x: home.x, z: home.z },
      work: { x: work.x, z: work.z },
      pos: { x: home.x, z: home.z },
      path: null,
      seg: 0,
      segT: 0,
      wait: 0.6 + Math.random() * 3,
      going: false,
      target: { x: work.x, z: work.z },
      phase: Math.random() * 6.28,
    });
  }

  function stepWalker(w, dt, t) {
    if (!w.path) {
      w.wait -= dt;
      if (w.wait <= 0) {
        const aisle = 5.1;
        const a = w.pos;
        const b = w.target;
        w.path = [a, { x: a.x, z: aisle }, { x: b.x, z: aisle }, b];
        w.seg = 0;
        w.segT = 0;
      }
      w.g.position.y = Math.sin(t * 1.4 + w.phase) * 0.02;
      return;
    }
    let move = 1.75 * dt;
    while (move > 0 && w.seg < w.path.length - 1) {
      const p0 = w.path[w.seg];
      const p1 = w.path[w.seg + 1];
      const len = Math.hypot(p1.x - p0.x, p1.z - p0.z) || 0.0001;
      const remain = (1 - w.segT) * len;
      if (move < remain) { w.segT += move / len; move = 0; }
      else { move -= remain; w.seg += 1; w.segT = 0; }
    }
    if (w.seg >= w.path.length - 1) {
      w.pos = { x: w.target.x, z: w.target.z };
      w.g.position.set(w.pos.x, 0, w.pos.z);
      w.path = null;
      w.wait = 4 + Math.random() * 7;
      w.going = !w.going;
      w.target = w.going ? { x: w.work.x, z: w.work.z } : { x: w.home.x, z: w.home.z };
      if (Math.hypot(w.target.x - w.pos.x, w.target.z - w.pos.z) < 0.2) {
        w.target = { x: w.home.x, z: w.home.z };
        w.going = false;
      }
      return;
    }
    const p0 = w.path[w.seg];
    const p1 = w.path[w.seg + 1];
    w.pos.x = p0.x + (p1.x - p0.x) * w.segT;
    w.pos.z = p0.z + (p1.z - p0.z) * w.segT;
    w.g.position.set(w.pos.x, Math.abs(Math.sin(t * 7 + w.phase)) * 0.035, w.pos.z);
  }

  function buildStation(d, pos) {
    const g = new THREE.Group();
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.6), new THREE.MeshStandardMaterial({ color: d.color, transparent: true, opacity: 0.13, roughness: 1 }));
    rug.rotation.x = -Math.PI / 2;
    rug.position.y = 0.015;
    g.add(rug);

    steelTable(g);
    stationProps(d.kind, g);
    addKitchenExtras(d.kind, g);
    stationPos[d.id] = { x: pos.x, z: pos.z };

    const lab = labelSprite(d.name, { bg: 'rgba(255,253,249,.97)', border: d.color, w: 3.15, h: 0.62 });
    lab.position.set(0, 2.62, -0.1);
    g.add(lab);

    g.position.set(pos.x, 0, pos.z);
    dynamic.add(g);

    const hit = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.6, 3.6), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(pos.x, 1.3, pos.z);
    hit.userData = { type: 'dept', id: d.id };
    dynamic.add(hit);
    pickables.push(hit);
  }

  function buildAvatar(p, x, z, color, availColor) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.27, 0.58, 4, 12), new THREE.MeshStandardMaterial({ color, roughness: 0.6 }));
    body.position.y = 0.9;
    body.userData = { type: 'person', id: p.id };
    g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 18, 14), new THREE.MeshStandardMaterial({ color: '#f2cfae', roughness: 0.7 }));
    head.position.y = 1.56;
    head.userData = { type: 'person', id: p.id };
    g.add(head);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.34, 0.46, 26),
      new THREE.MeshBasicMaterial({ color: availColor || '#1f8a52', transparent: true, opacity: 0.9, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
    ring.userData = { type: 'person', id: p.id };
    g.add(ring);
    const nameTag = labelSprite(p.name, { w: 1.5, h: 0.38, bg: 'rgba(51,36,27,.82)', color: '#fff', border: 'rgba(255,255,255,.25)' });
    nameTag.position.y = 2.06;
    g.add(tagFix(nameTag));
    g.position.set(x, 0, z);
    dynamic.add(g);
    pickables.push(body, head, ring);
    avatars.push(g);
  }

  function tagFix(t) { return t; }

  let lastState = null;

  function update(state, helpers) {
    lastState = state;
    clearDynamic();
    const layout = state.settings.layout || 'compact';
    const depts = state.departments;
    const positions = zonePositions(layout, depts.length);
    const availColor = (helpers && helpers.availColor) || {};

    depts.forEach((d, i) => {
      const pos = positions[i] || { x: 0, z: 0 };
      buildStation(d, pos);
      const members = state.people.filter((p) => (p.roles || [])[0] === d.id);
      members.forEach((p, k) => {
        const off = (k - (members.length - 1) / 2) * 1.0;
        const home = { x: pos.x + off, z: pos.z + 2.25 };
        buildAvatar(p, home.x, home.z, d.color, availColor[p.availability]);
        const busyTask = state.tasks.find((t) => t.ownerId === p.id && t.status === 'in_progress');
        const dest = busyTask && stationPos[busyTask.deptId] ? stationPos[busyTask.deptId] : pos;
        const work = { x: dest.x + off * 0.7, z: dest.z + 1.55 };
        registerWalk(avatars[avatars.length - 1], home, work);
      });
    });

    state.people.forEach((p, i) => {
      const has = depts.some((d) => (p.roles || []).includes(d.id));
      if (!has) {
        buildAvatar(p, -3 + i * 1.1, 7.2, '#8B7565', availColor[p.availability]);
        const g0 = avatars[avatars.length - 1];
        registerWalk(g0, { x: -3 + i * 1.1, z: 7.2 }, { x: -3 + i * 1.1, z: 5.4 });
      }
    });

    paintBoard(state.tasks);
    applyTheme(state.settings);
  }

  function applyTheme(settings) {
    floorMat.color.set(settings.floorColor || '#e6ded2');
    wallMat.color.set(settings.wallColor || '#f4ece0');
    scene.background.set(new THREE.Color(settings.wallColor || '#f4ece0').lerp(new THREE.Color('#ffffff'), 0.4));
    scene.fog.color.copy(scene.background);
  }

  function resetCamera() {
    camera.position.set(0, 12.6, 19);
    controls.target.set(0, 0.9, 0.6);
    controls.update();
  }

  function focusDept(id, state) {
    const layout = state.settings.layout || 'compact';
    const idx = state.departments.findIndex((d) => d.id === id);
    const pos = zonePositions(layout, state.departments.length)[idx];
    if (!pos) return;
    controls.target.set(pos.x, 1, pos.z);
    camera.position.set(pos.x * 0.7, 8.5, pos.z + 11);
    controls.update();
  }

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
  renderer.domElement.addEventListener('dblclick', (ev) => {
    const hit = hitTest(ev);
    if (hit && hit.type === 'dept') {
      const d = (lastState && lastState.departments || []).find((x) => x.id === hit.id);
      if (d && lastState) focusDept(d.id, lastState);
    }
  });

  renderer.domElement.addEventListener('pointermove', (ev) => {
    if (ev.pointerType === 'touch') return;
    const hit = hitTest(ev);
    renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
  });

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

  let raf = 0;
  let quality = 0;
  let fpsAcc = 0;
  let fpsFrames = 0;
  let lastT = 0;
  const clock = new THREE.Clock();

  const NO_DEGRADE = /[?&]hd=1/.test(location.search);

  function degrade() {
    if (NO_DEGRADE) return;
    quality += 1;
    if (quality === 1) {
      renderer.setPixelRatio(1);
      steamSys.forEach((s) => { s.sp.visible = false; });
    } else if (quality === 2) {
      fires.forEach((f) => { f.light.visible = false; f.mesh.visible = false; });
      sheens.forEach((s) => { s.visible = false; });
      controls.enableDamping = false;
    } else if (quality === 3) {
      walkers.forEach((w) => { if (w.path) { w.path = null; w.g.position.set(w.home.x, 0, w.home.z); } });
    }
  }

  function loop() {
    raf = requestAnimationFrame(loop);
    const t = clock.getElapsedTime();
    const dt = Math.min(0.06, Math.max(0.001, t - lastT));
    lastT = t;

    for (let i = 0; i < walkers.length; i++) stepWalker(walkers[i], dt, t);

    for (let i = 0; i < steamSys.length; i++) {
      const s = steamSys[i];
      s.ph += dt * s.speed;
      if (s.ph > 1) s.ph -= 1;
      const k = s.ph;
      s.sp.position.y = s.base + k * 1.6;
      s.sp.material.opacity = Math.sin(Math.PI * k) * 0.55;
      s.sp.scale.setScalar(s.scale * (0.7 + k * 1.1));
    }

    for (let i = 0; i < fires.length; i++) {
      const f = fires[i];
      f.light.intensity = 1.05 + Math.sin(t * 8.5 + i) * 0.35 + Math.random() * 0.12;
      f.mesh.material.opacity = 0.5 + Math.sin(t * 11 + i * 2) * 0.18;
      f.mesh.scale.y = 1 + Math.sin(t * 9 + i) * 0.08;
    }

    for (let i = 0; i < sheens.length; i++) {
      const sh = sheens[i];
      sh.material.opacity = 0.05 + Math.max(0, Math.sin(t * 0.7 + i * 1.6)) * 0.16;
      sh.position.x = -1.1 + ((t * 0.28 + i * 0.37) % 1) * 2.2;
    }

    controls.update();
    renderer.render(scene, camera);

    fpsAcc += dt;
    fpsFrames += 1;
    if (fpsAcc > 1.6) {
      const fps = fpsFrames / fpsAcc;
      fpsAcc = 0;
      fpsFrames = 0;
      if (fps < 26 && quality < 3) degrade();
    }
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
