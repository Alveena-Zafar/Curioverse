import React,{useEffect,useRef,useState,useCallback} from 'react';
import {NavLink,Route,Routes,Navigate,Link,useSearchParams,useLocation} from 'react-router-dom';
import {Heart,Repeat2,Scale,ArrowDownToLine,SkipForward,Bookmark,Share2,EyeOff,Volume2,Compass,Network,FlaskConical,Settings as Cog,SlidersHorizontal,User} from 'lucide-react';
import Art from './Art.jsx';import {api,uid,guestId,getAuth} from './api.js';import {usePrefs} from './prefs.js';
const U=uid(),TOPICS=['Artificial Intelligence','Psychology','Space','Science','Technology','History','Philosophy','Cybersecurity','Human Behavior','Design','Environment','Economics'];
const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.motion==='reduce';
const Bar=({b})=><details className="why"><summary>Score breakdown</summary><table><tbody>{Object.entries(b).map(([k,v])=><tr key={k}><th scope="row">{k==='N'?'N (penalty)':k}</th><td>{v}</td></tr>)}</tbody></table></details>;

function Quiz({c,onDone}){const[a,setA]=useState(null),q=c.quiz;
  return <div><div className="opts" role="group" aria-label="Answer options">{q.options.map((o,i)=>
    <button key={o} disabled={a!==null} data-state={a!==null&&(i===q.answer?'right':i===a?'wrong':'')} onClick={()=>{setA(i);onDone(q.answer===null?'explore':i===q.answer?'quiz_correct':'quiz_wrong')}}>{o}{a!==null&&q.answer!==null&&(i===q.answer?' (correct)':i===a?' (your answer)':'')}</button>)}</div>
    <p role="status" style={{marginTop:'1rem'}}>{a!==null&&q.explain}</p></div>}

function Card({c,onAct,next}){const[saved,setSaved]=useState(false),[liked,setLiked]=useState(false),[note,setNote]=useState('');
  const act=(a,m)=>{onAct(c,a);setNote(m||'');if(a==='skip')next()};
  const share=async()=>{const u=location.origin+'/feed#'+c.id;try{navigator.share?await navigator.share({title:c.title,url:u}):await navigator.clipboard.writeText(u);setNote('Link ready to share')}catch{setNote('Could not share here')}};
  const speak=()=>{if(!('speechSynthesis' in window))return setNote('Read aloud is not available in this browser');speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(c.title+'. '+c.body))};
  return <article className={'card t-'+c.type} id={c.id} aria-labelledby={'h-'+c.id}>
    <Art cat={c.category} id={c.id}/>
    <div className="meta"><b>{c.category}</b>{c.source&&<a href={c.source.url} target="_blank" rel="noopener noreferrer">External: {c.source.name} (live, opens in a new tab)</a>}<span>{({spark:'Spark',deep:'Deep dive',challenge:'Mind challenge',connection:'Connection'})[c.type]}</span><span>Level {c.depth}</span><span>{c.mode==='visual'?'Visual explainer (full text below)':'Text'}</span>
      {c.perspective!=='neutral'&&<span>Perspective: {c.perspective==='pro'?'supporting':'alternative'}</span>}</div>
    <h2 id={'h-'+c.id}>{c.title}</h2>
    {c.type==='connection'&&<div className="pair" aria-label={'Connects '+c.links.join(' and ')}><span>{c.links[0]}</span><i aria-hidden="true"/><span>{c.links[1]}</span></div>}
    <p>{c.body}</p>
    {c.quiz&&<Quiz c={c} onDone={a=>onAct(c,a)}/>}
    <div className="actions" role="group" aria-label={'Actions for '+c.title}>
      <button aria-pressed={liked} onClick={()=>{setLiked(true);act('like','Liked: more like this will rank higher')}} aria-label="Like"><Heart size={18} fill={liked?'currentColor':'none'}/><span>{liked?'Liked':'Like'}</span></button>
      <button onClick={()=>act('echo','Echo: showing more like this')} aria-label="Echo"><Repeat2 size={18}/><span>Echo</span></button>
      <button className="rose" onClick={()=>act('challenge','Challenge: showing an alternative view. Your topic interest is kept')} aria-label="Challenge"><Scale size={18}/><span>Challenge</span></button>
      <button onClick={()=>act('deeper','Deeper: opening more detail')} aria-label="Deeper"><ArrowDownToLine size={18}/><span>Deeper</span></button>
      <button aria-pressed={saved} onClick={()=>{setSaved(true);act('save','Saved')}} aria-label="Save"><Bookmark size={18}/><span>{saved?'Saved':'Save'}</span></button>
      <button onClick={share} aria-label="Share"><Share2 size={18}/><span>Share</span></button>
      <button onClick={speak} aria-label="Read aloud"><Volume2 size={18}/><span>Read aloud</span></button>
      <button onClick={()=>act('skip','Skipped: not treated as a dislike')} aria-label="Skip"><SkipForward size={18}/><span>Skip</span></button>
      <button className="rose" onClick={()=>act('show_less',`Showing less ${c.category}`)} aria-label="Show less"><EyeOff size={18}/><span>Show less</span></button></div>
    <p className="why" role="status">{note||c.why}</p>
    <details className="why"><summary>Why am I seeing this?</summary><p>{c.why}</p></details><Bar b={c.breakdown}/></article>}

function Onboard({done}){const[sel,setSel]=useState([]);
  const go=async()=>{if(sel.length)await api(`/profile/${U}/interests`,{method:'PATCH',body:{interests:sel}});localStorage.setItem('cv-onboard','1');done()};
  return <div className="over" role="dialog" aria-modal="true" aria-labelledby="ob"><h1 id="ob">What pulls you in?</h1><p>Pick any topics to start with. You can change them later, or skip and let your activity decide.</p>
    <div className="chips" role="group" aria-label="Topics">{TOPICS.map(t=><button key={t} aria-pressed={sel.includes(t)} onClick={()=>setSel(s=>s.includes(t)?s.filter(x=>x!==t):[...s,t])}>{t}</button>)}</div>
    <div className="actions"><button className="primary" onClick={go}>{sel.length?'Start with these':'Start exploring'}</button><button onClick={()=>{localStorage.setItem('cv-onboard','1');done()}}>Skip for now</button></div></div>}

function Feed(){const[items,setItems]=useState(null),[err,setErr]=useState(''),[toast,setToast]=useState(''),[ob,setOb]=useState(!localStorage.getItem('cv-onboard')),[sp]=useSearchParams(),topic=sp.get('topic'),box=useRef();
  const load=useCallback(()=>api(`/feed/${U}?limit=12${topic?'&topic='+encodeURIComponent(topic):''}`).then(r=>setItems(r.items)).catch(e=>setErr(e.message)),[topic]);
  useEffect(()=>{if(!ob)load()},[ob,load]);
  const next=id=>{const el=document.getElementById(id)?.nextElementSibling;el?.scrollIntoView({behavior:reduce()?'auto':'smooth'})};
  const onAct=async(c,action)=>{const gain={challenge:2,deeper:2,quiz_correct:2,explore:1,echo:1,like:1,save:1}[action];if(gain)localStorage.setItem('cv-xp',(+localStorage.getItem('cv-xp')||0)+gain);try{const r=await api('/events',{method:'POST',body:{userId:U,contentId:c.id,action,eventId:crypto.randomUUID()}});
      const fresh=await api(`/feed/${U}?limit=12${topic?'&topic='+encodeURIComponent(topic):''}`);
      setItems(old=>{const i=old.findIndex(x=>x.id===c.id),head=old.slice(0,i+1);if(r.followUp&&!head.some(x=>x.id===r.followUp.id))head.push(r.followUp);
        return[...head,...fresh.items.filter(x=>!head.some(h=>h.id===x.id))]});
      const fid=r.followUp?.id;setTimeout(()=>{const t=fid?document.getElementById(fid):(action==='show_less'?document.getElementById(c.id)?.nextElementSibling:null);t?.scrollIntoView({behavior:reduce()?'auto':'smooth'})},150);
      if(r.followUp&&['challenge','deeper','echo'].includes(action))setToast(`Added next: ${r.followUp.title}`);else setToast('Preference updated');setTimeout(()=>setToast(''),2600)}
    catch(e){setToast('Could not save: '+e.message)}};
  if(ob)return <Onboard done={()=>setOb(false)}/>;
  const xp=+localStorage.getItem('cv-xp')||0,lvl=Math.floor(xp/10)+1;
  return <main id="main" className="feed" ref={box} aria-label="Discover feed"><div className="toast" role="status" hidden={!toast}>{toast}</div>
    <div className="xp" role="img" aria-label={`Curiosity level ${lvl}, ${xp%10} of 10 points to next level`}><b>Curiosity Lv {lvl}</b><i><u style={{width:(xp%10)*10+'%'}}/></i></div>
    {err&&<div className="page"><p role="alert">Could not load the feed: {err}. Check that the API is running, then reload.</p></div>}
    {items&&!items.length&&<div className="page"><h1>Nothing here yet</h1><p>No content matched {topic}. <Link to="/feed">Back to your feed</Link></p></div>}
    {!items&&!err&&<div className="page"><p role="status">Ranking your feed…</p></div>}
    {items?.map(c=><Card key={c.id} c={c} onAct={onAct} next={()=>next(c.id)}/>)}</main>}

function Trace(){const[g,setG]=useState(null),[p,setP]=useState(null),[sel,setSel]=useState(null),[z,setZ]=useState(1);
  useEffect(()=>{api('/topics/'+U).then(setG);api('/profile/'+U).then(r=>setP(r.profile))},[]);
  if(!g)return <main id="main" className="page"><p role="status">Loading your interest map…</p></main>;
  const pos={};g.nodes.forEach((n,i)=>{const a=i/g.nodes.length*Math.PI*2-Math.PI/2;pos[n.id]=[400+270*Math.cos(a),300+210*Math.sin(a)]});
  const w=800/z,h=600/z,vb=`${400-w/2} ${300-h/2} ${w} ${h}`,S=g.nodes.find(n=>n.id===sel);
  return <main id="main" className="page"><h1>Neural Trace</h1><p>Your live interest map. Size shows established interest, the ring shows recent activity. Status is always written out, never colour alone.</p>
    <div className="actions"><button onClick={()=>setZ(v=>Math.min(2.5,v+.25))}>Zoom in</button><button onClick={()=>setZ(v=>Math.max(.75,v-.25))}>Zoom out</button><button onClick={()=>setZ(1)}>Fit to screen</button></div>
    <svg className="graph" viewBox={vb} role="group" aria-label="Interest graph. A full list follows below.">
      {g.edges.map(e=><line key={e.a+e.b} x1={pos[e.a][0]} y1={pos[e.a][1]} x2={pos[e.b][0]} y2={pos[e.b][1]} stroke="var(--blue)" strokeOpacity={.15+e.w*.4} strokeWidth={1+e.w*2}/>)}
      {g.nodes.map(n=>{const[x,y]=pos[n.id],r=12+n.strength*34;return <g key={n.id} className="node" tabIndex={0} role="button" aria-label={`${n.id}: ${n.status}, interest ${Math.round(n.strength*100)} percent`} onClick={()=>setSel(n.id)} onKeyDown={e=>(e.key==='Enter'||e.key===' ')&&(e.preventDefault(),setSel(n.id))}>
        <circle cx={x} cy={y} r={r+4+n.recent*8} fill="none" stroke="var(--rose)" strokeWidth={1+n.recent*5} strokeDasharray={n.status==='fading'?'3 5':'0'} opacity={n.recent?1:.2}/>
        <circle className="core" cx={x} cy={y} r={r} fill={n.status==='unexplored'?'var(--surf)':'var(--blue)'} stroke="var(--blue)" strokeWidth="2" fillOpacity={n.status==='unexplored'?1:.35+n.strength*.65}/>
        <text x={x} y={y+r+22} textAnchor="middle" fontSize="15">{n.id}{n.negative?' (less)':''}</text><text x={x} y={y+r+38} textAnchor="middle" fontSize="12" opacity=".75">{n.status}</text></g>})}</svg>
    {S&&<div className="panel" role="region" aria-label={S.id}><h2>{S.id}</h2><p>Status: {S.status}. Established interest {Math.round(S.strength*100)}%. Recent activity {Math.round(S.recent*100)}%.</p>
      <p>Linked to: {g.edges.filter(e=>e.a===S.id||e.b===S.id).map(e=>e.a===S.id?e.b:e.a).join(', ')||'no explored links yet'}</p><Link className="btn primary" to={'/feed?topic='+encodeURIComponent(S.id)}>Open recommendations</Link></div>}
    <section className="panel" aria-labelledby="lst"><h2 id="lst">All topics (list view)</h2><table><thead><tr><th>Topic</th><th>Status</th><th>Established</th><th>Recent</th><th></th></tr></thead><tbody>
      {g.nodes.map(n=><tr key={n.id}><th scope="row">{n.id}</th><td>{n.status}</td><td>{Math.round(n.strength*100)}%</td><td>{Math.round(n.recent*100)}%</td><td><Link to={'/feed?topic='+encodeURIComponent(n.id)}>Recommendations</Link></td></tr>)}</tbody></table></section>
    {p&&<p className="why">{p.note} Preferred depth so far: level {p.preferredDepth}. Alternative-view curiosity actions: {p.perspectiveCuriosity}.</p>}</main>}

function Judge(){const[list,setL]=useState([]),[r,setR]=useState(null),[err,setE]=useState(''),[busy,setB]=useState('');
  useEffect(()=>{api('/judge').then(x=>setL(x.scenarios)).catch(e=>setE(e.message))},[]);
  const run=async id=>{setB(id);setE('');try{setR(await api('/judge/'+id,{method:'POST'}))}catch(e){setE(e.message)}setB('')};
  const List=({t,items})=><section aria-label={t}><h3>{t}</h3><ol>{items.map(c=><li key={c.id}>{c.title} <small>({c.category}, {c.score})</small></li>)}</ol></section>;
  return <main id="main" className="page"><h1>Judge Lab</h1><p>Each scenario calls the real ranking engine on the server with a fresh test user: rank, apply an event, rank again.</p>
    <div className="chips" role="group" aria-label="Scenarios">{list.map(s=><button key={s.id} aria-pressed={r?.id===s.id} disabled={!!busy} onClick={()=>run(s.id)}>{s.title}</button>)}</div>
    {err&&<p role="alert">{err}</p>}{busy&&<p role="status">Running…</p>}
    {r&&<div className="panel" aria-live="polite"><h2>{r.title}</h2><p>{r.note}</p><p><b>Event applied:</b> {r.applied}. <b>Top topic:</b> {r.topCategoryBefore} to {r.topCategoryAfter}. <b>Topics in top 8:</b> {r.topicsInTop8}.</p>
      <div className="cols"><List t="Before" items={r.before}/><List t="After" items={r.after}/></div>
      <h3>Rank movement</h3><table><thead><tr><th>Item</th><th>Before</th><th>After</th></tr></thead><tbody>{r.moved.map(m=><tr key={m.id}><td>{m.title}</td><td>{m.from??'not in top 8'}</td><td>{m.to}{m.from&&m.from!==m.to?(m.from>m.to?' (up)':' (down)'):''}</td></tr>)}</tbody></table>
      <h3>Score breakdown, after</h3><table><thead><tr><th>Item</th>{Object.keys(r.after[0].breakdown).map(k=><th key={k}>{k}</th>)}</tr></thead><tbody>{r.after.map(c=><tr key={c.id}><td>{c.title}</td>{Object.values(c.breakdown).map((v,i)=><td key={i}>{v}</td>)}</tr>)}</tbody></table></div>}</main>}


const CTRL=[['familiarity','Familiar','Discovery','Familiarity vs Discovery'],['depth','Quick reads','Deep learning','Quick reads vs Deep learning'],['surprise','Comfort','Surprise','Comfort vs Surprise']];
const ARROW={up:'moved up',down:'moved down',new:'new in top 8',same:'no change'};
function Lab(){const[a,setA]=useState(null),[res,setRes]=useState(null),[items,setItems]=useState([]),[ext,setExt]=useState(''),[err,setErr]=useState(''),t=useRef();
  useEffect(()=>{api('/algo/'+U).then(r=>{setA(r.algo);setItems(r.items);setExt(r.external)}).catch(e=>setErr(e.message))},[]);
  const send=body=>{clearTimeout(t.current);t.current=setTimeout(()=>api('/algo/'+U,{method:'PATCH',body}).then(r=>{setRes(r);setItems(r.after);setExt(r.external);setErr('')}).catch(e=>setErr(e.message)),350)};
  const change=(k,v)=>{setA(o=>({...o,[k]:v}));send({[k]:v})};
  const view=res?.after||items;
  return <main id="main" className="page lab"><h1>Algorithm Lab</h1><p>You steer the ranking. Each slider changes real weights in the engine, saves to your profile, and re-ranks your feed. At 50% the engine behaves as it normally does.</p>
    {err&&<p role="alert">{err}</p>}
    {a&&<div className="sliders">{CTRL.map(([k,l,r,name])=><div className="slider panel" key={k}><label htmlFor={'s-'+k}><b>{name}</b></label>
      <input id={'s-'+k} type="range" min="0" max="100" step="5" value={Math.round(a[k]*100)} aria-valuetext={`${Math.round(a[k]*100)} percent towards ${r}`} onChange={e=>change(k,+e.target.value/100)}/>
      <div className="ends"><span>{l}</span><output>{Math.round(a[k]*100)}%</output><span>{r}</span></div></div>)}
      <button onClick={()=>{setA({familiarity:.5,depth:.5,surprise:.5});send({reset:true})}}>Reset to balanced</button></div>}
    <p className="why" role="status">External content (Hacker News): {{live:'live',partial:'partly live',cached:'cached, API unreachable',fallback:'unavailable, using built-in demo content only',off:'off'}[ext]||'checking…'}</p>
    {res&&<section className="panel flash" aria-live="polite" aria-labelledby="chg"><h2 id="chg">What changed</h2><ul>{res.causes.map(c=><li key={c}>{c}</li>)}</ul>
      {res.dropped.length>0&&<p><b>Dropped out:</b> {res.dropped.map(d=>d.title).join('; ')}</p>}</section>}
    <section aria-labelledby="rk"><h2 id="rk">Your top {view.length} now</h2>
      <ol className="rank">{view.map((c,i)=>{const m=res?.moved[i];return <li key={c.id} className={'r-'+(m?.change||'same')}><div><b>{c.title}</b> <small>{c.category}{c.source?' · External: Hacker News':''}</small>
        {m&&<span className="chip">{m.change==='up'||m.change==='down'?`${ARROW[m.change]} ${m.delta} (was ${m.from})`:ARROW[m.change]}</span>}</div>
        <p className="why">{c.why}</p><Bar b={c.breakdown}/></li>})}</ol></section></main>}


function Account(){const au=getAuth(),[mode,setMode]=useState('register'),[f,setF]=useState({username:'',password:''}),[err,setErr]=useState(''),[busy,setB]=useState(false);
  const go=async e=>{e.preventDefault();setB(true);setErr('');
    try{const r=await api('/auth/'+mode,{method:'POST',body:{...f,...(mode==='register'?{guestId:guestId()}:{})}});
      localStorage.setItem('cv-auth',JSON.stringify({token:r.token,userId:r.userId,username:r.username}));location.assign('/feed')}catch(x){setErr(x.message);setB(false)}};
  if(au)return <main id="main" className="page"><h1>Your account</h1><div className="panel"><p>Signed in as <b>{au.username}</b>. Your interests, Lab settings and saved items follow you to any device.</p>
    <button onClick={()=>{localStorage.removeItem('cv-auth');location.assign('/feed')}}>Log out</button></div></main>;
  return <main id="main" className="page"><h1>{mode==='login'?'Log in':'Create your account'}</h1>
    <p>{mode==='register'?'Create an account to start your personalised feed.':'Log in to continue with your saved profile.'}</p>
    <form className="panel authf" onSubmit={go}><label htmlFor="un">Username</label><input id="un" autoComplete="username" required minLength={3} maxLength={24} pattern="[A-Za-z0-9_]+" value={f.username} onChange={e=>setF({...f,username:e.target.value})} aria-describedby="uh"/>
      <small id="uh">3 to 24 letters, numbers or underscores</small>
      <label htmlFor="pw">Password</label><input id="pw" type="password" autoComplete={mode==='login'?'current-password':'new-password'} required minLength={8} maxLength={128} value={f.password} onChange={e=>setF({...f,password:e.target.value})}/>
      {mode==='register'&&<small>At least 8 characters</small>}
      {err&&<p role="alert" className="down">{err}</p>}
      <div className="actions"><button className="primary" disabled={busy}>{mode==='login'?'Log in':'Create account'}</button>
      <button type="button" onClick={()=>{setMode(mode==='login'?'register':'login');setErr('')}}>{mode==='login'?'Need an account? Sign up':'Have an account? Log in'}</button>
      </div></form></main>}

function Settings({p,set}){const[pres,setPres]=useState('none'),[msg,setMsg]=useState('');
  const save=async v=>{setPres(v);try{await api(`/profile/${U}/preferences`,{method:'PATCH',body:{presentation:v}});setMsg('Presentation preference saved. It changes ranking, not the range of topics.')}catch(e){setMsg(e.message)}};
  const Tog=({k,l})=><label className="row"><input type="checkbox" checked={p[k]} onChange={e=>set({[k]:e.target.checked})}/>{l}</label>;
  return <main id="main" className="page"><h1>Accessibility and preferences</h1><p>These are your choices only. Nothing here is inferred about you.</p>
    <fieldset className="panel"><legend>Theme</legend>{['system','dark','light'].map(t=><label className="row" key={t}><input type="radio" name="th" checked={p.theme===t} onChange={()=>set({theme:t})}/>{t[0].toUpperCase()+t.slice(1)}</label>)}</fieldset>
    <div className="panel"><label className="row" htmlFor="sz">Text size: {p.size}%</label><input id="sz" type="range" min="100" max="160" step="10" value={p.size} onChange={e=>set({size:+e.target.value})}/>
      <Tog k="font" l="Readable font with wider line and paragraph spacing"/><Tog k="contrast" l="High contrast"/><Tog k="motion" l="Reduce motion (also follows your system setting)"/><Tog k="calm" l="Simplified layout: hide decoration and extra explanations"/></div>
    <fieldset className="panel"><legend>Preferred presentation</legend>{[['none','No preference'],['text','Text first'],['visual','Visual first'],['audio','Audio supported']].map(([v,l])=><label className="row" key={v}><input type="radio" name="pr" checked={pres===v} onChange={()=>save(v)}/>{l}</label>)}<p role="status">{msg}</p>
      <p className="why">Audio items without a transcript are labelled as such. None are included in this demo set. Nothing plays automatically.</p></fieldset></main>}

export default function App(){const[p,set]=usePrefs(),loc=useLocation();
  if(!getAuth()&&loc.pathname!=='/account')return <Navigate to="/account" replace/>;
  return <><a className="skip" href="#main">Skip to content</a>
    <Routes><Route path="/" element={<Navigate to="/feed" replace/>}/><Route path="/feed" element={<Feed/>}/><Route path="/neural-trace" element={<Trace/>}/><Route path="/trace" element={<Navigate to="/neural-trace" replace/>}/><Route path="/account" element={<Account/>}/><Route path="/lab" element={<Lab/>}/><Route path="/judge" element={<Judge/>}/>
      <Route path="/settings" element={<Settings p={p} set={set}/>}/><Route path="/settings/accessibility" element={<Navigate to="/settings" replace/>}/><Route path="*" element={<main id="main" className="page"><h1>Page not found</h1><Link to="/feed">Back to feed</Link></main>}/></Routes>
    <nav className="nav" aria-label="Main"><NavLink to="/feed"><Compass size={18}/><span>Feed</span></NavLink><NavLink to="/neural-trace"><Network size={18}/><span>Trace</span></NavLink><NavLink to="/lab"><SlidersHorizontal size={18}/><span>Lab</span></NavLink><NavLink to="/judge"><FlaskConical size={18}/><span>Judge</span></NavLink><NavLink to="/account"><User size={18}/><span>{getAuth()?.username||'Account'}</span></NavLink><NavLink to="/settings"><Cog size={18}/><span>Settings</span></NavLink></nav></>}
