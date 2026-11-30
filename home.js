(function () {
  var D = window.LL_DATA, S = window.LL_STORE, L = window.LL;
  document.getElementById('homePlate').innerHTML = '<span class="plate" style="display:block">' + window.LL_PLATE('foliose') + '</span>';
  document.getElementById('icScan').innerHTML = L.icon('camera');
  document.getElementById('icGo1').innerHTML = L.icon('arrow');
  document.getElementById('icGo2').innerHTML = L.icon('arrow');

  var strip = '';
  ['fruticose', 'foliose', 'crustose'].forEach(function (f) { strip += '<span>' + window.LL_PLATE(f) + '</span>'; });
  document.getElementById('libStrip').innerHTML = strip;

  var list = S.list();
  if (list.length) {
    var last = list[0], g = D.GROUPS[last.form];
    document.getElementById('histThumb').innerHTML = last.thumb ? '<img alt="" src="' + last.thumb + '">' : L.icon('history');
    var place = last.place ? L.esc(last.place) : 'ยังไม่ระบุจุด';
    document.getElementById('histSub').innerHTML = 'สแกนแล้ว ' + list.length + ' ครั้ง ล่าสุด ' + (g ? g.th : 'ไม่ระบุ') + ' · ' + place + '<br>' + L.fmtDate(last.ts);
  } else {
    document.getElementById('histThumb').innerHTML = L.icon('history');
  }
})();
