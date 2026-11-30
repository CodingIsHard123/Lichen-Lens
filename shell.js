/* LichenLens: shared shell (header, tab bar), icons, helpers. */
(function () {
  var D = window.LL_DATA;

  var I = {
    home: '<path d="M4 11.2 12 4l8 7.2V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z"/>',
    scan: '<path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16"/><circle cx="12" cy="12" r="3.4"/>',
    history: '<path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5"/><path d="M4 4.5V8h3.5M12 7.8V12l3 1.8"/>',
    book: '<path d="M5 4.5h10.5A2.5 2.5 0 0 1 18 7v13H7.5A2.5 2.5 0 0 1 5 17.5z"/><path d="M5 17.5A2.5 2.5 0 0 1 7.5 15H18M9 8.5h5"/>',
    camera: '<path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2.2l1.2-2h6.2l1.2 2h2.2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z"/><circle cx="12" cy="13" r="3.4"/>',
    upload: '<path d="M12 15.5V5M7.8 9 12 4.8 16.2 9M5 15v3.2A1.8 1.8 0 0 0 6.8 20h10.4a1.8 1.8 0 0 0 1.8-1.8V15"/>',
    trash: '<path d="M5 7h14M9.5 7V5.2A1.2 1.2 0 0 1 10.7 4h2.6a1.2 1.2 0 0 1 1.2 1.2V7M7 7l.8 11.4A1.6 1.6 0 0 0 9.4 20h5.2a1.6 1.6 0 0 0 1.6-1.6L17 7"/>',
    pin: '<path d="M12 21s6.5-5.6 6.5-11A6.5 6.5 0 0 0 5.5 10c0 5.4 6.5 11 6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
    download: '<path d="M12 4.5v10.5M7.8 11 12 15.2 16.2 11M5 15v3.2A1.8 1.8 0 0 0 6.8 20h10.4a1.8 1.8 0 0 0 1.8-1.8V15"/>',
    check: '<path d="m5 12.5 4.2 4.2L19 7"/>',
    arrow: '<path d="M5 12h14M13.5 6.5 19 12l-5.5 5.5"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.3M12 18.2v2.3M3.5 12h2.3M18.2 12h2.3M6 6l1.6 1.6M16.4 16.4 18 18M18 6l-1.6 1.6M7.6 16.4 6 18"/>'
  };
  function icon(name, cls) {
    return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (I[name] || '') + '</svg>';
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  var TH_MONTH = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  function fmtDate(ts) {
    var d = new Date(ts), p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getDate() + ' ' + TH_MONTH[d.getMonth()] + ' ' + (d.getFullYear() + 543) + ' · ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  var NAV = [
    { id: 'home', href: 'index.html', label: 'หน้าแรก', ic: 'home' },
    { id: 'scan', href: 'scan.html', label: 'สแกน', ic: 'scan' },
    { id: 'history', href: 'history.html', label: 'ประวัติ', ic: 'history' },
    { id: 'library', href: 'library.html', label: 'คลังความรู้', ic: 'book' }
  ];

  function mark() {
    return '<svg class="mark" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><rect width="32" height="32" rx="8" fill="var(--lichen)"/>' +
      '<g fill="none" stroke="var(--teal-900)" stroke-width="2" stroke-linecap="round"><path d="M7 11V8.5A1.5 1.5 0 0 1 8.5 7H11M21 7h2.5A1.5 1.5 0 0 1 25 8.5V11M25 21v2.5a1.5 1.5 0 0 1-1.5 1.5H21M11 25H8.5A1.5 1.5 0 0 1 7 23.5V21"/></g>' +
      '<g fill="var(--teal-900)"><circle cx="16" cy="16" r="3"/><circle cx="16" cy="10.8" r="1.5"/><circle cx="20.5" cy="18.6" r="1.5"/><circle cx="11.5" cy="18.6" r="1.5"/></g></svg>';
  }

  function build() {
    var page = document.body.getAttribute('data-page') || '';
    var links = NAV.map(function (n) {
      return '<a href="' + n.href + '"' + (n.id === page ? ' aria-current="page"' : '') + '>' + n.label + '</a>';
    }).join('');
    var tabs = NAV.map(function (n) {
      return '<a href="' + n.href + '"' + (n.id === page ? ' aria-current="page"' : '') + '>' + icon(n.ic) + '<span>' + n.label + '</span></a>';
    }).join('');
    var head = document.createElement('header');
    head.className = 'top';
    head.innerHTML = '<div class="wrap top-in"><a class="brand" href="index.html">' + mark() + '<span class="brand-t">ไลเคนเลนส์<small>LichenLens</small></span></a><nav class="topnav" aria-label="เมนูหลัก">' + links + '</nav></div>';
    var bar = document.createElement('nav');
    bar.className = 'tabbar';
    bar.setAttribute('aria-label', 'เมนูหลัก');
    bar.innerHTML = tabs;
    document.body.insertBefore(head, document.body.firstChild);
    document.body.appendChild(bar);
    var skip = document.createElement('a');
    skip.className = 'skip'; skip.href = '#main'; skip.textContent = 'ข้ามไปยังเนื้อหา';
    document.body.insertBefore(skip, document.body.firstChild);
  }

  /* 4-step air level meter */
  function levelMeter(levelId) {
    var order = D.LEVEL_ORDER, at = order.indexOf(levelId), html = '<ol class="lvl" aria-label="ระดับสัญญาณคุณภาพอากาศ">';
    order.forEach(function (id, i) {
      html += '<li class="lvl-' + id + (i === at ? ' on' : '') + '"' + (i === at ? ' aria-current="true"' : '') + '><span class="lvl-bar"></span><span class="lvl-t">' + D.LEVELS[id].label + '</span></li>';
    });
    return html + '</ol>';
  }

  /* pollution tolerance 1..5 (5 = very tolerant) */
  function tolBar(n) {
    var h = '<span class="tol" role="img" aria-label="ความทนมลพิษ ' + n + ' จาก 5">';
    for (var i = 1; i <= 5; i++) h += '<i class="' + (i <= n ? 'on' : '') + '"></i>';
    return h + '</span>';
  }

  function reg() {
    if (!('serviceWorker' in navigator)) return;
  }

  document.addEventListener('DOMContentLoaded', function () {
    build();
    var m = document.getElementById('main');
    if (m) m.setAttribute('tabindex', '-1');
  });

  window.LL = { icon: icon, esc: esc, fmtDate: fmtDate, levelMeter: levelMeter, tolBar: tolBar, mark: mark, reg: reg };
})();
