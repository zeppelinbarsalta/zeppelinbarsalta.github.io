/* =====================================================================
   CRONOGRAMA DE TRABAJO — módulo del tablero del equipo (/equipo/#cronograma)
   - Fernando (acceso "accesos") arma el mes: toca las celdas de cada día,
     guarda como borrador y publica.
   - El resto del personal ve los meses publicados (sin importes) y su
     propia fila resaltada con sus días y su próximo turno.
   Mismo formato que "Asistencia del personal" de la Caja, separado por área.
   Personal, roles y jornales: se traen de la Caja (CONFIG.staff).
   Backend: Apps Script de la Maestra, acciones cron_* (Cronograma.gs).
   Depende de globals de index.html: $, esc, toast, post, API_URL, SES,
   esAdmin, cabecera, apiAus, I.
   ===================================================================== */

const CRON_CAJA_URL = 'https://script.google.com/macros/s/AKfycbwOOfhF8X8-Aori_hF6GlyNUnHEOGa98Xxv5pOPYTkHgLc9n9c0Var2zd7f554q9Hq7/exec';
const CRON_MESES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const CRON_WD = ['D','L','M','X','J','V','S'];
const CRON_DIAS_TXT = ['dom','lun','mar','mié','jue','vie','sáb'];
const CRON_AREAS = ['Cocina','Mozos','Barra','Caja','Encargado','Seguridad','DJ','Bacha y limpieza','Mantenimiento','Otros'];
const CRON_AUS_LETRA = { franco:'L', examen:'E', aviso:'F', tarde:'T', temprano:'S' };
const CRON_AUS_TIPO = { franco:'Día libre', examen:'Examen', aviso:'Falta avisada', tarde:'Llega tarde', temprano:'Sale antes' };

const CRON_ICO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M7 14h2M11 14h2M15 14h2M7 17.5h2M11 17.5h2"/></svg>';

(function(){
  const css = `
  body.cron-ancho .wrap{max-width:1500px}
  .cg-bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 12px}
  .cg-mes{display:flex;align-items:center;gap:6px;background:var(--card);border:1px solid var(--line);border-radius:999px;padding:4px 6px}
  .cg-mes button{background:none;border:none;color:var(--zepp);font:600 18px Oswald,sans-serif;width:30px;height:30px;cursor:pointer;border-radius:50%}
  .cg-mes b{font:400 22px/1 'Bebas Neue',sans-serif;letter-spacing:1px;min-width:150px;text-align:center}
  .cg-est{font:600 10.5px Oswald,sans-serif;letter-spacing:.8px;text-transform:uppercase;padding:4px 10px;border-radius:999px;background:#222;color:#bbb}
  .cg-est.pub{background:rgba(48,209,88,.13);color:var(--ok)}
  .cg-est.bor{background:rgba(255,90,0,.15);color:var(--zepp)}
  .cg-est.dirty{background:rgba(255,69,58,.15);color:var(--bad)}
  .cg-acc{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 12px}
  .cg-btn{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:9px 14px;font:500 14px Oswald,sans-serif;letter-spacing:.4px;cursor:pointer;color:var(--txt)}
  .cg-btn:hover{border-color:var(--zepp)}
  .cg-btn.pri{background:var(--zepp);border-color:var(--zepp);color:#0A0A0A}
  .cg-btn.warn{border-color:var(--bad);color:var(--bad)}
  .cg-btn:disabled{opacity:.4;cursor:not-allowed}
  .cg-hint{color:var(--muted);font:400 12.5px Inter,sans-serif;margin:0 0 10px}
  .cg-yo{background:var(--card);border:1px solid #5a3a20;border-radius:14px;padding:14px 16px;margin:0 0 14px}
  .cg-yo .k{font:600 11px Oswald,sans-serif;letter-spacing:1px;text-transform:uppercase;color:var(--zepp)}
  .cg-yo .big{font:400 30px/1.1 'Bebas Neue',sans-serif;letter-spacing:1px;margin:4px 0 8px}
  .cg-yo .ds{display:flex;flex-wrap:wrap;gap:6px}
  .cg-yo .ds span{background:var(--card2);border:1px solid var(--line);border-radius:8px;padding:4px 9px;font:500 13px Oswald,sans-serif}
  .cg-yo .ds span.pas{opacity:.4}
  .cg-yo .ds span.hoy{border-color:var(--zepp);color:var(--zepp)}
  .cg-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch;background:var(--card);border:1px solid var(--line);border-radius:12px}
  .cg{border-collapse:separate;border-spacing:0;font-size:11px;font-family:Oswald,sans-serif}
  .cg th,.cg td{border-bottom:1px solid var(--line);border-right:1px solid var(--line);text-align:center}
  .cg thead th{color:var(--muted);font-weight:600;height:34px;min-width:24px;position:sticky;top:0;background:var(--card);padding:2px 0;z-index:1}
  .cg .wd{display:block;font-size:8px;color:#5c5751;text-transform:uppercase;line-height:1;margin-bottom:2px}
  .cg .dn{display:block;font-size:11px;line-height:1.1}
  .cg thead th.wk,.cg thead th.wk .wd{color:#FFB300}
  .cg thead th.hoy{box-shadow:inset 0 3px 0 var(--zepp);color:var(--txt)}
  .cg tbody td.c{width:22px;height:24px}
  .cg.ed tbody td.c{cursor:pointer}
  .cg tbody td.c.wk{background:rgba(128,128,128,.10)}
  .cg tbody td.c.on{background:var(--zepp);border-radius:3px}
  .cg .nm{text-align:left;padding:6px 10px 6px 8px;white-space:nowrap;position:sticky;left:0;background:var(--card);z-index:2;min-width:150px;font-size:13px}
  .cg thead .nm{z-index:3}
  .cg .nm span{font-size:9px;color:var(--muted);text-transform:uppercase;letter-spacing:.03em;margin-left:6px}
  .cg .tt{padding:0 8px;font-weight:700;color:var(--muted);min-width:46px;width:46px;background:var(--card);font-family:'JetBrains Mono',ui-monospace,monospace}
  .cg .im{padding:0 10px;font-weight:700;color:#FFB300;min-width:100px;width:100px;background:var(--card);text-align:right;font-size:12px;font-family:'JetBrains Mono',ui-monospace,monospace}
  .cg tr.ar td{background:#101010;height:28px}
  .cg tr.ar td.nm{font:400 17px/1 'Bebas Neue',sans-serif;letter-spacing:1.2px;color:var(--zepp);background:#101010}
  .cg tr.ar td.nm small{font:500 10px Oswald,sans-serif;color:var(--muted);letter-spacing:.5px;margin-left:8px}
  .cg tr.sub td{height:20px;font-size:10px;color:var(--muted);font-family:'JetBrains Mono',ui-monospace,monospace}
  .cg tr.sub td.nm{font:500 10px Oswald,sans-serif;text-transform:uppercase;letter-spacing:.5px;color:#5c5751}
  .cg tr.sub td.z{color:var(--bad)}
  .cg tr.me td.nm{color:var(--zepp);font-weight:600;box-shadow:inset 3px 0 0 var(--zepp)}
  .cg tr.me td.c:not(.on){background:rgba(255,90,0,.07)}
  .cg tfoot td{height:30px;font-weight:700;border-top:2px solid var(--line);font-family:'JetBrains Mono',ui-monospace,monospace;font-size:11px}
  .cg tfoot td.nm{font:600 12px Oswald,sans-serif;text-transform:uppercase;letter-spacing:.05em;color:var(--muted)}
  .cg tfoot td.tt{color:var(--txt)}
  .cg td.ax{position:relative;box-shadow:inset 0 0 0 2px #ff453a}
  .cg td.ax.ap{box-shadow:inset 0 0 0 2px #ff9f0a}
  .cg td.ax::after{content:attr(data-a);position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:700 10px/1 system-ui,sans-serif;color:#ff453a;pointer-events:none}
  .cg td.ax.ap::after{color:#ff9f0a}
  .cg td.ax.on::after{color:#fff}
  .cg-leg{margin:8px 2px 0;font:12px/1.4 Inter,system-ui,sans-serif;color:var(--muted);display:flex;flex-wrap:wrap;gap:6px 14px}
  .cg-leg i{display:inline-block;width:12px;height:12px;border-radius:2px;vertical-align:-2px;margin-right:4px}
  .cg-leg i.t{background:var(--zepp)}
  .cg-leg i.a{box-shadow:inset 0 0 0 2px #ff453a}
  .cg-leg i.p{box-shadow:inset 0 0 0 2px #ff9f0a}
  .cg-areas{margin-top:16px;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px 14px}
  .cg-areas summary{cursor:pointer;font:500 15px Oswald,sans-serif}
  .cg-areas .ls{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:6px 14px;margin-top:10px}
  .cg-areas label{display:flex;align-items:center;gap:8px;font:400 13px Inter,sans-serif;border-top:1px solid #1f1f1f;padding:5px 0}
  .cg-areas label span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .cg-areas select{background:var(--bg);border:1px solid var(--line);color:var(--txt);border-radius:8px;padding:5px 6px;font:400 13px Oswald,sans-serif}
  `;
  const st = document.createElement('style'); st.id = 'cron-css'; st.textContent = css; document.head.appendChild(st);
})();

/* ---------------- utilidades ---------------- */
const cronHoy = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
const cronMesHoy = () => cronHoy().slice(0, 7);
function cronShift(ym, n){ let [y, m] = ym.split('-').map(Number); m += n; while(m < 1){ m += 12; y--; } while(m > 12){ m -= 12; y++; } return y + '-' + String(m).padStart(2, '0'); }
const cronNDias = ym => { const p = ym.split('-').map(Number); return new Date(p[0], p[1], 0).getDate(); };
const cronDow = (ym, d) => { const p = ym.split('-').map(Number); return new Date(p[0], p[1] - 1, d).getDay(); };
const cronLabel = ym => CRON_MESES[Number(ym.slice(5, 7)) - 1] + ' ' + ym.slice(0, 4);
const cronFmt = n => '$' + Math.round(Number(n) || 0).toLocaleString('es-AR');
const cronNorm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const cronDig = x => String(x == null ? '' : x).replace(/\D/g, '');
function cronAreaRol(role){
  const r = cronNorm(role);
  if(!r) return 'Otros';
  if(/cocin|cocina|chef|parrill|pizz/.test(r)) return 'Cocina';
  if(/mozo|moza|mesero|camarer|salon/.test(r)) return 'Mozos';
  if(/barman|barra|bartend|barten/.test(r)) return 'Barra';
  if(/cajer|caja/.test(r)) return 'Caja';
  if(/encargad|gerent|supervis/.test(r)) return 'Encargado';
  if(/seguridad|patov|vigil/.test(r)) return 'Seguridad';
  if(/^dj|\bdj\b|music/.test(r)) return 'DJ';
  if(/bach|lavad|limpie/.test(r)) return 'Bacha y limpieza';
  if(/manten/.test(r)) return 'Mantenimiento';
  return 'Otros';
}
function cronArea(s){ return (CRON.areas && CRON.areas[s.id]) || cronAreaRol(s.role); }
function cronApi(action, data){ return apiAus(action, data); }

/* ---------------- estado ---------------- */
const CRON = { mes: null, plan: null, estado: '', actualizado: '', admin: false, yo: '', areas: {}, dias: {}, staff: [],
               dirty: false, cargando: false, cajaStaff: null, aus: null, ausMes: '', armado: {} };
let CRONR = null;   // resumen para la portada {proximo, nuevo}

/* ---------------- portada ---------------- */
async function cargarCronResumen(){
  try{
    const m0 = cronMesHoy(), m1 = cronShift(m0, 1);
    const [a, b] = await Promise.all([cronApi('cron_leer', {mes: m0}), cronApi('cron_leer', {mes: m1})]);
    const R = {proximo: '', nuevo: false, dias: 0};
    const hoy = cronHoy();
    [a, b].forEach(j => {
      if(!j || !j.ok || !j.plan || j.estado !== 'publicado') return;
      if(j.actualizado){ let visto = ''; try{ visto = localStorage.getItem('zpp_cron_visto_' + j.mes) || ''; }catch(e){} if(j.actualizado > visto) R.nuevo = true; }
      if(!j.yo) return;
      const l = (j.plan.dias || {})[j.yo] || [];
      l.forEach(d => { const iso = j.mes + '-' + String(d).padStart(2, '0'); if(iso >= hoy && (!R.proximo || iso < R.proximo)) R.proximo = iso; });
      if(j.mes === m0) R.dias = l.length;
    });
    CRONR = R;
    const v = (location.hash.slice(1) || '').split('/')[0]; if(!v) vHome();
  }catch(e){}
}
function cronTag(){
  if(!CRONR) return {};
  if(CRONR.nuevo) return {tag: 'Actualizado', cls: 'o'};
  return {};
}
function cronDs(){
  if(typeof I !== 'undefined' && !I.cron) I.cron = CRON_ICO;   // index.html define I después de cargar este archivo
  if(CRONR && CRONR.proximo){
    const d = new Date(CRONR.proximo + 'T12:00:00Z');
    const txt = CRON_DIAS_TXT[d.getUTCDay()] + ' ' + CRONR.proximo.slice(8, 10) + '/' + CRONR.proximo.slice(5, 7);
    return CRONR.proximo === cronHoy() ? 'Hoy trabajás.' : 'Tu próximo turno: ' + txt + '.';
  }
  return 'Qué días trabaja cada uno en el mes.';
}

/* ---------------- vista ---------------- */
async function vCron(){
  document.body.classList.add('cron-ancho');
  if(!CRON.mes) CRON.mes = cronMesHoy();
  $('#view').innerHTML = cabecera('Cronograma de trabajo', esAdmin() ? 'Días de trabajo planificados por área' : 'Tus días de trabajo del mes') + '<div id="cgBox"><span class="mut">Cargando…</span></div>';
  await cronCargar();
}

async function cronCargar(){
  const mes = CRON.mes;
  CRON.cargando = true;
  try{
    const j = await cronApi('cron_leer', {mes});
    if(mes !== CRON.mes) return;
    if(!j || !j.ok){ $('#cgBox').innerHTML = `<div class="pend">${esc((j && j.error) || 'No se pudo cargar el cronograma.')}</div>`; return; }
    CRON.admin = !!j.admin;
    CRON.areas = j.areas || {};
    CRON.plan = j.plan;
    CRON.estado = j.plan ? (j.estado || 'borrador') : '';
    CRON.actualizado = j.actualizado || '';
    CRON.yo = j.yo || '';
    CRON.dias = {};
    Object.keys((j.plan && j.plan.dias) || {}).forEach(id => { CRON.dias[id] = (j.plan.dias[id] || []).slice(); });
    CRON.dirty = false;
    if(CRON.admin){ await cronStaffCaja(); cronAus(mes); }
    cronArmarStaff();
    if(j.plan && j.estado === 'publicado' && j.actualizado){ try{ localStorage.setItem('zpp_cron_visto_' + mes, j.actualizado); }catch(e){} if(CRONR && mes >= cronMesHoy()){ CRONR.nuevo = false; } }
    cronPintar();
  }catch(e){
    if(e.message !== 'sesion' && $('#cgBox')) $('#cgBox').innerHTML = '<div class="pend">No se pudo conectar. Probá de nuevo.</div>';
  }finally{ CRON.cargando = false; }
}

/* Personal de la Caja (solo admin): fuente de nombres, roles, DNI y jornales */
async function cronStaffCaja(){
  if(CRON.cajaStaff) return;
  try{
    const r = await fetch(CRON_CAJA_URL, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify({token: SES.token, action: 'leer'})});
    const j = await r.json();
    if(j && j.ok && j.data){ const d = JSON.parse(j.data || '{}'); if(d.config && Array.isArray(d.config.staff) && d.config.staff.length){ CRON.cajaStaff = d.config.staff; return; } }
  }catch(e){}
  try{ const c = JSON.parse(localStorage.getItem('zc_config_v1') || 'null'); if(c && Array.isArray(c.staff) && c.staff.length) CRON.cajaStaff = c.staff; }catch(e){}
}

function cronArmarStaff(){
  const plan = CRON.plan || {}, pStaff = Array.isArray(plan.staff) ? plan.staff : [];
  let lista;
  if(CRON.admin && CRON.cajaStaff){
    lista = CRON.cajaStaff.map(s => {
      const prev = pStaff.find(p => p.id === String(s.id)) || {};
      return {id: String(s.id), name: s.name || prev.name || '', role: s.role || prev.role || '', dni: s.dni || prev.dni || '', jornal: Number(s.jornal) || 0};
    });
    // una persona = un DNI: si el código cambió en la Caja, sus días pasan al código actual
    const porDni = {}, pasar = (de, a) => { if(CRON.dias[de]){ CRON.dias[a] = [...new Set((CRON.dias[a] || []).concat(CRON.dias[de]))]; delete CRON.dias[de]; } };
    lista = lista.filter(s => { const d = cronDig(s.dni); if(!d) return true; if(porDni[d]){ if(!porDni[d].jornal) porDni[d].jornal = s.jornal; pasar(s.id, porDni[d].id); return false; } porDni[d] = s; return true; });
    pStaff.forEach(p => { const x = porDni[cronDig(p.dni)]; if(x && x.id !== p.id){ if(!x.jornal) x.jornal = Number(p.jornal) || 0; pasar(p.id, x.id); } });
    // quien ya no está en la Caja pero tiene días cargados en este mes, se mantiene
    pStaff.forEach(p => { if(!lista.some(x => x.id === p.id) && (CRON.dias[p.id] || []).length) lista.push(Object.assign({}, p)); });
  } else {
    lista = pStaff.map(p => Object.assign({}, p));
  }
  lista.forEach(s => { s.area = CRON.admin ? cronArea(s) : (s.area || cronAreaRol(s.role)); });
  CRON.staff = lista;
}

function cronBloques(){
  const g = {};
  CRON.staff.forEach(s => { (g[s.area] = g[s.area] || []).push(s); });
  const orden = CRON_AREAS.filter(a => g[a]).concat(Object.keys(g).filter(a => !CRON_AREAS.includes(a)).sort());
  return orden.map(a => ({area: a, staff: g[a].sort((x, y) => String(x.name || '').localeCompare(String(y.name || ''), 'es', {sensitivity: 'base'}))}));
}

function cronPintar(){
  const box = $('#cgBox'); if(!box) return;
  const mes = CRON.mes, n = cronNDias(mes), hoy = cronHoy(), adm = CRON.admin;
  const meta = [];
  for(let i = 1; i <= n; i++){ const wd = cronDow(mes, i); meta.push({d: i, wd: CRON_WD[wd], wk: (wd === 0 || wd === 6), hoy: (mes + '-' + String(i).padStart(2, '0')) === hoy}); }

  const est = !CRON.plan && !CRON.dirty ? '<span class="cg-est">Sin armar</span>'
    : CRON.dirty ? '<span class="cg-est dirty">Cambios sin guardar</span>'
    : CRON.estado === 'publicado' ? '<span class="cg-est pub">Publicado</span>' : '<span class="cg-est bor">Borrador · no lo ve el equipo</span>';
  const barra = `<div class="cg-bar">
      <div class="cg-mes"><button type="button" id="cgPrev" aria-label="Mes anterior">‹</button><b>${esc(cronLabel(mes))}</b><button type="button" id="cgNext" aria-label="Mes siguiente">›</button></div>
      ${adm ? est : ''}
    </div>`;

  // empleado sin plan publicado
  if(!adm && !CRON.plan){
    box.innerHTML = barra + `<div class="pend">El cronograma de ${esc(cronLabel(mes).toLowerCase())} todavía no está publicado. Cuando la gerencia lo publique lo vas a ver acá.</div>`;
    cronWireNav(); return;
  }
  if(!adm && !CRON.staff.length){
    box.innerHTML = barra + `<div class="pend">No figurás en el cronograma de ${esc(cronLabel(mes).toLowerCase())}. Si creés que es un error, avisale a la gerencia.</div>`;
    cronWireNav(); return;
  }
  if(adm && !CRON.staff.length){
    box.innerHTML = barra + '<div class="pend">No se pudo traer el personal de la Caja. Abrí la Caja una vez en este equipo y volvé a entrar.</div>';
    cronWireNav(); return;
  }

  // resumen personal
  let yoHtml = '';
  const yoS = CRON.staff.find(s => s.id === CRON.yo);
  if(yoS){
    const l = (CRON.dias[yoS.id] || []).slice().sort((a, b) => a - b);
    const chips = l.map(d => { const iso = mes + '-' + String(d).padStart(2, '0'); return `<span class="${iso < hoy ? 'pas' : ''}${iso === hoy ? ' hoy' : ''}">${CRON_DIAS_TXT[cronDow(mes, d)]} ${d}</span>`; }).join('');
    yoHtml = `<div class="cg-yo"><div class="k">Tus días · ${esc(cronLabel(mes))}</div>
      <div class="big">${l.length ? l.length + (l.length === 1 ? ' día' : ' días') : 'Sin días asignados'}</div>
      ${l.length ? `<div class="ds">${chips}</div>` : ''}</div>`;
  }

  const acciones = adm ? `<div class="cg-acc">
      <button type="button" class="cg-btn" id="cgBorr" ${CRON.dirty || CRON.estado !== 'borrador' ? '' : 'disabled'}>Guardar borrador</button>
      <button type="button" class="cg-btn pri" id="cgPub" ${CRON.dirty || CRON.estado !== 'publicado' ? '' : 'disabled'}>${CRON.estado === 'publicado' ? 'Guardar y publicar cambios' : 'Publicar al equipo'}</button>
      <button type="button" class="cg-btn" id="cgCopy">Copiar mes anterior</button>
      <button type="button" class="cg-btn" id="cgClear">Limpiar mes</button>
      <button type="button" class="cg-btn" id="cgXls">↓ Exportar (Excel)</button>
    </div>
    <p class="cg-hint">Tocá una celda para asignar o sacar ese día. Los fines de semana quedan resaltados. El equipo solo ve el mes cuando está publicado.</p>` : '';

  // tabla
  const head = meta.map(m => `<th class="${m.wk ? 'wk' : ''}${m.hoy ? ' hoy' : ''}"><span class="wd">${m.wd}</span><span class="dn">${m.d}</span></th>`).join('');
  const cols = n + 2 + (adm ? 1 : 0);
  let body = '', totDias = 0, totImp = 0;
  const porDia = new Array(n).fill(0);
  cronBloques().forEach(b => {
    const sub = new Array(n).fill(0);
    let rows = '';
    b.staff.forEach(s => {
      const set = new Set(CRON.dias[s.id] || []);
      let c = 0;
      const cells = meta.map((m, i) => { const on = set.has(m.d); if(on){ c++; sub[i]++; porDia[i]++; } return `<td class="c${on ? ' on' : ''}${m.wk ? ' wk' : ''}" data-s="${esc(s.id)}" data-d="${m.d}"></td>`; }).join('');
      const imp = c * (Number(s.jornal) || 0);
      totDias += c; totImp += imp;
      rows += `<tr class="${s.id === CRON.yo ? 'me' : ''}"><td class="nm">${esc(s.name || '—')}${s.role ? `<span>${esc(s.role)}</span>` : ''}</td>${cells}<td class="tt">${c}</td>${adm ? `<td class="im">${cronFmt(imp)}</td>` : ''}</tr>`;
    });
    if(!adm){ body += rows; return; }
    body += `<tr class="ar"><td class="nm">${esc(b.area)}<small>${b.staff.length} ${b.staff.length === 1 ? 'persona' : 'personas'}</small></td><td colspan="${cols - 1}"></td></tr>` + rows +
      `<tr class="sub"><td class="nm">${esc(b.area)} por día</td>${sub.map((x, i) => `<td>${x || "·"}</td>`).join('')}<td></td>${adm ? '<td></td>' : ''}</tr>`;
  });
  const foot = `<tr><td class="nm">Total por día</td>${porDia.map(x => `<td>${x || '·'}</td>`).join('')}<td class="tt">${totDias}</td>${adm ? `<td class="im">${cronFmt(totImp)}</td>` : ''}</tr>`;
  const tabla = `<div class="cg-wrap"><table class="cg${adm ? ' ed' : ''}" id="cgTab">
      <thead><tr><th class="nm">Empleado</th>${head}<th class="tt">Días</th>${adm ? '<th class="im">Importe</th>' : ''}</tr></thead>
      <tbody>${body}</tbody>${adm ? `<tfoot>${foot}</tfoot>` : ''}</table></div>
      <div class="cg-leg"><span><i class="t"></i>Trabaja</span>${adm ? '<span><i class="a"></i>Ausencia pedida (L libre · E examen · F falta · T tarde · S sale antes)</span><span><i class="p"></i>Pedido sin aprobar</span>' : ''}</div>`;

  const areasHtml = adm ? `<details class="cg-areas" id="cgAreas"><summary>Áreas del personal</summary>
      <p class="cg-hint" style="margin-top:8px">Por defecto el área sale del rol cargado en la Caja. Si alguien va en otra área, cambiala acá: queda guardado para todos los meses.</p>
      <div class="ls">${CRON.staff.slice().sort((a, b) => String(a.name).localeCompare(String(b.name), 'es')).map(s => `<label><span>${esc(s.name)}</span><select data-area="${esc(s.id)}">${CRON_AREAS.map(a => `<option${a === s.area ? ' selected' : ''}>${esc(a)}</option>`).join('')}</select></label>`).join('')}</div>
    </details>` : '';

  const pie = !adm && CRON.actualizado ? `<p class="mut" style="margin-top:10px">Actualizado el ${esc(new Date(CRON.actualizado).toLocaleDateString('es-AR', {day: '2-digit', month: '2-digit'}))}. Si necesitás un día, pedilo desde <a href="#ausencias" style="color:var(--zepp);text-decoration:underline">Ausencias</a>.</p>` : '';

  const abierto = $('#cgAreas') && $('#cgAreas').open;
  const sx = $('.cg-wrap') ? $('.cg-wrap').scrollLeft : null;
  box.innerHTML = barra + yoHtml + acciones + tabla + areasHtml + pie;
  if(abierto && $('#cgAreas')) $('#cgAreas').open = true;
  if(sx !== null && $('.cg-wrap')) $('.cg-wrap').scrollLeft = sx;
  else if($('.cg-wrap') && mes === cronMesHoy()){
    const th = document.querySelector('#cgTab thead th.hoy');
    if(th){ const w = $('.cg-wrap'); w.scrollLeft = Math.max(0, th.offsetLeft - 190); }
  }

  cronWireNav();
  cronPintarAus();
  if(!adm) return;
  document.querySelectorAll('#cgTab td.c').forEach(td => td.addEventListener('click', () => {
    const id = td.dataset.s, d = Number(td.dataset.d);
    const l = CRON.dias[id] || (CRON.dias[id] = []);
    const k = l.indexOf(d);
    if(k >= 0) l.splice(k, 1); else l.push(d);
    CRON.dirty = true;
    cronPintar();
  }));
  $('#cgBorr').addEventListener('click', () => cronGuardar('borrador'));
  $('#cgPub').addEventListener('click', () => cronGuardar('publicado'));
  cronDobleToque($('#cgCopy'), 'Tocá de nuevo para reemplazar', cronCopiarAnterior);
  cronDobleToque($('#cgClear'), 'Tocá de nuevo para borrar todo', () => { CRON.dias = {}; CRON.dirty = true; cronPintar(); });
  $('#cgXls').addEventListener('click', cronExcel);
  document.querySelectorAll('#cgAreas select').forEach(sel => sel.addEventListener('change', async () => {
    const id = sel.dataset.area, area = sel.value;
    const s = CRON.staff.find(x => x.id === id);
    const nuevo = Object.assign({}, CRON.areas);
    if(s && area === cronAreaRol(s.role)) delete nuevo[id]; else nuevo[id] = area;
    try{
      const r = await cronApi('cron_areas', {areas: nuevo});
      if(r && r.ok){ CRON.areas = r.areas || nuevo; if(s){ s.area = area; } CRON.dirty = CRON.dirty || !!CRON.plan; toast('Área actualizada. Guardá el mes para que el equipo la vea.'); cronPintar(); }
      else toast((r && r.error) || 'No se pudo guardar.');
    }catch(e){ if(e.message !== 'sesion') toast('No se pudo conectar.'); }
  }));
}

function cronDobleToque(btn, aviso, fn){
  if(!btn) return;
  const txt = btn.textContent;
  btn.addEventListener('click', () => {
    if(btn.dataset.arm){ delete btn.dataset.arm; btn.classList.remove('warn'); btn.textContent = txt; fn(); return; }
    btn.dataset.arm = '1'; btn.classList.add('warn'); btn.textContent = aviso;
    setTimeout(() => { if(btn.isConnected && btn.dataset.arm){ delete btn.dataset.arm; btn.classList.remove('warn'); btn.textContent = txt; } }, 3500);
  });
}

function cronWireNav(){
  const ir = n => {
    if(CRON.cargando) return;
    if(CRON.dirty && !CRON._avisoNav){ CRON._avisoNav = true; toast('Tenés cambios sin guardar. Tocá de nuevo para salir sin guardar.'); setTimeout(() => { CRON._avisoNav = false; }, 3500); return; }
    CRON._avisoNav = false;
    CRON.mes = cronShift(CRON.mes, n);
    $('#cgBox').innerHTML = '<span class="mut">Cargando…</span>';
    cronCargar();
  };
  const p = $('#cgPrev'), nx = $('#cgNext');
  if(p) p.addEventListener('click', () => ir(-1));
  if(nx) nx.addEventListener('click', () => ir(1));
}

async function cronGuardar(estado){
  const btns = ['#cgBorr', '#cgPub'].map(s => $(s)).filter(Boolean);
  btns.forEach(b => b.disabled = true);
  const plan = {
    staff: CRON.staff.map(s => ({id: s.id, name: s.name, role: s.role, area: s.area, dni: s.dni || '', jornal: Number(s.jornal) || 0})),
    dias: CRON.dias
  };
  try{
    const r = await cronApi('cron_guardar', {mes: CRON.mes, estado, plan});
    if(r && r.ok){
      CRON.plan = plan; CRON.estado = r.estado; CRON.actualizado = r.actualizado; CRON.dirty = false;
      toast(r.estado === 'publicado' ? 'Publicado: el equipo ya lo ve.' : 'Borrador guardado.');
      cronPintar();
    } else { toast((r && r.error) || 'No se pudo guardar.'); btns.forEach(b => b.disabled = false); }
  }catch(e){ if(e.message !== 'sesion') toast('No se pudo conectar.'); btns.forEach(b => b.disabled = false); }
}

/* Copia el patrón por día de la semana del mes anterior:
   si alguien trabajó al menos la mitad de los jueves, se le marcan todos los jueves. */
async function cronCopiarAnterior(){
  const ant = cronShift(CRON.mes, -1);
  try{
    const j = await cronApi('cron_leer', {mes: ant});
    const dAnt = (j && j.ok && j.plan && j.plan.dias) || {};
    if(!Object.keys(dAnt).length){ toast('El mes anterior no tiene cronograma cargado.'); return; }
    const nA = cronNDias(ant), nM = cronNDias(CRON.mes);
    const occ = new Array(7).fill(0);
    for(let d = 1; d <= nA; d++) occ[cronDow(ant, d)]++;
    const nuevo = {};
    Object.keys(dAnt).forEach(id => {
      const cnt = new Array(7).fill(0);
      dAnt[id].forEach(d => cnt[cronDow(ant, d)]++);
      const l = [];
      for(let d = 1; d <= nM; d++){ const w = cronDow(CRON.mes, d); if(cnt[w] && cnt[w] * 2 >= occ[w]) l.push(d); }
      if(l.length) nuevo[id] = l;
    });
    CRON.dias = nuevo; CRON.dirty = true;
    toast('Copiado de ' + cronLabel(ant).toLowerCase() + '. Revisalo y guardá.');
    cronPintar();
  }catch(e){ if(e.message !== 'sesion') toast('No se pudo conectar.'); }
}

/* Ausencias pedidas del mes (solo admin), igual que la grilla de la Caja */
async function cronAus(mes){
  CRON.aus = null; CRON.ausMes = mes;
  try{
    const r = await cronApi('aus_proximas', {desde: mes + '-01', hasta: mes + '-' + String(cronNDias(mes)).padStart(2, '0')});
    if(CRON.ausMes !== mes) return;
    if(r && r.ok){ CRON.aus = r.items || []; cronPintarAus(); }
  }catch(e){}
}
function cronPintarAus(){
  if(!CRON.admin || !CRON.aus) return;
  const idPorDni = {};
  CRON.staff.forEach(s => { const d = cronDig(s.dni); if(d) idPorDni[d] = s.id; });
  const marca = {};
  CRON.aus.forEach(a => {
    if(!a.fecha || a.fecha.slice(0, 7) !== CRON.mes) return;
    const id = idPorDni[cronDig(a.dni)]; if(!id) return;
    const k = id + '|' + Number(a.fecha.slice(8, 10));
    const prev = marca[k];
    if(!prev || prev.tipo === 'tarde' || prev.tipo === 'temprano') marca[k] = a;
  });
  document.querySelectorAll('#cgTab td.c').forEach(td => {
    const a = marca[td.dataset.s + '|' + td.dataset.d];
    if(!a) return;
    td.classList.add('ax'); if(a.estado === 'pendiente') td.classList.add('ap');
    td.setAttribute('data-a', CRON_AUS_LETRA[a.tipo] || '•');
    td.title = (CRON_AUS_TIPO[a.tipo] || a.tipo) + (a.hora ? ' ' + a.hora : '') + (a.estado === 'pendiente' ? ' (sin aprobar)' : '');
  });
}

/* Excel, mismo armado que la exportación de asistencia de la Caja + área */
function cronCargarXLSX(){
  return new Promise((ok, mal) => {
    if(window.XLSX) return ok();
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
    s.onload = () => ok(); s.onerror = () => mal(new Error('xlsx'));
    document.head.appendChild(s);
  });
}
async function cronExcel(){
  try{ await cronCargarXLSX(); }catch(e){ toast('No se pudo cargar el exportador.'); return; }
  const mes = CRON.mes, n = cronNDias(mes);
  const rowDia = ['', '', ''], rowNum = ['Área', 'Empleado', 'Rol'];
  for(let i = 1; i <= n; i++){ rowDia.push(CRON_WD[cronDow(mes, i)]); rowNum.push(i); }
  rowDia.push('', ''); rowNum.push('Total dias', 'Total $');
  const aoa = [['Cronograma de trabajo · ' + cronLabel(mes) + (CRON.dirty ? ' (sin guardar)' : CRON.estado === 'borrador' ? ' (borrador)' : '')], rowDia, rowNum];
  const porDia = new Array(n).fill(0);
  cronBloques().forEach(b => {
    b.staff.forEach(s => {
      const set = new Set(CRON.dias[s.id] || []);
      const row = [b.area, s.name || '', s.role || '']; let c = 0;
      for(let i = 1; i <= n; i++){ const on = set.has(i); row.push(on ? 'X' : ''); if(on){ c++; porDia[i - 1]++; } }
      row.push(c, c * (Number(s.jornal) || 0));
      aoa.push(row);
    });
  });
  aoa.push(['', 'Total por día', ''].concat(porDia).concat([porDia.reduce((a, b) => a + b, 0), '']));
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws['!cols'] = [{wch: 16}, {wch: 26}, {wch: 16}].concat(Array(n).fill({wch: 3.5})).concat([{wch: 10}, {wch: 13}]);
  XLSX.utils.book_append_sheet(wb, ws, 'Cronograma');
  XLSX.writeFile(wb, 'Cronograma_' + mes + '.xlsx');
}

window.addEventListener('beforeunload', e => { if(CRON.dirty && CRON.admin){ e.preventDefault(); e.returnValue = ''; } });
