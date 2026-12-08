/* بيانات التطبيق: الحالة، الحفظ الفعلي في المتصفح، والبيانات التجريبية. */

const DATA_KEY = 'alhella.kitchen.data.v2';
const UI_KEY = 'alhella.office.ui.v1';

export const STATUS = [
  { id: 'new', label: 'جديدة' },
  { id: 'in_progress', label: 'قيد التنفيذ' },
  { id: 'review', label: 'بانتظار المراجعة' },
  { id: 'done', label: 'مكتملة' },
];

export const AVAILABILITY = [
  { id: 'available', label: 'متاح', color: '#1f8a52' },
  { id: 'busy', label: 'مشغول', color: '#c47a00' },
  { id: 'away', label: 'بعيد شوية', color: '#8a6d3b' },
  { id: 'offline', label: 'غير متصل', color: '#9aa0a6' },
];

export const KINDS = [
  { id: 'real', label: 'موظف حقيقي' },
  { id: 'demo', label: 'شخصية عرض' },
  { id: 'ai', label: 'مساعد AI' },
];

export const LEAD_STAGES = ['تواصل أولي', 'عرض سعر', 'متابعة', 'اتفقنا', 'متردد', 'مقفول'];

export const statusLabel = (id) => (STATUS.find((s) => s.id === id) || {}).label || id;
export const statusIndex = (id) => Math.max(0, STATUS.findIndex((s) => s.id === id));
export const availabilityOf = (id) => AVAILABILITY.find((a) => a.id === id) || AVAILABILITY[0];
export const kindLabel = (id) => (KINDS.find((k) => k.id === id) || {}).label || id;

export const uid = (prefix) => prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export const todayISO = () => {
  const d = new Date();
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
};

export const addDays = (iso, n) => {
  const d = iso ? new Date(iso + 'T12:00:00') : new Date();
  d.setDate(d.getDate() + n);
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
};

export const fmtDate = (iso) => {
  if (!iso) return 'بدون موعد';
  const d = new Date(iso + 'T12:00:00');
  if (isNaN(d)) return iso;
  return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long' }).format(d);
};

export const fmtDateTime = (ts) => {
  if (!ts) return '';
  const d = new Date(ts);
  if (isNaN(d)) return '';
  return new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
    day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit',
  }).format(d);
};

/* ---------- البيانات التجريبية ---------- */

export function demoData() {
  const t = todayISO();
  const now = Date.now();
  return {
    version: 3,
    settings: {
      companyName: 'ع الحلة',
      showLeads: false,
      floorColor: '#e6ded2',
      wallColor: '#f4ece0',
      layout: 'compact',
      currency: 'ج.م',
    },
    departments: [
      { id: 'd_orders', name: 'استقبال الأوردرات', kind: 'orders', color: '#D9381E', demo: false },
      { id: 'd_prep', name: 'تنضيف وغسيل الخضار', kind: 'prep', color: '#7A4FA3', demo: false },
      { id: 'd_mahshi', name: 'المحشي', kind: 'mahshi', color: '#2F7D5D', demo: false },
      { id: 'd_tawagen', name: 'الطواجن والصواني', kind: 'tawagen', color: '#C0642A', demo: false },
      { id: 'd_freezer', name: 'الفريزر والتغليف', kind: 'freezer', color: '#2C6E9B', demo: false },
      { id: 'd_delivery', name: 'التوصيل', kind: 'delivery', color: '#E08A00', demo: false },
    ],
    people: [
      {
        id: 'p_owner', name: 'أحمد', title: 'المالك', kind: 'real', isOwner: true,
        roles: ['d_orders'], availability: 'available', demo: true,
        responsibilities: ['الأسعار والعروض', 'قرارات الشغل والحسابات'],
        updatedAt: now,
      },
      {
        id: 'p_amhamza', name: 'أم يوسف', title: 'مسؤولة المطبخ', kind: 'real',
        roles: ['d_mahshi', 'd_prep'], availability: 'available', demo: true,
        responsibilities: ['متابعة المحشي والتنضيف', 'تسليم الشغل للتغليف والتوصيل'],
        updatedAt: now,
      },
      {
        id: 'p_ommohamed', name: 'هدى', title: 'مطبخ', kind: 'real',
        roles: ['d_tawagen'], availability: 'busy', demo: true,
        responsibilities: ['الطواجن والصواني', 'الصلصة والأصناف الجديدة'],
        updatedAt: now,
      },
      {
        id: 'p_omadam', name: 'نادية', title: 'مطبخ', kind: 'real',
        roles: ['d_freezer'], availability: 'available', demo: true,
        responsibilities: ['الفريزر والتغليف', 'تجهيز أكياس الأوردرات'],
        updatedAt: now,
      },
      {
        id: 'p_judy', name: 'رانيا', title: 'مطبخ', kind: 'real',
        roles: ['d_prep'], availability: 'busy', demo: true,
        responsibilities: ['غسيل وتقطيع الخضار', 'تجهيز ورق العنب والكوسة'],
        updatedAt: now,
      },
      {
        id: 'p_maha', name: 'شيماء', title: 'مطبخ', kind: 'real',
        roles: ['d_mahshi', 'd_freezer'], availability: 'away', demo: true,
        responsibilities: ['مساعدة المحشي', 'التغليف وقت الحضور'],
        updatedAt: now,
      },
    ],
    projects: [
      { id: 'pr_orders', name: 'أوردرات اليوم', demo: true },
      { id: 'pr_offers', name: 'عروض الأسبوع', demo: true },
      { id: 'pr_new', name: 'أصناف جديدة', demo: true },
    ],
    tasks: [
      {
        id: 't_orders_demo1', title: 'أوردر تجريبي (سموحة) للتوصيل النهاردة', projectId: 'pr_orders',
        deptId: 'd_orders', ownerId: 'p_amhamza', due: t, status: 'in_progress',
        output: '٥ أكياس صلصة متسبكة ٤٠٠ جم · ٥ أكياس صلصة بالريحان ٤٠٠ جم · ١ كيلو كوسة مقورة · ½ كيلو باذنجان مقور · ¼ كيلو فلفل مقور · ½ كيلو ورق عنب · طبق خضرة محشي',
        awaitingOwner: false, demo: true, amount: null,
        createdAt: now - 7200000, updatedAt: now - 1800000,
        handoffs: [
          { at: now - 7200000, fromId: 'p_owner', toId: 'p_amhamza', fromDept: 'd_orders', toDept: 'd_mahshi', note: 'الورقة اتسلمت للمحشي', delivered: 'ورقة الأوردر' },
          { at: now - 3600000, fromId: 'p_amhamza', toId: 'p_omadam', fromDept: 'd_mahshi', toDept: 'd_freezer', note: 'المحشي خلص رايح للتغليف', delivered: '٧ أطباق' },
        ],
      },
      {
        id: 't_offer_mahshi', title: 'عرض المحشي (خميس وسبت): الكيلو ١٠٠ جنيه — ٣ كيلو ع التسوية ٣٥٠', projectId: 'pr_offers',
        deptId: 'd_mahshi', ownerId: 'p_amhamza', due: t, status: 'review',
        output: '٣ كيلو محشي متغلفين', awaitingOwner: true, demo: true, amount: 350,
        createdAt: now - 86400000 * 2, updatedAt: now - 5400000,
        handoffs: [{ at: now - 86400000 * 2, fromId: 'p_owner', toId: 'p_amhamza', fromDept: 'd_orders', toDept: 'd_mahshi', note: 'العرض بتاع الخميس والسبت', delivered: 'ورقة العرض' }],
      },
      {
        id: 't_offer_freezer', title: 'عرض الفريزر: ٤ أكياس × ٤٠٠ جم بـ١٠٠ جنيه', projectId: 'pr_offers',
        deptId: 'd_freezer', ownerId: 'p_omadam', due: addDays(t, 1), status: 'new',
        output: '٤ أكياس متغلفة', awaitingOwner: false, demo: true, amount: 100,
        createdAt: now - 7200000, updatedAt: now - 7200000, handoffs: [],
      },
      {
        id: 't_basil', title: 'صنف جديد: صلصة بالريحان ٤٥ جنيه / كيس ٤٠٠ جم — تجهيز أول كمية', projectId: 'pr_new',
        deptId: 'd_tawagen', ownerId: 'p_ommohamed', due: t, status: 'in_progress',
        output: 'أول كمية صلصة بالريحان متغلفة', awaitingOwner: false, demo: true, amount: 45,
        createdAt: now - 10800000, updatedAt: now - 2400000, handoffs: [],
      },
      {
        id: 't_veg_prep', title: 'تنضيف وتقطيع خضار المحشي', projectId: 'pr_orders',
        deptId: 'd_prep', ownerId: 'p_judy', due: addDays(t, -1), status: 'in_progress',
        output: 'كوسة وباذنجان وفلفل مقور + ورق عنب مغسول', awaitingOwner: false, demo: true, amount: null,
        createdAt: now - 86400000 * 2, updatedAt: now - 86400000, handoffs: [],
      },
      {
        id: 't_tomorrow', title: 'تجهيز أوردرات بكرة + نسخة المطبخ ونسخة المندوب', projectId: 'pr_orders',
        deptId: 'd_orders', ownerId: 'p_amhamza', due: addDays(t, 1), status: 'new',
        output: 'ورقتين: نسخة المطبخ ونسخة المندوب', awaitingOwner: false, demo: true, amount: null,
        createdAt: now - 3600000, updatedAt: now - 3600000, handoffs: [],
      },
      {
        id: 't_etam', title: 'وجبة إطعام ٩٠ جنيه', projectId: 'pr_orders',
        deptId: 'd_tawagen', ownerId: 'p_ommohamed', due: t, status: 'new',
        output: 'وجبة إطعام جاهزة للتسليم', awaitingOwner: false, demo: true, amount: 90,
        createdAt: now - 1800000, updatedAt: now - 1800000, handoffs: [],
      },
    ],
    leads: [],
    savedAt: null,
  };
}

/* ---------- التحميل والحفظ ---------- */

let state = null;
let ui = null;
let listeners = [];
let storageOk = true;

function readJSON(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    storageOk = false;
    return null;
  }
}

export function init() {
  const saved = readJSON(DATA_KEY);
  state = saved && Array.isArray(saved.people) ? migrate(saved) : demoData();
  ui = readJSON(UI_KEY) || { mode: 'owner', actingPersonId: null, clientProjectId: null, view: 'office', filters: { dept: '', person: '', project: '' } };
  if (!ui.filters) ui.filters = { dept: '', person: '', project: '' };
  if (state.savedAt === null) persist();
  return state;
}

function migrate(s) {
  s.settings = Object.assign({ companyName: 'ع الحلة', showLeads: false, floorColor: '#e6ded2', wallColor: '#f4ece0', layout: 'compact', currency: 'ج.م' }, s.settings || {});
  s.departments = s.departments || [];
  s.people = s.people || [];
  s.projects = s.projects || [];
  s.tasks = (s.tasks || []).map((t) => Object.assign({ handoffs: [], awaitingOwner: false }, t));
  s.leads = s.leads || [];
  return s;
}

export const get = () => state;
export const getUI = () => ui;

export function persist() {
  if (!state) return;
  state.savedAt = Date.now();
  try {
    localStorage.setItem(DATA_KEY, JSON.stringify(state));
    storageOk = true;
  } catch (e) {
    storageOk = false;
  }
  try { localStorage.setItem(UI_KEY, JSON.stringify(ui)); } catch (e) { /* تجاهل */ }
}

export const storageAvailable = () => storageOk;

export function subscribe(fn) {
  listeners.push(fn);
  return () => { listeners = listeners.filter((l) => l !== fn); };
}

export function commit(mutator) {
  const result = mutator(state, ui);
  persist();
  listeners.forEach((fn) => fn(state, ui));
  return result;
}

export function setUI(patch) {
  Object.assign(ui, patch);
  persist();
  listeners.forEach((fn) => fn(state, ui));
}

/* ---------- قراءات مساعدة ---------- */

export const dept = (id) => state.departments.find((d) => d.id === id);
export const person = (id) => state.people.find((p) => p.id === id);
export const project = (id) => state.projects.find((p) => p.id === id);
export const personName = (id) => (person(id) || {}).name || 'غير مسند';
export const deptName = (id) => (dept(id) || {}).name || 'بدون قسم';
export const projectName = (id) => (project(id) || {}).name || 'بدون مشروع';
export const homeDept = (p) => (p && p.roles && p.roles.length ? p.roles[0] : (state.departments[0] || {}).id);

export function tasksOf(personId) {
  return state.tasks.filter((t) => t.ownerId === personId);
}

export function openTasksOf(personId) {
  return tasksOf(personId).filter((t) => t.status !== 'done');
}

export function can(permissions, action, task) {
  if (permissions.mode === 'owner') return true;
  if (permissions.mode === 'client') return false;
  // فريق: يشوف ويحرّك شغله هو بس
  if (action === 'task.move' || action === 'task.handoff' || action === 'task.askOwner') {
    return !!task && task.ownerId === permissions.actingPersonId;
  }
  return false;
}

export function permissionsFor(u) {
  if (u.mode === 'owner') {
    return { mode: 'owner', actingPersonId: 'p_owner', full: true, canSeeMoney: true };
  }
  if (u.mode === 'client') {
    return { mode: 'client', clientProjectId: u.clientProjectId || (state.projects[0] || {}).id, full: false, canSeeMoney: false };
  }
  return { mode: 'team', actingPersonId: u.actingPersonId || (state.people.find((p) => p.kind === 'real' && !p.isOwner) || state.people[1] || {}).id, full: false, canSeeMoney: false };
}

export function visibleTasks(perm) {
  if (perm.mode === 'owner') return state.tasks.slice();
  if (perm.mode === 'client') return state.tasks.filter((t) => t.projectId === perm.clientProjectId);
  return state.tasks.filter((t) => t.ownerId === perm.actingPersonId);
}

export function dayBuckets(tasks) {
  const t = todayISO();
  const open = tasks.filter((x) => x.status !== 'done');
  return {
    overdue: open.filter((x) => x.due && x.due < t),
    dueToday: open.filter((x) => x.due === t),
    awaitingOwner: tasks.filter((x) => x.awaitingOwner && x.status !== 'done'),
    noDue: open.filter((x) => !x.due),
  };
}

/* ---------- عمليات ---------- */

export function saveTask(rawPayload) {
  const payload = Object.assign({}, rawPayload);
  if (!payload.id) delete payload.id;
  return commit((s) => {
    if (payload.id) {
      const t = s.tasks.find((x) => x.id === payload.id);
      if (!t) return null;
      Object.assign(t, payload, { updatedAt: Date.now() });
      return t;
    }
    const t = Object.assign({
      id: uid('t'), status: 'new', awaitingOwner: false, handoffs: [],
      createdAt: Date.now(), updatedAt: Date.now(), demo: false,
    }, payload);
    s.tasks.push(t);
    return t;
  });
}

export function moveTask(taskId, status) {
  return commit((s) => {
    const t = s.tasks.find((x) => x.id === taskId);
    if (!t) return null;
    t.status = status;
    t.updatedAt = Date.now();
    if (status === 'done') t.awaitingOwner = false;
    return t;
  });
}

export function handoffTask(taskId, { toDeptId, toPersonId, note, delivered }) {
  return commit((s) => {
    const t = s.tasks.find((x) => x.id === taskId);
    if (!t) return null;
    t.handoffs = t.handoffs || [];
    t.handoffs.push({
      at: Date.now(),
      fromId: t.ownerId,
      toId: toPersonId,
      fromDept: t.deptId,
      toDept: toDeptId,
      note: note || '',
      delivered: delivered || '',
    });
    t.deptId = toDeptId;
    t.ownerId = toPersonId;
    t.updatedAt = Date.now();
    return t;
  });
}

export function setAwaitingOwner(taskId, value) {
  return commit((s) => {
    const t = s.tasks.find((x) => x.id === taskId);
    if (!t) return null;
    t.awaitingOwner = !!value;
    t.updatedAt = Date.now();
    return t;
  });
}

export function deleteTask(taskId) {
  return commit((s) => { s.tasks = s.tasks.filter((t) => t.id !== taskId); });
}

export function savePerson(rawPayload) {
  const payload = Object.assign({}, rawPayload);
  if (!payload.id) delete payload.id;
  return commit((s) => {
    if (payload.id) {
      const p = s.people.find((x) => x.id === payload.id);
      if (!p) return null;
      Object.assign(p, payload, { updatedAt: Date.now() });
      return p;
    }
    const p = Object.assign({
      id: uid('p'), kind: 'real', availability: 'available', roles: [], responsibilities: [],
      demo: false, updatedAt: Date.now(),
    }, payload);
    s.people.push(p);
    return p;
  });
}

export function deletePerson(id) {
  return commit((s) => {
    s.people = s.people.filter((p) => p.id !== id);
    s.tasks.forEach((t) => { if (t.ownerId === id) t.ownerId = ''; });
  });
}

export function saveDept(rawPayload) {
  const payload = Object.assign({}, rawPayload);
  if (!payload.id) delete payload.id;
  return commit((s) => {
    if (payload.id) {
      const d = s.departments.find((x) => x.id === payload.id);
      if (!d) return null;
      Object.assign(d, payload);
      return d;
    }
    const d = Object.assign({ id: uid('d'), color: '#D9381E', demo: false }, payload);
    s.departments.push(d);
    return d;
  });
}

export function deleteDept(id) {
  return commit((s) => {
    s.departments = s.departments.filter((d) => d.id !== id);
    s.people.forEach((p) => { p.roles = (p.roles || []).filter((r) => r !== id); });
    s.tasks.forEach((t) => { if (t.deptId === id) t.deptId = ''; });
  });
}

export function saveLead(rawPayload) {
  const payload = Object.assign({}, rawPayload);
  if (!payload.id) delete payload.id;
  return commit((s) => {
    if (payload.id) {
      const l = s.leads.find((x) => x.id === payload.id);
      if (!l) return null;
      Object.assign(l, payload);
      return l;
    }
    const l = Object.assign({ id: uid('l'), stage: LEAD_STAGES[0], demo: false }, payload);
    s.leads.push(l);
    return l;
  });
}

export function deleteLead(id) {
  return commit((s) => { s.leads = s.leads.filter((l) => l.id !== id); });
}

export function updateSettings(patch) {
  return commit((s) => { Object.assign(s.settings, patch); });
}

export function removeDemoData() {
  return commit((s) => {
    const demoPeople = s.people.filter((p) => p.demo).map((p) => p.id);
    s.people = s.people.filter((p) => !p.demo);
    s.departments = s.departments.filter((d) => !d.demo);
    s.projects = s.projects.filter((p) => !p.demo);
    s.tasks = s.tasks.filter((t) => !t.demo);
    s.leads = s.leads.filter((l) => !l.demo);
    s.tasks.forEach((t) => { if (demoPeople.includes(t.ownerId)) t.ownerId = ''; });
  });
}

export function restoreDemoData() {
  return commit((s) => {
    const fresh = demoData();
    const keepPeople = s.people.filter((p) => !p.demo);
    const keepDepts = s.departments.filter((d) => !d.demo);
    const keepProjects = s.projects.filter((p) => !p.demo);
    const keepTasks = s.tasks.filter((t) => !t.demo);
    const keepLeads = s.leads.filter((l) => !l.demo);
    s.departments = keepDepts.concat(fresh.departments.filter((d) => !keepDepts.some((k) => k.id === d.id)));
    s.people = keepPeople.concat(fresh.people.filter((p) => !p.isOwner));
    s.projects = keepProjects.concat(fresh.projects);
    s.tasks = keepTasks.concat(fresh.tasks);
    s.leads = keepLeads.concat(fresh.leads);
  });
}

export function exportJSON() {
  return JSON.stringify(state, null, 2);
}

export function importJSON(text) {
  const parsed = JSON.parse(text);
  if (!parsed || !Array.isArray(parsed.people) || !Array.isArray(parsed.tasks)) {
    throw new Error('الملف مش بصيغة التطبيق');
  }
  return commit((s) => {
    const next = migrate(parsed);
    Object.keys(s).forEach((k) => { delete s[k]; });
    Object.assign(s, next);
  });
}

export function resetAll() {
  return commit((s) => {
    const fresh = demoData();
    Object.keys(s).forEach((k) => { delete s[k]; });
    Object.assign(s, fresh);
  });
}

export function moneySummary(tasks) {
  const open = tasks.filter((t) => t.status !== 'done' && typeof t.amount === 'number' && t.amount > 0);
  return { count: open.length, total: open.reduce((a, t) => a + t.amount, 0) };
}

export const counts = () => {
  const t = state.tasks;
  return {
    people: state.people.length,
    depts: state.departments.length,
    tasks: t.length,
    done: t.filter((x) => x.status === 'done').length,
  };
};
