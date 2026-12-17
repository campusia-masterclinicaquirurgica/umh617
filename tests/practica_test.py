"""Contrasta la práctica de datos: el Python que genera la app y la sintaxis de SPSS (ejecutada en PSPP) dan los mismos números que src/nucleo.js.
Uso: python3 tests/practica_test.py   (necesita node, pandas, scipy y pspp). PSPP no tiene CMH: el análisis estratificado se contrasta sin esa tabla."""
import json, re, subprocess, sys, tempfile, pathlib
A = pathlib.Path(__file__).resolve().parent; mal = []; n = 0
def ok(c, m):
    global n; n += 1
    if not c: mal.append(m)
def cerca(a, b, t): return abs(a - b) <= t
def num(s, pat): return float(re.search(pat + r'\s*(-?[\d.]+)', s).group(1))
for sem in (1, 7, 23, 101, 555, 2026):
    d = pathlib.Path(tempfile.mkdtemp()); subprocess.run(['node', A/'exporta.cjs', str(sem), d], check=True); R = json.loads((d/'res.json').read_text())['R']
    py = {k: subprocess.run([sys.executable, f'{k}.py'], cwd=d, capture_output=True, text=True, check=True).stdout for k in R}
    for k in ('cruz', 'cruz2', 'reco', 'est'):
        r, s = R[k]['r'], py[k]; ok(cerca(num(s, 'Ji cuadrado ='), r['chi'], 6e-4) and cerca(num(s, ' p ='), r['p'], 6e-5), f'{sem} {k} ji2 py')
        if r.get('m') and k != 'cruz2':
            lo, hi = map(float, re.search(r'IC 95 %: ([\d.]+) – ([\d.]+)', s).groups()); ok(cerca(num(s, 'RR ='), r['m']['rr'], 6e-4) and cerca(num(s, 'OR ='), r['m']['or'], 6e-4) and cerca(lo, r['m']['rrIC'][0], 6e-4) and cerca(hi, r['m']['rrIC'][1], 6e-4), f'{sem} {k} RR py')
    e, s = R['expl']['r'][0], py['expl']
    for pat, v in (('n =', e['n']), ('media =', e['media']), ('IC 95 %:', e['lo']), ('típica =', e['dt']), ('mediana =', e['mediana']), ('intercuartílico:', e['q1']), ('asimetría =', e['asim']), ('curtosis =', e['curt'])): ok(cerca(num(s, pat), v, 6e-3), f'{sem} expl {pat}')
    ok(cerca(num(py['desc'], 'mean'), R['desc']['r'][0]['media'], 6e-4) and cerca(num(py['desc'], 'std'), R['desc']['r'][0]['dt'], 6e-4), f'{sem} desc'); ok(all(re.search(rf"^{f['v']}\s+{f['n']}\s", py['frec'], re.M) for f in R['frec']['r']['filas']), f'{sem} frec')
    q, s = R['estr']['r'], py['estr']; ok(cerca(num(s, 'RR bruto ='), q['crudo']['rr'], 6e-4) and cerca(num(s, r'RR ajustado \(Mantel-Haenszel\) ='), q['rr'], 6e-4) and cerca(num(s, r'OR común \(Mantel-Haenszel\) ='), q['or']['or'], 6e-4) and cerca(num(s, 'IC 95 %:'), q['or']['lo'], 6e-4), f'{sem} estr')
    for k in R:
        f = d/f'{k}.sps'
        if k == 'estr': f.write_text(f.read_text().replace(' CMH(1)', ''))
        p = subprocess.run(['pspp', '-O', 'format=csv', f.name], cwd=d, capture_output=True, text=True); ok(p.returncode == 0 and 'error:' not in p.stdout + p.stderr, f'{sem} {k} pspp {p.stdout[-200:]}')
        if k in ('cruz', 'cruz2', 'reco', 'est'):
            r = R[k]['r']; v = float(re.search(r'Pearson Chi-Square,([\d.]+)', p.stdout).group(1)); ok(cerca(v, r['chi'], 6e-3), f'{sem} {k} ji2 pspp')
            if k != 'cruz2': m = [list(map(float, x)) for x in re.findall(r'(?:Odds Ratio for|For cohort).*?,([\d.]+),([\d.]+),([\d.]+)', p.stdout)]; ok(cerca(m[0][0], r['m']['or'], 6e-3) and cerca(m[1][0], r['m']['rr'], 6e-3) and cerca(m[1][1], r['m']['rrIC'][0], 6e-3) and cerca(m[1][2], r['m']['rrIC'][1], 6e-3), f'{sem} {k} riesgo pspp {m}')
        if k == 'expl': ok(cerca(float(re.search(r'Skewness,,([-\d.]+)', p.stdout).group(1)), R[k]['r'][0]['asim'], 6e-3) and cerca(float(re.search(r'Interquartile Range,,([-\d.]+)', p.stdout).group(1)), R[k]['r'][0]['ric'], 6e-3), f'{sem} expl pspp')
print(f'{n - len(mal)}/{n} comprobaciones correctas'); [print('✕', m) for m in mal]; sys.exit(bool(mal))
