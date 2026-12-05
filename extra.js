/* extra.js — Ramadan, Quran (text + Yasser Ad-Dussary audio), Adhkar, Du'a */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var PQ = window.__pq || {};
  var S = PQ.S || {};
  var AUDIO_BASE = 'https://everyayah.com/data/Yasser_Ad-Dussary_128kbps/';

  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function pad3(n) { n = '' + n; while (n.length < 3) n = '0' + n; return n; }
  function esc(s) { return ('' + s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function todayParts() { return PQ.today || { y: new Date().getFullYear(), m: new Date().getMonth() + 1, d: new Date().getDate() }; }

  /* ---------------- hijri ---------------- */
  function hijParts(y, m, d) {
    var off = +(S.hj || 0);
    if (PQ.hijEg) return PQ.hijEg(y, m, d, off);
    var dt = new Date(Date.UTC(y, m - 1, d + off, 12));
    try {
      var p = new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura-nu-latn', { timeZone: 'UTC', day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(dt), r = {};
      p.forEach(function (x) { r[x.type] = x.value; });
      return { y: +r.year, m: +r.month, d: +r.day };
    } catch (e) { return { y: 0, m: 0, d: 0 }; }
  }
  var HMONTH = (PQ.HM && PQ.HM.length === 13) ? PQ.HM : ['', 'محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
  var GMONTH = ['', 'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

  /* ---------------- prayer times helpers ---------------- */
  function timesFor(y, m, d) { try { return PQ.calc(y, m, d); } catch (e) { return null; } }
  function fmt(t) { try { return PQ.fmtTime(t, (S.loc || {}).tz || 'Africa/Cairo'); } catch (e) { return '—'; } }

  /* ================= RAMADAN ================= */
  var RKEY = 'ramadan-v1';
  var R = lsGet(RKEY, { y: 0, days: {} });

  function ramadanState() {
    var t = todayParts(), h = hijParts(t.y, t.m, t.d);
    var inRamadan = h.m === 9;
    var ramYear = h.y;
    if (R.y !== ramYear) { R = { y: ramYear, days: {} }; lsSet(RKEY, R); }
    return { h: h, inRamadan: inRamadan, day: inRamadan ? h.d : 0 };
  }

  // the next 1 Ramadan, recomputed whenever the day or the manual adjustment changes
  var RC = { key: '', left: -1, g: null, h: null };
  function ramadanStartInfo() {
    var t = todayParts(), key = t.y + '-' + t.m + '-' + t.d + '|' + (+(S.hj || 0));
    if (RC.key === key) return RC;
    RC = { key: key, left: -1, g: null, h: null };
    if (!PQ.jdn || !PQ.fromJdn) return RC;
    var j0 = PQ.jdn(t.y, t.m, t.d);
    for (var i = 0; i < 430; i++) {
      var g = PQ.fromJdn(j0 + i), h = hijParts(g.y, g.m, g.d);
      if (h.m === 9 && h.d === 1) { RC = { key: key, left: i, g: g, h: h }; return RC; }
    }
    return RC;
  }
  function renderRamadan() {
    var st = ramadanState(), t = todayParts();
    $('r_hij').textContent = st.h.d ? (st.h.d + ' ' + HMONTH[st.h.m] + ' ' + st.h.y + ' هـ') : '';
    var now = new Date();
    var card = $('r_card'), track = $('r_track'), pre = $('r_pre'), ifta = $('r_ifta');
    var info = ramadanStartInfo();
    // the eve: today is the last day of Sha'ban, tonight is the first tarawih, tomorrow the first fast
    var eve = !st.inRamadan && info.left === 1;

    if (!st.inRamadan && !eve) {
      // before Ramadan: one big countdown, and no tracker yet
      if (track) track.style.display = 'none';
      if (pre) pre.style.display = '';
      if (ifta) ifta.style.display = '';
      var big, sub1 = '';
      if (info.left === 0) big = 'رمضان النهاردة';
      else if (info.left === 2) big = 'بعد بكرة رمضان';
      else if (info.left > 2) big = 'فاضل ' + info.left + ' يوم';
      else big = '—';
      if (info.g) sub1 = 'أول يوم ' + info.g.d + ' ' + GMONTH[info.g.m] + ' ' + info.g.y;
      card.innerHTML = '<div class="pat"></div><div class="lbl">باقي على رمضان</div>' +
        '<div class="big2">' + big + '</div>' +
        (sub1 ? '<div class="sub2"><span>' + sub1 + '</span><span>' + info.h.y + ' هـ</span></div>' : '');
      return;
    }

    if (track) track.style.display = '';
    if (pre) pre.style.display = 'none';
    if (ifta) ifta.style.display = st.inRamadan ? 'none' : '';
    var tt = timesFor(t.y, t.m, t.d);
    if (!tt) { card.innerHTML = '<div class="pat"></div><div class="lbl">رمضان</div><div class="big">—</div>'; return; }

    if (eve) {
      // the night of the first tarawih: say it plainly, and open the tracker for tomorrow's fast
      card.innerHTML = '<div class="pat"></div><div class="lbl">ليلة أول رمضان ' + info.h.y + ' هـ</div>' +
        '<div class="big2">التراويح الليلة</div>' +
        '<div class="sub2"><span>العشاء ' + fmt(tt.isha) + '</span><span>بكرة أول يوم صيام</span></div>';
    } else {
      // countdown: to maghrib (iftar) if before it, else to fajr tomorrow (suhoor)
      var maghrib = tt.maghrib, fajr = tt.fajr;
      var target, label, start, end;
      if (now < maghrib) {
        target = maghrib; label = 'باقي على الإفطار'; start = fajr; end = maghrib;
      } else {
        var nx = new Date(Date.UTC(t.y, t.m - 1, t.d + 1, 12));
        var tt2 = timesFor(nx.getUTCFullYear(), nx.getUTCMonth() + 1, nx.getUTCDate());
        target = tt2 ? tt2.fajr : new Date(now.getTime() + 3600000); label = 'باقي على السحور'; start = maghrib; end = target;
      }
      var ms = target - now; if (ms < 0) ms = 0;
      var hh = Math.floor(ms / 3600000), mm = Math.floor(ms % 3600000 / 60000), ss = Math.floor(ms % 60000 / 1000);
      var f = (now - start) / (end - start); if (!isFinite(f)) f = 0;
      card.innerHTML = '<div class="pat"></div><div class="lbl">' + label + '</div>' +
        '<div class="big">' + pad(hh) + ':' + pad(mm) + ':' + pad(ss) + '</div>' +
        '<div class="bar"><i style="width:' + Math.max(2, Math.min(100, f * 100)).toFixed(1) + '%"></i></div>' +
        '<div class="sub2"><span>الفجر ' + fmt(tt.fajr) + '</span><span>المغرب ' + fmt(tt.maghrib) + '</span></div>';
    }

    // stats
    var fCount = 0, qCount = 0, streak = 0;
    for (var i = 1; i <= 30; i++) { var d = R.days[i]; if (d && d.f) fCount++; if (d && d.q) qCount++; }
    var upto = st.day || 30;
    for (var j = upto; j >= 1; j--) { var dd = R.days[j]; if (dd && dd.f) streak++; else break; }
    $('r_stats').innerHTML =
      '<div class="stat"><b>' + fCount + '</b><small>يوم صمت</small></div>' +
      '<div class="stat"><b>' + qCount + '</b><small>ليلة قيام</small></div>' +
      '<div class="stat"><b>' + streak + '</b><small>متتالية</small></div>';

    // grid
    var g = '';
    for (var k = 1; k <= 30; k++) {
      var rec = R.days[k] || {};
      var isToday = st.inRamadan ? (k === st.day) : (eve && k === 1);
      var cls = 'g30b' + (rec.f ? ' f' : '') + (rec.q ? ' q' : '') + (isToday ? ' today' : '');
      var dis = st.inRamadan ? ((st.day && k > st.day) ? ' disabled' : '') : (eve ? (k === 1 ? '' : ' disabled') : ' disabled');
      g += '<button class="' + cls + '" data-d="' + k + '"' + dis + '>' + k + '<span class="dot" data-q="' + k + '"></span></button>';
    }
    $('r_grid').innerHTML = g;
    Array.prototype.forEach.call($('r_grid').querySelectorAll('button'), function (b) {
      b.onclick = function (ev) {
        var day = +b.dataset.d;
        var isDot = ev.target && ev.target.classList && ev.target.classList.contains('dot');
        var rec = R.days[day] || {};
        if (isDot) { rec.q = rec.q ? 0 : 1; } else { rec.f = rec.f ? 0 : 1; }
        R.days[day] = rec; lsSet(RKEY, R); renderRamadan();
      };
    });

    $('r_note').textContent = eve
      ? 'التراويح الليلة بعد العشاء، وبكرة أول يوم رمضان · تقدر تسجّل صيام بكرة من دلوقتي'
      : 'اليوم ' + st.day + ' من رمضان · سجّل صيامك وقيامك كل يوم';
  }

  /* ================= QURAN ================= */
  var QV = { verses: null, bySura: null, view: 'list', sura: 0, sub: 'sura' };
  var Q = window.QMETA;

  function parseQuran() {
    if (QV.verses) return QV.verses;
    var raw = (window.QURAN_TEXT || '').split('\n'), out = [], bySura = {};
    for (var i = 0; i < raw.length; i++) {
      var ln = raw[i]; if (!ln) continue;
      var p = ln.split('|'); if (p.length < 3) continue;
      var s = +p[0], a = +p[1], tx = p.slice(2).join('|');
      out.push({ s: s, a: a, t: tx });
      (bySura[s] = bySura[s] || []).push(tx);
    }
    QV.verses = out; QV.bySura = bySura;
    return out;
  }

  /* ---- audio store (IndexedDB) ---- */
  var DB = null;
  function db() {
    return new Promise(function (res, rej) {
      if (DB) return res(DB);
      var r = indexedDB.open('salat-audio', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('aud'); };
      r.onsuccess = function () { DB = r.result; res(DB); };
      r.onerror = function () { rej(r.error); };
    });
  }
  function idbGet(k) { return db().then(function (d) { return new Promise(function (res) { var t = d.transaction('aud', 'readonly').objectStore('aud').get(k); t.onsuccess = function () { res(t.result); }; t.onerror = function () { res(null); }; }); }); }
  function idbPut(k, v) { return db().then(function (d) { return new Promise(function (res, rej) { var t = d.transaction('aud', 'readwrite').objectStore('aud').put(v, k); t.onsuccess = function () { res(true); }; t.onerror = function () { rej(t.error); }; }); }); }
  function idbDel(k) { return db().then(function (d) { return new Promise(function (res) { var t = d.transaction('aud', 'readwrite').objectStore('aud').delete(k); t.onsuccess = function () { res(true); }; t.onerror = function () { res(false); }; }); }); }

  var NAT = !!(window.NativeBridge && window.NativeBridge.saveSurah);
  function natSummary() {
    try { if (NAT) return JSON.parse(window.NativeBridge.downloaded() || '{}'); } catch (e) { }
    return null;
  }
  function mergeNative() {
    var sm = natSummary(); if (!sm) return;
    for (var k in sm) {
      var s = +k;
      if (sm[k] >= (Q.surahs[s - 1] || {}).ayas) DL[s] = 1;
    }
  }
  window.__dlProgress = function (s, done, total) {
    var btn = document.querySelector('[data-dl="' + s + '"]');
    if (btn) btn.innerHTML = done < 0 ? '<span style="font-size:11px">!</span>' : '<span style="font-size:11px">' + Math.round(done / total * 100) + '%</span>';
    var b2 = $('q_dl2');
    if (b2 && QV.sura === s) b2.textContent = done < 0 ? 'فشل التحميل' : Math.round(done / total * 100) + '%';
    if (done >= total) {
      DL[s] = 1; lsSet(DLKEY, DL);
      if (QV.view === 'read' && QV.sura === s) renderReader(); else if (QV.view === 'list') renderQuran();
    }
  };
  var DLKEY = 'quran-dl-v1';
  var DL = lsGet(DLKEY, {});
  function mb(b) { return b >= 1048576 ? (b / 1048576).toFixed(b > 10485760 ? 0 : 1) + ' ميجا' : Math.round(b / 1024) + ' كيلو'; }
  function surahSize(s) { return (Q && Q.sizes && Q.sizes[s]) || 0; }

  function ayahURL(s, a) { return AUDIO_BASE + pad3(s) + pad3(a) + '.mp3'; }

  function renderQuran() {
    if (QV.view === 'read') return renderReader();
    parseQuran();
    mergeNative();
    $('q_title').textContent = 'المصحف';
    $('q_sub').textContent = 'نص كامل على الجهاز · تلاوة ياسر الدوسري';
    var h = '<div class="srch"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>' +
      '<input id="q_search" placeholder="ابحث في السور أو في نص القرآن" autocomplete="off"></div>' +
      '<div class="sub"><button data-s="sura" class="on">السور</button><button data-s="juz">الأجزاء</button></div><div id="q_list"></div>';
    $('q_body').innerHTML = h;
    Array.prototype.forEach.call($('q_body').querySelectorAll('.sub button'), function (b) {
      b.onclick = function () { QV.sub = b.dataset.s; renderQuran(); };
    });
    if (QV.sub === 'juz') renderJuz();
    else renderSuraList('');
    var si = $('q_search');
    si.oninput = function () { if (QV.sub === 'juz') { QV.sub = 'sura'; renderQuran(); si = $('q_search'); si.value = this.value; } renderSuraList(si.value); };
  }

  function normAr(s) {
    return (s || '').replace(/[\u064B-\u0652\u0670\u0640\u06D6-\u06ED]/g, '')
      .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627').replace(/\u0649/g, '\u064A').replace(/\u0629/g, '\u0647');
  }
  function searchVerses(q) {
    var nq = normAr(q), out = [];
    if (nq.length < 2) return out;
    var vs = QV.verses || parseQuran();
    for (var i = 0; i < vs.length && out.length < 40; i++) {
      if (normAr(vs[i].t).indexOf(nq) >= 0) out.push(vs[i]);
    }
    return out;
  }
  function renderSuraList(q) {
    var rows = '', n = 0;
    for (var i = 1; i <= 114; i++) {
      var s = Q.surahs[i - 1];
      if (q && s.name.indexOf(q) < 0 && ('' + i) !== q) continue;
      n++;
      var done = DL[i];
      var sz = surahSize(i);
      rows += '<div class="row2"><div class="b">' + i + '</div><div class="g" data-open="' + i + '"><b>' + esc(s.name) + '</b><small>' + s.type + ' · ' + s.ayas + ' آية · ' + mb(sz) + '</small></div>' +
        '<button class="dl' + (done ? ' done' : '') + '" data-dl="' + i + '" aria-label="تحميل">' +
        (done ? '<svg viewBox="0 0 24 24"><path d="M5 13l4 4L19 7"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg>') + '</button></div>';
    }
    var hits = q ? searchVerses(q) : [];
    var hitHtml = '';
    if (hits.length) {
      hitHtml = '<div class="hint" style="text-align:right;padding:6px 20px 8px">نتائج في نص القرآن (' + hits.length + ')</div>';
      hits.forEach(function (v) {
        hitHtml += '<div class="dcard" data-ayah="' + v.s + ':' + v.a + '"><div class="tx" style="font-size:17px">' + v.t + '</div>' +
          '<div class="src">' + esc(Q.surahs[v.s - 1].name) + ' · آية ' + v.a + '</div></div>';
      });
    }
    $('q_list').innerHTML = (rows ? rows : '') + hitHtml || '<div class="hint">مفيش نتائج</div>';
    Array.prototype.forEach.call($('q_list').querySelectorAll('[data-ayah]'), function (el) {
      el.onclick = function () { var p = el.dataset.ayah.split(':'); openSura(+p[0], +p[1]); };
    });
    Array.prototype.forEach.call($('q_list').querySelectorAll('[data-open]'), function (el) {
      el.onclick = function () { openSura(+el.dataset.open); };
    });
    Array.prototype.forEach.call($('q_list').querySelectorAll('[data-dl]'), function (el) {
      el.onclick = function (ev) { ev.stopPropagation(); toggleDownload(+el.dataset.dl, el); };
    });
  }

  function renderJuz() {
    var rows = '';
    for (var j = 1; j <= 30; j++) {
      var st = Q.juz[j - 1] || [1, 1];
      rows += '<div class="row2"><div class="b">' + j + '</div><div class="g" data-juz="' + j + '"><b>الجزء ' + j + '</b><small>يبدأ من ' + esc(Q.surahs[st[0] - 1].name) + ' · آية ' + st[1] + '</small></div></div>';
    }
    $('q_list').innerHTML = rows;
    Array.prototype.forEach.call($('q_list').querySelectorAll('[data-juz]'), function (el) {
      el.onclick = function () { var j = +el.dataset.juz, st = Q.juz[j - 1]; openSura(st[0], st[1]); };
    });
  }

  function openSura(s, fromAya) {
    QV.view = 'read'; QV.sura = s; QV.from = fromAya || 1;
    renderQuran();
  }

  function renderReader() {
    var s = QV.sura, meta = Q.surahs[s - 1], ay = QV.bySura[s] || parseQuran() && QV.bySura[s] || [];
    $('q_title').textContent = meta.name;
    $('q_sub').textContent = meta.type + ' · ' + meta.ayas + ' آية · ' + mb(surahSize(s));
    var h = '<div class="sub" style="justify-content:space-between">' +
      '<button id="q_back">‹ كل السور</button>' +
      '<button id="q_play">▶ تلاوة السورة</button>' +
      '<button id="q_dl2" class="' + (DL[s] ? 'on' : '') + '">' + (DL[s] ? 'محفوظة ✓' : 'تحميل') + '</button></div>';
    if (s !== 1 && s !== 9) h += '<div class="bism">بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ</div>';
    h += '<div id="q_ayat" class="mushaf">';
    for (var i = 0; i < ay.length; i++) {
      h += '<span class="aya" id="ay_' + (i + 1) + '" data-a="' + (i + 1) + '">' + ay[i] +
           '<span class="an">' + (i + 1) + '</span></span> ';
    }
    h += '</div><div class="hint">السورة كاملة متصلة زي المصحف. اضغط على أي آية عشان تسمعها من عندها، والآية اللي بتتقرأ بتتظلل والصفحة بتوصلها لوحدها. التلاوة بصوت ياسر الدوسري.</div>';
    $('q_body').innerHTML = h;
    $('q_back').onclick = function () { stopAudio(); QV.view = 'list'; renderQuran(); };
    $('q_play').onclick = function () { playAyah(s, QV.from || 1); };
    $('q_dl2').onclick = function () { toggleDownload(s, $('q_dl2')); };
    Array.prototype.forEach.call($('q_ayat').querySelectorAll('.aya'), function (el) {
      el.onclick = function () { playAyah(s, +el.dataset.a); };
    });
    if (QV.from > 1) {
      var t = $('ay_' + QV.from); if (t) setTimeout(function () { t.scrollIntoView({ block: 'center' }); }, 60);
    }
  }

  /* ---- playback ---- */
  var AU = null, playing = null;
  function stopAudio() {
    if (AU) { try { AU.pause(); } catch (e) { } }
    playing = null;
    var b = $('qbar'); if (b) b.classList.remove('on');
    Array.prototype.forEach.call(document.querySelectorAll('.aya.on'), function (e) { e.classList.remove('on'); });
  }
  function highlight(a) {
    Array.prototype.forEach.call(document.querySelectorAll('.aya.on'), function (e) { e.classList.remove('on'); });
    var el = $('ay_' + a);
    if (!el) return;
    el.classList.add('on');
    var r = el.getBoundingClientRect(), vh = window.innerHeight || 640;
    if (r.top < vh * 0.22 || r.bottom > vh * 0.74) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  function playAyah(s, a) {
    if (!AU) { AU = new Audio(); AU.preload = 'auto'; }
    var key = pad3(s) + pad3(a);
    stopAudio();
    playing = { s: s, a: a };
    var bar = $('qbar');
    $('qbar_t').textContent = Q.surahs[s - 1].name + ' · آية ' + a;
    bar.classList.add('on');
    highlight(a);
    var npath = '';
    try { if (NAT) npath = window.NativeBridge.audioPath('' + s, '' + a) || ''; } catch (e) { }
    if (npath) { AU.src = npath; AU.play().catch(function () { }); return; }
    idbGet(key).then(function (blob) {
      if (blob) { AU.src = URL.createObjectURL(blob); AU.play().catch(function () { }); }
      else { AU.src = ayahURL(s, a); AU.play().catch(function () { $('qbar_t').textContent = 'محتاج إنترنت للتلاوة — أو نزّل السورة'; }); }
    });
    AU.onended = function () {
      if (!playing) return;
      var next = playing.a + 1;
      if (next <= Q.surahs[s - 1].ayas) playAyah(s, next);
      else stopAudio();
    };
  }
  $('qbar_stop') && ($('qbar_stop').onclick = stopAudio);

  /* ---- download ---- */
  var dlBusy = {};
  function toggleDownload(s, btn) {
    if (dlBusy[s]) return;
    if (DL[s]) {
      if (!confirm('تحذف تلاوة ' + Q.surahs[s - 1].name + ' المحفوظة؟')) return;
      if (NAT) {
        try { window.NativeBridge.deleteSurah('' + s); } catch (e) { }
        delete DL[s]; lsSet(DLKEY, DL); toast('اتحذفت');
        if (QV.view === 'read') renderReader(); else renderQuran();
        return;
      }
      var n = Q.surahs[s - 1].ayas, ps = [];
      for (var i = 1; i <= n; i++) ps.push(idbDel(pad3(s) + pad3(i)));
      Promise.all(ps).then(function () { delete DL[s]; lsSet(DLKEY, DL); toast('اتحذفت'); if (QV.view === 'read') renderReader(); else renderQuran(); });
      return;
    }
    if (!confirm('تنزيل تلاوة ' + Q.surahs[s - 1].name + '؟ الحجم حوالي ' + mb(surahSize(s)) + '.')) return;
    if (NAT) {
      try { window.NativeBridge.saveSurah('' + s, Q.surahs[s - 1].ayas); } catch (e) { }
      toast('بدأ التنزيل…');
      if (btn) btn.innerHTML = '<span style="font-size:11px">0%</span>';
      return;
    }
    dlBusy[s] = true;
    var total = Q.surahs[s - 1].ayas, done = 0, failed = 0;
    btn.classList.remove('done');
    btn.innerHTML = '<span style="font-size:11px">0%</span>';
    function step(a) {
      if (a > total) return Promise.resolve();
      var key = pad3(s) + pad3(a);
      return idbGet(key).then(function (ex) {
        if (ex) return;
        return fetch(ayahURL(s, a)).then(function (r) {
          if (!r.ok) throw new Error('http');
          return r.blob();
        }).then(function (b) { return idbPut(key, b); }).catch(function () { failed++; });
      }).then(function () {
        done++;
        btn.innerHTML = '<span style="font-size:11px">' + Math.round(done / total * 100) + '%</span>';
        return step(a + 1);
      });
    }
    step(1).then(function () {
      dlBusy[s] = false;
      if (failed) { toast('فشل تحميل ' + failed + ' آية، جرّب تاني'); renderQuran(); return; }
      DL[s] = 1; lsSet(DLKEY, DL);
      toast('اتحفظت تلاوة ' + Q.surahs[s - 1].name);
      if (QV.view === 'read') renderReader(); else renderQuran();
    });
  }
  function toast(msg) {
    var t = $('toast'); if (!t) return;
    $('toastmsg').textContent = msg; t.style.display = 'flex';
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.style.display = 'none'; }, 2600);
  }

  /* ================= ADHKAR ================= */
  var AV = { cat: 0 };
  var CKEY = 'adhkar-cnt-v1';
  var CNT = lsGet(CKEY, { d: '', v: {} });
  function cntToday() {
    var t = todayParts(), k = t.y + '-' + t.m + '-' + t.d;
    if (CNT.d !== k) { CNT = { d: k, v: {} }; lsSet(CKEY, CNT); }
    return CNT;
  }
  function renderAdhkar() {
    if (AV.cat) return renderAdhkarCat();
    $('a_title').textContent = 'الأذكار';
    $('a_sub').textContent = 'أذكار الصباح والمساء والصلاة والنوم والسفر وغيرها';
    var h = '<div class="srch"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>' +
      '<input id="a_search" placeholder="ابحث عن ذكر أو باب" autocomplete="off"></div><div id="a_list"></div>';
    $('a_body').innerHTML = h;
    listAdhkar('');
    $('a_search').oninput = function () { listAdhkar(this.value); };
  }
  function listAdhkar(q) {
    var rows = '';
    (window.ADHKAR || []).forEach(function (c) {
      if (q) {
        var hit = c.name.indexOf(q) >= 0 || c.items.some(function (i) { return i.t.indexOf(q) >= 0; });
        if (!hit) return;
      }
      rows += '<div class="acat" data-c="' + c.id + '"><div class="n">' + esc(c.name) + '<br><small>' + c.items.length + ' ذكر</small></div>' +
        '<svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></div>';
    });
    $('a_list').innerHTML = rows || '<div class="hint">مفيش نتائج</div>';
    Array.prototype.forEach.call($('a_list').querySelectorAll('[data-c]'), function (el) {
      el.onclick = function () { AV.cat = +el.dataset.c; renderAdhkar(); };
    });
  }
  function renderAdhkarCat() {
    var c = (window.ADHKAR || []).filter(function (x) { return x.id === AV.cat; })[0];
    if (!c) { AV.cat = 0; return renderAdhkar(); }
    $('a_title').textContent = c.name;
    $('a_sub').textContent = 'اضغط العدّاد كل ما تخلص الذكر';
    var st = cntToday(), h = '<div class="sub"><button id="a_back">‹ كل الأبواب</button></div>';
    c.items.forEach(function (it, i) {
      var k = c.id + '_' + i, left = st.v[k] == null ? it.c : st.v[k];
      h += '<div class="aitem"><div class="tx">' + esc(it.t) + '</div><div class="ft"><small>' + (it.c > 1 ? 'يتكرر ' + it.c + ' مرات' : 'مرة واحدة') + '</small>' +
        '<button class="cnt' + (left === 0 ? ' done' : '') + '" data-k="' + k + '" data-max="' + it.c + '">' + (left === 0 ? '✓' : left) + '</button></div></div>';
    });
    $('a_body').innerHTML = h;
    $('a_back').onclick = function () { AV.cat = 0; renderAdhkar(); };
    Array.prototype.forEach.call($('a_body').querySelectorAll('.cnt'), function (b) {
      b.onclick = function () {
        var k = b.dataset.k, max = +b.dataset.max, st2 = cntToday();
        var left = st2.v[k] == null ? max : st2.v[k];
        left = left > 0 ? left - 1 : 0;
        st2.v[k] = left; lsSet(CKEY, st2);
        b.textContent = left === 0 ? '✓' : left;
        b.classList.toggle('done', left === 0);
        if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) { }
      };
    });
  }

  /* ================= DUA ================= */
  var DV = { g: 0 };
  function renderDua() {
    var groups = window.DUA || [];
    if (!DV.g) DV.g = groups.length ? groups[0].id : 0;
    var cur = groups.filter(function (g) { return g.id === DV.g; })[0] || groups[0];
    var sub = '<div class="sub">' + groups.map(function (g) {
      return '<button data-g="' + g.id + '" class="' + (g.id === DV.g ? 'on' : '') + '">' + esc(g.name) + '</button>';
    }).join('') + '</div>';
    var body = cur ? cur.items.map(function (it) {
      return '<div class="dcard"><div class="tx">' + esc(it.t) + '</div><div class="src">' + esc(it.src) + '</div></div>';
    }).join('') : '';
    $('d_body').innerHTML = sub + body;
    Array.prototype.forEach.call($('d_body').querySelectorAll('[data-g]'), function (b) {
      b.onclick = function () { DV.g = b.dataset.g; renderDua(); };
    });
  }

  /* ================= back gesture ================= */
  window.__navBack = function () {
    if (document.querySelector('#v_quran.on') && QV.view === 'read') {
      stopAudio(); QV.view = 'list'; renderQuran(); return true;
    }
    if (document.querySelector('#v_adhkar.on') && AV.cat) {
      AV.cat = 0; renderAdhkar(); return true;
    }
    return false;
  };

  /* ================= hook ================= */
  window.__render = function (v) {
    if (v === 'ramadan') renderRamadan();
    else if (v === 'quran') { QV.view = 'list'; renderQuran(); }
    else if (v === 'adhkar') { AV.cat = 0; renderAdhkar(); }
    else if (v === 'dua') renderDua();
    else stopAudio();
  };
  window.__ramadanTick = function () { if (document.querySelector('#v_ramadan.on')) renderRamadan(); };
})();
