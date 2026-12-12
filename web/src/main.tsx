import {useState,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {Button,Drawer,Snackbar,Alert,ThemeProvider,createTheme} from '@mui/material'
import {State,Job,draft,preview,enrich,request,ApiError} from './model'
import {Editor} from './Editor'
import {Hero,Preferences,Report} from './Player'
import './style.css'

// Remote HTTP origins can use getRandomValues even when randomUUID is unavailable.
function requestToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
}

type Notice={text:string;undo?:()=>void;edit?:Job;error?:boolean}
type Pane='portrait'|'settings'|Job|null
const pages=['Applications','Progress','Analytics']
const filters=['All','Saved','Applied','Interviewing','Outcomes','Unavailable']
function group(j:Job){
 if(!j.applied)return j.closed?5:1
 if(j.stage==='Applied')return 2
 return ['Screening','Interview','Final interview'].includes(j.stage!)?3:4
}
function chime(){
 const a=new AudioContext(),o=a.createOscillator(),g=a.createGain()
 o.connect(g).connect(a.destination);o.frequency.value=740;g.gain.value=.04
 g.gain.exponentialRampToValueAtTime(.001,a.currentTime+.22);o.start();o.stop(a.currentTime+.24);o.onended=()=>a.close()
}
function App(){
 const [state,set]=useState<State>(),live=useRef<State|undefined>(undefined)
 const [page,go]=useState(0),[pane,open]=useState<Pane>(null),[url,link]=useState('')
 const [filter,choose]=useState(0),[q,search]=useState(''),[sorted,sort]=useState(false)
 const [notice,show]=useState<Notice>(),[busy,wait]=useState(false),locked=useRef(false)
 const active=useRef<Pane>(null)
 function panel(value:Pane){active.current=value;open(value)}
 function accept(s:State){live.current=s;set(s);document.body.classList.toggle('light',s.settings.light)}
 function fail(e:unknown){show({text:e instanceof Error?e.message:'Something went wrong',error:true})}
 useEffect(()=>{
   const refresh=()=>request<State>('state').then(s=>{if(!locked.current&&!active.current&&s.version>=(live.current?.version??0))accept(s)}).catch(fail)
   refresh()
   const timer=setInterval(()=>{if(live.current?.today!==new Date().toLocaleDateString('sv-SE'))refresh()},60000)
   return ()=>clearInterval(timer)
 },[])
 if(!state)return <main><h2>{notice?.text||'Opening JobventureQuest…'}</h2>{notice&&<button onClick={()=>location.reload()}>Retry</button>}</main>
 const {jobs,settings,player,today}=state
 async function change(action:string,values:Record<string,unknown>,label:string,options:{undo?:()=>void;silent?:boolean;edit?:boolean}={}):Promise<State|undefined>{
   if(locked.current)return
   locked.current=true;wait(true)
   const current=live.current!
   try{
     const next=await request<State>('change',{action,...values,token:requestToken(),version:current.version})
     accept(next)
     if(!options.silent){
       panel(null)
       const delta=next.player.total-current.player.total
       const promoted=next.player.cycle===current.player.cycle && next.player.level>current.player.level &&
         next.player.ranks.find(r=>r.status==='current')?.name!==current.player.ranks.find(r=>r.status==='current')?.name
       const award=promoted?'◆ Promoted to '+next.player.rank+'! ':next.player.level>current.player.level?'◆ Level '+next.player.level+'! ':current.player.today<current.settings.daily&&next.player.today>=settings.daily?'◆ Daily goal! ':''
       const j=values.job as Job|undefined
       const edited=j?.id?next.jobs.find(x=>x.id===j.id):next.jobs[0]
       show({text:(action==='import'?label:award+label+(delta?' · '+(delta>0?'+':'')+delta+' XP':'')),undo:options.undo,edit:options.edit?edited:undefined})
       if(settings.sound&&delta>0&&action!=='import')try{chime()}catch{}
     }
     return next
   }catch(e){
     if(e instanceof ApiError&&typeof e.detail==='object'&&'duplicate' in e.detail){
       const {company,entered,duplicate}=e.detail
       if(confirm(company+' already has a matching entry from '+entered+'. Save another? Cancel to open the existing entry.')){
         locked.current=false
         return await change(action,{...values,allow:true},label,options) as State|undefined
       }
       panel(current.jobs.find(j=>j.id===duplicate)??null)
     }else fail(e)
   }finally{locked.current=false;wait(false)}
 }
 async function add(applied:boolean){
   try{
     const j=draft(url)
     if(applied){panel({...j,applied:today});return}
     const result=await change('save',{job:j},'Saved • Checking posting…',{edit:true})
     if(!result)return
     link('');choose(0);search('');sort(false)
     const saved=result.jobs[0],suggestion=await preview(saved.url)
     if(live.current?.version!==result.version||active.current||locked.current)return
     const enriched=enrich(saved,suggestion)
     if(JSON.stringify(enriched)!==JSON.stringify(saved))await change('save',{job:enriched},'',{silent:true})
     if(!active.current)show({text:suggestion.message,edit:live.current?.jobs.find(x=>x.id===saved.id)})
   }catch(e){fail(e)}
 }
 function remove(j:Job){change('delete',{id:j.id},'Job removed',{undo:()=>change('restore',{id:j.id},'Restored')})}
 async function restore(file:File){
   try{
     const content=await file.text()
     const r=await request<{count:number;skipped:number;replace:boolean}>('change',{token:requestToken(),version:live.current!.version,action:'inspect',file:content})
     if(confirm(r.replace?'Replace your profile with '+r.count+' backup records? A safety copy will be saved locally.':'Add '+r.count+' jobs and skip '+r.skipped+' existing IDs?')){
       await change('import',{file:content,replace:r.replace},'Import complete');choose(0);search('')
     }
   }catch(e){fail(e)}
 }
 const filtered=jobs.filter(j=>(!filter||group(j)===filter)&&(j.company+' '+j.title+' '+j.location).toLowerCase().includes(q.toLowerCase()))
 if(sorted)filtered.sort((a,b)=>(b.applied||'').localeCompare(a.applied||''))
 const close=()=>panel(null)
 return <ThemeProvider theme={createTheme({palette:{mode:settings.light?'light':'dark',primary:{main:'#ac211b'}},typography:{fontFamily:'Segoe UI, sans-serif'}})}>
 <header><div className="wrap"><div className="brand flex"><img src="/ClassPortal.png" alt="" width={36} height={36} style={{objectFit:"contain"}} /><div>Jobventure<span>Quest</span></div></div>
 <nav>{pages.map((name,i)=><button className={i===page?'on':''} key={name} onClick={()=>go(i)}>{name}</button>)}</nav>
 <div className="end flex"><button className="bare" aria-label="Switch theme" onClick={()=>change('settings',{settings:{...settings,light:!settings.light}},'Theme updated')}>☀</button>
 <button className="bare" aria-label="Settings" onClick={()=>panel('settings')}>⚙</button></div></div></header>
 <main><h1>{pages[page]}</h1><Hero roadmap={()=>{
   go(1)
   requestAnimationFrame(()=>document.getElementById('rank-heading')?.focus({preventScroll:true}))
   window.scrollTo(0,0)
 }} data={state} open={()=>panel('portrait')}/>
 {page!==0?<Report data={state} progress={page===1} prestige={()=>{if(confirm('Start a new cycle at '+player.nextCap+' XP? Your lifetime progress stays.'))change('prestige',{},'Prestige unlocked')}}/>:<>
 <form className="quick panel" onSubmit={e=>{e.preventDefault();add(false)}}>
 <span className="gold">↗</span><input type="url" required placeholder="Paste a job link…" aria-label="Job posting URL" value={url} onChange={e=>link(e.target.value)}/>
 <Button className="primary" variant="contained" type="submit" disabled={busy}>Save job</Button>
 <button type="button" disabled={busy} onClick={()=>add(true)}>Already applied</button></form>
 <section className="panel"><div className="tools flex"><div className="tabs">{filters.map((name,i)=><button key={name} onClick={()=>choose(i)} className={filter===i?'on':''}>{name} {i?jobs.filter(j=>group(j)===i).length:jobs.length}</button>)}</div>
 <input className="end" type="search" placeholder="Search jobs…" aria-label="Search jobs" value={q} onChange={e=>search(e.target.value)}/></div>
 <div className="grid labels"><span>Role / Company</span><span>Status</span><span>Method</span><span><button className="bare" style={{padding:0,fontSize:'inherit'}} onClick={()=>sort(!sorted)}>APPLIED {sorted?'↓':'↕'}</button></span><span>XP</span><span className="right">Actions</span></div>
 {!filtered.length&&<div className="empty"><h2>{jobs.length?'No matching jobs':'Save your first opening'}</h2><p>{jobs.length?'Try another filter or search.':'Paste a posting link above. Save it for later or log a job you’ve already applied to.'}</p></div>}
 {filtered.map(j=><div className="grid" key={j.id}>
 <button className="role flex" onClick={()=>panel(j)}><span className="logo">{j.company[0].toUpperCase()}</span><span>{j.title}<small>{[j.company,j.location].filter(Boolean).join(' · ')}</small></span></button>
 <button className={'chip s'+group(j)} onClick={()=>panel(j)}>{j.stage}</button><span className="muted">{j.applied?j.method:'—'}</span>
 <span className="muted">{j.applied===today?'Today':j.applied||'—'}</span><span className="xp">{j.xp?'+'+j.xp:'—'}</span>
 <div className="actions">{!j.closed&&<a target="_blank" rel="noreferrer" className={j.applied?'bare':'primary'} href={j.url}>{j.applied?'Open':'Apply'} ↗</a>}
 {!j.applied&&!j.closed?<button title="Record a cold submission today" disabled={busy} onClick={()=>change('save',{job:{...j,applied:today}},'Applied today · Cold',{edit:true,undo:()=>change('save',{job:j},'Submission undone')})}>Applied</button>:<button onClick={()=>panel(j)}>Update</button>}</div></div>)}
 </section><div className="foot flex"><small>Applied records a cold submission today. Edit the role to change method or date.</small><button className="end bare" onClick={()=>panel('settings')}>Import / Export</button></div>
 </>}</main>
 <Drawer anchor="right" open={!!pane} onClose={close} slotProps={{paper:{sx:{background:'var(--card)',color:'var(--text)',maxWidth:'100vw'}}}}>
 {pane&&(typeof pane==='string'?<Preferences data={state} portrait={pane==='portrait'} close={close} save={s=>change('settings',{settings:s},'Settings saved')} restore={restore}/>:<Editor initial={pane} key={pane.id||pane.url} state={state} busy={busy} close={close} remove={()=>remove(pane)} save={job=>{change('save',{job},'Changes saved',{undo:pane.id?()=>change('save',{job:pane},'Edit undone'):undefined}).then(s=>{if(s&&!job.id){link('');choose(0);search('')}})}}/>)}
 </Drawer>
 <Snackbar open={!!notice} key={notice?.text} autoHideDuration={8500} onClose={(_,reason)=>{if(reason!=='clickaway')show(undefined)}}><Alert className={notice?.text.startsWith('◆ Promoted')?'promotion':''} severity={notice?.error?'error':'success'} sx={{background:'#46130f',color:'#fff1d0',border:'1px solid #bd893c'}} action={<>{notice?.edit&&<button onClick={()=>{panel(notice.edit!);show(undefined)}}>Edit</button>}{notice?.undo&&<button onClick={notice.undo}>Undo</button>}<button aria-label="Dismiss" onClick={()=>show(undefined)}>×</button></>}>{notice?.text}</Alert></Snackbar>
 </ThemeProvider>
}
createRoot(document.getElementById('root')!).render(<App/>)
