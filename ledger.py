"""Seeded synthetic statement delivery histories. Integer cents and UTC minutes."""
import csv,json,sys,sqlite3,datetime
SEED=197
DAYS=420
def balance(a,d): return 500_000 + a*41 + d*(a%31-15)*53+((a*77+d*1297+SEED)%1901)*13
def facts(a,d):
    key=(a*7919+d*104729+SEED)%10007
    bank=a%4; cur=(a//4)%3
    opening=balance(a,d-1); close=balance(a,d)
    if key%43==0:return
    first=680+key%310
    bad=key%19==0
    yield (a,d,bank,cur,1,first,opening+(575 if bad else 0),close)
    if key%11==0:
        yield (a,d,bank,cur,2,first+40+key%105,opening,close)
    if key%47==0:
        # repeated current version with a different balance is ambiguous
        yield (a,d,bank,cur,2 if key%11==0 else 1,first+145,opening,close+800)
def verdict(a,d,cutoff,tolerance):
    rows=[x for x in facts(a,d) if x[5]<=cutoff]
    if not rows:return 'missing'
    version=max(r[4] for r in rows)
    last=[r for r in rows if r[4]==version]
    if len(set(r[6:] for r in last))>1:return 'conflict'
    prev=[x for x in facts(a,d-1) if x[5]<=cutoff]
    if not prev:return 'prior'
    current=last[-1]
    top=max(r[4] for r in prev); prev=[r for r in prev if r[4]==top]
    if len(set(r[6:] for r in prev))>1:return 'prior'
    return 'break' if abs(current[6]-prev[-1][7])>tolerance else 'ready'
def days():
    d=datetime.date(2025,1,1); out=[]
    holidays={datetime.date(2025,1,1),datetime.date(2025,4,18),datetime.date(2025,12,25),datetime.date(2026,1,1),datetime.date(2026,4,3)}
    while len(out)<DAYS:
        if d.weekday()<5 and d not in holidays:out.append(str(d))
        d+=datetime.timedelta(days=1)
    return out
def demo():
    cols=['account','day','bank','currency','version','minute','opening','closing']
    selected=range(DAYS-29,DAYS)
    rows=[list(r) for a in range(96) for d in selected for r in facts(a,d)]
    with open('data.js','w') as f:
        f.write('const DATA = '+json.dumps({'dates':days(),'start':DAYS-28,'accounts':96,'columns':cols,'facts':rows},separators=(',',':'))+';\n')
def audit():
    n=15000
    c=sqlite3.connect(':memory:')
    c.executescript('CREATE TABLE delivery(account INTEGER,day INTEGER,bank INTEGER,currency INTEGER,version INTEGER,minute INTEGER,opening INTEGER,closing INTEGER); CREATE TABLE accounts(account INTEGER PRIMARY KEY);')
    c.executemany('INSERT INTO accounts VALUES (?)',((a,) for a in range(n)))
    total=0
    for d in range(DAYS):
        for a in range(n):
            rows=list(facts(a,d))
            assert len({(r[4],r[5]) for r in rows})==len(rows)
            c.executemany('INSERT INTO delivery VALUES (?,?,?,?,?,?,?,?)',rows)
            total+=len(rows)
    assert total==c.execute('SELECT count(*) FROM delivery').fetchone()[0]>6_000_000
    print('delivery facts',total,'expected account-days',DAYS*n)
    q=open('close.sql').read()
    p={'d':419,'t':1000,'eps':0}
    print('plan before:',c.execute('EXPLAIN QUERY PLAN '+q,p).fetchall())
    c.execute('CREATE INDEX ix_delivery_day_cover ON delivery(day,account,version,minute,opening,closing)')
    print('plan after:',c.execute('EXPLAIN QUERY PLAN '+q,p).fetchall())
    from collections import Counter
    for d in (37,240,419):
        for t,e in ((850,0),(1000,0),(1110,700)):
            result=dict(c.execute(q,{'d':d,'t':t,'eps':e}).fetchall())
            assert result==dict(Counter(verdict(a,d,t,e) for a in range(n)))
            print(d,t,e,result)
if __name__=='__main__':
    (demo if '--demo' in sys.argv else audit)()
