const normalized = value => value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'');
const search=document.querySelector('#game-search');
if(search){
  const cards=Array.from(document.querySelectorAll('[data-game]'));
  search.addEventListener('input',()=>{
    const words=normalized(search.value).trim().split(/\s+/);
    let found=false;
    for(const card of cards){
      card.hidden=!words.every(word=>normalized(card.dataset.game).includes(word));
      found ||= !card.hidden;
    }
    document.querySelector('#search-empty').hidden=found;
  });
}

for(const player of document.querySelectorAll('[data-video]')){
  player.querySelector('button').addEventListener('click',()=>{
    if(!/^[\w-]{11}$/.test(player.dataset.video))return;
    const iframe=document.createElement('iframe');
    iframe.src='https://www.youtube-nocookie.com/embed/'+player.dataset.video+'?autoplay=1';
    iframe.title=player.querySelector('p').textContent;
    iframe.allow='autoplay; fullscreen; encrypted-media; picture-in-picture';
    iframe.allowFullscreen=true;
    iframe.referrerPolicy='strict-origin-when-cross-origin';
    player.replaceChildren(iframe);
    iframe.focus();
  });
}

const kind=document.querySelector('#dragon-kind');
if(kind){
  const query=document.querySelector('#dragon-search');
  const list=document.querySelector('#dragon-list');
  const status=document.querySelector('#dragon-status');
  const base='https://ddragon.leagueoflegends.com';
  const cached=new Map();
  let entries=[], request=0, version;
  const json=async url=>{
    const response=await fetch(url,{signal:AbortSignal.timeout(7000)});
    if(!response.ok)throw new Error('Data Dragon');
    return response.json();
  };
  function show(){
    const matches=entries.filter(entry=>normalized(entry.name).includes(normalized(query.value.trim())));
    list.replaceChildren(...matches.slice(0,24).map(entry=>{
      const item=document.createElement('li');
      const img=document.createElement('img');
      img.width=48;img.height=48;img.loading='lazy';img.alt='';
      img.src=base+'/cdn/'+version+'/img/'+kind.value+'/'+encodeURIComponent(entry.image.full);
      const copy=document.createElement('div');
      const name=document.createElement('strong');
      name.textContent=entry.name;
      const desc=document.createElement('small');
      desc.textContent=entry.title ?? entry.plaintext ?? '';
      copy.append(name,desc);
      item.append(img,copy);
      return item;
    }));
    status.textContent=matches.length ? `${Math.min(24,matches.length)} de ${matches.length} resultados · versión ${version}` : 'Sin resultados.';
  }
  async function load(){
    const id=++request;
    const type=kind.value;
    entries=[];
    list.replaceChildren();
    status.textContent='Consultando Data Dragon…';
    try{
      if(!version){
        const [latest]=await json(base+'/api/versions.json');
        if(!/^\d+(\.\d+){2}$/.test(latest))throw new Error('Versión desconocida');
        version=latest;
      }
      if(!cached.has(type)){
        const result=await json(base+'/cdn/'+version+'/data/es_ES/'+type+'.json');
        cached.set(type,Object.values(result.data).filter(item=>item.name&&item.image?.full));
      }
      if(id!==request)return;
      entries=cached.get(type);
      show();
    }catch{
      if(id===request)status.textContent='La fuente de Riot no está disponible. Intenta recargar la página.';
    }
  }
  query.addEventListener('input',()=>{if(entries.length)show()});
  kind.addEventListener('change',load);
  void load();
}
