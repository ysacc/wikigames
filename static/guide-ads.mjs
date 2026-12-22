export const OFFER_URLS=Object.freeze(['https://uplcm.com/4/12544402','https://araplhn.org/4/3658eebb52716bc6d4ec9a9966de9923']);
export const LAST_KEY='nexo-sponsored-last-click-v1';
export const LAST_COOKIE='nexo_sponsored_last_click_v1';
export function latestTimestamp(...values){
  const timestamps=values.filter(value=>value!==null&&value!==undefined).map(value=>typeof value==='string'&&/^\d+$/.test(value)?Number(value):typeof value==='number'?value:NaN);
  if(!timestamps.length)return null;
  return timestamps.every(value=>Number.isSafeInteger(value)&&value>=0)?Math.max(...timestamps):NaN;
}
export const CONFIG_URL='https://games.nexodistrito.lat/api/ads/direct-selection-config';
export function validConfig(value){
  return Boolean(value && typeof value.enabled==='boolean' &&
    Number.isInteger(value.monetagWeight) && value.monetagWeight>=0 && value.monetagWeight<=100 &&
    Number.isInteger(value.adsterraWeight) && value.adsterraWeight>=0 && value.adsterraWeight<=100 &&
    value.monetagWeight+value.adsterraWeight===100 &&
    Number.isInteger(value.cooldownMinutes) && value.cooldownMinutes>=0 && value.cooldownMinutes<=1440);
}
export function eligible({advertising,gpc,guest,previous,now,config}){
  return advertising===true && gpc!==true && guest===true && validConfig(config) && config.enabled===true && Number.isFinite(now) &&
    (previous===null || (Number.isFinite(previous) && previous>=0 && now-previous>=config.cooldownMinutes*60*1000));
}
export function intentionalClick(event){
  return event.isTrusted===true && event.type==='click' && event.button===0 && event.detail>0 &&
    !event.defaultPrevented && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey;
}
export function offerFor(random,config){return OFFER_URLS[random*100<config.monetagWeight?0:1];}
export function tryOffer({event,allowed,save,open,random,now,config}){
  if(!allowed || !validConfig(config) || !config.enabled || !intentionalClick(event))return false;
  if(!save(now))return false;
  try{open(offerFor(random,config),'_blank','noopener,noreferrer');}catch{}
  return true;
}
function init(){
  if(location.origin!=='https://wikigames.nexodistrito.lat')return;
  const cards=[...document.querySelectorAll('[data-guide-ad-card]')];
  if(!cards.length)return;
  const consent=()=>window.nexoConsent?.current?.()?.advertising===true;
  const blocked=()=>navigator.globalPrivacyControl===true;
  const account=document.querySelector('[data-nexo-account]');
  // A verified guest is the only session for which ad-free entitlement is known not to apply.
  const guest=()=>Boolean(account && account.getAttribute('aria-busy')==='false' && account.querySelector('.profile-link') && !account.querySelector('.nexo-account-status,.nexo-account-details'));
  let config=null, loading=false, lastFetch=0, timer;
  function cookieValue(){
    try{return document.cookie.split(';').map(value=>value.trim()).find(value=>value.startsWith(LAST_COOKIE+'='))?.slice(LAST_COOKIE.length+1)??null;}catch{return null;}
  }
  function localValue(){try{return localStorage.getItem(LAST_KEY);}catch{return null;}}
  function state(){
    const advertising=consent(),gpc=blocked(),guestSession=guest();
    return {advertising,gpc,guest:guestSession,previous:advertising&&!gpc&&guestSession?latestTimestamp(cookieValue(),localValue()):null,now:Date.now(),config};
  }
  function recordClick(value,config){
    let saved=false;
    try{document.cookie=LAST_COOKIE+'='+value+'; Domain=nexodistrito.lat; Path=/; Secure; SameSite=Lax; Max-Age=86400';saved=cookieValue()===String(value);}catch{}
    try{localStorage.setItem(LAST_KEY,String(value));saved=localValue()===String(value)||saved;}catch{}
    return saved||config.cooldownMinutes===0;
  }
  function sync(){
    clearTimeout(timer);
    const s=state(), allowed=eligible(s);
    for(const card of cards){
      const note=card.querySelector('[data-guide-ad-notice]');
      if(!note)continue;
      note.hidden=!allowed;
      if(allowed)card.setAttribute('aria-describedby',note.id);
      else card.removeAttribute('aria-describedby');
    }
    if(s.advertising && !s.gpc && validConfig(config) && config.enabled && Number.isFinite(s.previous)){
      const cooldown=config.cooldownMinutes*60000;
      const left=cooldown-(s.now-s.previous);
      if(left>0 && left<=cooldown)timer=setTimeout(sync,left+50);
    }
  }
  async function refresh(){
    if(!consent() || blocked()){config=null;sync();return;}
    if(loading){sync();return;}
    loading=true; config=null; sync();
    try{
      const response=await fetch(CONFIG_URL,{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(5000)});
      if(!response.ok)throw Error('config unavailable');
      const next=await response.json();
      if(validConfig(next) && consent() && !blocked())config=next;
    }catch{config=null;}
    finally{loading=false;lastFetch=Date.now();sync();}
  }
  for(const card of cards){
    card.addEventListener('click',event=>{
      const note=card.querySelector('[data-guide-ad-notice]');
      // Only disclosed same-tab standard navigation can open an offer.
      if(!note || note.hidden || card.target || card.hasAttribute('download'))return;
      const destination=new URL(card.href,location.href);
      if(destination.origin!==location.origin || !destination.pathname.startsWith('/wiki/'))return;
      const s=state();
      if(Date.now()-lastFetch>60000){void refresh();return;}
      const attempted=tryOffer({event,allowed:eligible(s),now:s.now,random:Math.random(),config:s.config,
        save:value=>recordClick(value,s.config),
        open:(...args)=>window.open(...args)});
      // The native anchor always navigates, even if the popup is blocked.
      if(attempted)sync();
    });
  }
  if(account)new MutationObserver(sync).observe(account,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-busy']});
  document.addEventListener('nexo:consent-change',refresh);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){if(Date.now()-lastFetch>60000)void refresh();else sync();}});
  window.addEventListener('pageshow',event=>{if(event.persisted)void refresh();else sync();});
  window.addEventListener('storage',sync);
  setInterval(()=>{if(document.visibilityState==='visible' && consent() && !blocked() && Date.now()-lastFetch>=60000)void refresh();},60000);
  void refresh();
}
if(typeof document!=='undefined')init();
