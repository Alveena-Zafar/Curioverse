import {MongoClient} from 'mongodb';
import {CONTENT} from './seed.js';
const mem={accounts:new Map(),users:new Map(),events:[],trends:{}};let col=null,cache=null;
export async function initDb(uri){
  if(!uri)return'memory';
  const c=new MongoClient(uri,{serverSelectionTimeoutMS:8000});await c.connect();const d=c.db(process.env.MONGODB_DB||'curioverse');
  col={users:d.collection('users'),events:d.collection('interactions'),trends:d.collection('trends'),accounts:d.collection('accounts'),content:d.collection('content')};
  await col.users.createIndex({userId:1},{unique:true});await col.accounts.createIndex({usernameLower:1},{unique:true});await col.events.createIndex({userId:1,timestamp:-1});
  await col.events.createIndex({eventId:1},{unique:true,sparse:true});await col.content.createIndex({id:1},{unique:true});await col.content.createIndex({category:1});
  if(!await col.content.countDocuments())await col.content.insertMany(CONTENT.map(c=>({...c})));
  return'mongodb'}
export async function getContents(){if(cache)return cache;cache=col?(await col.content.find({},{projection:{_id:0}}).toArray()):CONTENT;if(!cache.length)cache=CONTENT;return cache}
export const getUser=async id=>col?col.users.findOne({userId:id},{projection:{_id:0}}):(mem.users.get(id)||null);
export const saveUser=async u=>{if(col)await col.users.replaceOne({userId:u.userId},u,{upsert:true});else mem.users.set(u.userId,u)};
export async function logEvent(e){
  if(col){try{await col.events.insertOne({...e});return true}catch(x){if(x.code===11000)return false;throw x}}
  if(e.eventId&&mem.events.some(m=>m.eventId===e.eventId))return false;mem.events.push(e);if(mem.events.length>5000)mem.events.shift();return true}
export const getTrends=async()=>col?((await col.trends.findOne({_id:'current'}))?.scores||{}):mem.trends;
export const setTrends=async s=>{if(col)await col.trends.replaceOne({_id:'current'},{_id:'current',scores:s,updatedAt:new Date()},{upsert:true});else mem.trends=s};
export async function createAccount(a){if(col){try{await col.accounts.insertOne({...a});return true}catch(x){if(x.code===11000)return false;throw x}}
  if(mem.accounts.has(a.usernameLower))return false;mem.accounts.set(a.usernameLower,a);return true}
export const getAccount=async n=>col?col.accounts.findOne({usernameLower:n},{projection:{_id:0}}):(mem.accounts.get(n)||null);
