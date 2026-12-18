import {useEffect,useState} from 'react';
const D={theme:'system',size:100,contrast:false,motion:false,font:false,calm:false};
const load=()=>{try{return{...D,...JSON.parse(localStorage.getItem('cv-prefs')||'{}')}}catch{return D}};
export function applyPrefs(p){const d=document.documentElement,sys=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';
  d.dataset.theme=p.theme==='system'?sys:p.theme;d.style.setProperty('--scale',p.size/100);
  const set=(k,v)=>v?d.setAttribute('data-'+k,v===true?'1':v):d.removeAttribute('data-'+k);
  set('contrast',p.contrast&&'high');set('motion',p.motion&&'reduce');set('font',p.font&&'readable');set('calm',p.calm)}
export function usePrefs(){const[p,setP]=useState(load);
  useEffect(()=>{applyPrefs(p);localStorage.setItem('cv-prefs',JSON.stringify(p))},[p]);return[p,v=>setP(o=>({...o,...v}))]}
