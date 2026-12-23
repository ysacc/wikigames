export const CONFIG_URL='https://games.nexodistrito.lat/api/ads/direct-selection-config';
export const SESSION_URL='https://nexodistrito.lat/identity/ecosystem-session/';
export const MONETAG_ONCLICK_SRC='https://al5sm.com/tag.min.js';
export const MONETAG_ONCLICK_ZONE='12550755';
export const MONETAG_DIRECT='https://uplcm.com/4/12544402';

export function validConfig(value){
  return Boolean(value && typeof value.enabled==='boolean' &&
    Number.isInteger(value.monetagWeight) && value.monetagWeight>=0 && value.monetagWeight<=100 &&
    Number.isInteger(value.adsterraWeight) && value.adsterraWeight>=0 && value.adsterraWeight<=100 &&
    value.monetagWeight+value.adsterraWeight===100 &&
    Number.isInteger(value.cooldownMinutes) && value.cooldownMinutes>=0 && value.cooldownMinutes<=1440);
}
export function eligible({advertising,gpc,guest,providerConsent,config}){
  return advertising===true && gpc!==true && guest===true && providerConsent===true &&
    validConfig(config) && config.enabled===true;
}
export function permittedPage({origin,pathname,topLevel}){
  return origin==='https://wikigames.nexodistrito.lat' && topLevel===true &&
    (pathname==='/' || /^\/wiki\/[a-z0-9-]+(?:\/[a-z0-9-]+)?\/?$/.test(pathname));
}

export function createPopunderController({document,reload,random=Math.random,origin,pathname,topLevel}){
  const allowedPage=permittedPage({origin,pathname,topLevel});
  const sponsors=allowedPage?[...document.querySelectorAll('[data-guide-sponsored]')]:[];
  const sample=random()*100;
  let script=null,reloading=false;
  function syncSponsor(allowed){
    for(const sponsor of sponsors){
      sponsor.hidden=!allowed;
      const link=sponsor.querySelector('[data-guide-sponsored-link]');
      if(!link)continue;
      if(allowed)link.href=MONETAG_DIRECT;
      else link.removeAttribute('href');
    }
  }
  function revoke(){
    syncSponsor(false);
    if(script&&!reloading){
      reloading=true;
      script.remove();
      // Provider listeners may already have been registered. A fresh page is required.
      reload();
    }
    return false;
  }
  function sync(state){
    if(reloading)return false;
    if(!allowedPage || !eligible(state))return revoke();
    if(!(sample<state.config.monetagWeight)){
      if(script)return revoke();
      // No Adsterra OnClick zone has been issued for WikiGames.
      // Keep only the existing explicitly labelled optional offer on the other cohort.
      syncSponsor(true);
      return false;
    }
    syncSponsor(false);
    if(script)return true;
    script=document.createElement('script');
    script.dataset.zone=MONETAG_ONCLICK_ZONE;
    script.src=MONETAG_ONCLICK_SRC;
    document.head.appendChild(script);
    return true;
  }
  return {sync,revoke,active:()=>Boolean(script)&&!reloading};
}

export async function loadConfig(fetcher=fetch){
  try{
    const response=await fetcher(CONFIG_URL,{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(5000)});
    const value=response.ok?await response.json():null;
    return validConfig(value)?value:null;
  }catch{return null;}
}
export async function checkGuest(fetcher=fetch){
  try{
    const response=await fetcher(SESSION_URL,{credentials:'include',cache:'no-store',signal:AbortSignal.timeout(8000)});
    return response.ok && (await response.json()).signedIn===false;
  }catch{return false;}
}
// The existing Nexo preference authorizes this format. If a TCF CMP is present,
// do not assume nonessential consent, or guess the provider's TCF vendor ID.
export function checkProviderConsent(win){
  if(typeof win.__tcfapi!=='function')return Promise.resolve(true);
  return new Promise(resolve=>{
    let completed=false, listener;
    const timeout=setTimeout(()=>finish(false),2000);
    function finish(allowed){
      if(completed)return;
      completed=true;
      clearTimeout(timeout);
      if(listener!==undefined)try{win.__tcfapi('removeEventListener',2,()=>{},listener);}catch{}
      resolve(allowed);
    }
    try{
      win.__tcfapi('addEventListener',2,(tc,success)=>{
        listener=tc?.listenerId;
        if(completed){if(listener!==undefined)try{win.__tcfapi('removeEventListener',2,()=>{},listener);}catch{}return;}
        if(success && ['tcloaded','useractioncomplete'].includes(tc?.eventStatus))finish(tc.gdprApplies===false);
      });
    }catch{finish(false);}
  });
}
function init(){
  const page={origin:location.origin,pathname:location.pathname,topLevel:window.top===window.self};
  if(!permittedPage(page))return;
  const controller=createPopunderController({document,reload:()=>location.reload(),...page});
  const advertising=()=>window.nexoConsent?.current?.()?.advertising===true;
  const gpc=()=>navigator.globalPrivacyControl===true;
  let epoch=0;
  async function refresh(){
    const request=++epoch;
    if(!advertising() || gpc()){controller.revoke();return;}
    const [config,guest,providerConsent]=await Promise.all([loadConfig(),checkGuest(),checkProviderConsent(window)]);
    if(request!==epoch)return;
    controller.sync({advertising:advertising(),gpc:gpc(),guest,config,providerConsent});
  }
  document.addEventListener('nexo:consent-change',()=>void refresh());
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')void refresh();});
  window.addEventListener('pageshow',()=>void refresh());
  window.addEventListener('focus',()=>void refresh());
  setInterval(()=>{if(document.visibilityState==='visible')void refresh();},60000);
  void refresh();
}
if(typeof document!=='undefined')init();
