/* ══ Núcleo de umh617: lógica pura, sin DOM. Se prueba contra SciPy y statsmodels (tests/contraste.py) y contra PSPP (tests/practica_test.py).
   Todo lo que la app afirma con números sale de aquí, no de la IA. El estudio y sus pacientes son FICTICIOS. ══ */

/* PRNG reproducible (mulberry32): misma semilla → mismos datos, mismos retos */
function prng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let x = Math.imul(a ^ a >>> 15, 1 | a); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
}
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const redondea = (x, d = 2) => { const f = 10 ** d; return Math.round(x * f) / f; };

/* ── 1. Distribuciones: normal, t de Student y ji cuadrado (sin librerías; precisión ≈ 1e-12) ── */
const _LG = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
function lgamma(x) {
  if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lgamma(1 - x);
  x -= 1; let a = _LG[0]; const t = x + 7.5; for (let i = 1; i < 9; i++) a += _LG[i] / (x + i);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
}
function gammp(a, x) {                                   // gamma incompleta regularizada inferior P(a, x)
  if (x <= 0) return 0;
  const g = Math.exp(-x + a * Math.log(x) - lgamma(a));
  if (x < a + 1) { let ap = a, sum = 1 / a, del = sum; for (let n = 0; n < 1000; n++) { ap++; del *= x / ap; sum += del; if (Math.abs(del) < Math.abs(sum) * 1e-16) break; } return sum * g; }
  let b = x + 1 - a, c = 1e300, d = 1 / b, h = d;
  for (let i = 1; i < 1000; i++) { const an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300; c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-16) break; }
  return 1 - g * h;
}
const erf = x => x < 0 ? -gammp(0.5, x * x) : gammp(0.5, x * x);
const normCdf = z => 0.5 * (1 + erf(z / Math.SQRT2));
function normInv(p) {                                    // bisección sobre normCdf
  if (!(p > 0 && p < 1)) return p <= 0 ? -Infinity : Infinity;
  let lo = -12, hi = 12; for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; if (normCdf(m) < p) lo = m; else hi = m; } return (lo + hi) / 2;
}
function betacf(a, b, x) {
  const FP = 1e-300; let c = 1, d = 1 - (a + b) * x / (a + 1); if (Math.abs(d) < FP) d = FP; d = 1 / d; let h = d;
  for (let m = 1; m <= 500; m++) {
    const m2 = 2 * m; let aa = m * (b - m) * x / ((a - 1 + m2) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < FP) d = FP; c = 1 + aa / c; if (Math.abs(c) < FP) c = FP; d = 1 / d; h *= d * c;
    aa = -(a + m) * (a + b + m) * x / ((a + m2) * (a + 1 + m2));
    d = 1 + aa * d; if (Math.abs(d) < FP) d = FP; c = 1 + aa / c; if (Math.abs(c) < FP) c = FP; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-16) break;
  }
  return h;
}
function betai(x, a, b) {                                // beta incompleta regularizada I_x(a, b)
  if (x <= 0) return 0; if (x >= 1) return 1;
  const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
}
const tCdf = (t, df) => { const p = 0.5 * betai(df / (df + t * t), df / 2, 0.5); return t > 0 ? 1 - p : p; };
const pT2 = (t, df) => betai(df / (df + t * t), df / 2, 0.5);        // p-valor bilateral
function tInv(p, df) { let lo = -1e5, hi = 1e5; for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (tCdf(m, df) < p) lo = m; else hi = m; } return (lo + hi) / 2; }
const tCrit = (df, nivel = 0.95) => tInv(1 - (1 - nivel) / 2, df);
const chi2Cdf = (x, df) => gammp(df / 2, x / 2);

/* ── 2. Estadística descriptiva (cuantiles como el tipo 7 de R, que es el valor por defecto de quantile()) ── */
const suma = a => a.reduce((x, y) => x + y, 0);
const media = a => a.length ? suma(a) / a.length : NaN;
const varianza = a => { const m = media(a); return a.length > 1 ? suma(a.map(x => (x - m) ** 2)) / (a.length - 1) : NaN; };
const dt = a => Math.sqrt(varianza(a));
function cuantil(a, p) { const b = a.slice().sort((x, y) => x - y), h = (b.length - 1) * p, i = Math.floor(h); return b[i] + (h - i) * ((i + 1 < b.length ? b[i + 1] : b[i]) - b[i]); }
const mediana = a => cuantil(a, 0.5);
function normal(r) { let u = 0; while (u === 0) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); }

/* ══ DOMINIO DE LA ASIGNATURA ══ */
const Z95 = 1.959963984540054;

/* ── 3. Medidas a partir de una tabla 2×2: a = expuestos con el desenlace, b = expuestos sin, c = no expuestos con, d = no expuestos sin ── */
function medidas({a, b, c, d}) {
  const n1 = a + b, n0 = c + d, r1 = a / n1, r0 = c / n0, rr = r1 / r0, or = a * d / (b * c), dr = r1 - r0, N = n1 + n0, rt = (a + c) / N;
  const eRR = Math.sqrt(1 / a - 1 / n1 + 1 / c - 1 / n0), eOR = Math.sqrt(1 / a + 1 / b + 1 / c + 1 / d), ic = (x, e) => [Math.exp(Math.log(x) - Z95 * e), Math.exp(Math.log(x) + Z95 * e)];
  return {r1, r0, rr, or, dr, rt, n1, n0, N, rrIC: ic(rr, eRR), orIC: ic(or, eOR), nn: dr === 0 ? Infinity : 1 / Math.abs(dr), fae: (r1 - r0) / r1, fap: (rt - r0) / rt};
}
/* tabla esperada de una población: N personas, proporción expuesta px y riesgos r1 (expuestos) y r0 (no expuestos) */
const tablaDe = ({N, px, r1, r0}) => { const n1 = Math.round(N * px), n0 = N - n1, a = Math.round(n1 * r1), c = Math.round(n0 * r0); return {a, b: n1 - a, c, d: n0 - c}; };

/* ── 4. Prueba diagnóstica en N personas (frecuencias naturales) ── */
function diagnostico({prev, sens, esp, N = 1000}) {
  const enf = N * prev, sanos = N - enf, vp = enf * sens, fn = enf - vp, vn = sanos * esp, fp = sanos - vn;
  return {N, enf, sanos, vp, fn, vn, fp, vpp: vp + fp > 0 ? vp / (vp + fp) : null, vpn: vn + fn > 0 ? vn / (vn + fn) : null, cpPos: esp < 1 ? sens / (1 - esp) : Infinity, cpNeg: esp > 0 ? (1 - sens) / esp : Infinity};
}

/* ── 5. Tamaño de muestra (aproximación normal, bilateral) ── */
const nProporcion = ({p, e}) => Math.ceil(Z95 * Z95 * p * (1 - p) / (e * e) - 1e-9);
/* dos proporciones; k = no expuestos (o controles) por cada expuesto (o caso); sin corrección de continuidad */
function nDosProp({p1, p2, alfa = 0.05, pot = 0.8, k = 1}) {
  const za = normInv(1 - alfa / 2), zb = normInv(pot), pm = (p1 + k * p2) / (1 + k);
  const n1 = Math.ceil((za * Math.sqrt((1 + 1 / k) * pm * (1 - pm)) + zb * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2) / k)) ** 2 / (p1 - p2) ** 2 - 1e-9);
  return {n1, n2: Math.ceil(k * n1 - 1e-9), total: n1 + Math.ceil(k * n1 - 1e-9)};
}
/* cuánta gente necesita cada diseño para la misma pregunta: riesgo r0 sin exposición, RR esperado y proporción expuesta px */
function nDisenos({r0, rr, px}) {
  const r1 = Math.min(0.95, r0 * rr), or = r1 / (1 - r1) / (r0 / (1 - r0)), pc = or * px / (1 + px * (or - 1));
  return {r1, or, cohorte: nDosProp({p1: r1, p2: r0, k: (1 - px) / px}).total, casos: nDosProp({p1: pc, p2: px}).total, ensayo: nDosProp({p1: r1, p2: r0}).total};
}

/* ── 6. Muestreo en una población de 200 pacientes repartidos en cuatro hospitales ── */
const PREV_H = [0.16, 0.24, 0.36, 0.56];                   // proporción con anemia en cada hospital (inventada)
function poblacion() { const P = []; PREV_H.forEach((p, h) => { const con = Math.round(50 * p); for (let i = 0; i < 50; i++) P.push({h, an: (i * 37) % 50 < con}); }); return P; }
function extrae(P, met, n, r) {
  const N = P.length, baraja = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }, ids = P.map((_, i) => i);
  if (met === 'simple') return baraja(ids).slice(0, n);
  if (met === 'sistematico') { const k = N / n, ini = r() * k; return Array.from({length: n}, (_, i) => Math.floor(ini + i * k)); }
  if (met === 'estratificado') return [0, 1, 2, 3].flatMap(h => baraja(ids.filter(i => P[i].h === h)).slice(0, Math.round(n / 4)));
  return baraja(ids.filter(i => P[i].h === 3)).concat(baraja(ids.filter(i => P[i].h === 2))).slice(0, n);   // conveniencia: lo que queda más a mano
}
const proporcion = (P, idx) => idx.filter(i => P[i].an).length / idx.length;

/* ── 7. Error aleatorio y sistemático: k estudios de tamaño n que miden un valor real p con un sesgo fijo ── */
function estudios(seed, {n, sesgo, p = 0.3, k = 40}) {
  const r = prng(seed), q = clamp(p + sesgo, 0.01, 0.99), out = [];
  for (let i = 0; i < k; i++) { let x = 0; for (let j = 0; j < n; j++) if (r() < q) x++; const e = x / n, m = Z95 * Math.sqrt(Math.max(e * (1 - e), 1e-6) / n); out.push({e, lo: e - m, hi: e + m, cubre: e - m <= p && p <= e + m}); }
  return out;
}

/* ── 8. Qué pide la normativa española según el tipo de estudio (esquema docente) ──
   tipo: ensayo (con medicamento) | obsmed (observacional con medicamentos) | invasivo (procedimiento invasivo sin medicamento) | historias (revisión de historias clínicas)
   datos (solo historias): identificados | seudo | anonimos;  capaz: puede consentir por sí misma */
function viaEtica({tipo, datos = 'identificados', capaz = true}) {
  const q = ['comite'];
  if (tipo === 'ensayo') q.push('aemps', 'consent', 'seguro', 'registro');
  else if (tipo === 'obsmed') q.push('consentObs', 'centro');
  else if (tipo === 'invasivo') q.push('consent', 'autoriza', 'seguro');
  else if (datos === 'anonimos') q.push('anonimos'); else if (datos === 'seudo') q.push('separacion', 'sinConsent'); else q.push('consentDatos');
  if (!capaz && q.some(x => x.startsWith('consent'))) q.push('representante');
  return {req: q, norma: {ensayo: 'ensayo', obsmed: 'obsmed', invasivo: 'invasivo', historias: 'datos'}[tipo]};
}

/* ── 9. El estudio ficticio: ¿la anemia preoperatoria aumenta la infección de la herida en cirugía colorrectal? ──
   420 pacientes. Códigos de SPSS: 1 = sí, 2 = no; sexo 1 = hombre, 2 = mujer; abordaje 1 = abierto, 2 = laparoscópico.
   El estado general (ASA 3-4) se asocia a la anemia y a la infección: es el factor de confusión. Efecto real de la anemia: RR = 1,3.
   Se descartan las muestras en las que el azar borra esa historia, para que todo el alumnado pueda seguir la práctica. */
const COLS = ['id', 'edad', 'sexo', 'asa', 'asa34', 'hb', 'anemia', 'imc', 'diabetes', 'abordaje', 'duracion', 'ish', 'estancia'];
function estudio(seed, n = 420) {
  for (let g = 0; g < 400; g++) {
    const r = prng((seed + g * 7919) >>> 0), F = [];
    for (let i = 1; i <= n; i++) {
      const sev = r() < 0.4, sexo = r() < 0.55 ? 1 : 2, asa = sev ? (r() < 0.85 ? 3 : 4) : r() < 0.25 ? 1 : 2;
      const hb = redondea(clamp((sexo === 1 ? 14.3 : 13.2) - (sev ? 1.5 : 0) + 1.4 * normal(r), 7, 18), 1), an = hb < (sexo === 1 ? 13 : 12), ab = r() < (sev ? 0.45 : 0.3) ? 1 : 2;
      const inf = r() < (sev ? 0.24 : 0.08) * (an ? 1.3 : 1);
      F.push({id: i, edad: Math.round(clamp(62 + (sev ? 5 : 0) + 10 * normal(r), 25, 92)), sexo, asa, asa34: sev ? 1 : 2, hb, anemia: an ? 1 : 2, imc: redondea(clamp(27 + 4.4 * normal(r), 16, 46), 1),
        diabetes: r() < (sev ? 0.3 : 0.15) ? 1 : 2, abordaje: ab, duracion: Math.round(clamp(160 + (ab === 1 ? 20 : 0) + 42 * normal(r), 60, 360)), ish: inf ? 1 : 2, estancia: Math.max(2, Math.round(Math.exp(Math.log(6) + 0.35 * normal(r)) * (inf ? 2 : 1)))});
    }
    const T = estratos(F, 'anemia', 'ish', 'asa34'), cr = medidas(sumaT(T)), mh = mhRR(T);
    if (T.every(t => Math.min(t.a, t.b, t.c, t.d) >= 5) && cr.rr > 1.6 && cr.rr < 2.6 && cr.rrIC[0] > 1.05 && mh > 1.1 && mh < 1.5 && homogeneidad(T).p > 0.2 && lecturaEstratos(T).razon < 1.4) return F;
  }
  return null;
}
/* tablas 2×2 (1 = sí, 2 = no) en cada nivel de una variable */
const tabla22 = (F, x, y) => { const k = (i, j) => F.filter(f => f[x] === i && f[y] === j).length; return {a: k(1, 1), b: k(1, 2), c: k(2, 1), d: k(2, 2)}; };
const estratos = (F, x, y, z) => [...new Set(F.map(f => f[z]))].sort((p, q) => p - q).map(v => ({v, ...tabla22(F.filter(f => f[z] === v), x, y)}));
const sumaT = T => T.reduce((s, t) => ({a: s.a + t.a, b: s.b + t.b, c: s.c + t.c, d: s.d + t.d}), {a: 0, b: 0, c: 0, d: 0});

/* ── 10. Análisis estratificado ── */
function mhRR(T) { let p = 0, q = 0; T.forEach(({a, b, c, d}) => { const N = a + b + c + d; p += a * (c + d) / N; q += c * (a + b) / N; }); return p / q; }
/* OR común de Mantel-Haenszel con la varianza de Robins, Breslow y Greenland (1986) */
function mhOR(T) {
  let R = 0, S = 0, PR = 0, PSQR = 0, QS = 0;
  T.forEach(({a, b, c, d}) => { const N = a + b + c + d, r = a * d / N, s = b * c / N, P = (a + d) / N, Q = (b + c) / N; R += r; S += s; PR += P * r; PSQR += P * s + Q * r; QS += Q * s; });
  const or = R / S, ee = Math.sqrt(PR / (2 * R * R) + PSQR / (2 * R * S) + QS / (2 * S * S)), z = Math.log(or) / ee;
  return {or, ln: Math.log(or), ee, lo: Math.exp(Math.log(or) - Z95 * ee), hi: Math.exp(Math.log(or) + Z95 * ee), p: 2 * (1 - normCdf(Math.abs(z)))};
}
/* homogeneidad de las OR: Breslow-Day y corrección de Tarone */
function homogeneidad(T) {
  const {or} = mhOR(T); let x = 0, dif = 0, V = 0;
  T.forEach(({a, b, c, d}) => {
    const n1 = a + b, n0 = c + d, m = a + c, A = 1 - or, B = n0 - m + or * (n1 + m), C = -or * n1 * m; let e;
    if (Math.abs(A) < 1e-9) e = -C / B; else { const q = Math.sqrt(B * B - 4 * A * C), e1 = (-B + q) / (2 * A), e2 = (-B - q) / (2 * A); e = e1 > Math.max(0, m - n0) && e1 < Math.min(n1, m) ? e1 : e2; }
    const v = 1 / (1 / e + 1 / (n1 - e) + 1 / (m - e) + 1 / (n0 - m + e)); x += (a - e) ** 2 / v; dif += a - e; V += v;
  });
  const gl = T.length - 1, ta = x - dif * dif / V; return {x, gl, p: 1 - chi2Cdf(x, gl), tarone: ta, pT: 1 - chi2Cdf(ta, gl)};
}
/* independencia condicional: Mantel-Haenszel con corrección de continuidad y Cochran sin ella */
function indCondicional(T) {
  let D = 0, V = 0, Vc = 0; T.forEach(({a, b, c, d}) => { const N = a + b + c + d, n1 = a + b, n0 = c + d, m1 = a + c, m0 = b + d; D += a - n1 * m1 / N; V += n1 * n0 * m1 * m0 / (N * N * (N - 1)); Vc += n1 * n0 * m1 * m0 / (N * N * N); });
  const mh = Math.max(0, Math.abs(D) - 0.5) ** 2 / V, co = D * D / Vc; return {mh, pMH: 1 - chi2Cdf(mh, 1), cochran: co, pC: 1 - chi2Cdf(co, 1)};
}
/* lectura docente: cambio del 10 % o más entre bruto y ajustado → confusión; razón entre los RR de los estratos de 1,5 o más → modificación del efecto */
function lecturaEstratos(T) {
  const M = T.map(medidas), cr = medidas(sumaT(T)), aj = mhRR(T), cambio = (cr.rr - aj) / aj * 100, rs = M.map(m => m.rr), razon = Math.max(...rs) / Math.min(...rs);
  return {crudo: cr.rr, ajustado: aj, porEstrato: rs, cambio, razon, confusion: Math.abs(cambio) >= 10, interaccion: razon >= 1.5};
}

/* escenario docente de dos estratos (20 000 personas): riesgo de base 8 % en el estrato 1 y rz veces más en el 2; pz1 y pz0 = proporción de expuestos y de no expuestos que están en el estrato 2 */
function escenario({rr1, rr2, pz1, pz0, rz = 3, r0 = 0.08, px = 0.35, N = 20000}) {
  const n1 = N * px, n0 = N - n1, f = (e, z) => { const n = Math.round((e ? n1 : n0) * (z ? (e ? pz1 : pz0) : 1 - (e ? pz1 : pz0))), k = Math.round(n * Math.min(0.95, r0 * (z ? rz : 1) * (e ? (z ? rr2 : rr1) : 1))); return [k, n - k]; };
  const T = [0, 1].map(z => { const [a, b] = f(1, z), [c, d] = f(0, z); return {v: z + 1, a, b, c, d}; }); return {T, ...lecturaEstratos(T)};
}

/* ── 11. Tablas como las de SPSS ── */
const validos = (F, v) => F.map(f => f[v]).filter(x => x !== null && x !== undefined && !Number.isNaN(x));
function frecuencias(x) { const N = x.length, k = [...new Set(x)].sort((a, b) => a - b); let ac = 0; return {N, filas: k.map(v => { const n = x.filter(y => y === v).length; ac += n; return {v, n, pct: n / N * 100, acum: ac / N * 100}; })}; }
/* percentiles con el método de SPSS (promedio ponderado, HAVERAGE: posición p·(n+1); tipo 6 de R, «weibull» en NumPy) */
function percentil(x, p) { const b = x.slice().sort((u, v) => u - v), h = p * (b.length + 1), i = Math.floor(h); return i < 1 ? b[0] : i >= b.length ? b[b.length - 1] : b[i - 1] + (h - i) * (b[i] - b[i - 1]); }
function explorar(x) {
  const n = x.length, m = media(x), s = dt(x), ee = s / Math.sqrt(n), t = tInv(0.975, n - 1), z3 = suma(x.map(v => ((v - m) / s) ** 3)), z4 = suma(x.map(v => ((v - m) / s) ** 4));
  const g1 = n / ((n - 1) * (n - 2)) * z3, g2 = n * (n + 1) / ((n - 1) * (n - 2) * (n - 3)) * z4 - 3 * (n - 1) ** 2 / ((n - 2) * (n - 3)), e1 = Math.sqrt(6 * n * (n - 1) / ((n - 2) * (n + 1) * (n + 3)));
  const q1 = percentil(x, 0.25), q3 = percentil(x, 0.75);
  return {n, media: m, ee, lo: m - t * ee, hi: m + t * ee, mediana: percentil(x, 0.5), varianza: s * s, dt: s, min: Math.min(...x), max: Math.max(...x), q1, q3, ric: q3 - q1, asim: g1, eeAsim: e1, curt: g2, eeCurt: 2 * e1 * Math.sqrt((n * n - 1) / ((n - 3) * (n + 5)))};
}
function cruzada(F, x, y) {
  const vx = [...new Set(validos(F, x))].sort((a, b) => a - b), vy = [...new Set(validos(F, y))].sort((a, b) => a - b), O = vx.map(i => vy.map(j => F.filter(f => f[x] === i && f[y] === j).length));
  const fi = O.map(suma), co = vy.map((_, j) => suma(O.map(r => r[j]))), N = suma(fi); let chi = 0, lr = 0, min = Infinity, bajos = 0;
  O.forEach((r, i) => r.forEach((o, j) => { const e = fi[i] * co[j] / N; chi += (o - e) ** 2 / e; if (o) lr += 2 * o * Math.log(o / e); min = Math.min(min, e); if (e < 5) bajos++; }));
  const gl = (vx.length - 1) * (vy.length - 1), R = {vx, vy, O, fi, co, N, chi, gl, p: 1 - chi2Cdf(chi, gl), lr, pLR: 1 - chi2Cdf(lr, gl), min, bajos};
  if (vx.length === 2 && vy.length === 2) { const [[a, b], [c, d]] = O, det = Math.max(0, Math.abs(a * d - b * c) - N / 2); R.cc = N * det * det / (fi[0] * fi[1] * co[0] * co[1]); R.pCC = 1 - chi2Cdf(R.cc, 1); R.fisher = fisher2(a, b, c, d); R.m = medidas({a, b, c, d}); }
  return R;
}
/* prueba exacta de Fisher, bilateral (suma de las tablas no más probables que la observada) */
function fisher2(a, b, c, d) {
  const n1 = a + b, n0 = c + d, m = a + c, N = n1 + n0, lf = x => lgamma(x + 1), K = lf(n1) + lf(n0) + lf(m) + lf(N - m) - lf(N), P = x => Math.exp(K - lf(x) - lf(n1 - x) - lf(m - x) - lf(n0 - m + x)), p0 = P(a); let s = 0;
  for (let x = Math.max(0, m - n0); x <= Math.min(n1, m); x++) { const p = P(x); if (p <= p0 * (1 + 1e-7)) s += p; } return Math.min(1, s);
}

/* ── 12. Base con errores plantados para el laboratorio de variables: diez filas y cinco incoherencias ── */
const COLS_S = ['id', 'edad', 'sexo', 'hb', 'asa', 'ingreso', 'alta'];
function baseSucia(seed) {
  const r = prng(seed), u = (a, b) => a + Math.floor(r() * (b - a + 1)), F = [];
  for (let i = 0; i < 10; i++) { const d = u(2, 14); F.push({id: 101 + i, edad: u(38, 86), sexo: u(1, 2), hb: redondea(9 + r() * 7, 1), asa: u(1, 4), ingreso: d, alta: d + u(4, 12)}); }
  const filas = F.map((_, i) => i); for (let i = 9; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [filas[i], filas[j]] = [filas[j], filas[i]]; }
  const [e, s, h, f, d] = filas, errs = [];
  F[e].edad = F[e].edad * 10 + u(1, 9); errs.push({i: e, c: 'edad', k: 'rango'}); F[s].sexo = 3; errs.push({i: s, c: 'sexo', k: 'codigo'}); F[h].hb = redondea(F[h].hb * 10, 0); errs.push({i: h, c: 'hb', k: 'unidad'});
  F[f].alta = Math.max(1, F[f].ingreso - 1); errs.push({i: f, c: 'alta', k: 'fecha'}); const dd = Math.max(1, d); F[dd].id = F[dd - 1].id; errs.push({i: dd, c: 'id', k: 'duplicado'});
  return {F, errs};
}

/* ── 13. Examen con las reglas de la guía: +1 acierto, −penal fallo, 0 en blanco; nota sobre 10 (mínimo 0) ── */
function notaExamen(oks, penal = 0.25) {                  // oks: true, false o null (en blanco)
  const bien = oks.filter(x => x === true).length, mal = oks.filter(x => x === false).length, puntos = bien - penal * mal;
  return {bien, mal, blanco: oks.length - bien - mal, puntos, nota: oks.length ? Math.max(0, puntos / oks.length * 10) : 0};
}

/* ── 14. Puntuación de los retos ──
   V/F: +1 acierto, −1 error, 0 sin responder. Opción múltiple con n opciones: +1, −1/(n−1), 0 (como los exámenes de opción múltiple con penalización).
   Emparejar: +1 / 0. «num» (respuesta numérica con tolerancia): +1 / 0. «pos»: +1 / 0. */
const nOpc = item => Array.isArray(item.opc) ? item.opc.length : item.opc && item.opc.es ? item.opc.es.length : 0;
function numOk(item, resp) {
  const v = typeof resp === 'number' ? resp : parseFloat(String(resp).replace(',', '.'));
  if (!isFinite(v)) return false;
  const tol = item.tolAbs !== undefined ? item.tolAbs : Math.abs(item.ok) * (item.tolRel !== undefined ? item.tolRel : 0.05);
  return Math.abs(v - item.ok) <= tol + 1e-9;
}
function puntuaItem(item, resp) {
  if (resp === null || resp === undefined || resp === '') return 0;
  if (item.tipo === 'vf') return resp === item.ok ? 1 : -1;
  if (item.tipo === 'om') return resp === item.ok ? 1 : -1 / (nOpc(item) - 1);
  if (item.tipo === 'emp') { const tot = item.pares.length, bien = item.pares.filter((p, i) => resp[i] === i).length; return bien === tot ? 1 : 0; }
  if (item.tipo === 'comp' || item.tipo === 'pos') return resp === item.ok ? 1 : 0;
  if (item.tipo === 'num') return numOk(item, resp) ? 1 : 0;
  return 0;
}
const esCorrecta = (item, resp) => puntuaItem(item, resp) === 1;

/* ── 15. Modelo de dominio por tema: BKT simplificado con olvido ──
   p = probabilidad de dominio. Acierto/fallo actualizan con deslizamiento (S) y adivinanza (G) del tipo de ítem; luego aprendizaje (T).
   Olvido: con el paso de los días p decae hacia el valor inicial (semivida de 14 días). */
const BKT = {p0: 0.2, T: 0.15, S: 0.1, semivida: 14};
const adivina = item => item.tipo === 'vf' ? 0.5 : item.tipo === 'om' ? 1 / nOpc(item) : item.tipo === 'pos' ? 1 / 8 : item.tipo === 'num' ? 0.02 : 0.1;
function bkt(p, ok, G) {
  const S = BKT.S, post = ok ? p * (1 - S) / (p * (1 - S) + (1 - p) * G) : p * S / (p * S + (1 - p) * (1 - G));
  return clamp(post + (1 - post) * BKT.T, 0.01, 0.99);
}
function conOlvido(p, dias) { if (!(dias > 0)) return p; const f = 0.5 ** (dias / BKT.semivida); return BKT.p0 + (p - BKT.p0) * f; }
/* dominio actual de cada tema a partir del historial de respuestas [{tema, ok, G, ts}] (ordenado por ts) */
function dominios(hist, temas, ahora = Date.now()) {
  const d = {}; temas.forEach(t => d[t] = {p: BKT.p0, n: 0, ultimo: 0});
  for (const h of hist) { const x = d[h.tema]; if (!x) continue; if (x.ultimo) x.p = conOlvido(x.p, (h.ts - x.ultimo) / 864e5); x.p = bkt(x.p, h.ok, h.G); x.n++; x.ultimo = h.ts; }
  for (const k in d) if (d[k].ultimo) d[k].p = conOlvido(d[k].p, (ahora - d[k].ultimo) / 864e5);
  return d;
}
/* siguiente misión: la del tema con menos dominio entre las no completadas; si todas están hechas, la de dominio más bajo (repaso espaciado).
   Devuelve el motivo para enseñárselo al estudiante. */
function siguienteMision(misiones, dom, hechas) {
  const pend = misiones.filter(m => !hechas.includes(m.id)), base = pend.length ? pend : misiones;
  const conP = base.map(m => ({m, p: Math.min(...m.temas.map(t => dom[t] ? dom[t].p : BKT.p0))})).sort((a, b) => a.p - b.p || misiones.indexOf(a.m) - misiones.indexOf(b.m));
  if (!conP.length) return null;
  return {id: conP[0].m.id, p: conP[0].p, motivo: pend.length ? 'pendiente_menor_dominio' : 'repaso_menor_dominio'};
}
/* reparto Leitner para el entrenador: caja 1..5, intervalos en días */
const LEITNER = [0, 1, 2, 4, 8, 16];
function cajaNueva(caja, ok) { return ok ? Math.min(5, (caja || 1) + 1) : 1; }
function tocaRepasar(c, ahora = Date.now()) { return !c || (ahora - c.ts) / 864e5 >= LEITNER[c.caja]; }

/* ── 16. Tutor: filtro de chivatazos. Se eliminan las frases que contengan la respuesta (término o cifra) ── */
const _n = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
function filtraChivatazo(texto, prohibidos = [], numeros = []) {
  const frases = String(texto || '').split(/(?<=[.!?¿¡\n])\s+/);
  let quitadas = 0;
  const ok = frases.filter(f => {
    const nf = _n(f);
    const malT = prohibidos.some(p => p && _n(p).length > 2 && nf.includes(_n(p)));
    const malN = numeros.some(x => { const v = Number(x); if (!isFinite(v) || v === 0) return false; return (f.match(/\d+(?:[.,]\d+)?/g) || []).some(m => Math.abs(parseFloat(m.replace(',', '.')) - v) / Math.abs(v) < 0.02); });
    const malO = /\b(opci[oó]n|option|op[cç][aã]o)\s*[a-e1-5]\b|\b(la|the|a)\s+respuesta\s+(correcta\s+)?es\b|\bthe\s+(correct\s+)?answer\s+is\b|\ba\s+resposta\s+(correta\s+)?[eé]\b/i.test(f);
    if (malT || malN || malO) { quitadas++; return false; } return true;
  });
  return {texto: ok.join(' ').trim(), quitadas};
}

/* ── 17. Ganancia de aprendizaje normalizada (Hake): g = (post − pre) / (máx − pre) ── */
function gananciaNorm(pre, post, max) { if (max - pre <= 0) return null; return redondea((post - pre) / (max - pre), 2); }

if (typeof module !== 'undefined') module.exports = {prng, clamp, redondea, lgamma, normCdf, normInv, tCdf, tInv, chi2Cdf, suma, media, varianza, dt, cuantil, mediana, normal, Z95, medidas, tablaDe, diagnostico, nProporcion, nDosProp, nDisenos, PREV_H, poblacion, extrae, proporcion, estudios, viaEtica, COLS, estudio, tabla22, estratos, sumaT, mhRR, mhOR, homogeneidad, indCondicional, lecturaEstratos, escenario, validos, frecuencias, percentil, explorar, cruzada, fisher2, COLS_S, baseSucia, notaExamen, nOpc, numOk, puntuaItem, esCorrecta, BKT, adivina, bkt, conOlvido, dominios, siguienteMision, LEITNER, cajaNueva, tocaRepasar, filtraChivatazo, gananciaNorm};
