/* Jadwal Harian — logika aplikasi + notifikasi Capacitor / fallback browser.
   Data tersimpan di localStorage. Mulai kosong, tanpa data contoh permanen. */
(function () {
  'use strict';

  var KEY_TASKS = 'jh_tasks_v1';
  var KEY_CHECKS = 'jh_checks_v1';
  var KEY_SETTINGS = 'jh_settings_v1';
  var KEY_REMINDED = 'jh_reminded_v1';
  var KEY_PLANK = 'jh_plank_v1';
  var KEY_NOTES = 'jh_notes_v1';

  var CATEGORIES = ['Kerja', 'Belajar', 'Olahraga', 'Kesehatan', 'Pribadi', 'Lainnya'];
  var DAY_NAMES = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  var DAY_SHORT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  var MONTH_NAMES = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var CHEERS = [
    'Kamu bisa! Satu tugas lagi, streak-mu makin panjang. 💪',
    'Hebat! Jangan putus hari ini ya, tinggal sedikit lagi. 🔥',
    'Pelan-pelan tapi pasti. Centang satu tugas dulu, yuk! 🌱',
    'Kamu sudah sejauh ini — sayang kalau berhenti sekarang. ✨',
    'Ingat tujuanmu. Satu centang hari ini = satu langkah maju. 🎯',
    'Ayo, 5 menit saja. Mulai dari tugas yang paling gampang. ⏰'
  ];

  var tasks = load(KEY_TASKS, []);
  var checks = load(KEY_CHECKS, {});
  var settings = load(KEY_SETTINGS, { notificationsEnabled: true, dailyReminderEnabled: true, dailyReminderTime: '20:00' });
  var reminded = load(KEY_REMINDED, {});
  var plankRecords = load(KEY_PLANK, []);
  var notes = load(KEY_NOTES, []);
  var selectedDate = new Date();
  var selectedDays = [1, 2, 3, 4, 5, 6, 0]; // default: setiap hari

  // ---------- util tanggal ----------
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dateStr(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseDate(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDays(d, n) { var c = new Date(d); c.setDate(c.getDate() + n); return c; }
  function todayStr() { return dateStr(new Date()); }
  function isToday(s) { return s === todayStr(); }
  function fmtDateLong(d) {
    return DAY_NAMES[d.getDay()] + ', ' + d.getDate() + ' ' + MONTH_NAMES[d.getMonth()] + ' ' + d.getFullYear();
  }
  function uid() { return 't' + Date.now().toString(36) + Math.floor(Math.random() * 10000).toString(36); }
  function notifId() { return 1000 + Math.floor(Math.random() * 899000); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function load(key, fallback) {
    try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
    catch (e) { return fallback; }
  }
  function save(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }
  function saveAll() { save(KEY_TASKS, tasks); save(KEY_CHECKS, checks); save(KEY_SETTINGS, settings); save(KEY_REMINDED, reminded); save(KEY_PLANK, plankRecords); save(KEY_NOTES, notes); }

  // ---------- statistik ----------
  function tasksForDate(d) {
    var wd = d.getDay();
    return tasks.filter(function (t) {
      if (!t.days || !t.days.length) return true;
      return t.days.indexOf(wd) !== -1;
    }).sort(function (a, b) { return (a.time || '00:00') < (b.time || '00:00') ? -1 : 1; });
  }
  function statsForDate(s) {
    var d = parseDate(s);
    var list = tasksForDate(d);
    var done = list.filter(function (t) { return checks[s] && checks[s][t.id]; }).length;
    return { total: list.length, done: done, pct: list.length ? Math.round(done / list.length * 100) : 0 };
  }
  function calcStreak() {
    var streak = 0;
    var cursor = new Date();
    // Kalau hari ini belum selesai semua, streak dihitung dari kemarin.
    var today = statsForDate(todayStr());
    if (today.total > 0 && today.done < today.total) cursor = addDays(cursor, -1);
    for (var i = 0; i < 365; i++) {
      var s = dateStr(cursor);
      var st = statsForDate(s);
      if (st.total === 0) { cursor = addDays(cursor, -1); continue; }
      if (st.done === st.total) { streak++; cursor = addDays(cursor, -1); }
      else break;
    }
    return streak;
  }

  // ---------- render: Hari Ini ----------
  function renderToday() {
    var s = dateStr(selectedDate);
    var st = statsForDate(s);
    document.getElementById('header-date').textContent = fmtDateLong(new Date());
    document.getElementById('selected-date-label').textContent = isToday(s) ? 'Hari ini' : fmtDateLong(selectedDate);
    document.getElementById('date-picker').value = s;
    document.getElementById('progress-text').textContent = st.done + ' dari ' + st.total + ' selesai';
    document.getElementById('progress-sub').textContent = st.total === 0
      ? 'Belum ada jadwal untuk hari ini.'
      : (st.pct === 100 ? 'Semua selesai! Kerja bagus. 🎉' : 'Sisa ' + (st.total - st.done) + ' tugas lagi — ' + pick(CHEERS));
    document.getElementById('streak-num').textContent = String(calcStreak());
    var ring = document.getElementById('ring');
    ring.style.setProperty('--pct', st.pct + '%');
    document.getElementById('ring-text').textContent = st.pct + '%';

    var list = tasksForDate(selectedDate);
    var box = document.getElementById('task-list');
    if (!list.length) {
      box.innerHTML = '<div class="empty">Belum ada jadwal untuk hari ini.<br>Tap <b>+ Tambah Jadwal</b> untuk membuat yang pertama.</div>';
      return;
    }
    box.innerHTML = list.map(function (t) {
      var done = !!(checks[s] && checks[s][t.id]);
      var noteCount = notes.filter(function (n) { return n.taskId === t.id; }).length;
      var daysLabel = (!t.days || t.days.length === 7) ? 'Setiap hari'
        : t.days.slice().sort(function (a, b) { return (a + 6) % 7 - ((b + 6) % 7); }).map(function (d) { return DAY_SHORT[d]; }).join(', ');
      return '<div class="task' + (done ? ' done' : '') + '">' +
        '<input type="checkbox" data-check="' + t.id + '"' + (done ? ' checked' : '') + ' aria-label="Tandai selesai: ' + esc(t.title) + '">' +
        '<div class="task-body"><div class="task-title">' + esc(t.title) + '</div>' +
        '<div class="task-meta">🕐 ' + esc(t.time || '') + ' &nbsp;•&nbsp; ' + esc(daysLabel) + '</div>' +
        '<div class="badges"><span class="badge cat-' + esc(t.category) + '">' + esc(t.category) + '</span>' +
        '<span class="badge pri-' + esc(t.priority) + '">' + esc(t.priority) + '</span></div></div>' +
        '<div class="task-actions">' +
        '<button class="icon-btn" type="button" data-notes="' + t.id + '" title="Catatan">📝' + (noteCount ? '<span class="note-count">' + noteCount + '</span>' : '') + '</button>' +
        '<button class="icon-btn" type="button" data-edit="' + t.id + '" title="Edit">✏️</button>' +
        '<button class="icon-btn" type="button" data-del="' + t.id + '" title="Hapus">🗑️</button>' +
        '</div></div>';
    }).join('');

    box.querySelectorAll('[data-check]').forEach(function (cb) {
      cb.addEventListener('change', function () {
        var id = cb.getAttribute('data-check');
        if (!checks[s]) checks[s] = {};
        if (cb.checked) checks[s][id] = true; else delete checks[s][id];
        save(KEY_CHECKS, checks);
        renderAll();
        if (cb.checked && statsForDate(s).pct === 100) toast('Semua tugas hari ini selesai! Streak-mu aman. 🎉');
      });
    });
    box.querySelectorAll('[data-edit]').forEach(function (b) {
      b.addEventListener('click', function () { openModal(b.getAttribute('data-edit')); });
    });
    box.querySelectorAll('[data-del]').forEach(function (b) {
      b.addEventListener('click', function () { deleteTask(b.getAttribute('data-del')); });
    });
    box.querySelectorAll('[data-notes]').forEach(function (b) {
      b.addEventListener('click', function () { openNotes(b.getAttribute('data-notes')); });
    });
  }

  // ---------- render: Rekap ----------
  function renderRecap() {
    // Mingguan: 7 hari terakhir
    var weeklyBox = document.getElementById('weekly-list');
    var wTotal = 0, wDone = 0, rows = '';
    for (var i = 6; i >= 0; i--) {
      var d = addDays(new Date(), -i);
      var s = dateStr(d);
      var st = statsForDate(s);
      wTotal += st.total; wDone += st.done;
      rows += '<div class="recap-row"><span>' + DAY_NAMES[d.getDay()] + ', ' + d.getDate() + ' ' + MONTH_NAMES[d.getMonth()] +
        '</span><span>' + st.done + '/' + st.total + '</span><b>' + st.pct + '%</b></div>' +
        '<div class="bar"><i style="width:' + st.pct + '%"></i></div>';
    }
    weeklyBox.innerHTML = rows;
    document.getElementById('weekly-summary').textContent =
      'Total ' + wDone + ' dari ' + wTotal + ' tugas selesai (' + (wTotal ? Math.round(wDone / wTotal * 100) : 0) + '%) dalam 7 hari terakhir.';

    // Bulanan: kalender bulan berjalan
    var now = new Date();
    var year = now.getFullYear(), month = now.getMonth();
    var first = new Date(year, month, 1);
    var daysInMonth = new Date(year, month + 1, 0).getDate();
    var startDow = (first.getDay() + 6) % 7; // Senin = 0
    var cal = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(function (x) { return '<div class="dow">' + x + '</div>'; }).join('');
    for (var e = 0; e < startDow; e++) cal += '<div class="day empty"></div>';
    var active = 0, mTotal = 0, mDone = 0;
    for (var day = 1; day <= daysInMonth; day++) {
      var dd = new Date(year, month, day);
      var ds = dateStr(dd);
      var st2 = statsForDate(ds);
      mTotal += st2.total; mDone += st2.done;
      var cls = 'day';
      if (st2.total > 0 && st2.pct === 100) { cls += ' done'; active++; }
      else if (st2.done > 0) { cls += ' partial'; active++; }
      if (isToday(ds)) cls += ' today';
      cal += '<div class="' + cls + '" title="' + ds + ': ' + st2.done + '/' + st2.total + '">' + day + '</div>';
    }
    document.getElementById('monthly-calendar').innerHTML = cal;
    document.getElementById('monthly-summary').textContent =
      MONTH_NAMES[month] + ' ' + year + ' — ' + active + ' hari aktif, ' + mDone + ' dari ' + mTotal +
      ' tugas selesai (' + (mTotal ? Math.round(mDone / mTotal * 100) : 0) + '%).';

    // Tahunan: 12 bulan terakhir
    var yBox = document.getElementById('yearly-list');
    var yRows = '';
    for (var m = 11; m >= 0; m--) {
      var ref = new Date(now.getFullYear(), now.getMonth() - m, 1);
      var y = ref.getFullYear(), mo = ref.getMonth();
      var dim = new Date(y, mo + 1, 0).getDate();
      var tTot = 0, tDon = 0;
      for (var dd2 = 1; dd2 <= dim; dd2++) {
        var st3 = statsForDate(dateStr(new Date(y, mo, dd2)));
        tTot += st3.total; tDon += st3.done;
      }
      var pct = tTot ? Math.round(tDon / tTot * 100) : 0;
      yRows += '<div class="month-row"><span class="mname">' + MONTH_NAMES[mo].slice(0, 3) + ' ' + y + '</span>' +
        '<div class="bar"><i style="width:' + pct + '%"></i></div><b>' + pct + '%</b></div>';
    }
    yBox.innerHTML = yRows;
  }

  // ---------- plank ----------
  function fmtDuration(sec) {
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }
  function sortedPlank() {
    return plankRecords.slice().sort(function (a, b) {
      if (a.date === b.date) return (b.ts || 0) - (a.ts || 0);
      return a.date < b.date ? 1 : -1;
    });
  }
  function renderPlank() {
    var dateInput = document.getElementById('plank-date');
    if (dateInput && !dateInput.value) dateInput.value = todayStr();
    var list = sortedPlank();
    var bestEl = document.getElementById('plank-best');
    var sumEl = document.getElementById('plank-summary');
    var box = document.getElementById('plank-list');
    if (!list.length) {
      bestEl.textContent = '—';
      sumEl.textContent = 'Belum ada catatan plank. Isi form di atas lalu simpan.';
      box.innerHTML = '<div class="empty">Belum ada riwayat plank.</div>';
      return;
    }
    var best = Math.max.apply(null, list.map(function (r) { return r.seconds; }));
    var bestRec = list.find(function (r) { return r.seconds === best; });
    var last = list[0];
    bestEl.textContent = fmtDuration(best);
    var delta = '';
    var prev = list[1];
    if (prev) {
      var d = last.seconds - prev.seconds;
      if (d > 0) delta = ' Naik ' + d + ' detik dari catatan sebelumnya. 🎉';
      else if (d < 0) delta = ' Turun ' + (-d) + ' detik dari catatan sebelumnya.';
      else delta = ' Sama dengan catatan sebelumnya.';
    }
    sumEl.textContent = list.length + ' catatan • Terakhir: ' + fmtDuration(last.seconds) + ' (' + fmtDateLong(parseDate(last.date)) + ') • Rekor: ' + fmtDateLong(parseDate(bestRec.date)) + '.' + delta;
    box.innerHTML = list.map(function (r) {
      var pct = best ? Math.round(r.seconds / best * 100) : 0;
      var isBest = r.seconds === best;
      return '<div class="recap-row"><span>' + fmtDateLong(parseDate(r.date)) + (isBest ? ' 🏆' : '') + '</span><b>' + fmtDuration(r.seconds) + '</b>' +
        '<button class="icon-btn" type="button" data-plank-del="' + r.id + '" title="Hapus">🗑️</button></div>' +
        '<div class="bar"><i style="width:' + pct + '%"></i></div>';
    }).join('');
    box.querySelectorAll('[data-plank-del]').forEach(function (b) {
      b.addEventListener('click', function () { deletePlank(b.getAttribute('data-plank-del')); });
    });
  }
  function deletePlank(id) {
    var r = plankRecords.find(function (x) { return x.id === id; });
    if (!r) return;
    if (!confirm('Hapus catatan plank ' + fmtDuration(r.seconds) + ' (' + fmtDateLong(parseDate(r.date)) + ')?')) return;
    plankRecords = plankRecords.filter(function (x) { return x.id !== id; });
    save(KEY_PLANK, plankRecords);
    renderAll();
    toast('Catatan plank dihapus.');
  }

  // ---------- render: Pengaturan + banner ----------
  function renderSettings() {
    document.getElementById('set-notif').checked = !!settings.notificationsEnabled;
    document.getElementById('set-daily').checked = !!settings.dailyReminderEnabled;
    document.getElementById('set-daily-time').value = settings.dailyReminderTime || '20:00';
    var ln = getLN();
    document.getElementById('notif-status').textContent = 'Status notifikasi: ' +
      (ln ? 'Capacitor terdeteksi — pengingat background aktif lewat plugin Local Notifications.'
        : (('Notification' in window) ? 'Mode browser — pengingat hanya muncul saat aplikasi dibuka. Di APK, mode ini diganti plugin Capacitor.'
          : 'Mode browser — izin notifikasi tidak tersedia di perangkat ini.'));
    var banner = document.getElementById('banner');
    var st = statsForDate(todayStr());
    if (st.total > 0 && st.done < st.total) {
      banner.classList.remove('hidden');
      banner.textContent = '💡 ' + pick(CHEERS) + ' (' + st.done + '/' + st.total + ' selesai hari ini)';
    } else {
      banner.classList.add('hidden');
    }
  }

  function renderAll() { renderToday(); renderRecap(); renderPlank(); renderSettings(); }

  // ---------- toast ----------
  var toastTimer = null;
  function toast(msg) {
    var el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 4000);
  }

  // ---------- modal tambah / edit ----------
  var daysBox = document.getElementById('f-days');
  function renderDays() {
    var order = [1, 2, 3, 4, 5, 6, 0];
    daysBox.innerHTML = '';
    order.forEach(function (d) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = DAY_SHORT[d];
      if (selectedDays.indexOf(d) !== -1) b.classList.add('on');
      b.addEventListener('click', function () {
        var i = selectedDays.indexOf(d);
        if (i === -1) selectedDays.push(d); else selectedDays.splice(i, 1);
        renderDays();
      });
      daysBox.appendChild(b);
    });
  }
  function openModal(id) {
    var t = id ? tasks.find(function (x) { return x.id === id; }) : null;
    document.getElementById('modal-title').textContent = t ? 'Edit Jadwal' : 'Tambah Jadwal';
    document.getElementById('f-id').value = t ? t.id : '';
    document.getElementById('f-title').value = t ? t.title : '';
    document.getElementById('f-time').value = t ? (t.time || '07:00') : '07:00';
    document.getElementById('f-category').value = t ? t.category : 'Pribadi';
    document.getElementById('f-priority').value = t ? t.priority : 'Sedang';
    selectedDays = t && t.days && t.days.length ? t.days.slice() : [1, 2, 3, 4, 5, 6, 0];
    renderDays();
    document.getElementById('modal-back').classList.add('show');
    setTimeout(function () { document.getElementById('f-title').focus(); }, 50);
  }
  function closeModal() { document.getElementById('modal-back').classList.remove('show'); }

  function deleteTask(id) {
    var t = tasks.find(function (x) { return x.id === id; });
    if (!t) return;
    if (!confirm('Hapus jadwal "' + t.title + '"? Centang yang sudah ada untuk tugas ini ikut terhapus dari riwayat.')) return;
    cancelTaskNotification(t);
    tasks = tasks.filter(function (x) { return x.id !== id; });
    notes = notes.filter(function (n) { return n.taskId !== id; });
    Object.keys(checks).forEach(function (d) { delete checks[d][id]; });
    saveAll();
    renderAll();
    toast('Jadwal dihapus.');
  }

  // ================= NOTIFIKASI =================
  function getLN() {
    try {
      if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications) {
        return window.Capacitor.Plugins.LocalNotifications;
      }
    } catch (e) {}
    return null;
  }
  function isCapacitor() { return !!getLN() || !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()); }

  function nextOccurrence(task) {
    var parts = (task.time || '07:00').split(':');
    for (var i = 0; i < 8; i++) {
      var d = addDays(new Date(), i);
      if (task.days && task.days.length && task.days.indexOf(d.getDay()) === -1) continue;
      var cand = new Date(d.getFullYear(), d.getMonth(), d.getDate(), +parts[0], +parts[1], 0, 0);
      if (cand.getTime() > Date.now()) return cand;
    }
    return null;
  }

  function scheduleTaskNotification(task) {
    var ln = getLN();
    if (!ln || !settings.notificationsEnabled) return Promise.resolve();
    if (!task.notifId) { task.notifId = notifId(); save(KEY_TASKS, tasks); }
    var at = nextOccurrence(task);
    if (!at) return Promise.resolve();
    return ln.schedule({ notifications: [{
      id: task.notifId,
      title: 'Waktunya: ' + task.title + ' 🕐',
      body: pick(CHEERS),
      schedule: { at: at, repeats: true, every: 'day' },
      channelId: 'jadwal',
      extra: { taskId: task.id }
    }] }).catch(function (e) { console.warn('Gagal menjadwalkan notifikasi', e); });
  }
  function cancelTaskNotification(task) {
    var ln = getLN();
    if (!ln || !task.notifId) return Promise.resolve();
    return ln.cancel({ notifications: [{ id: task.notifId }] }).catch(function () {});
  }
  function scheduleDailyReminder() {
    var ln = getLN();
    if (!ln || !settings.notificationsEnabled || !settings.dailyReminderEnabled) return Promise.resolve();
    var parts = (settings.dailyReminderTime || '20:00').split(':');
    var now = new Date();
    var at = new Date(now.getFullYear(), now.getMonth(), now.getDate(), +parts[0], +parts[1], 0, 0);
    if (at.getTime() <= Date.now()) at = addDays(at, 1);
    return ln.schedule({ notifications: [{
      id: 999001,
      title: 'Jadwal hari ini belum selesai 👀',
      body: pick(CHEERS),
      schedule: { at: at, repeats: true, every: 'day' },
      channelId: 'jadwal'
    }] }).catch(function (e) { console.warn('Gagal menjadwalkan pengingat harian', e); });
  }
  function cancelDailyReminder() {
    var ln = getLN();
    if (!ln) return Promise.resolve();
    return ln.cancel({ notifications: [{ id: 999001 }] }).catch(function () {});
  }
  function rescheduleAllNotifications() {
    var ln = getLN();
    if (!ln) return;
    if (!settings.notificationsEnabled) { ln.cancel({ notifications: tasks.map(function (t) { return { id: t.notifId || 0 }; }).concat([{ id: 999001 }]) }).catch(function () {}); return; }
    ln.requestPermissions().then(function () {
      return ln.createChannel({ id: 'jadwal', name: 'Pengingat Jadwal', description: 'Pengingat tugas harian', importance: 4, vibration: true });
    }).then(function () {
      var chain = Promise.resolve();
      tasks.forEach(function (t) { chain = chain.then(function () { return scheduleTaskNotification(t); }); });
      return chain.then(function () { return scheduleDailyReminder(); });
    }).catch(function (e) { console.warn('Notifikasi Capacitor belum siap', e); });
  }

  function browserNotify(title, body) {
    if (!('Notification' in window)) { toast(title + ' — ' + body); return; }
    if (Notification.permission === 'granted') {
      try { new Notification(title, { body: body }); } catch (e) { toast(title + ' — ' + body); }
    } else if (Notification.permission !== 'denied') {
      Notification.requestPermission().then(function (p) { if (p === 'granted') { try { new Notification(title, { body: body }); } catch (e) {} } });
    }
    toast(title + ' — ' + body);
  }

  function testNotification() {
    if (!settings.notificationsEnabled) { toast('Notifikasi sedang nonaktif. Aktifkan dulu di atas.'); return; }
    var title = 'Tes pengingat 🔔';
    var body = pick(CHEERS);
    var ln = getLN();
    if (ln) {
      ln.requestPermissions().then(function () {
        return ln.schedule({ notifications: [{ id: 999002, title: title, body: body, schedule: { at: new Date(Date.now() + 5000) }, channelId: 'jadwal' }] });
      }).then(function () { toast('Tes dikirim — notifikasi akan muncul dalam 5 detik, walau aplikasi ditutup.'); })
        .catch(function () { toast('Gagal mengirim tes. Cek izin notifikasi di Pengaturan HP.'); });
    } else {
      browserNotify(title, body);
    }
  }

  // Fallback saat aplikasi dibuka di browser: cek tiap menit apakah ada tugas yang jamnya tiba.
  function checkDueInApp() {
    if (!settings.notificationsEnabled) return;
    var now = new Date();
    var s = todayStr();
    tasksForDate(now).forEach(function (t) {
      var parts = (t.time || '07:00').split(':');
      var due = new Date(now.getFullYear(), now.getMonth(), now.getDate(), +parts[0], +parts[1], 0, 0);
      var diffMin = Math.round((now.getTime() - due.getTime()) / 60000);
      if (diffMin >= 0 && diffMin < 2 && !(checks[s] && checks[s][t.id])) {
        var key = s + ':' + t.id;
        if (!reminded[key]) {
          reminded[key] = true; save(KEY_REMINDED, reminded);
          if (!isCapacitor()) browserNotify('Waktunya: ' + t.title + ' 🕐', pick(CHEERS));
          else toast('Waktunya: ' + t.title + ' — ' + pick(CHEERS));
        }
      }
    });
  }

  // ---------- navigasi & event ----------
  document.querySelectorAll('nav button').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('nav button').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      document.querySelectorAll('.page').forEach(function (p) { p.classList.remove('active'); });
      document.getElementById('page-' + btn.getAttribute('data-page')).classList.add('active');
      window.scrollTo(0, 0);
      if (btn.getAttribute('data-page') === 'recap') renderRecap();
      if (btn.getAttribute('data-page') === 'plank') renderPlank();
    });
  });

  document.getElementById('btn-add').addEventListener('click', function () { openModal(null); });
  document.getElementById('btn-cancel-modal').addEventListener('click', closeModal);
  document.getElementById('modal-back').addEventListener('click', function (e) { if (e.target === this) closeModal(); });
  document.getElementById('btn-prev-day').addEventListener('click', function () { selectedDate = addDays(selectedDate, -1); renderToday(); });
  document.getElementById('btn-next-day').addEventListener('click', function () { selectedDate = addDays(selectedDate, 1); renderToday(); });
  document.getElementById('date-picker').addEventListener('change', function (e) {
    if (e.target.value) { selectedDate = parseDate(e.target.value); renderToday(); }
  });

  document.getElementById('task-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var id = document.getElementById('f-id').value;
    var title = document.getElementById('f-title').value.trim();
    if (!title) return;
    var data = {
      title: title,
      time: document.getElementById('f-time').value || '07:00',
      category: document.getElementById('f-category').value,
      priority: document.getElementById('f-priority').value,
      days: selectedDays.slice().sort()
    };
    if (id) {
      var t = tasks.find(function (x) { return x.id === id; });
      if (t) {
        cancelTaskNotification(t);
        t.title = data.title; t.time = data.time; t.category = data.category; t.priority = data.priority; t.days = data.days;
        save(KEY_TASKS, tasks);
        scheduleTaskNotification(t).then(function () { renderAll(); });
      }
    } else {
      var nt = { id: uid(), notifId: notifId(), title: data.title, time: data.time, category: data.category, priority: data.priority, days: data.days };
      tasks.push(nt);
      save(KEY_TASKS, tasks);
      scheduleTaskNotification(nt).then(function () { renderAll(); });
    }
    closeModal();
    renderAll();
    toast('Jadwal disimpan. Pengingat dijadwalkan di jam ' + data.time + '.');
  });

  document.getElementById('plank-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var d = document.getElementById('plank-date').value;
    var m = parseInt(document.getElementById('plank-min').value, 10) || 0;
    var s = parseInt(document.getElementById('plank-sec').value, 10) || 0;
    if (!d) { toast('Pilih tanggal dulu.'); return; }
    if (m < 0) m = 0; if (m > 59) m = 59;
    if (s < 0) s = 0; if (s > 59) s = 59;
    var total = m * 60 + s;
    if (total <= 0) { toast('Durasi plank harus lebih dari 0.'); return; }
    var prevBest = plankRecords.length ? Math.max.apply(null, plankRecords.map(function (r) { return r.seconds; })) : 0;
    plankRecords.push({ id: uid(), date: d, seconds: total, ts: Date.now() });
    save(KEY_PLANK, plankRecords);
    renderAll();
    if (total > prevBest) toast('Rekor baru! 🎉 Plank ' + fmtDuration(total) + ' tersimpan.');
    else toast('Plank ' + fmtDuration(total) + ' tersimpan.');
  });

  document.getElementById('notes-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var taskId = document.getElementById('n-task-id').value;
    var d = document.getElementById('n-date').value;
    var text = document.getElementById('n-text').value.trim();
    if (!taskId || !d) { toast('Pilih tanggal dulu.'); return; }
    if (!text) { toast('Tulis catatan dulu.'); return; }
    notes.push({ id: uid(), taskId: taskId, date: d, text: text, ts: Date.now() });
    save(KEY_NOTES, notes);
    document.getElementById('n-text').value = '';
    renderNotesList();
    renderToday();
    toast('Catatan disimpan.');
  });
  document.getElementById('btn-close-notes').addEventListener('click', closeNotes);
  document.getElementById('notes-modal-back').addEventListener('click', function (e) { if (e.target === this) closeNotes(); });

  document.getElementById('btn-save-settings').addEventListener('click', function () {
    settings.notificationsEnabled = document.getElementById('set-notif').checked;
    settings.dailyReminderEnabled = document.getElementById('set-daily').checked;
    settings.dailyReminderTime = document.getElementById('set-daily-time').value || '20:00';
    save(KEY_SETTINGS, settings);
    if (settings.notificationsEnabled) rescheduleAllNotifications();
    else { cancelDailyReminder(); }
    renderSettings();
    toast('Pengaturan disimpan.');
  });
  document.getElementById('set-notif').addEventListener('change', function () {
    settings.notificationsEnabled = this.checked; save(KEY_SETTINGS, settings);
    if (this.checked) rescheduleAllNotifications();
  });
  document.getElementById('btn-test-notif').addEventListener('click', testNotification);

  document.getElementById('btn-sample').addEventListener('click', function () {
    if (tasks.length && !confirm('Tambah 2 tugas contoh ke daftar yang sudah ada?')) return;
    tasks.push(
      { id: uid(), notifId: notifId(), title: 'Olahraga pagi', time: '06:30', category: 'Olahraga', priority: 'Tinggi', days: [1, 2, 3, 4, 5, 6, 0] },
      { id: uid(), notifId: notifId(), title: 'Belajar 30 menit', time: '19:00', category: 'Belajar', priority: 'Sedang', days: [1, 2, 3, 4, 5] }
    );
    save(KEY_TASKS, tasks);
    renderAll();
    rescheduleAllNotifications();
    toast('2 tugas contoh ditambahkan. Hapus dari daftar kalau tidak perlu.');
  });

  // ---------- catatan tugas ----------
  var notesTaskId = null;
  function notesForTask(taskId) {
    return notes.filter(function (n) { return n.taskId === taskId; }).sort(function (a, b) {
      if (a.date === b.date) return (b.ts || 0) - (a.ts || 0);
      return a.date < b.date ? 1 : -1;
    });
  }
  function openNotes(taskId) {
    var t = tasks.find(function (x) { return x.id === taskId; });
    if (!t) return;
    notesTaskId = taskId;
    document.getElementById('notes-modal-title').textContent = 'Catatan: ' + t.title;
    document.getElementById('notes-modal-sub').textContent = 'Catatan tersimpan per tugas, lengkap dengan tanggal.';
    document.getElementById('n-task-id').value = taskId;
    var d = document.getElementById('n-date');
    if (!d.value) d.value = todayStr();
    document.getElementById('n-text').value = '';
    renderNotesList();
    document.getElementById('notes-modal-back').classList.add('show');
  }
  function closeNotes() {
    document.getElementById('notes-modal-back').classList.remove('show');
    notesTaskId = null;
  }
  function renderNotesList() {
    var box = document.getElementById('notes-list');
    var list = notesTaskId ? notesForTask(notesTaskId) : [];
    if (!list.length) {
      box.innerHTML = '<div class="empty">Belum ada catatan untuk tugas ini.</div>';
      return;
    }
    box.innerHTML = list.map(function (n) {
      return '<div class="recap-row"><span>' + fmtDateLong(parseDate(n.date)) + '</span><span class="note-text">' + esc(n.text) + '</span>' +
        '<button class="icon-btn" type="button" data-note-del="' + n.id + '" title="Hapus">🗑️</button></div>';
    }).join('');
    box.querySelectorAll('[data-note-del]').forEach(function (b) {
      b.addEventListener('click', function () { deleteNote(b.getAttribute('data-note-del')); });
    });
  }
  function deleteNote(id) {
    if (!confirm('Hapus catatan ini?')) return;
    notes = notes.filter(function (x) { return x.id !== id; });
    save(KEY_NOTES, notes);
    renderNotesList();
    renderToday();
  }

  // ---------- ekspor data ----------
  // Di APK, tombol download <a download> tidak jalan di WebView Android,
  // jadi data ditulis ke file lalu dibagikan lewat menu berbagi bawaan HP.
  function downloadFallback(data, filename) {
    try {
      var blob = new Blob([data], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
      toast('Backup diunduh sebagai ' + filename + '.');
    } catch (e) {
      toast('Gagal mengekspor data. Coba lagi.');
    }
  }
  function copyFallback(data) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(data).then(function () {
        toast('Tidak bisa berbagi file — data backup sudah disalin, tempel di catatan.');
      }, function () { downloadFallback(data, 'jadwal-harian-backup.json'); });
    } else {
      downloadFallback(data, 'jadwal-harian-backup.json');
    }
  }
  function exportData() {
    var data = JSON.stringify({ tasks: tasks, checks: checks, settings: settings, plank: plankRecords, notes: notes }, null, 2);
    var filename = 'jadwal-harian-backup.json';
    var FS = null, SH = null;
    try {
      if (window.Capacitor && window.Capacitor.Plugins) {
        FS = window.Capacitor.Plugins.Filesystem;
        SH = window.Capacitor.Plugins.Share;
      }
    } catch (e) {}
    if (FS && SH) {
      FS.writeFile({ path: filename, data: data, directory: 'CACHE' }).then(function (res) {
        return SH.share({ title: 'Backup Jadwal Harian', text: 'Backup data Jadwal Harian', url: res.uri, dialogTitle: 'Simpan / bagikan backup' });
      }).then(function () {
        toast('Backup dibagikan — pilih Simpan ke Files / Drive dari menu berbagi.');
      }).catch(function () {
        copyFallback(data);
      });
      return;
    }
    downloadFallback(data, filename);
  }
  document.getElementById('btn-export').addEventListener('click', exportData);

  // ---------- impor data (dari file backup hasil Ekspor) ----------
  document.getElementById('btn-import').addEventListener('click', function () {
    document.getElementById('import-file').click();
  });
  document.getElementById('import-file').addEventListener('change', function (e) {
    var f = e.target.files && e.target.files[0];
    if (!f) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var data = JSON.parse(reader.result);
        if (!data || !Array.isArray(data.tasks)) throw new Error('bad backup');
        tasks = data.tasks;
        checks = data.checks || {};
        if (data.settings) settings = data.settings;
        plankRecords = Array.isArray(data.plank) ? data.plank : [];
        notes = Array.isArray(data.notes) ? data.notes : [];
        saveAll();
        renderAll();
        rescheduleAllNotifications();
        toast('Data berhasil diimpor (' + tasks.length + ' tugas).');
      } catch (err) {
        toast('File backup tidak valid — impor dibatalkan.');
      }
      e.target.value = '';
    };
    reader.readAsText(f);
  });

  document.getElementById('btn-clear').addEventListener('click', function () {
    if (!confirm('Hapus SEMUA tugas, centang, catatan plank, catatan tugas, dan riwayat? Tindakan ini tidak bisa dibatalkan.')) return;
    tasks = []; checks = {}; reminded = {}; plankRecords = []; notes = [];
    saveAll();
    renderAll();
    toast('Semua data dihapus.');
  });

  // ---------- mulai ----------
  renderAll();
  rescheduleAllNotifications();
  checkDueInApp();
  setInterval(checkDueInApp, 60000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { renderAll(); checkDueInApp(); } });
})();
