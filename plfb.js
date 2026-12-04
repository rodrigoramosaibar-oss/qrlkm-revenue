/* P&L F&B: lee el export de Fairplanner en el navegador. Visible solo para el propietario.
   Las cifras viven SOLO en localStorage de este navegador; no se publican. */
(function () {
  'use strict';
  var OWNER = 'Rodrigo Ramos', KEY = 'qrlkmPLfb_v1';
  var MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  var EN = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
  var HOJAS = [['tot', 'Total F&B', /^F&B Department Totals/], ['jara', 'Jara', /^Restaurant1/], ['azul', 'Azul Lounge', /^Bar1/], ['pool', 'Pool Bar', /^Bar2/],
    ['esc', 'Escondido', /^Bar3/], ['raq', 'Racquet', /^Bar4/], ['rs', 'Room Service', /^Room Service/], ['cb', 'Banquetes', /^Conference/]];
  var CODIGOS = ['C00112', 'C00117', 'C00117_foodonly', 'C00118', 'C00119', 'C00200', 'C00250', 'C00350', 'C00450', 'C00860', 'S91690', 'S91999', 'S91736', 'S91780', 'S91790', 'S91800', 'S91810',
    'P40070', 'P40080', 'P40090', 'P40100', 'P40207', 'P40210', 'P50020', 'P50060', 'P50070', 'P50075', 'P50100', 'P50105', 'P50120', 'P50126'];

  /* ---------- lectura del Excel ---------- */
  function col(letras) { var n = 0; for (var i = 0; i < letras.length; i++) n = n * 26 + letras.charCodeAt(i) - 64; return n; }
  function puUnesc(s) { return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&'); }
  async function infla(u8) { return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); }
  async function puZip(buf) {
    var dv = new DataView(buf), u8 = new Uint8Array(buf), e = u8.length - 22;
    while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('Esto no es un archivo Excel (.xlsx).');
    var n = dv.getUint16(e + 10, true), p = dv.getUint32(e + 16, true), ents = {};
    for (var i = 0; i < n; i++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      var nl = dv.getUint16(p + 28, true);
      ents[new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nl))] = { method: dv.getUint16(p + 10, true), csz: dv.getUint32(p + 20, true), off: dv.getUint32(p + 42, true) };
      p += 46 + nl + dv.getUint16(p + 30, true) + dv.getUint16(p + 32, true);
    }
    return { get: async function (name) {
      var x = ents[name];
      if (!x) return null;
      var o = x.off, ini = o + 30 + dv.getUint16(o + 26, true) + dv.getUint16(o + 28, true), d = u8.subarray(ini, ini + x.csz);
      return new TextDecoder().decode(x.method === 0 ? d : await infla(d));
    } };
  }
  async function leeExcel(file) {
    var z = await puZip(await file.arrayBuffer());
    var wb = await z.get('xl/workbook.xml'), rels = await z.get('xl/_rels/workbook.xml.rels');
    if (!wb || !rels) throw new Error('Este Excel no tiene el formato esperado.');
    var rid = {};
    (rels.match(/<Relationship\b[^>]*>/g) || []).forEach(function (a) {
      var i = /\bId="([^"]+)"/.exec(a), t = /\bTarget="([^"]+)"/.exec(a);
      if (i && t) rid[i[1]] = t[1];
    });
    var hojas = (wb.match(/<sheet\b[^>]*>/g) || []).map(function (a) {
      var n = /\bname="([^"]*)"/.exec(a), r = /\br:id="([^"]+)"/.exec(a);
      return n && r ? { nombre: puUnesc(n[1]), ruta: rid[r[1]] } : null;
    }).filter(Boolean);
    var ss = [], sst = await z.get('xl/sharedStrings.xml');
    if (sst) for (var m of sst.matchAll(/<si>([\s\S]*?)<\/si>/g)) {
      var t = '';
      for (var x of m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)) t += x[1];
      ss.push(puUnesc(t));
    }
    var out = {};
    for (var h of HOJAS) {
      var s = hojas.find(function (y) { return h[2].test(y.nombre); });
      if (!s) continue;
      var xml = await z.get(s.ruta.charAt(0) === '/' ? s.ruta.slice(1) : 'xl/' + s.ruta);
      var g = {};
      for (var c of xml.matchAll(/<c r="([A-Z]+)(\d+)"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        if (c[4] == null) continue;
        var tipo = /\bt="(\w+)"/.exec(c[3]), v = /<v>([\s\S]*?)<\/v>/.exec(c[4]), val = null;
        if (tipo && tipo[1] === 's' && v) val = ss[+v[1]];
        else if (tipo && tipo[1] === 'inlineStr') { var q = /<t[^>]*>([\s\S]*?)<\/t>/.exec(c[4]); val = q && puUnesc(q[1]); }
        else if (v) val = tipo && tipo[1] === 'str' ? puUnesc(v[1]) : +v[1];
        if (val != null) (g[+c[2]] || (g[+c[2]] = {}))[col(c[1])] = val;
      }
      out[h[0]] = g;
    }
    return out;
  }

  /* ---------- interpretación ---------- */
  function interpreta(grids) {
    var T = grids.tot;
    if (!T) throw new Error('No encuentro la hoja «F&B Department Totals». ¿Es el export P&L de Fairplanner?');
    var h10 = T[10] || {}, h11 = T[11] || {};
    var inicios = Object.keys(h10).map(Number).sort(function (a, b) { return a - b; });
    var bloques = [], anio = 0;
    inicios.forEach(function (ini, i) {
      var nombre = String(h10[ini]).trim().toLowerCase();
      var idx = /^total period/.test(nombre) ? 0 : EN.indexOf(nombre) + 1;
      if (idx === 0 && !/^total period/.test(nombre)) return;
      var fin = inicios[i + 1] || ini + 18, b = { idx: idx };
      for (var c = ini; c < fin; c++) {
        var t = String(h11[c] || '');
        if (/^Actual \d{4}/.test(t) && !b.a) { b.a = c; anio = anio || +t.slice(7, 11); }
        if (/^Forecast/.test(t) && !b.f) b.f = c;
        if (/^Budget/.test(t) && !b.b) b.b = c;
      }
      if (b.a && b.f && b.b) bloques.push(b);
    });
    bloques.sort(function (x, y) { return x.idx - y.idx; });
    if (bloques.length < 2 || bloques.some(function (b, i) { return b.idx !== i; })) throw new Error('No reconozco las columnas de total y meses (Actual, Forecast y Budget).');
    var deps = {};
    HOJAS.forEach(function (h) {
      var g = grids[h[0]];
      if (!g) return;
      var L = {};
      Object.keys(g).forEach(function (r) {
        var code = String(g[r][3] || '').split('-')[0];
        if (CODIGOS.indexOf(code) < 0 || L[code]) return;
        var serie = function (k) { return bloques.map(function (b) { return +g[r][b[k]] || 0; }); };
        L[code] = { a: serie('a'), f: serie('f'), b: serie('b') };
      });
      deps[h[0]] = { nombre: h[1], l: L };
    });
    var t = deps.tot.l;
    ['C00200', 'C00250', 'C00350', 'C00450', 'C00860'].forEach(function (c) { if (!t[c]) throw new Error('Falta la línea ' + c + ' en el P&L.'); });
    var v = function (c) { return t[c].a[0]; };
    if (Math.abs(v('C00200') - v('C00250') - v('C00350') - v('C00450') - v('C00860')) > 2) throw new Error('El profit no cuadra con ingresos menos gastos. No cargo el archivo.');
    return { anio: anio, meses: bloques.length - 1, periodo: String((T[3] || {})[4] || ''), exportado: String((T[7] || {})[4] || ''), deps: deps };
  }

  // Misma fuente para la pestaña de payroll: convierte el P&L cargado al formato que usa personas.js.
  function paraPersonas(P) {
    var n = P.meses, tot = P.deps.tot.l;
    var serie = function (dep, code, esc) { var x = P.deps[dep] && P.deps[dep].l[code]; var a = x ? x[esc || 'a'] : []; var r = []; for (var m = 1; m <= n; m++) r.push(a[m] || 0); return r; };
    var suma = function () { var codes = [].slice.call(arguments); return serie('tot', codes[0]).map(function (_, m) { return codes.reduce(function (s, c) { return s + serie('tot', c)[m]; }, 0); }); };
    var horas = suma('S91999'), efte = suma('S91690');
    var fte = function (h) { return h.map(function (v, m) { return horas[m] ? v / horas[m] * efte[m] : 0; }); };
    var venues = ['jara', 'azul', 'pool', 'esc', 'raq', 'rs', 'cb'].filter(function (k) { return P.deps[k]; });
    var imput = {}, comida = {}, porComida = {};
    venues.forEach(function (k) {
      imput[k] = ['P40070', 'P40207', 'P40100'].reduce(function (s, c) { return s + serie(k, c).reduce(function (a, b) { return a + b; }, 0); }, 0);
      comida[k] = serie(k, 'C00117_foodonly');
      porComida[k] = 0;
    });
    for (var m = 0; m < n; m++) {
      var bolsa = 0, base = 0;
      venues.forEach(function (k) { bolsa += serie(k, 'P40070')[m] + serie(k, 'P40207')[m] + serie(k, 'P40100')[m]; base += comida[k][m]; });
      if (base) venues.forEach(function (k) { porComida[k] += bolsa * comida[k][m] / base; });
    }
    return {
      anio: P.anio, fuente: 'P&L Fairplanner · ' + P.periodo,
      sal: { Cocina: suma('P40207', 'P40070'), Office: suma('P40100'), Sala: suma('P40090', 'P40080') }, ss: suma('P50100'),
      otros: [['ETT / agencia', suma('P40210')], ['Bonus y su SS', suma('P50020', 'P50105')], ['Vacaciones', suma('P50070')], ['Indemnizaciones', suma('P50060')],
        ['Beneficios y otros', suma('P50075', 'P50120')], ['Comida de personal', suma('P50126')]],
      total: serie('tot', 'C00350'), budget: serie('tot', 'C00350', 'b'), ing: serie('tot', 'C00112'), ingBud: serie('tot', 'C00112', 'b'),
      fte: { Cocina: fte(suma('S91736', 'S91790')), Office: fte(suma('S91800')), Sala: fte(suma('S91780', 'S91810')) },
      reparto: venues.map(function (k) { return [P.deps[k].nombre, Math.round(imput[k]), Math.round(porComida[k])]; }),
      _tot: tot
    };
  }

  /* ---------- estado ---------- */
  var S = { mes: 0, dep: 'tot' };
  function carga() { try { var d = JSON.parse(localStorage.getItem(KEY) || 'null'); return d && d.deps && d.deps.tot ? d : null; } catch (e) { return null; } }
  window.QRPL = { paraPersonas: function () { var P = carga(); return P ? paraPersonas(P) : null; }, interpreta: interpreta, leeExcel: leeExcel };

  /* ---------- pantalla ---------- */
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var ent = function (v) { return Math.round(v).toLocaleString('es-ES', { useGrouping: 'always' }); };
  var eur = function (v) { return ent(v) + ' €'; };
  var sig = function (v) { return (Math.round(v) > 0 ? '+' : '') + ent(v); };
  var pc = function (a, b) { return b ? (a / b * 100).toLocaleString('es-ES', { maximumFractionDigits: 1 }) + '%' : '–'; };
  // mejor = +1 si subir es bueno (ingresos, profit), -1 si es malo (costes)
  var tono = function (d, mejor) { return Math.round(d) === 0 ? '' : (d * mejor > 0 ? 'ok' : 'mal'); };

  var CSS = '#plfb{padding:1rem var(--gx,1.2rem) 5rem}#plfb .c{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:1rem;margin-bottom:1rem}' +
    '#plfb h3{margin:0 0 .7rem;font-size:.95rem}#plfb .bar{display:flex;gap:.5rem;flex-wrap:wrap;align-items:center;margin-bottom:1rem}' +
    '#plfb select{width:auto}#plfb select,#plfb .btnx{border:1px solid var(--line);border-radius:999px;padding:.45rem .9rem;background:var(--panel);color:var(--ink);font:inherit;font-size:.82rem;cursor:pointer}' +
    '#plfb .k{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:1rem;margin-bottom:1rem}#plfb .k .c{margin:0}' +
    '#plfb .t{font-size:.65rem;letter-spacing:.12em;text-transform:uppercase;color:var(--muted)}#plfb .v{font-size:1.5rem;font-weight:700;margin:.2rem 0}' +
    '#plfb .d{font-size:.76rem;display:flex;justify-content:space-between;gap:.5rem}#plfb .ok{color:var(--pos)}#plfb .mal{color:var(--neg)}' +
    '#plfb .pw{overflow-x:auto}#plfb table{width:100%;border-collapse:collapse;font-size:.82rem}#plfb th,#plfb td{padding:.4rem .5rem;border-bottom:1px solid var(--line);text-align:right;white-space:nowrap}' +
    '#plfb th:first-child,#plfb td:first-child{text-align:left}#plfb tr.f td{font-weight:700}#plfb .nota{font-size:.75rem;color:var(--muted);margin:.5rem 0 0}' +
    '#plfb .w{display:grid;grid-template-columns:minmax(110px,170px) 1fr 100px;gap:.6rem;align-items:center;font-size:.8rem;padding:.25rem 0}#plfb .w b{text-align:right}' +
    '#plfb .tr{position:relative;height:14px;border-left:0}#plfb .tr:before{content:"";position:absolute;left:50%;top:-3px;bottom:-3px;width:1px;background:var(--line2)}' +
    '#plfb .tr i{position:absolute;top:0;bottom:0;border-radius:4px}#plfb svg{width:100%;min-width:620px;height:230px;display:block}#plfb svg text{font-size:11px;fill:var(--muted)}' +
    '#plfb .ley{display:flex;gap:1rem;font-size:.75rem;margin-bottom:.4rem}#plfb .ley span:before{content:"";display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:.35rem;background:var(--ink)}#plfb .ley span+span:before{background:var(--line2)}';

  var LINEAS = [['Ingresos F&B', 'C00112', 1], ['  de ellos comida', 'C00117', 1], ['  de ellos bebida', 'C00118', 1], ['Otros ingresos', 'C00119', 1], ['Ingresos totales', 'C00200', 1, true],
    ['Coste de ventas', 'C00250', -1], ['Coste laboral', 'C00350', -1], ['Otros gastos', 'C00450', -1], ['Profit departamental', 'C00860', 1, true]];

  function grafico(P, dep) {
    var l = P.deps[dep].l.C00860, i, vals = [0];
    for (i = 1; i <= P.meses; i++) vals.push(l.a[i], l.b[i]);
    var max = Math.max.apply(null, vals), min = Math.min.apply(null, vals), W = 760, H = 230, top = 12, bot = 24, izq = 52;
    var rango = (max - min) || 1, y = function (v) { return top + (max - v) / rango * (H - top - bot); }, paso = (W - izq) / P.meses, a = Math.min(18, paso / 2 - 4);
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Profit mensual real y budget">';
    [max, 0, min].filter(function (v, j, arr) { return arr.indexOf(v) === j; }).forEach(function (v) {
      s += '<line x1="' + izq + '" x2="' + W + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="var(--line)"/><text x="0" y="' + (y(v) + 4) + '">' + ent(v / 1000) + ' k€</text>';
    });
    for (i = 1; i <= P.meses; i++) {
      var x = izq + (i - 1) * paso + paso / 2;
      [[l.a[i], x - a - 1, 'var(--ink)', 'Real'], [l.b[i], x + 1, 'var(--line2)', 'Budget']].forEach(function (d) {
        s += '<rect x="' + d[1] + '" y="' + Math.min(y(d[0]), y(0)) + '" width="' + a + '" height="' + Math.max(1, Math.abs(y(d[0]) - y(0))) + '" rx="3" fill="' + d[2] + '"><title>' + MESES[i - 1] + ' · ' + d[3] + ': ' + eur(d[0]) + '</title></rect>';
      });
      s += '<text x="' + x + '" y="' + (H - 6) + '" text-anchor="middle">' + MESES[i - 1].slice(0, 3) + '</text>';
    }
    return s + '</svg>';
  }

  function cuerpo(P) {
    if (!P.deps[S.dep]) S.dep = 'tot';
    if (S.mes > P.meses) S.mes = 0;
    var L = P.deps[S.dep].l, m = S.mes;
    var g = function (c, e) { return L[c] ? L[c][e][m] : 0; };
    var ing = g('C00200', 'a');
    var tile = function (titulo, code, mejor, ratio) {
      var a = g(code, 'a'), val = ratio ? pc(a, ing) : eur(a);
      var linea = function (nombre, e) {
        var r = g(code, e);
        if (ratio) { var d = (ing && g('C00200', e)) ? (a / ing - r / g('C00200', e)) * 100 : 0; return '<div class="d"><span>vs ' + nombre + '</span><span class="' + (Math.abs(d) < .05 ? '' : (d * mejor > 0 ? 'ok' : 'mal')) + '">' + (d > 0 ? '+' : '') + d.toLocaleString('es-ES', { maximumFractionDigits: 1 }) + ' pts</span></div>'; }
        return '<div class="d"><span>vs ' + nombre + '</span><span class="' + tono(a - r, mejor) + '">' + sig(a - r) + ' € (' + (r ? (a - r > 0 ? '+' : '') + pc(a - r, Math.abs(r)) : '–') + ')</span></div>';
      };
      return '<div class="c"><div class="t">' + titulo + '</div><div class="v">' + val + '</div>' + linea('Forecast', 'f') + linea('Budget', 'b') + '</div>';
    };
    var k = '<div class="k">' + tile('Profit departamental', 'C00860', 1) + tile('Margen de profit', 'C00860', 1, true) + tile('Ingresos totales', 'C00200', 1) +
      tile('Coste de ventas s/ingresos', 'C00250', -1, true) + tile('Coste laboral s/ingresos', 'C00350', -1, true) + '</div>';

    var puente = function (nombre, e) {
      var pasos = [['Ingresos', g('C00200', 'a') - g('C00200', e)], ['Coste de ventas', g('C00250', e) - g('C00250', 'a')], ['Coste laboral', g('C00350', e) - g('C00350', 'a')], ['Otros gastos', g('C00450', e) - g('C00450', 'a')]];
      var max = Math.max.apply(null, pasos.map(function (p) { return Math.abs(p[1]); })) || 1;
      return '<div class="c"><h3>Del ' + nombre + ' al profit real</h3><div class="w"><span>Profit ' + nombre + '</span><span></span><b>' + eur(g('C00860', e)) + '</b></div>' +
        pasos.map(function (p) {
          var w = Math.abs(p[1]) / max * 50, pos = p[1] >= 0;
          return '<div class="w"><span>' + p[0] + '</span><span class="tr"><i style="left:' + (pos ? 50 : 50 - w) + '%;width:' + w + '%;background:var(--' + (pos ? 'pos' : 'neg') + ')"></i></span><b class="' + tono(p[1], 1) + '">' + sig(p[1]) + ' €</b></div>';
        }).join('') +
        '<div class="w"><b style="text-align:left">Profit real</b><span></span><b>' + eur(g('C00860', 'a')) + '</b></div><p class="nota">A la derecha suma profit; a la izquierda resta.</p></div>';
    };

    var tabla = '<div class="c"><h3>Cuenta de resultados</h3><div class="pw"><table><tr><th>Línea</th><th>Real</th><th>% ing.</th><th>Forecast</th><th>Δ Fct</th><th>Budget</th><th>Δ Bud</th></tr>' +
      LINEAS.filter(function (x) { return L[x[1]]; }).map(function (x) {
        var a = g(x[1], 'a'), f = g(x[1], 'f'), b = g(x[1], 'b');
        return '<tr' + (x[3] ? ' class="f"' : '') + '><td>' + x[0] + '</td><td>' + ent(a) + '</td><td>' + pc(a, ing) + '</td><td>' + ent(f) + '</td><td class="' + tono(a - f, x[2]) + '">' + sig(a - f) +
          '</td><td>' + ent(b) + '</td><td class="' + tono(a - b, x[2]) + '">' + sig(a - b) + '</td></tr>';
      }).join('') + '</table></div></div>';

    var ids = Object.keys(P.deps).filter(function (id) { return id !== 'tot' && P.deps[id].l.C00860; });
    var suma = { a: 0, f: 0, b: 0 };
    var fila = function (nombre, a, f, b, ingresos, fuerte) {
      return '<tr' + (fuerte ? ' class="f"' : '') + '><td>' + esc(nombre) + '</td><td>' + ent(a) + '</td><td>' + (ingresos === null ? '' : pc(a, ingresos)) + '</td><td class="' + tono(a - f, 1) + '">' + sig(a - f) + '</td><td>' + ent(b) + '</td><td class="' + tono(a - b, 1) + '">' + sig(a - b) + '</td></tr>';
    };
    var filas = ids.map(function (id) {
      var l = P.deps[id].l, p = l.C00860;
      ['a', 'f', 'b'].forEach(function (e) { suma[e] += p[e][m]; });
      return fila(P.deps[id].nombre, p.a[m], p.f[m], p.b[m], l.C00200 ? l.C00200.a[m] : 0);
    }).join('');
    var T = P.deps.tot.l.C00860, resto = T.a[m] - suma.a;
    if (Math.abs(resto) >= 1 || Math.abs(T.b[m] - suma.b) >= 1) filas += fila('Resto F&B', resto, T.f[m] - suma.f, T.b[m] - suma.b, null);
    var venues = '<div class="c"><h3>Profit por venue</h3><div class="pw"><table><tr><th>Venue</th><th>Real</th><th>Margen</th><th>Δ Fct</th><th>Budget</th><th>Δ Bud</th></tr>' + filas +
      fila('Total F&B', T.a[m], T.f[m], T.b[m], P.deps.tot.l.C00200.a[m], true) + '</table></div></div>';

    var difMeses = [];
    for (var i = 1; i <= P.meses; i++) if (['C00200', 'C00860'].some(function (c) { return Math.abs(L[c].a[i] - L[c].f[i]) >= 1; })) difMeses.push(MESES[i - 1].toLowerCase());
    var aviso = '<p class="nota" style="margin:0 0 1rem">El forecast de este export iguala al real en los meses ya cerrados' + (difMeses.length ? ': solo hay diferencia en ' + difMeses.join(', ') + '.' : '.') + ' Para medir el año, compara con budget.</p>';

    return k + aviso + puente('Budget', 'b') + puente('Forecast', 'f') +
      '<div class="c"><h3>Profit mensual · ' + esc(P.deps[S.dep].nombre) + '</h3><div class="ley"><span>Real</span><span>Budget</span></div><div class="pw">' + grafico(P, S.dep) + '</div></div>' + tabla + venues;
  }

  function render(msg) {
    var el = document.getElementById('plfb'), P = carga();
    var barra = '<div class="bar"><label class="btnx">' + (P ? 'Actualizar P&L (Excel)' : 'Cargar P&L (Excel)') + '<input id="pl_file" type="file" accept=".xlsx" hidden></label>';
    if (P) {
      var ops = ['Acumulado ' + P.anio].concat(MESES.slice(0, P.meses));
      barra += '<select id="pl_mes">' + ops.map(function (n, i) { return '<option value="' + i + '"' + (i === S.mes ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select>' +
        '<select id="pl_dep">' + Object.keys(P.deps).map(function (id) { return '<option value="' + id + '"' + (id === S.dep ? ' selected' : '') + '>' + esc(P.deps[id].nombre) + '</option>'; }).join('') + '</select>';
    }
    barra += '</div>';
    el.innerHTML = barra + (msg ? '<p class="mal">' + esc(msg) + '</p>' : '') +
      (P ? cuerpo(P) + '<p class="nota">Fuente: P&L Fairplanner, ' + esc(P.periodo) + '. Exportado: ' + esc(P.exportado) + '. Con reparto (allocation) activo. Guardado solo en este navegador.</p>'
        : '<div class="c"><h3>P&L oficial de F&B</h3><p class="nota">Carga el export «PL Fairplanner YTD» en Excel. Se lee en este navegador y no se publica.</p></div>');
    var on = function (id, fn) { var n = document.getElementById(id); if (n) n.addEventListener('change', fn); };
    on('pl_mes', function (e) { S.mes = +e.target.value; render(); });
    on('pl_dep', function (e) { S.dep = e.target.value; render(); });
    on('pl_file', function (e) {
      var f = e.target.files[0];
      if (!f) return;
      leeExcel(f).then(function (g) {
        var P2 = interpreta(g);
        localStorage.setItem(KEY, JSON.stringify(P2));
        S.mes = 0; S.dep = 'tot'; render();
      }).catch(function (err) { render(err.message || 'No he podido leer el archivo.'); });
    });
  }

  /* ---------- montaje ---------- */
  function monta() {
    if (document.getElementById('plfb')) return;
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    var view = document.createElement('div'); view.id = 'plfb'; view.className = 'view';
    document.querySelector('.views').appendChild(view);
    var ref = document.querySelector('.tab[data-view="summary"]');
    var b = document.createElement('button'); b.className = 'tab'; b.dataset.view = 'plfb';
    b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 20V4M4 20h16M8 16v-5M12 16V7M16 16v-8"/></svg>P&amp;L F&amp;B';
    b.onclick = function () { window.showView('plfb', b); render(); window.scrollTo(0, 0); };
    ref.parentNode.insertBefore(b, ref.nextSibling);
  }
  var boot = window.bootApp;
  window.bootApp = function (state, role, pub) {
    var r = boot.apply(this, arguments);
    if (pub && pub.name === OWNER) { try { monta(); } catch (e) { console.warn('plfb', e); } }
    return r;
  };
})();
