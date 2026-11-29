// CareDesk core: pure clinic business rules, no DOM. Demo project by Ahmad Samir.
(function (root) {
  function nextId(l) { return l.reduce(function (m, x) { return Math.max(m, x.id); }, 0) + 1; }
  function find(l, id) { return l.find(function (x) { return x.id === Number(id); }); }
  function r2(n) { return Math.round(n * 100) / 100; }
  function toMin(t) { var p = String(t).split(':'); return Number(p[0]) * 60 + Number(p[1]); }
  function addDays(d, n) { var x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }
  function weekday(d) { return new Date(d + 'T00:00:00Z').getUTCDay(); }
  var HOURS = { start: 9 * 60, end: 17 * 60 };
  function overlaps(a, b) { return a.date === b.date && toMin(a.time) < toMin(b.time) + b.minutes && toMin(b.time) < toMin(a.time) + a.minutes; }

  function bookAppointment(db, o) {
    var p = find(db.patients, o.patientId), d = find(db.doctors, o.doctorId);
    if (!p) throw new Error('Choose a patient');
    if (!d) throw new Error('Choose a doctor');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(o.date || '')) throw new Error('Choose a date');
    if (!/^\d{2}:\d{2}$/.test(o.time || '')) throw new Error('Choose a time');
    var minutes = Number(o.minutes) || 30;
    if (minutes < 10 || minutes > 120) throw new Error('Visit length must be 10 to 120 minutes');
    if (d.days.indexOf(weekday(o.date)) < 0) throw new Error(d.name + ' does not work on that day');
    if (toMin(o.time) < HOURS.start || toMin(o.time) + minutes > HOURS.end) throw new Error('Clinic hours are 09:00 to 17:00');
    var cand = { date: o.date, time: o.time, minutes: minutes };
    var live = db.appointments.filter(function (a) { return a.status === 'scheduled'; });
    if (live.some(function (a) { return a.doctorId === d.id && overlaps(a, cand); })) throw new Error(d.name + ' already has a visit at that time');
    if (live.some(function (a) { return a.patientId === p.id && overlaps(a, cand); })) throw new Error(p.name + ' already has a visit at that time');
    var ap = { id: nextId(db.appointments), patientId: p.id, doctorId: d.id, date: o.date, time: o.time, minutes: minutes, reason: o.reason || '', status: 'scheduled', billId: null };
    db.appointments.push(ap); return ap;
  }
  function cancelAppointment(db, id) {
    var a = find(db.appointments, id); if (!a) throw new Error('Visit not found');
    if (a.status !== 'scheduled') throw new Error('Only scheduled visits can be cancelled');
    a.status = 'cancelled'; return a;
  }
  // Complete a visit: bill consultation + services + dispensed drugs, reduce pharmacy stock.
  function completeAppointment(db, id, o) {
    o = o || {}; var a = find(db.appointments, id); if (!a) throw new Error('Visit not found');
    if (a.status !== 'scheduled') throw new Error('Only scheduled visits can be completed');
    var d = find(db.doctors, a.doctorId), items = [{ label: 'Consultation, ' + d.name, q: 1, price: d.fee }];
    (o.services || []).forEach(function (sid) { var s = find(db.services, sid); if (!s) throw new Error('Unknown service'); items.push({ label: s.name, q: 1, price: s.price }); });
    var drugs = (o.drugs || []).filter(function (x) { return x.q > 0; });
    drugs.forEach(function (x) { var m = find(db.drugs, x.drugId); if (!m) throw new Error('Unknown medicine'); if (!Number.isInteger(x.q)) throw new Error('Quantity must be a whole number'); if (m.stock < x.q) throw new Error('Not enough ' + m.name + ' in stock (' + m.stock + ' left)'); });
    drugs.forEach(function (x) { var m = find(db.drugs, x.drugId); m.stock -= x.q; items.push({ label: m.name, q: x.q, price: m.price }); });
    var bill = { id: nextId(db.bills), no: 'B-' + (2000 + nextId(db.bills)), patientId: a.patientId, appointmentId: a.id, date: a.date, items: items, paidOn: null };
    db.bills.push(bill); a.status = 'completed'; a.billId = bill.id; a.notes = o.notes || ''; return bill;
  }
  function billTotal(b) { return r2(b.items.reduce(function (s, i) { return s + i.q * i.price; }, 0)); }
  function payBill(db, id, date) { var b = find(db.bills, id); if (!b) throw new Error('Bill not found'); if (b.paidOn) throw new Error('Bill is already paid'); b.paidOn = date; return b; }
  function addPatient(db, o) {
    if (!o.name || !o.name.trim()) throw new Error('Patient name is required');
    var age = Number(o.age); if (!(age >= 0 && age <= 120)) throw new Error('Age must be between 0 and 120');
    var p = { id: nextId(db.patients), code: 'P-' + String(1000 + nextId(db.patients)), name: o.name.trim(), age: Math.round(age), gender: o.gender || 'M', phone: o.phone || '', since: o.since };
    db.patients.push(p); return p;
  }
  function restock(db, id, q) { var m = find(db.drugs, id); if (!m) throw new Error('Medicine not found'); if (!(q > 0) || !Number.isInteger(q)) throw new Error('Quantity must be a positive whole number'); m.stock += q; return m; }
  function lowDrugs(db) { return db.drugs.filter(function (m) { return m.stock <= m.min; }); }
  function revenue(db) { return r2(db.bills.reduce(function (s, b) { return s + (b.paidOn ? billTotal(b) : 0); }, 0)); }
  function unpaid(db) { return r2(db.bills.reduce(function (s, b) { return s + (b.paidOn ? 0 : billTotal(b)); }, 0)); }
  function visitsOn(db, date) { return db.appointments.filter(function (a) { return a.date === date && a.status !== 'cancelled'; }).sort(function (a, b) { return a.time.localeCompare(b.time); }); }
  function byDoctor(db) { return db.doctors.map(function (d) { var v = db.appointments.filter(function (a) { return a.doctorId === d.id && a.status === 'completed'; }); return { doctor: d, visits: v.length, income: r2(v.reduce(function (s, a) { var b = find(db.bills, a.billId); return s + (b ? billTotal(b) : 0); }, 0)) }; }); }
  function monthly(db, today, n) { var out = [], d = new Date(today + 'T00:00:00Z'); for (var i = n - 1; i >= 0; i--) { var m = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - i, 1)), key = m.toISOString().slice(0, 7); out.push({ key: key, label: m.toLocaleString('en', { month: 'short', timeZone: 'UTC' }), value: r2(db.bills.filter(function (b) { return b.date.slice(0, 7) === key; }).reduce(function (s, b) { return s + billTotal(b); }, 0)) }); } return out; }
  var api = { nextId: nextId, find: find, addDays: addDays, weekday: weekday, toMin: toMin, bookAppointment: bookAppointment, cancelAppointment: cancelAppointment, completeAppointment: completeAppointment, billTotal: billTotal, payBill: payBill, addPatient: addPatient, restock: restock, lowDrugs: lowDrugs, revenue: revenue, unpaid: unpaid, visitsOn: visitsOn, byDoctor: byDoctor, monthly: monthly };
  if (typeof module !== 'undefined') module.exports = api; else root.CARE = api;
})(typeof window !== 'undefined' ? window : globalThis);
