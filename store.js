/* LichenLens: scan history in localStorage. Every access guarded. */
(function () {
  var KEY = 'lichenlens.history.v1';
  var SKEY = 'lichenlens.settings.v1';
  var MAX = 60;

  function read(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { window.localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (e) { return false; }
  }

  var Store = {
    available: (function () {
      try { var k = '__ll'; window.localStorage.setItem(k, '1'); window.localStorage.removeItem(k); return true; }
      catch (e) { return false; }
    })(),
    list: function () {
      var l = read(KEY, []);
      return Array.isArray(l) ? l.sort(function (a, b) { return b.ts - a.ts; }) : [];
    },
    get: function (id) {
      var l = Store.list();
      for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i];
      return null;
    },
    /* returns {ok, dropped} ; on quota error drops oldest then retries */
    save: function (entry) {
      var l = Store.list().filter(function (x) { return x.id !== entry.id; });
      l.unshift(entry);
      l.sort(function (a, b) { return b.ts - a.ts; });
      if (l.length > MAX) l = l.slice(0, MAX);
      var dropped = 0;
      while (!write(KEY, l)) {
        if (l.length <= 1) return { ok: false, dropped: dropped };
        l.pop(); dropped += 1;
      }
      return { ok: true, dropped: dropped };
    },
    update: function (id, patch) {
      var e = Store.get(id);
      if (!e) return false;
      for (var k in patch) if (Object.prototype.hasOwnProperty.call(patch, k)) e[k] = patch[k];
      return Store.save(e).ok;
    },
    remove: function (id) {
      write(KEY, Store.list().filter(function (x) { return x.id !== id; }));
    },
    clear: function () { try { window.localStorage.removeItem(KEY); } catch (e) { /* ignore */ } },
    settings: function () {
      var s = read(SKEY, {});
      if (s.apiKey) { delete s.apiKey; write(SKEY, s); } /* drop any key saved by an older version */
      return { apiKey: s.geminiKey || '', model: s.model || 'gemini-3.5-flash-lite' };
    },
    saveSettings: function (s) { return write(SKEY, { geminiKey: s.apiKey || '', model: s.model }); },
    newId: function () { return 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  };
  window.LL_STORE = Store;
})();
