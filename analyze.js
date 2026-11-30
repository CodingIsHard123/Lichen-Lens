/* LichenLens: image preparation, photo-quality check, and the analyze() interface.
   Providers: 'gemini' (vision API, user key), 'mock' (?mock=1, for testing), manual (guided key, done in UI). */
(function () {
  var D = window.LL_DATA;
  
  function loadImage(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('อ่านไฟล์ภาพไม่ได้ ลองใช้ไฟล์ JPG หรือ PNG')); };
      img.src = url;
    });
  }

  function draw(img, maxSide, quality) {
    var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
    var k = Math.min(1, maxSide / Math.max(w, h));
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
    var ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return { canvas: c, dataUrl: c.toDataURL('image/jpeg', quality) };
  }

  /* blur (variance of Laplacian) and exposure on a 256px grayscale copy */
  function quality(img) {
    var small = draw(img, 256, 0.7).canvas, ctx = small.getContext('2d');
    var w = small.width, h = small.height, px = ctx.getImageData(0, 0, w, h).data;
    var g = new Float32Array(w * h), i, sum = 0;
    for (i = 0; i < w * h; i++) { g[i] = 0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2]; sum += g[i]; }
    var mean = sum / (w * h), n = 0, m = 0, m2 = 0, x, y, v;
    for (y = 1; y < h - 1; y++) for (x = 1; x < w - 1; x++) {
      v = 4 * g[y * w + x] - g[y * w + x - 1] - g[y * w + x + 1] - g[(y - 1) * w + x] - g[(y + 1) * w + x];
      n++; m += v; m2 += v * v;
    }
    var lap = n ? (m2 / n - (m / n) * (m / n)) : 0, issues = [];
    if (lap < 25) issues.push('ภาพอาจไม่คมชัด ลองถ่ายใหม่ให้ใกล้ขึ้นและถือให้นิ่ง');
    if (mean < 55) issues.push('ภาพค่อนข้างมืด ลองหาที่สว่างขึ้นหรือหันหาแสง');
    if (mean > 215) issues.push('ภาพสว่างจัดจนรายละเอียดหาย ลองบังแสงแดดตรง');
    return { sharpness: Math.round(lap), brightness: Math.round(mean), issues: issues };
  }

  function prepare(file) {
    return loadImage(file).then(function (img) {
      var full = draw(img, 1568, 0.85);
      var thumb = draw(img, 240, 0.6);
      return {
        dataUrl: full.dataUrl,
        base64: full.dataUrl.split(',')[1],
        thumb: thumb.dataUrl,
        quality: quality(img)
      };
    });
  }

  /* ---------- AI: direct (key in config.js) or through a proxy ---------- */
  var CFG = window.LL_CONFIG || {};
  var PROXY = CFG.PROXY_URL || '';
  var KEY = CFG.GEMINI_KEY || '';
  var MODEL = CFG.MODEL || 'gemini-3.5-flash-lite';

  var SYSTEM = 'You help Thai students identify the GROWTH FORM of lichens from photos taken in the field. ' +
    'Decide only from what is visible. Growth forms: crustose (flat crust fused to the surface, cannot be lifted, no lobes), ' +
    'foliose (flat leaf-like lobes with free edges), fruticose (shrubby or hanging branched threads attached at a base), ' +
    'squamulose (small overlapping scales with raised edges, often on soil), leprose (powdery granular, no skin). ' +
    'Be conservative: if the photo is too blurry, too far, or could be moss, algae, fungus, liverwort or paint, say is_lichen=false or growth_form=unknown with low confidence. ' +
    'Never claim a species. genus_guess is an optional Latin genus, or an empty string if unsure. ' +
    'features: up to 3 visible identifying features, each with a short Thai label (at most 6 words) and the approximate centre as x,y fractions 0..1 of the image width and height (0,0 is top-left). ' +
    'setting_cues: one Thai sentence about what the surroundings suggest (tree type, shade, wall, road). ' +
    'photo_issues: Thai notes on how to take a better photo, empty if the photo is fine. ' +
    'reason: one or two Thai sentences saying why you chose this form.';
  var FORMS_ = ['crustose', 'foliose', 'fruticose', 'squamulose', 'leprose'];
  var SCHEMA = {
    type: 'object', additionalProperties: false,
    required: ['is_lichen', 'growth_form', 'confidence', 'alt_form', 'substrate', 'setting_cues', 'genus_guess', 'features', 'photo_issues', 'reason'],
    properties: {
      is_lichen: { type: 'boolean' },
      growth_form: { type: 'string', enum: FORMS_.concat(['unknown']) },
      confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
      alt_form: { type: 'string', enum: FORMS_.concat(['none']) },
      substrate: { type: 'string', enum: ['tree_bark', 'rock', 'soil', 'concrete_wall', 'roof_tile', 'leaf', 'other'] },
      setting_cues: { type: 'string' }, genus_guess: { type: 'string' },
      features: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['label', 'x', 'y'], properties: { label: { type: 'string' }, x: { type: 'number' }, y: { type: 'number' } } } },
      photo_issues: { type: 'array', items: { type: 'string' } },
      reason: { type: 'string' }
    }
  };

  function parseJson(text) {
    try { return JSON.parse(text); } catch (e) { /* try to cut out the object */ }
    var a = text.indexOf('{'), b = text.lastIndexOf('}');
    if (a >= 0 && b > a) { try { return JSON.parse(text.slice(a, b + 1)); } catch (e2) { return null; } }
    return null;
  }

  function post(base64) {
    return fetch(PROXY, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ image: base64 })
    }).then(function (res) {
      return res.json().then(function (w) { return { status: w.status || res.status, data: w.data || {} }; },
        function () { return { status: res.status, data: {} }; });
    }, function () {
      throw new Error('เชื่อมต่อบริการวิเคราะห์ภาพไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่');
    });
  }


  function callGoogle(body) {
    return fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(MODEL) + ':generateContent', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': KEY },
      body: JSON.stringify(body)
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) { return { status: res.status, data: data }; });
    }, function () {
      throw new Error('เชื่อมต่อบริการวิเคราะห์ภาพไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่');
    });
  }

  function postDirect(base64) {
    var body = {
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents: [{ parts: [{ inline_data: { mime_type: 'image/jpeg', data: base64 } }, { text: 'ภาพนี้คือไลเคนกลุ่มไหน ตอบเป็น JSON ตาม schema' }] }],
      generationConfig: { responseMimeType: 'application/json', responseJsonSchema: SCHEMA, thinkingConfig: { thinkingLevel: 'minimal' } }
    };
    return callGoogle(body).then(function (r) {
      var e = errInfo(r);
      if (r.status === 400 && e.status === 'INVALID_ARGUMENT' && !/API key/i.test(e.msg)) {
        var plain = JSON.parse(JSON.stringify(body));
        delete plain.generationConfig.thinkingConfig;
        if (/schema/i.test(e.msg)) {
          delete plain.generationConfig.responseJsonSchema;
          plain.systemInstruction.parts[0].text += ' Reply with JSON only, with these keys: ' + Object.keys(SCHEMA.properties).join(', ') + '.';
        }
        return callGoogle(plain);
      }
      return r;
    });
  }

  function errInfo(r) {
    var e = r.data && r.data.error ? r.data.error : {};
    return { status: e.status || '', msg: e.message || '' };
  }

  function friendlyError(r) {
    var e = errInfo(r);
    if (r.status === 429 || e.status === 'RESOURCE_EXHAUSTED') return 'วันนี้มีคนใช้บริการ AI ฟรีเต็มโควตาแล้ว รอสักครู่หรือพรุ่งนี้แล้วลองใหม่';
    if (r.status === 403 && e.msg === 'origin not allowed') return 'เว็บนี้ยังไม่ได้รับอนุญาตให้ใช้บริการ AI แจ้งผู้ดูแลเว็บ';
    if (r.status === 401 || r.status === 403 || /API key|API_KEY|proxy has no key/i.test(e.msg)) return KEY ? 'API key ของ Gemini ไม่ถูกต้องหรือถูกระงับ ตรวจคีย์ในไฟล์ config.js' : 'บริการ AI ตั้งค่าคีย์ไม่ถูกต้อง แจ้งผู้ดูแลเว็บ';
    if (e.status === 'FAILED_PRECONDITION') return 'โควตาฟรีของ Gemini ยังไม่เปิดให้ในประเทศหรือโปรเจกต์นี้ แจ้งผู้ดูแลเว็บ';
    if (r.status === 400 && e.msg === 'bad image') return 'ภาพใหญ่เกินไปหรืออ่านไม่ได้ ลองถ่ายหรือเลือกภาพใหม่';
    if (r.status === 404) return 'ไม่พบโมเดลที่บริการ AI ใช้ แจ้งผู้ดูแลเว็บ';
    if (r.status >= 500) return 'บริการวิเคราะห์ภาพขัดข้องชั่วคราว ลองใหม่อีกครั้ง';
    return 'วิเคราะห์ไม่สำเร็จ (' + r.status + ')';
  }

  function ai(prep) {
    return (KEY ? postDirect(prep.base64) : post(prep.base64)).then(function (r) {
      if (r.status !== 200) throw new Error(friendlyError(r));
      var d = r.data, c = d.candidates && d.candidates[0];
      if (!c) {
        var why = d.promptFeedback && d.promptFeedback.blockReason;
        throw new Error(why ? 'โมเดลไม่รับวิเคราะห์ภาพนี้ ลองใช้ภาพอื่น' : 'ไม่ได้รับผลวิเคราะห์ ลองใหม่อีกครั้ง');
      }
      var parts = (c.content && c.content.parts) || [], text = '', i;
      for (i = 0; i < parts.length; i++) if (!parts[i].thought && typeof parts[i].text === 'string') text += parts[i].text;
      var j = parseJson(text);
      if (!j) throw new Error(c.finishReason === 'MAX_TOKENS' ? 'ผลวิเคราะห์ถูกตัด ลองใหม่อีกครั้ง' : 'อ่านผลวิเคราะห์ไม่ได้ ลองใหม่อีกครั้ง');
      return j;
    });
  }

  function mock(prep) {
    return new Promise(function (resolve) {
      setTimeout(function () {
        resolve({
          is_lichen: true, growth_form: 'foliose', confidence: 'medium', alt_form: 'crustose', substrate: 'tree_bark',
          setting_cues: 'ผลสาธิต ไม่ได้วิเคราะห์จากภาพจริง: เปลือกไม้ใหญ่ในที่ร่มรำไร',
          genus_guess: '',
          features: [
            { label: 'กลีบแผ่เป็นวง', x: 0.5, y: 0.5 },
            { label: 'ขอบยกขึ้น', x: 0.72, y: 0.38 },
            { label: 'จุดผงบนผิว', x: 0.34, y: 0.62 }
          ],
          photo_issues: [],
          reason: 'ผลสาธิต ใช้ทดสอบหน้าจอเท่านั้น'
        });
      }, 900);
    });
  }

  /* normalise a provider reply into a result object */
  function normalise(j, method) {
    var form = D.GROUPS[j.growth_form] ? j.growth_form : 'unknown';
    var alt = D.GROUPS[j.alt_form] && j.alt_form !== form ? j.alt_form : '';
    var feats = (j.features || []).slice(0, 3).filter(function (p) { return typeof p.x === 'number' && typeof p.y === 'number'; })
      .map(function (p) { return { label: String(p.label || '').slice(0, 40), x: Math.max(0.04, Math.min(0.96, p.x)), y: Math.max(0.04, Math.min(0.96, p.y)) }; });
    return {
      method: method,
      isLichen: j.is_lichen !== false,
      form: form,
      altForm: alt,
      confidence: D.CONF[j.confidence] ? j.confidence : 'low',
      substrate: D.SUBSTRATES[j.substrate] ? j.substrate : 'other',
      cues: String(j.setting_cues || ''),
      genus: String(j.genus_guess || ''),
      features: feats,
      issues: (j.photo_issues || []).map(String).slice(0, 3),
      reason: String(j.reason || '')
    };
  }

  /* On-device rough guess (no AI, no network). Colour and texture statistics only.
     Deliberately labelled low confidence: it ranks the five groups so the user has a starting point to confirm. */
  function estimate(prep) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () {
        var s = draw(img, 160, 0.7).canvas, ctx = s.getContext('2d'), w = s.width, h = s.height;
        var d = ctx.getImageData(0, 0, w, h).data, g = new Float32Array(w * h), i, x, y;
        var yellow = 0, green = 0, sum = 0, sq = 0;
        for (i = 0; i < w * h; i++) {
          var r = d[i * 4], gg = d[i * 4 + 1], b = d[i * 4 + 2];
          g[i] = 0.299 * r + 0.587 * gg + 0.114 * b; sum += g[i]; sq += g[i] * g[i];
          if (r > 150 && gg > 140 && b < 110) yellow++;
          if (gg > r - 5 && gg > b + 8 && g[i] > 90) green++;
        }
        var n = w * h, mean = sum / n, contrast = Math.sqrt(Math.max(0, sq / n - mean * mean));
        var edge = 0, fine = 0, cnt = 0, v;
        for (y = 1; y < h - 1; y++) for (x = 1; x < w - 1; x++) {
          v = Math.abs(4 * g[y * w + x] - g[y * w + x - 1] - g[y * w + x + 1] - g[(y - 1) * w + x] - g[(y + 1) * w + x]);
          cnt++; if (v > 24) edge++; if (v > 10 && v <= 24) fine++;
        }
        var ed = edge / cnt, fn = fine / cnt, yl = yellow / n, gr = green / n;
        var sc = {
          fruticose: ed * 2.2 + (contrast > 55 ? 0.25 : 0),
          foliose: gr * 0.9 + (ed > 0.08 && ed < 0.3 ? 0.35 : 0) + (contrast > 30 && contrast < 65 ? 0.2 : 0),
          squamulose: ed * 0.9 + fn * 0.6 + 0.12,
          crustose: (contrast < 45 ? 0.35 : 0) + (ed < 0.14 ? 0.25 : 0) + fn * 0.8,
          leprose: yl * 2.5 + (fn > 0.35 && ed < 0.1 ? 0.5 : 0) + (contrast < 28 ? 0.2 : 0)
        };
        var order = Object.keys(sc).sort(function (a, b) { return sc[b] - sc[a]; });
        resolve({
          method: 'local', isLichen: true, form: order[0], altForm: order[1], confidence: 'low', substrate: 'other',
          cues: '', genus: '', features: [], issues: [],
          reason: 'เดาจากสีและลายเส้นของภาพในเครื่อง ไม่ได้ใช้ AI'
        });
      };
      img.onerror = function () { resolve(null); };
      img.src = prep.dataUrl;
    });
  }

  window.LL_ANALYZE = {
    estimate: estimate,
    prepare: prepare,
    available: !!(KEY || PROXY),
    run: function (prep, useMock) {
      if (useMock) return mock(prep).then(function (j) { return normalise(j, 'mock'); });
      if (!KEY && !PROXY) return Promise.reject(new Error('NO_KEY'));
      return ai(prep).then(function (j) { return normalise(j, 'gemini'); });
    },
    manual: function (form) {
      return { method: 'manual', isLichen: true, form: form, altForm: '', confidence: 'medium', substrate: 'other', cues: '', genus: '', features: [], issues: [], reason: 'ผู้ใช้เลือกกลุ่มเองจากการเทียบกับภาพอ้างอิง' };
    }
  };
})();
