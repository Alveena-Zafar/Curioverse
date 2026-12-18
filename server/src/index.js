import crypto from 'node:crypto';import express from 'express';import {sign,verify,hashPassword,checkPassword,DUMMY,validUser,validPass,limited,fail,clearFails,secretIsEphemeral} from './auth.js';import cors from 'cors';
import {initDb,getContents,getUser,saveUser,logEvent,getTrends,setTrends,createAccount,getAccount} from './db.js';
import {newUser,applyEvent,rank,alternativeFor,followUpFor,topicGraph,setInterests,setPresentation,EVENT_W} from './engine.js';
import {TOPICS,EDGES} from './seed.js';import {cleanAlgo,compareAlgo} from './algo.js';import {externalContent} from './external.js';import {algoOf} from './engine.js';import {runScenario,SCENARIOS} from './judge.js';
const app=express(),ID=/^[\w-]{3,64}$/;let mode='memory';
app.use(cors({origin:process.env.CORS_ORIGIN?process.env.CORS_ORIGIN.split(','):true}));app.use(express.json({limit:'20kb'}));
app.use((q,r,n)=>{const m=/^Bearer (.+)$/.exec(q.headers.authorization||'');q.auth=m?verify(m[1])?.uid||null:null;n()});
const owned=async(q,id)=>{if(!ID.test(id||''))return true;const u=await getUser(id);return !u?.owner||q.auth===id};   // claimed profiles need their token; guest profiles stay open
app.param('userId',async(q,r,n,id)=>{try{(await owned(q,id))?n():bad(r,'Sign in to access this profile',403)}catch(e){n(e)}});
const h=f=>(q,r,n)=>Promise.resolve(f(q,r)).catch(n);
const bad=(r,m,s=400)=>r.status(s).json({ok:false,error:m});
const all=async()=>{const e=await externalContent().catch(()=>({items:[],status:'fallback'}));return{cs:[...await getContents(),...e.items],ext:e.status}};
const user=async id=>{if(!ID.test(id||''))return null;let u=await getUser(id);if(!u){u=newUser(id);await saveUser(u)}return u};
const pub=u=>({userId:u.userId,interests:u.interests,longTerm:u.long,shortTerm:u.short,negative:u.neg,formats:u.formats,preferredDepth:+u.depthPref.toFixed(2),
  perspectiveCuriosity:u.curious,saved:u.saved,accessibility:u.a11y,note:'Preferences are tentative patterns inferred from your actions and can change.'});
app.post('/api/auth/register',h(async(q,r)=>{const{username,password,guestId}=q.body||{};
  if(!validUser(username))return bad(r,'Username must be 3 to 24 letters, numbers or underscores');
  if(!validPass(password))return bad(r,'Password must be 8 to 128 characters');
  let id='a-'+crypto.randomBytes(8).toString('hex');const g=ID.test(guestId||'')?await getUser(guestId):null;if(g&&!g.owner)id=guestId;   // guest progress becomes the account
  if(!await createAccount({username,usernameLower:username.toLowerCase(),passHash:await hashPassword(password),userId:id,createdAt:new Date()}))return bad(r,'That username is taken',409);
  const u=await user(id);u.owner=username;await saveUser(u);r.status(201).json({ok:true,token:sign({uid:id,name:username}),userId:id,username})}));
app.post('/api/auth/login',h(async(q,r)=>{const{username,password}=q.body||{};const k=q.ip+'|'+String(username).toLowerCase().slice(0,24);
  if(limited(k))return bad(r,'Too many attempts. Try again in 15 minutes.',429);
  const a=validUser(username)?await getAccount(username.toLowerCase()):null,pw=typeof password==='string'?password.slice(0,128):'';
  const ok=await checkPassword(pw,a?.passHash||DUMMY);if(!a||!ok){fail(k);return bad(r,'Invalid username or password',401)}
  clearFails(k);r.json({ok:true,token:sign({uid:a.userId,name:a.username}),userId:a.userId,username:a.username})}));
app.get('/api/auth/me',(q,r)=>q.auth?r.json({ok:true,userId:q.auth}):bad(r,'Not signed in',401));
app.get('/api/health',h(async(q,r)=>r.json({ok:true,db:mode,time:new Date().toISOString()})));
app.get('/api/feed/:userId',h(async(q,r)=>{const u=await user(q.params.userId);if(!u)return bad(r,'Invalid userId');
  const lim=Math.min(24,Math.max(1,parseInt(q.query.limit)||10));let{cs,ext}=await all();if(q.query.external==='0'){cs=cs.filter(c=>!c.source);ext='off'}
  if(q.query.topic)cs=cs.filter(c=>c.category===q.query.topic);
  const items=rank(u,cs,{trends:await getTrends()},lim);r.json({ok:true,items,empty:!items.length,external:ext})}));
app.post('/api/events',h(async(q,r)=>{const{userId,contentId,action,eventId}=q.body||{};if(!await owned(q,userId))return bad(r,'Sign in to access this profile',403);const u=await user(userId);
  if(!u)return bad(r,'Invalid userId');if(!EVENT_W[action])return bad(r,'Unknown action');
  const{cs}=await all(),c=cs.find(x=>x.id===contentId);if(!c)return bad(r,'Unknown contentId',404);
  if(eventId&&(typeof eventId!=='string'||eventId.length>64))return bad(r,'Invalid eventId');
  const fresh=await logEvent({eventId,userId,contentId,action,topic:c.category,timestamp:new Date()});
  if(!fresh)return r.json({ok:true,duplicate:true,profile:pub(u)});
  applyEvent(u,c,action);await saveUser(u);
  r.json({ok:true,profile:pub(u),followUp:followUpFor(u,c,cs,action,{trends:await getTrends()})})}));
app.get('/api/profile/:userId',h(async(q,r)=>{const u=await user(q.params.userId);u?r.json({ok:true,profile:pub(u)}):bad(r,'Invalid userId')}));
app.patch('/api/profile/:userId/interests',h(async(q,r)=>{const u=await user(q.params.userId);if(!u)return bad(r,'Invalid userId');
  const l=q.body?.interests;if(!Array.isArray(l)||l.length>12||l.some(t=>!TOPICS.includes(t)))return bad(r,'interests must be known topic names');
  setInterests(u,l);await saveUser(u);r.json({ok:true,profile:pub(u)})}));
app.patch('/api/profile/:userId/preferences',h(async(q,r)=>{const u=await user(q.params.userId);if(!u)return bad(r,'Invalid userId');
  const p=q.body?.presentation;if(!['text','visual','audio','none'].includes(p))return bad(r,'presentation must be text, visual, audio or none');
  p==='none'?delete u.a11y.presentation:setPresentation(u,p);await saveUser(u);r.json({ok:true,profile:pub(u)})}));
app.get('/api/topics/:userId',h(async(q,r)=>{const u=await user(q.params.userId);u?r.json({ok:true,...topicGraph(u,TOPICS,EDGES)}):bad(r,'Invalid userId')}));
app.get('/api/discover/:userId',h(async(q,r)=>{const u=await user(q.params.userId);if(!u)return bad(r,'Invalid userId');
  const items=rank(u,(await all()).cs,{trends:await getTrends()},24).filter(c=>c.breakdown.X>.2&&c.breakdown.L<.4).slice(0,6);r.json({ok:true,items})}));
app.post('/api/trends',h(async(q,r)=>{const s=q.body?.scores;if(!s||typeof s!=='object'||Array.isArray(s))return bad(r,'scores must be an object');
  const clean={};for(const[k,v]of Object.entries(s)){if(!TOPICS.includes(k)||typeof v!=='number'||!isFinite(v))return bad(r,`Invalid trend for ${k}`);clean[k]=Math.max(0,Math.min(1,v))}
  await setTrends(clean);r.json({ok:true,scores:clean})}));
app.get('/api/algo/:userId',h(async(q,r)=>{const u=await user(q.params.userId);if(!u)return bad(r,'Invalid userId');const{cs,ext}=await all();
  r.json({ok:true,algo:algoOf(u),items:rank(u,cs,{trends:await getTrends()},8),external:ext})}));
app.patch('/api/algo/:userId',h(async(q,r)=>{const u=await user(q.params.userId);if(!u)return bad(r,'Invalid userId');
  const next=q.body?.reset===true?{familiarity:.5,depth:.5,surprise:.5}:cleanAlgo(q.body,algoOf(u));
  if(!next)return bad(r,'Send familiarity, depth and/or surprise as numbers from 0 to 1');
  const{cs,ext}=await all(),out=compareAlgo(u,cs,next,{trends:await getTrends()});await saveUser(u);r.json({ok:true,algo:next,external:ext,...out})}));
app.get('/api/judge',(q,r)=>r.json({ok:true,scenarios:Object.entries(SCENARIOS).map(([id,s])=>({id,title:s.title}))}));
app.post('/api/judge/:id',h(async(q,r)=>{const out=runScenario(q.params.id,await getContents());out?r.json({ok:true,...out}):bad(r,'Unknown scenario',404)}));
app.use((q,r)=>bad(r,'Not found',404));
app.use((e,q,r,n)=>{if(e.type==='entity.parse.failed')return bad(r,'Malformed JSON');console.error(e);bad(r,'Server error',500)});
export {app};
if(process.argv[1]?.endsWith('index.js')){
  mode=await initDb(process.env.MONGODB_URI).catch(e=>{console.error('Mongo failed, using memory:',e.message);return'memory'});
  if(secretIsEphemeral)console.warn('JWT_SECRET not set: using a temporary secret. Logins reset on restart. Set JWT_SECRET in production.');
  app.listen(process.env.PORT||8080,()=>console.log(`CURIOVERSE API on :${process.env.PORT||8080} (${mode})`))}
