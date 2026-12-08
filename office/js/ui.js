/* واجهة التطبيق: التنقل، المهام، لوحة اليوم، بطاقات الأشخاص، الإعدادات. */

import * as S from './store.js';

const svg = (d, extra = '') =>
  '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + extra + '</svg>';

const ICONS = {
  office: svg('<path d="M3 21h18"/><path d="M5 21V6l7-3 7 3v15"/><path d="M9 10h.01M15 10h.01M9 14h.01M15 14h.01M9 18h6"/>'),
  map: svg('<rect x="3" y="4" width="7" height="7" rx="1.5"/><rect x="14" y="4" width="7" height="7" rx="1.5"/><rect x="3" y="13" width="7" height="7" rx="1.5"/><rect x="14" y="13" width="7" height="7" rx="1.5"/>'),
  tasks: svg('<path d="M9 6h11M9 12h11M9 18h11"/><path d="m3.5 6 1.2 1.2L7 4.8"/><path d="m3.5 12 1.2 1.2L7 10.8"/><path d="m3.5 18 1.2 1.2L7 16.8"/>'),
  today: svg('<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M8 3v4M16 3v4M3 10h18"/><path d="M8 15h3"/>'),
  leads: svg('<circle cx="9" cy="8" r="3.2"/><path d="M2.8 20c0-3.2 2.8-5.2 6.2-5.2s6.2 2 6.2 5.2"/><path d="M17 11.5a3 3 0 1 0 0-6"/><path d="M18 20c0-2.2-.7-3.8-2-4.8"/>'),
  settings: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.56V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 9 19.3a1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.7 15a1.7 1.7 0 0 0-1.56-1H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.7 9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.7a1.7 1.7 0 0 0 1-1.56V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.56 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.3 9v0a1.7 1.7 0 0 0 1.56 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
};

const NAV = [
  { id: 'office', label: 'المطبخ' },
  { id: 'map', label: 'اللوحة' },
  { id: 'tasks', label: 'المهام' },
  { id: 'today', label: 'اليوم' },
  { id: 'leads', label: 'العملاء' },
  { id: 'settings', label: 'الإعدادات' },
];

const esc = (v) =>
  String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const initials = (name) => {
  const parts = String(name || '?').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  const last = parts[parts.length - 1];
  if (parts.length > 1 && /^[\d\u0660-\u0669]+$/.test(last)) return last;
  return parts.slice(0, 2).map((w) => w[0]).join('');
};

const colorFor = (p) => {
  const d = S.dept(S.homeDept(p));
  return (d && d.color) || '#8B7565';
};

export function toast(msg) {
  const host = document.getElementById('toast');
  host.innerHTML = '<div class="toast-item">' + esc(msg) + '</div>';
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { host.innerHTML = ''; }, 2400);
}

export function closeModal() {
  document.getElementById('modal-root').innerHTML = '';
}

export function openModal(html) {
  document.getElementById('modal-root').innerHTML =
    '<div class="modal-back" data-act="modal-back"><div class="modal" role="dialog" aria-modal="true">' + html + '</div></div>';
}

/* ---------------- التنقل ---------------- */

function navFor(perm, state) {
  return NAV.filter((n) => {
    if (n.id === 'settings') return perm.mode === 'owner';
    if (n.id === 'leads') return perm.mode === 'owner' && state.settings.showLeads;
    if (n.id === 'office' || n.id === 'map') return perm.mode !== 'client';
    return true;
  });
}

export function renderTabs() {
  const state = S.get();
  const ui = S.getUI();
  const perm = S.permissionsFor(ui);
  const items = navFor(perm, state);
  document.getElementById('tabs').innerHTML = items
    .map((n) => '<button class="tab' + (ui.view === n.id ? ' active' : '') + '" data-act="nav" data-view="' + n.id + '">' + n.label + '</button>')
    .join('');
  document.getElementById('bottom-nav').innerHTML = items
    .map((n) => '<button class="' + (ui.view === n.id ? 'active' : '') + '" data-act="nav" data-view="' + n.id + '">' + ICONS[n.id] + n.label + '</button>')
    .join('');
}

export function renderModeSelect() {
  const state = S.get();
  const ui = S.getUI();
  const sel = document.getElementById('mode-select');
  const opts = ['<option value="owner">المالك — كل الصلاحيات</option>'];
  opts.push('<optgroup label="الفريق (يشوف شغله بس)">');
  state.people.forEach((p) => {
    opts.push('<option value="team:' + p.id + '">' + esc(p.name) + ' — ' + esc(p.title || S.kindLabel(p.kind)) + '</option>');
  });
  opts.push('</optgroup>');
  if (state.projects.length) {
    opts.push('<optgroup label="بوابة عميل (مشروعه بس)">');
    state.projects.forEach((pr) => opts.push('<option value="client:' + pr.id + '">' + esc(pr.name) + '</option>'));
    opts.push('</optgroup>');
  }
  sel.innerHTML = opts.join('');
  sel.value = ui.mode === 'owner' ? 'owner' : ui.mode === 'team' ? 'team:' + ui.actingPersonId : 'client:' + ui.clientProjectId;
}

export function renderSaveState() {
  const el = document.getElementById('save-state');
  const state = S.get();
  if (!S.storageAvailable()) {
    el.className = 'save-dot is-err';
    el.textContent = 'الحفظ غير متاح';
    el.title = 'المتصفح رافض التخزين المحلي (وضع خاص؟)';
    return;
  }
  el.className = 'save-dot is-ok';
  el.textContent = 'محفوظ ✓ ' + new Date(state.savedAt || Date.now()).toLocaleTimeString('ar-EG-u-nu-latn', { hour: '2-digit', minute: '2-digit' });
  el.title = 'البيانات محفوظة على هذا الجهاز';
}

/* ---------------- المقر ---------------- */

export function renderOfficeSide() {
  const state = S.get();
  const perm = S.permissionsFor(S.getUI());
  const tasks = S.visibleTasks(perm);
  const b = S.dayBuckets(tasks);
  const host = document.getElementById('office-side');
  host.innerHTML =
    '<div class="card">' +
      '<div class="section-head"><h2>الأقسام</h2><span class="sub">' + state.departments.length + ' قسم</span></div>' +
      '<div class="zone-list">' +
        state.departments.map((d) => {
          const people = state.people.filter((p) => (p.roles || []).includes(d.id));
          const open = tasks.filter((t) => t.deptId === d.id && t.status !== 'done').length;
          return '<button class="zone-item" data-act="focus-dept" data-id="' + d.id + '">' +
            '<span class="zone-dot" style="background:' + esc(d.color) + '"></span>' +
            '<span class="name">' + esc(d.name) + '</span>' +
            '<span class="count">' + people.length + ' شخص · ' + open + ' مهمة</span>' +
          '</button>';
        }).join('') +
      '</div>' +
    '</div>' +
    '<div class="card">' +
      '<div class="section-head"><h2>لوحة اليوم</h2></div>' +
      '<div class="row small" style="justify-content:space-between"><span class="muted">متأخر</span><strong style="color:#b3261e">' + b.overdue.length + '</strong></div>' +
      '<div class="row small" style="justify-content:space-between"><span class="muted">مطلوب اليوم</span><strong style="color:var(--warn)">' + b.dueToday.length + '</strong></div>' +
      '<div class="row small" style="justify-content:space-between"><span class="muted">ينتظر قرار المالك</span><strong style="color:var(--info)">' + b.awaitingOwner.length + '</strong></div>' +
      '<button class="btn btn-sm" style="margin-top:10px" data-act="nav" data-view="today">افتح لوحة اليوم</button>' +
    '</div>' +
    '<div class="card">' +
      '<div class="section-head"><h2>شكل المطبخ</h2></div>' +
      '<div class="field"><label for="office-layout">توزيع الأقسام</label>' +
        '<select id="office-layout" data-act="layout">' +
          ['wide:صف واحد', 'compact:صفّين', 'circle:دايرة'].map((o) => {
            const [v, l] = o.split(':');
            return '<option value="' + v + '"' + (state.settings.layout === v ? ' selected' : '') + '>' + l + '</option>';
          }).join('') +
        '</select></div>' +
      '<div class="row">' +
        '<div class="field" style="flex:1"><label for="floor-color">لون الأرضية</label><input type="color" id="floor-color" data-act="floor" value="' + esc(state.settings.floorColor) + '"></div>' +
        '<div class="field" style="flex:1"><label for="wall-color">لون الحوائط</label><input type="color" id="wall-color" data-act="wall" value="' + esc(state.settings.wallColor) + '"></div>' +
      '</div>' +
      '<p class="small muted">الضغط على أي شخص يفتح بطاقته. اسحب بالماوس أو بإصبعك للفّ حول المطبخ.</p>' +
    '</div>';
}

/* ---------------- اللوحة 2D ---------------- */

function personChip(p) {
  const av = S.availabilityOf(p.availability);
  return '<button class="person-chip" data-act="open-person" data-id="' + p.id + '">' +
    '<span class="avatar" style="background:' + esc(colorFor(p)) + '">' + esc(initials(p.name)) + '</span>' +
    '<span>' + esc(p.name) + '</span>' +
    '<span class="chip dot" style="color:' + av.color + ';border:0;background:transparent;padding:0;font-size:11px">' + av.label + '</span>' +
  '</button>';
}

function renderMap() {
  const state = S.get();
  const perm = S.permissionsFor(S.getUI());
  const tasks = S.visibleTasks(perm);
  const b = S.dayBuckets(tasks);
  const zones = state.departments.map((d) => {
    const people = state.people.filter((p) => (p.roles || []).includes(d.id));
    const open = tasks.filter((t) => t.deptId === d.id && t.status !== 'done').length;
    return '<div class="plan-zone" style="--zone-color:' + esc(d.color) + '">' +
      '<div class="section-head" style="margin:0"><h3>' + esc(d.name) + '</h3><span class="sub">' + open + ' مهمة مفتوحة</span></div>' +
      (people.length ? '<div class="people">' + people.map(personChip).join('') + '</div>' : '<p class="small muted" style="margin:8px 0 0">مفيش حد مسند للقسم ده لسه.</p>') +
    '</div>';
  }).join('');

  const money = S.moneySummary(tasks);

  return '<div class="section-head"><h2>لوحة المطبخ (2D)</h2>' +
    '<span class="sub">نفس الوظائف، أخف للموبايل والأجهزة البطيئة</span>' +
    '<div class="row">' +
      '<button class="btn btn-sm" data-act="poster-4k">تنزيل صورة 4K</button>' +
      (perm.mode === 'owner' ? '<button class="btn btn-sm" data-act="new-person">+ شخص</button><button class="btn btn-sm btn-primary" data-act="new-task">+ مهمة</button>' : '') +
    '</div>' +
    '</div>' +
    '<div class="plan">' + zones + '</div>' +
    '<div class="plan-special">' +
      '<div class="plan-zone" style="--zone-color:#D9381E"><div class="section-head" style="margin:0"><h3>لوحة المهام</h3><span class="sub">' + tasks.length + ' مهمة</span></div>' +
        '<p class="small muted" style="margin:8px 0 0">متأخر: ' + b.overdue.length + ' · مطلوب اليوم: ' + b.dueToday.length + ' · مراجعة: ' + tasks.filter((t) => t.status === 'review').length + '</p>' +
        '<button class="btn btn-sm" style="margin-top:8px" data-act="nav" data-view="tasks">افتح المهام</button></div>' +
      '<div class="plan-zone" style="--zone-color:#2C6E9B"><div class="section-head" style="margin:0"><h3>لوحة اليوم</h3><span class="sub">قرارات</span></div>' +
        '<p class="small muted" style="margin:8px 0 0">مهام محتاجة قرار المالك: ' + b.awaitingOwner.length + '</p>' +
        '<button class="btn btn-sm" style="margin-top:8px" data-act="nav" data-view="today">افتح لوحة اليوم</button></div>' +
      (perm.canSeeMoney
        ? '<div class="plan-zone" style="--zone-color:#1F8A52"><div class="section-head" style="margin:0"><h3>الحسابات</h3><span class="sub">للمالك فقط</span></div>' +
          '<p class="small" style="margin:8px 0 0"><strong>' + money.total + ' ' + esc(state.settings.currency) + '</strong> قيمة المهام المفتوحة (' + money.count + ' مهمة مسعّرة)</p>' +
          '<p class="small muted" style="margin:4px 0 0">الأرقام دي مش بتظهر لأي حد من المطبخ.</p></div>'
        : '') +
    '</div>';
}

/* ---------------- المهام ---------------- */

function taskCard(t, perm) {
  const late = t.due && t.due < S.todayISO() && t.status !== 'done';
  const owner = S.person(t.ownerId);
  const canMove = S.can(perm, 'task.move', t);
  const idx = S.statusIndex(t.status);
  const next = S.STATUS[idx + 1];
  return '<div class="task" draggable="' + (canMove ? 'true' : 'false') + '" data-id="' + t.id + '" data-act="open-task">' +
    '<div class="task-title">' + esc(t.title) + (t.demo ? ' <span class="badge">تجريبي</span>' : '') + '</div>' +
    '<div class="task-meta">' +
      '<span class="chip">' + esc(S.projectName(t.projectId)) + '</span>' +
      (owner ? '<span class="chip dot" style="color:' + esc(colorFor(owner)) + '">' + esc(owner.name) + '</span>' : '<span class="chip" style="color:#b3261e">بدون مسؤول</span>') +
      '<span class="chip' + (late ? ' late' : '') + '" style="' + (late ? 'color:#b3261e;border-color:#f0cfcb;background:#fdf5f4' : '') + '">' + (late ? 'متأخر · ' : '') + esc(S.fmtDate(t.due)) + '</span>' +
      (t.awaitingOwner ? '<span class="chip" style="color:#2C6E9B;border-color:#cfe0ee;background:#f3f9fd">ينتظر قرار المالك</span>' : '') +
      (perm.canSeeMoney && t.amount ? '<span class="chip" style="color:#1F8A52;border-color:#cfe8da;background:#f2fbf6">' + t.amount + ' ' + esc(S.get().settings.currency) + '</span>' : '') +
    '</div>' +
    (t.output ? '<p class="small muted" style="margin:6px 0 0">المخرج: ' + esc(t.output) + '</p>' : '') +
    (canMove && next ? '<div class="task-foot"><button class="btn btn-sm" data-act="move" data-id="' + t.id + '" data-status="' + next.id + '">نقل إلى ' + next.label + '</button></div>' : '') +
  '</div>';
}

function renderTasks() {
  const state = S.get();
  const perm = S.permissionsFor(S.getUI());
  const ui = S.getUI();
  const f = ui.filters || {};
  let tasks = S.visibleTasks(perm);
  if (f.dept) tasks = tasks.filter((t) => t.deptId === f.dept);
  if (f.person) tasks = tasks.filter((t) => t.ownerId === f.person);
  if (f.project) tasks = tasks.filter((t) => t.projectId === f.project);

  const filterBar = '<div class="filters">' +
    '<select data-act="filter" data-key="dept"><option value="">كل الأقسام</option>' +
      state.departments.map((d) => '<option value="' + d.id + '"' + (f.dept === d.id ? ' selected' : '') + '>' + esc(d.name) + '</option>').join('') + '</select>' +
    '<select data-act="filter" data-key="person"><option value="">كل الأشخاص</option>' +
      state.people.map((p) => '<option value="' + p.id + '"' + (f.person === p.id ? ' selected' : '') + '>' + esc(p.name) + '</option>').join('') + '</select>' +
    '<select data-act="filter" data-key="project"><option value="">كل المشاريع</option>' +
      state.projects.map((p) => '<option value="' + p.id + '"' + (f.project === p.id ? ' selected' : '') + '>' + esc(p.name) + '</option>').join('') + '</select>' +
    '<button class="btn btn-sm btn-ghost" data-act="clear-filters">مسح الفلاتر</button>' +
    (perm.mode === 'owner' ? '<button class="btn btn-primary btn-sm" data-act="new-task">+ مهمة جديدة</button>' : '') +
  '</div>';

  const cols = S.STATUS.map((st) => {
    const list = tasks.filter((t) => t.status === st.id);
    return '<div class="col" data-status="' + st.id + '">' +
      '<div class="col-head"><span>' + st.label + '</span><span class="col-count">' + list.length + '</span></div>' +
      (list.length ? list.map((t) => taskCard(t, perm)).join('') : '<div class="empty" style="padding:14px 8px;font-size:12.5px">مفيش مهام هنا</div>') +
    '</div>';
  }).join('');

  const head = '<div class="section-head"><h2>المهام</h2><span class="sub">' +
    (perm.mode === 'owner' ? 'كل شغل المطبخ' : perm.mode === 'team' ? 'شغلك المسند إليك بس' : 'مشروع العميل فقط') +
    '</span></div>';

  return head + filterBar + '<div class="board">' + cols + '</div>';
}

/* ---------------- اليوم ---------------- */

function miniTask(t, perm) {
  const late = t.due && t.due < S.todayISO() && t.status !== 'done';
  return '<div class="task" data-act="open-task" data-id="' + t.id + '">' +
    '<div class="task-title">' + esc(t.title) + '</div>' +
    '<div class="task-meta"><span class="chip">' + esc(S.personName(t.ownerId)) + '</span>' +
      '<span class="chip">' + esc(S.deptName(t.deptId)) + '</span>' +
      '<span class="chip"' + (late ? ' style="color:#b3261e;border-color:#f0cfcb;background:#fdf5f4"' : '') + '>' + (late ? 'متأخر · ' : '') + esc(S.fmtDate(t.due)) + '</span></div>' +
    (t.output ? '<p class="small muted" style="margin:6px 0 0">المخرج: ' + esc(t.output) + '</p>' : '') +
    (perm.mode === 'owner' && t.awaitingOwner ? '<div class="task-foot"><button class="btn btn-sm" data-act="resolve-owner" data-id="' + t.id + '">تم القرار</button></div>' : '') +
  '</div>';
}

function renderToday() {
  const perm = S.permissionsFor(S.getUI());
  const tasks = S.visibleTasks(perm);
  const b = S.dayBuckets(tasks);
  const col = (cls, title, list, hint) =>
    '<div class="day-col ' + cls + '"><h3>' + title + ' <span class="col-count">' + list.length + '</span></h3>' +
      (list.length ? list.map((t) => miniTask(t, perm)).join('') : '<div class="empty" style="padding:16px 8px;font-size:12.5px">' + hint + '</div>') + '</div>';

  const money = S.moneySummary(tasks);
  return '<div class="section-head"><h2>لوحة اليوم</h2><span class="sub">' + S.fmtDate(S.todayISO()) + '</span></div>' +
    (perm.canSeeMoney
      ? '<div class="banner" style="background:#f2fbf6;border-color:#cfe8da;color:#16704a"><span>💰</span><div><strong>الحسابات (للمالك فقط):</strong> ' + money.total + ' ' + esc(S.get().settings.currency) + ' قيمة ' + money.count + ' مهمة مفتوحة مسعّرة. الأرقام مش ظاهرة لأي حد في المطبخ.</div></div>'
      : '') +
    '<div class="day-grid">' +
      col('overdue', 'متأخر', b.overdue, 'مفيش حاجة متأخرة 👌') +
      col('today', 'مطلوب اليوم', b.dueToday, 'مفيش مستحق النهاردة') +
      col('owner', 'ينتظر قرار المالك', b.awaitingOwner, 'مفيش حاجة مستنية قرارك') +
    '</div>' +
    (b.noDue.length ? '<p class="small muted" style="margin-top:10px">فيه ' + b.noDue.length + ' مهمة مفتوحة من غير موعد.</p>' : '');
}

/* ---------------- العملاء المحتملون ---------------- */

function renderLeads() {
  const state = S.get();
  if (!state.settings.showLeads) {
    return '<div class="section-head"><h2>العملاء المحتملون</h2></div><div class="empty">القسم مخفي من الإعدادات.</div>';
  }
  const rows = state.leads.map((l) => {
    const late = l.nextAt && l.nextAt < S.todayISO();
    return '<tr>' +
      '<td><strong>' + esc(l.name) + '</strong>' + (l.demo ? ' <span class="badge">تجريبي</span>' : '') + '</td>' +
      '<td>' + esc(l.stage) + '</td>' +
      '<td>' + esc(S.fmtDate(l.lastContact)) + '</td>' +
      '<td>' + esc(l.nextAction || '—') + '</td>' +
      '<td' + (late ? ' style="color:#b3261e;font-weight:700"' : '') + '>' + esc(S.fmtDate(l.nextAt)) + '</td>' +
      '<td style="white-space:nowrap"><button class="btn btn-sm" data-act="edit-lead" data-id="' + l.id + '">تعديل</button></td>' +
    '</tr>';
  }).join('');
  return '<div class="section-head"><h2>العملاء المحتملون</h2><button class="btn btn-primary btn-sm" data-act="new-lead">+ عميل</button></div>' +
    '<div class="card table-wrap">' + (state.leads.length
      ? '<table class="data"><thead><tr><th>الاسم</th><th>المرحلة</th><th>آخر تواصل</th><th>الإجراء التالي</th><th>موعده</th><th></th></tr></thead><tbody>' + rows + '</tbody></table>'
      : '<div class="empty">مفيش عملاء مسجلين. القسم ده اختياري.</div>') + '</div>';
}

/* ---------------- الإعدادات ---------------- */

function renderSettings() {
  const state = S.get();
  const st = state.settings;
  const people = state.people.map((p) => {
    const kind = p.kind === 'real' ? 'badge badge-real' : p.kind === 'ai' ? 'badge badge-ai' : 'badge';
    return '<div class="list-row">' +
      '<span class="avatar" style="background:' + esc(colorFor(p)) + '">' + esc(initials(p.name)) + '</span>' +
      '<span class="grow"><span class="name">' + esc(p.name) + '</span> <span class="' + kind + '">' + S.kindLabel(p.kind) + '</span>' +
        '<div class="small muted">' + esc(p.title || 'بدون مسمى') + ' · ' + (p.roles || []).map((r) => esc(S.deptName(r))).join('، ') + '</div></span>' +
      '<button class="btn btn-sm" data-act="edit-person" data-id="' + p.id + '">تعديل</button>' +
      (p.isOwner ? '' : '<button class="btn btn-sm btn-danger" data-act="delete-person" data-id="' + p.id + '">حذف</button>') +
    '</div>';
  }).join('');

  const depts = state.departments.map((d) =>
    '<div class="list-row">' +
      '<span class="zone-dot" style="background:' + esc(d.color) + '"></span>' +
      '<span class="grow"><span class="name">' + esc(d.name) + '</span>' + (d.demo ? ' <span class="badge">تجريبي</span>' : '') + '</span>' +
      '<button class="btn btn-sm" data-act="edit-dept" data-id="' + d.id + '">تعديل</button>' +
      '<button class="btn btn-sm btn-danger" data-act="delete-dept" data-id="' + d.id + '">حذف</button>' +
    '</div>').join('');

  const projects = state.projects.map((p) =>
    '<div class="list-row"><span class="grow"><span class="name">' + esc(p.name) + '</span>' + (p.demo ? ' <span class="badge">تجريبي</span>' : '') + '</span>' +
      '<button class="btn btn-sm" data-act="edit-project" data-id="' + p.id + '">تعديل</button>' +
      '<button class="btn btn-sm btn-danger" data-act="delete-project" data-id="' + p.id + '">حذف</button></div>').join('');

  const integrations = [
    ['واتساب الأعمال', 'استقبال الطلبات والرسائل'],
    ['Google Calendar', 'مواعيد الفريق والاجتماعات'],
    ['Gmail', 'مراسلات العملاء'],
    ['Supabase', 'حفظ سحابي ومزامنة بين الأجهزة'],
    ['GitHub', 'نشر التحديثات'],
    ['Meta (فيسبوك/إنستجرام)', 'نشر ومتابعة'],
    ['مساعد AI', 'تنفيذ مهام تلقائيًا'],
  ].map(([name, why]) =>
    '<div class="integration">' +
      '<span class="lock">🔒</span>' +
      '<span class="grow"><span class="name">' + name + '</span><div class="state">غير متصل — ' + why + '</div></span>' +
      '<span class="switch-off" aria-hidden="true"></span>' +
    '</div>').join('');

  return '<div class="section-head"><h2>الإعدادات</h2><span class="sub">تعديل المطبخ والفريق والبيانات</span></div>' +
    '<div class="banner"><span>🔒</span><div><strong>الصلاحيات:</strong> المالك بس بيعدّل الإعدادات والفريق والأقسام. الفريق بيشوف ويحرّك شغله. العميل بيشوف مشروعه ومخرجاته بس. جرّب التبديل من قائمة «أنا» فوق.</div></div>' +
    '<div class="settings-grid">' +

      '<div class="card"><div class="section-head"><h2>المطبخ</h2></div>' +
        '<div class="field"><label for="company-name">اسم الشركة</label><input id="company-name" data-act="company-name" value="' + esc(st.companyName) + '"></div>' +
        '<div class="switch"><input type="checkbox" id="show-leads" data-act="show-leads"' + (st.showLeads ? ' checked' : '') + '><label for="show-leads">إظهار قسم العملاء المحتملين</label></div>' +
        '<div class="field" style="margin-top:10px"><label for="layout-2">توزيع الأقسام في 3D</label>' +
          '<select id="layout-2" data-act="layout">' + ['wide:صف واحد', 'compact:صفّين', 'circle:دايرة'].map((o) => {
            const [v, l] = o.split(':');
            return '<option value="' + v + '"' + (st.layout === v ? ' selected' : '') + '>' + l + '</option>';
          }).join('') + '</select></div>' +
        '<div class="row"><div class="field" style="flex:1"><label for="floor-color-2">أرضية</label><input type="color" id="floor-color-2" data-act="floor" value="' + esc(st.floorColor) + '"></div>' +
        '<div class="field" style="flex:1"><label for="wall-color-2">حوائط</label><input type="color" id="wall-color-2" data-act="wall" value="' + esc(st.wallColor) + '"></div></div>' +
      '</div>' +

      '<div class="card"><div class="section-head"><h2>الفريق</h2><button class="btn btn-sm btn-primary" data-act="new-person">+ شخص</button></div>' +
        (people || '<div class="empty">مفيش حد لسه.</div>') + '</div>' +

      '<div class="card"><div class="section-head"><h2>الأقسام</h2><button class="btn btn-sm btn-primary" data-act="new-dept">+ قسم</button></div>' +
        (depts || '<div class="empty">مفيش أقسام.</div>') + '</div>' +

      '<div class="card"><div class="section-head"><h2>المشاريع</h2><button class="btn btn-sm btn-primary" data-act="new-project">+ مشروع</button></div>' +
        (projects || '<div class="empty">مفيش مشاريع.</div>') + '</div>' +

      '<div class="card"><div class="section-head"><h2>التكاملات</h2><span class="sub">كلها معطّلة</span></div>' +
        integrations +
        '<p class="small muted" style="margin-top:10px">مفيش رسالة بتتبعت ولا بيانات بتتغير بره التطبيق. الربط بيحتاج موافقة صريحة منك الأول.</p>' +
      '</div>' +

      '<div class="card"><div class="section-head"><h2>البيانات</h2></div>' +
        '<p class="small muted">البيانات محفوظة في المتصفح على الجهاز ده (localStorage). مش بتتزامن بين الأجهزة، ومسح بيانات المتصفح بيمسحها.</p>' +
        '<div class="row" style="margin-top:8px">' +
          '<button class="btn btn-sm" data-act="export">تصدير نسخة (JSON)</button>' +
          '<button class="btn btn-sm" data-act="import">استيراد نسخة</button>' +
        '</div>' +
        '<div class="row" style="margin-top:8px">' +
          '<button class="btn btn-sm" data-act="remove-demo">احذف البيانات التجريبية</button>' +
          '<button class="btn btn-sm" data-act="restore-demo">رجّع التجريبي</button>' +
        '</div>' +
        '<div class="row" style="margin-top:8px"><button class="btn btn-sm btn-danger" data-act="reset-all">رجّع بيانات البداية</button></div>' +
      '</div>' +

    '</div>';
}

/* ---------------- المودالات ---------------- */

export function openPersonCard(id) {
  const state = S.get();
  const perm = S.permissionsFor(S.getUI());
  const p = S.person(id);
  if (!p) return;
  const av = S.availabilityOf(p.availability);
  const tasks = perm.mode === 'team' && p.id !== perm.actingPersonId ? [] : S.tasksOf(p.id);
  const open = tasks.filter((t) => t.status !== 'done');
  const kindCls = p.kind === 'real' ? 'badge badge-real' : p.kind === 'ai' ? 'badge badge-ai' : 'badge';
  const canEdit = perm.mode === 'owner';

  openModal(
    '<div class="modal-head">' +
      '<span class="avatar" style="width:40px;height:40px;flex:0 0 40px;font-size:15px;background:' + esc(colorFor(p)) + '">' + esc(initials(p.name)) + '</span>' +
      '<div><h3>' + esc(p.name) + '</h3><div class="small muted">' + esc(p.title || 'بدون مسمى') + '</div></div>' +
      '<button class="close" data-act="close-modal" aria-label="إغلاق">×</button>' +
    '</div>' +
    '<div class="row" style="margin-bottom:10px">' +
      '<span class="' + kindCls + '">' + S.kindLabel(p.kind) + '</span>' +
      (p.demo ? '<span class="badge">بيانات تجريبية</span>' : '') +
      '<span class="chip dot" style="color:' + av.color + '">' + av.label + '</span>' +
      (p.isOwner ? '<span class="chip">مالك</span>' : '') +
    '</div>' +
    '<dl class="kv">' +
      '<dt>الأدوار</dt><dd>' + ((p.roles || []).map((r) => esc(S.deptName(r))).join('، ') || '—') + '</dd>' +
      '<dt>آخر تحديث</dt><dd>' + esc(S.fmtDateTime(p.updatedAt)) + '</dd>' +
      '<dt>المهام المفتوحة</dt><dd>' + open.length + ' من ' + tasks.length + '</dd>' +
    '</dl>' +
    ((p.responsibilities || []).length
      ? '<p class="small muted" style="margin:6px 0 2px">المسؤوليات</p><ul class="small" style="margin:0;padding-inline-start:18px">' +
        p.responsibilities.map((r) => '<li>' + esc(r) + '</li>').join('') + '</ul>'
      : '') +
    '<p class="small muted" style="margin:12px 0 4px">المهام الحالية</p>' +
    (open.length
      ? open.map((t) => '<div class="task" data-act="open-task" data-id="' + t.id + '">' +
          '<div class="task-title">' + esc(t.title) + '</div>' +
          '<div class="task-meta"><span class="chip">' + S.statusLabel(t.status) + '</span>' +
          '<span class="chip">' + esc(S.fmtDate(t.due)) + '</span></div></div>').join('')
      : '<div class="empty" style="padding:14px;font-size:12.5px">مفيش مهام مفتوحة</div>') +
    '<p class="small muted" style="margin-top:8px">حالة التوفر بتتظبط يدوي — مفيش مصدر حقيقي للحالة لسه.</p>' +
    '<div class="modal-foot">' +
      (canEdit ? '<button class="btn btn-sm" data-act="edit-person" data-id="' + p.id + '">تعديل البيانات</button>' : '') +
      (canEdit ? '<button class="btn btn-sm btn-primary" data-act="assign-to" data-id="' + p.id + '">إسناد مهمة</button>' : '') +
      (canEdit ? '<button class="btn btn-sm" data-act="availability" data-id="' + p.id + '">تغيير حالة التوفر</button>' : '') +
    '</div>'
  );
}

export function openTaskModal(id) {
  const perm = S.permissionsFor(S.getUI());
  const t = S.get().tasks.find((x) => x.id === id);
  if (!t) return;
  const canEdit = perm.mode === 'owner';
  const canMove = S.can(perm, 'task.move', t);
  const canHandoff = S.can(perm, 'task.handoff', t);
  const owner = S.person(t.ownerId);

  const handoffs = (t.handoffs || []).slice().reverse().map((h) =>
    '<li><strong>' + esc(S.personName(h.fromId)) + '</strong> سلّم لـ <strong>' + esc(S.personName(h.toId)) + '</strong> (' + esc(S.deptName(h.toDept)) + ')' +
      '<div class="small muted">' + esc(h.delivered || 'من غير وصف') + (h.note ? ' — ' + esc(h.note) : '') + ' · ' + esc(S.fmtDateTime(h.at)) + '</div></li>').join('');

  openModal(
    '<div class="modal-head"><div><h3>' + esc(t.title) + '</h3><div class="small muted">' + esc(S.projectName(t.projectId)) + '</div></div>' +
      '<button class="close" data-act="close-modal" aria-label="إغلاق">×</button></div>' +
    '<div class="row" style="margin-bottom:8px">' +
      '<span class="chip">' + S.statusLabel(t.status) + '</span>' +
      '<span class="chip">' + esc(S.deptName(t.deptId)) + '</span>' +
      '<span class="chip">' + esc(S.fmtDate(t.due)) + '</span>' +
      (t.awaitingOwner ? '<span class="chip" style="color:#2C6E9B">ينتظر قرار المالك</span>' : '') +
      (t.demo ? '<span class="badge">تجريبي</span>' : '') +
    '</div>' +
    '<dl class="kv">' +
      '<dt>المسؤول</dt><dd>' + esc(owner ? owner.name : 'غير مسند') + '</dd>' +
      '<dt>المخرج المطلوب</dt><dd>' + esc(t.output || '—') + '</dd>' +
      (perm.canSeeMoney && t.amount ? '<dt>القيمة</dt><dd>' + t.amount + ' ' + esc(S.get().settings.currency) + '</dd>' : '') +
      '<dt>آخر تحديث</dt><dd>' + esc(S.fmtDateTime(t.updatedAt)) + '</dd>' +
    '</dl>' +
    '<p class="small muted" style="margin:10px 0 4px">سجل التسليم بين الأقسام</p>' +
    (handoffs ? '<ul class="timeline">' + handoffs + '</ul>' : '<div class="empty" style="padding:12px;font-size:12.5px">لسه ماتسلّمتش لأي قسم تاني</div>') +
    '<div class="modal-foot">' +
      (canMove ? S.STATUS.filter((s) => s.id !== t.status).map((s) =>
        '<button class="btn btn-sm" data-act="move" data-id="' + t.id + '" data-status="' + s.id + '">' + s.label + '</button>').join('') : '') +
      (canHandoff ? '<button class="btn btn-sm" data-act="handoff" data-id="' + t.id + '">تسليم لقسم تاني</button>' : '') +
      (canHandoff && !t.awaitingOwner ? '<button class="btn btn-sm" data-act="ask-owner" data-id="' + t.id + '">اطلب قرار المالك</button>' : '') +
      (canEdit && t.awaitingOwner ? '<button class="btn btn-sm" data-act="resolve-owner" data-id="' + t.id + '">تم القرار</button>' : '') +
      (canEdit ? '<button class="btn btn-sm" data-act="edit-task" data-id="' + t.id + '">تعديل</button>' : '') +
      (canEdit ? '<button class="btn btn-sm btn-danger" data-act="delete-task" data-id="' + t.id + '">حذف</button>' : '') +
    '</div>'
  );
}

export function openTaskForm(id, prefill) {
  const state = S.get();
  const t = id ? state.tasks.find((x) => x.id === id) : null;
  const v = t || Object.assign({ title: '', projectId: (state.projects[0] || {}).id, deptId: (state.departments[0] || {}).id, ownerId: '', due: S.todayISO(), status: 'new', output: '', awaitingOwner: false }, prefill || {});
  openModal(
    '<div class="modal-head"><h3>' + (t ? 'تعديل المهمة' : 'مهمة جديدة') + '</h3><button class="close" data-act="close-modal" aria-label="إغلاق">×</button></div>' +
    '<form data-form="task" data-id="' + (t ? t.id : '') + '">' +
      '<div class="field"><label for="f-title">عنوان المهمة *</label><input id="f-title" name="title" required value="' + esc(v.title) + '"></div>' +
      '<div class="row"><div class="field" style="flex:1"><label for="f-project">المشروع</label><select id="f-project" name="projectId">' +
        state.projects.map((p) => '<option value="' + p.id + '"' + (v.projectId === p.id ? ' selected' : '') + '>' + esc(p.name) + '</option>').join('') +
      '</select></div>' +
      '<div class="field" style="flex:1"><label for="f-dept">القسم</label><select id="f-dept" name="deptId">' +
        state.departments.map((d) => '<option value="' + d.id + '"' + (v.deptId === d.id ? ' selected' : '') + '>' + esc(d.name) + '</option>').join('') +
      '</select></div></div>' +
      '<div class="row"><div class="field" style="flex:1"><label for="f-owner">المسؤول عن التسليم (شخص واحد)</label><select id="f-owner" name="ownerId">' +
        '<option value="">— اختار —</option>' +
        state.people.map((p) => '<option value="' + p.id + '"' + (v.ownerId === p.id ? ' selected' : '') + '>' + esc(p.name) + '</option>').join('') +
      '</select></div>' +
      '<div class="field" style="flex:1"><label for="f-due">الموعد</label><input type="date" id="f-due" name="due" value="' + esc(v.due || '') + '"></div></div>' +
      '<div class="field"><label for="f-status">الحالة</label><select id="f-status" name="status">' +
        S.STATUS.map((s) => '<option value="' + s.id + '"' + (v.status === s.id ? ' selected' : '') + '>' + s.label + '</option>').join('') +
      '</select></div>' +
      '<div class="field"><label for="f-output">المخرج المطلوب</label><input id="f-output" name="output" value="' + esc(v.output || '') + '" placeholder="مثال: ملف، صورة، قرار…"></div>' +
      '<div class="field"><label for="f-amount">القيمة بالجنيه (تظهر للمالك بس)</label><input id="f-amount" name="amount" type="number" min="0" step="1" value="' + (v.amount || '') + '"></div>' +
      '<div class="switch"><input type="checkbox" id="f-await" name="awaitingOwner"' + (v.awaitingOwner ? ' checked' : '') + '><label for="f-await">محتاجة قرار المالك</label></div>' +
      '<div class="modal-foot"><button class="btn btn-primary" type="submit">حفظ</button><button class="btn" type="button" data-act="close-modal">إلغاء</button></div>' +
    '</form>'
  );
}

export function openPersonForm(id) {
  const state = S.get();
  const p = id ? S.person(id) : null;
  const v = p || { name: '', title: '', kind: 'real', roles: [], responsibilities: [], availability: 'available' };
  openModal(
    '<div class="modal-head"><h3>' + (p ? 'تعديل شخص' : 'شخص جديد') + '</h3><button class="close" data-act="close-modal" aria-label="إغلاق">×</button></div>' +
    '<form data-form="person" data-id="' + (p ? p.id : '') + '">' +
      '<div class="field"><label for="p-name">الاسم *</label><input id="p-name" name="name" required value="' + esc(v.name) + '"></div>' +
      '<div class="field"><label for="p-title">المسمى</label><input id="p-title" name="title" value="' + esc(v.title || '') + '"></div>' +
      '<div class="field"><label for="p-kind">النوع</label><select id="p-kind" name="kind">' +
        S.KINDS.map((k) => '<option value="' + k.id + '"' + (v.kind === k.id ? ' selected' : '') + '>' + k.label + '</option>').join('') +
      '</select></div>' +
      '<div class="field"><label for="p-roles">الأدوار (ممكن أكتر من دور)</label><select id="p-roles" name="roles" multiple size="' + Math.min(6, state.departments.length || 1) + '">' +
        state.departments.map((d) => '<option value="' + d.id + '"' + ((v.roles || []).includes(d.id) ? ' selected' : '') + '>' + esc(d.name) + '</option>').join('') +
      '</select></div>' +
      '<div class="field"><label for="p-resp">المسؤوليات (سطر لكل واحدة)</label><textarea id="p-resp" name="responsibilities">' + esc((v.responsibilities || []).join('\n')) + '</textarea></div>' +
      '<div class="field"><label for="p-av">حالة التوفر (يدوي)</label><select id="p-av" name="availability">' +
        S.AVAILABILITY.map((a) => '<option value="' + a.id + '"' + (v.availability === a.id ? ' selected' : '') + '>' + a.label + '</option>').join('') +
      '</select></div>' +
      '<div class="modal-foot"><button class="btn btn-primary" type="submit">حفظ</button><button class="btn" type="button" data-act="close-modal">إلغاء</button></div>' +
    '</form>'
  );
}

export function openDeptForm(id) {
  const d = id ? S.dept(id) : null;
  const v = d || { name: '', color: '#D9381E' };
  openModal(
    '<div class="modal-head"><h3>' + (d ? 'تعديل قسم' : 'قسم جديد') + '</h3><button class="close" data-act="close-modal" aria-label="إغلاق">×</button></div>' +
    '<form data-form="dept" data-id="' + (d ? d.id : '') + '">' +
      '<div class="field"><label for="d-name">اسم القسم *</label><input id="d-name" name="name" required value="' + esc(v.name) + '"></div>' +
      '<div class="field"><label for="d-color">اللون</label><input type="color" id="d-color" name="color" value="' + esc(v.color) + '"></div>' +
      '<div class="modal-foot"><button class="btn btn-primary" type="submit">حفظ</button><button class="btn" type="button" data-act="close-modal">إلغاء</button></div>' +
    '</form>'
  );
}

export function openProjectForm(id) {
  const p = id ? S.project(id) : null;
  openModal(
    '<div class="modal-head"><h3>' + (p ? 'تعديل مشروع' : 'مشروع جديد') + '</h3><button class="close" data-act="close-modal" aria-label="إغلاق">×</button></div>' +
    '<form data-form="project" data-id="' + (p ? p.id : '') + '">' +
      '<div class="field"><label for="pr-name">اسم المشروع *</label><input id="pr-name" name="name" required value="' + esc(p ? p.name : '') + '"></div>' +
      '<div class="modal-foot"><button class="btn btn-primary" type="submit">حفظ</button><button class="btn" type="button" data-act="close-modal">إلغاء</button></div>' +
    '</form>'
  );
}

export function openLeadForm(id) {
  const l = id ? S.get().leads.find((x) => x.id === id) : null;
  const v = l || { name: '', stage: S.LEAD_STAGES[0], lastContact: S.todayISO(), nextAction: '', nextAt: '' };
  openModal(
    '<div class="modal-head"><h3>' + (l ? 'تعديل عميل' : 'عميل محتمل جديد') + '</h3><button class="close" data-act="close-modal" aria-label="إغلاق">×</button></div>' +
    '<form data-form="lead" data-id="' + (l ? l.id : '') + '">' +
      '<div class="field"><label for="l-name">الاسم *</label><input id="l-name" name="name" required value="' + esc(v.name) + '"></div>' +
      '<div class="field"><label for="l-stage">المرحلة</label><select id="l-stage" name="stage">' +
        S.LEAD_STAGES.map((s) => '<option' + (v.stage === s ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></div>' +
      '<div class="row"><div class="field" style="flex:1"><label for="l-last">آخر تواصل</label><input type="date" id="l-last" name="lastContact" value="' + esc(v.lastContact || '') + '"></div>' +
      '<div class="field" style="flex:1"><label for="l-next">موعد الإجراء التالي</label><input type="date" id="l-next" name="nextAt" value="' + esc(v.nextAt || '') + '"></div></div>' +
      '<div class="field"><label for="l-action">الإجراء التالي</label><input id="l-action" name="nextAction" value="' + esc(v.nextAction || '') + '"></div>' +
      '<div class="modal-foot"><button class="btn btn-primary" type="submit">حفظ</button>' +
        (l ? '<button class="btn btn-danger" type="button" data-act="delete-lead" data-id="' + l.id + '">حذف</button>' : '') +
        '<button class="btn" type="button" data-act="close-modal">إلغاء</button></div>' +
    '</form>'
  );
}

export function personOptions(state, deptId) {
  const inDept = state.people.filter((p) => (p.roles || []).includes(deptId));
  const list = inDept.length ? inDept : state.people;
  return list.map((p) => '<option value="' + p.id + '">' + esc(p.name) + ' — ' + esc(p.title || '') + '</option>').join('');
}

export function openHandoffForm(id) {
  const state = S.get();
  const t = state.tasks.find((x) => x.id === id);
  if (!t) return;
  const targets = state.departments.filter((d) => d.id !== t.deptId);
  if (!targets.length) { toast('محتاج قسم تاني الأول'); return; }
  openModal(
    '<div class="modal-head"><h3>تسليم: ' + esc(t.title) + '</h3><button class="close" data-act="close-modal" aria-label="إغلاق">×</button></div>' +
    '<form data-form="handoff" data-id="' + t.id + '">' +
      '<p class="small muted">هنحفظ مين سلّم، إيه اللي اتسلّم، ومين عليه الخطوة الجاية.</p>' +
      '<div class="field"><label for="h-dept">القسم المستلم</label><select id="h-dept" name="toDeptId" data-act="handoff-dept">' +
        targets.map((d) => '<option value="' + d.id + '">' + esc(d.name) + '</option>').join('') + '</select></div>' +
      '<div class="field"><label for="h-person">مين عليه الخطوة الجاية</label><select id="h-person" name="toPersonId" data-act="handoff-person">' +
        personOptions(state, targets[0].id) + '</select></div>' +
      '<div class="field"><label for="h-delivered">إيه اللي اتسلّم *</label><input id="h-delivered" name="delivered" required placeholder="مثال: ملف الأسعار النهائي"></div>' +
      '<div class="field"><label for="h-note">ملاحظة</label><textarea id="h-note" name="note"></textarea></div>' +
      '<div class="modal-foot"><button class="btn btn-primary" type="submit">سلّم</button><button class="btn" type="button" data-act="close-modal">إلغاء</button></div>' +
    '</form>'
  );
}

/* ---------------- الرسم الكامل ---------------- */

export function renderView() {
  const ui = S.getUI();
  const perm = S.permissionsFor(ui);
  const items = navFor(perm, S.get());
  const view = items.some((n) => n.id === ui.view) ? ui.view : items[0].id;
  if (view !== ui.view) { ui.view = view; }

  document.querySelectorAll('.view').forEach((sec) => {
    sec.classList.toggle('active', sec.dataset.view === view);
  });
  renderTabs();
  renderModeSelect();
  renderSaveState();

  if (view === 'map') document.getElementById('view-map').innerHTML = renderMap();
  if (view === 'tasks') document.getElementById('view-tasks').innerHTML = renderTasks();
  if (view === 'today') document.getElementById('view-today').innerHTML = renderToday();
  if (view === 'leads') document.getElementById('view-leads').innerHTML = renderLeads();
  if (view === 'settings') document.getElementById('view-settings').innerHTML = renderSettings();
  if (view === 'office') renderOfficeSide();
  document.getElementById('brand-sub').textContent = S.get().settings.companyName + ' · أكل بيتي إسكندري';
  const intro = document.getElementById('intro-banner');
  if (intro) {
    const hidden = localStorage.getItem('alhella.office.intro.v1') === '1';
    intro.style.display = hidden || perm.mode === 'client' ? 'none' : 'flex';
  }
}

export function currentView() { return S.getUI().view; }
