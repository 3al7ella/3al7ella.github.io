/* صورة 4K للوحة 2D: رسم متجه على canvas بمقاس 3840×2160 (نص حاد، مش تصغير لسكرين شوت). */

import * as S from './store.js';

const W = 3840;
const H = 2160;
const PAD = 110;
const GAP = 36;

const FONT = '"Noto Sans Arabic", "Segoe UI", Tahoma, sans-serif';
const f = (size, weight = '400') => weight + ' ' + size + 'px ' + FONT;

const C = {
  bg: '#FBF1E4',
  paper: '#FFFDF9',
  ink: '#33241B',
  soft: '#5C4635',
  muted: '#8B7565',
  line: '#EFE0CC',
  brand: '#D9381E',
  brandDark: '#87350D',
  gold: '#E8A33D',
  ok: '#1F8A52',
  warn: '#C47A00',
  info: '#2C6E9B',
};

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function card(ctx, x, y, w, h, opts = {}) {
  ctx.save();
  ctx.fillStyle = opts.fill || C.paper;
  ctx.strokeStyle = opts.stroke || C.line;
  ctx.lineWidth = opts.lw || 3;
  roundRect(ctx, x, y, w, h, opts.r || 34);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function wrapLines(ctx, text, maxW, maxLines) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (ctx.measureText(t).width <= maxW || !cur) {
      cur = t;
    } else {
      lines.push(cur);
      cur = w;
      if (lines.length === maxLines) { cur = ''; break; }
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  if (!lines.length) return [];
  if (lines.length === maxLines && cur) {
    let last = lines[lines.length - 1];
    while (last.length > 1 && ctx.measureText(last + '…').width > maxW) last = last.slice(0, -1);
    lines[lines.length - 1] = last + '…';
  }
  return lines;
}

const initials = (name) => {
  const parts = String(name || '?').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  const last = parts[parts.length - 1];
  if (parts.length > 1 && /^[\d\u0660-\u0669]+$/.test(last)) return last;
  return parts.slice(0, 2).map((w) => w[0]).join('');
};

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function buildPoster(state, perm) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.direction = 'rtl';
  ctx.textBaseline = 'alphabetic';

  // خلفية
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#FFF9F0');
  g.addColorStop(1, '#F6E7D2');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  const R = W - PAD;
  const L = PAD;

  const tasks = S.visibleTasks(perm);
  const buckets = S.dayBuckets(tasks);
  const showDepts = perm.mode !== 'client';

  /* ---------- الترويسة ---------- */
  let y = PAD;
  const headH = 210;

  // اللوجو
  const logo = await loadImage('../logo.webp');
  if (logo) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(R - 75, y + 75, 75, 0, Math.PI * 2);
    ctx.closePath();
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.clip();
    ctx.drawImage(logo, R - 150, y, 150, 150);
    ctx.restore();
  } else {
    ctx.save();
    ctx.fillStyle = C.brand;
    roundRect(ctx, R - 150, y, 150, 150, 40);
    ctx.fill();
    ctx.restore();
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = C.ink;
  ctx.font = f(92, '800');
  ctx.fillText(state.settings.companyName + ' — مطبخ ع الحلة', R - 190, y + 74);

  ctx.fillStyle = C.muted;
  ctx.font = f(44, '600');
  ctx.fillText('لوحة المطبخ (2D) · ' + tasks.length + ' مهمة · ' + state.people.length + ' شخص · ' + state.departments.length + ' قسم', R - 190, y + 140);

  // التاريخ (يسار)
  ctx.textAlign = 'left';
  ctx.fillStyle = C.soft;
  ctx.font = f(38, '600');
  const now = new Date();
  const dateTxt = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' }).format(now);
  const timeTxt = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { hour: '2-digit', minute: '2-digit' }).format(now);
  ctx.fillText(dateTxt + ' · ' + timeTxt, L, y + 70);
  ctx.fillStyle = C.muted;
  ctx.font = f(34);
  ctx.fillText('بيانات محفوظة على الجهاز اللي اتولدت منه الصورة', L, y + 128);
  ctx.textAlign = 'right';

  y += headH + 10;

  /* ---------- شريط الأرقام ---------- */
  const money = S.moneySummary(tasks);
  const stats = [
    { label: 'متأخر', value: buckets.overdue.length, color: '#B3261E' },
    { label: 'مطلوب اليوم', value: buckets.dueToday.length, color: C.warn },
    { label: 'ينتظر قرار المالك', value: buckets.awaitingOwner.length, color: C.info },
    perm.canSeeMoney
      ? { label: 'قيمة المهام المفتوحة (' + state.settings.currency + ')', value: money.total, color: C.ok }
      : { label: 'مكتملة', value: tasks.filter((t) => t.status === 'done').length, color: C.ok },
  ];
  const statW = (W - 2 * PAD - 3 * GAP) / 4;
  const statH = 190;
  stats.forEach((s, i) => {
    const x = R - statW - i * (statW + GAP);
    card(ctx, x, y, statW, statH, { r: 30 });
    ctx.fillStyle = s.color;
    roundRect(ctx, x + statW - 16, y + 26, 8, statH - 52, 4);
    ctx.fill();
    ctx.textAlign = 'right';
    ctx.fillStyle = s.color;
    ctx.font = f(96, '800');
    ctx.fillText(String(s.value), x + statW - 46, y + 116);
    ctx.fillStyle = C.soft;
    ctx.font = f(38, '600');
    ctx.fillText(s.label, x + statW - 46, y + 166);
  });
  y += statH + GAP + 14;

  /* ---------- الأقسام ---------- */
  if (showDepts && state.departments.length) {
    const cols = 3;
    const deptW = (W - 2 * PAD - (cols - 1) * GAP) / cols;
    const rows = Math.ceil(state.departments.length / cols);
    const deptH = Math.min(300, Math.max(250, Math.floor((H - PAD - y - 640 - (rows - 1) * GAP) / rows)));

    state.departments.forEach((d, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = R - deptW - col * (deptW + GAP);
      const yy = y + row * (deptH + GAP);
      card(ctx, x, yy, deptW, deptH, { r: 32 });

      // شريط لون القسم
      ctx.save();
      ctx.fillStyle = d.color;
      roundRect(ctx, x, yy, deptW, 12, 6);
      ctx.fill();
      ctx.restore();

      const people = state.people.filter((p) => (p.roles || []).includes(d.id));
      const open = tasks.filter((t) => t.deptId === d.id && t.status !== 'done').length;

      ctx.textAlign = 'right';
      ctx.fillStyle = C.ink;
      ctx.font = f(46, '700');
      ctx.fillText(d.name, x + deptW - 44, yy + 82);

      ctx.textAlign = 'left';
      ctx.fillStyle = C.muted;
      ctx.font = f(32, '600');
      ctx.fillText(open + ' مهمة مفتوحة · ' + people.length + ' شخص', x + 44, yy + 82);

      // شرائح الأشخاص
      ctx.textAlign = 'right';
      let cx = x + deptW - 44;
      let cy = yy + 130;
      const chipH = 76;
      people.forEach((p) => {
        ctx.font = f(32, '600');
        const label = p.name;
        const w = Math.max(210, ctx.measureText(label).width + 150);
        if (cx - w < x + 34) { cx = x + deptW - 44; cy += chipH + 16; }
        if (cy + chipH > yy + deptH - 24) return;
        card(ctx, cx - w, cy, w, chipH, { r: 38, fill: '#FFFFFF', lw: 2 });
        // أفاتار
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.arc(cx - 44, cy + chipH / 2, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = f(26, '800');
        ctx.textAlign = 'center';
        ctx.fillText(initials(p.name), cx - 44, cy + chipH / 2 + 10);
        // الاسم
        ctx.textAlign = 'right';
        ctx.fillStyle = C.ink;
        ctx.font = f(32, '600');
        ctx.fillText(label, cx - 84, cy + chipH / 2 + 11);
        // نقطة التوفر
        const av = S.availabilityOf(p.availability);
        ctx.fillStyle = av.color;
        ctx.beginPath();
        ctx.arc(cx - w + 30, cy + chipH / 2, 11, 0, Math.PI * 2);
        ctx.fill();
        cx -= w + 18;
      });

      if (!people.length) {
        ctx.textAlign = 'right';
        ctx.fillStyle = C.muted;
        ctx.font = f(32);
        ctx.fillText('مفيش حد مسند للقسم ده لسه', x + deptW - 44, yy + 150);
      }
    });

    y += rows * deptH + (rows - 1) * GAP + GAP + 14;
  }

  /* ---------- لوحة المهام ---------- */
  const boardH = H - PAD - y;
  if (boardH > 220) {
    const cols = 4;
    const colW = (W - 2 * PAD - (cols - 1) * GAP) / cols;
    S.STATUS.forEach((st, i) => {
      const x = R - colW - i * (colW + GAP);
      card(ctx, x, y, colW, boardH, { r: 32, fill: '#FFFAF3' });
      const list = tasks.filter((t) => t.status === st.id);

      ctx.textAlign = 'right';
      ctx.fillStyle = C.ink;
      ctx.font = f(40, '700');
      ctx.fillText(st.label, x + colW - 40, y + 66);

      ctx.textAlign = 'left';
      ctx.fillStyle = C.muted;
      ctx.font = f(32, '700');
      ctx.fillText(String(list.length), x + 40, y + 66);

      let ty = y + 106;
      const rowH = 150;
      list.slice(0, Math.floor((boardH - 120) / rowH)).forEach((t) => {
        card(ctx, x + 24, ty, colW - 48, rowH - 12, { r: 22, fill: '#FFFFFF', lw: 2 });
        ctx.textAlign = 'right';
        ctx.fillStyle = C.ink;
        ctx.font = f(31, '700');
        const lines = wrapLines(ctx, t.title, colW - 120, 2);
        ctx.fillText(lines[0] || '', x + colW - 46, ty + 44);
        if (lines[1]) ctx.fillText(lines[1], x + colW - 46, ty + 78);

        ctx.fillStyle = C.muted;
        ctx.font = f(26);
        const late = t.due && t.due < S.todayISO() && t.status !== 'done';
        ctx.fillStyle = late ? '#B3261E' : C.muted;
        ctx.fillText(S.personName(t.ownerId) + ' · ' + (late ? 'متأخر · ' : '') + S.fmtDate(t.due), x + colW - 46, ty + 118);
        ty += rowH;
      });

      if (list.length > Math.floor((boardH - 120) / rowH)) {
        ctx.textAlign = 'right';
        ctx.fillStyle = C.muted;
        ctx.font = f(26);
        ctx.fillText('+ ' + (list.length - Math.floor((boardH - 120) / rowH)) + ' مهمة كمان', x + colW - 40, y + boardH - 26);
      }
    });
  }

  return canvas;
}

export async function downloadPoster(state, perm, filename) {
  const canvas = await buildPoster(state, perm);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) { reject(new Error('poster-failed')); return; }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename || ('alhella-board-4k-' + S.todayISO() + '.png');
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 8000);
      resolve({ width: canvas.width, height: canvas.height, bytes: blob.size });
    }, 'image/png');
  });
}
