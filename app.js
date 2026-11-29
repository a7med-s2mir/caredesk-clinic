(function () {
  var KEY = 'care-desk-v1', db, view = document.getElementById('view');
  function load() { try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.patients) return s; } catch (e) {} return CareSeed(); }
  function save() { localStorage.setItem(KEY, JSON.stringify(db)); }
  db = load();
  var today = function () { return new Date().toISOString().slice(0, 10); };
  var money = function (n) { return Number(n).toLocaleString('en', { maximumFractionDigits: 0 }) + ' EGP'; };
  function h(tag, props) {
    var e = document.createElement(tag), arguments_ = arguments; props = props || {};
    Object.keys(props).forEach(function (k) { if (k === 'class') e.className = props[k]; else if (k === 'text') e.textContent = props[k]; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), props[k]); else e.setAttribute(k, props[k]); });
    (function add(list) { list.forEach(function (c) { if (c == null || c === false) return; if (Array.isArray(c)) return add(c); e.append(c.nodeType ? c : document.createTextNode(c)); }); })([].slice.call(arguments_, 2));
    return e;
  }
  function toast(msg, err) { var t = h('div', { class: 'toast' + (err ? ' err' : ''), text: msg }); document.getElementById('toasts').append(t); setTimeout(function () { t.remove(); }, 3200); }
  function attempt(fn, okMsg) { try { var r = fn(); save(); if (okMsg) toast(okMsg); render(); return r; } catch (e) { toast(e.message, true); } }
  function modal(title, body, actions) {
    var m = document.getElementById('modal'); m.hidden = false; m.innerHTML = '';
    var box = h('div', { class: 'box' }, h('h2', { text: title }), body, actions ? h('div', { class: 'acts' }, actions) : null);
    m.append(box); m.onclick = function (e) { if (e.target === m) close(); };
  }
  function close() { document.getElementById('modal').hidden = true; }
  function field(label, input) { return h('div', { class: 'f' }, h('label', { text: label }), input); }
  function select(opts, val) { var s = h('select'); opts.forEach(function (o) { var op = h('option', { value: o[0], text: o[1] }); if (String(o[0]) === String(val)) op.selected = true; s.append(op); }); return s; }
  function num(v, min) { return h('input', { type: 'number', value: v == null ? '' : v, min: min == null ? 0 : min, step: 'any' }); }
  function badge(s, label) { return h('span', { class: 'badge b-' + s, text: label || s }); }
  function table(cols, rows, empty) {
    var tb = h('tbody');
    rows.forEach(function (r) { var tr = h('tr'); cols.forEach(function (c) { var v = c.f(r); tr.append(h('td', { class: c.r ? 'r' : '' }, v)); }); tb.append(tr); });
    if (!rows.length) tb.append(h('tr', null, h('td', { colspan: cols.length, class: 'note', text: empty || 'Nothing here yet' })));
    return h('div', { class: 'tw' }, h('table', null, h('thead', null, h('tr', null, cols.map ? cols.map(function (c) { return h('th', { class: c.r ? 'r' : '', text: c.h }); }) : null)), tb));
  }
  function csv(name, head, rows) {
    var q = function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; };
    var t = [head].concat(rows).map(function (r) { return r.map(q).join(','); }).join('\n');
    var a = h('a', { href: URL.createObjectURL(new Blob([t], { type: 'text/csv' })), download: name }); a.click();
  }
  function count(el, to) { var t0 = performance.now(); (function step(t) { var p = Math.min(1, (t - t0) / 800), e = 1 - Math.pow(1 - p, 3); el.textContent = money(to * e); if (p < 1) requestAnimationFrame(step); })(t0); }
  function kpi(icon, color, label, value, raw) { var b = h('b', { text: raw ? String(value) : money(0) }); if (!raw) count(b, value); return h('div', { class: 'card kpi' }, h('div', { class: 'ic', style: 'background:' + color }, h('i', { class: 'fa-solid ' + icon })), h('div', null, h('small', { text: label }), b)); }
  var pat = function (id) { var p = CARE.find(db.patients, id); return p ? p.name : '?'; };
  var doc = function (id) { return CARE.find(db.doctors, id); };
  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  function dlabel(d) { return DAYS[CARE.weekday(d)] + ' ' + d.slice(5); }
  var views = {};

  views.dashboard = function () {
    var t = today(), months = CARE.monthly(db, t, 6), mx = Math.max.apply(null, months.map(function (m) { return m.value; }).concat([1]));
    var bars = h('div', { class: 'bar' }); months.forEach(function (m) { var i = h('i'); setTimeout(function () { i.style.height = (m.value / mx * 85) + '%'; }, 60); bars.append(h('div', null, h('b', { text: (m.value / 1000).toFixed(0) + 'k' }), i, m.label)); });
    var td = CARE.visitsOn(db, t), low = CARE.lowDrugs(db), pend = db.bills.filter(function (b) { return !b.paidOn; });
    return h('div', null,
      h('div', { class: 'grid k4' }, kpi('fa-users', 'linear-gradient(135deg,#0d9488,#14b8a6)', 'Patients', db.patients.length, true), kpi('fa-calendar-day', 'linear-gradient(135deg,#0284c7,#38bdf8)', "Today's visits", td.length, true), kpi('fa-sack-dollar', 'linear-gradient(135deg,#16a34a,#22c55e)', 'Collected', CARE.revenue(db)), kpi('fa-file-invoice', 'linear-gradient(135deg,#d97706,#f59e0b)', 'Unpaid bills', CARE.unpaid(db))),
      h('div', { class: 'grid g2', style: 'margin-top:16px' },
        h('div', { class: 'card' }, h('h3', { text: 'Billing, last 6 months' }), bars),
        h('div', { class: 'card' }, h('h3', { text: 'Needs attention' }),
          pend.length ? h('div', { class: 'alert' }, h('i', { class: 'fa-solid fa-file-invoice', style: 'color:var(--warn)' }), h('span', { text: pend.length + ' unpaid bill(s), ' + money(CARE.unpaid(db)) }), h('a', { href: '#billing', text: 'Open' })) : null,
          low.map(function (m) { return h('div', { class: 'alert' }, h('i', { class: 'fa-solid fa-pills', style: 'color:var(--bad)' }), h('span', { text: m.name + ': ' + m.stock + ' left (min ' + m.min + ')' }), badge('low', 'Low stock')); }),
          h('div', { class: 'alert' }, h('i', { class: 'fa-solid fa-calendar-check', style: 'color:var(--pri)' }), h('span', { text: td.filter(function (a) { return a.status === 'scheduled'; }).length + ' visit(s) still to see today' }), h('a', { href: '#appointments', text: 'Open' })))),
      h('div', { class: 'grid g2', style: 'margin-top:16px' },
        h('div', { class: 'card' }, h('h3', { text: "Today's schedule" }), td.length ? td.map(function (a) { return visitRow(a, true); }) : h('p', { class: 'note', text: 'No visits today.' })),
        h('div', { class: 'card' }, h('h3', { text: 'Doctors' }), table([{ h: 'Doctor', f: function (r) { return r.doctor.name; } }, { h: 'Visits', r: 1, f: function (r) { return r.visits; } }, { h: 'Billed', r: 1, f: function (r) { return money(r.income); } }], CARE.byDoctor(db)))));
  };

  function visitRow(a, compact) {
    var d = doc(a.doctorId), acts = [];
    if (!compact && a.status === 'scheduled') {
      acts.push(h('button', { class: 'ok sm', onclick: function () { completeModal(a); } }, 'Complete'));
      acts.push(h('button', { class: 'sec sm', onclick: function () { attempt(function () { CARE.cancelAppointment(db, a.id); }, 'Visit cancelled'); } }, 'Cancel'));
    }
    return h('div', { class: 'visit' }, h('time', { text: a.time }), h('div', { class: 'who' }, pat(a.patientId), h('small', { text: d.name + ' (' + d.spec + '), ' + a.minutes + ' min' + (a.reason ? ', ' + a.reason : '') })), badge(a.status), acts);
  }

  views.appointments = function () {
    var t = today(), up = db.appointments.filter(function (a) { return a.date >= t; }).sort(function (a, b) { return (a.date + a.time).localeCompare(b.date + b.time); });
    var host = h('div'), days = {}; up.forEach(function (a) { (days[a.date] = days[a.date] || []).push(a); });
    Object.keys(days).forEach(function (d) { host.append(h('div', { class: 'day' }, h('h4', { text: dlabel(d) + (d === t ? ' (today)' : '') }), days[d].map(function (a) { return visitRow(a); }))); });
    if (!up.length) host.append(h('p', { class: 'note', text: 'No upcoming visits.' }));
    return h('div', { class: 'card' }, h('div', { class: 'tb' }, h('span', { class: 'sp' }), h('button', { onclick: bookModal }, h('i', { class: 'fa-solid fa-plus' }), ' Book visit')), host);
  };
  function bookModal() {
    var p = select(db.patients.map(function (x) { return [x.id, x.name]; })), d = select(db.doctors.map(function (x) { return [x.id, x.name + ' (' + x.spec + ')']; })), dt = h('input', { type: 'date', value: today() }), tm = h('input', { type: 'time', value: '10:00', step: 900 }), len = select([[15, '15 min'], [30, '30 min'], [45, '45 min'], [60, '60 min']], 30), rs = h('input', { placeholder: 'Reason (optional)' });
    modal('Book a visit', h('div', null, field('Patient', p), field('Doctor', d), h('div', { class: 'row' }, field('Date', dt), field('Time', tm), field('Length', len)), field('Reason', rs)), [h('button', { class: 'sec', onclick: close }, 'Cancel'), h('button', { onclick: function () { if (attempt(function () { return CARE.bookAppointment(db, { patientId: p.value, doctorId: d.value, date: dt.value, time: tm.value, minutes: Number(len.value), reason: rs.value.trim() }); }, 'Visit booked')) close(); } }, 'Book')]);
  }
  function completeModal(a) {
    var host = h('div'), svc = db.services.map(function (s) { var c = h('input', { type: 'checkbox', style: 'width:auto' }); return { s: s, c: c, row: h('label', { style: 'display:flex;gap:10px;align-items:center;margin:6px 0' }, c, s.name + ' (' + money(s.price) + ')') }; });
    var qs = db.drugs.map(function (m) { var q = num(0); return { m: m, q: q, row: h('div', { class: 'row', style: 'margin:6px 0' }, h('span', { text: m.name + ' (' + money(m.price) + ', ' + m.stock + ' in stock)' }), q) }; });
    var notes = h('input', { placeholder: 'Visit notes (optional)' });
    modal('Complete visit: ' + pat(a.patientId), h('div', null, h('h4', { text: 'Services' }), svc.map(function (x) { return x.row; }), h('h4', { text: 'Medicines dispensed' }), qs.map(function (x) { return x.row; }), field('Notes', notes)), [h('button', { class: 'sec', onclick: close }, 'Cancel'), h('button', { class: 'ok', onclick: function () { if (attempt(function () { return CARE.completeAppointment(db, a.id, { services: svc.filter(function (x) { return x.c.checked; }).map(function (x) { return x.s.id; }), drugs: qs.map(function (x) { return { drugId: x.m.id, q: Number(x.q.value) || 0 }; }), notes: notes.value }); }, 'Visit completed and bill created')) close(); } }, 'Complete and bill')]);
  }

  views.patients = function () {
    var q = h('input', { placeholder: 'Search name, code or phone...' }), host = h('div');
    function draw() { var s = q.value.toLowerCase(); host.innerHTML = ''; host.append(table([{ h: 'Code', f: function (p) { return p.code; } }, { h: 'Name', f: function (p) { return h('a', { href: '#', text: p.name, onclick: function (e) { e.preventDefault(); history_(p); } }); } }, { h: 'Age', r: 1, f: function (p) { return p.age; } }, { h: 'Phone', f: function (p) { return p.phone; } }, { h: 'Visits', r: 1, f: function (p) { return db.appointments.filter(function (a) { return a.patientId === p.id && a.status === 'completed'; }).length; } }], db.patients.filter(function (p) { return (p.name + p.code + p.phone).toLowerCase().indexOf(s) > -1; }))); }
    q.oninput = draw; draw();
    return h('div', { class: 'card' }, h('div', { class: 'tb' }, q, h('span', { class: 'sp' }), h('button', { class: 'sec', onclick: function () { csv('patients.csv', ['Code', 'Name', 'Age', 'Phone'], db.patients.map(function (p) { return [p.code, p.name, p.age, p.phone]; })); } }, h('i', { class: 'fa-solid fa-download' }), ' CSV'), h('button', { onclick: function () {
      var n = select([['Ahmed', 'Ahmed'], ['Mohamed', 'Mohamed'], ['Ali', 'Ali']]), age = num(30), ph = h('input', { placeholder: 'Phone' });
      modal('New patient', h('div', null, field('First name (demo names only)', n), h('div', { class: 'row' }, field('Age', age), field('Phone', ph))), [h('button', { class: 'sec', onclick: close }, 'Cancel'), h('button', { onclick: function () { if (attempt(function () { return CARE.addPatient(db, { name: n.value + ' (patient ' + (db.patients.length + 1) + ')', age: age.value, phone: ph.value, since: today() }); }, 'Patient added')) close(); } }, 'Save')]);
    } }, h('i', { class: 'fa-solid fa-plus' }), ' New patient')), host);
  };
  function history_(p) {
    var vs = db.appointments.filter(function (a) { return a.patientId === p.id; }).sort(function (a, b) { return b.date.localeCompare(a.date); }).slice(0, 8);
    modal(p.name, h('div', null, h('p', { class: 'note', text: p.code + ', age ' + p.age + ', registered ' + p.since }), table([{ h: 'Date', f: function (a) { return a.date + ' ' + a.time; } }, { h: 'Doctor', f: function (a) { return doc(a.doctorId).name; } }, { h: 'Status', f: function (a) { return badge(a.status); } }, { h: 'Bill', r: 1, f: function (a) { var b = CARE.find(db.bills, a.billId); return b ? money(CARE.billTotal(b)) : '-'; } }], vs, 'No visits yet')), [h('button', { class: 'sec', onclick: close }, 'Close')]);
  }

  views.doctors = function () {
    return h('div', { class: 'grid g2' }, CARE.byDoctor(db).map(function (r) {
      return h('div', { class: 'card' }, h('div', { class: 'dcard' }, h('div', { class: 'av' }, h('i', { class: 'fa-solid fa-user-doctor' })), h('div', null, h('b', { text: r.doctor.name }), h('div', { class: 'note', text: r.doctor.spec + ', fee ' + money(r.doctor.fee) }), h('div', { class: 'note', text: 'Works: ' + r.doctor.days.map(function (d) { return DAYS[d]; }).join(', ') }))),
        h('p', null, h('b', { text: r.visits }), ' completed visits, ', h('b', { text: money(r.income) }), ' billed'));
    }));
  };

  views.billing = function () {
    var st = select([['', 'All bills'], ['unpaid', 'Unpaid'], ['paid', 'Paid']]), host = h('div');
    function draw() { host.innerHTML = ''; host.append(table([{ h: 'Bill', f: function (b) { return h('a', { href: '#', text: b.no, onclick: function (e) { e.preventDefault(); showBill(b); } }); } }, { h: 'Patient', f: function (b) { return pat(b.patientId); } }, { h: 'Date', f: function (b) { return b.date; } }, { h: 'Status', f: function (b) { return b.paidOn ? badge('paid') : badge('unpaid'); } }, { h: 'Total', r: 1, f: function (b) { return money(CARE.billTotal(b)); } }],
      db.bills.filter(function (b) { return !st.value || (st.value === 'paid') === !!b.paidOn; }).sort(function (a, b) { return b.date.localeCompare(a.date) || b.id - a.id; }).slice(0, 40))); }
    st.onchange = draw; draw(); return h('div', { class: 'card' }, h('div', { class: 'tb' }, st, h('span', { class: 'sp' }), h('span', { class: 'note', text: 'Showing the latest 40' })), host);
  }
  function showBill(b) {
    modal(b.no, h('div', null, h('p', { text: pat(b.patientId) + ', ' + b.date }), table([{ h: 'Item', f: function (i) { return i.label; } }, { h: 'Qty', r: 1, f: function (i) { return i.q; } }, { h: 'Price', r: 1, f: function (i) { return money(i.price); } }, { h: 'Total', r: 1, f: function (i) { return money(i.q * i.price); } }], b.items), h('p', { style: 'text-align:right;font-size:1.2rem' }, h('b', { text: 'Total ' + money(CARE.billTotal(b)) })), b.paidOn ? h('p', { class: 'note', text: 'Paid on ' + b.paidOn }) : null),
      [h('button', { class: 'sec', onclick: close }, 'Close'), h('button', { class: 'sec', onclick: function () { window.print(); } }, 'Print'), b.paidOn ? null : h('button', { class: 'ok', onclick: function () { attempt(function () { CARE.payBill(db, b.id, today()); }, 'Payment recorded'); close(); } }, 'Mark as paid')]);
  }

  views.pharmacy = function () {
    return h('div', { class: 'card' }, table([{ h: 'Medicine', f: function (m) { return m.name; } }, { h: 'Price', r: 1, f: function (m) { return money(m.price); } }, { h: 'Stock', r: 1, f: function (m) { return m.stock; } }, { h: 'Status', f: function (m) { return m.stock <= m.min ? badge('low', 'Low stock') : badge('in', 'In stock'); } },
      { h: '', r: 1, f: function (m) { return h('button', { class: 'sm', onclick: function () { var q = num(20, 1); modal('Restock ' + m.name, field('Quantity received', q), [h('button', { class: 'sec', onclick: close }, 'Cancel'), h('button', { onclick: function () { if (attempt(function () { return CARE.restock(db, m.id, Number(q.value)); }, 'Stock updated')) close(); } }, 'Add stock')]); } }, 'Restock'); } }], db.drugs));
  };

  var nav = [['dashboard', 'Dashboard', 'fa-gauge-high'], ['appointments', 'Appointments', 'fa-calendar-check'], ['patients', 'Patients', 'fa-users'], ['doctors', 'Doctors', 'fa-user-doctor'], ['billing', 'Billing', 'fa-file-invoice-dollar'], ['pharmacy', 'Pharmacy', 'fa-pills']];
  function render() {
    var id = (location.hash || '#dashboard').slice(1); if (!views[id]) id = 'dashboard';
    var n = document.getElementById('nav'); n.innerHTML = '';
    nav.forEach(function (x) { n.append(h('a', { href: '#' + x[0], class: x[0] === id ? 'on' : '', onclick: function () { document.getElementById('side').classList.remove('open'); } }, h('i', { class: 'fa-solid ' + x[2] }), x[1])); });
    document.getElementById('title').textContent = nav.filter(function (x) { return x[0] === id; })[0][1];
    view.innerHTML = ''; view.style.animation = 'none'; void view.offsetWidth; view.style.animation = ''; view.append(views[id]());
  }
  window.addEventListener('hashchange', render);
  document.getElementById('burger').onclick = function () { document.getElementById('side').classList.toggle('open'); };
  document.getElementById('theme').onclick = function () { var d = document.body.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'; document.body.setAttribute('data-theme', d); document.documentElement.setAttribute('data-theme', d); localStorage.setItem('care-desk-theme', d); };
  document.getElementById('reset').onclick = function () { modal('Reset demo data?', h('p', { text: 'This restores the original sample company. Your changes in this browser will be lost.' }), [h('button', { class: 'sec', onclick: close }, 'Cancel'), h('button', { class: 'danger', onclick: function () { localStorage.removeItem(KEY); db = CareSeed(); save(); close(); render(); toast('Demo data reset'); } }, 'Reset')]); };
  var th = localStorage.getItem('care-desk-theme'); if (th) { document.body.setAttribute('data-theme', th); document.documentElement.setAttribute('data-theme', th); }
  save(); render();
})();
