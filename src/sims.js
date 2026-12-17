/* ══ umh617 · los ocho simuladores. Dibujos en SVG a mano; los números salen de src/nucleo.js ══ */
const SIM = {};
const CL = {rojo: '#BD2A34', rosa: '#E7A9AD', azul: '#1D6A9C', verde: '#2B7157', ambar: '#A66A00', gris: '#5F5759', tinta: '#1F1B1C', claro: '#E9E2E1', morado: '#6A4C93'};
const r1 = v => Math.round(v * 10) / 10;
const esc1 = (lo, hi, a, b) => v => a + (v - lo) / (hi - lo) * (b - a);
const dec = (v, d = 2) => isFinite(v) ? v.toLocaleString(locale(), {minimumFractionDigits: d, maximumFractionDigits: d}) : '∞';
const por = (v, d = 1) => dec(v * 100, d) + ' %';
const pval = p => p < 0.001 ? '< ' + dec(0.001, 3) : dec(p, 3);
const lectura = pares => `<div class="fa-read">${pares.map(([k, v]) => `<div><small>${esc(k)}</small><b>${v}</b></div>`).join('')}</div>`;
const sl = (id, k, v, min, max, step, lbl, unidad = '') => `<label>${esc(lbl)} <output id="o-${id}-${k}">${fmtN(v)} ${unidad}</output><input type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${v}" aria-label="${esc(lbl)}"></label>`;
const segB = (k, ops, val, et = '') => `<div class="seg" role="group"${et ? ` aria-label="${esc(et)}"` : ''}>${ops.map(([v, txt]) => `<button type="button" data-k="${k}" data-v="${v}" aria-pressed="${String(val) === String(v)}">${esc(txt)}</button>`).join('')}</div>`;
const svgT = (w, h, tit, dentro) => `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(tit)}"><title>${esc(tit)}</title>${dentro}</svg>`;
/* enlaza controles: los deslizadores repintan solo lo calculado; los botones, todo el simulador */
function enlaza(id, box, recalcula) {
  const Sm = lab(id).sim;
  box.querySelectorAll('input[type=range][data-k]').forEach(i => i.oninput = () => { Sm[i.dataset.k] = +i.value; recalcula(); experimento(id); });
  box.querySelectorAll('button[data-k][data-v]').forEach(b => b.onclick = () => { const {k, v} = b.dataset; Sm[k] = isNaN(+v) ? v : +v; experimento(id); pintaSim(id); const q = $('sim-' + id).querySelector(`[data-k="${k}"][data-v="${v}"]`); if (q) q.focus({preventScroll: true}); });
}
const salida = (id, k, v, u = '') => { const o = $('o-' + id + '-' + k); if (o) o.textContent = (typeof v === 'string' ? v : fmtN(v)) + (u ? ' ' + u : ''); };
const ini = (Sm, o) => { Object.keys(o).forEach(k => { if (Sm[k] === undefined) Sm[k] = o[k]; }); return Sm; };
const ctl = (txt, html) => `<div class="fa-linea"><span>${esc(txt)}</span>${html}</div>`;

/* 1 · taller de preguntas */
SIM.pregunta = {pinta(box) {
  const Sm = ini(lab('pregunta').sim, {P: 0, E: 0, C: 0, O: 0, T: 0}), B = LABS.pregunta, K = Object.keys(B.partes), op = k => B.partes[k].op[Sm[k]], tot = suma(K.map(k => op(k).q));
  box.innerHTML = `<h3>${ico('help')} ${esc(t('Taller de preguntas'))}</h3><p class="fa-frase" aria-live="polite">${esc(fillT(L(B.frase), K.map(k => op(k).txt)))}</p>
    <div class="fa-bar" style="--c:${tot === 10 ? CL.verde : CL.rojo}" role="img" aria-label="${esc(t('Precisión: {0} de 10', tot))}"><span style="width:${tot * 10}%"></span></div><p class="help">${esc(t('Precisión: {0} de 10', tot))}</p>
    ${K.map(k => `<div class="fa-parte q${op(k).q}"><label for="pq${k}">${esc(L(B.partes[k].n))}</label><select id="pq${k}" data-p="${k}">${B.partes[k].op.map((o, i) => `<option value="${i}" ${i === Sm[k] ? 'selected' : ''}>${esc(L(o.txt))}</option>`).join('')}</select><p>${esc(L(op(k).por))}</p></div>`).join('')}
    ${tot === 10 ? `<div class="fa-fb ok"><b>${esc(t('Ya se puede responder.'))}</b>${esc(L(B.h1))}<br>${esc(L(B.h0))}</div>` : `<p class="help">${esc(t('Cuando las cinco partes sean precisas, aparecerán las hipótesis.'))}</p>`}`;
  box.querySelectorAll('[data-p]').forEach(s => s.onchange = () => { Sm[s.dataset.p] = +s.value; experimento('pregunta'); pintaSim('pregunta'); $('pq' + s.dataset.p).focus(); });
}};

/* 2 · cuánta gente necesita cada diseño */
const R0S = [0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2];
SIM.diseno = {pinta(box) {
  const Sm = ini(lab('diseno').sim, {r: 6, rr: 2, px: 30}), B = LABS.diseno;
  box.innerHTML = `<h3>${ico('route')} ${esc(t('¿Cuánta gente haría falta?'))}</h3><div class="fa-ctl">${sl('diseno', 'r', Sm.r, 0, 7, 1, t('Frecuencia del desenlace sin la exposición'))}${sl('diseno', 'rr', Sm.rr, 1.2, 4, 0.1, t('Efecto que buscas (RR)'))}${sl('diseno', 'px', Sm.px, 5, 60, 5, t('Personas expuestas'), '%')}</div><div id="dOut"></div>
    <div class="fa-tw"><table><thead><tr><th>${esc(t('Diseño'))}</th><th>${esc(t('Dirección'))}</th><th>${esc(t('Qué mide'))}</th><th>${esc(t('Punto débil'))}</th></tr></thead><tbody>${Object.keys(B.ficha).map(k => `<tr><th scope="row">${esc(L(B.tipos[k]))}</th>${['dir', 'med', 'deb'].map(c => `<td>${esc(L(B.ficha[k][c]))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const calc = () => {
    const r0 = R0S[Sm.r], R = nDisenos({r0, rr: Sm.rr, px: Sm.px / 100}), F = [['cc', R.casos, CL.rojo], ['eca', R.ensayo, CL.azul], ['coh', R.cohorte, CL.verde]], mx = Math.max(...F.map(f => f[1]));
    salida('diseno', 'r', t('1 de cada {0}', nf(1 / r0))); salida('diseno', 'rr', Sm.rr); salida('diseno', 'px', Sm.px, '%');
    $('dOut').innerHTML = `<div class="fa-barras">${F.map(([k, n, c]) => `<div><span>${esc(L(B.tipos[k]))}</span><div class="fa-bar" style="--c:${c}"><span style="width:${Math.max(0.6, n / mx * 100)}%"></span></div><b>${nf(n)}</b></div>`).join('')}</div>
      <p class="help">${esc(t('Personas en total para detectar ese efecto con una potencia del 80 % y un nivel de significación del 5 %, sin contar pérdidas. El ensayo tiene dos grupos iguales, y los casos y controles, un control por caso.'))} ${esc(r0 <= 0.01 ? t('El desenlace es raro: partir de los casos ahorra mucho seguimiento.') : t('El desenlace es frecuente: la ventaja de los casos y controles se reduce.'))}</p>`;
  };
  enlaza('diseno', box, calc); calc();
}};

/* 3 · qué trámites pide cada estudio */
SIM.etica = {pinta(box) {
  const Sm = ini(lab('etica').sim, {tipo: 'historias', datos: 'identificados', capaz: 1}), B = LABS.etica, V = viaEtica({...Sm, capaz: !!Sm.capaz});
  box.innerHTML = `<h3>${ico('scale')} ${esc(t('¿Qué necesita tu estudio?'))}</h3><p class="fa-sub">${esc(t('Tipo de estudio'))}</p>${segB('tipo', Object.keys(B.tipos).map(k => [k, L(B.tipos[k])]), Sm.tipo, t('Tipo de estudio'))}
    ${Sm.tipo === 'historias' ? `<p class="fa-sub">${esc(t('Cómo te llegan los datos'))}</p>${segB('datos', Object.keys(B.datos).map(k => [k, L(B.datos[k])]), Sm.datos, t('Cómo te llegan los datos'))}` : ''}
    <p class="fa-sub">${esc(t('¿Pueden consentir por sí mismos?'))}</p>${segB('capaz', [[1, t('Sí')], [0, t('No')]], Sm.capaz, t('¿Pueden consentir por sí mismos?'))}
    <div class="fa-via" aria-live="polite"><ol>${V.req.map(q => `<li><span>${esc(L(B.req[q]))}</span></li>`).join('')}</ol><p class="fa-via-fin"><b>${esc(L(B.normas[V.norma]))}</b></p></div>
    <p class="help">${esc(t('Esquema docente con la normativa española consultada en diciembre de 2026. Cada comité puede pedir más documentos: confirma los requisitos con el de tu centro.'))}</p>`;
  enlaza('etica', box, () => {});
}};

/* 4 · muestreo de 200 pacientes en cuatro hospitales */
SIM.muestra = {pinta(box) {
  const Sm = ini(lab('muestra').sim, {met: 'conveniencia', n: 40, sd: 1, hist: []}), B = LABS.muestra, P = poblacion(), real = proporcion(P, P.map((_, i) => i));
  box.innerHTML = `<h3>${ico('users')} ${esc(t('200 pacientes en cuatro hospitales'))}</h3>${segB('met', Object.keys(B.met).map(k => [k, L(B.met[k])]), Sm.met, t('Tipo de muestreo'))}
    <div class="fa-ctl">${sl('muestra', 'n', Sm.n, 20, 100, 20, t('Tamaño de la muestra'))}</div><div class="actions"><button class="btn btn-primary btn-sm" type="button" id="mSaca">${esc(t('Sacar otra muestra'))}</button><button class="btn btn-ghost btn-sm" type="button" id="m20">${esc(t('Sacar 20 muestras'))}</button><button class="btn btn-ghost btn-sm" type="button" id="mLimpia">${esc(t('Borrar el historial'))}</button></div><div id="mOut" aria-live="polite"></div>`;
  const una = sd => extrae(P, Sm.met, Sm.n, prng(hashStr(S.pid + '|mu|' + sd)));
  const calc = () => {
    salida('muestra', 'n', Sm.n); const sel = new Set(una(Sm.sd)), e = proporcion(P, [...sel]); let g = '';
    P.forEach((p, i) => { const c = i % 50, x = 14 + p.h * 148 + (c % 10) * 13, y = 34 + Math.floor(c / 10) * 13; g += `<circle cx="${x}" cy="${y}" r="5" fill="${p.an ? CL.rojo : '#C9C0BF'}" opacity="${sel.has(i) ? 1 : 0.25}" ${sel.has(i) ? `stroke="${CL.tinta}" stroke-width="1.6"` : ''}/>`; });
    for (let h = 0; h < 4; h++) g += `<text x="${8 + h * 148}" y="18" font-size="13" font-weight="700" fill="${CL.tinta}">${esc(t('Hospital {0}', 'ABCD'[h]))}</text>`;
    const x = esc1(0, 0.8, 20, 580), K = {conveniencia: CL.rojo, simple: CL.azul, sistematico: CL.ambar, estratificado: CL.verde}, M = Object.keys(K), H = Sm.hist;
    const tira = M.map((m, j) => { const v = H.filter(z => z[0] === m); return `<text x="20" y="${18 + j * 30}" font-size="12" font-weight="700" fill="${CL.tinta}">${esc(L(B.met[m]))}</text>` + v.map(z => `<circle cx="${r1(x(z[1]))}" cy="${26 + j * 30}" r="4.5" fill="${K[m]}" opacity=".6"/>`).join(''); }).join('');
    $('mOut').innerHTML = svgT(600, 104, t('Muestra de {0} pacientes: {1} con anemia', sel.size, por(e)), g) + `<div class="fa-leyenda"><span><i style="background:${CL.rojo}"></i>${esc(t('Con anemia'))}</span><span><i style="background:#C9C0BF"></i>${esc(t('Sin anemia'))}</span><span>${esc(t('Con borde: en la muestra'))}</span></div>
      ${lectura([[t('En tu muestra'), por(e)], [t('En toda la población'), por(real)], [t('Diferencia'), dec((e - real) * 100, 1) + ' ' + t('puntos')]])}
      <p class="fa-sub">${esc(t('Tus muestras anteriores ({0})', H.length))}</p>${svgT(600, 146, t('Anemia estimada en cada muestra, por tipo de muestreo'), `<line x1="${r1(x(real))}" y1="4" x2="${r1(x(real))}" y2="122" stroke="${CL.tinta}" stroke-dasharray="4 3"/>${tira}<line x1="20" y1="124" x2="580" y2="124" stroke="${CL.gris}"/>${[0, 0.2, 0.4, 0.6, 0.8].map(v => `<text x="${x(v)}" y="140" font-size="11.5" text-anchor="middle" fill="${CL.gris}">${Math.round(v * 100)} %</text>`).join('')}`)}
      <p class="help">${esc(Sm.met === 'conveniencia' ? t('De conveniencia: coges a quien tienes a mano, empezando por el hospital D, donde trabajas. Repetir no lo arregla: todas las muestras se desvían hacia el mismo lado.') : t('Al azar, unas muestras quedan por encima y otras por debajo, pero se reparten alrededor del valor real (línea discontinua).'))}</p>`;
  };
  const saca = n => { for (let i = 0; i < n; i++) { Sm.sd++; Sm.hist.push([Sm.met, proporcion(P, una(Sm.sd))]); } if (Sm.hist.length > 240) Sm.hist.splice(0, Sm.hist.length - 240); experimento('muestra'); calc(); };
  enlaza('muestra', box, calc); $('mSaca').onclick = () => saca(1); $('m20').onclick = () => saca(20); $('mLimpia').onclick = () => { Sm.hist = []; guarda(); calc(); }; calc();
}};

/* 5 · cuarenta estudios: azar y sesgo */
SIM.errores = {pinta(box) {
  const Sm = ini(lab('errores').sim, {n: 60, b: 0, sd: 1});
  box.innerHTML = `<h3>${ico('target')} ${esc(t('El mismo estudio, cuarenta veces'))}</h3><div class="fa-ctl">${sl('errores', 'n', Sm.n, 20, 1000, 20, t('Pacientes en cada estudio'))}${sl('errores', 'b', Sm.b, -15, 15, 1, t('Sesgo'), t('puntos'))}</div><div class="actions"><button class="btn btn-ghost btn-sm" type="button" id="b-errores">${ico('refresh')}${esc(t('Repetir los cuarenta'))}</button></div><div id="eOut"></div>`;
  const calc = () => {
    salida('errores', 'n', Sm.n); salida('errores', 'b', Sm.b, t('puntos'));
    const E = estudios(hashStr('err|' + Sm.sd), {n: Sm.n, sesgo: Sm.b / 100}), x = esc1(0, 0.7, 14, 586), cub = E.filter(e => e.cubre).length, anc = media(E.map(e => e.hi - e.lo)) * 100, ver = v => r1(x(clamp(v, 0, 0.7)));
    $('eOut').innerHTML = svgT(600, 262, t('{0} de 40 intervalos contienen el valor real', cub), E.map((e, i) => `<line x1="${ver(e.lo)}" x2="${ver(e.hi)}" y1="${8 + i * 5.7}" y2="${8 + i * 5.7}" stroke="${e.cubre ? CL.azul : CL.rojo}" stroke-width="2.6"/><circle cx="${ver(e.e)}" cy="${8 + i * 5.7}" r="2.6" fill="${CL.tinta}"/>`).join('') + `<line x1="${ver(0.3)}" x2="${ver(0.3)}" y1="2" y2="238" stroke="${CL.verde}" stroke-width="3"/>${[0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7].map(v => `<text x="${ver(v)}" y="256" font-size="11.5" text-anchor="middle" fill="${CL.gris}">${Math.round(v * 100)} %</text>`).join('')}`)
      + `<div class="fa-leyenda"><span><i style="background:${CL.verde}"></i>${esc(t('Valor real: 30 %'))}</span><span><i style="background:${CL.azul}"></i>${esc(t('Intervalo que lo contiene'))}</span><span><i style="background:${CL.rojo}"></i>${esc(t('Intervalo que falla'))}</span></div>
      ${lectura([[t('Contienen el valor real'), cub + '/40'], [t('Anchura media'), dec(anc, 1) + ' ' + t('puntos')], [t('Media de los estudios'), por(media(E.map(e => e.e)))]])}
      <p class="help">${esc(Sm.b === 0 ? t('Sin sesgo, unos 38 de cada 40 intervalos del 95 % contienen el valor real, sea cual sea el tamaño. Con más pacientes se estrechan.') : t('Con sesgo, más pacientes estrechan el intervalo alrededor de un valor equivocado: cada vez aciertan menos.'))}</p>`;
  };
  enlaza('errores', box, calc); $('b-errores').onclick = () => { Sm.sd++; experimento('errores'); calc(); }; calc();
}};

/* 6 · cinco errores en la base de datos */
SIM.variables = {pinta(box) {
  const Sm = ini(lab('variables').sim, {sd: 1, vis: [], mal: 0}), B = LABS.variables, {F, errs} = baseSucia(hashStr(S.pid + '|sucia|' + Sm.sd)), dup = errs.find(e => e.k === 'duplicado'), fec = errs.find(e => e.k === 'fecha');
  /* el número repetido vale en cualquiera de las dos filas, y las fechas, en cualquiera de las dos celdas */
  const err = (i, c) => errs.find(e => e.i === i && e.c === c) || (c === 'id' && F[i].id === F[dup.i].id ? dup : null) || (c === 'ingreso' && i === fec.i ? fec : null), hall = errs.filter(e => Sm.vis.includes(e.k)), fin = hall.length === 5;
  box.innerHTML = `<h3>${ico('search')} ${esc(t('Encuentra los cinco errores'))}</h3><p class="help" style="margin-top:0">${esc(t('Sexo: 1 = hombre, 2 = mujer. ASA: de 1 a 5. Los días se cuentan desde el inicio del mes.'))}</p>
    <div class="fa-tw"><table class="fa-base"><thead><tr>${COLS_S.map(c => `<th scope="col">${esc(L(B.colN[c]))}</th>`).join('')}</tr></thead><tbody>${F.map((f, i) => `<tr>${COLS_S.map(c => { const e = err(i, c), ok = e && Sm.vis.includes(e.k); return `<td><button type="button" data-i="${i}" data-c="${c}" class="${ok ? 'fa-hall' : ''}" aria-pressed="${!!ok}" aria-label="${esc(t('Fila {0}, {1}: {2}', i + 1, L(B.colN[c]), c === 'hb' ? dec(f[c], 1) : f[c]))}">${c === 'hb' ? dec(f[c], 1) : f[c]}</button></td>`; }).join('')}</tr>`).join('')}</tbody></table></div>
    <div id="vOut" aria-live="polite">${lectura([[t('Encontrados'), hall.length + '/5'], [t('Celdas correctas señaladas'), Sm.mal]])}${hall.length ? `<ul class="fa-hallados">${hall.map(e => `<li>✓ ${esc(L(B.err[e.k]))}</li>`).join('')}</ul>` : ''}${fin ? `<p class="fa-pista"><b>${esc(t('Los cinco, encontrados.'))}</b> ${esc(t('Tres se evitan con límites y listas de códigos en cada campo; las fechas y el número repetido necesitan comparar campos o filas.'))}</p>` : ''}</div>
    <div class="actions"><button class="btn btn-ghost btn-sm" type="button" id="vNew">${ico('refresh')}${esc(t('Otra base'))}</button></div>`;
  box.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { const i = +b.dataset.i, c = b.dataset.c, e = err(i, c); if (e && !Sm.vis.includes(e.k)) Sm.vis.push(e.k); else if (!e) { Sm.mal++; toast(t('Ese valor es posible. Compáralo con el resto de la fila.')); } experimento('variables'); pintaSim('variables'); const q = $('sim-variables').querySelector(`[data-i="${i}"][data-c="${c}"]`); if (q) q.focus({preventScroll: true}); });
  $('vNew').onclick = () => { Sm.sd++; Sm.vis = []; Sm.mal = 0; guarda(); pintaSim('variables'); $('vNew').focus(); };
}};

/* 7 · medidas de riesgo y prueba diagnóstica */
SIM.medir = {pinta(box) {
  const Sm = ini(lab('medir').sim, {modo: 'riesgo', r0: 10, rr: 2, px: 30, prev: 20, se: 90, es: 90}), T = LABS.medir.tab, diag = Sm.modo === 'diag';
  box.innerHTML = `<h3>${ico('chart')} ${esc(t('Mil personas'))}</h3>${segB('modo', [['riesgo', t('Riesgo y asociación')], ['diag', t('Prueba diagnóstica')]], Sm.modo, t('Qué quieres medir'))}
    <div class="fa-ctl">${diag ? sl('medir', 'prev', Sm.prev, 1, 60, 1, t('Personas enfermas'), '%') + sl('medir', 'se', Sm.se, 50, 99, 1, t('Sensibilidad'), '%') + sl('medir', 'es', Sm.es, 50, 99, 1, t('Especificidad'), '%') : sl('medir', 'r0', Sm.r0, 1, 45, 1, t('Riesgo sin la exposición'), '%') + sl('medir', 'rr', Sm.rr, 1, 2.2, 0.1, t('Riesgo relativo real')) + sl('medir', 'px', Sm.px, 10, 60, 5, t('Personas expuestas'), '%')}</div><div id="meOut"></div>`;
  const calc = () => {
    const tab = (cab, filas) => `<div class="fa-tw"><table class="fa-2x2"><thead><tr>${cab.map(x => `<th scope="col">${esc(x)}</th>`).join('')}</tr></thead><tbody>${filas.map(f => `<tr><th scope="row">${esc(f[0])}</th>${f.slice(1).map(v => `<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    if (diag) {
      ['prev', 'se', 'es'].forEach(k => salida('medir', k, Sm[k], '%')); const D = diagnostico({prev: Sm.prev / 100, sens: Sm.se / 100, esp: Sm.es / 100}), g = [[D.vp, CL.rojo], [D.fn, CL.rosa], [D.fp, CL.ambar], [D.vn, '#D9D2D1']].map(([n, c]) => [Math.round(n / 5), c]), q = []; g.forEach(([n, c]) => { for (let i = 0; i < n; i++) q.push(c); });
      $('meOut').innerHTML = svgT(600, 78, t('De 1000 personas, {0} dan positivo y {1} de ellas están enfermas', fmtN(redondea(D.vp + D.fp, 0)), fmtN(redondea(D.vp, 0))), q.slice(0, 200).map((c, i) => `<rect x="${(i % 50) * 12}" y="${4 + Math.floor(i / 50) * 18}" width="10" height="15" rx="2" fill="${c}"/>`).join(''))
        + `<div class="fa-leyenda"><span><i style="background:${CL.rojo}"></i>${esc(t('Enfermo y positivo'))}</span><span><i style="background:${CL.rosa}"></i>${esc(t('Enfermo y negativo'))}</span><span><i style="background:${CL.ambar}"></i>${esc(t('Sano y positivo'))}</span><span><i style="background:#D9D2D1"></i>${esc(t('Sano y negativo'))}</span><span>${esc(t('Cada rectángulo: 5 personas'))}</span></div>`
        + tab([L(T.g), L(T.enf), L(T.sano)], [[L(T.pos), nf(D.vp), nf(D.fp)], [L(T.neg), nf(D.fn), nf(D.vn)]])
        + lectura([[t('Valor predictivo positivo'), por(D.vpp)], [t('Valor predictivo negativo'), por(D.vpn)], [t('Cociente de probabilidad +'), dec(D.cpPos, 1)], [t('Cociente de probabilidad −'), dec(D.cpNeg, 2)]])
        + `<p class="help">${esc(t('Baja las personas enfermas sin tocar la prueba: los valores predictivos cambian; la sensibilidad, la especificidad y los cocientes, no.'))}</p>`; return;
    }
    salida('medir', 'r0', Sm.r0, '%'); salida('medir', 'rr', Sm.rr); salida('medir', 'px', Sm.px, '%');
    const R = tablaDe({N: 10000, px: Sm.px / 100, r1: Sm.r0 / 100 * Sm.rr, r0: Sm.r0 / 100}), M = medidas(R), ig = Math.abs(M.dr) < 1e-9, k = v => nf(v / 10), bar = (n, v, c) => `<div><span>${esc(n)}</span><div class="fa-bar" style="--c:${c}"><span style="width:${v * 100}%"></span></div><b>${por(v)}</b></div>`;
    $('meOut').innerHTML = `<div class="fa-barras">${bar(L(T.exp), M.r1, CL.rojo)}${bar(L(T.no), M.r0, CL.gris)}</div>` + tab([L(T.g), L(T.inf), L(T.sin)], [[L(T.exp), k(R.a), k(R.b)], [L(T.no), k(R.c), k(R.d)]])
      + lectura([[t('Riesgo relativo'), dec(M.rr)], ['Odds ratio', dec(M.or)], [t('Diferencia de riesgos'), dec(M.dr * 100, 1) + ' ' + t('puntos')], [t('Expuestos por cada caso de más (NNE)'), ig ? '∞' : nf(M.nn)], [t('Fracción atribuible en expuestos'), por(M.fae)], [t('Fracción atribuible en la población'), por(M.fap)]])
      + `<p class="help">${esc(Sm.r0 >= 20 && M.or / M.rr > 1.15 ? t('El desenlace es frecuente: la odds ratio se aleja del riesgo relativo y exagera el efecto si se lee como un riesgo.') : t('El desenlace es poco frecuente: la odds ratio y el riesgo relativo casi coinciden.'))} ${esc(t('Las fracciones atribuibles solo tienen sentido si la exposición es la causa.'))}</p>`;
  };
  enlaza('medir', box, calc); calc();
}};

/* 8 · del crudo al estratificado */
SIM.estrato = {pinta(box) {
  const Sm = ini(lab('estrato').sim, {a: 1.3, b: 1.3, z1: 60, z0: 25, rz: 3});
  box.innerHTML = `<h3>${ico('layers')} ${esc(t('La anemia, el ASA y la infección'))}</h3><div class="fa-ctl">${sl('estrato', 'a', Sm.a, 0.5, 3, 0.1, t('RR real con ASA 1-2'))}${sl('estrato', 'b', Sm.b, 0.5, 3, 0.1, t('RR real con ASA 3-4'))}${sl('estrato', 'z1', Sm.z1, 10, 90, 5, t('ASA 3-4 entre los que tienen anemia'), '%')}${sl('estrato', 'z0', Sm.z0, 10, 90, 5, t('ASA 3-4 entre los que no la tienen'), '%')}${sl('estrato', 'rz', Sm.rz, 1, 4, 0.5, t('Cuánto aumenta el riesgo el ASA 3-4'), '×')}</div><div id="esOut"></div>`;
  const calc = () => {
    salida('estrato', 'a', Sm.a); salida('estrato', 'b', Sm.b); salida('estrato', 'z1', Sm.z1, '%'); salida('estrato', 'z0', Sm.z0, '%'); salida('estrato', 'rz', Sm.rz, '×');
    const R = escenario({rr1: Sm.a, rr2: Sm.b, pz1: Sm.z1 / 100, pz0: Sm.z0 / 100, rz: Sm.rz, r0: 0.07}), lx = v => 190 + (Math.log(clamp(v, 0.4, 6)) - Math.log(0.4)) / Math.log(15) * 340, C = LABS.estrato.lect;
    const F = [[t('Bruto'), R.crudo, CL.rojo], ['ASA 1-2', R.porEstrato[0], CL.gris], ['ASA 3-4', R.porEstrato[1], CL.gris], [t('Ajustado (Mantel-Haenszel)'), R.ajustado, CL.verde]], k = R.interaccion ? 'inter' : R.confusion ? 'conf' : 'nada';
    $('esOut').innerHTML = svgT(600, 172, t('RR bruto {0}; ajustado {1}', dec(R.crudo), dec(R.ajustado)), `<line x1="${r1(lx(1))}" x2="${r1(lx(1))}" y1="4" y2="142" stroke="${CL.tinta}" stroke-dasharray="4 3"/>` + F.map(([n, v, c], i) => `<text x="0" y="${25 + i * 35}" font-size="13" font-weight="700" fill="${CL.tinta}">${esc(n)}</text><line x1="${r1(lx(1))}" x2="${r1(lx(v))}" y1="${21 + i * 35}" y2="${21 + i * 35}" stroke="${c}" stroke-width="5" opacity=".45"/><circle cx="${r1(lx(v))}" cy="${21 + i * 35}" r="8" fill="${c}"/><text x="596" y="${26 + i * 35}" font-size="14" font-weight="700" text-anchor="end" fill="${CL.tinta}">${dec(v)}</text>`).join('') + [0.5, 1, 2, 4].map(v => `<text x="${r1(lx(v))}" y="162" font-size="11.5" text-anchor="middle" fill="${CL.gris}">${fmtN(v)}</text>`).join(''))
      + lectura([[t('Cambio del bruto respecto al ajustado'), dec(R.cambio, 0) + ' %'], [t('Razón entre los RR de los estratos'), dec(R.razon)]])
      + `<p class="fa-pista" aria-live="polite"><b>${esc(L(C[k]))}.</b> ${esc(R.interaccion && R.confusion ? t('Además hay confusión, pero lo primero es enseñar los dos estratos.') : '')}</p><p class="help">${esc(t('Reglas orientativas de la app: confusión si el bruto cambia un 10 % o más; modificación del efecto si un estrato tiene un RR 1,5 veces mayor que el otro. En un estudio real se mira también la incertidumbre (prueba de homogeneidad) y lo que se sabe de la enfermedad.'))}</p>`;
  };
  enlaza('estrato', box, calc); calc();
}};
