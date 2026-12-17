"""Prueba de la interfaz de umh617 con Chromium, IA simulada y Pyodide local:
AXE=/ruta/axe.min.js PYODIDE=/ruta/node_modules/pyodide python3 tests/smoke_test.py [carpeta_capturas]"""
import asyncio, json, os, pathlib, sys, zipfile
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from forja_test import Harness
ROOT = pathlib.Path(__file__).resolve().parent.parent; CAP = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
AXE = pathlib.Path(os.environ.get('AXE', '/tmp/ax/node_modules/axe-core/axe.min.js')); PYO = pathlib.Path(os.environ.get('PYODIDE', '/tmp/py/node_modules/pyodide')); LABS = ['pregunta', 'diseno', 'etica', 'muestra', 'errores', 'variables', 'medir', 'estrato']; ok = True
def check(n, c, x=''):
    global ok; ok &= bool(c); print('✓' if c else '✕', n, x if not c else '')
FUGA = ''
EXPL = {'pregunta': 'La población y el desenlace tienen que estar definidos con un plazo y una comparación, para que otra persona pueda medir lo mismo.', 'diseno': 'Haría una cohorte con seguimiento en el tiempo, porque la infección es frecuente; obtendría el riesgo relativo y su punto débil sería la confusión.', 'etica': 'El comité revisa todo; con datos seudonimizados y separación técnica la ley no exige el consentimiento.', 'muestra': 'La muestra al azar representa a la población; aumentar el tamaño no corrige el sesgo de conveniencia.', 'errores': 'El error aleatorio baja con más tamaño y el intervalo se estrecha; el sistemático o sesgo no cambia.', 'variables': 'Pondría límites de rango, códigos definidos y una comprobación de fechas, y lo probaría antes.', 'medir': 'Depende del riesgo de base: el riesgo relativo es igual pero la diferencia absoluta y el número necesario cambian.', 'estrato': 'La confusión viene de un tercer factor asociado a ambas y se da el valor ajustado; si el efecto es distinto en cada estrato se presentan por separado.'}
async def reply(prov, system, user, info): return ('t', 'Piensa en el desenlace. ' + FUGA + ' ¿De dónde partirías?')
async def axe(p, donde):
    await p.wait_for_timeout(500)
    if not AXE.exists(): return print('  (sin axe-core: accesibilidad no comprobada)')
    if not await p.evaluate("typeof axe!=='undefined'"): await p.evaluate(AXE.read_text())
    v = await p.evaluate("axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}).then(r=>r.violations.map(v=>v.id+': '+v.nodes.slice(0,3).map(n=>n.target.join(' ')+' '+(n.any[0]?.message||'')).join(' | ')))")
    check('accesibilidad AA: ' + donde, not v, '\n     ' + '\n     '.join(v))
async def rango(p, sel, v): await p.evaluate("([s,v])=>{const i=document.querySelector(s);i.value=v;i.dispatchEvent(new Event('input'))}", [sel, v])
async def main():
    global FUGA
    async with Harness(ROOT/'index.html', reply) as h:
        p = h.page; cap = lambda n: h.shot(str(CAP/(n + '.png'))) if CAP else asyncio.sleep(0)
        if CAP: CAP.mkdir(parents=True, exist_ok=True)
        async def pyo(r):
            f = PYO/r.request.url.split('?')[0].rsplit('/', 1)[1]; h.pyodide = True
            await (r.fulfill(path=str(f), headers={'access-control-allow-origin': '*', 'content-type': {'.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json'}.get(f.suffix, 'application/octet-stream')}) if f.exists() else r.fulfill(status=404, body=''))
        h.pyodide = False; await h.ctx.route('https://cdn.jsdelivr.net/pyodide/**', pyo)
        check('CSP bloquea otros orígenes', await h.csp_bloquea()); check('español por defecto', await p.evaluate('LANG') == 'es'); f = await h.faltan_traducciones(); check('no faltan traducciones', f == [], str(f))
        check('figuran los diez autores', await p.locator('.fa-autor .fa-orcid').count() == 10); await cap('inicio'); await axe(p, 'inicio')
        await h.ctx.set_offline(True)                                   # todo lo que sigue, sin red
        for i, l in enumerate(LABS):
            await p.evaluate(f"go(hubDe('{l}'))"); check(f'{l}: simulador bloqueado hasta predecir', await p.locator(f'#sim-{l} .fa-velo').count() == 1)
            await p.locator(f'#reto-{l} [data-r]').first.click(); await p.click(f'#reto-{l} [data-conf="2"]'); await p.click(f'#reto-{l} [data-act=predice]')
            S = f'#sim-{l} '; tx = lambda: p.inner_text(S)
            if l == 'pregunta':
                for k in 'PECOT': await p.select_option('#pq' + k, '2')
                check('pregunta: con todo preciso aparecen las hipótesis', 'Hipótesis nula' in await tx())
            elif l == 'diseno': await rango(p, S + '[data-k=r]', 1); check('diseño: 280 y 26 360 personas con un desenlace de 2 por mil', '280' in await tx() and '26.360' in (await tx()).replace('\u00a0', '.'), await tx())
            elif l == 'etica': await p.click(S + '[data-v=seudo]'); check('ética: seudonimizados sin consentimiento', 'sin pedir consentimiento' in await tx()); await p.click(S + '[data-v=ensayo]'); check('ética: ensayo con AEMPS', 'AEMPS' in await tx())
            elif l == 'muestra':
                await p.click('#m20'); a = await p.evaluate("media(lab('muestra').sim.hist.map(x=>x[1]))"); await p.click(S + '[data-v=simple]'); await p.click('#m20'); b = await p.evaluate("media(lab('muestra').sim.hist.filter(x=>x[0]==='simple').map(x=>x[1]))"); check('muestreo: conveniencia se desvía y al azar no', a > 0.5 and abs(b - 0.33) < 0.06, f'{a} {b}')
            elif l == 'errores': await rango(p, S + '[data-k=b]', 10); await rango(p, S + '[data-k=n]', 1000); check('errores: con sesgo y 1000 pacientes falla casi siempre', int((await p.inner_text('#eOut .fa-read b >> nth=0')).split('/')[0]) < 4)
            elif l == 'variables':
                await p.evaluate("baseSucia(hashStr(S.pid+'|sucia|1')).errs.forEach(e=>document.querySelector(`#sim-variables [data-i=\"${e.i}\"][data-c=\"${e.c}\"]`).click())"); check('variables: cinco errores encontrados', '5/5' in await tx())
            elif l == 'medir': await axe(p, 'medir, riesgo'); await cap('lab7_medir_riesgo'); await p.click(S + '[data-v=diag]'); await rango(p, S + '[data-k=prev]', 1); check('medir: VPP del 8,3 % con prevalencia del 1 %', '8,3' in await tx(), await tx())
            elif l == 'estrato': check('estrato: confusión al empezar', 'Confusión' in await p.inner_text('#esOut .fa-pista')); await rango(p, S + '[data-k=b]', 3); check('estrato: modificación del efecto', 'Modificación' in await p.inner_text('#esOut .fa-pista'))
            await cap(f'lab{i+1}_{l}'); await axe(p, l + ' (simulador)')
            await p.click(f'#reto-{l} [data-act=comprobado]'); await p.fill(f'#expl-{l}', EXPL[l]); await p.click(f'#reto-{l} [data-act=guardaExpl]')
            n = await p.locator(f'#exc-{l} .fa-chip.ok').count(); check(f'{l}: detecta los conceptos de una buena explicación', n >= 3, str(n)); await p.click(f'#reto-{l} [data-act=aPractica]')
            for k in range(6):
                tipo, sol = await p.evaluate(f"[lab('{l}').cur.reto.tipo, lab('{l}').cur.reto.ok]")
                if tipo == 'num': await p.fill(f'#num-{l}', str(sol).replace('.', ','))
                else: await p.click(f'#reto-{l} [data-r="{str(sol).lower()}"]')
                await p.click(f'#reto-{l} [data-act=responde]')
                if not await p.locator(f'#reto-{l} .fa-fb.ok').count(): check(f'{l}: reto {k} aceptado', False)
                if k < 5: await p.click(f'#reto-{l} [data-act=siguiente]')
            await axe(p, l + ' (práctica)')
        check('48 retos acertados y laboratorios completados', await p.evaluate('hechas().length') == 8)
        # práctica de datos, sin red
        await p.evaluate('go(HDAT)'); await cap('datos_frec'); await axe(p, 'práctica: frecuencias'); await p.select_option('#pdProc', 'expl'); await axe(p, 'práctica: explorar'); await cap('datos_expl')
        await p.select_option('#pdProc', 'cruz'); await p.select_option('#pdX', 'anemia'); await p.select_option('#pdY', 'ish'); o = await p.inner_text('#pdOut'); rr = await p.evaluate("dec(medidas(tabla22(base(),'anemia','ish')).rr,3)"); check('tablas cruzadas: el RR está en la tabla de riesgo', rr in o and 'Pearson' in o); await cap('datos_cruz'); await axe(p, 'práctica: tablas cruzadas')
        await p.click('#pdPrep summary'); await p.select_option('#pdRv', 'edad'); await p.select_option('#pdX', 'grupo'); check('recodificar crea la variable nueva', 'RECODE edad (70 THRU HIGHEST=1)' in await p.inner_text('#pdCode')); await p.select_option('#pdFv', 'asa34'); check('el filtro sale en la sintaxis y en el aviso', 'FILTER BY filtro' in await p.inner_text('#pdCode') and 'Filtro activo' in await p.inner_text('#pdBox'))
        await p.select_option('#pdFv', ''); await p.select_option('#pdProc', 'estr'); await p.select_option('#pdX', 'anemia'); await p.select_option('#pdZ', 'asa34'); await p.click('[data-ver=py]'); check('estratificado con su Python', 'RR ajustado' in await p.inner_text('#pdCode') and 'Breslow-Day' in await p.inner_text('#pdOut')); await cap('datos_estr'); await axe(p, 'práctica: estratificado')
        for proc in ('frec', 'desc', 'expl', 'cruz', 'estr'):             # ninguna combinación rompe la pantalla
            await p.select_option('#pdProc', proc); mal = await p.evaluate("""(()=>{const P0=JSON.stringify(PR()),m=[],P=PR(),V=vars(P),D=PROC[P.proc];for(const x of opciones(D.x,V))for(const y of D.y?opciones(D.y,V):[''])for(const z of D.z?opciones(D.z,V):[''])for(const sp of P.proc==='estr'?['']:['','sexo'])for(const fv of ['','asa']){Object.assign(P,{x,y,z,sp,fv,fc:4});ajustaP(P);const h=salidaP(P)+sintaxis(P)+python(P);if(/undefined|NaN|\\[object/.test(h.replace(/NaN de/g,'')))m.push([x,y,z,sp,fv].join())}S.datos=JSON.parse(P0);return m})()"""); check(f'práctica: {proc}, todas las combinaciones de variables', not mal, str(mal[:5]))
        await p.evaluate("ajustaP(PR());pintaPractica()"); await p.click('[data-tar=frec]'); await p.fill('#ta-frec', '1'); await p.click('[data-tar=frec]'); check('tarea: un error se señala', 'Todavía no' in await p.inner_text('#pdTareas'))
        for k in ('frec', 'expl', 'reco', 'rr', 'p', 'est', 'mh'): await p.fill('#ta-' + k, await p.evaluate(f"solT(TAREAS['{k}'],base()).split(' ')[0]")); await p.click(f'[data-tar={k}]')
        await p.select_option('#ta-lee', '0'); await p.click('[data-tar=lee]'); check('ocho tareas correctas con el valor que enseña la pantalla', '8 de 8' in await p.inner_text('#pdTareas h3'), await p.inner_text('#pdTareas')); await cap('datos_tareas')
        await p.click('[data-vista=datos]'); await cap('datos_datos'); await axe(p, 'práctica: datos'); await h.descarga('#pdSps', '/tmp/umh617_datos.sps'); s = pathlib.Path('/tmp/umh617_datos.sps').read_text('utf-8-sig'); check('el .sps lleva 420 filas y etiquetas', s.count('\n') > 440 and 'VALUE LABELS' in s)
        # Python: sin red avisa; con red ejecuta en el propio navegador
        check('«Detener» solo se ve mientras se ejecuta', not await p.evaluate("pintaPractica()||[...document.querySelectorAll('#pyStop')].some(b=>b.offsetParent)"))
        check('Pyodide no se descarga hasta que se pide', not h.pyodide); await h.ctx.set_offline(False)
        await p.click('[data-vista=python]'); await axe(p, 'práctica: Python')
        await p.fill('#pyCode', 'import csv\nF = list(csv.DictReader(open("datos.csv")))\nprint(len(F), "pacientes;", sum(f["anemia"] == "1" for f in F), "con anemia")'); await p.click('#pyRun')
        if PYO.exists():
            await h.esp('!pyRun', 240); o = await p.inner_text('#pyOut'); an = await p.evaluate('base().filter(f=>f.anemia===1).length'); check('Python corre dentro de la app con la CSP puesta', f'420 pacientes; {an} con anemia' in o, o); await cap('datos_python')
            await p.fill('#pyCode', 'x = 1 / 0'); await p.click('#pyRun'); await h.esp('!pyRun'); check('un error de Python se muestra', 'ZeroDivisionError' in await p.inner_text('#pyOut'))
            await p.fill('#pyCode', 'while True: pass'); await p.click('#pyRun'); await p.wait_for_timeout(600); await p.click('#pyStop'); check('un bucle infinito se puede detener', 'detenida' in await p.inner_text('#pyOut') and not await p.evaluate('pyRun'))
        await p.click('#pyReset'); check('se recupera el código del análisis', 'pandas' in await p.input_value('#pyCode'))
        # protocolo
        await h.ctx.set_offline(True); await p.evaluate('go(HPROT)'); await p.fill('#pr-tit', 'Anemia e infección'); await p.fill('#pr-a', 'Una de cada diez heridas se infecta y no sabemos por qué ocurre.'); check('protocolo: cuenta los apartados', '1 de 10' in await p.inner_text('#prEst')); await axe(p, 'protocolo'); await cap('protocolo')
        await h.descarga('#prWord', '/tmp/umh617_protocolo.docx'); x = zipfile.ZipFile('/tmp/umh617_protocolo.docx').read('word/document.xml').decode(); check('protocolo en Word con los diez apartados', 'Anemia e infección' in x and 'Plan de análisis' in x and 'Una de cada diez' in x)
        # examen
        await p.evaluate('go(HEX)'); await p.click('#exIni'); await cap('examen'); await axe(p, 'examen')
        for i in range(40):
            okk = await p.evaluate("preguntaEx(S.examen.qs[S.examen.i]).ok")
            if i < 30: await p.click(f'[data-ex="{okk if i < 20 else (okk+1)%4}"]')
            if i < 39: await p.click('#exSig')
            if i == 10: await p.evaluate('guardaYa()'); await p.reload(); await p.wait_for_timeout(500); await p.evaluate('go(HEX)'); check('el examen continúa tras recargar', await p.evaluate('S.examen.i') == 11)
        await p.click('#exAnt'); check('se puede volver atrás', 'Pregunta 39' in (await p.inner_text('#exBox')) or 'PREGUNTA 39' in await p.inner_text('#exBox')); await p.click('#exFin'); check('avisa de las que faltan', not await p.evaluate('!!S.examen.fin')); await p.click('#exFin')
        check('nota: 20 bien, 10 mal, 10 en blanco = 4,375', await p.evaluate('S.examen.nota') == 4.375, await p.inner_text('#exNota')); await cap('nota'); await axe(p, 'nota')
        await p.click('#exNuevo'); await p.click('#exIni'); await p.evaluate('S.examen.t0-=3599e3'); await p.wait_for_timeout(2600); check('al acabar la hora se entrega solo', await p.evaluate('S.examen.tiempo===true') and 'Se acabó' in await p.inner_text('#exBox'))
        for n, i in (('ruta', 1), ('progreso', 2), ('profesorado', 'HPROF')): await p.evaluate(f'go({i})'); await cap(n); await axe(p, n)
        await h.ctx.set_offline(False)
        # tutor: la IA intenta revelar la respuesta
        await p.evaluate("localStorage.setItem('ia_openai_key','sk-test');localStorage.setItem(APP+'_prov','openai');const L0=lab('diseno');L0.cur={reto:nuevoReto('diseno','mejor',77),motivo:'nueva',shown:Date.now(),pistas:0,resp:null,res:null};go(hubDe('diseno'))")
        FUGA = 'La respuesta es ' + await p.evaluate("okTxt(lab('diseno').cur.reto)") + '.'
        await p.fill('#tin-diseno', 'No sé, mi correo es ana@umh.es'); await p.click('#tutor-diseno [data-tut=envia]'); await p.wait_for_selector('#mEnvio.on'); await p.check('#envioOk'); await p.click('#envioSi'); await h.esp("S.tutor.diseno&&S.tutor.diseno.msgs.length===2")
        tx = await p.inner_text('#tmsgs-diseno'); check('el código quita la frase que revela la respuesta', 'La respuesta es' not in tx and 'desenlace' in tx, tx); check('el correo sale enmascarado', 'ana@umh.es' not in h.seen[-1]['user']); check('el tutor remite al comité de ética', 'comité de ética' in h.seen[-1]['system'])
        # idiomas: todas las pantallas y vistas
        for l in ('en', 'pt', 'es'):
            await h.idioma(l); mal = []
            for i in range(await p.evaluate('HPROF') + 1):
                await p.evaluate(f'go({i})')
                for v in (('datos', 'analizar', 'python') if i == 11 else ('',)):
                    if v: await p.click(f'[data-vista={v}]')
                    tx = await p.evaluate("document.querySelector('.screen.on').innerText")
                    if 'undefined' in tx or '[object' in tx or 'NaN' in tx: mal.append((i, v))
                    malas = {'en': (' paciente', 'Laboratorio', 'Siguiente', ' los ', ' una ', 'Infección'), 'pt': (' los ', ' una ', 'Siguiente', 'Infección', 'ción ')}.get(l, ())
                    w = [x for x in malas if x in tx]
                    if w and i != 2 and not (i in (0,) and l == 'pt'): mal.append((i, v, w))
            check(f'todas las pantallas en {l}', not mal, str(mal)); f = await h.faltan_traducciones(); check(f'sin huecos de traducción ({l})', f == [], str(f))
        await h.idioma('en'); await p.evaluate("go(HDAT)"); await p.click('[data-vista=analizar]'); await cap('en_datos'); await h.idioma('es')
        await p.set_viewport_size({'width': 375, 'height': 800}); mal = []
        for i in range(await p.evaluate('HPROF') + 1):
            await p.evaluate(f'go({i})'); await p.wait_for_timeout(80); w = await p.evaluate('document.documentElement.scrollWidth')
            if w > 376: mal.append((i, w))
            await cap(f'movil_{i}')
        check('sin desborde en móvil (375 px)', not mal, str(mal))
        await p.evaluate("S.labs={};guarda();go(0)"); await p.click('#btnEjemplo'); await p.wait_for_timeout(500); check('ejemplo de demostración', await p.evaluate('MODO_DEMO')); await cap('movil_demo')
        check('sin errores de página', not h.errors, str(h.errors[:5]))
        cdp = await h.ctx.new_cdp_session(p); await cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4}); await p.reload(); t = await p.evaluate("performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd"); check(f'gama baja (CPU ×4): lista en {t/1000:.1f} s', t < 3000)
    print('TODO CORRECTO' if ok else 'HAY FALLOS'); sys.exit(0 if ok else 1)
asyncio.run(main())
