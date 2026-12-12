import os, json, csv, io, hashlib, asyncio
from pathlib import Path
from datetime import datetime, timezone
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError
from contextlib import contextmanager
from uuid import uuid4
from alembic.config import Config
from alembic import command
from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.middleware.trustedhost import TrustedHostMiddleware
from pydantic import ValidationError, HttpUrl, TypeAdapter
from sqlalchemy import create_engine
from domain import recent_xp, Job, Settings, player, key, now, METHODS, STAGES
from preview import preview

ROOT = Path(__file__).resolve().parent
DATA = Path(os.getenv('JVQ_DATA',ROOT.parent/'data'))
DATA.mkdir(parents=True,exist_ok=True)
engine = create_engine('sqlite:///'+str(DATA/'quest.sqlite'),connect_args={'timeout':10})
config = Config()
config.set_main_option('script_location',str(ROOT/'migrations'))
config.attributes['engine'] = engine
command.upgrade(config,'head')
OWNER = 'local'
app = FastAPI(title='JobventureQuest')

hosts = ['127.0.0.1', 'localhost', 'testserver', '[::1]']

for host in os.getenv('JVQ_ALLOWED_HOSTS', '').split(','):
    host = host.strip().lower()
    if host and '*' not in host:
        hosts.append(host)

app.add_middleware(TrustedHostMiddleware, allowed_hosts=hosts)


@app.middleware('http')
async def local_only(req:Request,call_next):
    if req.method!='GET' and req.headers.get('x-quest')!='1':
        return JSONResponse({'detail':'Use the local app.'},403)
    res = await call_next(req)
    res.headers['Cache-Control']='no-store'
    res.headers['Referrer-Policy']='no-referrer'
    return res

def local_time(request):
    try:
        return datetime.now(ZoneInfo(request.headers.get('x-zone','UTC')))
    except (ZoneInfoNotFoundError,ValueError):
        return datetime.now(timezone.utc)

@contextmanager
def session(write=False):
    with engine.connect() as db:
        db.exec_driver_sql('BEGIN IMMEDIATE' if write else 'BEGIN')
        try:
            yield db
            db.commit()
        except Exception:
            db.rollback()
            raise

def read(db):
    row = db.exec_driver_sql('SELECT version,prefs FROM profiles WHERE owner=?',(OWNER,)).first()
    jobs = {r.id:Job.model_validate_json(r.body) for r in db.exec_driver_sql(
        'SELECT id,body FROM jobs WHERE owner=? ORDER BY rowid DESC',(OWNER,))}
    return (row.version,Settings.model_validate_json(row.prefs),jobs) if row else (0,Settings(),jobs)

def view(db,local):
    day = local.date()
    entries = db.exec_driver_sql('SELECT recorded,delta FROM ledger WHERE owner=?',(OWNER,))
    earned = recent_xp(entries, day, local.tzinfo)
    version,prefs,jobs = read(db)
    return dict(version=version,settings=prefs,player=player(jobs.values(),prefs,day,earned),
                jobs=[j.view() for j in jobs.values() if not j.deleted],
                stages=STAGES, methods=METHODS,today=day)

@app.get('/api/v1/state')
def state(request:Request):
    with session() as db:
        return view(db,local_time(request))

@app.post('/api/v1/previews')
async def extract(payload:dict):
    try:
        url = TypeAdapter(HttpUrl).validate_python(payload['url'])
        return await asyncio.wait_for(asyncio.to_thread(preview,url),timeout=8)
    except Exception:
        return {'message':'Unable to read this page. You can fill in details manually.'}

def backup(db):
    _,prefs,jobs = read(db)
    return dict(schema_version=1,rules_version=2,exported_at=now(),settings=prefs.model_dump(),
        jobs=[j.model_dump(mode='json') for j in jobs.values()],
        ledger=[dict(r._mapping) for r in db.exec_driver_sql('SELECT version,job,delta,recorded FROM ledger WHERE owner=?',(OWNER,))])

@app.get('/api/v1/exports/{fmt}')
def export(fmt:str):
    with session() as db:
        if fmt=='json':
            return Response(json.dumps(backup(db)),media_type='application/json',
                headers={'Content-Disposition':'attachment; filename=jobventurequest.json'})
        if fmt!='csv':
            raise HTTPException(404)
        out=io.StringIO()
        fields='id company title url location workplace salary source entered applied method stage closed response contact notes description xp history'.split()
        writer=csv.DictWriter(out,fieldnames=fields,extrasaction='ignore')
        writer.writeheader()
        for j in read(db)[2].values():
            if j.deleted:
                continue
            row=j.view()
            row['history']=json.dumps(row['history'])
            for k,v in row.items():
                if isinstance(v,str) and v.lstrip().startswith(('=','+','-','@')):
                    row[k]="'"+v
            writer.writerow(row)
        return Response(out.getvalue().encode('utf-8-sig'),media_type='text/csv',
                        headers={'Content-Disposition':'attachment; filename=applications.csv'})

def validate_day(job,day):
    if any(d and d>day for d in [job.applied,job.response,*[e.day for e in job.history]]):
        raise ValueError('Future dates are not allowed')

def imported(content,day):
    ledger=None
    if content.lstrip().startswith('{'):
        data=json.loads(content)
        if data.get('schema_version')!=1 or data.get('rules_version')!=2:
            raise ValueError('Unsupported backup version')
        prefs=Settings.model_validate(data['settings'])
        items=[Job.model_validate(j) for j in data['jobs']]
        ledger=data['ledger']
        balances={j.id:0 for j in items}
        seen=set()
        for r in ledger:
            pair=(r['version'],r['job'])
            if pair in seen or type(r['version']) is not int or not 0<r['version']<2**53 or type(r['delta']) is not int or abs(r['delta'])>10000:
                raise ValueError('Invalid ledger entry')
            datetime.fromisoformat(r['recorded'])
            balances[r['job']]+=r['delta']
            seen.add(pair)
        if any(balances[j.id]!=j.xp() for j in items):
            raise ValueError('Ledger does not match the application history')
    else:
        prefs=None
        items=[]
        for row in csv.DictReader(io.StringIO(content.lstrip('\ufeff'))):
            clean={k:v[1:] if v.startswith("'") and v[1:].lstrip().startswith(('=','+','-','@')) else v
                   for k,v in row.items() if v}
            clean['history']=json.loads(clean.get('history','[]'))
            items.append(Job.model_validate(clean))
        if not items:
            raise ValueError('Empty CSV. Use the exported headers.')
    if len({j.id for j in items})!=len(items):
        raise ValueError('Duplicate IDs in file')
    for j in items:
        validate_day(j,day)
    return prefs,items,ledger

def change(db,data,local):
    day=local.date()
    version,prefs,jobs=read(db)
    token=data['token']
    digest=hashlib.sha256(json.dumps(data,sort_keys=True).encode()).hexdigest()
    previous=db.exec_driver_sql('SELECT digest FROM requests WHERE owner=? AND token=?',(OWNER,token)).scalar()
    if previous:
        if previous!=digest:
            raise HTTPException(409,'Request key already used')
        return view(db,local)
    if data['version']!=version:
        raise HTTPException(412,'Changed in another tab. Refresh before editing.')
    action=data['action']
    changes=[]
    ledger=None
    if action=='settings':
        prefs=Settings.model_validate({**data['settings'],'cycles':prefs.cycles})
    elif action=='prestige':
        if player(jobs.values(),prefs,day)['level']!=100:
            raise ValueError('Reach level 100 first')
        prefs.cycles+=1
    elif action in ('inspect','import'):
        restored,items,ledger=imported(data['file'],day)
        changes=items if restored else [j for j in items if j.id not in jobs]
        if action=='inspect':
            return dict(count=len(changes),replace=bool(restored),skipped=len(items)-len(changes))
        if restored:
            if not data.get('replace'):
                raise ValueError('Confirm replacement')
            (DATA/f'backup-{uuid4()}.json').write_text(json.dumps(backup(db)),encoding='utf8')
            prefs=restored
            db.exec_driver_sql('DELETE FROM jobs WHERE owner=?',(OWNER,))
            db.exec_driver_sql('DELETE FROM ledger WHERE owner=?',(OWNER,))
            for r in ledger:
                version=max(version,r['version'])
                db.exec_driver_sql('INSERT INTO ledger VALUES(?,?,?,?,?)',
                    (OWNER,r['version'],r['job'],r['delta'],r['recorded']))
            jobs={}
            changes.reverse()
    elif action in ('delete','restore'):
        job=jobs[data['id']].model_copy(update={'deleted':action=='delete'})
        changes=[job]
    elif action=='save':
        raw=data['job']
        old=jobs[raw['id']] if raw.get('id') else None
        if old and old.deleted:
            raise ValueError('Restore this job first')
        job=Job.model_validate({**raw,'id':old.id if old else str(uuid4()),
            'entered':old.entered if old else now(),'deleted':False})
        validate_day(job,day)
        if not data.get('allow') and (not old or (old.url,old.company,old.title)!=(job.url,job.company,job.title)):
            for other in jobs.values():
                if other.deleted or other.id==job.id:
                    continue
                if key(job.url)==key(other.url) or (job.company.strip().casefold(),job.title.strip().casefold())==(other.company.strip().casefold(),other.title.strip().casefold()):
                    raise HTTPException(409,{'duplicate':other.id,'company':other.company,'entered':other.entered.date().isoformat()})
        changes=[job]
    else:
        raise ValueError('Unexpected action')
    version+=1
    for j in changes:
        delta=j.xp()-(jobs[j.id].xp() if j.id in jobs else 0)
        db.exec_driver_sql('INSERT INTO jobs VALUES(?,?,?) ON CONFLICT(owner,id) DO UPDATE SET body=excluded.body',
                           (OWNER,j.id,j.model_dump_json()))
        if delta and ledger is None:
            db.exec_driver_sql('INSERT INTO ledger VALUES(?,?,?,?,?)',(OWNER,version,j.id,delta,now()))
    db.exec_driver_sql('INSERT OR REPLACE INTO profiles VALUES(?,?,?)',(OWNER,version,prefs.model_dump_json()))
    db.exec_driver_sql('INSERT INTO requests VALUES(?,?,?)',(OWNER,token,digest))
    return view(db,local)

@app.post('/api/v1/change')
def mutate(request:Request,data:dict):
    try:
        with session(True) as db:
            return change(db,data,local_time(request))
    except ValidationError as e:
        raise HTTPException(422,e.errors()[0]['msg'])
    except (KeyError,TypeError,AttributeError,csv.Error):
        raise HTTPException(422,'Invalid file or missing field')
    except ValueError as e:
        raise HTTPException(422,str(e))

dist=ROOT.parent/'web'/'dist'
if dist.exists():
    app.mount('/',StaticFiles(directory=dist,html=True),name='ui')
