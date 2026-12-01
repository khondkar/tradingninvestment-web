"""Rebuild the article's frozen charts from the site's adjusted-close snapshot."""
import csv
import json
import subprocess
from html import escape
from datetime import date
from itertools import accumulate
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
MEDIA = ROOT / 'public/research-media/qqq-qld-tqqq'
SRC = ROOT / 'src/research/qqq-qld-tqqq'
END = '2026-11-10'
FUNDS = ('QQQ', 'QLD', 'TQQQ')
COLORS = {'QQQ': '#65bef9', 'QLD': '#c6a8fc', 'TQQQ': '#ffb26e', 'Split': '#f49ec7',
          'Annual reset': '#75ddcc', 'Cash': '#75ddcc', 'Shares': '#ffb26e'}
LABEL = {'Split': '50/50 QQQ/QLD'}
plots = {}
windows = {}
risk = []
series_by_window = {}
with (ROOT / 'public/data/tqqq-qld-qqq-comparison.csv').open() as source:
    prices = list(csv.DictReader(source))


def dump(path, obj):
    path.write_text(json.dumps(obj, separators=(',', ':'), ensure_ascii=False) + '\n')


def account(prices_, fund, budget, monthly):
    values, shares, cash, month = [], 0.0, float(budget), ''
    key = fund.lower() + '_adjusted_close'
    for row in prices_:
        price = float(row[key])
        if row['date'][:7] != month and cash:
            spend = min(100, cash) if monthly else cash
            shares += spend / price
            cash -= spend
        month = row['date'][:7]
        values.append(shares * price + cash)
    return values


def drawdowns(values):
    return [(v / peak - 1) * 100 for v, peak in zip(values, accumulate(values, max))]


def style(key, values):
    fund, schedule = key
    return (LABEL.get(fund, fund) + (' monthly' if schedule else ' buy & hold'),
            COLORS[fund], schedule, values)


def plot(key, dates, lines, ticks, unit, focus, visible=None, baseline=None):
    """Write transparent traces. HTML supplies responsive labels, axes and legend."""
    step = ticks[1]-ticks[0]
    while max(max(values) for _,_,_,values in lines) > ticks[-1]+1e-8:
        ticks.append(ticks[-1]+step)
    lo, hi = ticks[0], ticks[-1]
    trace = []
    for i, (_, color, dashed, values) in enumerate(lines):
        points = ' '.join(f'{j*1000/(len(values)-1):.2f},{(hi-v)*300/(hi-lo):.2f}' for j,v in enumerate(values))
        alpha = '1' if visible is None or i in visible else '.37'
        dash = 'stroke-dasharray="5 4"' if dashed else ''
        trace.append(f'<polyline fill="none" vector-effect="non-scaling-stroke" stroke="{color}" stroke-opacity="{alpha}" stroke-width="{2.6 if i == focus else 1.7}" {dash} points="{points}"/>')
    (MEDIA / (key + '.svg')).write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 300" preserveAspectRatio="none">' + ''.join(trace) + '</svg>')
    title, color, _, vals = lines[focus]
    dump(MEDIA / (key + '.json'), [[d,round(v,4)] for d,v in zip(dates,vals)])
    plots[key] = dict(ticks=ticks, unit=unit, first=dates[0], last=dates[-1], focus=title, color=color,
                      end=round(vals[-1],4), legend=[[name,col,dash] for name,col,dash,_ in lines],
                      baseline=baseline)


for years, top in [(1,2000),(2,6000),(3,20000),(5,24000),(10,500000)]:
    start = f'{2026-years}-11-01'
    rows = [r for r in prices if start <= r['date'] <= END]
    dates = [r['date'] for r in rows]
    budget = 1200 * years
    series = {(f,m):account(rows,f,budget,m) for f in FUNDS for m in (False,True)}
    for m in (False,True):
        series['Split',m] = [(x+y)/2 for x,y in zip(series['QQQ',m],series['QLD',m])]
    series_by_window[years] = dates,series
    ranking = sorted(series,key=lambda k: -series[k][-1])
    results = [dict(fund=LABEL.get(f,f),monthly=m,value=round(series[f,m][-1],2),
                    pct=round(100*(series[f,m][-1]/budget-1),4)) for f,m in ranking]
    margin = series[ranking[0]][-1] - series[ranking[1]][-1]
    windows[years] = dict(start=dates[0], budget=budget, results=results, margin=round(margin,2),
                          pp=round(100*margin/budget,4))
    ordered = list(reversed(ranking))
    lines = [style(k,series[k]) for k in ordered]
    featured = [ordered.index(k) for k in ({1:[('TQQQ',False),('QQQ',False)],2:[('TQQQ',True),('TQQQ',False)],
                     3:[('QQQ',False),('TQQQ',True),('TQQQ',False)],5:[('TQQQ',True),('TQQQ',False)],
                     10:[('QQQ',False),('QLD',False),('TQQQ',False)]}[years])]
    plot('year-'+str(years),dates,lines,[top*i/4 for i in range(5)],'usd',ordered.index(('TQQQ',False)) if years==1 else len(lines)-1,featured,budget)
    if years == 10:
        for k in ranking:
            values = series[k]
            dd = drawdowns(values)
            low = dd.index(min(dd))
            peak = values.index(max(values[:low+1]))
            rec = next(i for i in range(low+1,len(values)) if values[i] >= values[peak])
            days = (date.fromisoformat(dates[rec])-date.fromisoformat(dates[peak])).days
            risk.append(dict(name=style(k,values)[0], dd=round(dd[low],4),peak=dates[peak],low=dates[low],
                        recovery=dates[rec],days=days,bounce=round((values[peak]/values[low]-1)*100,2),end=round(dd[-1],3)))
        plot('drawdown',dates,[style(k,drawdowns(series[k])) for k in ordered],[-100,-75,-50,-25,0],'pct',
             ordered.index(('TQQQ',False)),None)
        a,b=dates.index('2021-11-19'),dates.index('2024-12-04')+1
        rec_lines = [(f,COLORS[f],False,[100*v/series[f,False][a] for v in series[f,False][a:b]]) for f in FUNDS]
        plot('recovery',dates[a:b],rec_lines,[0,40,80,120,160],'usd',2,None,100)
    if years == 2:
        a,b=dates.index('2025-04-01'),dates.index('2025-05-16')+1
        plot('break-even',dates[a:b],[style(k,series[k][a:b]) for k in [('TQQQ',False),('TQQQ',True)]],
             [1000,1500,2000,2500,3000],'usd',1,None,2400)
    if years == 3:
        a=dates.index('2026-10-06')
        plot('last-month',dates[a:],[style(k,series[k][a:]) for k in [('TQQQ',True),('QQQ',False)]],
             [4000,5500,7000,8500,10000],'usd',1)
        halves=[budget/2/float(rows[0][f+'_adjusted_close']) for f in ['qqq','tqqq']]
        left=[]; right=[]
        for i,row in enumerate(rows):
            px=[float(row[f+'_adjusted_close']) for f in ['qqq','tqqq']]
            value=sum(a*p for a,p in zip(halves,px))
            right.append(value)
            left.append((series['QQQ',False][i]+series['TQQQ',False][i])/2)
            if i and dates[i][5:7]=='11' and dates[i][:7]!=dates[i-1][:7]:
                halves=[value/2/p for p in px]
        plot('alternative-mix',dates,[('QQQ/TQQQ untouched',COLORS['Split'],False,left),
             ('QQQ/TQQQ annual reset',COLORS['Annual reset'],True,right),('QLD',COLORS['QLD'],False,series['QLD',False])],
             [0,4000,8000,12000,16000],'usd',2)
    if years == 5:
        cash=[]; remaining=budget; prev=''
        for d in dates:
            if d[:7]!=prev:
                remaining=max(0,remaining-100)
            cash.append(remaining)
            prev=d[:7]
        total=series['TQQQ',True]
        plot('cash',dates,[('Cash awaiting purchase',COLORS['Cash'],True,cash),
             ('TQQQ shares',COLORS['Shares'],False,[v-c for v,c in zip(total,cash)]),
             ('Whole monthly account','#ecebe3',False,total)],[0,5000,10000,15000,20000],'usd',2)

with (MEDIA/'40-backtest-results.csv').open('w',newline='') as out:
    writer=csv.writer(out,lineterminator='\n')
    writer.writerow(['years','first_close','last_close','starting_dollars','rank','portfolio','purchases','ending_dollars','return_pct'])
    for n,w in windows.items():
        for i,r in enumerate(w['results'],1):
            writer.writerow([n,w['start'],END,w['budget'],i,r['fund'],'monthly' if r['monthly'] else 'lump sum',r['value'],r['pct']])
dump(SRC/'results.json',dict(windows=windows,risk=risk,plots=plots))

# The same complete scorecard opens the article and appears on social shares.
svg=['<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="#102431"/>']
def text(x,y,s,size,color='#f2f4ef',bold=False,align='start'):
    svg.append(f'<text x="{x}" y="{y}" font-family="DejaVu Sans,sans-serif" font-size="{size}" font-weight="{700 if bold else 400}" fill="{color}" text-anchor="{align}">{escape(s)}</text>')

text(44,42,'TNI MARKET INTELLIGENCE   /   ETF RESEARCH',20,'#81d9c4',True)
text(44,102,'Who won each holding period?',48,bold=True)
text(44,145,'40 backtests   ·   Total account return   ·   Highlighted cells won their column',23,'#c6d4d7')
horizons=list(windows)
for j,n in enumerate(horizons):
    text(402+j*166,207,f'{n} YEAR'+('S' if n>1 else ''),21,'#cadad9',True,'middle')
for i,(fund,monthly) in enumerate((f,m) for f in ('QQQ','QLD','TQQQ','50/50 QQQ/QLD') for m in (False,True)):
    y=224+i*43
    if i%2==0:
        svg.append(f'<rect x="34" y="{y}" width="1132" height="43" fill="#18313e"/>')
    name=('QQQ/QLD split' if fund.startswith('50') else fund)+(' monthly' if monthly else ' buy & hold')
    text(44,y+29,name,21,bold=not monthly)
    for j,n in enumerate(horizons):
        rs=windows[n]['results']
        rank=next(k for k,r in enumerate(rs) if r['fund']==fund and r['monthly']==monthly)
        x=402+j*166
        if rank==0:
            svg.append(f'<rect x="{x-72}" y="{y+3}" width="144" height="36" rx="5" fill="#81d9c4"/>')
        val=rs[rank]['pct']
        text(x,y+29,f'{val:+,.1f}%'.replace('-','−'),22,'#102431' if rank==0 else '#f2f4ef',rank==0,'middle')
text(44,606,'$100 monthly or the entire budget on day one. All accounts end November 10, 2026.',19,'#c6d4d7')
svg.append('</svg>')
(MEDIA/'scorecard.svg').write_text(''.join(svg))
subprocess.run(['node','--input-type=module','-e',
    "import sharp from 'sharp'; await sharp(process.argv[1]).png().toFile(process.argv[2]);",
    str(MEDIA/'scorecard.svg'),str(MEDIA/'scorecard.png')],cwd=ROOT,check=True)
