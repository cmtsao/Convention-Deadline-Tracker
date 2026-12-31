import React, {useState} from 'react'
import {createRoot} from 'react-dom/client'
import {Tent, Bookmark, Plus, Search, MapPin, ArrowUpRight, CalendarDays, X, ArrowDownWideNarrow} from 'lucide-react'
import registry from '../data/conventions.json'
import './style.css'

const demo = !registry.length
const rows = demo ? [
 ['Peach City Expo','Atlanta, GA','Anime','Southeast'],
 ['Ink & Orbit','Brooklyn, NY','Comics','Northeast'],
 ['Lakefront Con','Chicago, IL','Gaming','Midwest'],
 ['Paper Crane Fest','Seattle, WA','Anime','West'],
 ['Tiny Press Fair','Portland, OR','Zines','West'],
 ['Pixel Parade','Boston, MA','Gaming','Northeast']
].map(([name,city,type,region],i)=>{
 const date = new Date()
 date.setDate(date.getDate()+[3,8,14,25,39,50][i])
 return {name,city,type:[type],region,id:'demo-'+i,current_cycle:{status:i===3?'upcoming':'open',close_date:i===5?null:date.toLocaleDateString('sv-SE')}}
}) : registry
const endpoint=import.meta.env.VITE_FEEDBACK_URL
function status(c){
 const today=new Date().toLocaleDateString('sv-SE',{timeZone:c.timezone||undefined})
 if(c.close_date && c.close_date<today) return 'Closed'
 if(c.open_date>today) return 'Upcoming'
 return ({open:'Open',closed:'Closed',upcoming:'Upcoming',waitlist:'Waitlist'})[c.status] || 'TBD'
}
function Feedback({subject,close}){
 const [state,set]=useState('')
 async function submit(e){
  e.preventDefault()
  const message=e.target.message.value.trim()
  if(!message)return
  set('Sending…')
  try{
   const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({subject,message})})
   if(!r.ok)throw Error()
   set('Sent')
  }catch{set('Could not send. Please try again later.')}
 }
 return <div className="shade"><section role="dialog" aria-modal="true" aria-label={subject}>
 <button className="right" aria-label="Close" onClick={close}><X/></button><h2>{subject}</h2>
 {state==='Sent'?<p>Thanks! Your note was sent for review.</p>:<form onSubmit={submit}>
 <label>Include the convention name, city, and official link or correction.
 <textarea autoFocus required maxLength={1200} name="message"/></label>
 {endpoint?<button className="primary" disabled={state==='Sending…'}>Send feedback</button>:<p>Feedback is offline until the Cloudflare Worker is connected.</p>}
 <p role="status">{state}</p></form>}</section></div>
}
function App(){
 const [saved,save]=useState(()=>JSON.parse(localStorage.getItem('scout')||'[]'))
 const [only,filter]=useState(false),[q,search]=useState(''),[region,choose]=useState(''),[sort,order]=useState('Deadline'),[modal,show]=useState('')
 function toggle(id){
  const next=saved.includes(id)?saved.filter(x=>x!==id):[...saved,id]
  save(next);localStorage.setItem('scout',JSON.stringify(next))
 }
 const visible=rows.filter(r=>(!only||saved.includes(r.id))&&(!region||region===r.region)&&
 [r.name,r.city,...r.type].join(' ').toLowerCase().includes(q.trim().toLowerCase()))
 const key=r=>sort==='Name'?r.name:(status(r.current_cycle)==='Closed'?'z':'')+(r.current_cycle.close_date||'x')
 visible.sort((a,b)=>key(a).localeCompare(key(b)))
 return <><header><nav><strong><Tent size={32}/> Alley Scout</strong>
 <button className="primary" onClick={()=>show('Suggest a convention')}><Plus/> Suggest a con</button></nav></header>
 <main><aside><div className="eyebrow">✦ &nbsp; ARTIST ALLEY TRACKER</div>
 <h1>Application deadlines<span>.</span></h1>
 <p>Find conventions and save your favorites on this device.</p></aside>
 <div className="tabs">{['All conventions','Saved'].map((x,i)=><button key={x} className={only===!!i?'active':''} onClick={()=>filter(!!i)}>
 {i?<Bookmark/>:<CalendarDays/>}{x} <small>{rows.filter(r=>!i||saved.includes(r.id)).length}</small></button>)}
 {demo&&<b>Sample data</b>}</div>
 <div className="tools"><label><Search/><input type="search" placeholder="Search by convention, city, or type" value={q} onChange={e=>search(e.target.value)}/></label>
 <label><MapPin/><select aria-label="Region" onChange={e=>choose(e.target.value)}><option value="">All regions</option>{[...new Set(rows.map(r=>r.region))].sort().map(x=><option key={x}>{x}</option>)}</select></label>
 <label><ArrowDownWideNarrow/><select aria-label="Sort by" onChange={e=>order(e.target.value)}><option>Deadline</option><option>Name</option></select></label></div>
 <div className="list"><div className="row head"><div>Convention</div><div>City</div><div>Apply by</div><div>Status</div></div>
 {visible.map(({id,name,city,type,alley_url,current_cycle:c})=>{
 const s=status(c), marked=saved.includes(id)
 return <div className={'row '+s} key={id}><div><strong>{alley_url?<a href={c.source_url||alley_url} target="_blank" rel="noreferrer">{name} <ArrowUpRight size={15}/></a>:name}</strong>
 <sub>{type.join(' • ')}</sub></div><div>{city}</div>
 <div><strong>{c.close_date?new Date(c.close_date+'T00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):'TBD'}</strong>
 {!demo&&<sub>{c.last_verified?'Verified '+c.last_verified:'Unverified'}</sub>}</div>
 <div><em>● &nbsp;{s}</em></div><button aria-label={'Save '+name} aria-pressed={marked} onClick={()=>toggle(id)}><Bookmark fill={marked?'currentColor':'none'}/></button>
 {!demo&&<button className="report" onClick={()=>show('Report an update • '+name)}>Report an update</button>}</div>})}
 {!visible.length&&<p>{only&&!rows.some(r=>saved.includes(r.id))?'Use the bookmark beside a convention to save it here.':'No matches. Try another city or region.'}</p>}</div>
 {demo&&<p>These fictional listings demonstrate the tracker. Dates are illustrative.</p>}
 </main>{modal&&<Feedback subject={modal} close={()=>show('')}/>}</>
}
createRoot(document.getElementById('root')).render(<App/>)