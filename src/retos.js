/* ══ Retos de los 8 laboratorios de umh617: se GENERAN y se CORRIGEN por código (lógica pura, sin DOM; se prueba en Node: tests/retos_test.cjs).
   Un reto guarda DATOS, no frases: el enunciado es una referencia a LABS[lab].retos[plantilla] y sus huecos ({0}, {1}…) son números,
   textos {es,en,pt} o plantillas anidadas {t, a}. La interfaz lo traduce al pintar, en el idioma del momento.
   Misma semilla → mismo reto (el profesorado puede reproducir cualquier variante). ══ */

/* semilla a partir de un texto (FNV-1a de 32 bits) */
function hashStr(s) { let h = 0x811c9dc5; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; }
const elige = (r, a) => a[Math.floor(r() * a.length)];
function mezcla(a, r) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }
/* opción múltiple: la correcta y los distractores, mezclados; devuelve {opc, ok} */
function om(r, buena, malas) { const o = mezcla([buena, ...malas], r); return {opc: o, ok: o.indexOf(buena)}; }
const entre = (r, a, b, paso = 1) => a + Math.floor(r() * (Math.floor((b - a) / paso) + 1)) * paso;

/* formato de números dentro de los retos: cadenas ya con la coma o el punto de cada idioma, para que la interfaz no redondee */
const fx = (x, d = 1) => { const s = Number(x).toFixed(d); return {es: s.replace('.', ','), en: s, pt: s.replace('.', ',')}; };
const nfr = (x, d = 1) => Math.abs(x - Math.round(x)) < 1e-9 ? Math.round(x) : fx(x, d);
const num2 = x => { const s = String(+Number(x).toPrecision(6)); return {es: s.replace('.', ','), en: s, pt: s.replace('.', ',')}; };

/* plantillas de post-test de cada laboratorio (la «pre» es el reto de predicción, siempre el primero) */
const PLANTILLAS = {pregunta: ['pico', 'objetivo', 'apartado', 'afirma'], diseno: ['identifica', 'mejor', 'medida', 'afirma'], etica: ['caso', 'dato', 'principio', 'afirma'],
  muestra: ['tipo', 'salto', 'concepto', 'tamano', 'afirma'], errores: ['tipo', 'intervalo', 'validez', 'afirma'], variables: ['tipo', 'papel', 'resumen', 'afirma'],
  medir: ['rr', 'frecuencia', 'vpp', 'nn', 'diag', 'or', 'lectura'], estrato: ['lee', 'rol', 'cambio', 'afirma']};
/* tema del programa que trabaja cada plantilla */
const _T = (lab, tema) => Object.fromEntries(['pre', ...PLANTILLAS[lab]].map(p => [p, tema]));
const TEMA_PL = {pregunta: _T('pregunta', '1.1'), diseno: _T('diseno', '2.1'), etica: _T('etica', '2.2'), muestra: _T('muestra', '1.2'), errores: _T('errores', '1.3'), variables: _T('variables', '3.1'),
  medir: {..._T('medir', '3.2'), pre: '3.3', vpp: '3.3', diag: '3.3'}, estrato: _T('estrato', '3.4')};

const tpl = (t, ...a) => ({t, a});                        // plantilla anidada: se rellena al pintar
const VF = v => v ? LABS.meta.vf.v : LABS.meta.vf.f;
/* reto de clasificación a partir de un banco [{k, txt, …}] y un diccionario de categorías; n = número de opciones */
function deBanco(r, banco, cats, n = 4, por = null) {
  const x = elige(r, banco), otras = mezcla(Object.keys(cats).filter(k => k !== x.k), r).slice(0, n - 1);
  return {tipo: 'om', ...om(r, cats[x.k], otras.map(k => cats[k])), a: [x.txt], solA: [x.txt, cats[x.k], por ? x[por] : ''], clave: [cats[x.k]], data: {i: banco.indexOf(x), k: x.k}};
}
const deAfirma = (r, lista) => { const x = elige(r, lista); return {tipo: 'vf', ok: x.v, a: [x.txt], solA: [x.txt, VF(x.v), x.por], clave: [], data: {i: lista.indexOf(x)}}; };
/* tabla que acompaña a un reto: cabecera y filas con textos traducibles o números */
const tabla2 = (cab, filas) => ({cab, filas});

/* generadores: cada uno recibe el PRNG de su semilla y devuelve el reto como datos. Las cifras salen de src/nucleo.js.
   «clave» y «numeros» son lo que el tutor no puede decir. */
const deLista = (r, ops) => om(r, ops[0], ops.slice(1));     // la primera opción es la correcta
const GEN = {
  pregunta: {
    pre: r => { const O = LABS.pregunta.preOp; return {tipo: 'om', ...deLista(r, O), clave: [O[0]]}; },
    pico: r => deBanco(r, LABS.pregunta.casos, LABS.pregunta.elem, 4, 'por'),
    apartado: r => deBanco(r, LABS.pregunta.apartCasos, LABS.pregunta.apart, 4, 'por'),
    objetivo: r => { const b = elige(r, LABS.pregunta.objB); return {tipo: 'om', ...om(r, b, mezcla(LABS.pregunta.objM, r).slice(0, 3)), solA: [b], clave: [b], data: {i: LABS.pregunta.objB.indexOf(b)}}; },
    afirma: r => deAfirma(r, LABS.pregunta.afirma)
  },
  diseno: {
    pre: r => { const O = LABS.diseno.preOp, n = nDisenos({r0: 0.002, rr: 2, px: 0.3}); return {tipo: 'om', ...om(r, O.casos, [O.cohorte, O.ensayo, O.igual]), solA: [n.casos, n.cohorte], clave: [O.casos], numeros: [n.casos, n.cohorte]}; },
    identifica: r => deBanco(r, LABS.diseno.casos, LABS.diseno.tipos, 4, 'por'),
    mejor: r => { const {trans, coh, cc, eca} = LABS.diseno.tipos; return deBanco(r, LABS.diseno.mejor, {trans, coh, cc, eca}, 4, 'por'); },
    medida: r => { const M = LABS.diseno.medQ, k = elige(r, Object.keys(M)), T = LABS.diseno.tipos[k]; return {tipo: 'om', ...om(r, M[k], Object.keys(M).filter(x => x !== k).map(x => M[x])), a: [T], solA: [T, M[k]], clave: [M[k]], data: {k}}; },
    afirma: r => deAfirma(r, LABS.diseno.afirma)
  },
  etica: {
    pre: r => { const V = LABS.etica.vias; return {tipo: 'om', ...om(r, V.seu, [V.ens, V.obs, V.nada]), clave: [V.seu]}; },
    caso: r => deBanco(r, LABS.etica.casos, LABS.etica.vias, 4, 'por'),
    principio: r => deBanco(r, LABS.etica.princCasos, LABS.etica.principios, 4, 'por'),
    dato: r => deBanco(r, LABS.etica.datoCasos, LABS.etica.tiposDato, 4, 'por'),
    afirma: r => deAfirma(r, LABS.etica.afirma)
  },
  muestra: {
    pre: r => { const O = LABS.muestra.preOp; return {tipo: 'om', ...deLista(r, O), clave: [O[0]]}; },
    tipo: r => deBanco(r, LABS.muestra.casos, LABS.muestra.tipos, 4, 'por'),
    concepto: r => deBanco(r, LABS.muestra.concCasos, LABS.muestra.conc, 4, 'por'),
    salto: r => { const k = entre(r, 4, 20), n = entre(r, 50, 300, 10); return {tipo: 'num', ok: k, tolAbs: 0.01, unidad: '', a: [k * n, n], solA: [k * n, n, k], numeros: [k], data: {k, n}}; },
    tamano: r => { const p = elige(r, [10, 15, 20, 25, 30, 40, 50]), e = elige(r, [3, 4, 5, 6]), v = nProporcion({p: p / 100, e: e / 100}); return {tipo: 'num', ok: v, tolAbs: 1, unidad: '', a: [p, e], solA: [p, e, num2(p / 100), num2(1 - p / 100), num2(e / 100), v], numeros: [v], data: {p, e}}; },
    afirma: r => deAfirma(r, LABS.muestra.afirma)
  },
  errores: {
    pre: r => { const O = LABS.errores.preOp; return {tipo: 'om', ...deLista(r, O), clave: [O[0]]}; },
    tipo: r => deBanco(r, LABS.errores.casos, LABS.errores.tipos, 4, 'por'),
    validez: r => deBanco(r, LABS.errores.validCasos, LABS.errores.valid, 4, 'por'),
    intervalo: r => { const C = LABS.errores.lecIC, k = elige(r, ['sim', 'mas', 'men']); let lo, hi, rr; do { rr = entre(r, 40, 260) / 100; const d = entre(r, 12, 70) / 100; lo = redondea(rr * Math.exp(-d), 2); hi = redondea(rr * Math.exp(d), 2); } while ((lo > 1.04 ? 'mas' : hi < 0.96 ? 'men' : lo < 0.95 && hi > 1.06 ? 'sim' : '') !== k);
      return {tipo: 'om', ...om(r, C[k], Object.keys(C).filter(x => x !== k).map(x => C[x])), a: [fx(rr, 2), fx(lo, 2), fx(hi, 2)], solA: [fx(rr, 2), fx(lo, 2), fx(hi, 2), C[k]], clave: [C[k]], data: {k, lo, hi}}; },
    afirma: r => deAfirma(r, LABS.errores.afirma)
  },
  variables: {
    pre: r => { const O = LABS.variables.preOp; return {tipo: 'om', ...om(r, O[1], [O[0], O[2], O[3]]), clave: [O[1]]}; },
    tipo: r => deBanco(r, LABS.variables.casos, LABS.variables.tipos, 4, 'por'),
    papel: r => deBanco(r, LABS.variables.papelCasos, LABS.variables.papel, 4, 'por'),
    resumen: r => deBanco(r, LABS.variables.resumCasos, LABS.variables.resum, 4, 'por'),
    afirma: r => deAfirma(r, LABS.variables.afirma)
  },
  medir: {
    pre: r => { const P = LABS.medir.ppv, f = v => tpl(P, v); return {tipo: 'om', ...om(r, f(8), [f(90), f(81), f(50)]), clave: [], numeros: [8, 8.3]}; },
    rr: r => { const T = LABS.medir.tab, n1 = entre(r, 100, 300, 20), n0 = entre(r, 200, 500, 20), c = entre(r, Math.round(n0 * 0.05), Math.round(n0 * 0.15)), a = entre(r, Math.round(n1 * 0.06), Math.round(n1 * 0.35)), m = medidas({a, b: n1 - a, c, d: n0 - c});
      return {tipo: 'num', ok: redondea(m.rr, 2), tolAbs: 0.02, unidad: 'RR', solA: [a, n1, c, n0, fx(m.rr, 2)], numeros: [m.rr], data: {a, n1, c, n0, tabla: tabla2([T.g, T.inf, T.sin], [[T.exp, a, n1 - a], [T.no, c, n0 - c]])}}; },
    or: r => { const T = LABS.medir.tab, n = entre(r, 80, 200, 10), a = entre(r, Math.round(n * 0.3), Math.round(n * 0.7)), b = entre(r, Math.round(n * 0.15), Math.round(n * 0.6)), v = a * (n - b) / (b * (n - a));
      return {tipo: 'num', ok: redondea(v, 2), tolAbs: Math.max(0.02, v * 0.01), unidad: 'OR', solA: [a, b, n - a, n - b, fx(v, 2)], numeros: [v], data: {a, b, n, tabla: tabla2([T.g, T.caso, T.ctrl], [[T.ex, a, b], [T.nex, n - a, n - b]])}}; },
    nn: r => { const d = elige(r, [1, 2, 2.5, 4, 5, 8, 10]), p0 = entre(r, 2, 20), v = 100 / d; return {tipo: 'num', ok: redondea(v, 1), tolAbs: 0.6, unidad: '', a: [nfr(p0 + d), p0], solA: [nfr(p0 + d), p0, nfr(v)], numeros: [v], data: {p0, d}}; },
    vpp: r => { const T = LABS.medir.tab, enf = entre(r, 20, 120, 10), san = entre(r, 200, 880, 20), vp = entre(r, Math.round(enf * 0.65), Math.round(enf * 0.97)), fp = entre(r, Math.round(san * 0.04), Math.round(san * 0.3)), v = vp / (vp + fp) * 100;
      return {tipo: 'num', ok: redondea(v, 1), tolAbs: 0.6, unidad: '%', solA: [vp, fp, nfr(redondea(v, 1))], numeros: [v], data: {vp, fp, enf, san, tabla: tabla2([T.g, T.enf, T.sano], [[T.pos, vp, fp], [T.neg, enf - vp, san - fp]])}}; },
    diag: r => deBanco(r, LABS.medir.diagCasos, LABS.medir.diag, 4, 'por'),
    frecuencia: r => deBanco(r, LABS.medir.frecCasos, LABS.medir.frec, 4, 'por'),
    lectura: r => { const L = LABS.medir.lee, v = entre(r, 12, 40) / 10, f = k => tpl(L[k], k === 'ok' ? fx(v) : k === 'c' ? 95 : k === 'b' ? Math.round((v - 1) * 100) : fx(v)); return {tipo: 'om', ...om(r, f('ok'), [f('a'), f('b'), f('c')]), a: [fx(v)], solA: [fx(v), f('ok')], clave: [f('ok')], data: {v}}; }
  },
  estrato: {
    pre: r => { const O = LABS.estrato.preOp; return {tipo: 'om', ...om(r, O.baja, [O.sube, O.igual, O.cero]), clave: [O.baja]}; },
    lee: r => { const C = LABS.estrato.lect, k = elige(r, ['conf', 'inter', 'nada']); let R, n = 0;
      do { const rr = entre(r, 8, 24) / 10, r2 = k === 'inter' ? rr * entre(r, 18, 30) / 10 : rr; R = escenario({rr1: rr, rr2: r2, pz1: k === 'conf' ? entre(r, 55, 80) / 100 : 0.4, pz0: k === 'conf' ? entre(r, 10, 30) / 100 : 0.4, rz: entre(r, 25, 40) / 10}); n++; } while (n < 500 && !(k === 'conf' ? R.confusion && Math.abs(R.cambio) > 20 && !R.interaccion : k === 'inter' ? R.razon >= 1.8 && !R.confusion : !R.confusion && Math.abs(R.cambio) < 4 && !R.interaccion));
      const A = [fx(R.crudo, 2), fx(R.porEstrato[0], 2), fx(R.porEstrato[1], 2), fx(R.ajustado, 2)]; return {tipo: 'om', ...om(r, C[k], Object.keys(C).filter(x => x !== k).map(x => C[x])), a: A, solA: [...A, C[k]], clave: [C[k]], data: {k, R}}; },
    rol: r => deBanco(r, LABS.estrato.rolCasos, LABS.estrato.roles, 4, 'por'),
    cambio: r => { const aj = entre(r, 10, 25) / 10, cr = redondea(aj * entre(r, 112, 190) / 100, 2), v = (cr - aj) / aj * 100; return {tipo: 'num', ok: redondea(v, 1), tolAbs: 0.6, unidad: '%', a: [fx(cr, 2), fx(aj, 2)], solA: [fx(cr, 2), fx(aj, 2), nfr(redondea(v, 1))], numeros: [v], data: {cr, aj}}; },
    afirma: r => deAfirma(r, LABS.estrato.afirma)
  }
};

/* ── Simulacro con el formato de la guía: n preguntas de 4 opciones de las unidades 1 a 3, todas distintas y repartidas entre los laboratorios ── */
const PL_EXAMEN = () => Object.keys(PLANTILLAS).flatMap(l => PLANTILLAS[l].map(p => [l, p])).filter(([l, p]) => { const g = nuevoReto(l, p, 1); return g.tipo === 'om' && g.opc.length === 4; });
function generaExamen(seed, n = 40) {
  const r = prng(seed), pls = PL_EXAMEN(), labs = [...new Set(pls.map(x => x[0]))], vistos = new Set(), out = []; let i = 0, fallos = 0;
  while (out.length < n && fallos < 4000) {
    const l = labs[i % labs.length], mias = pls.filter(x => x[0] === l), [, p] = elige(r, mias), q = nuevoReto(l, p, Math.floor(r() * 4294967295)), k = l + p + JSON.stringify(q.a) + (q.a.length ? '' : JSON.stringify(q.opc[q.ok]));
    if (vistos.has(k)) { fallos++; if (fallos % 25 === 0) i++; continue; } vistos.add(k); out.push({lab: l, pl: p, seed: q.seed}); i++;
  }
  return mezcla(out, r);
}

/* reto completo a partir de laboratorio, plantilla y semilla */
function nuevoReto(lab, pl, seed) {
  const s = seed >>> 0, g = GEN[lab][pl](prng(s), s);
  return {id: `${lab}.${pl}#${s}`, lab, pl, seed: s, pre: pl === 'pre', tema: g.tema || TEMA_PL[lab][pl], tipo: g.tipo, a: g.a || [], opc: g.opc, ok: g.ok,
    tolAbs: g.tolAbs, tolRel: g.tolRel, unidad: g.unidad || '', pares: g.pares, orden: g.orden, pistaA: g.pistaA || g.a || [], solA: g.solA || g.a || [],
    clave: g.clave || [], numeros: g.numeros || [], data: g.data || {}};
}
/* corrección: el código decide; devuelve si es correcta y la puntuación con la penalización del programa (para el simulacro) */
function corrige(reto, resp) { const p = puntuaItem(reto, resp); return {ok: p === 1, p}; }

/* siguiente plantilla dentro de un laboratorio: primero las que tocan repaso (Leitner), luego la caja más baja y la más antigua;
   nunca la misma dos veces seguidas (práctica intercalada). Devuelve también el motivo, para enseñarlo. */
function eligePlantilla(lab, cajas, ultima, ahora = Date.now()) {
  const pls = PLANTILLAS[lab], est = pls.map((pl, i) => { const c = cajas[lab + '.' + pl]; return {pl, i, nueva: !c, toca: tocaRepasar(c, ahora), caja: c ? c.caja : 0, ts: c ? c.ts : 0}; });
  const cand = est.filter(e => e.pl !== ultima || pls.length === 1);
  cand.sort((a, b) => (b.toca - a.toca) || (a.caja - b.caja) || (a.ts - b.ts) || (a.i - b.i));
  const e = cand[0]; return {pl: e.pl, motivo: e.nueva ? 'nueva' : e.toca ? 'toca_repaso' : 'menor_caja'};
}
/* repasos pendientes en todos los laboratorios (plantillas ya vistas a las que les toca según su caja) */
const pendientesRepaso = (cajas, ahora = Date.now()) => Object.keys(cajas).filter(k => tocaRepasar(cajas[k], ahora)).sort((a, b) => cajas[a].caja - cajas[b].caja || cajas[a].ts - cajas[b].ts);

/* pre/post por laboratorio: pre = reto de predicción; post = primeros 3 retos de práctica. Solo cuentan los laboratorios con los dos. */
function prePost(labs) {
  const pares = Object.keys(labs || {}).map(k => labs[k]).filter(l => l && l.pre && l.post && l.post.length).map(l => ({pre: l.pre.ok ? 1 : 0, post: media(l.post.slice(0, 3).map(x => x.ok ? 1 : 0))}));
  if (!pares.length) return {n: 0, pre: null, post: null, g: null};
  const pre = media(pares.map(x => x.pre)), post = media(pares.map(x => x.post));
  return {n: pares.length, pre: redondea(pre * 100, 0), post: redondea(post * 100, 0), g: gananciaNorm(pre * 100, post * 100, 100)};
}

/* ── registro exportado y panel del profesorado ── */
const ESQUEMA = 'umh617-registro';
const DICCIONARIO = [
  ['esquema', 'texto', 'Siempre «umh617-registro»'], ['version', 'entero', 'Versión del formato'], ['app', 'texto', 'Identificador de la app (umh617)'],
  ['pid', 'texto', 'Seudónimo aleatorio creado en el navegador; no identifica a la persona'], ['dia', 'fecha', 'Día de la exportación (AAAA-MM-DD), sin hora'], ['idioma', 'texto', 'Idioma de la interfaz (es, en, pt)'],
  ['eventos[].t', 'entero', 'Segundos desde el primer evento registrado'], ['eventos[].v', 'texto', 'Tipo: respuesta, pista, solucion, tutor, explicacion, experimento, examen'],
  ['eventos[].lab', 'texto', 'Laboratorio (pregunta, diseno, etica, muestra, errores, variables, medir, estrato) o «datos» (práctica de datos)'], ['eventos[].pl', 'texto', 'Plantilla del reto (pre = predicción)'],
  ['eventos[].tema', 'texto', 'Tema del programa (1.1–1.3, 2.1–2.2, 3.1–3.4, 4.1)'], ['eventos[].ok', 'lógico', 'Respuesta correcta (solo en «respuesta»)'], ['eventos[].pre', 'lógico', 'Es el reto de predicción (pre-test)'],
  ['eventos[].ms', 'entero', 'Milisegundos desde que se mostró el reto hasta la respuesta'], ['eventos[].pistas', 'entero', 'Pistas vistas antes de responder'],
  ['eventos[].conf', 'entero', 'Confianza declarada en la predicción (1 = poca, 3 = mucha)'], ['eventos[].conceptos', 'entero', 'Conceptos clave detectados en la explicación (no se exporta el texto salvo que la persona lo marque)'],
  ['eventos[].texto', 'texto', 'Solo si la persona lo autoriza: texto de su explicación'], ['eventos[].nota', 'número', 'Nota del simulacro sobre 10 (solo en «examen»)'], ['eventos[].n', 'entero', 'Preguntas del simulacro'], ['resumen.pre', 'número', '% de acierto en las predicciones (laboratorios con pre y post)'],
  ['resumen.post', 'número', '% de acierto en los 3 primeros retos de práctica de esos laboratorios'], ['resumen.g', 'número', 'Ganancia normalizada de Hake: (post − pre) / (100 − pre)'],
  ['resumen.dominio', 'objeto', 'Probabilidad de dominio (BKT con olvido) por tema al exportar']
];
function validaRegistro(j) { return !!(j && j.esquema === ESQUEMA && Array.isArray(j.eventos) && typeof j.pid === 'string'); }
const pearson = (x, y) => { const n = x.length; if (n < 3) return null; const mx = media(x), my = media(y); let sxy = 0, sx = 0, sy = 0; for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sx += (x[i] - mx) ** 2; sy += (y[i] - my) ** 2; } return sx && sy ? redondea(sxy / Math.sqrt(sx * sy), 2) : null; };
/* agrega los registros de varios estudiantes: dificultad (p) y discriminación (correlación ítem-resto) por plantilla, dominio por tema y propuestas */
function agrega(regs) {
  const ok = regs.filter(validaRegistro), por = {}, est = [];
  ok.forEach(j => { const resp = j.eventos.filter(e => e.v === 'respuesta'), m = {}; resp.forEach(e => { const k = e.lab + '.' + e.pl; (m[k] = m[k] || []).push(e.ok ? 1 : 0); }); est.push({m, todos: resp.map(e => e.ok ? 1 : 0)}); });
  const claves = [...new Set(est.flatMap(e => Object.keys(e.m)))].sort();
  claves.forEach(k => {
    const con = est.filter(e => e.m[k]), it = con.map(e => media(e.m[k])), resto = con.map(e => { const o = Object.keys(e.m).filter(x => x !== k).flatMap(x => e.m[x]); return o.length ? media(o) : null; });
    const v = it.map((x, i) => [x, resto[i]]).filter(x => x[1] !== null);
    por[k] = {n: con.length, intentos: con.reduce((s, e) => s + e.m[k].length, 0), p: con.length ? redondea(media(it), 2) : null, disc: pearson(v.map(x => x[0]), v.map(x => x[1]))};
  });
  const res = ok.map(j => j.resumen || {}), num = a => a.filter(x => typeof x === 'number');
  const dom = {}; ok.forEach(j => Object.entries((j.resumen || {}).dominio || {}).forEach(([t, p]) => (dom[t] = dom[t] || []).push(p)));
  const domM = {}; Object.keys(dom).sort().forEach(t => domM[t] = redondea(media(dom[t]), 2));
  const propuestas = [];
  Object.entries(por).forEach(([k, x]) => {
    if (x.n >= 3 && x.p !== null && x.p < 0.3) propuestas.push({tipo: 'dificil', k, v: x.p});
    if (x.n >= 5 && x.p !== null && x.p > 0.95) propuestas.push({tipo: 'facil', k, v: x.p});
    if (x.n >= 5 && x.disc !== null && x.disc < 0.1) propuestas.push({tipo: 'discrimina', k, v: x.disc});
  });
  Object.entries(domM).forEach(([t, p]) => { if (dom[t].length >= 3 && p < 0.4) propuestas.push({tipo: 'tema', k: t, v: p}); });
  const pre = num(res.map(x => x.pre)), post = num(res.map(x => x.post)), g = num(res.map(x => x.g));
  return {n: ok.length, descartados: regs.length - ok.length, pre: pre.length ? redondea(media(pre), 1) : null, post: post.length ? redondea(media(post), 1) : null,
    g: g.length ? redondea(media(g), 2) : null, nG: g.length, items: por, dominio: domM, propuestas};
}

/* ¿un labs.json cargado por el profesorado tiene la misma forma que el original? (mismas claves y textos en los tres idiomas) */
function validaLabs(nuevo, base = LABS) {
  const errores = [];
  const recorre = (a, b, ruta) => {
    if (errores.length > 20) return;
    if (b && typeof b === 'object' && !Array.isArray(b) && 'es' in b && typeof b.es === 'string') {
      ['es', 'en', 'pt'].forEach(l => { if (!a || typeof a[l] !== 'string' || !a[l].trim()) errores.push(ruta + '.' + l); });
      const hu = s => [...new Set(String(s).match(/\{\d+\}/g) || [])].sort().join();
      if (a && ['es', 'en', 'pt'].some(l => typeof a[l] === 'string' && a[l].trim() && hu(a[l]) !== hu(b.es))) errores.push(ruta + ' {n}'); return;
    }
    if (Array.isArray(b)) { if (!Array.isArray(a) || a.length !== b.length) { errores.push(ruta + '[]'); return; } b.forEach((x, i) => recorre(a[i], x, ruta + '[' + i + ']')); return; }
    if (b && typeof b === 'object') { if (!a || typeof a !== 'object') { errores.push(ruta); return; } Object.keys(b).forEach(k => recorre(a[k], b[k], ruta ? ruta + '.' + k : k)); return; }
    if (typeof a !== typeof b) errores.push(ruta);
  };
  recorre(nuevo, base, ''); return errores;
}

if (typeof module !== 'undefined') module.exports = {hashStr, mezcla, om, generaExamen, PL_EXAMEN, PLANTILLAS, TEMA_PL, GEN, nuevoReto, corrige, eligePlantilla, pendientesRepaso, prePost, ESQUEMA, DICCIONARIO, validaRegistro, agrega, validaLabs, pearson};
