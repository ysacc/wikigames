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
