/* تشغيل التطبيق: الربط بين البيانات والواجهة والمطبخ ثلاثي الأبعاد. */

import * as S from './store.js';
import * as UI from './ui.js';

let office = null;
let officeTried = false;
let dragId = null;
let justDragged = false;

const availColor = () => {
  const map = {};
  S.AVAILABILITY.forEach((a) => { map[a.id] = a.color; });
  return map;
};

function refresh() {
  UI.renderView();
  if (office) office.update(S.get(), { availColor: availColor() });
}

async function initOffice() {
  if (office || officeTried) return;
  officeTried = true;
  const stage = document.getElementById('stage');
  const loading = document.getElementById('stage-loading');
  try {
    const mod = await import('./office3d.js');
    office = mod.createOffice(stage, {
      onPickPerson: (id, deptId) => {
        if (id) UI.openPersonCard(id);
        else if (deptId) focusDept(deptId);
      },
      onPickBoard: () => S.setUI({ view: 'tasks' }),
    });
    if (!office) throw new Error('no-webgl');
    if (loading) loading.remove();
    const hud = document.createElement('div');
    hud.className = 'stage-hud';
    hud.innerHTML =
      '<button class="btn btn-sm" data-act="cam-reset">إعادة الزاوية</button>' +
      '<button class="btn btn-sm" data-act="nav" data-view="map">النسخة 2D</button>';
    stage.appendChild(hud);
    const goto = document.createElement('select');
    goto.className = 'btn btn-sm';
    goto.setAttribute('aria-label', 'روح لركن');
    goto.innerHTML = '<option value="">روح لركن…</option>' +
      S.get().departments.map((d) => '<option value="' + d.id + '">' + d.name + '</option>').join('');
    goto.addEventListener('change', () => {
      if (goto.value) focusDept(goto.value);
      goto.value = '';
    });
    hud.insertBefore(goto, hud.firstChild);

    const tip = document.createElement('div');
    tip.className = 'stage-tip';
    tip.textContent = 'اسحب للفّ · قرّب بالعجلة · اضغط على شخص · دبل كليك على ركن تروحه';
    stage.appendChild(tip);
    office.update(S.get(), { availColor: availColor() });
  } catch (e) {
    if (loading) loading.textContent = 'المتصفح ده مش قادر يعرض 3D — بنستخدم اللوحة 2D.';
    const fallback = document.createElement('div');
    fallback.className = 'stage-hud';
    fallback.innerHTML = '<button class="btn btn-sm btn-primary" data-act="nav" data-view="map">افتح اللوحة 2D</button>';
    stage.appendChild(fallback);
    S.setUI({ view: 'map' });
  }
}

function focusDept(deptId) {
  if (office) office.focusDept(deptId, S.get());
  const d = S.dept(deptId);
  if (d) UI.toast('القسم: ' + d.name);
}

/* ---------------- الأحداث ---------------- */

function bind() {
  document.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;
    const id = el.dataset.id;

    if (act === 'modal-back') { if (ev.target === el) UI.closeModal(); return; }

    switch (act) {
      case 'close-modal': UI.closeModal(); break;
      case 'nav': S.setUI({ view: el.dataset.view }); break;
      case 'open-person': UI.openPersonCard(id); break;
      case 'open-task': if (justDragged) { justDragged = false; break; } UI.openTaskModal(id); break;
      case 'new-task': UI.openTaskForm(null); break;
      case 'edit-task': UI.openTaskForm(id); break;
      case 'assign-to': UI.openTaskForm(null, { ownerId: id }); break;
      case 'move': {
        S.moveTask(id, el.dataset.status);
        UI.toast('اتنقلت إلى: ' + S.statusLabel(el.dataset.status));
        UI.closeModal();
        break;
      }
      case 'handoff': UI.openHandoffForm(id); break;
      case 'ask-owner': S.setAwaitingOwner(id, true); UI.toast('طلب قرار المالك اتسجل'); UI.closeModal(); break;
      case 'resolve-owner': S.setAwaitingOwner(id, false); UI.toast('تم القرار'); UI.closeModal(); break;
      case 'delete-task': {
        if (confirm('تحذف المهمة دي؟')) { S.deleteTask(id); UI.closeModal(); UI.toast('اتحذفت'); }
        break;
      }
      case 'new-person': UI.openPersonForm(null); break;
      case 'edit-person': UI.openPersonForm(id); break;
      case 'delete-person': {
        if (confirm('تحذف الشخص ده من المطبخ؟')) { S.deletePerson(id); UI.closeModal(); UI.toast('اتحذف'); }
        break;
      }
      case 'availability': openAvailability(id); break;
      case 'new-dept': UI.openDeptForm(null); break;
      case 'edit-dept': UI.openDeptForm(id); break;
      case 'delete-dept': {
        if (confirm('تحذف القسم ده؟')) { S.deleteDept(id); UI.toast('اتحذف'); }
        break;
      }
      case 'new-project': UI.openProjectForm(null); break;
      case 'edit-project': UI.openProjectForm(id); break;
      case 'delete-project': {
        if (confirm('تحذف المشروع ده؟')) { S.commit((s) => { s.projects = s.projects.filter((p) => p.id !== id); }); UI.toast('اتحذف'); }
        break;
      }
      case 'new-lead': UI.openLeadForm(null); break;
      case 'edit-lead': UI.openLeadForm(id); break;
      case 'delete-lead': {
        if (confirm('تحذف العميل ده؟')) { S.deleteLead(id); UI.closeModal(); UI.toast('اتحذف'); }
        break;
      }
      case 'clear-filters': S.setUI({ filters: { dept: '', person: '', project: '' } }); break;
      case 'focus-dept': focusDept(id); break;
      case 'cam-reset': if (office) office.resetCamera(); break;
      case 'poster-4k': {
        const perm = S.permissionsFor(S.getUI());
        import('./poster.js')
          .then((m) => m.downloadPoster(S.get(), perm))
          .then((r) => UI.toast('اتنزلت صورة ' + r.width + '×' + r.height))
          .catch(() => UI.toast('مش قدرنا نعمل الصورة'));
        break;
      }
      case 'dismiss-intro': localStorage.setItem('alhella.office.intro.v1', '1'); UI.renderView(); break;
      case 'export': exportData(); break;
      case 'import': importData(); break;
      case 'remove-demo': {
        if (confirm('هتحذف كل البيانات التجريبية وتسيب اللي انت ضفته؟')) { S.removeDemoData(); UI.toast('البيانات التجريبية اتحذفت'); }
        break;
      }
      case 'restore-demo': S.restoreDemoData(); UI.toast('رجّعنا البيانات التجريبية'); break;
      case 'reset-all': {
        if (confirm('هترجع بيانات البداية وتتمسح أي تعديلات انت عملتها. متأكد؟')) { S.resetAll(); UI.toast('رجعت بيانات البداية'); }
        break;
      }
      default: break;
    }
  });

  document.addEventListener('change', (ev) => {
    const el = ev.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;
    if (act === 'filter') {
      const f = Object.assign({}, S.getUI().filters);
      f[el.dataset.key] = el.value;
      S.setUI({ filters: f });
    }
    if (act === 'layout') S.updateSettings({ layout: el.value });
    if (act === 'floor') S.updateSettings({ floorColor: el.value });
    if (act === 'wall') S.updateSettings({ wallColor: el.value });
    if (act === 'show-leads') S.updateSettings({ showLeads: el.checked });
    if (act === 'handoff-dept') {
      const personSel = document.getElementById('h-person');
      if (personSel) personSel.innerHTML = UI.personOptions(S.get(), el.value);
    }
  });

  document.addEventListener('input', (ev) => {
    const el = ev.target.closest('[data-act]');
    if (!el) return;
    if (el.dataset.act === 'company-name') S.updateSettings({ companyName: el.value });
    if (el.dataset.act === 'floor') S.updateSettings({ floorColor: el.value });
    if (el.dataset.act === 'wall') S.updateSettings({ wallColor: el.value });
  });

  const modeSel = document.getElementById('mode-select');
  modeSel.addEventListener('change', () => {
    const v = modeSel.value;
    if (v === 'owner') S.setUI({ mode: 'owner' });
    else if (v.startsWith('team:')) S.setUI({ mode: 'team', actingPersonId: v.slice(5) });
    else if (v.startsWith('client:')) S.setUI({ mode: 'client', clientProjectId: v.slice(7) });
  });

  document.addEventListener('submit', (ev) => {
    const form = ev.target.closest('[data-form]');
    if (!form) return;
    ev.preventDefault();
    const data = new FormData(form);
    const kind = form.dataset.form;
    const id = form.dataset.id || '';

    if (kind === 'task') {
      const payload = {
        id: id || undefined,
        title: String(data.get('title') || '').trim(),
        projectId: data.get('projectId'),
        deptId: data.get('deptId'),
        ownerId: data.get('ownerId') || '',
        due: data.get('due') || '',
        status: data.get('status') || 'new',
        output: String(data.get('output') || '').trim(),
        awaitingOwner: data.get('awaitingOwner') === 'on',
        amount: data.get('amount') ? Number(data.get('amount')) : null,
      };
      if (!payload.title) { UI.toast('العنوان مطلوب'); return; }
      S.saveTask(payload);
      UI.closeModal();
      UI.toast(id ? 'اتحفظت' : 'المهمة اتضافت');
    }

    if (kind === 'person') {
      const roles = Array.from(form.querySelector('#p-roles').selectedOptions).map((o) => o.value);
      const payload = {
        id: id || undefined,
        name: String(data.get('name') || '').trim(),
        title: String(data.get('title') || '').trim(),
        kind: data.get('kind') || 'real',
        roles,
        responsibilities: String(data.get('responsibilities') || '').split('\n').map((s) => s.trim()).filter(Boolean),
        availability: data.get('availability') || 'available',
      };
      if (!payload.name) { UI.toast('الاسم مطلوب'); return; }
      S.savePerson(payload);
      UI.closeModal();
      UI.toast(id ? 'اتحفظ' : 'الشخص اتضاف');
    }

    if (kind === 'dept') {
      const name = String(data.get('name') || '').trim();
      if (!name) { UI.toast('اسم القسم مطلوب'); return; }
      S.saveDept({ id: id || undefined, name, color: data.get('color') || '#D9381E' });
      UI.closeModal();
      UI.toast('اتحفظ');
    }

    if (kind === 'project') {
      const name = String(data.get('name') || '').trim();
      if (!name) { UI.toast('اسم المشروع مطلوب'); return; }
      if (id) S.commit((s) => { const p = s.projects.find((x) => x.id === id); if (p) p.name = name; });
      else S.commit((s) => { s.projects.push({ id: S.uid('pr'), name, demo: false }); });
      UI.closeModal();
      UI.toast('اتحفظ');
    }

    if (kind === 'lead') {
      const name = String(data.get('name') || '').trim();
      if (!name) { UI.toast('الاسم مطلوب'); return; }
      S.saveLead({
        id: id || undefined,
        name,
        stage: data.get('stage'),
        lastContact: data.get('lastContact') || '',
        nextAction: String(data.get('nextAction') || '').trim(),
        nextAt: data.get('nextAt') || '',
      });
      UI.closeModal();
      UI.toast('اتحفظ');
    }

    if (kind === 'availability') {
      S.savePerson({ id, availability: data.get('availability') || 'available' });
      UI.closeModal();
      UI.toast('الحالة اتحدثت');
    }

    if (kind === 'handoff') {
      const delivered = String(data.get('delivered') || '').trim();
      if (!delivered) { UI.toast('اكتب إيه اللي اتسلّم'); return; }
      S.handoffTask(id, {
        toDeptId: data.get('toDeptId'),
        toPersonId: data.get('toPersonId'),
        delivered,
        note: String(data.get('note') || '').trim(),
      });
      UI.closeModal();
      UI.toast('التسليم اتسجل');
    }
  });

  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') UI.closeModal();
  });

  // سحب وإفلات (ديسكتوب)
  document.addEventListener('dragstart', (ev) => {
    const card = ev.target.closest('.task[data-id]');
    if (!card || card.getAttribute('draggable') !== 'true') return;
    dragId = card.dataset.id;
    ev.dataTransfer.setData('text/plain', dragId);
    ev.dataTransfer.effectAllowed = 'move';
  });
  document.addEventListener('dragover', (ev) => {
    const col = ev.target.closest('.col');
    if (!col || !dragId) return;
    ev.preventDefault();
    col.classList.add('drop-target');
  });
  document.addEventListener('dragleave', (ev) => {
    const col = ev.target.closest('.col');
    if (col) col.classList.remove('drop-target');
  });
  document.addEventListener('drop', (ev) => {
    const col = ev.target.closest('.col');
    if (!col || !dragId) return;
    ev.preventDefault();
    col.classList.remove('drop-target');
    const perm = S.permissionsFor(S.getUI());
    const task = S.get().tasks.find((t) => t.id === dragId);
    if (task && S.can(perm, 'task.move', task)) {
      S.moveTask(dragId, col.dataset.status);
      UI.toast('اتنقلت إلى: ' + S.statusLabel(col.dataset.status));
      justDragged = true;
    } else {
      UI.toast('مش مسموح تنقل المهمة دي');
    }
    dragId = null;
  });
}

function openAvailability(id) {
  const p = S.person(id);
  if (!p) return;
  const opts = S.AVAILABILITY.map((a) => '<option value="' + a.id + '"' + (p.availability === a.id ? ' selected' : '') + '>' + a.label + '</option>').join('');
  UI.openModal(
    '<div class="modal-head"><h3>حالة ' + p.name + '</h3><button class="close" data-act="close-modal">×</button></div>' +
    '<form data-form="availability" data-id="' + id + '">' +
      '<div class="field"><label>الحالة (يدوي)</label><select name="availability">' + opts + '</select></div>' +
      '<div class="modal-foot"><button class="btn btn-primary" type="submit">حفظ</button></div>' +
    '</form>'
  );
}

function exportData() {
  const blob = new Blob([S.exportJSON()], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'alhella-office-' + S.todayISO() + '.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  UI.toast('نزّلنا نسخة من البيانات');
}

function importData() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'application/json,.json';
  input.onchange = () => {
    const file = input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        S.importJSON(String(reader.result));
        UI.toast('البيانات اتستوردت');
      } catch (e) {
        UI.toast('الملف مش صالح');
      }
    };
    reader.readAsText(file);
  };
  input.click();
}

/* ---------------- الإقلاع ---------------- */

function boot() {
  const firstRun = !localStorage.getItem('alhella.office.ui.v1');
  S.init();
  if (firstRun && window.innerWidth < 860) S.setUI({ view: 'map' });

  S.subscribe(refresh);
  bind();
  refresh();

  // شغل 3D أول ما تفتح شاشة المقر
  const kick = () => {
    if (S.getUI().view === 'office') { initOffice(); return; }
    if (!office && !officeTried) { /* نستنى لحد ما يفتح المقر */ }
  };
  S.subscribe(kick);
  kick();
  document.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-act="nav"]');
    if (el && el.dataset.view === 'office') setTimeout(initOffice, 30);
  });
}

boot();
