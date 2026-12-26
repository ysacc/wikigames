import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { games, socials } from './games.mjs';
import { gtaGuides, gtaUpdated } from './gta-guides.mjs';
import { editorialGuides, editorialUpdated } from './editorial-guides.mjs';

const output = new URL('./dist/', import.meta.url);
const origin = new URL(process.env.SITE_URL || 'https://wikigames.nexodistrito.lat').origin;
const escape = value => String(value).replace(/[&<>"']/g, character => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
}[character]));
const links = entries => entries.map(([name,url]) =>
  `<a href="${escape(url)}" rel="noopener noreferrer" target="_blank">${escape(name)}</a>`).join('');
const footer = `<footer><div><strong>Shami Gameplays</strong><nav aria-label="Redes de Shami Gameplays">${links(socials)}</nav></div><a href="https://nexodistrito.lat/">NexoDistrito ↗</a><a href="https://games.nexodistrito.lat/">Arcade Nexus ↗</a><a href="https://nexodistrito.lat/privacidad/">Privacidad y preferencias</a></footer>`;
const art = id => '/art/'+id+'.webp';
const pathFor = game => '/wiki/'+game.id+'/';
const gtaPath = guide => '/wiki/gta-6/'+guide.slug+'/';
const editorialPath = guide => '/wiki/'+guide.game+'/'+guide.slug+'/';
const editorialCards = entries => '<div class="gta-cards">'+entries.map(g=>`<a class="gta-card editorial-card" href="${editorialPath(g)}"><small>${escape(g.label)}</small><h3>${escape(g.title)}</h3><p>${escape(g.description)}</p><span>Leer guía →</span></a>`).join('')+'</div>';
const editorialHub = (entries, title='Guías nuevas') => entries.length ? `<section class="gta-hub" aria-label="${escape(title)}"><div class="gta-heading"><span class="genre">GUÍAS DE LA COMUNIDAD</span><h2>${escape(title)}</h2></div>${editorialCards(entries)}</section>` : '';
const editorialDate = '<p class="gta-updated">Revisión editorial: <time datetime="'+editorialUpdated+'">22 de diciembre de 2026</time> · Consulta siempre las fuentes oficiales.</p>';
const gtaCards = (omit='') => '<div class="gta-cards">'+gtaGuides.filter(g=>g.slug!==omit).map(g=>`<a class="gta-card" href="${gtaPath(g)}"><small>${escape(g.label)}</small><h3>${escape(g.title)}</h3><p>${escape(g.description)}</p><span>Leer guía →</span></a>`).join('')+'</div>';
const gtaVideos = videos => videos.map(([id,title])=>`<figure class="gta-video"><div class="video" data-video="${escape(id)}" data-no-autoplay><p>${escape(title)}</p><small>Al reproducir, conectas con YouTube.</small><button type="button" class="button">Cargar video oficial</button></div><figcaption><a href="https://www.youtube.com/watch?v=${escape(id)}" target="_blank" rel="noopener noreferrer">Ver en el canal oficial ↗</a></figcaption></figure>`).join('');
const guideAd = '<aside class="guide-ad" aria-label="Publicidad" data-guide-sponsored hidden><div><span class="guide-ad-label">PUBLICIDAD · MONETAG</span><strong>Descubre una oferta patrocinada</strong><p>Enlace publicitario externo. Se abre en otra pestaña; el contenido de la oferta puede variar. No es necesario visitarlo para leer la guía.</p></div><a data-guide-sponsored-link target="_blank" rel="sponsored noopener noreferrer" class="guide-ad-link" aria-label="Ver oferta patrocinada externa, abre en otra pestaña">Ver oferta ↗</a></aside>';
const updated = '<p class="gta-updated">Última revisión: <time datetime="'+gtaUpdated+'">22 de diciembre de 2026</time> · Fuentes oficiales · Sin destripes de la historia</p>';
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
${body}${footer}<script defer src="https://games.nexodistrito.lat/nexo-common.js?v=8"></script><script type="module" src="/main.mjs"></script><script type="module" src="/guide-ads.mjs"></script><script defer src="/kofi-widget.js"></script></body></html>`;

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
  description:'Guías de Brawl Stars, LoL, Pokémon UNITE, GTA VI y VALORANT: estrategias, roles, novedades y enlaces oficiales en español.',
  image:art('home'),path:'/',
  schema:{'@type':'WebSite',name:'WikiGames',url:origin+'/'},
  body:`<main id="main"><section class="hero" style="--cover:url('/art/home.webp')"><div>
<h1>Guías para<br>jugar mejor<span>.</span></h1><p>Explora las wikis de tus juegos y encuentra guías, estrategias y recursos oficiales en español.</p>
<a class="button" href="#juegos">Explorar juegos ↓</a></div></section>
${editorialHub(editorialGuides,"Guías recientes")}<section id="juegos" class="catalog"><div class="section-title"><h2 id="wiki-catalog-title" tabindex="-1">Wikis de juegos</h2><label class="search" for="game-search">Buscar juego<input id="game-search" type="search" placeholder="LoL, GTA 6, Brawl Stars…"></label></div>
<p id="search-empty" role="status" hidden>No se encontraron juegos.</p><div class="covers">${cards}</div>${pagination("wiki-pages","Páginas de wikis")}</section></main>`,
}));

for(const game of games){
  const id=game.id;
  const sections=game.tips.map(([name,copy],index)=>`<section id="guia-${index+1}" class="guide"><h2>${escape(name)}</h2><p>${escape(copy)}</p></section>`).join('');
  const index=game.tips.map(([name],i)=>`<li><a href="#guia-${i+1}">${escape(name)}</a></li>`).join('');
  const video=game.video ? `<section class="guide"><h2>Video oficial</h2><div class="video" data-video="${escape(game.video[0])}"${id==='gta-6'?' data-no-autoplay':''}>
    <p>${escape(game.video[1])}</p>${id==='gta-6'?'<small>Al reproducir, conectas con YouTube.</small>':''}<button type="button" class="button">Reproducir en esta página</button>
    </div><a href="https://www.youtube.com/watch?v=${escape(game.video[0])}" target="_blank" rel="noopener noreferrer">Abrir en YouTube ↗</a></section>` : '';
  const dragon=id==='league-of-legends' ? `<section id="dragon" class="guide"><h2 id="dragon-title" tabindex="-1">Campeones y objetos</h2>
<div class="dragon-controls"><label>Tipo<select id="dragon-kind"><option value="champion">Campeones</option><option value="item">Objetos</option></select></label><label>Buscar<input type="search" id="dragon-search" placeholder="Nombre"></label></div>
<p id="dragon-status" role="status">Consultando Data Dragon…</p><ul id="dragon-list" class="dragon-list"></ul>${pagination("dragon-pages","Páginas de resultados de Riot")}</section>` : '';
  const gtaHub = id==='gta-6' ? `<section class="gta-hub" id="guias-gta"><div class="gta-heading"><span class="genre">GUÍAS ACTUALIZADAS</span><h2>Todo lo que necesitas para jugar GTA VI</h2>${updated}</div>${gtaCards()}</section>` : '';
  const dir=new URL('wiki/'+id+'/',output);
  await mkdir(dir,{recursive:true});
  await writeFile(new URL('index.html',dir),page({ title:game.name+' | Guía en español · WikiGames',description:game.intro,image:art(id),path:pathFor(game),type:'article',
    schema:{'@type':'Article',headline:'Guía de '+game.name,description:game.intro,image:origin+art(id),
      mainEntityOfPage:origin+pathFor(game),about:{'@type':'VideoGame',name:game.name},
      publisher:{'@type':'Organization',name:'WikiGames',url:origin+'/'}},
    body:`<main id="main"><a class="back" href="/#juegos">← Todas las wikis</a>
<section class="hero wiki-hero" style="--cover:url('${art(id)}')"><div><span class="genre">${escape(game.genre)}</span><h1>${escape(game.name)}</h1><p>${escape(game.intro)}</p></div></section>
${gtaHub}${editorialHub(editorialGuides.filter(g=>g.game===id),"Guías y novedades de "+game.name)}<div class="wiki-layout"><aside><nav aria-label="En esta wiki"><strong>En esta wiki</strong><ul>${id==='gta-6'?'<li><a href="#guias-gta">Todas las guías de GTA VI</a></li>':''}${index}${dragon?'<li><a href="#dragon">Campeones y objetos</a></li>':''}</ul></nav></aside>
<article>${sections}${dragon}${video}<section class="guide"><h2>Explora juegos online</h2><p>Si buscas una partida desde el navegador, descubre otros juegos gratuitos del catálogo de NexoDistrito Games.</p><a class="button" href="https://games.nexodistrito.lat/">Explorar juegos online gratis</a></section><section class="guide sources"><h2>Fuentes y enlaces</h2>${links(game.sources)}<p>Guía independiente de fans. Portada ilustrativa.</p></section></article></div></main>`
  }));
}

for(const guide of gtaGuides){
  const path=gtaPath(guide);
  const description=guide.description;
  const dir=new URL('.'+path,output);
  await mkdir(dir,{recursive:true});
  const toc=guide.sections.map(([heading],i)=>`<li><a href="#tema-${i+1}">${escape(heading)}</a></li>`).join('');
  const sections=guide.sections.map(([heading,html],i)=>`<section class="guide gta-section" id="tema-${i+1}"><h2>${escape(heading)}</h2>${html}</section>${i===1?guideAd:''}`).join('');
  await writeFile(new URL('index.html',dir),page({title:guide.title+' | WikiGames',description,path,image:art('gta-6'),type:'article',
    schema:{'@type':'Article',headline:guide.title,description,image:origin+art('gta-6'),dateModified:gtaUpdated,datePublished:gtaUpdated,mainEntityOfPage:origin+path,about:{'@type':'VideoGame',name:'Grand Theft Auto VI'},author:{'@type':'Organization',name:'WikiGames',url:origin+'/'},publisher:{'@type':'Organization',name:'WikiGames',url:origin+'/'}},
    body:`<main id="main" class="gta-article"><nav class="gta-breadcrumb" aria-label="Ruta"><a href="/">WikiGames</a> / <a href="/wiki/gta-6/">GTA VI</a> / <span>${escape(guide.label)}</span></nav>
<section class="hero wiki-hero gta-hero" style="--cover:url('/art/gta-6.webp')"><div><span class="genre">${escape(guide.label)}</span><h1>${escape(guide.title)}</h1><p>${escape(description)}</p></div></section>${updated}
<div class="wiki-layout"><aside><nav aria-label="En esta guía"><strong>En esta guía</strong><ul>${toc}${guide.videos.length?'<li><a href="#videos-oficiales">Videos oficiales</a></li>':''}<li><a href="#mas-guias">Más guías de GTA VI</a></li></ul></nav></aside>
<article>${sections}${guide.videos.length?`<section class="guide gta-section" id="videos-oficiales"><h2>Videos oficiales</h2><p>Si un video no se reproduce aquí, ábrelo directamente en YouTube. Algunos videos pueden requerir una cuenta con edad verificada.</p><div class="gta-video-grid">${gtaVideos(guide.videos)}</div></section>`:''}<p class="gta-disclaimer">Wiki independiente; no afiliada a Rockstar Games. Portada ilustrativa. La información puede cambiar con nuevas versiones del juego.</p></article></div>
<section class="gta-hub" id="mas-guias"><h2>Sigue explorando GTA VI</h2>${gtaCards(guide.slug)}<p><a class="button" href="/wiki/gta-6/">Volver a la wiki de GTA VI →</a></p></section><section class="guide"><h2>Explora juegos online</h2><p>Si buscas una partida desde el navegador, descubre otros juegos gratuitos del catálogo de NexoDistrito Games.</p><a class="button" href="https://games.nexodistrito.lat/">Explorar juegos online gratis</a></section></main>`
  }));
}
for(const guide of editorialGuides){
  const game=games.find(item=>item.id===guide.game);
  if(!game)throw Error('Guía sin juego padre: '+guide.slug);
  const path=editorialPath(guide), dir=new URL('.'+path,output);
  await mkdir(dir,{recursive:true});
  const toc=guide.sections.map(([name],i)=>`<li><a href="#tema-${i+1}">${escape(name)}</a></li>`).join('');
  const sections=guide.sections.map(([heading,paragraphs],i)=>`<section class="guide gta-section" id="tema-${i+1}"><h2>${escape(heading)}</h2>${paragraphs.map(p=>'<p>'+escape(p)+'</p>').join('')}</section>`).join('');
  const related=editorialGuides.filter(g=>g!==guide);
  const schema={'@type':'Article',headline:guide.title,description:guide.description,image:origin+art(game.id),dateModified:editorialUpdated,datePublished:editorialUpdated,mainEntityOfPage:origin+path,about:{'@type':'VideoGame',name:game.name},author:{'@type':'Organization',name:'WikiGames',url:origin+'/'},publisher:{'@type':'Organization',name:'WikiGames',url:origin+'/'}};
  await writeFile(new URL('index.html',dir),page({title:guide.title+' | WikiGames',description:guide.description,path,image:art(game.id),type:'article',schema,
    body:`<main id="main" class="gta-article"><nav class="gta-breadcrumb" aria-label="Ruta"><a href="/">WikiGames</a> / <a href="${pathFor(game)}">${escape(game.name)}</a> / <span>${escape(guide.label)}</span></nav>
<section class="hero wiki-hero gta-hero" style="--cover:url('${art(game.id)}')"><div><span class="genre">${escape(guide.label)}</span><h1>${escape(guide.title)}</h1><p>${escape(guide.description)}</p></div></section>${editorialDate}
<div class="wiki-layout"><aside><nav aria-label="En esta guía"><strong>En esta guía</strong><ul>${toc}<li><a href="#fuentes">Fuentes oficiales</a></li><li><a href="#mas-guias">Más guías</a></li></ul></nav></aside><article>${sections}<section class="guide sources" id="fuentes"><h2>Fuentes y enlaces oficiales</h2>${links(guide.sources)}<p>Wiki independiente de fans, sin afiliación con los editores. Las portadas son ilustrativas. Los modos, fechas y funciones pueden cambiar.</p></section><p><a class="button" href="${pathFor(game)}">Volver a ${escape(game.name)} →</a></p></article></div>
<section class="gta-hub" id="mas-guias"><h2>Sigue explorando WikiGames</h2>${editorialCards(related)}</section><section class="guide"><h2>Explora juegos online</h2><p>Si buscas una partida desde el navegador, descubre otros juegos gratuitos del catálogo de NexoDistrito Games.</p><a class="button" href="https://games.nexodistrito.lat/">Explorar juegos online gratis</a></section></main>`}));
}
const urls=['/',...games.map(pathFor),...gtaGuides.map(gtaPath),...editorialGuides.map(editorialPath)];
await writeFile(new URL('sitemap.xml',output),`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(path=>'<url><loc>'+escape(origin+path)+'</loc>'+(path.startsWith('/wiki/gta-6/')?'<lastmod>'+gtaUpdated+'</lastmod>':editorialGuides.some(g=>editorialPath(g)===path||path==='/wiki/'+g.game+'/')?'<lastmod>'+editorialUpdated+'</lastmod>':'')+'</url>').join('')}</urlset>\n`);
await writeFile(new URL('robots.txt',output),`User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
console.log(`Generadas ${urls.length} páginas en dist/.`);
