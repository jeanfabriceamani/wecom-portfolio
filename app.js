{
const $=i=>document.getElementById(i);
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const flat=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
// catégories : code, adresse, nom
const CATS=[['mo','motion','Motion design'],['ev','affiches','Affiches'],['pub','publicites','Publicités'],['rs','reseaux','Réseaux sociaux'],['id','identite','Logos et identité'],['gf','impression','Impression'],['fe','fetes','Fêtes et vœux'],['cu','cultes','Cultes'],['pf','paroles','Paroles fortes']];
const SUBS=[['film','Films'],['pub','Publicités'],['rs','Vidéos pour les réseaux'],['voeux','Fêtes et vœux'],['ev','Événements'],['perso','Dessins animés'],['mont','Montages']];
const PAGE=48;
let W=[],by={},cat='',list=[],shown=PAGE,ctx=[];

const mmss=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const isV=r=>r.cat==='mo';
const ratio=r=>isV(r)?r.w/r.h:Math.max(.56,Math.min(2.6,r.m[0][1]/r.m[0][2]));
// les images voyagent par paquets : c/ = vignettes, g/ = grands formats
const packs={},urls={};
function pack(f){return packs[f]??=fetch(f+'.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(L=>{for(const x of L)urls[f[0]+x.k]=URL.createObjectURL(new Blob([Uint8Array.from(atob(x.d),c=>c.charCodeAt(0))],{type:'image/webp'}))}).catch(e=>{delete packs[f];throw e})}
const cover=r=>pack('c/'+r.z).then(()=>urls['c'+r.k]);
const near=new IntersectionObserver(E=>{for(const e of E)if(e.isIntersecting){near.unobserve(e.target);cover(by[e.target.dataset.c]).then(u=>e.target.src=u).catch(()=>{})}},{rootMargin:'500px'});
const watch=el=>el.querySelectorAll('img[data-c]:not([src])').forEach(i=>near.observe(i));
const catName=c=>CATS.find(x=>x[0]===c)[2];
const nb=(n,a,b)=>n.toLocaleString('fr-FR')+' '+(n>1?b:a);

/* ---------- cartes ---------- */
function card(r){
  const many=!isV(r)&&r.m.length>1;
  return `<button class="card${many?' many':''}" data-k="${esc(r.k)}" data-r="${ratio(r).toFixed(4)}">
<span class="pic"><img data-c="${esc(r.k)}" alt="${esc(r.t)}" decoding="async">${isV(r)?`<span class="scrub"></span><span class="badge">${mmss(r.d)}</span>`:many?`<span class="badge">${r.m.length} visuels</span>`:''}</span>
<span class="cap"><b>${esc(r.t)}</b><span>${esc(r.c)}</span></span></button>`;
}
// rangées justifiées : chaque création garde ses vraies proportions
function lay(g){
  const w=g.clientWidth;if(!w)return;
  const small=w<700,gap=small?10:14,H=small?(g.dataset.big?220:170):g.dataset.big?300:270,max=g.dataset.rows?+g.dataset.rows+(small?1:0):0;
  let row=[],sum=0,n=0;
  const put=(h)=>{for(const c of row){const pad=c.classList.contains('many')?10:0,cw=c.dataset.r*h;c.style.width=(cw+pad)+'px';c.firstElementChild.style.height=h+'px';c.hidden=false}row=[];sum=0;n++};
  for(const c of g.children){
    if(max&&n>=max){c.hidden=true;continue}
    row.push(c);sum+=+c.dataset.r;
    const free=w-gap*(row.length-1)-row.filter(x=>x.classList.contains('many')).length*10-.5;
    if(sum*H>=free)put(free/sum);
  }
  if(row.length){if(max&&n)row.forEach(c=>c.hidden=true);else put(H)}
}
const layAll=()=>document.querySelectorAll('.grid').forEach(lay);
const wide=new ResizeObserver(()=>layAll());

/* ---------- vues ---------- */
function filtered(){
  const q=flat($('q').value.trim()),c=$('client').value;
  return W.filter(r=>(!cat||cat==='all'||r.cat===cat)&&(!c||r.c===c)&&(!q||q.split(/\s+/).every(m=>r.f.includes(m))));
}
function render(){
  const active=cat||$('client').value||$('q').value.trim();
  document.querySelectorAll('#chips button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.c===(cat||'all')&&(cat||!!active||b.dataset.c==='all'))));
  const v=$('view');
  if(!active){
    v.innerHTML=CATS.map(([c,s,n])=>{const L=W.filter(r=>r.cat===c);
      return `<section class="sec${c==='mo'?' dark':''}" id="s-${s}"><header><h2>${n}</h2><p>${c==='mo'?nb(L.length,'vidéo','vidéos'):nb(L.length,'projet','projets')}</p><button data-go="${s}">Tout voir</button></header><div class="grid" data-rows="${c==='mo'?3:2}"${c==='mo'?' data-big="1"':''}>${L.slice(0,26).map(card).join('')}</div></section>`}).join('');
    list=W;layAll();watch(v);return;
  }
  list=filtered();
  const name=cat&&cat!=='all'?catName(cat):$('client').value||'Toutes les créations';
  if(!list.length){v.innerHTML='<p class="wait">Aucune création ne correspond. <button data-clear="1">Effacer les filtres</button></p>';return}
  let body;
  if(cat==='mo'&&!$('q').value.trim()&&!$('client').value){
    list=SUBS.flatMap(([s])=>list.filter(r=>r.s===s));
    body=SUBS.map(([s,n])=>`<h3>${n}</h3><div class="grid" data-big="1">${list.filter(r=>r.s===s).map(card).join('')}</div>`).join('');
  }else body=`<div class="grid">${list.slice(0,shown).map(card).join('')}</div>${list.length>shown?`<button class="more" data-more="1">Afficher la suite (${list.length-shown})</button>`:''}`;
  v.innerHTML=`<section class="sec${cat==='mo'?' dark':''}"><header><h2>${esc(name)}</h2><p>${nb(list.length,'résultat','résultats')}</p></header>${body}</section>`;
  layAll();watch(v);
  const m=v.querySelector('.more');if(m)seen.observe(m);
}
const seen=new IntersectionObserver(e=>{if(e.some(x=>x.isIntersecting)){seen.disconnect();more()}},{rootMargin:'600px'});
function more(){
  const g=$('view').querySelector('.grid');if(!g)return;
  g.insertAdjacentHTML('beforeend',list.slice(shown,shown+PAGE).map(card).join(''));shown+=PAGE;lay(g);watch(g);
  const m=$('view').querySelector('.more');if(!m)return;
  if(shown>=list.length)m.remove();else{m.textContent=`Afficher la suite (${list.length-shown})`;seen.observe(m)}
}
const toTools=()=>{const t=$('tools');t.style.position='static';const y=t.offsetTop-64;t.style.position='';scrollTo({top:y,behavior:'instant'})};
function setCat(c){cat=c;shown=PAGE;render()}

/* ---------- adresse ---------- */
let home='';
function route(){
  const h=decodeURIComponent(location.hash.slice(1));
  if(h.startsWith('p-')&&by[h.slice(2)]){show(by[h.slice(2)]);return}
  if(cur)hide();
  const c=h==='tout'?'all':CATS.find(x=>x[1]===h)?.[0];
  if(c){home=h;setCat(c);toTools()}
  else if(h==='clients'){$('clients').scrollIntoView()}
  else if(home||cat){home='';$('client').value='';$('q').value='';setCat('');scrollTo({top:0,behavior:'instant'})}
}

/* ---------- plein écran ---------- */
let cur=null,ix=0;
function show(r){
  if(cur===r&&$('dlg').open)return;
  cur=r;ix=0;leave();
  if(!ctx.includes(r))ctx=list.includes(r)?list:W;
  pauseReel();
  $('media').innerHTML=isV(r)
    ?`<div><video src="v/${esc(r.k)}.mp4" controls playsinline autoplay></video></div>`
    :r.m.map((m,i)=>`<div><img data-g="${esc(m[0])}" width="${m[1]}" height="${m[2]}" alt="${esc(r.t)}"></div>`).join('');
  $('media').scrollLeft=0;
  $('vt').textContent=r.t;
  $('strip').innerHTML=!isV(r)&&r.m.length>1?r.m.map((m,i)=>`<button data-i="${i}" aria-label="Visuel ${i+1}"><img data-g="${esc(m[0])}" alt=""></button>`).join(''):'';
  $('ask').href='https://wa.me/2250747668373?text='+encodeURIComponent(`Bonjour We Com, j'aime votre création « ${r.t} ». Je voudrais un visuel dans cet esprit.`);
  $('ask').textContent=isV(r)?'Demander une vidéo comme celle-ci':'Demander un visuel comme celui-ci';
  $('copy').textContent='Copier le lien';
  if(!isV(r)){
    const fill=()=>{if(cur===r)document.querySelectorAll('#dlg img[data-g]').forEach(i=>{const u=urls['g'+i.dataset.g];if(u)i.src=u})};
    fill();const first=$('media').querySelector('img');
    if(!first.src)cover(r).then(u=>{if(cur===r&&!first.src)first.src=u}).catch(()=>{});
    pack('g/'+r.q).then(fill).catch(()=>{});
  }
  info();
  if(!$('dlg').open)$('dlg').showModal();
  document.body.style.overflow='hidden';
}
function info(){
  const r=cur,m=isV(r)?[0,0,0,r.w,r.h]:r.m[ix];
  const D=[['Client',r.c],['Catégorie',isV(r)?'Motion design, '+SUBS.find(s=>s[0]===r.s)[1].toLowerCase():catName(r.cat)],['Format',m[3].toLocaleString('fr-FR')+' × '+m[4].toLocaleString('fr-FR')+' px']];
  if(isV(r))D.push(['Durée',mmss(r.d)+(r.e<r.d-1?` (extrait de ${mmss(r.e)})`:'')]);
  else if(r.m.length>1)D.push(['Visuel',`${ix+1} sur ${r.m.length}`]);
  $('vd').innerHTML=D.map(d=>`<div><dt>${d[0]}</dt><dd>${esc(d[1])}</dd></div>`).join('');
  document.querySelectorAll('#strip button').forEach((b,i)=>b.setAttribute('aria-current',String(i===ix)));
}
const slide=i=>{$('media').scrollTo({left:i*$('media').clientWidth,behavior:calm?'instant':'smooth'})};
function step(d){
  const n=isV(cur)?1:cur.m.length;
  if(ix+d>=0&&ix+d<n){slide(ix+d);return}
  const L=ctx,r=L[(L.indexOf(cur)+d+L.length)%L.length];
  history.replaceState(null,'','#p-'+r.k);show(r);
}
$('media').addEventListener('scroll',()=>{const i=Math.round($('media').scrollLeft/$('media').clientWidth);if(cur&&i!==ix&&!isV(cur)&&i<cur.m.length){ix=i;info()}});
$('vprev').onclick=()=>step(-1);$('vnext').onclick=()=>step(1);
$('close').onclick=hide;
$('strip').onclick=e=>{const b=e.target.closest('button');if(b)slide(+b.dataset.i)};
function hide(){
  if($('dlg').open)$('dlg').close();
  if(!cur)return;
  $('media').innerHTML='';cur=null;ctx=[];document.body.style.overflow='';
  if(location.hash.startsWith('#p-')){history.replaceState(null,'','#'+(home||'accueil'))}
  resumeReel();
}
$('dlg').addEventListener('close',()=>{if(!$('dlg').open)hide()});
$('dlg').addEventListener('keydown',e=>{if(e.target.tagName==='VIDEO')return;if(e.key==='ArrowRight'){e.preventDefault();step(1)}if(e.key==='ArrowLeft'){e.preventDefault();step(-1)}});
$('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(location.href.split('#')[0]+'#p-'+cur.k);$('copy').textContent='Lien copié'}
  catch{$('copy').textContent='Copie refusée par le navigateur'}
};
function open(k,L){const r=by[k];if(!r)return;ctx=L;history.replaceState(null,'','#p-'+k);show(r)}

/* ---------- table de montage ---------- */
let F=[],at=-1,playing=!calm,scrub=false,timer,wasOn=false;
const T=$('track'),reel=$('reel'),still=$('still');
function editor(){
  const h=innerWidth<=820?56:68;
  F=W.filter(isV).slice(0,16);let x=0;
  F.forEach(r=>{r.pw=Math.round(r.n*Math.round(200*r.w/r.h/2)*2*h/200);r.x=x;x+=r.pw+3});
  $('films').innerHTML=F.map((r,i)=>`<button data-i="${i}" tabindex="-1" aria-label="${esc(r.t)}" style="width:${r.pw}px;background-image:url('s/${esc(r.k)}.jpg')"></button>`).join('');
  const ph=innerWidth<=820?44:54;let w=0;const P=[],pool=CATS.slice(1).map(c=>W.filter(r=>r.cat===c[0]).slice(0,14));
  for(let i=0;w<x&&i<14;i++)for(const p of pool)if(p[i]&&w<x){P.push(p[i]);w+=ratio(p[i])*ph+3}
  $('posters').style.width=(x-3)+'px';
  $('posters').innerHTML=P.map(r=>`<button data-k="${esc(r.k)}" tabindex="-1" aria-label="${esc(r.t)}" style="width:${(ratio(r)*ph).toFixed(1)}px"><img data-c="${esc(r.k)}" alt="" decoding="async"></button>`).join('');
  P.forEach((r,i)=>cover(r).then(u=>$('posters').children[i].firstChild.src=u).catch(()=>{}));
}
function size(){
  if(at<0)return;const r=F[at],s=$('board').parentElement,cs=getComputedStyle(s),mw=s.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight),mh=s.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom),k=Math.min(mw/r.w,mh/r.h);
  $('board').style.width=r.w*k+'px';$('board').style.height=r.h*k+'px';
}
function clip(i,t=0){
  if(i!==at){
    at=i;const r=F[i];reel.classList.remove('on');still.removeAttribute('src');cover(r).then(u=>{if(at===i)still.src=u}).catch(()=>{});
    reel.src=`v/${r.k}.mp4`;reel.load();
    $('now').textContent=r.t+', '+r.c;$('tag').textContent=`${r.w} × ${r.h}`;$('board').setAttribute('aria-label','Ouvrir : '+r.t);
    document.querySelectorAll('#films button').forEach((b,n)=>b.classList.toggle('on',n===i));size();
  }
  const seek=()=>{try{reel.currentTime=t}catch{}};
  if(reel.readyState>0)seek();else reel.addEventListener('loadedmetadata',seek,{once:true});
  if(playing)reel.play().catch(()=>{});
}
reel.addEventListener('timeupdate',()=>{if(reel.currentTime>0)reel.classList.add('on')});
reel.addEventListener('ended',()=>clip((at+1)%F.length));
function find(x){let i=F.findIndex(r=>x<r.x+r.pw+3);return i<0?F.length-1:i}
function tick(){
  if(at>=0&&!scrub&&!$('dlg').open){
    const r=F[at],t=Math.min(reel.currentTime,r.e);
    if(playing)T.scrollLeft=r.x+t/r.e*r.pw;
    $('time').textContent=mmss(t)+' / '+mmss(r.e);
  }
  requestAnimationFrame(tick);
}
function user(){scrub=true;clearTimeout(timer);timer=setTimeout(settle,260)}
function settle(){scrub=false;const x=T.scrollLeft,i=find(x),r=F[i];clip(i,Math.max(0,Math.min(.98,(x-r.x)/r.pw))*r.e)}
let hold=false;
T.addEventListener('wheel',e=>{if(Math.abs(e.deltaX)>Math.abs(e.deltaY)||e.shiftKey)user()},{passive:true});
T.addEventListener('touchstart',()=>{hold=true;scrub=true},{passive:true});
T.addEventListener('touchend',()=>{hold=false;user()});
T.addEventListener('scroll',()=>{if(scrub){if(!hold)user();const i=find(T.scrollLeft);document.querySelectorAll('#films button').forEach((b,n)=>b.classList.toggle('on',n===i))}});
let px=null,moved=0;
T.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'){px=e.clientX;moved=0}});
addEventListener('pointermove',e=>{if(px===null)return;const d=e.clientX-px;moved+=Math.abs(d);if(moved>4){scrub=true;T.scrollLeft-=d;user()}px=e.clientX});
addEventListener('pointerup',()=>{px=null});
T.addEventListener('click',e=>{
  if(moved>4){moved=0;return}const b=e.target.closest('button');if(!b)return;
  if(b.dataset.k)open(b.dataset.k,W.filter(r=>!isV(r)));
  else{const r=F[+b.dataset.i];clip(+b.dataset.i,Math.max(0,Math.min(.98,(e.clientX-b.getBoundingClientRect().left)/r.pw))*r.e);T.scrollLeft=r.x}
});
T.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();jump(e.key==='ArrowRight'?1:-1)}});
function jump(d){const i=(at+d+F.length)%F.length;clip(i);T.scrollLeft=F[i].x}
function icon(){$('playIcon').setAttribute('d',playing?'M7 5h4v14H7zM13 5h4v14h-4z':'M7 4v16l13-8z');$('play').setAttribute('aria-label',playing?'Pause':'Lecture')}
$('play').onclick=()=>{playing=!playing;icon();playing?reel.play().catch(()=>{}):reel.pause()};
$('prev').onclick=()=>jump(-1);$('next').onclick=()=>jump(1);
$('board').onclick=()=>open(F[at].k,W.filter(isV));
function pauseReel(){reel.pause()}
function resumeReel(){if(playing&&inView)reel.play().catch(()=>{})}
let inView=true;
new IntersectionObserver(e=>{inView=e[0].isIntersecting;if($('dlg').open)return;inView?resumeReel():reel.pause()}).observe($('board'));

/* ---------- survol des vidéos : le film se lance sans le son ---------- */
let over=null,later;
function leave(){clearTimeout(later);if(over){const s=over.querySelector('.scrub');s.classList.remove('on');s.innerHTML='';over=null}}
$('view').addEventListener('pointerover',e=>{
  if(e.pointerType!=='mouse'||calm)return;
  const p=e.target.closest('.pic');if(p===over)return;leave();
  const s=p?.querySelector('.scrub');if(!s)return;
  over=p;later=setTimeout(()=>{
    const v=document.createElement('video');v.muted=v.loop=v.playsInline=true;v.src=`v/${p.parentElement.dataset.k}.mp4`;
    v.ontimeupdate=()=>{if(v.currentTime>.05)s.classList.add('on');s.style.setProperty('--x',v.currentTime/v.duration*100+'%')};
    s.append(v);v.play().catch(()=>{});
  },140);
});
$('view').addEventListener('pointerleave',leave);
$('view').addEventListener('click',e=>{
  const c=e.target.closest('.card'),b=e.target.closest('button');
  if(c){const s=c.closest('.sec');open(c.dataset.k,cat||$('client').value||$('q').value.trim()?list:W.filter(r=>r.cat===by[c.dataset.k].cat))}
  else if(b?.dataset.go)location.hash=b.dataset.go;
  else if(b?.dataset.more)more();
  else if(b?.dataset.clear){$('q').value='';$('client').value='';setCat('')}
});
$('chips').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const s=b.dataset.s;if(location.hash==='#'+s){setCat(b.dataset.c);toTools()}else location.hash=s;b.scrollIntoView({block:'nearest',inline:'center'})});
$('client').onchange=()=>{shown=PAGE;render();toTools()};
let wait;$('q').oninput=()=>{clearTimeout(wait);wait=setTimeout(()=>{home='';setCat('');toTools()},160)};
$('clist').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;$('q').value='';$('client').value=b.dataset.c;setCat('');toTools()});
document.querySelector('.logo').addEventListener('click',()=>{home='';$('client').value='';$('q').value='';setCat('');scrollTo({top:0})});

/* ---------- départ ---------- */
fetch('works.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{
  W=d;W.forEach(r=>{by[r.k]=r;r.f=flat([r.t,r.c,catName(r.cat),isV(r)?'video film motion':'image visuel affiche'].join(' '))});
  list=W;
  const V=W.filter(isV).length,I=W.reduce((n,r)=>n+(isV(r)?0:r.m.length),0),n={};
  W.forEach(r=>n[r.c]=(n[r.c]||0)+1);
  $('count').textContent=`${I} visuels et ${V} vidéos`;
  $('chips').innerHTML=[['all','tout','Tout'],...CATS].map(([c,s,t])=>`<button data-c="${c}" data-s="${s}" aria-pressed="false">${t}<small>${c==='all'?W.length:W.filter(r=>r.cat===c).length}</small></button>`).join('');
  const C=Object.entries(n).sort((a,b)=>b[1]-a[1]);
  C.forEach(([c])=>$('client').add(new Option(c,c)));
  $('clist').innerHTML=C.map(([c,x])=>`<button data-c="${esc(c)}">${esc(c)}<small>${x}</small></button>`).join('');
  render();wide.observe($('view'));
  editor();icon();clip(0);tick();
  new ResizeObserver(size).observe($('board').parentElement);
  addEventListener('hashchange',route);if(location.hash)route();
}).catch(()=>{$('view').innerHTML='<p class="wait">Les créations n\'ont pas pu être chargées. Rechargez la page.</p>'});
}
