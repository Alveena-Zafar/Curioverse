import crypto from 'node:crypto';import {promisify} from 'node:util';
const scrypt=promisify(crypto.scrypt),b64=b=>Buffer.from(b).toString('base64url');
export const secretIsEphemeral=!process.env.JWT_SECRET;
export const secret=process.env.JWT_SECRET||crypto.randomBytes(32).toString('hex');
export function sign(payload,sec=secret,ttl=604800){const h=b64(JSON.stringify({alg:'HS256',typ:'JWT'})),p=b64(JSON.stringify({...payload,exp:Math.floor(Date.now()/1000)+ttl}));
  return`${h}.${p}.${crypto.createHmac('sha256',sec).update(h+'.'+p).digest('base64url')}`}
export function verify(t,sec=secret){if(typeof t!=='string')return null;const a=t.split('.');if(a.length!==3)return null;
  const good=crypto.createHmac('sha256',sec).update(a[0]+'.'+a[1]).digest(),given=Buffer.from(a[2],'base64url');
  if(given.length!==good.length||!crypto.timingSafeEqual(given,good))return null;
  try{const p=JSON.parse(Buffer.from(a[1],'base64url').toString());return p.exp>Date.now()/1000?p:null}catch{return null}}
export async function hashPassword(pw){const salt=crypto.randomBytes(16);return's1$'+salt.toString('hex')+'$'+(await scrypt(pw,salt,64)).toString('hex')}
export async function checkPassword(pw,stored){const[v,s,h]=String(stored).split('$');if(v!=='s1'||!s||!h)return false;
  const a=await scrypt(pw,Buffer.from(s,'hex'),64),b=Buffer.from(h,'hex');return a.length===b.length&&crypto.timingSafeEqual(a,b)}
export const DUMMY=await hashPassword('timing-equaliser');
export const validUser=u=>typeof u==='string'&&/^[A-Za-z0-9_]{3,24}$/.test(u);
export const validPass=p=>typeof p==='string'&&p.length>=8&&p.length<=128;
const fails=new Map();
export const limited=k=>{const f=fails.get(k);return !!f&&Date.now()-f.t<9e5&&f.n>=8};
export const fail=k=>{if(fails.size>5000)fails.clear();const f=fails.get(k);fails.set(k,f&&Date.now()-f.t<9e5?{n:f.n+1,t:f.t}:{n:1,t:Date.now()})};
export const clearFails=k=>fails.delete(k);
