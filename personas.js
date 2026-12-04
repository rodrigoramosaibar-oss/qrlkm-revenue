/* Módulo Personas · bloque 1: plantilla, coste y FTE.
   Visible solo para el usuario OWNER. Los datos viven SOLO en este navegador (localStorage):
   no entran en DATA/HOT, así que "Publicar datos" nunca los sube. */
(function () {
  'use strict';
  var OWNER = 'Rodrigo Ramos', KEY = 'qrlkmPersonas_v1';
  var MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  var CONTRATOS = ['Indefinido', 'Fijo discontinuo', 'Temporal', 'Sustitución', 'Otro'];
  var CALENDARIOS = ['Operativo', 'Oficina'];

  /* ---------- cálculo (funciones puras) ---------- */
  // Base 30: mes completo = 30 días; mes parcial = días naturales activos, con tope 30.
  function diasActivos(e, y, m) {
    var ini = Date.UTC(y, m - 1, 1), fin = Date.UTC(y, m, 0), D = 86400000;
    var a = Date.parse(e.alta), b = e.baja ? Date.parse(e.baja) : Infinity;
    if (!isFinite(a)) return 0;
    var desde = Math.max(ini, a), hasta = Math.min(fin, b);
    if (hasta < desde) return 0;
    if (desde === ini && hasta === fin) return 30;
    return Math.min(30, Math.round((hasta - desde) / D) + 1);
  }
  function calcula(e, y, m, ss) {
    var d = diasActivos(e, y, m), f = d / 30, j = (+e.jornada || 0) / 100;
    var salario = (+e.bruto || 0) / 12 * f; // bruto anual ya al % de jornada, pagas incluidas
    return { dias: d, fte: f * j, salario: salario, social: salario * ss / 100, total: salario * (1 + ss / 100) };
  }
  function resumen(lista, y, m, ss) {
    var T = {}, tot = { personas: 0, fte: 0, salario: 0, social: 0, total: 0 };
    lista.forEach(function (e) {
      var c = calcula(e, y, m, ss);
      if (!c.dias) return;
      var k = e.depto + '|' + (e.ceco || '');
      var g = T[k] || (T[k] = { depto: e.depto, ceco: e.ceco || '', personas: 0, fte: 0, salario: 0, social: 0, total: 0 });
      [g, tot].forEach(function (x) { x.personas++; x.fte += c.fte; x.salario += c.salario; x.social += c.social; x.total += c.total; });
    });
    return { filas: Object.keys(T).sort().map(function (k) { return T[k]; }), tot: tot };
  }
  // Vista anual: un valor por departamento y mes. FTE = media del año; importes = suma.
  function anual(lista, y, ss, k) {
    var G = {}, tot = [], i;
    for (i = 0; i < 12; i++) tot[i] = 0;
    lista.forEach(function (e) {
      for (var m = 1; m <= 12; m++) {
        var c = calcula(e, y, m, ss);
        if (!c.dias) continue;
        var g = G[e.depto] || (G[e.depto] = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
        g[m - 1] += c[k]; tot[m - 1] += c[k];
      }
    });
    var cierra = function (nombre, v) {
      var s = v.reduce(function (a, b) { return a + b; }, 0);
      return { depto: nombre, meses: v, anio: k === 'fte' ? s / 12 : s };
    };
    return { filas: Object.keys(G).sort().map(function (n) { return cierra(n, G[n]); }), tot: cierra('Total', tot) };
  }
  // Estimación frente a P&L oficial. El comedor de personal queda fuera: el P&L no lo incluye en F&B.
  var BLOQUES = ['Cocina', 'Office', 'Sala'];
  function bloque(d) { return d === 'Cocina' ? 'Cocina' : d === 'Office (stewarding)' ? 'Office' : d === 'Comedor de personal' ? null : 'Sala'; }
  function puente(lista, pl, ss) {
    var n = pl.total.length, cero = function () { var a = [], i; for (i = 0; i < n; i++) a[i] = 0; return a; };
    var sal = { Cocina: cero(), Office: cero(), Sala: cero() }, fte = { Cocina: cero(), Office: cero(), Sala: cero() };
    lista.forEach(function (e) {
      var b = bloque(e.depto);
      if (!b) return;
      for (var m = 0; m < n; m++) { var c = calcula(e, pl.anio, m + 1, ss); sal[b][m] += c.salario; fte[b][m] += c.fte; }
    });
    var suma = cero().map(function (_, m) { return sal.Cocina[m] + sal.Office[m] + sal.Sala[m]; });
    var app = suma.map(function (v) { return v * (1 + ss / 100); });
    var lineas = BLOQUES.map(function (b) { return ['Salarios ' + b.toLowerCase(), pl.sal[b].map(function (v, m) { return v - sal[b][m]; })]; });
    lineas.push(['Seguridad Social', pl.ss.map(function (v, m) { return v - suma[m] * ss / 100; })]);
    return { app: app, dif: pl.total.map(function (v, m) { return v - app[m]; }), lineas: lineas.concat(pl.otros), fte: fte };
  }
  function plValido(p) {
    var arr = function (a) { return Array.isArray(a) && a.length === p.total.length && a.every(function (v) { return typeof v === 'number' && isFinite(v); }); };
    try {
      return Array.isArray(p.total) && p.total.length > 0 && p.total.length <= 12 && [p.total, p.budget, p.ing, p.ingBud, p.ss].every(arr) &&
        BLOQUES.every(function (b) { return arr(p.sal[b]) && arr(p.fte[b]); }) && p.otros.every(function (o) { return arr(o[1]); }) && Array.isArray(p.reparto);
    } catch (e) { return false; }
  }
  function valida(e) {
    var f = [];
    if (!String(e.nombre || '').trim()) f.push('nombre o código');
    if (!String(e.depto || '').trim()) f.push('departamento');
    if (!e.alta) f.push('fecha de alta');
    if (!(+e.bruto > 0)) f.push('salario bruto anual');
    if (!(+e.jornada > 0 && +e.jornada <= 100)) f.push('jornada entre 1 y 100');
    if (e.baja && e.alta && e.baja < e.alta) f.push('la baja no puede ser anterior al alta');
    return f;
  }
  if (typeof module !== 'undefined') { module.exports = { diasActivos: diasActivos, calcula: calcula, resumen: resumen, anual: anual, puente: puente, plValido: plValido, valida: valida }; return; }

  /* ---------- estado ---------- */
  var hoy = new Date(), S = { y: hoy.getFullYear(), m: hoy.getMonth() + 1, edit: null, k: 'total' };
  function carga() {
    try { var d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d && Array.isArray(d.emp)) return d; } catch (e) { }
    return { ss: 32, emp: [] };
  }
  var DB = carga();
  function guarda() {
    try { localStorage.setItem(KEY, JSON.stringify(DB)); return true; }
    catch (e) { alert('No se ha podido guardar en este navegador.'); return false; }
  }
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var eur = function (v) { return Math.round(v).toLocaleString('es-ES', { useGrouping: 'always' }) + ' €'; };
  var dec = function (v) { return v.toLocaleString('es-ES', { maximumFractionDigits: 2 }); };
  var opts = function (a, sel) { return a.map(function (v) { return '<option' + (v === sel ? ' selected' : '') + '>' + esc(v) + '</option>'; }).join(''); };

  /* ---------- pantalla ---------- */
  var CSS = '#ppl{padding:1rem var(--gx,1.2rem) 5rem}#ppl .pc{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:1rem;margin-bottom:1rem}' +
    '#ppl h3{margin:0 0 .7rem;font-size:.95rem}#ppl .pg{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:.7rem}' +
    '#ppl label{display:flex;flex-direction:column;gap:.25rem;font-size:.72rem}#ppl .pa select{width:auto}#ppl input,#ppl select{border:1px solid var(--line);border-radius:8px;padding:.45rem;background:var(--panel);color:var(--ink);font:inherit;font-size:.85rem}' +
    '#ppl button{border:1px solid var(--line);border-radius:999px;padding:.4rem .9rem;background:var(--panel);color:var(--ink);cursor:pointer}' +
    '#ppl .pa{display:flex;gap:.5rem;flex-wrap:wrap;align-items:center;margin-top:.8rem}#ppl .pw{overflow-x:auto}#ppl table{width:100%;border-collapse:collapse;font-size:.82rem}' +
    '#ppl th,#ppl td{padding:.4rem .5rem;border-bottom:1px solid var(--line);text-align:left;white-space:nowrap}#ppl .n{text-align:right}#ppl .nota{font-size:.75rem;opacity:.75;margin:.4rem 0 0}#ppl .err{color:#b3261e;font-size:.8rem}';

  function campo(label, id, type, val, extra) {
    return '<label>' + label + '<input id="p_' + id + '" type="' + type + '" value="' + esc(val) + '" ' + (extra || '') + '></label>';
  }
  function render() {
    var el = document.getElementById('ppl'), e = DB.emp.filter(function (x) { return x.id === S.edit; })[0] || { jornada: 100 };
    var R = resumen(DB.emp, S.y, S.m, DB.ss);
    var fila = function (g, nombre, ceco) {
      return '<tr><td>' + nombre + '</td><td>' + ceco + '</td><td class="n">' + g.personas + '</td><td class="n">' + dec(g.fte) +
        '</td><td class="n">' + eur(g.salario) + '</td><td class="n">' + eur(g.social) + '</td><td class="n">' + eur(g.total) + '</td></tr>';
    };
    var A = anual(DB.emp, S.y, DB.ss, S.k);
    var num = function (v) { return S.k === 'fte' ? v.toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : Math.round(v).toLocaleString('es-ES', { useGrouping: 'always' }); };
    var filaA = function (f) {
      return '<tr><td>' + esc(f.depto) + '</td>' + f.meses.concat(f.anio).map(function (v) { return '<td class="n">' + num(v) + '</td>'; }).join('') + '</tr>';
    };
    var estimados = DB.emp.filter(function (x) { return String(x.origen).indexOf('Estimado') === 0; }).length;

    el.innerHTML = tarjetaCoste() + tarjetaPL() +
      '<div class="pc"><h3>Estimación (Manning) · ' + S.y + ' por meses</h3><div class="pa" style="margin:0 0 .7rem"><select id="p_k">' +
      [['total', 'Coste de personal estimado (€)'], ['salario', 'Salario bruto estimado (€)'], ['social', 'Coste social estimado (€)'], ['fte', 'FTE contratado']].map(function (o) {
        return '<option value="' + o[0] + '"' + (o[0] === S.k ? ' selected' : '') + '>' + o[1] + '</option>';
      }).join('') + '</select></div><div class="pw"><table><tr><th>Departamento</th>' +
      MESES.map(function (n) { return '<th class="n">' + n.slice(0, 3) + '</th>'; }).join('') + '<th class="n">' + (S.k === 'fte' ? 'Media' : 'Año') + '</th></tr>' +
      (A.filas.length ? A.filas.map(filaA).join('') + filaA(A.tot) : '<tr><td colspan="14">Sin datos. Carga tu archivo con «Restaurar copia», al final de la página.</td></tr>') +
      '</table></div>' + (estimados ? '<p class="err">' + estimados + ' de ' + DB.emp.length + ' registros tienen salario estimado.</p>' : '') + '</div>' +

      '<div class="pc"><h3>Estimación (Manning) · payroll y FTE del mes</h3><div class="pa" style="margin:0 0 .7rem">' +
      '<select id="p_m">' + MESES.map(function (n, i) { return '<option value="' + (i + 1) + '"' + (i + 1 === S.m ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select>' +
      '<input id="p_y" type="number" min="2025" max="2035" value="' + S.y + '" style="width:6rem">' +
      '<label style="flex-direction:row;align-items:center">Coste social % <input id="p_ss" type="number" min="0" max="60" step="0.1" value="' + DB.ss + '" style="width:5rem"></label></div>' +
      '<div class="pw"><table><tr><th>Departamento</th><th>CECO</th><th class="n">Personas</th><th class="n">FTE</th><th class="n">Salario</th><th class="n">Coste social</th><th class="n">Total</th></tr>' +
      (R.filas.length ? R.filas.map(function (g) { return fila(g, esc(g.depto), esc(g.ceco)); }).join('') + fila(R.tot, '<b>Total</b>', '') : '<tr><td colspan="7">Sin empleados activos este mes.</td></tr>') +
      '</table></div><p class="nota">Estimación, no es la nómina. Bruto anual ÷ 12, base 30 días. Todavía sin ausencias, pluses, extras, finiquitos, ni comparación con budget y forecast.</p></div>' +

      '<div class="pc"><h3>' + (S.edit ? 'Editar empleado' : 'Nuevo empleado') + '</h3><div class="pg">' +
      campo('Nombre o código', 'nombre', 'text', e.nombre || '') +
      campo('Categoría profesional', 'categoria', 'text', e.categoria || '') +
      campo('Departamento / venue', 'depto', 'text', e.depto || '') +
      campo('CECO', 'ceco', 'text', e.ceco || '') +
      '<label>Contrato<select id="p_contrato">' + opts(CONTRATOS, e.contrato) + '</select></label>' +
      '<label>Salario<select id="p_origen">' + opts(['Convenio', 'Pactado'].concat(e.origen && ['Convenio', 'Pactado'].indexOf(e.origen) < 0 ? [e.origen] : []), e.origen) + '</select></label>' +
      campo('Bruto anual (€, pagas incluidas, a su jornada)', 'bruto', 'number', e.bruto || '', 'min="0" step="0.01"') +
      campo('Jornada %', 'jornada', 'number', e.jornada, 'min="1" max="100"') +
      campo('Fecha de alta', 'alta', 'date', e.alta || '') +
      campo('Fecha de baja (si la hay)', 'baja', 'date', e.baja || '') +
      '<label>Vacaciones y festivos<select id="p_calendario">' + opts(CALENDARIOS, e.calendario) + '</select></label>' +
      '</div><div class="pa"><button id="p_save">' + (S.edit ? 'Guardar cambios' : 'Dar de alta') + '</button>' +
      (S.edit ? '<button id="p_cancel">Cancelar</button>' : '') + '<span class="err" id="p_err"></span></div></div>' +

      '<div class="pc"><h3>Plantilla (' + DB.emp.length + ')</h3><div class="pw"><table><tr><th>Nombre</th><th>Departamento</th><th>Contrato</th><th>Alta</th><th>Baja</th><th class="n">Jornada</th><th class="n">Bruto anual</th><th></th></tr>' +
      DB.emp.map(function (x) {
        return '<tr><td>' + esc(x.nombre) + '</td><td>' + esc(x.depto) + '</td><td>' + esc(x.contrato) + '</td><td>' + esc(x.alta) + '</td><td>' + esc(x.baja) + '</td><td class="n">' + esc(x.jornada) + '%</td><td class="n">' + eur(+x.bruto) +
          '</td><td><button data-ed="' + esc(x.id) + '">Editar</button> <button data-del="' + esc(x.id) + '">Borrar</button></td></tr>';
      }).join('') +
      '</table></div><div class="pa"><button id="p_exp">Descargar copia</button><button id="p_imp">Restaurar copia</button><input id="p_file" type="file" accept=".json" hidden></div>' +
      '<p class="nota">Solo se guarda en este navegador y no se publica. Usa datos ficticios o códigos hasta tener la autorización de IT y protección de datos.</p></div>';
    enlaza(el);
  }
  function plActual() {
    var p = window.QRPL && window.QRPL.paraPersonas();
    return p && plValido(p) ? p : DB.pl;
  }
  // Coste de personal F&B: manda el P&L; la estimación solo cubre los meses sin cierre.
  function tarjetaCoste() {
    var p = plActual();
    if (!p || !plValido(p)) return '';
    var n = p.total.length, celdas = [], tipo = [], real = 0, est = 0;
    for (var m = 0; m < 12; m++) {
      var v = 0;
      if (m < n) { v = p.total[m]; real += v; tipo.push('Real P&L'); }
      else {
        DB.emp.forEach(function (e) { if (bloque(e.depto)) v += calcula(e, p.anio, m + 1, DB.ss).total; });
        est += v; tipo.push('Estimación');
      }
      celdas.push(v);
    }
    var ent = function (v) { return Math.round(v).toLocaleString('es-ES', { useGrouping: 'always' }); };
    return '<div class="pc"><h3>Coste de personal F&amp;B ' + esc(p.anio) + '</h3><div class="pw"><table><tr><th></th>' +
      MESES.map(function (x) { return '<th class="n">' + x.slice(0, 3) + '</th>'; }).join('') + '</tr><tr><td>Origen</td>' +
      tipo.map(function (x) { return '<td class="n">' + x + '</td>'; }).join('') + '</tr><tr><td><b>Coste (€)</b></td>' +
      celdas.map(function (v) { return '<td class="n"><b>' + ent(v) + '</b></td>'; }).join('') + '</tr></table></div>' +
      '<p class="nota">Real P&amp;L acumulado: <b>' + ent(real) + ' €</b>.' + (n < 12 ? ' Estimación pendiente de cierre: ' + ent(est) + ' € (sin ajustar; en los meses cerrados se ha quedado por debajo del real en la mayoría).' : '') + ' Sin comedor de personal.</p></div>';
  }
  function tarjetaPL() {
    var p = plActual();
    if (!p || !plValido(p)) return '';
    var X = puente(DB.emp, p, DB.ss), n = p.total.length;
    var t = function (a) { return a.reduce(function (x, y) { return x + y; }, 0); };
    var ent = function (v) { return Math.round(v).toLocaleString('es-ES', { useGrouping: 'always' }); };
    var uno = function (v) { return v.toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 }); };
    var pct = function (a, b) { return b ? uno(a / b * 100) + '%' : '–'; };
    var cab = function (ult) { return '<tr><th>Concepto</th>' + MESES.slice(0, n).map(function (m) { return '<th class="n">' + m.slice(0, 3) + '</th>'; }).join('') + '<th class="n">' + ult + '</th></tr>'; };
    var tr = function (nombre, celdas, fuerte) { var c = celdas.map(function (v) { return '<td class="n">' + v + '</td>'; }).join(''); return '<tr><td>' + (fuerte ? '<b>' + esc(nombre) + '</b>' : esc(nombre)) + '</td>' + c + '</tr>'; };
    var eurf = function (nombre, a, f) { return tr(nombre, a.concat(t(a)).map(ent), f); };
    var ratio = function (nombre, a, b) { return tr(nombre, a.map(function (v, m) { return pct(v, b[m]); }).concat(pct(t(a), t(b)))); };
    return '<div class="pc"><h3>Real oficial frente a estimación · ' + esc(p.anio) + '</h3><div class="pw"><table>' + cab('Total') +
      eurf('Real P&L', p.total, true) + eurf('Estimación de la app', X.app) + eurf('Diferencia (P&L − app)', X.dif, true) +
      ratio('Diferencia sobre P&L', X.dif, p.total) + eurf('Budget', p.budget) + eurf('Real − budget', p.total.map(function (v, m) { return v - p.budget[m]; })) +
      ratio('Coste laboral / ingresos F&B, real', p.total, p.ing) + ratio('Coste laboral / ingresos F&B, budget', p.budget, p.ingBud) +
      '</table></div><p class="nota">' + esc(p.fuente) + '. Euros. Sin comedor de personal.</p></div>' +
      '<div class="pc"><h3>De dónde sale la diferencia (P&L − app, €)</h3><div class="pw"><table>' + cab('Total') +
      X.lineas.map(function (l) { return eurf(l[0], l[1]); }).join('') + eurf('Total diferencia', X.dif, true) + '</table></div></div>' +
      '<div class="pc"><h3>FTE: contratados (app) y por horas (P&L)</h3><div class="pw"><table>' + cab('Media') +
      BLOQUES.map(function (b) {
        return tr(b + ' app', X.fte[b].concat(t(X.fte[b]) / n).map(uno)) + tr(b + ' P&L', p.fte[b].concat(t(p.fte[b]) / n).map(uno));
      }).join('') + '</table></div><p class="nota">No miden lo mismo: contratados frente a horas registradas.</p></div>' +
      '<div class="pc"><h3>Reparto de salarios de cocina y office por venue (€)</h3><div class="pw"><table><tr><th>Venue</th><th class="n">Imputado P&L</th><th class="n">Por ingresos de comida</th><th class="n">Diferencia</th></tr>' +
      p.reparto.map(function (r) { return tr(r[0], [ent(r[1]), ent(r[2]), ent(r[2] - r[1])]); }).join('') + '</table></div></div>';
  }
  function val(id) { return document.getElementById('p_' + id).value; }
  function enlaza(el) {
    var on = function (id, ev, fn) { var n = document.getElementById('p_' + id); if (n) n.addEventListener(ev, fn); };
    on('k', 'change', function () { S.k = val('k'); render(); });
    on('m', 'change', function () { S.m = +val('m'); render(); });
    on('y', 'change', function () { S.y = +val('y') || S.y; render(); });
    on('ss', 'change', function () { var v = +val('ss'); if (v >= 0 && v <= 60) { DB.ss = v; guarda(); } render(); });
    on('cancel', 'click', function () { S.edit = null; render(); });
    on('save', 'click', function () {
      var e = {};
      ['nombre', 'categoria', 'depto', 'ceco', 'contrato', 'origen', 'bruto', 'jornada', 'alta', 'baja', 'calendario'].forEach(function (k) { e[k] = val(k).trim(); });
      var f = valida(e);
      if (f.length) { document.getElementById('p_err').textContent = 'Revisa: ' + f.join(', ') + '.'; return; }
      e.id = S.edit || String(Date.now());
      DB.emp = DB.emp.filter(function (x) { return x.id !== e.id; }).concat(e);
      if (guarda()) { S.edit = null; render(); }
    });
    el.querySelectorAll('[data-ed]').forEach(function (b) { b.onclick = function () { S.edit = b.dataset.ed; render(); }; });
    el.querySelectorAll('[data-del]').forEach(function (b) {
      b.onclick = function () {
        if (!confirm('¿Borrar este registro? Si es una salida, mejor pon la fecha de baja.')) return;
        DB.emp = DB.emp.filter(function (x) { return x.id !== b.dataset.del; }); S.edit = null; guarda(); render();
      };
    });
    on('exp', 'click', function () {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(DB)], { type: 'application/json' }));
      a.download = 'personas-qrlkm.json'; a.click(); URL.revokeObjectURL(a.href);
    });
    on('imp', 'click', function () { document.getElementById('p_file').click(); });
    on('file', 'change', function (ev) {
      var file = ev.target.files[0]; if (!file) return;
      file.text().then(function (t) {
        var d = JSON.parse(t);
        if (!d || !Array.isArray(d.emp) || d.emp.some(function (x) { return !x || !x.id || valida(x).length; })) throw new Error('formato');
        if (!confirm('Se sustituirá la plantilla actual por la copia (' + d.emp.length + ' registros).')) return;
        if (d.pl && !plValido(d.pl)) throw new Error('formato');
        DB = { ss: +d.ss || 32, emp: d.emp, pl: d.pl || DB.pl }; guarda(); render();
      }).catch(function () { alert('El archivo no es una copia válida de Personas.'); });
    });
  }

  /* ---------- montaje: solo tras entrar el propietario ---------- */
  function monta() {
    if (document.getElementById('ppl')) return;
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    var view = document.createElement('div'); view.id = 'ppl'; view.className = 'view';
    document.querySelector('.views').appendChild(view);
    var tools = document.querySelector('.sidebar .sbTools');
    var g = document.createElement('div'); g.className = 'sbGroup'; g.textContent = 'Personas';
    var b = document.createElement('button'); b.className = 'tab'; b.dataset.view = 'ppl';
    b.innerHTML = '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2 21a7 7 0 0114 0M17 5a3 3 0 010 6M18 14a6 6 0 014 6"/></svg>Payroll y FTE';
    b.onclick = function () { window.showView('ppl', b); render(); window.scrollTo(0, 0); };
    tools.parentNode.insertBefore(g, tools); tools.parentNode.insertBefore(b, tools);
  }
  var boot = window.bootApp;
  window.bootApp = function (state, role, pub) {
    var r = boot.apply(this, arguments);
    if (pub && pub.name === OWNER) { try { monta(); } catch (e) { console.warn('personas', e); } }
    return r;
  };
})();
