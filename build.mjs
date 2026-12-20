import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { games, socials } from './games.mjs';

const output = new URL('./dist/', import.meta.url);
const origin = new URL(process.env.SITE_URL || 'https://wikigames.nexodistrito.lat').origin;
const escape = value => String(value).replace(/[&<>"']/g, character => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
}[character]));
const links = entries => entries.map(([name,url]) =>
  `<a href="${escape(url)}" rel="noopener noreferrer" target="_blank">${escape(name)}</a>`).join('');
const footer = `<footer><div><strong>Shami Gameplays</strong><nav aria-label="Redes de Shami Gameplays">${links(socials)}</nav></div><a href="https://nexodistrito.lat/">NexoDistrito ↗</a><a href="https://games.nexodistrito.lat/">Arcade Nexus ↗</a></footer>`;
const art = id => '/art/'+id+'.webp';
const pathFor = game => '/wiki/'+game.id+'/';
const page = ({title,description,path,image,body,schema,type="website"}) => `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)}</title><meta name="description" content="${escape(description)}">
<link rel="canonical" href="${escape(origin+path)}"><meta property="og:type" content="${type}"><meta property="og:locale" content="es_PE">
<meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(description)}">
<meta property="og:url" content="${escape(origin+path)}"><meta property="og:image" content="${escape(origin+image)}">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org',inLanguage:'es',...schema}).replaceAll('<','\\u003c')}</script>
<meta name="theme-color" content="#101318"><link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="stylesheet" href="/style.css">
</head><body><a class="skip" href="#main">Saltar al contenido</a>
<header class="mast"><a href="/" class="wordmark"><span aria-hidden="true">◈</span>Wiki<span>Games</span></a><nav aria-label="Principal"><a href="/#juegos">Explorar wikis</a><a href="https://games.nexodistrito.lat/">Arcade Nexus ↗</a></nav><nav class="nexo-account" data-nexo-account aria-label="Cuenta"></nav></header>
${body}${footer}<script defer src="https://games.nexodistrito.lat/nexo-common.js?v=3"></script><script type="module" src="/main.mjs"></script><script defer src="/kofi-widget.js"></script></body></html>`;

await rm(output,{recursive:true,force:true});
await cp(new URL('./static/',import.meta.url),output,{recursive:true});

const pagination = (id, label) => `<nav id="${id}" class="catalog-pages" aria-label="${label}" hidden>
  <button type="button" data-previous>Anterior</button><span role="status"></span><button type="button" data-next>Siguiente</button>
</nav>`;
const cards=games.map(game=>`<article class="cover-card" data-game="${escape(game.name+' '+game.aliases+' '+game.genre)}">
<a href="${pathFor(game)}"><img src="${art(game.id)}" alt="" width="480" height="270" loading="lazy"><div>
<span class="genre">${escape(game.genre)}</span><h3>${escape(game.name)}</h3><span class="read">Ver wiki →</span></div></a></article>`).join('');
await writeFile(new URL('index.html',output),page({
  title:'WikiGames | Guías de videojuegos en español',
  description:'Explora guías de Brawl Stars, League of Legends, Pokémon UNITE, GTA VI y VALORANT en español.',
  image:art('home'),path:'/',
  schema:{'@type':'WebSite',name:'WikiGames',url:origin+'/'},
  body:`<main id="main"><section class="hero" style="--cover:url('/art/home.webp')"><div>
<h1>Guías para<br>jugar mejor<span>.</span></h1><p>Explora las wikis de tus juegos y encuentra guías, estrategias y recursos oficiales en español.</p>
<a class="button" href="#juegos">Explorar juegos ↓</a></div></section>
<section id="juegos" class="catalog"><div class="section-title"><h2 id="wiki-catalog-title" tabindex="-1">Wikis de juegos</h2><label class="search" for="game-search">Buscar juego<input id="game-search" type="search" placeholder="LoL, GTA 6, Brawl Stars…"></label></div>
<p id="search-empty" role="status" hidden>No se encontraron juegos.</p><div class="covers">${cards}</div>${pagination("wiki-pages","Páginas de wikis")}</section></main>`,
}));

for(const game of games){
  const id=game.id;
  const sections=game.tips.map(([name,copy],index)=>`<section id="guia-${index+1}" class="guide"><h2>${escape(name)}</h2><p>${escape(copy)}</p></section>`).join('');
  const index=game.tips.map(([name],i)=>`<li><a href="#guia-${i+1}">${escape(name)}</a></li>`).join('');
  const video=game.video ? `<section class="guide"><h2>Video oficial</h2><div class="video" data-video="${escape(game.video[0])}">
    <p>${escape(game.video[1])}</p><button type="button" class="button">Reproducir en esta página</button>
    </div><a href="https://www.youtube.com/watch?v=${escape(game.video[0])}" target="_blank" rel="noopener noreferrer">Abrir en YouTube ↗</a></section>` : '';
  const dragon=id==='league-of-legends' ? `<section id="dragon" class="guide"><h2 id="dragon-title" tabindex="-1">Campeones y objetos</h2>
<div class="dragon-controls"><label>Tipo<select id="dragon-kind"><option value="champion">Campeones</option><option value="item">Objetos</option></select></label><label>Buscar<input type="search" id="dragon-search" placeholder="Nombre"></label></div>
<p id="dragon-status" role="status">Consultando Data Dragon…</p><ul id="dragon-list" class="dragon-list"></ul>${pagination("dragon-pages","Páginas de resultados de Riot")}</section>` : '';
  const dir=new URL('wiki/'+id+'/',output);
  await mkdir(dir,{recursive:true});
  await writeFile(new URL('index.html',dir),page({ title:game.name+' | Guía en español · WikiGames',description:game.intro,image:art(id),path:pathFor(game),type:'article',
    schema:{'@type':'Article',headline:'Guía de '+game.name,description:game.intro,image:origin+art(id),
      mainEntityOfPage:origin+pathFor(game),about:{'@type':'VideoGame',name:game.name},
      publisher:{'@type':'Organization',name:'WikiGames',url:origin+'/'}},
    body:`<main id="main"><a class="back" href="/#juegos">← Todas las wikis</a>
<section class="hero wiki-hero" style="--cover:url('${art(id)}')"><div><span class="genre">${escape(game.genre)}</span><h1>${escape(game.name)}</h1><p>${escape(game.intro)}</p></div></section>
<div class="wiki-layout"><aside><nav aria-label="En esta wiki"><strong>En esta wiki</strong><ul>${index}${dragon?'<li><a href="#dragon">Campeones y objetos</a></li>':''}</ul></nav></aside>
<article>${sections}${dragon}${video}<section class="guide sources"><h2>Fuentes y enlaces</h2>${links(game.sources)}<p>Guía independiente de fans. Portada ilustrativa.</p></section></article></div></main>`
  }));
}

const urls=['/',...games.map(pathFor)];
await writeFile(new URL('sitemap.xml',output),`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(path=>'<url><loc>'+escape(origin+path)+'</loc></url>').join('')}</urlset>\n`);
await writeFile(new URL('robots.txt',output),`User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
console.log(`Generadas ${urls.length} páginas en dist/.`);
