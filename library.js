(function () {
  var D = window.LL_DATA, L = window.LL, esc = L.esc;
  var tabs = document.getElementById('tabs'), panel = document.getElementById('panel');
  var IDS = D.FORMS.concat(['compare']);
  var LABEL = { compare: 'ตารางเทียบ' };
  D.FORMS.forEach(function (f) { LABEL[f] = D.GROUPS[f].th; });

  tabs.innerHTML = IDS.map(function (id) {
    return '<button type="button" role="tab" id="t-' + id + '" data-id="' + id + '" aria-selected="false" aria-controls="panel">' + esc(LABEL[id]) + '</button>';
  }).join('');

  function group(id) {
    var g = D.GROUPS[id], lv = D.LEVELS[g.level], n = D.FORMS.indexOf(id) + 1, h = '<div class="art">';
    h += '<figure class="fig"><div class="plate">' + window.LL_PLATE(id) + '</div><figcaption><b>ภาพที่ ' + n + '</b>ภาพวาดอ้างอิงไลเคนกลุ่ม' + esc(g.th) + ' (ภาพประกอบ ไม่ใช่ภาพถ่ายจริง)</figcaption></figure>';
    h += '<div><h2>' + esc(g.th) + ' <span style="font-family:var(--f-body);font-size:1rem;color:var(--ink-3)">' + g.en + '</span></h2><p style="margin:2px 0 14px;color:var(--ink-2)">' + esc(g.tag) + '. ' + esc(g.summary) + '</p>';
    h += '<dl class="facts" style="margin:0">' +
      '<div><dt>พบได้ที่</dt><dd>' + esc(g.habitat) + '</dd></div>' +
      '<div><dt>ความทนมลพิษ</dt><dd>' + L.tolBar(g.tol) + ' ' + esc(g.tolLabel) + '</dd></div>' +
      '<div><dt>สัญญาณอากาศ</dt><dd><b>' + esc(lv.label) + '</b> ' + esc(g.tolNote) + '</dd></div>' +
      '<div><dt>ตัวอย่าง</dt><dd>' + esc(g.examples.replace('ตัวอย่างสกุล: ', '')) + '</dd></div>' +
      '<div><dt>ที่สับสนง่าย</dt><dd>' + esc(g.confusables) + '</dd></div></dl>';
    h += '<div class="sec"><h3 class="lab">ลักษณะเด่น</h3><ul class="dots">' + g.traits.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>';
    h += '<div class="act"><h3 class="lab lab-act">จุดสังเกตในภาคสนาม</h3><ul>' + g.check.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>';
    h += '<div class="sec"><h3 class="lab">ข้อมูลทางชีววิทยา</h3><details class="bio"><summary>การเติบโต</summary><p>' + esc(g.growth) + '</p></details><details class="bio"><summary>โครงสร้าง</summary><p>' + esc(g.bio) + '</p></details></div>';
    h += '<p style="margin-top:20px"><a class="btn btn-primary" href="scan.html">' + L.icon('camera') + 'สแกนไลเคนที่พบ</a></p>';
    return h + '</div></div>';
  }

  function compare() {
    var h = '<h2>เทียบทั้ง 5 กลุ่ม</h2><div class="cmp-wrap sec"><table class="cmp"><thead><tr><th scope="col">กลุ่ม</th><th scope="col">รูปร่าง</th><th scope="col">แกะออกได้ไหม</th><th scope="col">ความทนมลพิษ</th><th scope="col">สัญญาณอากาศ</th></tr></thead><tbody>';
    var peel = { fruticose: 'ยึดที่จุดฐาน ดึงออกได้', foliose: 'ยกขอบและพลิกดูใต้แผ่นได้', squamulose: 'เกล็ดแยกออกได้ทีละชิ้น', crustose: 'แกะไม่ได้ ติดทั้งแผ่น', leprose: 'เป็นผง ลูบแล้วติดนิ้ว' };
    var shape = { fruticose: 'เส้น พุ่ม หรือห้อย', foliose: 'แผ่นแบนมีกลีบ', squamulose: 'เกล็ดเล็กซ้อนเหลื่อม', crustose: 'แผ่นบางติดแน่น', leprose: 'ผงละเอียด' };
    D.FORMS.forEach(function (f) {
      var g = D.GROUPS[f];
      h += '<tr><th scope="row">' + esc(g.th) + '</th><td>' + shape[f] + '</td><td>' + peel[f] + '</td><td>' + L.tolBar(g.tol) + '<br>' + esc(g.tolLabel) + '</td><td>' + esc(D.LEVELS[g.level].label) + '</td></tr>';
    });
    h += '</tbody></table></div><div class="sec"><h3 class="lab">ข้อมูลทางชีววิทยา</h3>';
    D.BIO_GENERAL.forEach(function (b) { h += '<details class="bio"><summary>' + esc(b.h) + '</summary><p>' + esc(b.p) + '</p></details>'; });
    return h + '</div>';
  }

  function show(id, focus) {
    if (IDS.indexOf(id) < 0) id = IDS[0];
    tabs.querySelectorAll('button').forEach(function (b) {
      var on = b.getAttribute('data-id') === id;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
    });
    panel.setAttribute('aria-labelledby', 't-' + id);
    panel.innerHTML = id === 'compare' ? compare() : group(id);
    try { history.replaceState(null, '', '#' + id); } catch (e) { /* file:// may refuse */ }
    if (focus) panel.focus({ preventScroll: true });
  }

  tabs.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (b) show(b.getAttribute('data-id'));
  });
  tabs.addEventListener('keydown', function (e) {
    var cur = IDS.indexOf(document.activeElement.getAttribute('data-id'));
    if (cur < 0) return;
    var n = e.key === 'ArrowRight' ? cur + 1 : e.key === 'ArrowLeft' ? cur - 1 : null;
    if (n === null) return;
    n = (n + IDS.length) % IDS.length; e.preventDefault();
    show(IDS[n]); document.getElementById('t-' + IDS[n]).focus();
  });

  show((location.hash || '').slice(1) || IDS[0]);
})();
