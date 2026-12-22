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
   assert.equal((html.match(/https:\/\/uplcm\.com\/4\/12544402/g)||[]).length,1);
   assert.ok(html.includes('href="https://uplcm.com/4/12544402" target="_blank" rel="sponsored noopener noreferrer"'));
   assert.ok(html.includes('PUBLICIDAD · MONETAG'));
   assert.ok(!/<script[^>]+src="[^"]*uplcm\.com/.test(html));
   assert.ok(html.indexOf('id="tema-2"')<html.indexOf('PUBLICIDAD · MONETAG'));
 }
});

import {eligible,intentionalClick,offerFor,tryOffer,validConfig,latestTimestamp,OFFER_URLS} from './static/guide-ads.mjs';
test('guide cards disclose selection advertising, without blocking native navigation',async()=>{
  const home=await read('index.html');
  const hub=await read('wiki/gta-6/index.html');
  for(const html of [home,hub]){
    assert.ok(html.includes('data-guide-ad-card'));
    assert.ok(html.includes('data-guide-ad-notice hidden'));
    assert.ok(html.includes('Al continuar, se abre una oferta publicitaria en otra pestaña.'));
    assert.ok(!html.includes('onclick='));
    assert.ok(html.includes('/guide-ads.mjs'));
  }
});
test('selection config fail-closed, consent, GPC, dynamic cooldown and weighting, modified clicks',()=>{
 const config={enabled:true,monetagWeight:50,adsterraWeight:50,cooldownMinutes:15};
 const s={advertising:true,gpc:false,guest:true,previous:null,now:1000000,config};
 assert.ok(validConfig(config)); for(const malformed of [null,{}, {...config,enabled:'true'}, {...config,monetagWeight:51}, {...config,adsterraWeight:-1}, {...config,cooldownMinutes:-1}, {...config,cooldownMinutes:1441}, {...config,cooldownMinutes:1.5}])assert.ok(!validConfig(malformed));
 assert.ok(eligible(s));assert.ok(!eligible({...s,advertising:false}));assert.ok(!eligible({...s,gpc:true}));assert.ok(!eligible({...s,guest:false}));assert.ok(!eligible({...s,config:null}));assert.ok(!eligible({...s,config:{...config,enabled:false}}));assert.ok(!eligible({...s,previous:s.now}));assert.ok(!eligible({...s,previous:NaN}));assert.ok(eligible({...s,previous:s.now-900000}));
 assert.ok(eligible({...s,previous:s.now,config:{...config,cooldownMinutes:0}}));assert.ok(!eligible({...s,previous:s.now-60000}));assert.ok(eligible({...s,previous:s.now-60000,config:{...config,cooldownMinutes:1}}));
 const e={isTrusted:true,type:'click',button:0,detail:1};
 assert.ok(intentionalClick(e));for(const change of [{isTrusted:false},{detail:0},{button:1},{ctrlKey:true},{metaKey:true},{shiftKey:true},{altKey:true},{defaultPrevented:true}])assert.ok(!intentionalClick({...e,...change}));
 assert.equal(offerFor(0,config),OFFER_URLS[0]);assert.equal(offerFor(.49,config),OFFER_URLS[0]);assert.equal(offerFor(.5,config),OFFER_URLS[1]);assert.equal(offerFor(.99,config),OFFER_URLS[1]);assert.equal(offerFor(0,{...config,monetagWeight:0,adsterraWeight:100}),OFFER_URLS[1]);assert.equal(offerFor(.99,{...config,monetagWeight:100,adsterraWeight:0}),OFFER_URLS[0]);
 const calls=[];const args={event:e,allowed:true,now:s.now,random:.8,config,save:t=>{calls.push(t);return true;},open:(...a)=>calls.push(a)};
 assert.ok(!tryOffer({...args,allowed:false}));assert.ok(!tryOffer({...args,event:{...e,ctrlKey:true}}));assert.ok(!tryOffer({...args,save:()=>false}));assert.ok(!tryOffer({...args,config:null}));assert.equal(calls.length,0);
 assert.ok(tryOffer(args));assert.equal(calls.length,2);assert.equal(calls[1][0],OFFER_URLS[1]);assert.equal(calls[1][1],'_blank');assert.equal(calls[1][2],'noopener,noreferrer');
 // Popup blockers must not trigger retry or block original page navigation.
 assert.ok(tryOffer({...args,open:()=>{throw Error('blocked')}}));
});

test('shared domain cooldown timestamp uses latest valid value',()=>{
 assert.equal(latestTimestamp(null,null),null);
 assert.equal(latestTimestamp('500',null),500);
 assert.equal(latestTimestamp(null,'700'),700);
 assert.equal(latestTimestamp('800','700'),800);
 assert.equal(latestTimestamp('600','900'),900);
 assert.ok(Number.isNaN(latestTimestamp('bad','900')));
 assert.ok(Number.isNaN(latestTimestamp('-1',null)));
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
