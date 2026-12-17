/* ══ umh617 · práctica de datos: procedimientos con el aspecto de SPSS, su sintaxis y su equivalente en Python, que se ejecuta aquí mismo (Pyodide).
   Las tablas las calcula src/nucleo.js, contrastado con SciPy, statsmodels y PSPP. La base es ficticia y distinta para cada persona. ══ */
const SINO = () => ({1: t('Sí'), 2: t('No')});
const VARS = {
  edad: {n: () => t('Edad (años)'), num: 1, d: 0}, sexo: {n: () => t('Sexo'), c: () => ({1: t('Hombre'), 2: t('Mujer')})}, asa: {n: () => t('Clasificación ASA'), c: () => ({1: 'ASA 1', 2: 'ASA 2', 3: 'ASA 3', 4: 'ASA 4'}), ord: 1},
  asa34: {n: () => t('ASA 3-4'), c: SINO, bin: 1}, hb: {n: () => t('Hemoglobina preoperatoria (g/dl)'), num: 1, d: 1}, anemia: {n: () => t('Anemia preoperatoria'), c: SINO, bin: 1}, imc: {n: () => t('Índice de masa corporal (kg/m²)'), num: 1, d: 1},
  diabetes: {n: () => t('Diabetes'), c: SINO, bin: 1}, abordaje: {n: () => t('Abordaje quirúrgico'), c: () => ({1: t('Abierto'), 2: t('Laparoscópico')})}, duracion: {n: () => t('Duración de la operación (min)'), num: 1, d: 0},
  ish: {n: () => t('Infección de la herida a 30 días'), c: SINO, bin: 1}, estancia: {n: () => t('Estancia hospitalaria (días)'), num: 1, d: 0}
};
const NUEVA = 'grupo';                                     // nombre de la variable recodificada
let _base = null, _basePid = null;
function base() { if (_basePid !== S.pid) { _base = estudio(hashStr(S.pid + '|datos')); _basePid = S.pid; } return _base; }
const PR = () => S.datos || (S.datos = {vista: 'analizar', proc: 'frec', x: 'anemia', y: 'ish', z: 'asa34', fv: '', fc: 1, sp: '', rv: '', rc: 70, ver: 'spss', code: null, tareas: {}});
/* variables disponibles, con la recodificada si existe */
function vars(P = PR()) { const V = {...VARS}; if (P.rv) V[NUEVA] = {n: () => `${VARS[P.rv].n()} ≥ ${fmtN(P.rc)}`, c: SINO, bin: 1}; return V; }
const datosCon = P => P.rv ? base().map(f => ({...f, [NUEVA]: f[P.rv] >= P.rc ? 1 : 2})) : base();
const filtrados = P => P.fv ? datosCon(P).filter(f => f[P.fv] === P.fc) : datosCon(P);
const PROC = {
  frec: {n: () => t('Frecuencias'), menu: () => t('Analizar › Estadísticos descriptivos › Frecuencias'), x: 'todas'},
  desc: {n: () => t('Descriptivos'), menu: () => t('Analizar › Estadísticos descriptivos › Descriptivos'), x: 'num'},
  expl: {n: () => t('Explorar'), menu: () => t('Analizar › Estadísticos descriptivos › Explorar'), x: 'num'},
  cruz: {n: () => t('Tablas cruzadas'), menu: () => t('Analizar › Estadísticos descriptivos › Tablas cruzadas'), x: 'cat', y: 'cat'},
  estr: {n: () => t('Análisis estratificado'), menu: () => t('Analizar › Estadísticos descriptivos › Tablas cruzadas, con una variable en Capa'), x: 'bin', y: 'bin', z: 'cat'}
};
const opciones = (cual, V) => Object.keys(V).filter(k => cual === 'todas' || (cual === 'num' ? V[k].num : cual === 'bin' ? V[k].bin : V[k].c));
/* deja los parámetros en un estado válido al cambiar de procedimiento */
function ajustaP(P) {
  const V = vars(P), D = PROC[P.proc], usa = [], pon = (k, cual, pref) => { const O = opciones(cual, V).filter(v => !usa.includes(v)); if (!O.includes(P[k])) P[k] = pref.find(v => O.includes(v)) || O[0]; usa.push(P[k]); };
  pon('x', D.x, D.x === 'num' ? ['estancia'] : ['anemia']); if (D.y) pon('y', D.y, ['ish']); if (D.z) pon('z', D.z, ['asa34', 'sexo']);
  if (P.proc === 'estr') P.sp = ''; if (P.sp && !V[P.sp]) P.sp = ''; if (P.fv && !V[P.fv]) P.fv = ''; if (P.fv && !V[P.fv].c()[P.fc]) P.fc = 1; return P;
}

/* ── tablas de resultados ── */
const tablaR = (tit, cab, filas, nota = '') => `<div class="fa-tw" tabindex="0" role="group" aria-label="${esc(tit)}"><table class="fa-res"><caption>${esc(tit)}</caption><thead><tr>${cab.map(x => `<th scope="col">${esc(x)}</th>`).join('')}</tr></thead><tbody>${filas.map(f => `<tr>${f.map((v, i) => i === 0 ? `<th scope="row">${esc(v)}</th>` : `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${nota ? `<p class="help">${esc(nota)}</p>` : ''}`;
const et = (V, v, c) => V[v].c ? (V[v].c()[c] ?? c) : fmtN(c);
const COH = () => [t('IC 95 % inferior'), t('IC 95 % superior')];
function riesgos(V, x, y, {a, b, c, d}, pre = '') {
  if (Math.min(a, b, c, d) === 0) return []; const m = medidas({a, b, c, d}), k = medidas({a: b, b: a, c: d, d: c}), l = V[y].c(), lx = V[x].c();
  return [[pre + t('Razón de ventajas para {0} ({1} / {2})', V[x].n(), lx[1], lx[2]), m.or, ...m.orIC], [pre + t('Para la cohorte {0} = {1}', V[y].n(), l[1]), m.rr, ...m.rrIC], [pre + t('Para la cohorte {0} = {1}', V[y].n(), l[2]), k.rr, ...k.rrIC]].map(f => [f[0], ...f.slice(1).map(v => dec(v, 3))]);
}
function resultado(P, F, V) {
  const {proc, x, y, z} = P; if (F.length < 4) return `<p class="aviso">${esc(t('Quedan muy pocos casos. Revisa el filtro.'))}</p>`;
  if (proc === 'frec') { const R = frecuencias(validos(F, x)); if (R.filas.length > 40) R.corto = true; const fs = R.corto ? R.filas.slice(0, 40) : R.filas; return tablaR(V[x].n(), [t('Valor'), t('Frecuencia'), t('Porcentaje válido'), t('Porcentaje acumulado')], [...fs.map(f => [et(V, x, f.v), f.n, dec(f.pct, 1), dec(f.acum, 1)]), ...(R.corto ? [] : [[t('Total'), R.N, dec(100, 1), '']])], R.corto ? t('Solo se muestran los 40 primeros valores de {0}. Para una variable continua, usa Descriptivos o Explorar.', R.filas.length) : ''); }
  if (proc === 'desc') { const e = explorar(validos(F, x)); return tablaR(t('Estadísticos descriptivos'), ['', 'N', t('Mínimo'), t('Máximo'), t('Media'), t('Desviación típica')], [[V[x].n(), e.n, fmtN(e.min), fmtN(e.max), dec(e.media, 2), dec(e.dt, 3)]]); }
  if (proc === 'expl') { const X = validos(F, x), e = explorar(X); return tablaR(V[x].n(), [t('Estadístico'), t('Valor'), t('Error estándar')], [[t('Media'), dec(e.media, 2), dec(e.ee, 3)], [t('IC 95 % de la media: inferior'), dec(e.lo, 2), ''], [t('IC 95 % de la media: superior'), dec(e.hi, 2), ''], [t('Mediana'), dec(e.mediana, 2), ''], [t('Varianza'), dec(e.varianza, 3), ''], [t('Desviación típica'), dec(e.dt, 3), ''], [t('Mínimo'), fmtN(e.min), ''], [t('Máximo'), fmtN(e.max), ''], [t('Rango intercuartílico'), dec(e.ric, 2) + ` (${dec(e.q1, 2)} – ${dec(e.q3, 2)})`, ''], [t('Asimetría'), dec(e.asim, 3), dec(e.eeAsim, 3)], [t('Curtosis'), dec(e.curt, 3), dec(e.eeCurt, 3)]]) + histograma(X, e, V[x]); }
  const C = cruzada(F, x, y), nc = v => et(V, y, v);
  const cont = (T, nom = V[x].n()) => T.vx.flatMap((v, i) => [[`${nom}: ${et(V, x, v)}`, ...T.O[i], T.fi[i]], [t('% dentro de la fila'), ...T.O[i].map(o => dec(o / T.fi[i] * 100, 1) + ' %'), dec(100, 1) + ' %']]).concat([[t('Total'), ...T.co, T.N]]);
  if (proc === 'cruz') {
    if (C.gl < 1) return `<p class="aviso">${esc(t('Una de las variables solo tiene un valor en estos casos: no hay nada que comparar.'))}</p>`;
    const chi = [[t('Ji cuadrado de Pearson'), dec(C.chi, 3), C.gl, pval(C.p)]]; if (C.cc !== undefined) chi.push([t('Corrección de continuidad'), dec(C.cc, 3), 1, pval(C.pCC)]); chi.push([t('Razón de verosimilitudes'), dec(C.lr, 3), C.gl, pval(C.pLR)]); if (C.fisher !== undefined) chi.push([t('Prueba exacta de Fisher'), '', '', pval(C.fisher)]);
    return tablaR(`${V[x].n()} × ${V[y].n()}`, ['', ...C.vy.map(nc), t('Total')], cont(C)) + tablaR(t('Pruebas de ji cuadrado'), ['', t('Valor'), t('gl'), t('Significación bilateral')], chi, t('{0} casillas tienen una frecuencia esperada menor que 5. La mínima es {1}.', C.bajos, dec(C.min, 2)))
      + (V[x].bin && V[y].bin && C.m ? tablaR(t('Estimación de riesgo'), ['', t('Valor'), ...COH()], riesgos(V, x, y, tabla22(F, x, y)), t('El riesgo relativo está en la fila «Para la cohorte {0} = {1}».', V[y].n(), V[y].c()[1])) : '');
  }
  const T = estratos(F, x, y, z); if (T.some(s => Math.min(s.a, s.b, s.c, s.d) === 0)) return `<p class="aviso">${esc(t('Algún estrato tiene una casilla vacía: no se puede estimar el riesgo. Elige otra variable de estrato.'))}</p>`;
  const tot = sumaT(T), o = mhOR(T), h = homogeneidad(T), I = indCondicional(T), L0 = lecturaEstratos(T), nz = v => `${V[z].n()} = ${et(V, z, v)}`;
  return tablaR(t('Casos con y sin el desenlace'), ['', ...[1, 2].map(nc), t('Riesgo')], T.concat([{v: null, ...tot}]).flatMap(s => [[`${s.v === null ? t('Total') : nz(s.v)} · ${V[x].n()}: ${V[x].c()[1]}`, s.a, s.b, dec(s.a / (s.a + s.b) * 100, 1) + ' %'], [`${s.v === null ? t('Total') : nz(s.v)} · ${V[x].n()}: ${V[x].c()[2]}`, s.c, s.d, dec(s.c / (s.c + s.d) * 100, 1) + ' %']]))
    + tablaR(t('Estimación de riesgo'), ['', t('Valor'), ...COH()], [...T.flatMap(s => riesgos(V, x, y, s, nz(s.v) + ' · ').slice(0, 2)), ...riesgos(V, x, y, tot, t('Total') + ' · ').slice(0, 2)])
    + tablaR(t('Homogeneidad de la razón de ventajas'), ['', t('Ji cuadrado'), t('gl'), t('Significación asintótica')], [['Breslow-Day', dec(h.x, 3), h.gl, pval(h.p)], ['Tarone', dec(h.tarone, 3), h.gl, pval(h.pT)]])
    + tablaR(t('Independencia condicional'), ['', t('Ji cuadrado'), t('gl'), t('Significación asintótica')], [['Cochran', dec(I.cochran, 3), 1, pval(I.pC)], ['Mantel-Haenszel', dec(I.mh, 3), 1, pval(I.pMH)]])
    + tablaR(t('Razón de ventajas común de Mantel-Haenszel'), ['', t('Valor'), ...COH()], [[t('Estimación'), dec(o.or, 3), dec(o.lo, 3), dec(o.hi, 3)]])
    + tablaR(t('Resumen de riesgos relativos (lo añade la app)'), ['', 'RR'], [[t('Bruto'), dec(L0.crudo, 3)], ...T.map((s, i) => [nz(s.v), dec(L0.porEstrato[i], 3)]), [t('Ajustado (Mantel-Haenszel)'), dec(L0.ajustado, 3)]], t('SPSS da la odds ratio común, pero no el riesgo relativo común. Aquí se calcula con la fórmula de Mantel-Haenszel; el código de Python también lo obtiene.'));
}
function histograma(X, e, V) {
  const k = Math.min(14, Math.max(5, Math.ceil(Math.log2(X.length)) + 1)), paso0 = (e.max - e.min) / k || 1, p = V.d === 0 ? Math.max(1, Math.ceil(paso0)) : paso0, n = Math.min(40, Math.floor((e.max - e.min) / p) + 1), B = Array(n).fill(0); X.forEach(v => { B[Math.min(n - 1, Math.floor((v - e.min) / p))]++; });
  const mx = Math.max(...B), w = 560 / n, x = v => 20 + (v - e.min) / p * w; return svgT(600, 170, t('Histograma de {0}', V.n()), B.map((b, i) => `<rect x="${r1(20 + i * w + 1)}" y="${r1(140 - b / mx * 126)}" width="${r1(w - 2)}" height="${r1(b / mx * 126)}" fill="${CL.azul}"/>`).join('') + `<line x1="20" x2="580" y1="140" y2="140" stroke="${CL.gris}"/>${B.map((_b, i) => i % Math.ceil(n / 7) ? '' : `<text x="${r1(20 + i * w + 2)}" y="157" font-size="11.5" fill="${CL.gris}">${esc(fmtN(redondea(e.min + i * p, 1)))}</text>`).join('')}<line x1="${r1(x(e.media))}" x2="${r1(x(e.media))}" y1="8" y2="140" stroke="${CL.rojo}" stroke-width="2.5"/><line x1="${r1(x(e.mediana))}" x2="${r1(x(e.mediana))}" y1="8" y2="140" stroke="${CL.tinta}" stroke-width="2.5" stroke-dasharray="5 4"/>`) + `<div class="fa-leyenda"><span><i style="background:${CL.rojo}"></i>${esc(t('Media'))}</span><span><i style="background:${CL.tinta}"></i>${esc(t('Mediana'))}</span></div>`;
}
/* resultado completo: con «Dividir archivo», una salida por grupo */
function salidaP(P) { const V = vars(P), F = filtrados(P); if (!P.sp) return resultado(P, F, V); return [...new Set(F.map(f => f[P.sp]))].sort((a, b) => a - b).map(g => `<h4>${esc(V[P.sp].n() + ' = ' + et(V, P.sp, g))}</h4>` + resultado(P, F.filter(f => f[P.sp] === g), V)).join(''); }

/* ── sintaxis de SPSS ── */
function sintaxis(P) {
  const o = [], {x, y, z} = P;
  if (P.rv) o.push(`RECODE ${P.rv} (${P.rc} THRU HIGHEST=1) (LOWEST THRU ${P.rc}=2) INTO ${NUEVA}.`, `VARIABLE LABELS ${NUEVA} '${P.rv} >= ${P.rc}'.`, `VALUE LABELS ${NUEVA} 1 '${t('Sí')}' 2 '${t('No')}'.`, 'EXECUTE.', '');
  if (P.fv) o.push('USE ALL.', `COMPUTE filtro = (${P.fv} = ${P.fc}).`, 'FILTER BY filtro.', 'EXECUTE.', '');
  if (P.sp) o.push(`SORT CASES BY ${P.sp}.`, `SPLIT FILE SEPARATE BY ${P.sp}.`, '');
  o.push(...{
    frec: [`FREQUENCIES VARIABLES=${x}`, '  /ORDER=ANALYSIS.'], desc: [`DESCRIPTIVES VARIABLES=${x}`, '  /STATISTICS=MEAN STDDEV MIN MAX.'],
    expl: [`EXAMINE VARIABLES=${x}`, '  /PLOT BOXPLOT HISTOGRAM', '  /STATISTICS DESCRIPTIVES', '  /CINTERVAL 95', '  /MISSING LISTWISE', '  /NOTOTAL.'],
    cruz: [`CROSSTABS`, `  /TABLES=${x} BY ${y}`, '  /FORMAT=AVALUE TABLES', `  /STATISTICS=CHISQ${vars(P)[x].bin && vars(P)[y]?.bin ? ' RISK' : ''}`, '  /CELLS=COUNT ROW.'],
    estr: [`CROSSTABS`, `  /TABLES=${x} BY ${y} BY ${z}`, '  /FORMAT=AVALUE TABLES', '  /STATISTICS=CHISQ RISK CMH(1)', '  /CELLS=COUNT ROW.']
  }[P.proc]);
  if (P.sp) o.push('', 'SPLIT FILE OFF.'); if (P.fv) o.push('', 'FILTER OFF.', 'USE ALL.'); return o.join('\n');
}
/* base completa como sintaxis: se abre en SPSS o en PSPP y no depende de rutas ni del separador decimal del equipo */
function sintaxisBase() {
  const q = s => "'" + String(s).replace(/'/g, "''") + "'", F = base();
  return ['* ' + t('Base ficticia de umh617: {0} pacientes inventados.', F.length), 'SET DECIMAL=DOT.', `DATA LIST LIST (' ') / ${COLS.map(c => `${c} (${c === 'id' || (VARS[c] && VARS[c].d === 1) ? 'F8.' + (c === 'id' ? 0 : 1) : 'F8.0'})`).join(' ')}.`, 'BEGIN DATA', ...F.map(f => COLS.map(c => f[c]).join(' ')), 'END DATA.', '',
    'VARIABLE LABELS', ...Object.keys(VARS).map((v, i, a) => `  ${i ? '/' : ''}${v} ${q(VARS[v].n())}${i === a.length - 1 ? '.' : ''}`), 'VALUE LABELS', ...Object.keys(VARS).filter(v => VARS[v].c).map((v, i, a) => `  ${i ? '/' : ''}${v} ${Object.entries(VARS[v].c()).map(([k, l]) => k + ' ' + q(l)).join(' ')}${i === a.length - 1 ? '.' : ''}`),
    `VARIABLE LEVEL ${['id', ...Object.keys(VARS).filter(v => VARS[v].c && !VARS[v].ord)].join(' ')} (NOMINAL) /asa (ORDINAL) /${Object.keys(VARS).filter(v => VARS[v].num).join(' ')} (SCALE).`, 'EXECUTE.', ''].join('\n');
}
const csvBase = () => [COLS.join(','), ...base().map(f => COLS.map(c => f[c]).join(','))].join('\n') + '\n';

/* ── equivalente en Python (pandas + SciPy) ── */
function python(P) {
  const {proc, x, y, z} = P, bin = proc === 'cruz' && vars(P)[x].bin && vars(P)[y].bin, o = proc === 'expl' ? ['import numpy as np', 'import pandas as pd'] : ['import pandas as pd']; if (proc === 'expl' || proc === 'cruz') o.push('from scipy import stats'); if (proc === 'estr') o.push('from math import exp, log, sqrt');
  o.push('', `datos = pd.read_csv("datos.csv")  # ${t('tu base')}`);
  if (P.rv) o.push(`datos["${NUEVA}"] = (datos["${P.rv}"] >= ${P.rc}).map({True: 1, False: 2})`);
  o.push(P.fv ? `d = datos[datos["${P.fv}"] == ${P.fc}]` : 'd = datos', '');
  const c = {
    frec: [`n = d["${x}"].value_counts().sort_index()`, 'porc = 100 * n / n.sum()', 'print(pd.DataFrame({"n": n, "%": porc.round(1), "% acum.": porc.cumsum().round(1)}))'],
    desc: [`print(d["${x}"].agg(["count", "min", "max", "mean", "std"]).round(3))`],
    expl: [`v = d["${x}"]`, 'n, media, ee = len(v), v.mean(), stats.sem(v)', 'bajo, alto = stats.t.interval(0.95, n - 1, loc=media, scale=ee)', 'print("n =", n)', `print(f"${t('media')} = {media:.2f}  ${t('IC 95 %')}: {bajo:.2f} – {alto:.2f}")`, `print(f"${t('desviación típica')} = {v.std():.3f}")`, `# ${t('SPSS calcula los percentiles con el método que NumPy llama «weibull»')}`, 'q1, q2, q3 = np.percentile(v, [25, 50, 75], method="weibull")', `print(f"${t('mediana')} = {q2:.2f}  ${t('rango intercuartílico')}: {q1:.2f} – {q3:.2f}")`, `print(f"${t('asimetría')} = {v.skew():.3f}  ${t('curtosis')} = {v.kurt():.3f}")`],
    cruz: [`tabla = pd.crosstab(d["${x}"], d["${y}"])`, `print(pd.crosstab(d["${x}"], d["${y}"], margins=True), "\\n")`, `print(f"${t('% por filas')}\\n{(100 * tabla.div(tabla.sum(axis=1), axis=0)).round(1)}\\n")`, 'ji2, p, gl, esperadas = stats.chi2_contingency(tabla, correction=False)', `print(f"${t('Ji cuadrado')} = {ji2:.3f}  gl = {gl}  p = {p:.4f}")`,
      ...(bin ? [`a, b = tabla.loc[1]  # ${t('expuestos: con y sin el desenlace')}`, `c, e = tabla.loc[2]  # ${t('no expuestos: con y sin el desenlace')}`, 'r = stats.contingency.relative_risk(a, a + b, c, c + e)', 'ic = r.confidence_interval(0.95)', `print(f"RR = {r.relative_risk:.3f}  ${t('IC 95 %')}: {ic.low:.3f} – {ic.high:.3f}")`, 'print(f"OR = {(a * e) / (b * c):.3f}")'] : [])],
    estr: ['def celdas(g):', `    k = lambda i, j: int(((g["${x}"] == i) & (g["${y}"] == j)).sum())`, '    return k(1, 1), k(1, 2), k(2, 1), k(2, 2)', '', 'def rr(a, b, c, e):', '    return (a / (a + b)) / (c / (c + e))', '', `print(f"${t('RR bruto')} = {rr(*celdas(d)):.3f}")`, 'num = den = R = S = PR = PQ = QS = 0', `for valor, g in d.groupby("${z}"):`, '    a, b, c, e = celdas(g)', '    n = a + b + c + e', `    print(f"RR (${z} = {valor}) = {rr(a, b, c, e):.3f}")`, '    num += a * (c + e) / n; den += c * (a + b) / n', '    r, s, p, q = a * e / n, b * c / n, (a + e) / n, (b + c) / n', '    R += r; S += s; PR += p * r; PQ += p * s + q * r; QS += q * s', `print(f"${t('RR ajustado (Mantel-Haenszel)')} = {num / den:.3f}")`, 'o = R / S', 'ee = sqrt(PR / (2 * R**2) + PQ / (2 * R * S) + QS / (2 * S**2))', `print(f"${t('OR común (Mantel-Haenszel)')} = {o:.3f}  ${t('IC 95 %')}: {exp(log(o) - 1.96 * ee):.3f} – {exp(log(o) + 1.96 * ee):.3f}")`]
  }[proc];
  if (P.sp) o.push(`for valor, d in d.groupby("${P.sp}"):`, `    print(f"\\n── ${P.sp} = {valor} ──")`, ...c.map(l => l ? '    ' + l : l)); else o.push(...c);
  return o.join('\n');
}

/* ── Python en el navegador: Pyodide en un proceso aparte; se descarga solo al ejecutar ── */
const PY_URL = 'https://cdn.jsdelivr.net/pyodide/v314.0.8/full/';
const PY_WORKER = `let py = null;
onmessage = async e => {
  const {code, csv} = e.data, out = [];
  try {
    if (!py) { postMessage({est: 'carga'}); const {loadPyodide} = await import('${PY_URL}pyodide.mjs'); py = await loadPyodide({indexURL: '${PY_URL}'}); }
    const pon = s => { if (out.length < 2000) out.push(s); }; py.setStdout({batched: pon}); py.setStderr({batched: pon});
    postMessage({est: 'paquetes'}); await py.loadPackagesFromImports(code, {messageCallback: () => {}, errorCallback: () => {}});
    py.FS.writeFile('datos.csv', csv); postMessage({est: 'corre'}); const g = py.toPy({__name__: '__main__'}); const r = await py.runPythonAsync(code, {globals: g}); if (r !== undefined && r !== null) pon(String(r));
    postMessage({fin: true, out: out.join('\\n')});
  } catch (err) { postMessage({fin: true, out: out.join('\\n'), error: String(err && err.message || err)}); }
};`;
let pyW = null, pyRun = false, pySal = null;
function paraPy(msg = '') { if (pyW) { pyW.terminate(); pyW = null; } pyRun = false; if (msg) pySal = {error: msg, out: ''}; pintaPy(); }
function ejecutaPy() {
  if (pyRun) return; const P = PR(), code = $('pyCode').value; P.code = code; guarda(); pyRun = true; pySal = {est: 'carga'}; pintaPy();
  if (!pyW) {
    const u = URL.createObjectURL(new Blob([PY_WORKER], {type: 'text/javascript'})); pyW = new Worker(u);
    pyW.onmessage = e => { const m = e.data; if (m.est) { pySal = m; return pintaPy(); } pyRun = false; pySal = m; registro({v: 'python', ok: !m.error}); pintaPy(); };
    pyW.onerror = () => paraPy(t('No se ha podido cargar Python. Necesita conexión la primera vez. Los resultados de «Analizar» funcionan sin ella.'));
  }
  pyW.postMessage({code, csv: csvBase()});
}
function pintaPy() {
  const o = $('pyOut'); if (!o) return; $('pyRun').disabled = pyRun; $('pyStop').hidden = !pyRun; const s = pySal;
  o.innerHTML = !s ? `<p class="help">${esc(t('La primera vez se descargan varias decenas de MB desde jsDelivr: mejor con wifi. Tus datos no salen del navegador.'))}</p>` : s.est ? `<p><span class="spin"></span> ${esc({carga: t('Cargando Python…'), paquetes: t('Cargando los paquetes que usa tu código…'), corre: t('Ejecutando…')}[s.est])}</p>`
    : (s.out ? `<pre class="fa-pre" tabindex="0">${esc(s.out)}</pre>` : s.error ? '' : `<p class="help">${esc(t('El código ha terminado sin imprimir nada. Usa print() para ver un resultado.'))}</p>`) + (s.error ? `<p class="aviso">${esc(t('El código se ha detenido:'))}</p><pre class="fa-pre" tabindex="0">${esc(s.error.split('\n').slice(-8).join('\n'))}</pre>` : '');
}

/* ── tareas corregidas por código (tema 4.1) ── */
const TAREAS = {
  frec: {u: '%', txt: () => t('¿Qué porcentaje de tus pacientes tiene anemia preoperatoria?'), pista: () => t('Frecuencias, con la variable «Anemia preoperatoria». Mira el porcentaje válido del «Sí».'), v: F => F.filter(f => f.anemia === 1).length / F.length * 100, tol: 0.06},
  expl: {u: () => t('días'), txt: () => t('¿Cuál es la mediana de la estancia de los pacientes que tuvieron infección de la herida?'), pista: () => t('Explorar, con la variable «Estancia». Antes, selecciona solo los casos con infección o divide el archivo por esa variable.'), v: F => percentil(F.filter(f => f.ish === 1).map(f => f.estancia), 0.5), tol: 0.01},
  reco: {u: '%', txt: () => t('¿Qué porcentaje de los pacientes de 70 años o más tuvo infección de la herida?'), pista: () => t('Recodifica la edad con el corte 70 y haz una tabla cruzada de la variable nueva con la infección.'), v: F => { const G = F.filter(f => f.edad >= 70); return G.filter(f => f.ish === 1).length / G.length * 100; }, tol: 0.06},
  rr: {u: 'RR', txt: () => t('¿Cuál es el riesgo relativo bruto de infección de los pacientes con anemia?'), pista: () => t('Tablas cruzadas: anemia en filas e infección en columnas. En «Estimación de riesgo», mira «Para la cohorte… = Sí».'), v: F => medidas(tabla22(F, 'anemia', 'ish')).rr, tol: 0.011},
  p: {u: 'p', txt: () => t('¿Qué valor p da la ji cuadrado de Pearson para la diabetes y la infección?'), pista: () => t('Tablas cruzadas: diabetes en filas e infección en columnas. Es la primera fila de las pruebas de ji cuadrado.'), v: F => cruzada(F, 'diabetes', 'ish').p, tol: 0.0011},
  est: {u: 'RR', txt: () => t('¿Cuál es el riesgo relativo de infección por anemia dentro de los pacientes con ASA 3-4?'), pista: () => t('Análisis estratificado con «ASA 3-4» como estrato, o selecciona esos casos y repite la tabla cruzada.'), v: F => medidas(tabla22(F.filter(f => f.asa34 === 1), 'anemia', 'ish')).rr, tol: 0.011},
  mh: {u: 'OR', txt: () => t('¿Cuánto vale la odds ratio común de Mantel-Haenszel de anemia e infección, ajustada por ASA 3-4?'), pista: () => t('Análisis estratificado. No la confundas con la odds ratio de la fila «Total», que es la bruta.'), v: F => mhOR(estratos(F, 'anemia', 'ish', 'asa34')).or, tol: 0.011},
  lee: {op: () => ['conf', 'inter', 'nada', 'azar'].map(k => L(LABS.estrato.lect[k])), ok: 0, txt: () => t('Con el RR bruto, los de cada estrato y el ajustado delante, ¿cómo presentarías el resultado?'), pista: () => t('Compara los dos estratos entre sí y después el bruto con el ajustado.')}
};
const IDT = Object.keys(TAREAS), unid = T => typeof T.u === 'function' ? T.u() : T.u;
const solT = (T, F) => T.op ? T.op()[T.ok] : dec(T.v(F), T.u === 'p' ? 3 : T.u === '%' ? 1 : 2) + (T.u === 'p' || T.u === 'RR' || T.u === 'OR' ? '' : ' ' + unid(T));
function pintaTareas() {
  const P = PR(), n = IDT.filter(k => P.tareas[k] && P.tareas[k].ok).length;
  $('pdTareas').innerHTML = `<h3>${ico('check')} ${esc(t('Tareas con tu base: {0} de {1}', n, IDT.length))}</h3><p class="help" style="margin-top:0">${esc(t('Las respuestas cambian de una persona a otra, porque cada una tiene su propia base. Puedes intentarlo las veces que quieras.'))}</p><ol class="fa-tareas">${IDT.map((k, i) => { const T = TAREAS[k], R = P.tareas[k] || {}; return `<li class="${R.ok ? 'v-bien' : ''}"><p id="ttx-${k}">${esc(T.txt())}</p>${R.ok ? `<p class="fa-nota"><b>✓ ${esc(solT(T, base()))}</b>${R.int > 1 ? ' · ' + esc(t('{0} intentos', R.int)) : ''}</p>` : `${T.op ? `<select id="ta-${k}" aria-labelledby="ttx-${k}"><option value="">${esc(t('Elige una opción…'))}</option>${T.op().map((_o, j) => (j + 2) % 4).map(j => `<option value="${j}">${esc(T.op()[j])}</option>`).join('')}</select>` : `<div class="fa-num"><input type="text" inputmode="decimal" id="ta-${k}" autocomplete="off" aria-labelledby="ttx-${k}" value="${esc(R.val || '')}"><span>${esc(unid(T))}</span></div>`}<div class="actions"><button class="btn btn-primary btn-sm" type="button" data-tar="${k}">${esc(t('Comprobar'))}</button><button class="btn btn-ghost btn-sm" type="button" data-pis="${k}">${esc(t('Pista'))}</button></div>${R.pis ? `<p class="fa-pista">${esc(T.pista())}</p>` : ''}${R.int ? `<p class="fa-nota"><b>✕ ${esc(t('Todavía no.'))}</b> ${esc(T.op ? T.pista() : t('Revisa el procedimiento, las variables y si quedó algún filtro puesto.'))}</p>` : ''}`}</li>`; }).join('')}</ol>`;
  const box = $('pdTareas');
  box.querySelectorAll('[data-pis]').forEach(b => b.onclick = () => { const k = b.dataset.pis, R = P.tareas[k] = P.tareas[k] || {int: 0}; R.val = $('ta-' + k).value; R.pis = true; registro({v: 'pista', lab: 'datos', pl: k, tema: '4.1'}); pintaTareas(); $('ta-' + k).focus(); });
  box.querySelectorAll('[data-tar]').forEach(b => b.onclick = () => compruebaT(b.dataset.tar)); box.querySelectorAll('input').forEach(i => i.onkeydown = e => { if (e.key === 'Enter') compruebaT(i.id.slice(3)); });
}
function compruebaT(k) {
  const P = PR(), T = TAREAS[k], val = $('ta-' + k).value.trim(), num = parseFloat(val.replace(',', '.').replace('<', '')); if (val === '') return toast(t('Elige o escribe una respuesta.')); if (!T.op && !isFinite(num)) return toast(t('Escribe un número (puedes usar coma o punto decimal).'));
  const ok = T.op ? +val === T.ok : Math.abs(num - T.v(base())) <= T.tol, R = P.tareas[k] = P.tareas[k] || {int: 0}; R.int = (R.int || 0) + 1; R.ok = ok; R.val = val;
  if (R.int === 1) S.hist.push({tema: '4.1', ok, G: T.op ? 0.25 : 0.02, ts: Date.now()}); registro({v: 'respuesta', lab: 'datos', pl: k, tema: '4.1', ok, pre: false, pistas: R.pis ? 1 : 0}); guardaYa(); pintaTareas(); const f = ok ? $('ttx-' + k) : $('ta-' + k); if (ok) f.tabIndex = -1; f.focus({preventScroll: true});
}

/* ── pantalla ── */
function pintaPractica() {
  const P = ajustaP(PR()), V = vars(P), D = PROC[P.proc], box = $('pdBox'), sel = (id, k, O, lbl) => `<label for="${id}">${esc(lbl)}<select id="${id}" data-pk="${k}">${O.map(([v, n]) => `<option value="${v}" ${String(P[k]) === String(v) ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`, ops = c => opciones(c, V).map(k => [k, V[k].n()]);
  $('pdVista').innerHTML = `<div class="seg" role="group" aria-label="${esc(t('Vista'))}">${[['datos', t('Datos')], ['analizar', t('Analizar')], ['python', 'Python']].map(([k, n]) => `<button type="button" data-vista="${k}" aria-pressed="${P.vista === k}">${esc(n)}</button>`).join('')}</div>`;
  $('pdVista').querySelectorAll('[data-vista]').forEach(b => b.onclick = () => { P.vista = b.dataset.vista; guarda(); pintaPractica(); $('pdVista').querySelector(`[data-vista="${P.vista}"]`).focus({preventScroll: true}); });
  if (P.vista === 'datos') {
    const F = base(); box.innerHTML = `<h3>${ico('grid')} ${esc(t('Tu base: {0} pacientes ficticios', F.length))}</h3><p>${esc(t('¿La anemia preoperatoria aumenta la infección de la herida en cirugía colorrectal programada? Los datos son inventados y cada persona recibe una base distinta.'))}</p>
      <div class="fa-tw" tabindex="0" role="region" aria-label="${esc(t('Primeras filas'))}"><table class="fa-res"><caption>${esc(t('Primeras filas'))}</caption><thead><tr>${COLS.map(c => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${F.slice(0, 8).map(f => `<tr>${COLS.map(c => `<td>${VARS[c] && VARS[c].d === 1 ? dec(f[c], 1) : f[c]}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <details class="fa-r"><summary>${esc(t('Diccionario de variables'))}</summary>${tablaR(t('Diccionario de variables'), [t('Variable'), t('Qué es'), t('Códigos')], Object.keys(VARS).map(v => [v, VARS[v].n(), VARS[v].c ? Object.entries(VARS[v].c()).map(([k, l]) => k + ' = ' + l).join(', ') : t('número')]))}<p class="help">${esc(t('«Sí» es 1 y «No» es 2, y no 0: SPSS calcula el riesgo con la primera fila y la primera columna. Con esta codificación, la tabla de riesgo da directamente el riesgo relativo de los expuestos.'))}</p></details>
      <div class="actions"><button class="btn btn-primary btn-sm" type="button" id="pdSps">${ico('download')}${esc(t('Descargar para SPSS (.sps)'))}</button><button class="btn btn-ghost btn-sm" type="button" id="pdCsv">${ico('download')}${esc(t('Descargar CSV'))}</button></div><p class="help">${esc(t('El fichero .sps lleva los datos y las etiquetas dentro: ábrelo en SPSS y ejecútalo entero.'))}</p>`;
    $('pdSps').onclick = () => dl('umh617_datos.sps', '\ufeff' + sintaxisBase(), 'text/plain;charset=utf-8'); $('pdCsv').onclick = () => dl('umh617_datos.csv', csvBase(), 'text/csv;charset=utf-8');
  } else if (P.vista === 'python') {
    if (P.code === null) P.code = python(P);
    box.innerHTML = `<h3>${ico('cpu')} Python</h3><p>${esc(t('Este código hace lo mismo que el último análisis que elegiste. Cámbialo como quieras y ejecútalo aquí: «datos.csv» es tu base.'))}</p><label class="sr-only" for="pyCode">${esc(t('Código de Python'))}</label><textarea id="pyCode" class="fa-ta fa-code" rows="18" spellcheck="false" autocapitalize="off" autocorrect="off" autocomplete="off">${esc(P.code)}</textarea>
      <div class="actions"><button class="btn btn-primary" type="button" id="pyRun">${ico('play')}${esc(t('Ejecutar Python'))}</button><button class="btn btn-ghost" type="button" id="pyStop" hidden>${esc(t('Detener'))}</button><button class="btn btn-ghost btn-sm" type="button" id="pyReset">${esc(t('Volver al código del análisis'))}</button></div><div id="pyOut" aria-live="polite"></div>`;
    $('pyRun').onclick = ejecutaPy; $('pyStop').onclick = () => paraPy(t('Ejecución detenida.')); $('pyReset').onclick = () => { P.code = $('pyCode').value = python(P); guarda(); }; $('pyCode').oninput = () => { P.code = $('pyCode').value; guarda(); }; pintaPy();
  } else {
    box.innerHTML = `<h3>${ico('chart')} ${esc(t('Analizar'))}</h3><div class="fa-form">${sel('pdProc', 'proc', Object.keys(PROC).map(k => [k, PROC[k].n()]), t('Procedimiento'))}${sel('pdX', 'x', ops(D.x), D.y ? t('Filas (exposición)') : t('Variable'))}${D.y ? sel('pdY', 'y', ops(D.y).filter(o => o[0] !== P.x), t('Columnas (desenlace)')) : ''}${D.z ? sel('pdZ', 'z', ops(D.z).filter(o => o[0] !== P.x && o[0] !== P.y), t('Capa (estrato)')) : ''}</div><p class="fa-menu">${esc(D.menu())}</p>
      <details class="fa-r" ${P.fv || P.sp || P.rv ? 'open' : ''} id="pdPrep"><summary>${esc(t('Preparar los datos'))}</summary><div class="fa-form">${sel('pdFv', 'fv', [['', t('Todos los casos')], ...ops('cat')], t('Seleccionar casos según'))}${P.fv ? sel('pdFc', 'fc', Object.entries(V[P.fv].c()), t('Quedarse con')) : ''}${P.proc === 'estr' ? '' : sel('pdSp', 'sp', [['', t('No dividir')], ...ops('cat').filter(o => o[0] !== P.x && !(D.y && o[0] === P.y))], t('Dividir archivo por'))}${sel('pdRv', 'rv', [['', t('No recodificar')], ...Object.keys(VARS).filter(k => VARS[k].num).map(k => [k, VARS[k].n()])], t('Recodificar en dos grupos'))}${P.rv ? `<label for="pdRc">${esc(t('Punto de corte (≥)'))}<input type="number" id="pdRc" step="any" value="${P.rc}"></label>` : ''}</div>${P.rv ? `<p class="help">${esc(t('Se crea la variable «{0}»: 1 si el valor es igual o mayor que el corte y 2 si es menor. Ya puedes elegirla en los procedimientos con categorías.', NUEVA))}</p>` : ''}</details>
      ${P.fv || P.sp ? `<p class="aviso">${esc([P.fv ? t('Filtro activo: {0} = {1} ({2} casos).', V[P.fv].n(), V[P.fv].c()[P.fc], filtrados(P).length) : '', P.sp ? t('Archivo dividido por {0}.', V[P.sp].n()) : ''].filter(Boolean).join(' '))}</p>` : ''}
      <div id="pdOut" aria-live="polite">${salidaP(P)}</div>
      <div class="fa-codigo"><div class="seg" role="group" aria-label="${esc(t('Código equivalente'))}"><button type="button" data-ver="spss" aria-pressed="${P.ver !== 'py'}">${esc(t('Sintaxis de SPSS'))}</button><button type="button" data-ver="py" aria-pressed="${P.ver === 'py'}">Python</button></div><pre class="fa-pre" tabindex="0" id="pdCode">${esc(P.ver === 'py' ? python(P) : sintaxis(P))}</pre><div class="actions"><button class="btn btn-ghost btn-sm" type="button" id="pdCopia">${ico('copy')}${esc(t('Copiar'))}</button><button class="btn btn-primary btn-sm" type="button" id="pdPy">${ico('play')}${esc(t('Ejecutarlo en Python'))}</button></div></div>`;
    const cambia = (k, v, id) => { P[k] = v; if (k === 'fv') P.fc = 1; if (k === 'rv' && v) P.rc = {edad: 70, hb: 12, imc: 30, duracion: 180, estancia: 8}[v]; P.code = null; registro({v: 'analisis', pl: P.proc}); pintaPractica(); if ($(id)) $(id).focus({preventScroll: true}); };
    box.querySelectorAll('select[data-pk]').forEach(s => s.onchange = () => cambia(s.dataset.pk, s.dataset.pk === 'fc' ? +s.value : s.value, s.id)); if ($('pdRc')) $('pdRc').onchange = e => { const v = parseFloat(e.target.value); if (isFinite(v)) cambia('rc', v, 'pdRc'); };
    box.querySelectorAll('[data-ver]').forEach(b => b.onclick = () => { P.ver = b.dataset.ver; guarda(); $('pdCode').textContent = P.ver === 'py' ? python(P) : sintaxis(P); box.querySelectorAll('[data-ver]').forEach(z => z.setAttribute('aria-pressed', String(z === b))); });
    $('pdCopia').onclick = async () => { try { await navigator.clipboard.writeText($('pdCode').textContent); toast(t('Copiado.')); } catch { toast(t('No se ha podido copiar: selecciona el texto y cópialo a mano.')); } };
    $('pdPy').onclick = () => { P.code = python(P); P.vista = 'python'; pintaPractica(); ejecutaPy(); $('pdVista').scrollIntoView({block: 'start'}); };
  }
  pintaTareas();
}

/* ══ MI PROTOCOLO: los diez apartados del objetivo 25 de la guía ══ */
const GUION = {a: 'Qué se sabe, qué falta por saber y a quién afecta.', b: 'Por qué merece la pena y qué aporta frente a los estudios previos.', c: 'La pregunta PICO, la hipótesis si comparas y un objetivo principal medible.', d: 'Diseño, criterios de inclusión y exclusión, cómo se eligen y cuántos hacen falta.', e: 'Qué factores de confusión o de modificación vas a separar en estratos, y por qué.', f: 'Exposición, desenlace y demás variables: definición, unidades y cómo se miden.', g: 'Cómo se recogen, depuran y protegen los datos, y qué pide el comité de ética.', h: 'Qué medidas, intervalos y pruebas usarás para cada objetivo.', i: 'Quién hace qué y cuándo, con qué recursos.', j: 'Si es viable en tu centro, qué limitaciones tiene y para qué servirá.'};
const protN = () => Object.keys(GUION).filter(k => wc((S.prot || {})[k]) >= 8).length;
function pintaProtocolo() {
  const X = S.prot || (S.prot = {}), B = LABS.pregunta, box = $('prBox');
  box.innerHTML = `<p>${esc(t('Escribe el borrador de tu propio estudio. Los diez apartados son los del objetivo 25 de la guía docente. Se guarda solo en este navegador: no escribas datos de pacientes.'))}</p><div class="field"><label for="pr-tit">${esc(t('Título provisional'))}</label><input type="text" id="pr-tit" value="${esc(X.tit || '')}"></div>
    ${Object.keys(GUION).map(k => { const ej = B.apartCasos.find(c => c.k === k); return `<div class="field fa-prot"><label for="pr-${k}">${k}. ${esc(L(B.apart[k]))}</label><p class="help" id="prg-${k}">${esc(t(GUION[k]))}${ej ? ` <span>${esc(t('Ejemplo:'))} ${esc(L(ej.txt))}</span>` : ''}</p><textarea class="fa-ta" id="pr-${k}" rows="4" aria-describedby="prg-${k}">${esc(X[k] || '')}</textarea></div>`; }).join('')}
    <p id="prEst" role="status"></p><div class="actions"><button class="btn btn-primary" type="button" id="prWord">${ico('download')}${esc(t('Descargar en Word'))}</button></div><p class="help">${esc(t('La app no evalúa el contenido. Revísalo con tu tutor o tutora y, si es un estudio observacional, con la lista STROBE; si es un ensayo, con SPIRIT.'))}</p>`;
  const est = () => { $('prEst').textContent = t('Apartados con contenido: {0} de 10.', protN()); }; est();
  box.querySelectorAll('textarea,input').forEach(i => i.oninput = () => { X[i.id.slice(3)] = i.value; guarda(); est(); });
  $('prWord').onclick = async () => { const md0 = Object.keys(GUION).map(k => `## ${k}. ${L(B.apart[k])}\n\n${(X[k] || '').trim() || '*' + t('Pendiente') + '*'}`).join('\n\n'); dl('umh617_protocolo.docx', await wordDeMarkdown(md0, {titulo: (X.tit || '').trim() || t('Mi protocolo'), kicker: t('Borrador de protocolo'), pie: 'umh617 · UMH 617'}), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'); registro({v: 'protocolo', n: protN()}); };
}
