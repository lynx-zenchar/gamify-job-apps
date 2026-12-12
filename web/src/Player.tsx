import {RankRoadmap} from './RankRoadmap'
import {rankSeal} from './rankSeal'
export {rankSeal} from './rankSeal'
import {State,ago,Settings} from './model'
import {useState} from 'react'
import {Button} from '@mui/material'

export function Track({value,max}:{value:number;max:number}){
 return <div className="track"><i style={{width:Math.min(100,value/(max||1)*100)+'%'}}/></div>
}
export function Hero({data,open,roadmap}:{data:State;open:()=>void;roadmap:()=>void}){
 const {player:p,settings:s}=data
 const next=p.ranks.find(r=>r.status==="locked")
 return <section className="hero">
 <div className="flex"><button className="portrait" onClick={open}><img alt="My character" src={s.portrait||'/hood.svg'}/><span>{s.portrait?'View character':'+ Add image'}</span></button>
 <button className="crest" aria-label="View rank progression" onClick={roadmap}><img alt="" src={rankSeal(p.rank)}/></button>
 <div className="grow"><small>LEVEL {p.level} {p.cycle>0&&' · P'+p.cycle}</small><b>{p.rank}</b>
 <Track value={p.remaining?p.current:1} max={p.remaining+p.current}/><small>{p.remaining?p.remaining+' XP to level '+(p.level+1):'MAX'}</small>
 <button className="rankLink" onClick={roadmap}>{next?next.remaining.toLocaleString()+' XP to '+next.name:'View all ranks'} ›</button></div></div>
 <div><small>Today</small><b>{p.today} <span>{[0,6].includes(new Date().getDay())?'weekend':'/ '+s.daily}</span></b><Track value={p.today} max={[0,6].includes(new Date().getDay())?1:s.daily}/></div>
 <div><small>This week</small><b>{p.week} <span>/ {s.weekly}</span></b><Track value={p.week} max={s.weekly}/></div>
 <div><small>Current streak</small><b>{p.streak} {p.streak===1?'day':'days'}</b><small>{p.total.toLocaleString()} lifetime XP</small></div>
 </section>
}
export function Preferences({data,portrait,save,restore,close}:{data:State;portrait:boolean;save:(s:Settings)=>void;restore:(f:File)=>void;close:()=>void}){
 const [s,set]=useState(data.settings),[error,err]=useState('')
 async function file(f:File){
  try{
   if(f.size>8388608||!['image/png','image/jpeg','image/webp'].includes(f.type))throw Error()
   const img=await createImageBitmap(f),c=document.createElement('canvas'),scale=Math.min(1,960/Math.max(img.width,img.height))
   c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale))
   c.getContext('2d')!.drawImage(img,0,0,c.width,c.height);img.close()
   const portrait=c.toDataURL('image/webp',.88)
   if(!portrait.startsWith('data:image/webp'))throw Error()
   set(prev=>({...prev,portrait}));err('')
  }catch{err('Choose a valid PNG, JPG or WebP up to 8 MB.')}
 }
 return <form className="entry" onSubmit={e=>{e.preventDefault();save(s)}}>
 <div className="flex"><h2>{portrait?'My character':'Settings'}</h2><button className="bare end" type="button" onClick={close}>Close</button></div>
 {portrait?<><div className="full"><img alt="Character preview" src={s.portrait||'/hood.svg'}/></div>
 <label className="upload">Choose image<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{if(e.target.files?.[0])file(e.target.files[0])}}/></label>
 <small>{error||'A resized copy is saved in your local database and JSON backup.'}</small>
 {s.portrait&&<button type="button" onClick={()=>set({...s,portrait:''})}>Remove image</button>}</>:<>
 <label>Weekday goal<input required type="number" min={1} max={999} value={s.daily||''} onChange={e=>set({...s,daily:+e.target.value})}/></label>
 <label>Weekly goal<input required type="number" min={1} max={9999} value={s.weekly||''} onChange={e=>set({...s,weekly:+e.target.value})}/></label>
 <label className="check"><input type="checkbox" checked={s.sound} onChange={e=>set({...s,sound:e.target.checked})}/>Reward sounds</label>
 </>}
 <Button className="primary" variant="contained" type="submit">Save settings</Button>
 {!portrait&&<><hr/><h3>Data and backups</h3><div className="flex"><a href="/api/v1/exports/csv">Export CSV</a><a href="/api/v1/exports/json">Backup JSON</a></div>
 <small>CSV adds new IDs. JSON replaces this profile after confirmation. Backups include removed jobs.</small>
 <label className="upload">Review CSV or JSON<input type="file" accept=".csv,.json" onChange={e=>{if(e.target.files?.[0])restore(e.target.files[0]);e.target.value=''}}/></label></>}
 </form>
}
const counts=(keys:string[])=>keys.reduce<Record<string,number>>((r,k)=>{r[k]=(r[k]||0)+1;return r},{})
export function Report({data,progress,prestige}:{data:State;progress:boolean;prestige:()=>void}){
 const jobs=data.jobs.filter(j=>j.applied),p=data.player,days=counts(jobs.map(j=>j.applied!))
 const interviews=jobs.filter(j=>j.history.some(h=>['Interview','Final interview'].includes(h.stage)))
 const offers=jobs.filter(j=>j.history.some(h=>['Offer','Accepted'].includes(h.stage)))
 const rate=(n:number,total=jobs.length)=>total?n+'/'+total+' · '+Math.round(n*100/total)+'%':'—'
 const cards=(values:Record<string,string|number>)=><div className="cards">{Object.entries(values).map(([k,v])=><div key={k} className="panel pad"><small>{k}</small><b>{v}</b></div>)}</div>
 const chart=(title:string,list:string[])=><section className="panel pad stack"><h2>{title}</h2>{Object.entries(counts(list)).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([k,n])=><div className="cardtext" key={k}>{k} · {n}<Track value={n} max={list.length}/></div>)}</section>
 const replies=jobs.filter(j=>j.response)
 const badge=(v:unknown)=>v?'◆ Earned':'◇ Locked'
 return progress?<div className="stack">
 <RankRoadmap data={data}/>
 {cards({'Best day':Math.max(0,...Object.values(days)),'Cycle target':p.cap.toLocaleString()+' XP','Next prestige':p.nextCap.toLocaleString()+' XP'})}
 {p.level===100&&<button className="primary" onClick={prestige}>Start prestige {p.cycle+1}</button>}
 <section className="panel pad stack"><h2>Submission activity</h2><div className="heat">{Array.from({length:182},(_,i)=>ago(181-i)).map(day=><i key={day} title={day+' · '+(days[day]||0)} style={{opacity:Math.min(1,.13+.2*(days[day]||0))}}/>)}</div><small>Last 26 weeks · Brighter squares mean more submissions</small></section>
 <h2>Achievements</h2>{cards({'First application':badge(jobs.length),'First referral':badge(jobs.some(j=>j.method==='Referral')),'First interview':badge(interviews.length),'Seven days':badge(Object.keys(days).some(d=>Array.from({length:7},(_,n)=>new Date(Date.parse(d)-n*86400000).toISOString().slice(0,10)).every(k=>days[k])))})}
 </div>:<div className="stack">
 {cards({'Submitted':jobs.length,'Responses':rate(replies.length),'Interviews':rate(interviews.length),'Offers':rate(offers.length),'Average days to reply':replies.length?(replies.reduce((sum,j)=>sum+(Date.parse(j.response!)-Date.parse(j.applied!))/86400000,0)/replies.length).toFixed(1):'—'})}
 {cards(Object.fromEntries(Object.keys(data.methods).map(m=>[m+' · interview rate',rate(interviews.filter(j=>j.method===m).length,jobs.filter(j=>j.method===m).length)])))}
 <div className="cards">{chart('Methods',jobs.map(j=>j.method))}{chart('Pipeline',jobs.map(j=>j.stage!))}{chart('Companies',jobs.map(j=>j.company))}{chart('Sources',jobs.map(j=>j.source||'Unknown'))}</div></div>
}
