/* Aviso de horarios de fiestas 2026 · Zeppelin Bar
   Se oculta solo el 2/1/2027 a las 20:30 (hora de Salta) y muestra solo los días que no pasaron. */
(function () {
  var FIN = Date.parse('2027-01-02T20:30:00-03:00');
  if (Date.now() >= FIN) return;

  // [fecha, cierre (null = cerrado)]. Abre siempre 20:30.
  var D = [
    ['2026-12-23', '05:00'], ['2026-12-24', null],
    ['2026-12-25', '05:00'], ['2026-12-26', '05:00'],
    ['2026-12-27', '03:00'], ['2026-12-28', '03:00'],
    ['2026-12-29', '03:00'], ['2026-12-30', '05:00'],
    ['2026-12-31', null], ['2027-01-01', null]
  ];

  var p = location.pathname;
  var L = p.indexOf('/en/') === 0 ? 'en' : (p.indexOf('/pt/') === 0 ? 'pt' : 'es');
  var T = {
    es: { tit: 'Horarios de las fiestas', dias: ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'], cer: 'Cerrado', luego: 'Volvemos el sáb 2/1 a las 20:30.', x: 'Cerrar aviso' },
    en: { tit: 'Holiday opening hours', dias: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], cer: 'Closed', luego: 'We reopen Sat Jan 2 at 8:30 pm.', x: 'Close notice' },
    pt: { tit: 'Horários das festas', dias: ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'], cer: 'Fechado', luego: 'Voltamos no sáb 2/1 às 20:30.', x: 'Fechar aviso' }
  }[L];

  // Un día deja de mostrarse cuando termina su noche (06:00 del día siguiente)
  var ahora = Date.now();
  var items = D.filter(function (d) {
    return Date.parse(d[0] + 'T06:00:00-03:00') + 864e5 > ahora;
  }).map(function (d) {
    var f = new Date(d[0] + 'T12:00:00-03:00');
    var et = T.dias[f.getUTCDay()] + ' ' + f.getUTCDate() + '/' + (f.getUTCMonth() + 1);
    return '<span class="zf-i' + (d[1] ? '' : ' zf-c') + '"><b>' + et + '</b> ' +
      (d[1] ? '20:30–' + d[1] : T.cer) + '</span>';
  });

  // Datos estructurados para buscadores
  var ld = document.createElement('script');
  ld.type = 'application/ld+json';
  ld.text = JSON.stringify({
    '@context': 'https://schema.org', '@type': 'BarOrPub', name: 'Zeppelin Bar', url: 'https://zeppelin-bar.com/',
    specialOpeningHoursSpecification: D.map(function (d) {
      return d[1]
        ? { '@type': 'OpeningHoursSpecification', validFrom: d[0], validThrough: d[0], opens: '20:30', closes: d[1] }
        : { '@type': 'OpeningHoursSpecification', validFrom: d[0], validThrough: d[0], opens: '00:00', closes: '00:00' };
    })
  });
  document.head.appendChild(ld);

  try { if (sessionStorage.getItem('zfOff') === '1') return; } catch (e) {}

  var css = '#zf{position:relative;z-index:9999;background:#0a0a0a;border-bottom:3px solid #FE5C01;color:#f3eee6;' +
    'font:14px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;padding:12px 44px 12px 16px;text-align:center}' +
    '#zf .zf-t{color:#FE5C01;font-weight:800;letter-spacing:.06em;text-transform:uppercase;margin-right:8px}' +
    '#zf .zf-l{display:inline}#zf .zf-i{display:inline-block;margin:2px 7px;white-space:nowrap}' +
    '#zf .zf-i b{color:#fff}#zf .zf-c{color:#FE5C01}#zf .zf-c b{color:#FE5C01}' +
    '#zf .zf-n{display:block;margin-top:4px;color:#bbb;font-size:13px}' +
    '#zf button{position:absolute;top:8px;right:8px;background:none;border:0;color:#bbb;font-size:22px;line-height:1;cursor:pointer;padding:4px 8px}' +
    '@media(max-width:600px){#zf{font-size:13px;padding:10px 38px 10px 10px}#zf .zf-t{display:block;margin:0 0 4px}}';

  function montar() {
    if (document.getElementById('zf')) return;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var b = document.createElement('div');
    b.id = 'zf'; b.setAttribute('role', 'region'); b.setAttribute('aria-label', T.tit);
    b.innerHTML = '<span class="zf-t">' + T.tit + '</span><span class="zf-l">' + items.join('') +
      '</span><span class="zf-n">' + T.luego + '</span><button type="button" aria-label="' + T.x + '">×</button>';
    b.querySelector('button').onclick = function () {
      b.remove(); try { sessionStorage.setItem('zfOff', '1'); } catch (e) {}
    };
    document.body.insertBefore(b, document.body.firstChild);
  }
  if (document.body) montar(); else document.addEventListener('DOMContentLoaded', montar);
})();
