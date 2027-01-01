/* ===== كленدر رمضان ٢٠٢٧ — البنية + البيانات =====
   البيانات بتيجي من ملف القايمة اللي بيتجهز برّه. الشكل:
   window.RAMADAN_CALENDAR = {
     start: '2027-02-08',        // أول يوم رمضان
     cutOffHour: 20,             // آخر ميعاد لحجز اليوم (ساعة كام) — هيتأكد من حمدي
     days: [
       { day:1, date:'2027-02-08',
         iftar:{ name:'اسم الأكلة', img:'assets/menu/xxx.webp', desc:'وصف قصير',
                 prices:{ single:120, family:320, house:520 } },
         suhoor:{ name:'اسم السحور', price:90 } }
     ],
     addons:{ sweets:[{id:'sw1',name:'بسبوسة',price:40,unit:'علبة',img:''}],
              juice:[{id:'jc1',name:'عناب',price:25,unit:'كوباية',img:''}] }
   };
   أي سعر صفر أو ناقص = الخيار مقفول («السعر لسه») ومش بيتضاف للسلة.
   مفيش أي بيانات متخترعة: اللي مش موجود بيتعلّم إنه بينزل قريب. */

window.RAMADAN_CALENDAR = window.RAMADAN_CALENDAR || { start: '2027-02-08', cutOffHour: 20, days: [], addons: { sweets: [], juice: [] } };

window.RAMADAN_UI = (function () {
  var SIZES = [['single', 'فرد', 'شخص واحد'], ['family', 'أسرة', '٣–٤ أفراد'], ['house', 'عائلة', '٦–٨ أفراد']];
  var SEL = 0;

  function CAL() { return window.RAMADAN_CALENDAR || { days: [] }; }
  function on() { try { return !!RAMADAN_ON && Date.now() >= RAMADAN_SHOW_FROM } catch (_) { return false } }
  function dayOf(n) { var d = CAL().days || []; for (var i = 0; i < d.length; i++) if (+d[i].day === +n) return d[i]; return null }
  function startDate() { var s = CAL().start; if (!s) return null; var t = new Date(s + 'T00:00:00+02:00'); return isNaN(t) ? null : t }
  function dateOfDay(n) {
    var d = dayOf(n);
    if (d && d.date) { var t = new Date(d.date + 'T00:00:00+02:00'); if (!isNaN(t)) return t }
    var st = startDate(); return st ? new Date(st.getTime() + (n - 1) * 864e5) : null;
  }
  function cutOffFor(n) {
    var dt = dateOfDay(n); if (!dt) return null;
    var h = +(CAL().cutOffHour); if (!(h >= 0)) h = 20;
    var t = new Date(dt.getTime()); t.setHours(h, 0, 0, 0); return t;
  }
  function isClosed(n) { var c = cutOffFor(n); return !!(c && Date.now() >= c.getTime()) }
  function fmtDate(dt) { try { return dt ? dt.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' }) : '' } catch (_) { return '' } }
  function arNum(n) { try { return (+n).toLocaleString('ar-EG') } catch (_) { return String(n) } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] }) }

  /* ---------- تسجيل الأصناف في byId عشان السلة والفاتورة تشتغل عادي ---------- */
  function register() {
    if (!on()) return;
    if (typeof byId === 'undefined' || !byId) return;
    var C = CAL(), SEC = 'عروض رمضان';
    (C.days || []).forEach(function (d) {
      var n = +d.day; if (!(n > 0) || isClosed(n)) return;
      var ift = d.iftar || {}, pr = ift.prices || {};
      SIZES.forEach(function (s) {
        var price = +pr[s[0]]; if (!(price > 0)) return;
        var id = 'rm' + n + s[0];
        byId[id] = { id: id, name: 'رمضان · يوم ' + n + ' — فطار ' + s[1], price: price, section: SEC, unit: 'وجبة', img: ift.img || '', desc: String(ift.name || ''), before: 0, isOffer: false };
      });
      var sp = +(d.suhoor && d.suhoor.price);
      if (sp > 0) byId['rm' + n + 'suh'] = { id: 'rm' + n + 'suh', name: 'رمضان · يوم ' + n + ' — سحور', price: sp, section: SEC, unit: 'وجبة', img: (d.suhoor && d.suhoor.img) || '', desc: String((d.suhoor && d.suhoor.name) || ''), before: 0, isOffer: false };
    });
    [['sweets', 'حلويات رمضان'], ['juice', 'عصير رمضان']].forEach(function (g) {
      ((C.addons && C.addons[g[0]]) || []).forEach(function (a) {
        var p = +a.price; if (!(p > 0) || !a.id) return;
        byId['rma-' + a.id] = { id: 'rma-' + a.id, name: g[1] + ' · ' + String(a.name || ''), price: p, section: SEC, unit: String(a.unit || 'علبة'), img: String(a.img || ''), desc: 'إضافة اختيارية مع فطار رمضان', before: 0, isOffer: false };
      });
    });
    render();
  }

  /* ---------- الواجهة ---------- */
  function addBtn(id, label) {
    var q = (typeof cart !== 'undefined' && cart[id]) || 0;
    return '<button type="button" class="rc-add' + (q ? ' on' : '') + '" data-rm-add="' + id + '">' + (q ? 'في السلة ' + arNum(q) + ' +' : (label || 'أضف +')) + '</button>';
  }
  function addonRow(a, kind) {
    var p = +a.price;
    var id = 'rma-' + a.id;
    var q = (typeof cart !== 'undefined' && cart[id]) || 0;
    return '<div class="rc-ad">' +
      '<span class="rc-adn">' + esc(a.name) + '<small>' + esc(a.unit || '') + '</small></span>' +
      (p > 0 ? '<span class="rc-adp num">' + arNum(p) + ' ج</span>' + addBtn(id, 'أضف +') : '<span class="rc-adp soon">السعر لسه</span>') +
      '</div>';
  }
  function panel(n) {
    var d = dayOf(n), closed = isClosed(n);
    if (!d) return '<div class="rc-empty">منيو يوم ' + arNum(n) + ' بينزل قريب — استنى القايمة.</div>';
    var ift = d.iftar || {}, pr = ift.prices || {};
    var hasAny = !!String(ift.name || '').trim() || (+pr.single > 0) || (+pr.family > 0) || (+pr.house > 0) || (+(d.suhoor && d.suhoor.price) > 0);
    if (!hasAny) return '<div class="rc-empty">منيو يوم ' + arNum(n) + ' بينزل قريب — استنى القايمة.</div>';
    var rows = SIZES.map(function (s) {
      var p = +pr[s[0]], id = 'rm' + n + s[0];
      return '<div class="rc-sz">' +
        '<span class="rc-szl">' + s[1] + '<small>' + s[2] + '</small></span>' +
        (p > 0 ? '<span class="rc-szp num">' + arNum(p) + ' ج</span>' + (closed ? '<span class="rc-off">اتقفل</span>' : addBtn(id, 'أضف +')) : '<span class="rc-szp soon">السعر لسه</span>') +
        '</div>';
    }).join('');
    var sp = +(d.suhoor && d.suhoor.price), sid = 'rm' + n + 'suh';
    var suh = (d.suhoor && d.suhoor.name) ? '<div class="rc-sz rc-suh">' +
      '<span class="rc-szl">🌙 سحور<small>' + esc(d.suhoor.name) + '</small></span>' +
      (sp > 0 ? '<span class="rc-szp num">' + arNum(sp) + ' ج</span>' + (closed ? '<span class="rc-off">اتقفل</span>' : addBtn(sid, 'أضف +')) : '<span class="rc-szp soon">السعر لسه</span>') +
      '</div>' : '';
    var C = CAL(), adds = '';
    ['sweets', 'juice'].forEach(function (g) {
      var list = (C.addons && C.addons[g]) || [];
      if (!list.length) return;
      adds += '<div class="rc-grp"><b>' + (g === 'sweets' ? '🍮 حلويات (اختياري)' : '🥤 عصير (اختياري)') + '</b>' + list.map(function (a) { return addonRow(a, g) }).join('') + '</div>';
    });
    var img = ift.img ? '<img class="rc-img" src="' + esc(ift.img) + '" alt="" loading="lazy" decoding="async" onerror="this.style.display=\'none\'">' : '';
    return '<div class="rc-day">' + img +
      '<h4>' + (closed ? '⏳ ' : '') + esc(ift.name || 'فطار يوم ' + arNum(n)) + '</h4>' +
      (ift.desc ? '<p class="rc-d">' + esc(ift.desc) + '</p>' : '') +
      (closed ? '<p class="rc-closed">الحجز اتقفل لليوم ده — اختار يوم تاني.</p>' : '') +
      '<div class="rc-sizes">' + rows + suh + '</div>' + adds +
      '</div>';
  }
  function strip() {
    var out = '', C = CAL(), today = new Date(); today.setHours(0, 0, 0, 0);
    for (var n = 1; n <= 30; n++) {
      var dt = dateOfDay(n), closed = isClosed(n), has = !!dayOf(n);
      var isToday = dt && dt.toDateString() === new Date().toDateString();
      var cls = 'rc-day-btn' + (n === SEL ? ' sel' : '') + (closed ? ' off' : '') + (has ? '' : ' soon') + (isToday ? ' today' : '');
      out += '<button type="button" class="' + cls + '" data-rm-day="' + n + '">' +
        '<b>يوم ' + arNum(n) + '</b><small>' + esc(fmtDate(dt)) + '</small></button>';
    }
    return '<div class="rc-strip">' + out + '</div>';
  }
  function render() {
    var box = document.getElementById('ramCal'); if (!box) return;
    if (!on()) { box.innerHTML = ''; box.hidden = true; return; }
    box.hidden = false;
    if (!SEL) {
      var t = 0, C = CAL();
      for (var n = 1; n <= 30; n++) if (dayOf(n) && !isClosed(n)) { t = n; break }
      SEL = t || 1;
    }
    var C2 = CAL(), days = C2.days || [];
    var note = days.length ? '' : '<p class="rc-note">القايمة لسه بتتجهز — الأيام هتفتح أول ما الأسعار توصل.</p>';
    box.innerHTML = note + strip() + panel(SEL);
  }

  /* ---------- التفاعل ---------- */
  function wire() {
    var box = document.getElementById('ramCal'); if (!box || box.__wired) return;
    box.__wired = true;
    box.addEventListener('click', function (e) {
      var db = e.target.closest('[data-rm-day]');
      if (db) { SEL = +db.getAttribute('data-rm-day'); render(); return; }
      var ab = e.target.closest('[data-rm-add]');
      if (ab) {
        var id = ab.getAttribute('data-rm-add');
        if (typeof byId === 'undefined' || !byId[id]) { try { toast('الخيار ده لسه مش مسعّر') } catch (_) { } return; }
        try { setQty(id, ((typeof cart !== 'undefined' && cart[id]) || 0) + 1); toast('اتضاف للسلة ✓') } catch (_) { }
        render(); return;
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
  return { register: register, render: render };
})();
