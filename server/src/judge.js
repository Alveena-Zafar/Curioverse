import {newUser,applyEvent,setInterests,setPresentation,rank} from './engine.js';
const pick=(cs,cat,f=()=>true)=>cs.find(c=>c.category===cat&&f(c));
const rep=(u,cs,cat,a,n=1,f)=>{for(let i=0;i<n;i++)applyEvent(u,pick(cs,cat,f),a)};
export const SCENARIOS={
 cold:{title:'New user, no history',note:'Compares a cold start (quality + diversity fallback) with the same user after picking two interests.',event:(u)=>{setInterests(u,['Psychology','Space']);return'Selected interests: Psychology, Space'}},
 shift:{title:'Sudden shift from Space to AI',note:'Long-term Space interest stays, but a burst of AI activity should win the next request.',prep:(u,cs)=>rep(u,cs,'Space','like',4),event:(u,cs)=>{rep(u,cs,'Artificial Intelligence','explore',3);return'3 AI explores'}},
 dislike:{title:'User dislikes a topic',note:'An explicit show-less is a stronger negative than a skip.',prep:(u,cs)=>rep(u,cs,'Artificial Intelligence','like',3),event:(u,cs)=>{applyEvent(u,pick(cs,'Artificial Intelligence'),'show_less');return'Show less on AI'}},
 trend:{title:'A topic suddenly trends',note:'Economics trends at the maximum. The boost is capped at 0.05, so personalised Psychology still leads.',prep:(u,cs)=>rep(u,cs,'Psychology','like',3),event:(u,cs,ctx)=>{ctx.trends={Economics:1};return'Trend signal: Economics = 1.0'}},
 perspective:{title:'User asks for alternative perspectives',note:'Challenge is a curiosity signal. The original topic is not penalised.',prep:(u,cs)=>rep(u,cs,'Artificial Intelligence','like',1,c=>c.perspective==='pro'),event:(u,cs)=>{applyEvent(u,pick(cs,'Artificial Intelligence',c=>c.perspective==='pro'),'challenge');return'Challenge on an AI "pro" item'}},
 repeat:{title:'Feed would repeat the same content',note:'After heavy AI engagement the MMR re-ranker still keeps other topics and formats in the top results.',prep:(u,cs)=>rep(u,cs,'Artificial Intelligence','like',2),event:(u,cs)=>{rep(u,cs,'Artificial Intelligence','echo',4);return'4 AI echoes'}},
 deep:{title:'User prefers deep explanations',note:'Repeated "deeper" actions raise preferred depth, lifting level-3 content.',event:(u,cs)=>{rep(u,cs,'Science','deeper',3);return'3 Deeper actions'}},
 a11y:{title:'Presentation preference changes',note:'Choosing visual-first changes ranking, without shrinking the topic range.',prep:(u,cs)=>rep(u,cs,'Psychology','like',1),event:(u)=>{setPresentation(u,'visual');return'Presentation: visual-first'}}};
export function runScenario(id,contents,baseCtx={}){
  const S=SCENARIOS[id];if(!S)return null;const u=newUser('judge-'+id),ctx={...baseCtx};
  S.prep?.(u,contents);const before=rank(u,contents,ctx,8);
  const applied=S.event(u,contents,ctx);const after=rank(u,contents,ctx,8);
  const pos=new Map(before.map((c,i)=>[c.id,i]));
  const moved=after.map((c,i)=>({id:c.id,title:c.title,from:pos.has(c.id)?pos.get(c.id)+1:null,to:i+1}));
  const cats=new Set(after.map(c=>c.category));
  return{id,title:S.title,note:S.note,applied,before,after,moved,topicsInTop8:cats.size,topCategoryBefore:before[0].category,topCategoryAfter:after[0].category}}
