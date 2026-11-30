(function () {
  var D = window.LL_DATA, S = window.LL_STORE, L = window.LL, A = window.LL_ANALYZE, esc = L.esc;
  var q = new URLSearchParams(location.search);
  var MOCK = q.get('mock') === '1';

  var $ = function (id) { return document.getElementById(id); };
  var vf = $('vf'), statusEl = $('status'), res = $('res'), pick = $('keyPick'), intro = $('intro');
  var stream = null, current = null; /* current = {prep, result, entryId, geo} */

  $('vfPlate').innerHTML = window.LL_PLATE('crustose');
  $('btnCam').innerHTML = L.icon('camera') + 'ถ่ายรูป';
  $('btnUp').innerHTML = L.icon('upload') + 'อัปโหลดรูป';
  $('btnShot').innerHTML = L.icon('camera') + 'ถ่ายภาพ';

  function say(msg, err) { statusEl.textContent = msg || ''; statusEl.className = 'status' + (err ? ' err' : ''); }

  try { localStorage.removeItem('lichenlens.settings.v1'); } catch (e) { /* ignore */ } /* old versions kept a key here */

  /* ---------- capture ---------- */
  var canLive = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.isSecureContext);
  function stopCam() {
    if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; }
    var v = vf.querySelector('video'); if (v) v.remove();
    $('btnShot').hidden = true; $('btnCancel').hidden = true; $('btnCam').hidden = false; $('btnUp').hidden = false;
  }
  $('btnCam').addEventListener('click', function () {
    if (!canLive) { $('fileCam').click(); return; }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false }).then(function (s) {
      stream = s;
      var v = document.createElement('video');
      v.setAttribute('playsinline', ''); v.muted = true; v.srcObject = s; v.play();
      vf.appendChild(v);
      $('vfEmpty').hidden = true;
      var old = vf.querySelector('img.pv'); if (old) old.remove();
      $('btnShot').hidden = false; $('btnCancel').hidden = false; $('btnCam').hidden = true; $('btnUp').hidden = true;
      say('เล็งไลเคนให้อยู่กลางกรอบ แล้วกดถ่ายภาพ');
    }).catch(function () {
      say('เปิดกล้องไม่ได้ จะใช้แอปกล้องของเครื่องแทน');
      $('fileCam').click();
    });
  });
  $('btnCancel').addEventListener('click', function () { stopCam(); $('vfEmpty').hidden = false; say(''); });
  $('btnShot').addEventListener('click', function () {
    var v = vf.querySelector('video');
    if (!v || !v.videoWidth) return;
    var c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext('2d').drawImage(v, 0, 0);
    stopCam();
    c.toBlob(function (b) { if (b) handle(new File([b], 'cam.jpg', { type: 'image/jpeg' })); }, 'image/jpeg', 0.92);
  });
  $('btnUp').addEventListener('click', function () { $('fileUp').click(); });
  ['fileCam', 'fileUp'].forEach(function (id) {
    $(id).addEventListener('change', function (e) { var f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) handle(f); });
  });

  /* ---------- flow ---------- */
  function setPreview(prep) {
    $('vfEmpty').hidden = true;
    var old = vf.querySelector('img.pv'); if (old) old.remove();
    var im = document.createElement('img'); im.className = 'pv'; im.alt = 'ภาพไลเคนที่เลือก'; im.src = prep.dataUrl;
    vf.appendChild(im);
  }
  function busy(msg) {
    res.className = 'res show';
    res.innerHTML = '<div class="busy" role="status"><span class="spin" aria-hidden="true"></span><div><h2>กำลังประมวลผลภาพ</h2><p style="margin:2px 0 0">' + esc(msg) + '</p></div></div>';
    res.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function clearOut() { res.className = 'res'; res.innerHTML = ''; pick.className = 'key-pick'; pick.innerHTML = ''; intro.hidden = true; }

  function handle(file) {
    clearOut();
    say('กำลังเตรียมภาพ...');
    A.prepare(file).then(function (prep) {
      current = { prep: prep, result: null, entryId: null, geo: null };
      setPreview(prep);
      var warn = prep.quality.issues.join(' · ');
      var hasAI = MOCK || A.available;
      var line = document.createElement('div'); line.className = 'scanline'; vf.appendChild(line);
      busy(hasAI ? 'กำลังส่งภาพให้ AI วิเคราะห์ อาจใช้เวลา 5 ถึง 20 วินาที' : 'กำลังตรวจสีและลายเส้นของภาพในเครื่อง');
      say(warn);
      var t0 = Date.now(), wait = function (r) { /* keep the busy state visible at least 1.2 s */
        return new Promise(function (ok) { setTimeout(function () { ok(r); }, Math.max(0, 1200 - (Date.now() - t0))); });
      };
      var job = hasAI ? A.run(prep, MOCK) : A.estimate(prep);
      job.then(wait).then(function (r) {
        line.remove();
        if (!r) throw new Error('อ่านภาพไม่ได้');
        onResult(r);
      }).catch(function (err) {
        line.remove();
        A.estimate(prep).then(function (r) {
          var m = err && err.message && err.message !== 'NO_KEY' ? err.message : 'วิเคราะห์ด้วย AI ไม่สำเร็จ';
          if (r) { onResult(r); say(m + ' จึงแสดงผลประเมินเบื้องต้นในเครื่องแทน', true); } else { say(m, true); showPick('เลือกกลุ่มเองจากการเทียบกับภาพอ้างอิง'); }
        });
      });
    }).catch(function (err) { say(err.message || 'อ่านภาพไม่ได้', true); intro.hidden = false; });
  }

  function showPick(msg) {
    res.className = 'res';
    var h = '<h2>เลือกกลุ่มที่ตรงกับภาพ</h2><p class="hint" style="margin-top:6px">' + esc(msg) + '</p><div class="pick-grid">';
    D.FORMS.forEach(function (f) {
      var g = D.GROUPS[f];
      h += '<button type="button" class="pick" data-form="' + f + '"><span class="plate">' + window.LL_PLATE(f) + '</span>' +
        '<span><strong>' + esc(g.th) + ' <small style="font-family:var(--f-body);font-weight:400;color:var(--ink-3)">' + g.en + '</small></strong><span class="s">' + esc(g.summary) + '</span></span></button>';
    });
    pick.innerHTML = h + '</div>';
    pick.className = 'key-pick show';
    pick.querySelectorAll('.pick').forEach(function (b) {
      b.addEventListener('click', function () { pick.className = 'key-pick'; onResult(A.manual(b.getAttribute('data-form'))); });
    });
    pick.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function levelFor(result) {
    var g = D.GROUPS[result.form], id = g.level, extra = '';
    if ((result.form === 'crustose' || result.form === 'leprose') && (result.substrate === 'concrete_wall' || result.substrate === 'roof_tile')) {
      extra = 'พบบนพื้นผิวปูนหรือกระเบื้อง ที่ไลเคนทนทานขึ้นได้ทั่วไป ผลนี้จึงบอกคุณภาพอากาศได้น้อยกว่าการพบบนต้นไม้';
    }
    return { id: id, extra: extra };
  }

  function onResult(r) {
    current.result = r;
    if (!r.isLichen) { renderNot(r); return; }
    if (r.form === 'unknown') { showPick('AI ยังระบุกลุ่มไม่ได้ ' + (r.reason || '') + ' เลือกกลุ่มเองจากการเทียบภาพได้'); return; }
    var lv = levelFor(r), entry = {
      id: S.newId(), ts: Date.now(), thumb: current.prep.thumb, form: r.form, level: lv.id, confidence: r.confidence,
      method: r.method, substrate: r.substrate, genus: r.genus, place: '', lat: null, lon: null
    };
    var saved = r.method === 'mock' ? { ok: false, dropped: 0 } : S.save(entry);
    current.entryId = entry.id; current.saved = saved.ok; current.dropped = saved.dropped;
    render();
    res.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function renderNot(r) {
    res.className = 'res show';
    res.innerHTML = '<h2>ภาพนี้ดูไม่ใช่ไลเคน</h2><div class="note warn" style="margin-top:10px">' + esc(r.reason || 'ไม่พบลักษณะของไลเคนในภาพ อาจเป็นมอส สาหร่าย รา หรือคราบสี') + '</div>' +
      '<div class="act"><h3 class="lab lab-act">ลองทำ</h3><ul><li>ถ่ายใหม่ให้ใกล้ขึ้นและให้เห็นผิวของสิ่งที่พบชัดเจน</li><li>ลองหยดน้ำลงบนผิว ไลเคนมักเปลี่ยนเป็นสีเขียวสดภายในไม่กี่นาที</li></ul></div>' +
      '<div class="scan-actions"><button class="btn btn-line" id="forcePick" type="button">ยังเชื่อว่าเป็นไลเคน เลือกกลุ่มเอง</button></div>';
    $('forcePick').addEventListener('click', function () { res.className = 'res'; showPick('เลือกกลุ่มที่ใกล้เคียงที่สุด'); });
  }

  var METHOD = { local: 'ประเมินเบื้องต้นในเครื่อง ไม่ใช้ AI', gemini: 'วิเคราะห์โดย AI (Gemini)', mock: 'ผลสาธิต ไม่ใช่ภาพจริง', manual: 'ผู้ใช้เลือกกลุ่มเอง', corrected: 'ผู้ใช้แก้ไขกลุ่ม' };

  function render() {
    var r = current.result, g = D.GROUPS[r.form], lv = levelFor(r), L0 = D.LEVELS[lv.id];
    var h = '';
    h += '<div class="res-head"><h2>' + esc(g.th) + '</h2><span class="en">' + g.en + '</span></div><p style="margin:0;color:var(--ink-2)">' + esc(g.tag) + '. ' + esc(g.summary) + '</p>';
    h += '<div class="meta"><span class="chip">' + esc(METHOD[r.method] || '') + '</span>';
    if (r.method === 'gemini' || r.method === 'mock' || r.method === 'local') h += '<span class="chip' + (r.confidence === 'low' ? ' warnc' : '') + '">ความมั่นใจ' + D.CONF[r.confidence] + '</span>';
    if (r.substrate && r.substrate !== 'other') h += '<span class="chip">พื้นผิว: ' + D.SUBSTRATES[r.substrate] + '</span>';
    if (r.genus) h += '<span class="chip">อาจเป็นสกุล <i class="latin">' + esc(r.genus) + '</i></span>';
    h += '</div>';
    if (r.method === 'mock') h += '<div class="note warn" style="margin-top:8px">โหมดสาธิต ผลนี้เป็นข้อมูลตัวอย่าง ไม่ได้มาจากการวิเคราะห์ภาพที่เลือก</div>';
    if (r.method === 'local') h += '<div class="note warn" style="margin-top:8px"><b>นี่คือการเดาจากสีและลายเส้นของภาพ ไม่แม่นยำ</b> เทียบกับภาพวาดอ้างอิงแล้วแก้กลุ่มด้านล่างถ้าไม่ตรง ' + (r.altForm ? ' กลุ่มที่ใกล้เคียงรองลงมา: ' + esc(D.GROUPS[r.altForm].th) : '') + '</div>';
    else if (r.confidence === 'low' && r.method !== 'manual') h += '<div class="note warn" style="margin-top:8px">ความมั่นใจต่ำ ลองถ่ายใหม่ให้ใกล้และคมขึ้น หรือเทียบกับภาพวาดอ้างอิงแล้วแก้กลุ่มด้านล่าง</div>';
    r.issues.forEach(function (t) { h += '<p class="hint" style="margin-top:8px">' + esc(t) + '</p>'; });

    /* figures */
    h += '<div class="fig-pair sec"><figure class="fig"><div class="plate" style="position:relative;line-height:0"><img alt="ภาพที่ถ่าย" src="' + current.prep.dataUrl + '" style="width:100%;height:auto;display:block"><div class="pins">';
    r.features.forEach(function (p, i) { h += '<span class="pin" style="left:' + (p.x * 100).toFixed(1) + '%;top:' + (p.y * 100).toFixed(1) + '%">' + (i + 1) + '</span>'; });
    h += '</div></div><figcaption><b>ภาพที่ 1</b>ภาพที่สแกน' + (r.features.length ? ' ตัวเลขชี้จุดสังเกต' : '') + '</figcaption></figure>';
    h += '<figure class="fig"><div class="plate">' + window.LL_PLATE(r.form) + '</div><figcaption><b>ภาพที่ 2</b>ภาพวาดอ้างอิงกลุ่ม' + esc(g.th) + '</figcaption></figure></div>';
    if (r.features.length) {
      h += '<ul class="legend">';
      r.features.forEach(function (p, i) { h += '<li><b>' + (i + 1) + '</b><span>' + esc(p.label) + '</span></li>'; });
      h += '</ul><p class="hint" style="margin-top:6px">ตำแหน่งตัวเลขเป็นการประมาณโดย AI</p>';
    }
    if (r.reason && r.method === 'gemini') h += '<p class="sec" style="margin-bottom:0"><b>เหตุผล:</b> ' + esc(r.reason) + '</p>';

    /* fix group */
    h += '<div class="sec"><h3 class="lab">ไม่ตรงกับที่เห็น</h3><p class="hint" style="margin:0 0 6px">เลือกกลุ่มอื่นแล้วผลทั้งหมดจะเปลี่ยนตาม</p><div class="fix" id="fix">';
    D.FORMS.forEach(function (f) { h += '<button type="button" data-f="' + f + '" aria-pressed="' + (f === r.form) + '">' + esc(D.GROUPS[f].th) + '</button>'; });
    h += '</div></div>';

    /* traits */
    h += '<div class="sec"><h3 class="lab">ลักษณะเด่น</h3><ul class="dots">';
    g.traits.forEach(function (t) { h += '<li>' + esc(t) + '</li>'; });
    h += '</ul></div>';

    /* habitat */
    h += '<div class="sec"><h3 class="lab">สิ่งแวดล้อมที่มักพบ</h3><p style="margin:0">' + esc(g.habitat) + '</p>';
    if (r.cues) h += '<p class="hint" style="margin:8px 0 0">จากภาพนี้: ' + esc(r.cues) + '</p>';
    h += '</div>';

    /* air level */
    h += '<div class="sec"><h3 class="lab">ระดับสัญญาณคุณภาพอากาศ</h3>' + L.levelMeter(lv.id) +
      '<p style="margin:12px 0 4px"><b>' + esc(L0.label) + '</b> · ' + esc(L0.line) + '</p>' +
      '<p class="hint" style="margin:0 0 6px">ความทนมลพิษของกลุ่มนี้ ' + L.tolBar(g.tol) + ' ' + esc(g.tolLabel) + '</p>' +
      '<p class="hint" style="margin:0">' + esc(g.tolNote) + '</p>' + (lv.extra ? '<div class="note" style="margin-top:8px">' + esc(lv.extra) + '</div>' : '') + '</div>';

    /* advice */
    h += '<div class="act"><h3 class="lab lab-act">คำแนะนำสำหรับจุดนี้</h3><ul>';
    L0.advice.forEach(function (t) { h += '<li>' + esc(t) + '</li>'; });
    h += '</ul></div>';

    /* biology */
    h += '<div class="sec"><h3 class="lab">ข้อมูลทางชีววิทยา</h3>';
    h += '<details class="bio"><summary>การเติบโตของกลุ่มนี้</summary><p>' + esc(g.growth) + '</p></details>';
    h += '<details class="bio"><summary>โครงสร้างของกลุ่มนี้</summary><p>' + esc(g.bio) + '</p></details>';
    D.BIO_GENERAL.forEach(function (b) { h += '<details class="bio"><summary>' + esc(b.h) + '</summary><p>' + esc(b.p) + '</p></details>'; });
    h += '</div>';

    /* place + save state */
    h += '<div class="sec place-box"><h3 class="lab">จุดที่สแกน</h3>';
    h += '<div class="place-row"><input type="text" id="place" maxlength="60" placeholder="ชื่อจุด เช่น สวนหลังโรงเรียน ต้นก้ามปูริมสนาม" aria-label="ชื่อจุดที่สแกน"><button class="btn btn-teal btn-sm" id="placeSave" type="button">บันทึกชื่อจุด</button><button class="btn btn-line btn-sm" id="geoBtn" type="button">' + L.icon('pin') + 'ใช้ตำแหน่งปัจจุบัน</button></div>';
    h += '<p class="hint" id="geoOut" style="margin:0"></p>';
    if (r.method === 'mock') h += '<p class="hint" style="margin:0">โหมดสาธิตไม่บันทึกลงประวัติ</p>'; else
    h += S.available && current.saved ? '<p class="hint" style="margin:0">' + L.icon('check') + ' บันทึกลงประวัติในเบราว์เซอร์แล้ว <a href="history.html">ดูประวัติ</a>' + (current.dropped ? ' (ลบรายการเก่าสุด ' + current.dropped + ' รายการเพื่อให้มีที่ว่าง)' : '') + '</p>' : '<p class="hint" style="margin:0;color:var(--red)">บันทึกลงประวัติไม่ได้ เบราว์เซอร์นี้ปิดการเก็บข้อมูลหรือพื้นที่เต็ม</p>';
    h += '</div>';
    h += '<p class="note sec">ผลนี้เป็นตัวช่วยสำรวจ ไม่ใช่เครื่องวัดคุณภาพอากาศ ไลเคนสะท้อนอากาศสะสมหลายปี ใช้ค่า PM2.5 จากแหล่งข้อมูลทางการร่วมด้วยเมื่อต้องตัดสินใจเรื่องสุขภาพ</p>';

    res.innerHTML = h; res.className = 'res show';
    wire();
  }

  function wire() {
    $('fix').querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () {
        var f = b.getAttribute('data-f');
        if (f === current.result.form) return;
        var r = current.result; r.form = f; r.method = 'corrected'; r.features = []; r.genus = ''; r.altForm = '';
        S.update(current.entryId, { form: f, level: levelFor(r).id, method: 'corrected', genus: '' });
        render();
        res.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
    $('placeSave').addEventListener('click', function () {
      var v = $('place').value.trim();
      S.update(current.entryId, { place: v });
      say(v ? 'บันทึกชื่อจุดแล้ว: ' + v : 'ล้างชื่อจุดแล้ว');
    });
    $('geoBtn').addEventListener('click', function () {
      var out = $('geoOut');
      if (!navigator.geolocation) { out.textContent = 'เครื่องนี้ไม่รองรับตำแหน่ง พิมพ์ชื่อจุดแทนได้'; return; }
      out.textContent = 'กำลังหาตำแหน่ง...';
      navigator.geolocation.getCurrentPosition(function (p) {
        var lat = Math.round(p.coords.latitude * 10000) / 10000, lon = Math.round(p.coords.longitude * 10000) / 10000;
        S.update(current.entryId, { lat: lat, lon: lon });
        out.textContent = 'บันทึกพิกัดแล้ว ' + lat + ', ' + lon + ' (เก็บในเครื่องนี้เท่านั้น)';
      }, function () {
        out.textContent = 'ขอตำแหน่งไม่สำเร็จ อาจไม่ได้อนุญาต หรือหน้านี้เปิดแบบไฟล์ในเครื่อง พิมพ์ชื่อจุดแทนได้';
      }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 });
    });
  }

  window.addEventListener('pagehide', stopCam);
})();
