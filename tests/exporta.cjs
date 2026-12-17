/* Exporta, sin navegador, la sintaxis, el Python y los resultados de la práctica para contrastarlos fuera:  node tests/exporta.cjs <semilla> <carpeta> */
const fs = require('fs'), vm = require('vm'), path = require('path'), [,, sem, out] = process.argv;
const src = ['curriculum.js', 'labs.js', 'nucleo.js', 'retos.js', 'practica.js'].map(f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8')).join('\n;\n');
const t = (k, ...a) => String(k).replace(/\{(\d+)\}/g, (m, i) => a[+i] ?? m);
const ctx = vm.createContext({module: {exports: {}}, Math, Number, String, JSON, Object, Array, Set, Date, isFinite, isNaN, Infinity, NaN, parseFloat, Error, console, t, fmtN: String, S: {pid: 'p-' + sem}});
vm.runInContext(src + '\n;globalThis.X = {base, python, sintaxis, sintaxisBase, csvBase, filtrados, datosCon, vars, ajustaP, explorar, frecuencias, cruzada, estratos, mhOR, mhRR, medidas, tabla22, sumaT, homogeneidad, indCondicional, TAREAS, COLS};', ctx);
const X = ctx.X; fs.mkdirSync(out, {recursive: true}); const b = {fv: '', fc: 1, sp: '', rv: '', rc: 70};
const casos = {frec: {proc: 'frec', x: 'asa'}, desc: {proc: 'desc', x: 'duracion', fv: 'sexo', fc: 2}, expl: {proc: 'expl', x: 'estancia', fv: 'ish', fc: 1}, explsp: {proc: 'expl', x: 'hb', sp: 'anemia'}, cruz: {proc: 'cruz', x: 'anemia', y: 'ish'}, cruz2: {proc: 'cruz', x: 'asa', y: 'abordaje'}, reco: {proc: 'cruz', x: 'grupo', y: 'ish', rv: 'edad', rc: 70}, est: {proc: 'cruz', x: 'anemia', y: 'ish', fv: 'asa34', fc: 1}, estr: {proc: 'estr', x: 'anemia', y: 'ish', z: 'asa34'}};
const R = {};
for (const k in casos) {
  const P = X.ajustaP({...b, y: '', z: '', ...casos[k]}), F = X.filtrados(P), o = {P};
  fs.writeFileSync(path.join(out, k + '.py'), X.python(P)); fs.writeFileSync(path.join(out, k + '.sps'), "INCLUDE 'datos.sps'.\n" + X.sintaxis(P) + '\n');
  if (P.proc === 'frec') o.r = X.frecuencias(F.map(f => f[P.x])); else if (P.proc === 'desc' || P.proc === 'expl') o.r = (P.sp ? [1, 2] : [0]).map(g => X.explorar(F.filter(f => !g || f[P.sp] === g).map(f => f[P.x])));
  else if (P.proc === 'cruz') o.r = X.cruzada(F, P.x, P.y); else { const T = X.estratos(F, P.x, P.y, P.z); o.r = {or: X.mhOR(T), rr: X.mhRR(T), est: T.map(X.medidas), crudo: X.medidas(X.sumaT(T)), h: X.homogeneidad(T), i: X.indCondicional(T)}; }
  R[k] = o;
}
fs.writeFileSync(path.join(out, 'datos.csv'), X.csvBase()); fs.writeFileSync(path.join(out, 'datos.sps'), X.sintaxisBase());
fs.writeFileSync(path.join(out, 'res.json'), JSON.stringify({R, tareas: Object.fromEntries(Object.keys(X.TAREAS).filter(k => X.TAREAS[k].v).map(k => [k, X.TAREAS[k].v(X.base())]))}));
