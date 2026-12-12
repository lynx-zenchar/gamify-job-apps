import os,tempfile
from uuid import uuid4
from datetime import date
os.environ['JVQ_DATA']=tempfile.mkdtemp()
from fastapi.testclient import TestClient
from main import app
from domain import threshold,Job,Settings,player
from preview import parse,preview
client=TestClient(app,headers={'x-quest':'1','x-zone':'America/Chicago'})

def test_curve():
    assert [threshold(100,p) for p in range(4)]==[171750,206100,247320,296784]
    assert all(threshold(i)<threshold(i+1) for i in range(1,100))
    j=Job(company='A',title='B',url='https://example.org',applied='2020-01-01')
    day=date(2020,1,2)
    assert player([j]*1718,Settings(),day)['level']==100
    assert player([j]*1718,Settings(cycles=1),day)['current']==50
    assert player([j]*1717,Settings(cycles=1),day)['cycle']==0
    assert player([j],Settings(),day)['streak']==1

def test_preview():
    assert parse('<script type="application/ld+json">{"@type":"JobPosting","title":"Dev","hiringOrganization":{"name":"Test"}}</script>')['company']=='Test'
    assert 'title' not in preview('http://127.0.0.1/')

def test_roundtrip():
    def state():
        return client.get('/api/v1/state').json()
    def send(action='save',**kw):
        body=dict(action=action,version=state()['version'],token=str(uuid4()),**kw)
        r=client.post('/api/v1/change',json=body)
        assert r.status_code==200,r.text
        assert client.post('/api/v1/change',json=body).json()==r.json()
        return r.json()
    j=send(job=dict(company='Demo',title='Engineer',url='https://example.com'))['jobs'][0]
    j['applied']='2020-01-01'
    assert send(job=j)['player']['total']==100
    j['method']='Referral'
    j['history']=[dict(stage='Interview',day='2020-01-02')]*2
    assert send(job=j)['player']['total']==525
    backup=client.get('/api/v1/exports/json').text
    csv=client.get('/api/v1/exports/csv').content.decode('utf-8-sig')
    assert send('delete',id=j['id'])['player']['total']==0
    assert send('restore',id=j['id'])['player']['total']==525
    assert send('import',file=backup,replace=True)['player']['total']==525
    assert send('import',file=csv)['player']['total']==525

    import json
    assert client.get('/api/v1/exports/json').json()['ledger']==json.loads(backup)['ledger']
    bad=json.loads(backup)
    bad['ledger'][0]['delta']+=100
    body=dict(action='import',file=json.dumps(bad),replace=True,version=state()['version'],token=str(uuid4()))
    assert client.post('/api/v1/change',json=body).status_code==422
    assert state()['player']['total']==525

def test_conflict_and_closed_job():
    def change(job,version):
        return client.post('/api/v1/change',json={'token':str(uuid4()),'version':version,'action':'save','job':job})
    version=client.get('/api/v1/state').json()['version']
    j=dict(company='Other',title='Designer',url='https://example.org/abc',closed=True)
    r=change(j,version).json()['jobs'][0]
    assert r['stage']=='Unavailable' and not r['xp']
    assert change(j,version).status_code==412
    assert change(dict(j,url=j['url']+'?utm_medium=test'),version+1).status_code==409


def test_rank_boundaries():
    from domain import RANKS, roadmap
    for p in (0, 1, 3):
        for index, (start, end, name) in enumerate(RANKS):
            target = threshold(start, p)
            rows = roadmap(target, p)
            assert [r['name'] for r in rows if r['status']=='current'] == [name]
            assert rows[index]['divisions'][0]['target'] == target
            if index:
                assert rows[index-1]['status']=='completed'
                before = roadmap(target-1, p, 2800)[index]
                assert (before['status'], before['remaining'], before['days']) == ('locked', 1, 1)
    assert roadmap(180000,0)[-1]['status']=='current'
    assert roadmap(0,0)[1]['days'] is None


def test_pace():
    from zoneinfo import ZoneInfo
    from domain import recent_xp
    zone=ZoneInfo('America/Chicago')
    day=date(2026,2,1)
    ledger=[('2026-01-05T01:00:00+00:00',300),('2026-01-31T18:00:00+00:00',-20),
            ('2026-02-01T07:00:00+00:00',500)]
    assert recent_xp(ledger,day,zone)==280
    assert recent_xp(ledger[1:],day,zone) is None
    assert recent_xp(ledger+[('2026-01-10T00:00:00+00:00',-280)],day,zone) is None
