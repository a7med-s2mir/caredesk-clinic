// Demo seed for a fictional clinic. Only the names Ahmed, Mohamed and Ali are used. Dates are relative to today.
(function (root) {
  function seed() {
    var C = root.CARE, today = new Date().toISOString().slice(0, 10), s = 11;
    function rnd() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    var db = { clinic: 'CareDesk Family Clinic',
      doctors: [['Dr. Ahmed', 'General medicine', 300, [0, 1, 2, 3, 4]], ['Dr. Mohamed', 'Pediatrics', 400, [0, 2, 4, 6]], ['Dr. Ali', 'Dermatology', 500, [1, 3, 4, 6]]].map(function (r, i) { return { id: i + 1, name: r[0], spec: r[1], fee: r[2], days: r[3] }; }),
      services: [['Blood test', 180], ['X-ray', 350], ['ECG', 250], ['Ultrasound', 450], ['Vaccination', 200]].map(function (r, i) { return { id: i + 1, name: r[0], price: r[1] }; }),
      drugs: [['Paracetamol 500mg', 25, 120, 30], ['Amoxicillin 500mg', 85, 60, 20], ['Ibuprofen 400mg', 45, 80, 25], ['Cough syrup', 60, 18, 15], ['Vitamin D3', 120, 14, 12], ['Skin cream', 150, 9, 10], ['Antihistamine', 55, 40, 15]].map(function (r, i) { return { id: i + 1, name: r[0], price: r[1], stock: r[2], min: r[3] }; }),
      patients: [], appointments: [], bills: [] };
    var first = ['Ahmed', 'Mohamed', 'Ali'], reasons = ['Check-up', 'Fever and cough', 'Skin rash', 'Follow-up', 'Vaccination', 'Headache', 'Stomach pain', 'Routine tests'];
    for (var i = 0; i < 24; i++) { db.patients.push({ id: i + 1, code: 'P-' + (1001 + i), name: first[i % 3] + ' (patient ' + (i + 1) + ')', age: 3 + Math.floor(rnd() * 70), gender: 'M', phone: '010' + String(10000000 + Math.floor(rnd() * 89999999)), since: C.addDays(today, -Math.floor(rnd() * 400)) }); }
    function slot(k) { return String(9 + (k % 8)).padStart(2, '0') + (k % 2 ? ':30' : ':00'); }
    var n = 0;
    for (var back = 185; back >= 1; back--) {
      var date = C.addDays(today, -back), wd = C.weekday(date);
      db.doctors.forEach(function (d) {
        if (d.days.indexOf(wd) < 0) return;
        var cnt = 1 + Math.floor(rnd() * 3);
        for (var j = 0; j < cnt; j++) {
          var p = db.patients[Math.floor(rnd() * db.patients.length)];
          try {
            var ap = C.bookAppointment(db, { patientId: p.id, doctorId: d.id, date: date, time: slot(j * 2 + d.id), minutes: 30, reason: reasons[Math.floor(rnd() * reasons.length)] });
            if (rnd() < 0.08) { C.cancelAppointment(db, ap.id); continue; }
            var sv = rnd() < 0.35 ? [1 + Math.floor(rnd() * 5)] : [], dr = rnd() < 0.6 ? [{ drugId: 1 + Math.floor(rnd() * 7), q: 1 + Math.floor(rnd() * 2) }] : [];
            dr.forEach(function (x) { var m = C.find(db.drugs, x.drugId); m.stock += x.q + 3; });
            var b = C.completeAppointment(db, ap.id, { services: sv, drugs: dr });
            if (back > 12 || rnd() < 0.5) b.paidOn = date;
          } catch (e) { /* skip clashes */ }
        }
      });
    }
    for (var f = 0; f <= 6; f++) {
      var fd = C.addDays(today, f), fw = C.weekday(fd);
      db.doctors.forEach(function (d, di) { if (d.days.indexOf(fw) < 0) return; for (var j = 0; j < 2 + (f === 0 ? 1 : 0); j++) { try { C.bookAppointment(db, { patientId: 1 + Math.floor(rnd() * 24), doctorId: d.id, date: fd, time: slot(j * 2 + di + 1), minutes: 30, reason: reasons[Math.floor(rnd() * reasons.length)] }); } catch (e) {} } });
    }
    db.drugs[3].stock = 9; db.drugs[5].stock = 6;
    return db;
  }
  root.CareSeed = seed;
})(typeof window !== 'undefined' ? window : globalThis);
