/* Pruebas de los retos, del simulacro y del panel:  node tests/retos_test.cjs */
const fs = require('fs'), vm = require('vm'), path = require('path');
const src = ['curriculum.js', 'labs.js', 'nucleo.js', 'retos.js'].map(f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8')).join('\n;\n');
const ctx = vm.createContext({module: {exports: {}}, Math, Number, String, JSON, Object, Array, Set, Date, isFinite, Infinity, NaN, parseFloat, Error, console});
vm.runInContext(src + '\n;globalThis.X = {LABS, MISIONES, TEMAS, RA, CURSO, REFS, PLANTILLAS, TEMA_PL, nuevoReto, corrige, generaExamen, PL_EXAMEN, notaExamen, viaEtica, escenario, estudio, baseSucia, estratos, lecturaEstratos, nDisenos, diagnostico, validaLabs, agrega, prePost, ESQUEMA};', ctx);
const X = ctx.X; let fallos = 0; const ok = (c, m) => { if (!c) fallos++; console.log(c ? '✓' : '✕', m); };
const rt = (x, l) => x === null || x === undefined ? '' : typeof x === 'number' ? String(x) : typeof x === 'string' ? x : Array.isArray(x) ? x.map(y => rt(y, l)).join(' · ') : x.t ? fill(x.t[l], x.a, l) : x[l] !== undefined ? x[l] : JSON.stringify(x);
const fill = (s, a, l) => String(s).replace(/\{(\d+)\}/g, (m, i) => a && a[+i] !== undefined ? rt(a[+i], l) : m);
const labs = Object.keys(X.PLANTILLAS), temas = new Set(X.TEMAS.map(t => t.id)), P = [], N = 300; let total = 0;
ok(labs.length === 8 && labs.every(l => X.MISIONES.some(m => m.id === l)), 'ocho laboratorios, uno por misión');
for (const lab of labs) {
  ok(JSON.stringify(Object.keys(X.LABS[lab].retos).sort()) === JSON.stringify(['pre', ...X.PLANTILLAS[lab]].sort()), lab + ': cada plantilla tiene textos y viceversa');
  for (const pl of ['pre', ...X.PLANTILLAS[lab]]) for (let s = 1; s <= N; s++) {
    total++; const r = X.nuevoReto(lab, pl, s * 7919), T = X.LABS[lab].retos[pl], q = m => P.push(`${lab}.${pl}#${s} ${m}`);
    if (JSON.stringify(r) !== JSON.stringify(X.nuevoReto(lab, pl, s * 7919))) q('no determinista');
    if (!temas.has(r.tema) || !X.MISIONES.find(m => m.id === lab).temas.includes(r.tema)) q('tema ' + r.tema);
    for (const l of ['es', 'en', 'pt']) for (const tx of [fill(T.enun[l], r.a, l), fill(T.sol[l], r.solA, l), ...T.pistas.map(p => fill(p[l], r.pistaA, l)), ...(r.opc || []).map(o => rt(o, l))]) if (!tx || /\{\d\}|undefined|NaN|\[object/.test(tx)) q(l + ' hueco: ' + tx);
    if (r.tipo === 'om') { if (new Set(r.opc.map(o => rt(o, 'es'))).size !== r.opc.length) q('opciones repetidas'); if (r.opc.length < 3) q('pocas opciones'); if (!X.corrige(r, r.ok).ok) q('correcta no pasa'); r.opc.forEach((_o, i) => { if (i !== r.ok && X.corrige(r, i).ok) q('mala pasa'); }); }
    else if (r.tipo === 'vf') { if (!X.corrige(r, r.ok).ok || X.corrige(r, !r.ok).ok) q('vf'); }
    else if (!isFinite(r.ok) || !X.corrige(r, String(r.ok).replace('.', ',')).ok || X.corrige(r, r.ok * 1.2 + 3).ok) q('num ' + r.ok);
  }
}
ok(!P.length, `${total} retos generados: deterministas, sin huecos en 3 idiomas, la correcta pasa y las demás no`); P.slice(0, 12).forEach(x => console.log('   ', x));
/* la posición de la correcta no delata la respuesta */
const pos = [0, 0, 0, 0]; for (let s = 1; s < 800; s++) pos[X.nuevoReto('diseno', 'mejor', s * 31).ok]++; ok(Math.min(...pos) > 140, 'la correcta se reparte entre las cuatro posiciones: ' + pos);
/* contenidos frente al cálculo */
ok(X.viaEtica({tipo: 'historias', datos: 'seudo'}).req.join() === 'comite,separacion,sinConsent' && X.viaEtica({tipo: 'ensayo'}).req.includes('aemps') && !X.viaEtica({tipo: 'obsmed'}).req.includes('aemps'), 'vías éticas: seudonimizados, ensayo y observacional');
ok(['ensayo', 'obsmed', 'invasivo', 'historias'].every(t => ['identificados', 'seudo', 'anonimos'].every(d => [true, false].every(c => X.viaEtica({tipo: t, datos: d, capaz: c}).req.every(q => X.LABS.etica.req[q]) && X.LABS.etica.normas[X.viaEtica({tipo: t}).norma]))), 'todos los requisitos tienen texto');
ok(Math.round(X.diagnostico({prev: 0.01, sens: 0.9, esp: 0.9}).vpp * 100) === 8, 'predicción de «Medir»: VPP del 8 %'); const ND = X.nDisenos({r0: 0.002, rr: 2, px: 0.3}); ok(ND.casos < ND.ensayo && ND.casos < ND.cohorte, 'predicción de «Diseño»: casos y controles necesita menos');
let malS = 0; for (let s = 1; s <= 400; s++) { const {F, errs} = X.baseSucia(s * 77), e = errs.find(x => x.k === 'fecha'); if (errs.length !== 5 || F[e.i].alta >= F[e.i].ingreso || new Set(F.map(f => f.id)).size !== 9 || F.filter(f => f.edad > 120).length !== 1 || F.filter(f => f.hb > 25).length !== 1 || F.filter(f => f.alta < f.ingreso).length !== 1 || F.filter(f => f.sexo === 3).length !== 1) malS++; } ok(!malS, 'base con errores: exactamente cinco, uno de cada tipo');
let malD = 0; for (let s = 1; s <= 300; s++) { const F = X.estudio(s * 991 >>> 0), L = F && X.lecturaEstratos(X.estratos(F, 'anemia', 'ish', 'asa34')); if (!F || F.length !== 420 || !L.confusion || L.interaccion) malD++; } ok(!malD, '300 bases del estudio: 420 pacientes, con confusión por ASA y sin interacción');
/* examen */
let malEx = 0; for (let s = 1; s <= 40; s++) { const e = X.generaExamen(s * 101), q = e.map(x => X.nuevoReto(x.lab, x.pl, x.seed)), k = new Set(q.map(x => x.lab + x.pl + JSON.stringify(x.a) + (x.a.length ? '' : rt(x.opc[x.ok], 'es')))); if (e.length !== 40 || k.size !== 40 || q.some(x => x.opc.length !== 4) || new Set(q.map(x => x.lab)).size !== 8) malEx++; }
ok(!malEx, '40 simulacros: 40 preguntas distintas, de 4 opciones y de los 8 laboratorios'); 
ok(X.notaExamen(Array(40).fill(true)).nota === 10 && X.notaExamen([...Array(20).fill(true), ...Array(20).fill(false)]).nota === 3.75 && X.notaExamen(Array(40).fill(false)).nota === 0, 'nota con −0,25 por fallo');
/* panel */
ok(X.validaLabs(JSON.parse(JSON.stringify(X.LABS))).length === 0, 'labs.json original válido'); const roto = JSON.parse(JSON.stringify(X.LABS)); roto.diseno.retos.mejor.enun.en = 'x'; ok(X.validaLabs(roto).length > 0, 'labs.json sin huecos se rechaza');
const reg = {esquema: X.ESQUEMA, pid: 'a', eventos: [{v: 'respuesta', lab: 'diseno', pl: 'pre', ok: true}], resumen: {pre: 50, post: 80, g: 0.6, dominio: {'1.1': 0.5}}}; const A = X.agrega([reg, reg, {x: 1}]); ok(A.n === 2 && A.descartados === 1 && A.post === 80, 'agregación de registros');
ok(X.RA.length === 12 && X.RA.every(r => r.literal) && X.TEMAS.filter(t => t.mod !== '4').every(t => X.MISIONES.some(m => m.temas.includes(t.id))), '12 objetivos literales y todos los temas de las unidades 1-3 tienen laboratorio');
console.log(fallos ? fallos + ' FALLOS' : 'Todo correcto'); process.exit(fallos ? 1 : 0);
