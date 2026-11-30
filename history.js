(function () {
  var D = window.LL_DATA, S = window.LL_STORE, L = window.LL, esc = L.esc;
  var body = document.getElementById('body');
  var view = 'time', armed = null, armTimer = null;

  function arm(key, cb) {
    if (armed === key) { armed = null; clearTimeout(armTimer); cb(); return; }
    armed = key; clearTimeout(armTimer);
    armTimer = setTimeout(function () { armed = null; draw(); }, 4000);
    draw();
  }

  function csv(list) {
    var rows = [['วันที่', 'ชื่อจุด', 'ละติจูด', 'ลองจิจูด', 'กลุ่มไลเคน', 'สัญญาณอากาศ', 'ความมั่นใจ', 'วิธี', 'พื้นผิว']];
    list.forEach(function (e) {
      var g = D.GROUPS[e.form];
      rows.push([new Date(e.ts).toISOString(), e.place || '', e.lat == null ? '' : e.lat, e.lon == null ? '' : e.lon, g ? g.en : e.form,
        D.LEVELS[e.level] ? D.LEVELS[e.level].label : '', D.CONF[e.confidence] || '', e.method || '', D.SUBSTRATES[e.substrate] || '']);
    });
    return '﻿' + rows.map(function (r) { return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n');
  }
  function download(list) {
    try {
      var blob = new Blob([csv(list)], { type: 'text/csv;charset=utf-8' }), a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'lichenlens-scans.csv';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    } catch (e) { /* ignore */ }
  }

  function empty() {
    return '<div class="empty"><div class="plate">' + window.LL_PLATE('foliose') + '</div><h2>ยังไม่มีการสแกน</h2>' +
      '<p style="margin:0;color:var(--ink-2)">เมื่อสแกนไลเคนแล้ว ผลจะถูกเก็บไว้ที่นี่ เพื่อดูย้อนหลังและเปรียบเทียบแต่ละจุด</p>' +
      '<a class="btn btn-primary" href="scan.html">' + L.icon('camera') + 'เริ่มสแกน</a>' +
      (S.available ? '' : '<p class="note warn">เบราว์เซอร์นี้ปิดการเก็บข้อมูล ประวัติจะไม่ถูกบันทึก</p>') + '</div>';
  }

  function summary(list) {
    var by = {}, places = {};
    list.forEach(function (e) { by[e.form] = (by[e.form] || 0) + 1; if (e.place) places[e.place] = 1; });
    var h = '<div class="sum"><span class="chip"><b>' + list.length + '</b> ครั้ง</span><span class="chip"><b>' + Object.keys(places).length + '</b> จุดที่ตั้งชื่อ</span>';
    D.FORMS.forEach(function (f) { if (by[f]) h += '<span class="chip">' + esc(D.GROUPS[f].th) + ' ' + by[f] + '</span>'; });
    return h + '</div>';
  }

  function timeView(list) {
    var h = '<ul class="list">';
    list.forEach(function (e) {
      var g = D.GROUPS[e.form], lv = D.LEVELS[e.level];
      h += '<li class="item"><img alt="' + (g ? 'ภาพไลเคน' + esc(g.th) : 'ภาพไลเคน') + '" src="' + (e.thumb || '') + '">' +
        '<div><h3>' + esc(g ? g.th : e.form) + ' <span class="badge ' + esc(e.level) + '">' + esc(lv ? lv.label : '') + '</span></h3>' +
        '<div class="sub">' + (e.place ? L.icon('pin') + ' ' + esc(e.place) : '<i>ยังไม่ระบุจุด</i>') + '<br>' + L.fmtDate(e.ts) + (e.lat != null ? ' · ' + e.lat + ', ' + e.lon : '') + '</div>' +
        (g ? '<details><summary>ลักษณะและข้อมูลกลุ่มนี้</summary><ul class="dots">' + g.traits.slice(0, 3).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul><p><b>พบได้ที่:</b> ' + esc(g.habitat) + '</p><p><b>ความทนมลพิษ:</b> ' + L.tolBar(g.tol) + ' ' + esc(g.tolLabel) + '</p><p><a href="library.html#' + g.id + '">ดูในคลังความรู้</a></p></details>' : '') +
        '<div class="inl" data-id="' + e.id + '"><input type="text" maxlength="60" placeholder="แก้ชื่อจุด" aria-label="แก้ชื่อจุด" value="' + esc(e.place || '') + '"><button class="btn btn-line btn-sm" data-act="place" type="button">บันทึก</button></div></div>' +
        '<div class="acts"><button class="btn btn-danger btn-sm" data-act="del" data-id="' + e.id + '" type="button">' + L.icon('trash') + (armed === 'd' + e.id ? 'ยืนยันลบ' : 'ลบ') + '</button></div></li>';
    });
    return h + '</ul>';
  }

  function spotView(list) {
    var map = {}, order = [];
    list.forEach(function (e) {
      var k = e.place || '';
      if (!map[k]) { map[k] = { place: k, n: 0, forms: {}, rank: 9, last: 0 }; order.push(k); }
      var m = map[k]; m.n++; m.forms[e.form] = 1; m.last = Math.max(m.last, e.ts);
      var lv = D.LEVELS[e.level]; if (lv && (m.rank === 9 || lv.rank > m.rank)) m.rank = lv.rank;
    });
    var rows = order.map(function (k) { return map[k]; }).sort(function (a, b) { return b.last - a.last; });
    var rev = {}; D.LEVEL_ORDER.forEach(function (id) { rev[D.LEVELS[id].rank] = id; });
    var h = '<div class="cmp-wrap"><table class="cmp spots"><thead><tr><th scope="col">จุด</th><th scope="col">สแกนแล้ว</th><th scope="col">กลุ่มที่พบ</th><th scope="col">สัญญาณดีที่สุดที่พบ</th><th scope="col">ล่าสุด</th></tr></thead><tbody>';
    rows.forEach(function (m) {
      var id = rev[m.rank], lv = D.LEVELS[id];
      h += '<tr><th scope="row">' + (m.place ? esc(m.place) : '<i>ยังไม่ระบุจุด</i>') + '</th><td>' + m.n + ' ครั้ง</td><td>' +
        Object.keys(m.forms).map(function (f) { return esc(D.GROUPS[f] ? D.GROUPS[f].th : f); }).join(', ') +
        '</td><td>' + (lv ? '<span class="badge ' + id + '">' + esc(lv.label) + '</span>' : '') + '</td><td>' + L.fmtDate(m.last) + '</td></tr>';
    });
    return h + '</tbody></table></div><p class="hint" style="margin-top:10px">ตั้งชื่อจุดในมุมมองตามเวลา เพื่อให้รวมรายการที่จุดเดียวกันได้</p>';
  }

  function draw() {
    var list = S.list();
    if (!list.length) { body.innerHTML = empty(); return; }
    var h = '<div class="hist-top"><div class="seg" role="group" aria-label="มุมมอง"><button type="button" data-v="time" aria-pressed="' + (view === 'time') + '">ตามเวลา</button><button type="button" data-v="spot" aria-pressed="' + (view === 'spot') + '">ตามจุด</button></div>' +
      '<div class="tools"><button class="btn btn-line btn-sm" id="exp" type="button">' + L.icon('download') + 'ส่งออก CSV</button><button class="btn btn-danger btn-sm" id="clr" type="button">' + L.icon('trash') + (armed === 'all' ? 'ยืนยันล้างทั้งหมด' : 'ล้างทั้งหมด') + '</button></div></div>';
    h += summary(list) + (view === 'time' ? timeView(list) : spotView(list));
    body.innerHTML = h;
  }

  body.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.getAttribute('data-v')) { view = b.getAttribute('data-v'); draw(); return; }
    if (b.id === 'exp') { download(S.list()); return; }
    if (b.id === 'clr') { arm('all', function () { S.clear(); draw(); }); return; }
    var act = b.getAttribute('data-act');
    if (act === 'del') { var id = b.getAttribute('data-id'); arm('d' + id, function () { S.remove(id); draw(); }); }
    if (act === 'place') {
      var box = b.closest('.inl'), v = box.querySelector('input').value.trim();
      S.update(box.getAttribute('data-id'), { place: v }); draw();
    }
  });
  draw();
})();
