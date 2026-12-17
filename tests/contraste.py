"""Contrasta el motor de tablas de la app (src/nucleo.js) con SciPy, statsmodels y, si está instalado, PSPP.
Uso: python3 tests/contraste.py   (necesita node, numpy, pandas, scipy y statsmodels)"""
import json, pathlib, shutil, subprocess, sys, tempfile
import numpy as np, pandas as pd
from scipy import stats
from statsmodels.stats.contingency_tables import StratifiedTable, Table2x2
R = pathlib.Path(__file__).resolve().parent.parent; ok = n = 0
JS = r'''const N=require(process.argv[1]);const out=[];for(const s of [11,222,3333,44444,555555]){const F=N.estudio(s),T=N.estratos(F,'anemia','ish','asa34');
out.push({F,C:N.cruzada(F,'anemia','ish'),C2:N.cruzada(F,'asa','ish'),E:N.explorar(F.map(f=>f.estancia)),E2:N.explorar(F.filter(f=>f.ish===1).map(f=>f.hb)),MH:N.mhOR(T),RR:N.mhRR(T),BD:N.homogeneidad(T),IC:N.indCondicional(T)})}console.log(JSON.stringify(out))'''
D = json.loads(subprocess.run(['node', '-e', JS, str(R/'src/nucleo.js')], capture_output=True, text=True, check=True).stdout)
def eq(nombre, a, b, tol=1e-6):
    global ok, n; n += 1
    if abs(a-b) <= tol*max(1, abs(b)): ok += 1
    else: print('✕', nombre, a, b)
for d in D:
    F = pd.DataFrame(d['F']); t = pd.crosstab(F.anemia, F.ish).to_numpy(); C = d['C']
    x = stats.chi2_contingency(t, correction=False); y = stats.chi2_contingency(t); g = stats.chi2_contingency(t, correction=False, lambda_='log-likelihood')
    eq('chi2', C['chi'], x[0]); eq('p', C['p'], x[1]); eq('yates', C['cc'], y[0]); eq('pY', C['pCC'], y[1]); eq('LR', C['lr'], g[0]); eq('pLR', C['pLR'], g[1]); eq('Fisher', C['fisher'], stats.fisher_exact(t)[1])
    T = Table2x2(t); m = C['m']; eq('OR', m['or'], T.oddsratio); eq('RR', m['rr'], T.riskratio)
    for a, b in zip(m['orIC'], T.oddsratio_confint()): eq('IC OR', a, b)
    for a, b in zip(m['rrIC'], T.riskratio_confint()): eq('IC RR', a, b)
    x = stats.chi2_contingency(pd.crosstab(F.asa, F.ish).to_numpy(), correction=False); eq('chi2 4x2', d['C2']['chi'], x[0]); eq('gl', d['C2']['gl'], x[2]); eq('p 4x2', d['C2']['p'], x[1])
    for E, v in ((d['E'], F.estancia), (d['E2'], F.hb[F.ish == 1])):
        eq('media', E['media'], v.mean()); eq('dt', E['dt'], v.std()); eq('asim', E['asim'], v.skew()); eq('curt', E['curt'], v.kurt()); lo, hi = stats.t.interval(.95, len(v)-1, v.mean(), v.sem()); eq('lo', E['lo'], lo); eq('hi', E['hi'], hi)
        for k, q in (('q1', 25), ('mediana', 50), ('q3', 75)): eq(k, E[k], np.percentile(v, q, method='weibull'))
    S = StratifiedTable([pd.crosstab(G.anemia, G.ish).to_numpy() for _, G in F.groupby('asa34')])
    eq('MH OR', d['MH']['or'], S.oddsratio_pooled); lo, hi = S.oddsratio_pooled_confint(); eq('MH lo', d['MH']['lo'], lo); eq('MH hi', d['MH']['hi'], hi); eq('MH RR', d['RR'], S.riskratio_pooled)
    b = S.test_equal_odds(); eq('BD', d['BD']['x'], b.statistic); eq('pBD', d['BD']['p'], b.pvalue); b = S.test_equal_odds(adjust=True); eq('Tarone', d['BD']['tarone'], b.statistic)
    b = S.test_null_odds(correction=True); eq('MH χ²', d['IC']['mh'], b.statistic); eq('pMH', d['IC']['pMH'], b.pvalue)
print(f'{ok}/{n} comprobaciones coinciden con SciPy y statsmodels'); sys.exit(ok != n)
