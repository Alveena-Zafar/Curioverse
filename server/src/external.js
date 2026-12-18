// Hacker News (Algolia) search: free, no key. Fetched server-side, cached, normalised to the content schema.
const Q={'Artificial Intelligence':'artificial intelligence','Technology':'software engineering','Cybersecurity':'cybersecurity','Science':'science research','Space':'space exploration'};
let cache={t:0,items:[],status:'fallback'};
export const normalize=(h,category)=>{if(!h||!h.objectID||typeof h.title!=='string'||!h.title.trim())return null;const pts=Number(h.points)||0,nc=Number(h.num_comments)||0;
  return{id:'hn-'+h.objectID,category,type:'spark',mode:'text',depth:2,perspective:'neutral',title:h.title.trim().slice(0,160),
   body:`Trending on Hacker News: ${pts} points, ${nc} comments. Opens the original link.`,quality:Math.max(60,Math.min(90,55+Math.round(Math.log10(pts+1)*12))),trend:0,tags:[category.toLowerCase(),'external'],transcript:true,
   source:{name:'Hacker News',url:h.url||`https://news.ycombinator.com/item?id=${h.objectID}`,live:true}}};
export async function externalContent(f=globalThis.fetch,now=Date.now()){
  if(cache.t&&now-cache.t<9e5)return cache;
  const res=await Promise.allSettled(Object.entries(Q).map(async([cat,q])=>{
    const r=await f(`https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(q)}&tags=story&numericFilters=points%3E50&hitsPerPage=3`,{signal:AbortSignal.timeout(4000)});
    if(!r.ok)throw new Error('HTTP '+r.status);const j=await r.json();return(j.hits||[]).map(h=>normalize(h,cat)).filter(Boolean)}));
  const items=res.flatMap(r=>r.status==='fulfilled'?r.value:[]).filter((x,i,a)=>a.findIndex(y=>y.id===x.id)===i);
  if(items.length)cache={t:now,items,status:res.some(r=>r.status==='rejected')?'partial':'live'};
  else cache={t:now-8.4e5,items:cache.items,status:cache.items.length?'cached':'fallback'};   // retry in ~60s
  return cache}
export const resetExternalCache=()=>{cache={t:0,items:[],status:'fallback'}};
