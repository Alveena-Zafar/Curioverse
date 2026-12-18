const B=import.meta.env.VITE_API_URL||'';
export const guestId=()=>{let i=localStorage.getItem('cv-uid');if(!i){i='u-'+Math.random().toString(36).slice(2,12);localStorage.setItem('cv-uid',i)}return i};
export const getAuth=()=>{try{return JSON.parse(localStorage.getItem('cv-auth')||'null')}catch{return null}};
export const uid=()=>getAuth()?.userId||guestId();
export async function api(p,o={}){const a=getAuth();
  let r;try{r=await fetch(B+'/api'+p,{headers:{'Content-Type':'application/json',...(a?{Authorization:'Bearer '+a.token}:{})},...o,body:o.body&&JSON.stringify(o.body)})}catch{throw new Error('Cannot reach the server. Start the backend (npm start in the server folder).')}
  const j=await r.json().catch(()=>({ok:false,error:'Bad response'}));
  if(r.status===401&&a&&!p.startsWith('/auth/')){localStorage.removeItem('cv-auth');location.assign('/account')}   // expired session
  if(!r.ok||!j.ok)throw new Error(j.error||'Request failed');return j}
