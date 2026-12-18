import {rank,algoOf} from './engine.js';
export const KEYS=['familiarity','depth','surprise'];
export function cleanAlgo(x,base){if(!x||typeof x!=='object'||Array.isArray(x))return null;const o={...base};let n=0;
  for(const k of KEYS)if(k in x){const v=x[k];if(typeof v!=='number'||!isFinite(v)||v<0||v>1)return null;o[k]=Math.round(v*100)/100;n++}return n?o:null}
const stats=l=>({novel:l.filter(c=>c.breakdown.L<.2).length,depth:+(l.reduce((a,c)=>a+c.depth,0)/(l.length||1)).toFixed(2),alt:l.filter(c=>c.perspective!=='neutral').length,topics:new Set(l.map(c=>c.category)).size});
const P=v=>Math.round(v*100)+'%';
export function compareAlgo(u,contents,next,ctx={},k=8){
  const old=algoOf(u),before=rank(u,contents,ctx,k);u.algo=next;const after=rank(u,contents,ctx,k);
  const bi=new Map(before.map((c,i)=>[c.id,i])),ai=new Set(after.map(c=>c.id));
  const moved=after.map((c,i)=>{const f=bi.get(c.id);return{id:c.id,title:c.title,category:c.category,to:i+1,from:f===undefined?null:f+1,change:f===undefined?'new':f===i?'same':f>i?'up':'down',delta:f===undefined?0:Math.abs(f-i)}});
  const dropped=before.filter(c=>!ai.has(c.id)).map(c=>({id:c.id,title:c.title,category:c.category,from:bi.get(c.id)+1}));
  const a=stats(before),b=stats(after),causes=[];
  if(old.familiarity!==next.familiarity)causes.push(`Familiarity/Discovery ${P(old.familiarity)} to ${P(next.familiarity)} (higher = more discovery): items new to you in the top ${k} went from ${a.novel} to ${b.novel}.`);
  if(old.depth!==next.depth)causes.push(`Quick/Deep ${P(old.depth)} to ${P(next.depth)} (higher = deeper): average depth level went from ${a.depth} to ${b.depth}.`);
  if(old.surprise!==next.surprise)causes.push(`Comfort/Surprise ${P(old.surprise)} to ${P(next.surprise)} (higher = more surprise): alternative-perspective items went from ${a.alt} to ${b.alt}, topics covered from ${a.topics} to ${b.topics}.`);
  if(!causes.length)causes.push('No control changed, so the ranking is the same.');
  return{before,after,moved,dropped,causes,stats:{before:a,after:b}}}
