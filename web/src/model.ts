export type Job = {
 id?:string;url:string;company:string;title:string;location:string;salary:string;workplace:string;source:string;
 contact:string;description:string;notes:string;entered?:string;applied:string|null;response:string|null;
 method:string;history:{stage:string;day:string}[];closed:boolean;stage?:string;xp?:number
}
export type Settings={daily:number;weekly:number;light:boolean;sound:boolean;portrait:string;cycles:number}
export type Rank = {
  name:string; start:number; end:number; target:number; remaining:number;
  status:'locked'|'current'|'completed'; days:number|null;
  divisions:{label:string;level:number;target:number}[]
}
export type Player={balance:number;ranks:Rank[];level:number;rank:string;current:number;remaining:number;total:number;cycle:number;cap:number;nextCap:number;week:number;today:number;streak:number}
export type State={version:number;today:string;settings:Settings;player:Player;jobs:Job[];methods:Record<string,number>;stages:Record<string,number>}
export const localDate=(d:Date)=>new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)
export function ago(n:number){const d=new Date();d.setDate(d.getDate()-n);return localDate(d)}
export function draft(link:string):Job{
 const url=new URL(link.trim())
 if(!['https:','http:'].includes(url.protocol)||url.username||url.password)throw Error('Use a full HTTP or HTTPS posting link.')
 const source=url.hostname.replace(/^www\./,'')
 const guess=source.split('.')[0],slug=url.pathname.split('/').filter(Boolean).pop()||''
 return {url:url.href,source,company:guess[0].toUpperCase()+guess.slice(1),title:/[a-z]{3}-[a-z]{3}/i.test(slug)?slug.replaceAll('-',' '):'Untitled role',location:'',notes:'',contact:'',description:'',workplace:'',salary:'',closed:false,applied:null,response:null,method:'Cold',history:[]}
}
export class ApiError extends Error{
 constructor(public detail:string|{duplicate:string;company:string;entered:string}){
 super(typeof detail==='string'?detail:'This posting may already exist.')
 }
}
export async function request<T>(path:string,body?:unknown):Promise<T>{
 const result=await fetch('/api/v1/'+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json','X-Quest':'1','X-Zone':Intl.DateTimeFormat().resolvedOptions().timeZone},body:body?JSON.stringify(body):undefined})
 if(!result.ok)throw new ApiError((await result.json()).detail)
 return result.json()
}
export type Preview=Partial<Pick<Job,'company'|'title'|'description'|'workplace'|'location'>> & {message:string}
export const preview=(url:string)=>request<Preview>('previews',{url})
export function enrich(job:Job,{message,...data}:Preview){
 const initial=draft(job.url)
 const next={...job}
 for(const key of Object.keys(data) as (keyof typeof data)[]){
   if(data[key]&&(!job[key]||job[key]===initial[key]))next[key]=data[key]!
 }
 return next
}
