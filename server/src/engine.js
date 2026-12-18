import {rel} from './seed.js';
// R(u,c)=wL*L+wS*S+wD*D+wP*P+wX*X+wQ*Q+trend(capped)-N   (weights configurable)
export const DEFAULTS={weights:{L:.30,S:.25,D:.15,P:.10,X:.10,Q:.10},lambda:.7,trendCap:.05,decay:.85};
// l=long-term, s=short-term, neg=topic penalty, item=item-level only
export const EVENT_W={like:{l:.6,s:1},explore:{l:.4,s:1.2},deeper:{l:.5,s:.8,depth:1},quiz_correct:{l:.4,s:.6},quiz_wrong:{l:.2,s:.3},echo:{l:.6,s:1},challenge:{l:.15,s:.5,persp:1},save:{l:.7,s:.8},skip:{item:1},dislike:{neg:1},show_less:{neg:1.2}};
export const algoOf=u=>({familiarity:.5,depth:.5,surprise:.5,...(u.algo||{})});
const sat=x=>x>0?x/(x+1.5):0, clamp=x=>Math.max(0,Math.min(1,x));
export const newUser=userId=>({userId,interests:[],long:{},short:{},neg:{},formats:{},depthPref:2,curious:0,seen:{},skips:{},saved:[],a11y:{},createdAt:Date.now()});
export function setInterests(u,list){for(const t of u.interests)u.long[t]=Math.max(0,(u.long[t]||0)-1.5);u.interests=[...new Set(list)];for(const t of u.interests)u.long[t]=(u.long[t]||0)+1.5;return u}
export function setPresentation(u,mode){u.a11y.presentation=mode;for(const m of['text','visual','audio'])if(u.formats[m]!==undefined&&m!==mode)u.formats[m]=Math.min(u.formats[m],0);if(['text','visual','audio'].includes(mode))u.formats[mode]=Math.max(u.formats[mode]||0,1.5);return u}
export function applyEvent(u,c,action){
  const e=EVENT_W[action]; if(!e) throw new Error('unknown action');
  for(const k in u.short)u.short[k]*=DEFAULTS.decay;           // exponential recency decay, one step per event
  const t=c.category;
  if(e.l){u.long[t]=(u.long[t]||0)+e.l;u.short[t]=(u.short[t]||0)+e.s;
    for(const k of [c.type,c.mode])u.formats[k]=(u.formats[k]||0)+e.l*.5;
    if(!e.persp)u.depthPref+=(c.depth-u.depthPref)*.15}
  if(e.depth)u.depthPref=Math.min(3,u.depthPref+.4);
  if(e.persp)u.curious+=1;                                       // challenge = curiosity, never a topic penalty
  if(e.neg){u.neg[t]=(u.neg[t]||0)+e.neg;u.short[t]=(u.short[t]||0)*.3}
  if(action==='skip')u.skips[c.id]=(u.skips[c.id]||0)+1;         // item-level only, not a dislike
  if(action==='save'&&!u.saved.includes(c.id))u.saved.push(c.id);
  u.seen[c.id]=(u.seen[c.id]||0)+1;                              // only items with real events are "seen"
  return u}
export function score(u,c,ctx={}){
  const A=algoOf(u),d=(A.familiarity-.5)*2,dd=(A.depth-.5)*2,sp=(A.surprise-.5)*2;
  const W={...DEFAULTS.weights,...ctx.weights};
  W.L*=(1-.3*d)*(1+.3*Math.max(-sp,0));W.S*=1-.3*d;W.X*=(d>0?1+3*d:1+d)*(sp>0?1+1.5*sp:1+.5*sp);W.D*=1+Math.abs(dd)*2;
  const target=Math.max(1,Math.min(3,u.depthPref+dd*1.5)),cap=ctx.trendCap??DEFAULTS.trendCap,t=c.category;
  const cold=!Object.values(u.long).some(v=>v>0)&&!Object.values(u.short).some(v=>v>.05);
  const L=sat(u.long[t]),S=sat(u.short[t]),D=1-Math.abs(c.depth-target)/2;
  const P=(sat(u.formats[c.type])+sat(u.formats[c.mode]))/2;
  let X=cold?.5:Math.max(0,...Object.keys(u.long).map(k=>rel(k,t)*sat(u.long[k])))*(1-L);
  if(c.perspective!=='neutral')X+=.3*Math.min(1,u.curious/3);
  if(!cold&&sp>0){const rm=Math.max(0,...Object.keys(u.long).filter(k=>k!==t&&u.long[k]>0).map(k=>rel(k,t)));
    if(rm>=.4&&rm<=.7&&L<.4)X+=.25*sp;if(c.perspective!=='neutral')X+=.25*sp}
  X=clamp(X);const Q=c.quality/100;
  const trend=Math.min(cap,(ctx.trends?.[t]||0)*cap);
  const N=Math.min(.9,sat(u.neg[t])*.9)+(u.skips[c.id]||0)*.08+Math.min(.15,(u.seen[c.id]||0)*.05);
  const total=W.L*L+W.S*S+W.D*D+W.P*P+W.X*X+W.Q*Q+trend-N;
  return{total,breakdown:{L,S,D,P,X,Q,trend,N},cold,W}}
const sim=(a,b)=>(a.category===b.category?.6:0)+(a.type===b.type?.2:0)+(a.perspective===b.perspective?.1:0)+(a.mode===b.mode?.1:0);
export function why(u,c,s){
  if(s.cold)return'Selected for quality, and to introduce a broad range of topics.';
  const {breakdown:b,W}=s,parts={L:W.L*b.L,S:W.S*b.S,D:W.D*b.D,P:W.P*b.P,X:W.X*b.X};
  const A=algoOf(u),d=(A.familiarity-.5)*2,dd=(A.depth-.5)*2,sp=(A.surprise-.5)*2;
  const k=Object.keys(parts).sort((x,y)=>parts[y]-parts[x])[0];
  if(k==='D'&&Math.abs(dd)>.2)return dd>0?'Recommended because you prefer deeper explanations.':'Recommended because you prefer quick reads.';
  if(k==='X'&&d>.2)return'Prioritized because of your selected discovery preference.';
  if(k==='X'&&sp>.2&&c.perspective==='neutral')return'Suggested as a new discovery connected to your existing interests.';
  if(k==='L'&&d<-.2)return'Ranked higher because you chose familiar topics.';
  return({L:`Recommended because of your interest in ${c.category}.`,S:`Related to your recent exploration of ${c.category}.`,
   D:`Matches the explanation depth you tend to choose (level ${c.depth}).`,P:`Selected because you prefer ${c.mode} content.`,
   X:c.perspective==='counter'?'Suggested as a relevant alternative perspective.':'Introduced to expand your existing interests.'})[k]}
export function rank(u,contents,ctx={},k=10){
  const sp=(algoOf(u).surprise-.5)*2,lam=ctx.lambda??(DEFAULTS.lambda-.2*Math.max(sp,0)+.1*Math.max(-sp,0));
  const pool=contents.map(c=>({c,s:score(u,c,ctx)}));const out=[];
  while(out.length<k&&pool.length){
    let bi=0,bv=-1e9;
    pool.forEach((p,i)=>{const pen=out.length?Math.max(...out.map(o=>sim(p.c,o.c))):0;const v=lam*p.s.total-(1-lam)*pen;if(v>bv){bv=v;bi=i}});
    const p=pool.splice(bi,1)[0];out.push(p)}
  return out.map(({c,s})=>({...c,score:+s.total.toFixed(4),breakdown:Object.fromEntries(Object.entries(s.breakdown).map(([a,b])=>[a,+b.toFixed(3)])),why:why(u,c,s),weights:Object.fromEntries(Object.entries(s.W).map(([a,b])=>[a,+b.toFixed(3)]))}))}
export function alternativeFor(u,c,contents,ctx={}){
  const cand=contents.filter(x=>x.id!==c.id&&x.perspective!==c.perspective&&(x.pair===c.pair&&c.pair||x.category===c.category&&x.perspective==='counter'));
  const list=cand.length?cand:contents.filter(x=>x.id!==c.id&&x.category===c.category);
  return list.map(x=>({x,s:score(u,x,ctx)})).sort((a,b)=>b.s.total-a.s.total).map(({x,s})=>({...x,score:+s.total.toFixed(4),breakdown:s.breakdown,why:'Suggested as a relevant alternative perspective.'}))[0]||null}
export function topicGraph(u,topics,edges){
  const nodes=topics.map(t=>{const long=sat(u.long[t]),recent=sat(u.short[t]);
    return{id:t,strength:+long.toFixed(3),recent:+recent.toFixed(3),negative:(u.neg[t]||0)>0,
      status:long<.3&&recent>.3?'emerging':long>.3&&recent<.1?'fading':long>0?'established':'unexplored'}});
  return{nodes,edges:edges.filter(([a,b])=>sat(u.long[a])>0||sat(u.long[b])>0).map(([a,b,w])=>({a,b,w}))}}
export function followUpFor(u,c,cs,action,ctx={}){
  if(action==='challenge')return alternativeFor(u,c,cs,ctx);
  const pool=cs.filter(x=>x.id!==c.id&&x.category===c.category&&(action!=='deeper'||x.depth>=c.depth));
  if(!['echo','deeper'].includes(action)||!pool.length)return null;
  const x=pool.map(x=>({x,s:score(u,x,ctx)})).sort((a,b)=>b.s.total-a.s.total)[0];
  return{...x.x,score:+x.s.total.toFixed(4),breakdown:x.s.breakdown,why:action==='deeper'?'Opened because you asked to go deeper.':'Shown because you asked for more like this.'}}
