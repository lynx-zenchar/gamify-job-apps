import {useEffect, useRef, useState} from 'react'
import {Dialog} from '@mui/material'
import type {Player, Rank, State} from './model'
import {rankSeal} from './rankSeal'
import './roadmap.css'

const fmt = (value: number) => value.toLocaleString()
const percent = (value: number, max: number) => max ? Math.min(100, Math.floor(100 * value / max)) : 100
const eta = (r: Rank) => r.days ? '≈ ' + fmt(r.days) + (r.days === 1 ? ' day' : ' days') : '—'
const range = (r: Rank) => 'Lv. ' + r.start + (r.end !== r.start ? '–' + r.end : '')
const progress = (p: Player, r: Rank) => percent(p.balance, r.target)

function Meter({label, amount, value, max}: {label:string; amount:string; value:number; max:number}) {
  const pct = percent(value,max)
  return <div className="rankMeter">
    <div><b>{label}</b><strong>{pct}%</strong></div>
    <div className="track" role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <i style={{width: pct + '%'}}/>
    </div>
    <small>{amount}</small>
  </div>
}

export function RankRoadmap({data}: {data:State}) {
  const {player:p, methods} = data
  const index = p.ranks.findIndex(r=>r.status==='current')
  const rank = p.ranks[index], next = p.ranks[index+1]
  const [selection, select] = useState<number|null>(null)
  const selected = selection === null ? null : p.ranks[selection]
  const rail = useRef<HTMLDivElement>(null)
  useEffect(()=>{
    const el = rail.current
    if(el) el.scrollLeft = el.scrollWidth * (index + .5) / p.ranks.length - el.clientWidth / 2
  },[index])
  const fraction = next ? (p.balance-rank.target)/(next.target-rank.target) : 0
  const fill = 100 * (index+fraction)/(p.ranks.length-1)
  return <>
    <section className="panel roadmap" aria-labelledby="rank-heading">
      <div className="mapHead">
        <h2 id="rank-heading" tabIndex={-1}>Rank progression</h2>
        <span>Prestige {p.cycle}</span>
      </div>
      <div className="rankScroll" ref={rail}>
        <div className="rankRail">
          <div className="rankLine"><i style={{width:fill+'%'}}/></div>
          {p.ranks.map((r,i)=><button key={r.name} className={'rankNode '+r.status}
            aria-current={r.status==='current'?'step':undefined}
            aria-label={r.name+', '+r.status+', level '+r.start} onClick={()=>select(i)}>
            <img src={rankSeal(r.name)} alt=""/>
            <i aria-hidden="true"/>
            <b>{r.name}</b>
            <small>Lv. {r.start}</small>
            <span>{r.status==='current'?'You are here':r.status==='completed'?'✓ Reached':
              <><svg width="10" height="12" viewBox="0 0 10 12" fill="currentColor"><path d="M1 5H9V12H1Z"/><path d="M2.5 6V4a2.5 2.5 0 0 1 5 0v2" stroke="currentColor" strokeWidth="1.5" fill="none"/></svg> {fmt(r.remaining)} XP</>}</span>
          </button>)}
        </div>
      </div>
      <small className="rankHint">Select a seal for divisions and effort estimates. Locked ranks show XP remaining.</small>
      <div className="rankMeters">
        <Meter label={next?rank.name+' → '+next.name:'Mythical Immortal'}
          amount={next?fmt(next.remaining)+' XP to promotion':'Highest rank reached'}
          value={p.balance-rank.target} max={next?next.target-rank.target:0}/>
        <Meter label="Level 100" amount={fmt(p.balance)+' / '+fmt(p.cap)+' cycle XP'} value={p.balance} max={p.cap}/>
      </div>
    </section>
    <section className="panel rankTable">
      <h2>Rank targets</h2>
      <div className="tableScroll">
        <table><thead><tr>{['Rank','Levels','Target XP','XP left','To target','Cold applications','Time left'].map(t=><th key={t}>{t}</th>)}</tr></thead>
        <tbody>{p.ranks.map((r,i)=><tr key={r.name} className={r.status}>
          <th scope="row"><button onClick={()=>select(i)}>{r.name}<small>{r.status}</small></button></th>
          <td>{range(r)}</td><td>{fmt(r.target)}</td><td>{fmt(r.remaining)}</td>
          <td>{progress(p,r)}%</td><td>{Math.ceil(r.remaining/methods.Cold)}</td><td>{eta(r)}</td>
        </tr>)}</tbody></table>
      </div>
      <small>Targets use this prestige cycle’s XP. Application counts assume cold submissions only. Time estimates use net XP across the last 28 full days, including inactive days. A dash means the target is reached or there’s no reliable pace yet.</small>
    </section>
    <Dialog open={!!selected} onClose={()=>select(null)} aria-labelledby="tier-title"
      slotProps={{paper:{sx:{background:'var(--card)',color:'var(--text)',width:440,borderRadius:3}}}}>
      {selected&&<div className="rankDetail">
        <div className="flex"><small>{range(selected)} · {selected.status}</small><button className="end bare" onClick={()=>select(null)}>Close</button></div>
        <img src={rankSeal(selected.name)} alt=""/>
        <h2 id="tier-title">{selected.name}</h2>
        <Meter label={fmt(selected.target)+' XP target'} amount={fmt(p.balance)+' cycle XP · '+fmt(selected.remaining)+' XP left'} value={p.balance} max={selected.target}/>
        {selected.remaining>0&&<>
          <h3>Estimated effort</h3>
          {['Cold','Referral','Networking'].map(method=><div key={method} className="rankPair">{method} applications <b>{fmt(Math.ceil(selected.remaining/methods[method]))}</b></div>)}
          <small>Each estimate assumes only that method, without milestone bonuses.</small>
          <div className="rankPair">At your 28-day pace <b>{eta(selected)}</b></div>
        </>}
        <h3>{selected.start<76?'Divisions':'Star milestones'}</h3>
        {selected.divisions.map(d=><div className="rankPair" key={d.level}>
          <span>{d.label}<small>Level {d.level}</small></span>
          <b>{fmt(d.target)} XP {p.balance>=d.target?'✓':''}</b>
        </div>)}
      </div>}
    </Dialog>
  </>
}
