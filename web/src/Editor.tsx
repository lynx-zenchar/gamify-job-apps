import {useState} from 'react'
import {Button} from '@mui/material'
import {Job,State,preview,enrich} from './model'

type Props={initial:Job;state:State;busy:boolean;save:(job:Job)=>void;remove:()=>void;close:()=>void}
export function Editor({initial,state,busy,save,remove,close}:Props){
 const [job,set]=useState(initial)
 const [status,stage]=useState(initial.stage==='Unavailable'?'Saved':initial.stage|| (initial.applied?'Applied':'Saved'))
 const [day,setDay]=useState(state.today)
 const [info,message]=useState('')
 const [loading,wait]=useState(false)
 const previous=job.history.at(-1)?.stage||'Applied'
 const patch=(values:Partial<Job>)=>set(old=>({...old,...values}))
 async function check(){
  wait(true)
  try{const result=await preview(job.url);set(old=>enrich(old,result));message(result.message)}
  catch{message('Enter details manually.')}finally{wait(false)}
 }
 const field=(name:keyof Job,label:string,required=false)=><label>{label}<input required={required} value={String(job[name]??'')} onChange={e=>patch({[name]:e.target.value})}/></label>
 function submit(){
  if(status==='Saved'){
    if(initial.applied&&!confirm('Return to saved and clear submission history and XP?'))return
    save({...job,applied:null,response:null,history:[]})
  }else{
    const history=status===previous?job.history:[...job.history,{stage:status,day}]
    save({...job,history,applied:job.applied||state.today})
  }
 }
 return <form className="entry" onSubmit={e=>{e.preventDefault();submit()}}>
 <div className="flex"><h2>{job.id?'Job details':'Log application'}</h2><button type="button" className="end bare" onClick={close}>Close</button></div>
 <div className="flex"><a target="_blank" rel="noreferrer" href={job.url}>Open posting ↗</a><button type="button" disabled={loading} onClick={check}>{loading?'Checking…':'Check posting'}</button></div>
 <small>{info||'Check posting fills missing fields when metadata is available.'}</small>
 {field('company','Company',true)}{field('title','Role',true)}
 <label>Status<select value={status} onChange={e=>stage(e.target.value)}>{Object.keys(state.stages).map(s=><option key={s}>{s}</option>)}</select></label>
 {status!=='Saved'&&<>
 <div className="line"><label>Date applied<input type="date" required max={state.today} value={job.applied??state.today} onChange={e=>patch({applied:e.target.value})}/></label>
 <label>Method<select value={job.method} onChange={e=>patch({method:e.target.value})}>{Object.entries(state.methods).map(([s,n])=><option key={s} value={s}>{s} · {n} XP</option>)}</select></label></div>
 {status!==previous&&<label>Stage date<input required type="date" max={state.today} value={day} onChange={e=>setDay(e.target.value)}/></label>}
 <label>First employer response<input type="date" max={state.today} value={job.response??''} onChange={e=>patch({response:e.target.value||null})}/></label>
 {job.history.map((h,i)=><div key={i} className="flex">{h.day} · {h.stage}<button type="button" className="bare end" onClick={()=>{const history=job.history.filter((_,k)=>k!==i);patch({history});stage(history.at(-1)?.stage||'Applied')}}>Remove event</button></div>)}
 </>}
 <label className="check"><input type="checkbox" checked={job.closed} onChange={e=>patch({closed:e.target.checked})}/>Posting no longer available</label>
 <Button className="primary" variant="contained" type="submit" disabled={busy}>Save changes</Button>
 <details><summary>Location, salary, contact and notes</summary><div className="stack">
 {field('location','Location')}{field('workplace','Workplace')}{field('salary','Salary')}{field('source','Source')}{field('contact','Referral contact')}
 <label>Notes<textarea value={job.notes} onChange={e=>patch({notes:e.target.value})}/></label>
 <label>Description snapshot<textarea value={job.description} onChange={e=>patch({description:e.target.value})}/></label></div></details>
 {job.entered&&<small>Entered {new Date(job.entered).toLocaleString()}</small>}
 {job.id&&<button type="button" disabled={busy} onClick={remove}>Remove job</button>}
 </form>
}
