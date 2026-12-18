import assert from 'node:assert';import {CONTENT} from './seed.js';import {SCENARIOS,runScenario} from './judge.js';import {newUser,rank,applyEvent} from './engine.js';
for(const id of Object.keys(SCENARIOS)){const r=runScenario(id,CONTENT);console.log(id.padEnd(12),r.topCategoryBefore,'->',r.topCategoryAfter,'| topics in top8:',r.topicsInTop8)}
let r=runScenario('shift',CONTENT);assert(r.after.slice(0,2).some(c=>c.category==='Artificial Intelligence')&&!r.before.slice(0,2).some(c=>c.category==='Artificial Intelligence'));
r=runScenario('dislike',CONTENT);assert(!r.after.slice(0,3).some(c=>c.category==='Artificial Intelligence'));
r=runScenario('trend',CONTENT);assert.equal(r.topCategoryAfter,'Psychology');
r=runScenario('repeat',CONTENT);assert(r.topicsInTop8>=4);
const u=newUser('abc');const before=u.long['Artificial Intelligence']||0;applyEvent(u,CONTENT.find(c=>c.id==='ai2'),'challenge');assert(u.long['Artificial Intelligence']>before&&!u.neg['Artificial Intelligence']);
applyEvent(u,CONTENT.find(c=>c.id==='sp1'),'skip');assert(!u.neg.Space);
assert(rank(newUser('x'),CONTENT,{},10).length===10);console.log('ALL ENGINE CHECKS PASSED')
// ---- Algorithm Lab checks
import {compareAlgo,cleanAlgo} from './algo.js';import {externalContent,resetExternalCache,normalize} from './external.js';
const mk=()=>{const u=newUser('lab1');for(let i=0;i<4;i++)applyEvent(u,CONTENT.find(c=>c.id==='ai1'),'like');applyEvent(u,CONTENT.find(c=>c.id==='ps1'),'like');return u};
const top=(u,n=5)=>rank(u,CONTENT,{},n);
let lu=mk();lu.algo={familiarity:0,depth:.5,surprise:.5};const fam=top(lu);
lu=mk();let cmp=compareAlgo(lu,CONTENT,{familiarity:1,depth:.5,surprise:.5});
console.log('familiar novel/AI:',fam.filter(c=>c.category==='Artificial Intelligence').length,'discovery novel:',cmp.stats.after.novel,'vs before',cmp.stats.before.novel);
assert(cmp.stats.after.novel>cmp.stats.before.novel&&cmp.moved.some(m=>m.change!=='same'));
lu=mk();cmp=compareAlgo(lu,CONTENT,{familiarity:.5,depth:1,surprise:.5});console.log('depth',cmp.stats.before.depth,'->',cmp.stats.after.depth);assert(cmp.stats.after.depth>cmp.stats.before.depth);
cmp=compareAlgo(lu,CONTENT,{familiarity:.5,depth:0,surprise:.5});assert(cmp.stats.after.depth<cmp.stats.before.depth);
lu=mk();cmp=compareAlgo(lu,CONTENT,{familiarity:.5,depth:.5,surprise:1});console.log('surprise alt/topics',cmp.stats.before.alt,'->',cmp.stats.after.alt,cmp.stats.before.topics,'->',cmp.stats.after.topics);
assert(cmp.stats.after.alt>cmp.stats.before.alt||cmp.stats.after.topics>cmp.stats.before.topics);
assert.equal(JSON.parse(JSON.stringify(lu)).algo.surprise,1);          // survives save/load
assert(cleanAlgo({depth:2},{})===null&&cleanAlgo({depth:'x'},{})===null&&cleanAlgo({},{})===null&&cleanAlgo({depth:.3},{}).depth===.3);
resetExternalCache();r=await externalContent(()=>Promise.reject(new Error('down')));assert.equal(r.status,'fallback');assert.equal(r.items.length,0);
console.log('fallback ok: seeded feed still ranks',top(mk()).length);
resetExternalCache();r=await externalContent(async()=>({ok:true,json:async()=>({hits:[{objectID:'1',title:'Test story',points:120,num_comments:9,url:'https://x.test'},{objectID:'2'}]})}));
assert.equal(r.status,'live');assert(r.items[0].source.live&&r.items[0].id==='hn-1');
assert(rank(mk(),[...CONTENT,...r.items],{},10).length===10);console.log('LAB CHECKS PASSED (external API tested with mocked fetch, not live)');
// ---- Auth checks
import {sign,verify,hashPassword,checkPassword,validUser,validPass,limited,fail} from './auth.js';
const hp=await hashPassword('correct horse');assert(await checkPassword('correct horse',hp)&&!await checkPassword('wrong',hp)&&!hp.includes('correct'));
const tk=sign({uid:'a-1'},'k1');assert.equal(verify(tk,'k1').uid,'a-1');assert.equal(verify(tk,'k2'),null);
const [H,Pp,Sg]=tk.split('.');assert.equal(verify(H+'.'+Buffer.from(JSON.stringify({uid:'a-2',exp:9e9})).toString('base64url')+'.'+Sg,'k1'),null);
assert.equal(verify(sign({uid:'a-1'},'k1',-5),'k1'),null);assert.equal(verify('junk','k1'),null);
assert(validUser('abc_12')&&!validUser('a b')&&!validUser('ab')&&validPass('12345678')&&!validPass('short'));
for(let i=0;i<8;i++)fail('ip|x');assert(limited('ip|x')&&!limited('ip|y'));console.log('AUTH CHECKS PASSED');
