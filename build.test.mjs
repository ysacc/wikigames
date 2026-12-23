import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {games,socials} from './games.mjs';
import {gtaGuides,gtaUpdated} from './gta-guides.mjs';
await import('./build.mjs');
const read = path=>readFile(new URL('./dist/'+path,import.meta.url),'utf8');

test('build exposes every game, image, guide and social link',async()=>{
  const home=await read('index.html');
  for(const game of games){
    const route='wiki/'+game.id+'/';
    assert.ok(home.includes('href="/'+route+'"'));
    const page=await read(route+'index.html');
    assert.match(page,/<h1>/);
    assert.ok(page.includes('/art/'+game.id+'.webp'));
    assert.equal((page.match(/class="guide"/g)||[]).length,game.tips.length+Number(Boolean(game.video))+Number(game.id==='league-of-legends'));
    for(const [,url] of socials)assert.ok(page.includes(url));
    assert.ok((await read('sitemap.xml')).includes('/'+route));
    if(game.video)assert.ok(page.includes('data-video="'+game.video[0]+'"'));
  }
});

test('GTA VI article hub links to all indexed guides, with unique metadata and click-to-load official videos',async()=>{
  const hub=await read('wiki/gta-6/index.html');
  const sitemap=await read('sitemap.xml');
  for(const guide of gtaGuides){
    const path='/wiki/gta-6/'+guide.slug+'/';
    const html=await read(path.slice(1)+'index.html');
    assert.ok(hub.includes('href="'+path+'"'));
    assert.ok(sitemap.includes(path+'</loc><lastmod>'+gtaUpdated));
    assert.ok(html.includes('rel="canonical" href="'+new URL(process.env.SITE_URL || 'https://wikigames.nexodistrito.lat').origin+path+'"'));
    assert.match(html,/<title>[^<]+<\/title>/);
    assert.equal((html.match(/<h1>/g)||[]).length,1);
    assert.ok(html.includes('href="/wiki/gta-6/"'));
    assert.ok(!html.includes('<iframe'));
    for(const [id] of guide.videos){
      assert.ok(html.includes('data-video="'+id+'" data-no-autoplay'));
      assert.ok(html.includes('https://www.youtube.com/watch?v='+id));
    }
    for(const other of gtaGuides.filter(g=>g!==guide))assert.ok(html.includes('/wiki/gta-6/'+other.slug+'/'));
  }
});
test('GTA guides have exactly one disclosed and optional external Monetag offer',async()=>{
 const home=await read('index.html');
 const hub=await read('wiki/gta-6/index.html');
 for(const html of [home,hub])assert.ok(!html.includes('https://uplcm.com/4/12544402'));
 for(const g of gtaGuides){
   const html=await read('wiki/gta-6/'+g.slug+'/index.html');
   assert.equal((html.match(/data-guide-sponsored-link/g)||[]).length,1);
   assert.ok(html.includes('data-guide-sponsored-link target="_blank" rel="sponsored noopener noreferrer"'));
   assert.ok(html.includes('data-guide-sponsored hidden'));
   assert.ok(!html.includes('https://uplcm.com/4/12544402'));
   assert.ok(html.includes('PUBLICIDAD · MONETAG'));
   assert.ok(!/<script[^>]+src="[^"]*uplcm\.com/.test(html));
   assert.ok(html.indexOf('id="tema-2"')<html.indexOf('PUBLICIDAD · MONETAG'));
 }
});

import {eligible,validConfig,createPopunderController,permittedPage,checkGuest,loadConfig,checkProviderConsent,MONETAG_ONCLICK_SRC,MONETAG_ONCLICK_ZONE,MONETAG_DIRECT} from './static/guide-ads.mjs';
const config={enabled:true,monetagWeight:50,adsterraWeight:50,cooldownMinutes:15};
const state={advertising:true,gpc:false,guest:true,providerConsent:true,config};
function fixture({sample=.3,origin='https://wikigames.nexodistrito.lat',pathname='/',topLevel=true}={}){
  const scripts=[];let reloads=0;
  const link={href:'',removeAttribute(name){if(name==='href')this.href=''}};
  const sponsor={hidden:true,querySelector:()=>link};
  const document={
    head:{appendChild(script){scripts.push(script)}},
    createElement:()=>({dataset:{},remove(){this.removed=true}}),
    querySelectorAll:()=>[sponsor],
  };
  const controller=createPopunderController({origin,pathname,topLevel,document,reload:()=>reloads++,random:()=>sample});
  return {controller,scripts,sponsor,link,reloads:()=>reloads};
}
test('normal native navigation and disclosure only from shared privacy/preferences',async()=>{
  for(const html of [await read('index.html'),await read('wiki/gta-6/index.html')]){
    assert.ok(!html.includes('data-guide-ad-card'));
    assert.ok(!html.includes('data-guide-ad-notice'));
    assert.ok(!html.includes('Al continuar, se abre una oferta publicitaria en otra pestaña.'));
    assert.ok(!html.includes('onclick='));
    assert.ok(html.includes('/guide-ads.mjs'));
    assert.ok(html.includes('nexo-common.js?v=8'));
    assert.ok(html.includes('https://nexodistrito.lat/privacidad/'));
  }
  const js=await read('guide-ads.mjs');
  assert.ok(!js.includes('window.open'));
  assert.ok(!js.includes('preventDefault'));
  assert.ok(!js.includes("addEventListener('click'"));
  assert.ok(!js.includes('https://araplhn.org/'));
});
test('selection config fail-closed, consent, GPC, verified guest and provider consent',()=>{
  assert.ok(validConfig(config));
  for(const malformed of [null,{}, {...config,enabled:'true'}, {...config,monetagWeight:51}, {...config,adsterraWeight:-1}, {...config,cooldownMinutes:-1}, {...config,cooldownMinutes:1441}, {...config,cooldownMinutes:1.5}])assert.ok(!validConfig(malformed));
  assert.ok(eligible(state));
  for(const changes of [{advertising:false},{advertising:null},{gpc:true},{guest:false},{guest:null},{providerConsent:false},{providerConsent:null},{config:null},{config:{...config,enabled:false}}]){
    const f=fixture();assert.ok(!eligible({...state,...changes}));
    assert.equal(f.controller.sync({...state,...changes}),false);
    assert.equal(f.scripts.length,0);assert.equal(f.sponsor.hidden,true);assert.equal(f.link.href,'');
  }
});
test('approved Monetag OnClick tag is exactly one head script, no direct CTA simultaneously; revocation reloads',()=>{
  const f=fixture();
  assert.equal(f.controller.sync(state),true);
  assert.equal(f.controller.sync(state),true);
  assert.equal(f.scripts.length,1);
  assert.equal(f.scripts[0].dataset.zone,MONETAG_ONCLICK_ZONE);
  assert.equal(f.scripts[0].src,MONETAG_ONCLICK_SRC);
  assert.equal(f.sponsor.hidden,true);assert.equal(f.link.href,'');
  assert.equal(f.controller.sync({...state,advertising:false}),false);
  assert.equal(f.scripts[0].removed,true);
  assert.equal(f.reloads(),1);assert.equal(f.controller.active(),false);
  assert.equal(f.controller.sync(state),false);assert.equal(f.scripts.length,1);
});
test('stable weighted page sample and only explicit labelled fallback when unselected',()=>{
  const f=fixture({sample:.5});
  assert.equal(f.controller.sync(state),false);
  assert.equal(f.scripts.length,0);assert.equal(f.sponsor.hidden,false);assert.equal(f.link.href,MONETAG_DIRECT);
  assert.equal(f.controller.sync({...state,config:{...config,monetagWeight:100,adsterraWeight:0}}),true);
  assert.equal(f.scripts.length,1);assert.equal(f.sponsor.hidden,true);
  assert.equal(f.controller.sync({...state,config:{...config,monetagWeight:0,adsterraWeight:100}}),false);
  assert.equal(f.reloads(),1);
});
test('strict production origin, wiki paths only, top-level documents only',()=>{
  for(const options of [{origin:'https://wikigames-rho.vercel.app'},{origin:'https://anime.nexodistrito.lat'},{pathname:'/admin/'},{topLevel:false}]){
    const f=fixture(options);assert.equal(f.controller.sync(state),false);assert.equal(f.scripts.length,0);assert.equal(f.sponsor.hidden,true);
  }
  assert.ok(permittedPage({origin:'https://wikigames.nexodistrito.lat',pathname:'/wiki/gta-6/plataformas-ediciones/',topLevel:true}));
});
test('verified guest and config requests fail closed on errors, invalid data, unknown session',async()=>{
  const ok=json=>async()=>({ok:true,json:async()=>json});
  assert.ok(await checkGuest(ok({signedIn:false})));
  for(const data of [{signedIn:true},{signedIn:null},{},null])assert.equal(await checkGuest(ok(data)),false);
  assert.equal(await checkGuest(async()=>({ok:false,json:async()=>({signedIn:false})})),false);
  assert.equal(await checkGuest(async()=>{throw Error('network')}),false);
  assert.deepEqual(await loadConfig(ok(config)),config);
  assert.equal(await loadConfig(ok({enabled:true})),null);
  assert.equal(await loadConfig(async()=>{throw Error('network')}),null);
});
test('TCF provider consent fails closed whenever applicability is uncertain or GDPR applies',async()=>{
  assert.ok(await checkProviderConsent({}));
  const mock=(gdprApplies)=>({__tcfapi(action,version,cb){if(action==='addEventListener')cb({gdprApplies,eventStatus:'tcloaded',listenerId:1},true);}});
  assert.equal(await checkProviderConsent(mock(false)),true);
  assert.equal(await checkProviderConsent(mock(true)),false);
  assert.equal(await checkProviderConsent(mock(undefined)),false);
  assert.equal(await checkProviderConsent({__tcfapi(){throw Error('CMP')}}),false);
});

import {editorialGuides,editorialUpdated} from './editorial-guides.mjs';
test('new editorial guides are accessible from home, game hub and related guides, with unique canonicals',async()=>{
  const home=await read('index.html');
  const sitemap=await read('sitemap.xml');
  const origin=new URL(process.env.SITE_URL || 'https://wikigames.nexodistrito.lat').origin;
  for(const guide of editorialGuides){
    const path='/wiki/'+guide.game+'/'+guide.slug+'/';
    const game=await read('wiki/'+guide.game+'/index.html');
    const html=await read(path.slice(1)+'index.html');
    for(const linking of [home,game])assert.ok(linking.includes('href="'+path+'"'));
    assert.ok(sitemap.includes(origin+path+'</loc><lastmod>'+editorialUpdated+'</lastmod>'));
    assert.ok(html.includes('rel="canonical" href="'+origin+path+'"'));
    assert.equal((html.match(/<h1>/g)||[]).length,1);
    assert.ok(html.includes('href="/wiki/'+guide.game+'/"'));
    assert.ok(html.includes('id="fuentes"'));
    for(const [,link] of guide.sources)assert.ok(html.includes(link));
    for(const other of editorialGuides.filter(g=>g!==guide))assert.ok(html.includes('/wiki/'+other.game+'/'+other.slug+'/'));
    assert.ok(!html.includes('data-guide-ad-card'));
    assert.ok(!html.includes('https://uplcm.com/'));
    assert.ok(!html.includes('https://araplhn.org/'));
    assert.ok(!html.includes('<iframe'));
  }
});
test('Pokémon UNITE guide links the official closure announcement and local time',async()=>{
  const page=await read('wiki/pokemon-unite/cierre-servidores-biblioteca/index.html');
  assert.ok(page.includes('23 de marzo de 2027'));
  assert.ok(page.includes('22 de marzo de 2027 a las 19:00'));
  assert.ok(page.includes('https://unite.pokemon.com/es-mx/news/unite-end-of-service/'));
});
