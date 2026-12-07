import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {games,socials} from './games.mjs';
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
