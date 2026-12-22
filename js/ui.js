/* ui */
const $=id=>document.getElementById(id);let sig='';
const hireCost=job=>Math.round(HELP[job].base*Math.pow(1.28,Math.max(0,S.hired-1)));
const ownedSeeds=()=>Object.keys(CROPS).filter(c=>visCrop(c)&&!CROPS[c].isTree&&(S.seeds[c]||0)>0);
function buildToggle(v){
  const el=$('build-pop');if(!el)return;
  const open=v===undefined?!el.classList.contains('open'):v;
  el.classList.toggle('open',open);
  const bb=$('btn-build');if(bb)bb.classList.toggle('open',open||toolMode!=='play');
  const h=$('hint');if(h)h.classList.toggle('lift',open);
  if(open)closeModals();
  if(!open&&toolMode!=='play')setTool('play');
}
function setTool(t){
  if(!SHOW_SHORE&&(t==='sand'||t==='water'))t='play';
  if(S.map==='orchard'&&t==='soil')t='play';
  toolMode=toolMode===t?'play':t;
  document.querySelectorAll('.tool-btn').forEach(b=>b.classList.toggle('on',b.dataset.tool===toolMode));
  const bb=$('btn-build'),bp=$('build-pop');
  if(bb){
    const lbl={soil:'Soil',zone:zoneCrop==='any'?'Clear':CROPS[zoneCrop].n,sand:'Sand',water:'Water',dirt:'Dirt',cobble:'Cobble',fence:'Fence',bench:'Bench',tree:CROPS[treeType].n+' Tree',chest:'Chest',erase:'Erase'};
    const _bl=bb.querySelector('.gb-lbl');if(_bl)_bl.textContent=lbl[toolMode]||'Build';else bb.textContent=lbl[toolMode]||'Build';
    bb.classList.toggle('open',toolMode!=='play'||(bp&&bp.classList.contains('open')));
  }
  if(typeof syncZonePop==='function')syncZonePop();
  hint();
}
function hint(){const P=plots.filter(isOn),el=$('hint');let t='';
 const f=S.helpers.find(h=>h.on&&h.job==='planter'&&h.label==='Out of seeds');
 const carryMiss=S.helpers.find(h=>visHelper(h)&&h.on&&h.cc&&visCrop(h.cc.crop)&&!chestFor(h.cc.crop));
 const ripeMiss=P.find(p=>p.crop&&visCrop(p.crop)&&p.p>=1&&!chestFor(p.crop));
 const miss=carryMiss?carryMiss.cc.crop:(S.missingChest&&visCrop(S.missingChest)&&!chestFor(S.missingChest)?S.missingChest:(ripeMiss?ripeMiss.crop:null));
 if(toolMode==='soil')t='Click or drag unlocked grass to place soil';
 else if(toolMode==='zone')t='Drag a rectangle to paint '+(zoneCrop==='any'?'Any (clear zone)':CROPS[zoneCrop].n+' growing zone')+' · Esc to finish';
 else if(SHOW_SHORE&&toolMode==='sand')t='Click or drag unlocked grass to paint shoreline sand';
 else if(SHOW_SHORE&&toolMode==='water')t='Click or drag unlocked grass or sand to paint water';
 else if(toolMode==='dirt')t='Click or drag to paint dirt paths';
 else if(toolMode==='cobble')t='Click or drag to paint cobblestone paths';
 else if(toolMode==='fence')t='Click or drag to place auto-connecting wooden fences';
 else if(toolMode==='bench')t='Click to place bench (facing '+BENCH_NAMES[benchDir]+') · R or click bench to rotate';
 else if(toolMode==='tree')t='Click unlocked grass to plant '+CROPS[treeType].n+' tree ('+fmtNum(CROPS[treeType].treeCost)+'c) · Esc to cancel';
 else if(toolMode==='chest')t='Click unlocked grass to place a chest ('+fmtNum(chestCost())+'c) — click it to assign a crop or fruit';
 else if(toolMode==='erase')t='Click or drag to remove chests, soil, paths, fences, or benches';
 else if(miss)t='Need a '+CROPS[miss].n+' chest! Place one & assign it';
 else if(f)t=S.chests.some(ch=>ch.crop&&ch.autobuy)?'Out of coins — sell some crops':'Out of seeds — click Seeds to buy more';
 el.style.display=t?'block':'none';if(el.textContent!==t)el.textContent=t}
function setInvTab(tab){
  if(tab==='seeds'){shopSig='';openModal('m-shop');shopUpdate();}else{invToggle(true);}
}
function seedToggle(v){
  const el=$('seedpop');if(!el)return;
  const open=v===undefined?!el.classList.contains('open'):v;
  el.classList.toggle('open',open);
  const sb=$('seedbtn');if(sb)sb.classList.toggle('open',open);
}
function ui(force){hint();invUpdate();if(typeof tutUpdate==='function')tutUpdate();
 const nb=Object.values(S.b).reduce((a,b)=>a+b,0),sellVal=Object.entries(S.b).reduce((t,[c,n])=>t+n*CROPS[c].sell,0);
 const coinTxt=S.dev?'∞':fmtNum(S.coins);const ce=$('coins');if(ce&&ce.textContent!==coinTxt){ce.textContent=coinTxt;if(!S.dev){const pill=ce.closest('.pill');if(pill){pill.classList.remove('bump');void pill.offsetWidth;pill.classList.add('bump')}}}
 const sb=$('sell'),sv=$('sell-val');if(sb){sb.disabled=nb===0;if(sv){sv.style.display=sellVal>0?'':'none';sv.textContent=sellVal>0?fmtNum(sellVal)+'c':''}}
 $('bask').textContent=Object.entries(S.b).filter(e=>e[1]).map(e=>CROPS[e[0]].n+' '+e[1]).join(', ')||'Empty';
 S.helpers.forEach((h,i)=>{const el=document.getElementById('ha'+i);if(el){const v=!h.on?'Resting':(h.label||'Looking for work');if(el.textContent!==v)el.textContent=v}});
 const stock=ownedSeeds();
 if((S.seeds[S.sel]||0)===0&&stock.length)S.sel=stock[0];
 const hd=$('hdot');if(hd)hd.style.display='none';
 const key=[S.sel,[...S.crops].join(),[...S.jobs].join(),S.hired,S.coins,S.land,cartCount(),S.cartCapLv||0,plots.length,S.chests.length,Object.values(S.seeds).join(),Object.values(S.roleUp||{}).map(r=>`${r.spd}.${r.cap}`).join(','),S.helpers.map(h=>`${h.on?1:0}`).join('')].join('|');
 if(key===sig&&!force)return;sig=key;
 const cc=$('chest-cost');if(cc)cc.textContent=fmtNum(chestCost())+'c';
 const si=$('seedico');if(si)si.src=ASSETS[S.sel+'_seed.png']||'';
 $('crops').innerHTML=stock.length
   ? stock.map(c=>`<button class="${c===S.sel?'on':''}" data-c="${c}" title="${CROPS[c].n} · sells ${fmtNum(CROPS[c].sell)}c"><img src="${ASSETS[c+'_seed.png']}"><b>${CROPS[c].n}</b><i>${S.seeds[c]}</i></button>`).join('')
   : '<div class="seed-empty">No seeds yet — click <b>+ Buy seeds</b> to get started.</div>';
 $('crops').querySelectorAll('button').forEach(b=>b.onclick=()=>{S.sel=b.dataset.c;seedToggle(false);ui(true)});
 const mapJobs=S.map==='orchard'?['planter','harvester','hauler']:['planter','waterer','harvester','hauler'];
 $('hire').innerHTML=mapJobs.filter(j=>S.jobs.has(j)&&(SHOW_SHORE||j!=='shore')).map(j=>{const n=S.helpers.filter(h=>h.job===j).length;const c=hireCost(j);const sp=ASSETS['mossling_'+HELP[j].img+'.png']||ASSETS[HELP[j].img+'.png']||'';
  return `<div class="hire-card"><div class="hire-top"><div class="hire-ico" style="background-image:url('${sp}')"></div><div class="hire-meta"><b><i class="rdot ${j}"></i>${HELP[j].n}</b><small>${n} hired</small></div></div><button class="sbuy-hire" data-j="${j}" ${S.coins<c?'disabled':''}>Hire · <span>${fmtNum(c)}c</span></button></div>`}).join('');
 const hcapEl=$('hcap');if(hcapEl)hcapEl.textContent='Cap · 10 items';
 mapBarUpdate();
 const visHelpers=S.helpers.filter(visHelper),activeN=visHelpers.filter(h=>h.on).length,hsum=$('hsummary');
 if(hsum)hsum.textContent=visHelpers.length?`${activeN}/${visHelpers.length} working`:'None yet';
 const roleOrder=(S.map==='orchard'?['planter','harvester','hauler']:['planter','waterer','harvester','shore','hauler']).filter(j=>(SHOW_SHORE||j!=='shore')&&S.helpers.some(h=>h.job===j));
 $('hl').innerHTML=roleOrder.length?roleOrder.map(j=>{
  const list=S.helpers.map((h,i)=>({h,i})).filter(e=>e.h.job===j);
  const onN=list.filter(e=>e.h.on).length;
  const rows=list.map(({h,i})=>{
   const ref=Math.round((h.paid||0)*.75);
   return `<div class="hcard"><div class="hrow"><div class="hinfo"><b>${h.name}</b><small id="ha${i}">${!h.on?'Resting':(h.label||'Looking for work')}</small></div><div class="hacts"><label class="switch-row" title="Working"><input type="checkbox" data-h="${i}" ${h.on?'checked':''}><i class="sw"></i></label><button class="danger-ghost sm" data-del="${i}" title="${ref?`Sell helper for ${fmtNum(ref)}c`:'Dismiss helper'}">${ref?`Sell ${fmtNum(ref)}c`:'Dismiss'}</button></div></div></div>`;
  }).join('');
  return `<div class="h-group"><div class="h-group-head"><span><i class="rdot ${j}"></i>${HELP[j].n}s</span><span class="dim">${onN}/${list.length} active</span></div>${rows}</div>`;
 }).join(''):'<div class="h-empty dim">No mosslings hired yet — pick a role above to get help on the farm.</div>';
 $('hl').querySelectorAll('input').forEach(c=>c.onchange=()=>{S.helpers[+c.dataset.h].on=c.checked;ui(true)});
 $('hl').querySelectorAll('button[data-del]').forEach(b=>b.onclick=()=>sellHelper(+b.dataset.del));
 const r=rectOf(S.land),area=(r[2]-r[0]+1)*(r[3]-r[1]+1),maxR=rectOf(AREA_SIZES.length-1),maxArea=(maxR[2]-maxR[0]+1)*(maxR[3]-maxR[1]+1);
 const nextCart=cartCount()+1,cartCost=CART_COSTS[cartCount()]||0,cpEach=cartCapEach(),cpCost=cartCapCost();
 const ord=['','1st','2nd','3rd','4th','5th','6th','7th','8th','9th','10th'];
 const pct=Math.min(100,Math.round(area/Math.max(1,maxArea)*100));
 const landSum=`<div class="land-sum"><div class="land-sum-top"><b>Farm Size</b><span class="scard-own">${area} / ${maxArea} tiles</span></div><div class="bar"><i style="width:${pct}%"></i></div><div class="land-pills"><span>Soil <b>${plots.length}</b></span><span>Carts <b>${cartCount()}/${MAX_CARTS}</b></span><span>Cap <b>${cpEach}/cart</b></span></div></div>`;
 const cartCard=cartCount()>=MAX_CARTS?'':`<div class="lcard train"><div class="lcard-top"><div class="lcard-info"><b>${ord[nextCart]||nextCart+'th'} Minecart</b><small>Hitches car #${nextCart} · +25% bonus (+15% full)</small></div><span class="lcard-badge gold">${nextCart*cpEach} cap</span></div><button class="lcard-btn gold" data-cart="1" ${S.coins<cartCost?'disabled':''}>Buy · <span>${fmtNum(cartCost)}c</span></button></div>`;
 const capLv=Math.min(MAX_CART_CAP_LV,S.cartCapLv||0);
 const capCard=capLv>=MAX_CART_CAP_LV?`<div class="lcard train max"><div class="lcard-top"><div class="lcard-info"><b>Cart Capacity Lv.${MAX_CART_CAP_LV}</b><small>${cpEach} items per cart · ${cartCount()*cpEach} total cap</small></div><span class="lcard-badge">MAX</span></div></div>`:`<div class="lcard train"><div class="lcard-top"><div class="lcard-info"><b>Cart Capacity Lv.${capLv+1}</b><small>${cpEach} → ${cpEach+15} per cart · ${cartCount()*(cpEach+15)} total</small></div><span class="lcard-badge gold">+15/cart</span></div><button class="lcard-btn gold" data-cartcap="1" ${S.coins<cpCost?'disabled':''}>Upgrade · <span>${fmtNum(cpCost)}c</span></button></div>`;
 const availLand=LAND.map((L,i)=>({L,i})).filter(({i})=>S.land<=i);
 const landCards=availLand.length?availLand.map(({L,i})=>{const lock=S.land<i;return `<div class="lcard${lock?' locked':''}"><div class="lcard-top"><div class="lcard-info"><b>${L.name}</b><small>${L.dir||'East &amp; West'}</small></div><span class="lcard-badge">+${L.more} tiles</span></div><button class="lcard-btn" data-l="${i}" ${lock||S.coins<L.cost?'disabled':''}>${lock?'Buy previous first':'Buy · <span>'+fmtNum(L.cost)+'c</span>'}</button></div>`}).join(''):'<div class="shop-note ok">All land expansions unlocked!</div>';
 const _oUn=typeof isOrchardUnlocked==='function'&&isOrchardUnlocked(),_fUn=typeof isFlowerUnlocked==='function'&&isFlowerUnlocked();
 const _fCan=!_fUn&&typeof allTreesUnlocked==='function'&&allTreesUnlocked()&&S.coins>=FLOWER_UNLOCK_COST;
 const mapCards=`<div class="lcard${_oUn?'':' locked'}"><div class="lcard-top"><div class="lcard-info"><b>Orchard</b><small>${_oUn?'Fruit trees &amp; orchard mosslings':'Unlock all Crop Farm seeds'}</small></div><span class="lcard-badge">${S.map==='orchard'?'Here':(_oUn?'Open':'Locked')}</span></div><button class="lcard-btn" data-gomap="orchard" ${S.map==='orchard'||!_oUn?'disabled':''}>${S.map==='orchard'?'Current Farm':(_oUn?'Visit Orchard':'Locked')}</button></div>`
  +`<div class="lcard${_fUn||_fCan?'':' locked'}"><div class="lcard-top"><div class="lcard-info"><b>Flower Meadow</b><small>${_fUn?'Blooms &amp; meadow garden':'All 11 trees + '+fmtNum(FLOWER_UNLOCK_COST)+'c'}</small></div><span class="lcard-badge gold">${S.map==='flower'?'Here':(_fUn?'Open':fmtNum(FLOWER_UNLOCK_COST)+'c')}</span></div><button class="lcard-btn gold" data-gomap="flower" ${S.map==='flower'||(!_fUn&&!_fCan)?'disabled':''}>${S.map==='flower'?'Current Farm':(_fUn?'Visit Meadow':('Unlock · <span>'+fmtNum(FLOWER_UNLOCK_COST)+'c</span>'))}</button></div>`;
 $('land').innerHTML=landSum+`<h3 class="m-sub land-sub">Land Expansions</h3>`+landCards+`<h3 class="m-sub land-sub">Farm Maps</h3>`+mapCards+`<h3 class="m-sub land-sub">Minecart Train</h3>`+cartCard+capCard;
 $('land').querySelectorAll('button[data-l]').forEach(b=>b.onclick=()=>buyLand());
 $('land').querySelectorAll('button[data-gomap]').forEach(b=>b.onclick=()=>{if(typeof switchMap==='function')switchMap(b.dataset.gomap);closeModals()});
 $('land').querySelectorAll('button[data-cart]').forEach(b=>b.onclick=()=>buyCart());
 $('land').querySelectorAll('button[data-cartcap]').forEach(b=>b.onclick=()=>buyCartCap());
 $('hire').querySelectorAll('button').forEach(b=>b.onclick=()=>{const c=hireCost(b.dataset.j);if(S.coins>=c){S.coins-=c;spawnHelper(b.dataset.j,c);ui(true)}});
}
if($('sell'))$('sell').onclick=()=>sellAll();
const _bb=$('btn-build');if(_bb)_bb.onclick=()=>buildToggle();
const _bx=$('build-x');if(_bx)_bx.onclick=()=>buildToggle(false);
document.querySelectorAll('.tool-btn').forEach(b=>b.onclick=()=>setTool(b.dataset.tool));
const _sb=$('seedbtn');if(_sb)_sb.onclick=e=>{e.stopPropagation();seedToggle()};
$('buyseeds').onclick=()=>{seedToggle(false);shopSig='';openModal('m-shop');shopUpdate()};
document.addEventListener('pointerdown',e=>{
  const pop=$('seedpop'),sb=$('seedbtn');
  if(pop&&pop.classList.contains('open')&&!pop.contains(e.target)&&(!sb||!sb.contains(e.target)))seedToggle(false);
});

addEventListener('keydown',e=>{if(e.target&&/INPUT|TEXTAREA/.test(e.target.tagName))return;const i=+e.key-1;const l=ownedSeeds();if(l[i]){S.sel=l[i];ui(true)}});

function buyLand(){const L=LAND[S.land];if(!L||S.coins<L.cost)return;S.coins-=L.cost;S.land++;S.groups.add(L.g);activeCarts().forEach(c=>{if(c.state==='idle')c.x=cartParkX(c)});clearLand();frameFarm(false);pop(STORE.x,STORE.y+80,'Land expanded!','#7dd38a');saveGame();ui(true)}
function buyCart(){const n=cartCount();if(n>=MAX_CARTS)return;const cost=CART_COSTS[n];if(S.coins<cost)return;S.coins-=cost;S.carts=n+1;S.track2=S.carts>=2;syncCartCaps();const ac=activeCarts(),lead=CARTS[0];ac.forEach((c,i)=>{c.x=cartParkX(c);if(i===ac.length-1){c.state=lead.state;c.items=[];c.waitT=0}});if(typeof SND!=='undefined')SND.unlock();const last=ac[ac.length-1];pop(last.x,trackYOf(last)*T-24,'Minecart #'+S.carts+' hitched!','#7dd38a');saveGame();ui(true)}
function buyCartCap(){if((S.cartCapLv||0)>=MAX_CART_CAP_LV)return;const cost=cartCapCost();if(S.coins<cost)return;S.coins-=cost;S.cartCapLv=(S.cartCapLv||0)+1;syncCartCaps();if(typeof SND!=='undefined')SND.unlock();const lead=CARTS[0];pop(lead.x,trackYOf(lead)*T-28,'Cart Cap: '+cartCapEach()+' each!','#ffe27a');saveGame();ui(true)}
const _ob=$('optbuy');if(_ob)_ob.onchange=e=>S.autobuy=e.target.checked;
const ALLC=Object.keys(CROPS);
const SEEDC=ALLC.filter(c=>!CROPS[c].isTree&&!CROPS[c].shore&&!CROPS[c].flower);
const FLOWERC=ALLC.filter(c=>CROPS[c].flower);
let invSig='',shopSig='',chestSig='',activeChest=null,shopTab='seeds';
function mapBarUpdate(){
 const isO=S.map==='orchard',isF=S.map==='flower',oUn=typeof isOrchardUnlocked==='function'&&isOrchardUnlocked(),fUn=typeof isFlowerUnlocked==='function'&&isFlowerUnlocked();
 document.querySelectorAll('#map-bar .map-pill[data-map]').forEach(b=>{
  const m=b.dataset.map;
  b.classList.toggle('on',m===S.map);
  if(m==='orchard'){b.style.display=oUn?'':'none';b.textContent='Orchard';b.classList.remove('locked');b.title='Switch to the Orchard map';}
  if(m==='flower'){b.style.display=fUn?'':'none';b.textContent='Flower Meadow';b.classList.remove('locked');b.title='Switch to Flower Meadow';}
 });
 const soilBtn=document.querySelector('.tool-btn[data-tool="soil"]');
 if(soilBtn)soilBtn.style.display=isO?'none':'';
 const shopBtn=$('btn-shop');if(shopBtn){const _sl=shopBtn.querySelector('.gb-lbl');const _st=isO?'Trees':(isF?'Flowers':'Seeds');if(_sl)_sl.textContent=_st;else shopBtn.textContent=_st;}
}
function syncShopTabs(){
 const isO=S.map==='orchard',tUn=treesUnlocked(),sUn=shoreUnlocked();
 if(isO&&shopTab==='seeds')shopTab='trees';
 if(!isO&&shopTab==='trees')shopTab='seeds';
 document.querySelectorAll('.shop-tab').forEach(b=>{
  const st=b.dataset.stab;
  if(st==='seeds'){b.style.display=isO?'none':'';b.textContent=S.map==='flower'?'Flowers':'Seeds';}
  if(st==='trees'){b.style.display=isO?'':'none';b.textContent=tUn?'Trees':'Trees 🔒';}
  if(st==='shore'){b.style.display=SHOW_SHORE&&!isO?'':'none';b.textContent=sUn?'Shore':'Shore 🔒';}
  const on=st===shopTab;
  b.classList.toggle('on',on);
  b.setAttribute('aria-selected',on?'true':'false');
 });
}
function sellHelper(i){
 const h=S.helpers[i];if(!h)return;
 const ref=Math.round((h.paid||0)*.75);
 if(h.cs){S.seeds[h.cs.crop]=(S.seeds[h.cs.crop]||0)+h.cs.n;h.cs=null}
 if(h.cc){ccNorm(h.cc).forEach(e=>{S.b[e.crop]=(S.b[e.crop]||0)+e.n});h.cc=null}
 plots.forEach(p=>{if(p.claim===h)p.claim=null});
 S.helpers.splice(i,1);
 S.hired=Math.max(0,S.hired-1);
 if(ref>0){S.coins+=ref;pop(VX+110,70,'+'+fmtNum(ref)+'c','#e8c56b')}
 saveGame();ui(true);
}
function sellCrop(c){const n=S.b[c];if(!n)return;const t=n*CROPS[c].sell;S.b[c]=0;S.coins+=t;if(typeof SND!=='undefined')SND.coin(t);pop(VX+110,70,'+'+fmtNum(t)+'c','#e8c56b');ui(true)}
function sellAll(){let t=0;for(const c in S.b){t+=S.b[c]*CROPS[c].sell;S.b[c]=0}if(t){S.coins+=t;if(typeof SND!=='undefined')SND.coin(t);pop(VX+110,70,'+'+fmtNum(t)+'c','#e8c56b')}ui(true)}
function setShopTab(tab){shopTab=tab||'seeds';syncShopTabs();shopSig='';shopUpdate()}
document.querySelectorAll('.shop-tab').forEach(b=>b.onclick=()=>setShopTab(b.dataset.stab));
function _shopBuyGrid(attr,c,k,mx,extraBtn){
 const q=(n,lbl,cost,cls)=>`<button class="sbuy${cls?' '+cls:''}" ${attr}="${c}" data-n="${n}" ${mx<Math.max(1,n==='max'?1:n)?'disabled':''}><b>${lbl}</b><small>${cost}</small></button>`;
 const maxCost=mx>0?fmtNum(k.seed*mx)+'c':'—';
 return `<div class="scard-btns">${q(1,'+1',fmtNum(k.seed)+'c')}${q(5,'+5',fmtNum(k.seed*5)+'c')}${q(25,'+25',fmtNum(k.seed*25)+'c')}${q('max',mx>0?'Max '+mx:'Max',maxCost,'max')}</div>${extraBtn||''}`;
}
function shopUpdate(){if(!$('m-shop').classList.contains('open'))return;
 syncShopTabs();
 const trOpen=treesUnlocked();
 if(shopTab==='trees'){
  const sg='trees|'+(trOpen?1:0)+'|'+S.coins+'|'+S.trees.length+'|'+TREE_TYPES.map(c=>S.seeds[c]||0).join()+'|'+[...(S.unlockedTrees||[])].join()+'|'+treeType;if(sg===shopSig)return;shopSig=sg;
  const note=trOpen?'':`<div class="shop-note">Unlock <b>Pumpkin</b> in the Seeds tab to start planting fruit trees.</div>`;
  $('invs').innerHTML=note+TREE_TYPES.map((c,i)=>{const k=CROPS[c],cnt=S.trees.filter(tr=>tr.type===c).length,sap=S.seeds[c]||0,open=treeUnlocked(c);
   if(!open){const req=i===0?'Pumpkin':CROPS[TREE_TYPES[i-1]].n+' Tree';
    return `<div class="scard locked"><div class="scard-top"><div class="scard-ico tree"><img src="${ASSETS['tree_'+c+'.png']}"></div><div class="scard-info"><b>${k.n} Tree</b><small>Plant ${req} first · sells ${fmtNum(k.sell)}c</small></div><button class="sbuy-unlock" disabled>Locked</button></div></div>`;}
   const mx=Math.min(999,Math.floor(S.coins/Math.max(1,k.seed)));
   const spot=`<button class="sbuy-spot" data-tr="${c}" ${S.coins<k.treeCost?'disabled':''}>Place new ${k.n} tree spot · <b>${fmtNum(k.treeCost)}c</b></button>`;
   return `<div class="scard"><div class="scard-top"><div class="scard-ico tree"><img src="${ASSETS['tree_'+c+'.png']}"></div><div class="scard-info"><div class="scard-name"><b>${k.n} Tree</b><span class="scard-own">${cnt} planted · ${sap} sap</span></div><small>${k.t}s grow · sells ${fmtNum(k.sell)}c / fruit</small></div></div>${_shopBuyGrid('data-sap',c,k,mx,spot)}</div>`}).join('');
  if(trOpen){
   $('invs').querySelectorAll('button[data-sap]').forEach(b=>b.onclick=()=>{const c=b.dataset.sap,n=b.dataset.n==='max'?Math.min(999,Math.floor(S.coins/Math.max(1,CROPS[c].seed))):+b.dataset.n;if(n<1)return;const cost=CROPS[c].seed*n;if(treeUnlocked(c)&&S.coins>=cost){S.coins-=cost;S.seeds[c]=(S.seeds[c]||0)+n;if(typeof SND!=='undefined')SND.plant();shopSig='';ui(true)}});
   $('invs').querySelectorAll('button[data-tr]').forEach(b=>b.onclick=()=>{const c=b.dataset.tr;if(!treeUnlocked(c)||S.coins<CROPS[c].treeCost)return;treeType=c;closeModals();toolMode='play';setTool('tree');ui(true)});
  }
  return;
 }
 if(shopTab==='shore'&&!SHOW_SHORE){shopTab='seeds';syncShopTabs();}
 if(shopTab==='shore'){
  const shOpen=shoreUnlocked();
  const sg='shore|'+(shOpen?1:0)+'|'+SHORE_TYPES.map(c=>S.crops.has(c)+':'+S.seeds[c]).join()+'|'+S.coins;if(sg===shopSig)return;shopSig=sg;
  const note=shOpen
   ?`<div class="shop-note ok">Shoreline crops grow on <b>Sand</b> next to <b>Water</b> — always hydrated!</div>`
   :`<div class="shop-note">Plant all 5 fruit trees (Apple through <b>Cherry</b>) to unlock shoreline crops.</div>`;
  $('invs').innerHTML=note+SHORE_TYPES.map((c,i)=>{const k=CROPS[c],prevOpen=i===0?shOpen:S.crops.has(SHORE_TYPES[i-1]);
   const mx=Math.min(999,Math.floor(S.coins/Math.max(1,k.seed)));
   if(S.crops.has(c))return `<div class="scard"><div class="scard-top"><div class="scard-ico"><img src="${ASSETS[c+'_seed.png']}"></div><div class="scard-info"><div class="scard-name"><b>${k.n}</b><span class="scard-own">${S.seeds[c]} seeds</span></div><small>${k.t}s grow · sells ${fmtNum(k.sell)}c</small></div></div>${_shopBuyGrid('data-b',c,k,mx)}</div>`;
   if(!shOpen||!prevOpen){const req=!shOpen?'all 5 trees':CROPS[SHORE_TYPES[i-1]].n;
    return `<div class="scard locked"><div class="scard-top"><div class="scard-ico"><img src="${ASSETS[c+'_seed.png']}"></div><div class="scard-info"><b>${k.n}</b><small>Unlock ${req} first · sells ${fmtNum(k.sell)}c</small></div><button class="sbuy-unlock" disabled>Locked</button></div></div>`;}
   return `<div class="scard locked unlockable"><div class="scard-top"><div class="scard-ico"><img src="${ASSETS[c+'_seed.png']}"></div><div class="scard-info"><b>${k.n}</b><small>${k.t}s grow · sells ${fmtNum(k.sell)}c</small></div><button class="sbuy-unlock" data-u="${c}" ${S.coins<k.u?'disabled':''}>Unlock · ${fmtNum(k.u)}c</button></div></div>`}).join('');
  $('invs').querySelectorAll('button[data-b]').forEach(b=>b.onclick=()=>{const c=b.dataset.b,n=b.dataset.n==='max'?Math.min(999,Math.floor(S.coins/Math.max(1,CROPS[c].seed))):+b.dataset.n;if(n<1)return;const cost=CROPS[c].seed*n;if(S.coins>=cost){S.coins-=cost;S.seeds[c]+=n;shopSig='';ui(true)}});
  $('invs').querySelectorAll('button[data-u]').forEach(b=>b.onclick=()=>{const c=b.dataset.u,k=CROPS[c];if(!S.crops.has(c)&&S.coins>=k.u){S.coins-=k.u;S.crops.add(c);if(typeof SND!=='undefined')SND.unlock();pop(VX+110,70,k.n+' unlocked!','#7dd38a');invSig='';shopSig='';syncShopTabs();ui(true)}});
  return;
 }
 const listC=S.map==='flower'?FLOWERC:SEEDC;
 const sg=(S.map==='flower'?'flowers|':'seeds|')+listC.map(c=>S.crops.has(c)+':'+S.seeds[c]).join()+S.coins;if(sg===shopSig)return;shopSig=sg;
 $('invs').innerHTML=listC.map(c=>{const k=CROPS[c];
  const mx=Math.min(999,Math.floor(S.coins/Math.max(1,k.seed)));
  if(S.crops.has(c))return `<div class="scard"><div class="scard-top"><div class="scard-ico"><img src="${ASSETS[c+'_seed.png']}"></div><div class="scard-info"><div class="scard-name"><b>${k.n}</b><span class="scard-own">${S.seeds[c]} seeds</span></div><small>${k.t}s grow · sells ${fmtNum(k.sell)}c</small></div></div>${_shopBuyGrid('data-b',c,k,mx)}</div>`;
  return `<div class="scard locked unlockable"><div class="scard-top"><div class="scard-ico"><img src="${ASSETS[c+'_seed.png']}"></div><div class="scard-info"><b>${k.n}</b><small>${k.t}s grow · sells ${fmtNum(k.sell)}c</small></div><button class="sbuy-unlock" data-u="${c}" ${S.coins<k.u?'disabled':''}>Unlock · ${fmtNum(k.u)}c</button></div></div>`}).join('');
 $('invs').querySelectorAll('button[data-b]').forEach(b=>b.onclick=()=>{const c=b.dataset.b,n=b.dataset.n==='max'?Math.min(999,Math.floor(S.coins/Math.max(1,CROPS[c].seed))):+b.dataset.n;if(n<1)return;const cost=CROPS[c].seed*n;if(S.coins>=cost){S.coins-=cost;S.seeds[c]+=n;shopSig='';ui(true)}});
 $('invs').querySelectorAll('button[data-u]').forEach(b=>b.onclick=()=>{const c=b.dataset.u,k=CROPS[c];if(!S.crops.has(c)&&S.coins>=k.u){S.coins-=k.u;S.crops.add(c);if(typeof SND!=='undefined')SND.unlock();pop(VX+110,70,c===FINAL_CROP?'Pumpkin & Fruit Trees unlocked!':k.n+' unlocked!','#7dd38a');invSig='';shopSig='';syncShopTabs();ui(true)}});
}
function openChest(ch){
 activeChest=ch;chestSig='';
 closeModals();seedToggle(false);
 $('m-chest').classList.add('open');
 renderChestModal();
}
function renderChestModal(){
 if(!$('m-chest').classList.contains('open')||!activeChest)return;
 const ch=activeChest;
 if(!S.chests.includes(ch)){closeModals();activeChest=null;return}
 const cur=ch.crop,k=cur?CROPS[cur]:null,cnt=cur?(S.b[cur]||0):0,ref=Math.round((ch.paid||0)*.75),pv=chestSellPreview(ch),total=ref+pv.val;
 const unlockedList=(S.map==='orchard'?TREE_TYPES.filter(treeUnlocked):[...S.crops].filter(visCrop)).filter(c=>SHOW_SHORE||!CROPS[c]?.shore);
 const cg=[S.chests.indexOf(ch),cur||'',cnt,ch.autosell?1:0,ch.autobuy?1:0,S.chests.length,pv.val,unlockedList.join()].join('|');
 if(cg===chestSig)return;chestSig=cg;
 $('chest-title').textContent=k?k.n+' Chest':'Unassigned Chest';
 $('chest-body').innerHTML=
  `<div class="chest-cur">${k?`<img src="${ASSETS[cur+'_item.png']}">`:''}<div class="cinfo"><b>${k?k.n:'Pick a crop'}</b><small>${k?`${cnt} stored · sells ${fmtNum(k.sell)}c each`:'Assign this chest so helpers know where to drop crops.'}</small></div>${k?`<button class="accent sm" id="chest-sell" ${cnt?'':'disabled'}>${cnt?'Sell '+fmtNum(cnt*k.sell)+'c':'Empty'}</button>`:''}</div>`
  +(k?`<label class="switch-row" style="padding:6px 2px"><span>Auto-sell ${k.n} <small class="dim">${S.helpers.some(h=>h.job==='hauler'&&h.on)?'(+25% cart bonus)':'(needs Hauler)'}</small></span><input type="checkbox" id="chest-auto" ${ch.autosell?'checked':''}><i class="sw"></i></label><label class="switch-row" style="padding:6px 2px"><span>Auto-buy ${k.n} ${k.isTree?'saplings':'seeds'}</span><input type="checkbox" id="chest-autobuy" ${ch.autobuy?'checked':''}><i class="sw"></i></label>`:'')
  +`<h3 class="m-sub">Item frame</h3>`
  +`<div class="cpick">${unlockedList.map(c=>`<button class="${c===cur?'on':''}" data-cc="${c}" ${pv.val>0&&c!==cur?'disabled title="Sell or haul stored crops first"':''}><img src="${ASSETS[c+'_item.png']}"><b>${CROPS[c].n}</b></button>`).join('')}</div>`
  +`<div class="chest-foot"><span class="dim" style="font-size:11px">${pv.val>0?'Empty chest first to switch crops':(S.chests.length>1?'Only 1 crop per chest':'Keep at least 1 chest')}</span><button class="danger-ghost sm" id="chest-del" ${S.chests.length>1?'':'disabled'}>${total>0?'Remove (+'+fmtNum(total)+'c)':'Remove chest'}</button></div>`;
 const autoCb=$('chest-auto');if(autoCb)autoCb.onchange=()=>{ch.autosell=autoCb.checked;chestSig='';saveGame();renderChestModal();ui(true)};
 const autoBuyCb=$('chest-autobuy');if(autoBuyCb)autoBuyCb.onchange=()=>{ch.autobuy=autoBuyCb.checked;chestSig='';saveGame();renderChestModal();ui(true)};
 const sellBtn=$('chest-sell');if(sellBtn)sellBtn.onclick=()=>{if(cur)sellCrop(cur);chestSig='';renderChestModal()};
 const delBtn=$('chest-del');if(delBtn)delBtn.onclick=()=>{if(!removeChest(ch))return;closeModals();activeChest=null;invSig='';ui(true)};
 $('chest-body').querySelectorAll('button[data-cc]').forEach(b=>b.onclick=()=>{
  const next=b.dataset.cc,prev=ch.crop;
  if(next===prev)return;
  const pv=chestSellPreview(ch);
  if(pv.val>0){pop(ch.x*T+T/2,ch.y*T+26,'Empty chest first to switch','#e8c56b');return;}
  ch.crop=next;ch._b=.35;
  if(S.missingChest===ch.crop)S.missingChest=null;
  chestSig='';saveGame();renderChestModal();ui(true);
 });
}
function invUpdate(){shopUpdate();renderChestModal();renderChestsMgr();if(!$('inv').classList.contains('open'))return;
 const trOpen=treesUnlocked();
 const sig=ALLC.map(c=>S.b[c]+':'+S.h[c]+':'+(S.crops.has(c)||(CROPS[c].isTree&&trOpen))+':'+S.seeds[c]).join()+S.coins;if(sig===invSig)return;invSig=sig;
 let tot=0;$('invg').innerHTML=ALLC.filter(c=>visCrop(c)).map(c=>{const k=CROPS[c],n=S.b[c],un=S.crops.has(c)||(k.isTree&&(trOpen||n>0));tot+=n*k.sell;
  return `<div class="slot ${un?(n?'':'empty'):'locked'}"><img src="${ASSETS[c+'_item.png']}"><span class="n">${un?n:''}</span><b>${un?k.n:'???'}</b><small>${un?fmtNum(k.sell)+'c · '+k.t+'s':'Locked'}</small>${un?`<button data-s="${c}" ${n?'':'disabled'}>${n?'Sell '+fmtNum(n*k.sell)+'c':'Empty'}</button>`:''}</div>`}).join('');
 $('invt').textContent=fmtNum(tot);$('sellall').disabled=!tot;
 $('invg').querySelectorAll('button[data-s]').forEach(b=>b.onclick=()=>sellCrop(b.dataset.s))}

function closeModals(){document.querySelectorAll('.modal.open').forEach(m=>m.classList.remove('open'));['btn-shop','btn-chests-mgr','btn-helpers','btn-land'].forEach(id=>{const b=$(id);if(b)b.classList.remove('open')})}
function openModal(id){const was=$(id).classList.contains('open');closeModals();seedToggle(false);buildToggle(false);if(!was){$(id).classList.add('open');const _mb={'m-shop':'btn-shop','m-chests':'btn-chests-mgr','m-helpers':'btn-helpers','m-land':'btn-land'}[id];if(_mb&&$(_mb))$(_mb).classList.add('open');}if(id==='inv'){invSig='';invUpdate()}else if(id==='m-shop'){shopSig='';shopUpdate()}else if(id==='m-chest'){chestSig='';renderChestModal()}else ui(true)}
$('btn-shop').onclick=()=>{shopTab=S.map==='orchard'?'trees':'seeds';shopSig='';openModal('m-shop');shopUpdate()};
document.querySelectorAll('#map-bar .map-pill[data-map]').forEach(b=>b.onclick=()=>{if(typeof switchMap==='function')switchMap(b.dataset.map)});
$('btn-helpers').onclick=()=>openModal('m-helpers');
$('btn-land').onclick=()=>openModal('m-land');
if($('btn-settings'))$('btn-settings').onclick=()=>{syncSndBtn();syncDevBtn();syncSpeedBtns();syncSaveStatus();openModal('m-settings')};
if($('btn-stats'))$('btn-stats').onclick=()=>{renderStatsModal();openModal('m-stats')};
document.querySelectorAll('.mclose').forEach(b=>b.onclick=closeModals);
document.querySelectorAll('.modal').forEach(m=>m.addEventListener('pointerdown',e=>{if(e.target===m)closeModals()}));
function invToggle(v){const open=v===undefined?!$('inv').classList.contains('open'):v;if(open){closeModals();buildToggle(false)}$('inv').classList.toggle('open',open);invSig='';invUpdate()}
$('invx').onclick=()=>invToggle(false);$('sellall').onclick=sellAll;
$('inv').addEventListener('pointerdown',e=>{if(e.target===$('inv'))invToggle(false)});
addEventListener('keydown',e=>{if(e.target&&/INPUT|TEXTAREA/.test(e.target.tagName))return;if(e.key==='i'||e.key==='I'){seedToggle(false);invToggle()}if(e.key==='Escape'){buildToggle(false);if(toolMode!=='play')setTool('play');closeModals();seedToggle(false)}if(e.key==='q'||e.key==='e'){const l=ownedSeeds();if(!l.length)return;const i=l.indexOf(S.sel),n=(i+(e.key==='e'?1:l.length-1)+l.length)%l.length;S.sel=l[n];ui(true)}});
function fit(){const st=$('stage'),mob=innerWidth<=820,w=st.clientWidth-(mob?0:24),h=st.clientHeight-(mob?0:24);setView();if(mob){cv.height=Math.max(320,Math.round(VW*T*(h/Math.max(1,w))));$('wrap').style.width='100%';$('wrap').style.height='100%';return}cv.height=512;const ar=VW*T/512,W2=Math.max(100,Math.min(w,h*ar));$('wrap').style.width=W2+'px';$('wrap').style.height=W2/ar+'px'}
new ResizeObserver(fit).observe($('stage'));addEventListener('resize',fit);fit();
function syncTitle() {
  const saved = hasSave();
  $('btn-continue').style.display = saved ? '' : 'none';
  $('btn-delete').style.display = saved ? '' : 'none';
}
function enterGame() {
  started = true;
  paused = false;
  $('title').style.display = 'none';
  const ob = $('optbuy'); if (ob) ob.checked = S.autobuy;
  if (typeof syncDevBtn === 'function') syncDevBtn();
  if (typeof tutUpdate === 'function') tutUpdate(true);
  ui(true);
  frameFarm(true);
  showAwayRecap();
}
function fmtAwayTime(sec){
  if(sec>=3600){const h=Math.floor(sec/3600),m=Math.floor((sec%3600)/60);return m?h+'h '+m+'m':h+'h'}
  const m=Math.max(1,Math.floor(sec/60));return m+'m';
}
let _awayTimer=null;
function showAwayRecap(){
  const rec=window._awayRecap,el=$('away-card');
  if(!rec||!el)return;
  window._awayRecap=null;
  const parts=[`Away for <b>${fmtAwayTime(rec.sec)}</b>`];
  if(rec.ripe>0)parts.push(`<span style="color:#7dd38a">${rec.ripe} ripe &amp; ready</span>`);
  else if(rec.grew>0)parts.push(`${rec.grew} grew while you were gone`);
  else parts.push('Your farm stayed cozy and rested.');
  $('away-body').innerHTML=parts.join(' · ');
  el.style.display='flex';
  if(_awayTimer)clearTimeout(_awayTimer);
  _awayTimer=setTimeout(()=>{el.style.display='none'},9000);
}
if($('away-x'))$('away-x').onclick=()=>{const el=$('away-card');if(el)el.style.display='none';if(_awayTimer){clearTimeout(_awayTimer);_awayTimer=null}};
function returnToTitle() {
  saveGame();
  closeModals();
  buildToggle(false);
  seedToggle(false);
  if (toolMode !== 'play') setTool('play');
  paused = true;
  started = false;
  syncTitle();
  $('title').style.display = 'flex';
  if (typeof tutUpdate === 'function') tutUpdate(true);
}
if ($('btn-clear-inv')) $('btn-clear-inv').onclick = () => {
  let ret = 0;
  S.helpers.forEach(h => {
    if (h.cs) { S.seeds[h.cs.crop] = (S.seeds[h.cs.crop] || 0) + h.cs.n; ret += h.cs.n; h.cs = null; }
    if (h.cc) { ccNorm(h.cc).forEach(e => { S.b[e.crop] = (S.b[e.crop] || 0) + e.n; ret += e.n; }); h.cc = null; }
    if (h.task && h.task.p && h.task.p.claim === h) h.task.p.claim = null;
    if (h.task && h.task.tree && h.task.tree.claim === h) h.task.tree.claim = null;
    if (h.task && h.task.drop && h.task.drop.claim === h) h.task.drop.claim = null;
    h.task = null; h.bench = null; h.wpt = null; h.state = 'idle'; h.t = 0.15; h.wt = 0;
  });
  if (typeof SND !== 'undefined') SND.build();
  pop(CAM.x + cv.width / CAM.z / 2, CAM.y + 72 / CAM.z, ret > 0 ? 'Returned ' + ret + ' held items!' : 'Mosslings cleared & reset', '#7dd38a');
  saveGame(); ui(true);
};
if ($('btn-main-menu')) $('btn-main-menu').onclick = returnToTitle;
$('btn-continue').onclick = () => {
  if (loadGame()) enterGame();
};
$('btn-new').onclick = () => {
  if (hasSave() && !confirm('Start a new game? This will replace your current save.')) return;
  deleteSave();
  resetGameState();
  activeChest = null;
  if (toolMode !== 'play') setTool('play');
  closeModals();
  buildToggle(false);
  seedToggle(false);
  sig = ''; invSig = ''; shopSig = ''; chestSig = '';
  if (typeof _tutLastKey !== 'undefined') _tutLastKey = '';
  if (typeof _tutAdvT !== 'undefined' && _tutAdvT) { clearTimeout(_tutAdvT); _tutAdvT = null; }
  saveGame();
  enterGame();
};
$('btn-delete').onclick = () => {
  if (confirm('Delete your saved farm? This cannot be undone.')) {
    deleteSave();
    syncTitle();
  }
};
syncTitle();
window.__g={S,plots,GOALS,spawnHelper,act,saveGame,loadGame,deleteSave,CAM,frameFarm,zoomCenter,setTool};
$('zin').onclick=()=>zoomCenter(1.25);$('zout').onclick=()=>zoomCenter(.8);$('zhome').onclick=()=>frameFarm(false);

function setSettingsTab(tab){
  const t=tab==='audio'?'audio':'general';
  document.querySelectorAll('.shop-tab[data-settab]').forEach(b=>{const on=b.dataset.settab===t;b.classList.toggle('on',on);b.setAttribute('aria-selected',on?'true':'false');});
  document.querySelectorAll('#m-settings .set-pane[data-setpane]').forEach(p=>p.classList.toggle('on',p.dataset.setpane===t));
}
document.querySelectorAll('.shop-tab[data-settab]').forEach(b=>b.onclick=()=>setSettingsTab(b.dataset.settab));
const _sndOn='<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';
const _sndOff='<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>';
function syncSndBtn(){
  const b=$('btn-snd'),v=$('vol'),p=$('vol-pct');
  if(!b||typeof SND==='undefined')return;
  const m=SND.isMuted(),pct=m?0:Math.round(SND.getVol()*100);
  b.innerHTML=m?_sndOff:_sndOn;b.title=m?'Unmute sound':'Mute sound';b.style.opacity=m?'.65':'1';
  if(v)v.value=pct;if(p)p.textContent=m?'Muted':pct+'%';
  const va=$('vol-amb'),pa=$('vol-amb-pct'),ap=Math.round((SND.getAmb?SND.getAmb():0.7)*100);
  if(va)va.value=ap;if(pa)pa.textContent=ap===0?'Off':ap+'%';
  const vs=$('vol-sfx'),ps=$('vol-sfx-pct'),sp=Math.round((SND.getSfx?SND.getSfx():0.85)*100);
  if(vs)vs.value=sp;if(ps)ps.textContent=sp===0?'Off':sp+'%';
}
if($('btn-snd')){$('btn-snd').onclick=()=>{if(typeof SND!=='undefined')SND.toggle();syncSndBtn()};}
if($('vol')){$('vol').oninput=e=>{if(typeof SND!=='undefined')SND.setVol(+e.target.value/100);syncSndBtn()};}
if($('vol-amb')){$('vol-amb').oninput=e=>{if(typeof SND!=='undefined'&&SND.setAmb)SND.setAmb(+e.target.value/100);syncSndBtn()};}
if($('vol-sfx')){$('vol-sfx').oninput=e=>{if(typeof SND!=='undefined'&&SND.setSfx)SND.setSfx(+e.target.value/100);syncSndBtn()};}
syncSndBtn();

const _eyeOpen='<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
const _eyeOff='<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
function setUiHidden(hide){
  document.body.classList.toggle('ui-hidden',!!hide);
  if(hide){closeModals();buildToggle(false);seedToggle(false)}
}
if($('btn-hideui')){$('btn-hideui').innerHTML=_eyeOff;$('btn-hideui').onclick=()=>setUiHidden(true)}
if($('btn-showui')){$('btn-showui').innerHTML=_eyeOpen;$('btn-showui').onclick=()=>setUiHidden(false)}
addEventListener('keydown',e=>{
  if(e.target&&/INPUT|TEXTAREA/.test(e.target.tagName))return;
  if(e.key==='u'||e.key==='U')setUiHidden(!document.body.classList.contains('ui-hidden'));
  else if(e.key==='Escape'&&document.body.classList.contains('ui-hidden'))setUiHidden(false);
});

/* ---------- live update status pill (auto-refresh on deploy) ---------- */
const APP_VER = (typeof self !== 'undefined' && self.MOSSVILLE_VER) ? self.MOSSVILLE_VER : 'mossville-v137';
let _liveVer = null, _autoUpdTimer = null;
function _shortVer(v){const m=String(v||'').match(/v\d+/);return m?m[0]:v}
async function checkLiveUpdate(manual){
  const badge=$('ver-badge'),txt=$('ver-txt');
  if(!badge||!txt)return;
  if(!/^https?:$/.test(location.protocol)){
    txt.textContent=_shortVer(APP_VER);
    badge.title='Local file · '+APP_VER;
    return;
  }
  try{
    const res=await fetch('js/version.js?t='+Date.now(),{cache:'no-store'});
    if(!res.ok)return;
    const body=await res.text();
    const m=body.match(/MOSSVILLE_VER\s*=\s*['"]([^'"]+)['"]/);
    if(!m)return;
    _liveVer=m[1];
    if(_liveVer!==APP_VER){
      const sv=_shortVer(_liveVer);
      badge.classList.add('ready');
      txt.textContent='Updating · '+sv+'…';
      badge.title='New version detected — auto-refreshing…';
      // Guard against infinite reload loops if a CDN/cache serves stale HTML briefly
      let lastTry=null;
      try{lastTry=JSON.parse(sessionStorage.getItem('mv_auto_upd')||'null')}catch(_){}
      const recentSame=lastTry&&lastTry.ver===_liveVer&&(Date.now()-lastTry.t)<30000;
      if(!recentSame&&!_autoUpdTimer){
        if(typeof pop==='function'&&started)pop(CAM.x+cv.width/CAM.z/2,CAM.y+64/CAM.z,'Updating to '+sv+'…','#7dd38a');
        _autoUpdTimer=setTimeout(()=>{
          try{sessionStorage.setItem('mv_auto_upd',JSON.stringify({ver:_liveVer,t:Date.now()}))}catch(_){}
          applyLiveUpdate();
        },1500);
      }else if(recentSame){
        txt.textContent='Update ready · '+sv;
        badge.title='New version deployed! Click to refresh';
      }
    }else{
      if(_autoUpdTimer){clearTimeout(_autoUpdTimer);_autoUpdTimer=null}
      try{sessionStorage.removeItem('mv_auto_upd')}catch(_){}
      badge.classList.remove('ready');
      txt.textContent=_shortVer(APP_VER);
      badge.title='Up to date ('+_shortVer(APP_VER)+') · click to check again';
      if(manual&&typeof pop==='function')pop(CAM.x+cv.width/CAM.z-90,CAM.y+48/CAM.z,'Up to date','#7dd38a');
    }
  }catch(_){}
}
async function applyLiveUpdate(){
  try{
    if(typeof saveGame==='function'&&started)saveGame();
    if('caches' in window){
      const ks=await caches.keys();
      await Promise.all(ks.map(k=>caches.delete(k)));
    }
    if('serviceWorker' in navigator){
      const regs=await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map(r=>r.unregister().catch(()=>{})));
    }
  }catch(_){}
  const u=new URL(location.href);
  u.searchParams.set('u',(_liveVer||'v')+'-'+Date.now());
  location.replace(u.toString());
}
if($('ver-badge')){
  $('ver-badge').onclick=()=>{if(_liveVer&&_liveVer!==APP_VER)applyLiveUpdate();else checkLiveUpdate(true)};
  $('ver-txt').textContent=_shortVer(APP_VER);
  checkLiveUpdate(false);
  setInterval(()=>{if(!document.hidden)checkLiveUpdate(false)},60000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkLiveUpdate(false)});
}

/* ---------- Dev Mode toggle (unlimited coins, reversible) ---------- */
function syncDevBtn(){
  const b=$('dev-btn'),t=$('dev-txt'),cb=$('set-dev'),dot=$('set-dev-dot');
  if(b&&t){
    b.classList.toggle('on',!!S.dev);
    t.textContent=S.dev?'Dev · ∞':'Dev';
    b.title=S.dev?'Dev Mode ON (unlimited coins) · click to restore real coins':'Toggle Dev Mode (unlimited coins)';
  }
  if(cb)cb.checked=!!S.dev;
  if(dot)dot.style.display=S.dev?'':'none';
}
function toggleDevMode(){
  if(!S.dev){
    S.devCoins=S.coins;
    S.dev=true;
    S.coins=99999999;
    pop(CAM.x+cv.width/CAM.z/2,CAM.y+70/CAM.z,'Dev Mode ON · ∞ coins','#e8c56b');
  }else{
    S.coins=S.devCoins!==null?S.devCoins:20;
    S.dev=false;
    S.devCoins=null;
    pop(CAM.x+cv.width/CAM.z/2,CAM.y+70/CAM.z,'Dev Mode OFF · real coins restored','#7dd38a');
  }
  if(typeof SND!=='undefined')SND.build();
  syncDevBtn();
  shopSig='';chestSig='';invSig='';
  saveGame();
  ui(true);
}
if($('dev-btn')){$('dev-btn').onclick=toggleDevMode;}
if($('set-dev')){$('set-dev').onchange=()=>{if($('set-dev').checked!==!!S.dev)toggleDevMode()};}
syncDevBtn();

/* ---------- Cozy 6-step interactive tutorial ---------- */
const TUT_STEPS=[
  {
    t:'Welcome to Mossville!',
    b:'Click any brown soil tile in the center to plant a Wheat seed.',
    done:()=>plots.some(p=>isOn(p)&&p.crop)||Object.values(S.h).some(v=>v>0)
  },
  {
    t:'Water your crop',
    b:'Click your planted tile again to water it — crops grow once they\'re wet.',
    done:()=>plots.some(p=>isOn(p)&&p.crop&&p.wet)||Object.values(S.h).some(v=>v>0)
  },
  {
    t:'Harvest when ripe',
    b:'Once the wheat turns tall & golden, click it to pop crops into your chest.',
    done:()=>Object.values(S.h).some(v=>v>0)
  },
  {
    t:'Open your chest & sell',
    b:'Click the wooden chest at the top (or Build → Sell) to turn crops into coins. You can also assign chests to specific crops or fruit!',
    done:()=>($('m-chest')&&$('m-chest').classList.contains('open'))||S.coins>=12
  },
  {
    t:'Seeds & fruit trees',
    b:'Click Seeds in the bottom bar to buy more crops and unlock new ones — unlock Pumpkin to open the fruit tree orchard!',
    done:()=>($('m-shop')&&$('m-shop').classList.contains('open'))||S.trees.length>0
  },
  {
    t:'Meet your mosslings',
    b:'Open Helpers to see your little team or hire more — Planters, Waterers, Harvesters, Tree Mosslings, and Haulers keep the farm running for you. Have fun!',
    done:()=>false
  }
];
let _tutAdvT=null,_tutLastKey='';
function tutUpdate(force){
  const card=$('tut-card'),help=$('tut-help');
  if(!card||!help)return;
  if(!started){card.classList.remove('show');help.classList.remove('show');return}
  if(S.tutDone){
    card.classList.remove('show');
    help.classList.add('show');
    return;
  }
  help.classList.remove('show');
  card.classList.add('show');
  const idx=Math.max(0,Math.min(TUT_STEPS.length-1,S.tutStep||0));
  const step=TUT_STEPS[idx];
  const isDone=step.done();
  if(isDone&&idx<TUT_STEPS.length-1&&!_tutAdvT){
    _tutAdvT=setTimeout(()=>{
      _tutAdvT=null;
      if(!S.tutDone&&S.tutStep===idx){S.tutStep=idx+1;saveGame();tutUpdate(true)}
    },900);
  }
  const key=idx+'|'+(isDone?1:0);
  if(key===_tutLastKey&&!force)return;
  _tutLastKey=key;
  $('tut-dots').innerHTML=TUT_STEPS.map((_,i)=>`<i class="tut-dot ${i===idx?'on':(i<idx?'done':'')}"></i>`).join('');
  $('tut-count').textContent=`${idx+1} / ${TUT_STEPS.length}`;
  $('tut-title').textContent=step.t;
  $('tut-body').textContent=step.b;
  $('tut-status').textContent=isDone?'✓ Nice job!':'';
  $('tut-prev').disabled=idx===0;
  $('tut-next').textContent=idx===TUT_STEPS.length-1?'Got it!':'Next';
}
function tutFinish(){
  if(_tutAdvT){clearTimeout(_tutAdvT);_tutAdvT=null}
  S.tutDone=true;
  saveGame();
  tutUpdate(true);
}
if($('tut-skip'))$('tut-skip').onclick=tutFinish;
if($('tut-help'))$('tut-help').onclick=()=>{S.tutDone=false;S.tutStep=0;_tutLastKey='';saveGame();tutUpdate(true)};
if($('tut-prev'))$('tut-prev').onclick=()=>{if(_tutAdvT){clearTimeout(_tutAdvT);_tutAdvT=null}if(S.tutStep>0){S.tutStep--;saveGame();tutUpdate(true)}};
if($('tut-next'))$('tut-next').onclick=()=>{
  if(_tutAdvT){clearTimeout(_tutAdvT);_tutAdvT=null}
  if(S.tutStep>=TUT_STEPS.length-1)tutFinish();
  else{S.tutStep++;saveGame();tutUpdate(true)}
};

function renderStatsModal(){
  const body=$('stats-body');if(!body)return;
  const allMaps={crop:MAP_STORE.crop,orchard:MAP_STORE.orchard,flower:MAP_STORE.flower};
  allMaps[ACTIVE_MAP]=captureMapState();
  let totalHarvest=0;
  for(const m of Object.values(allMaps)){if(m&&m.h)for(const v of Object.values(m.h))totalHarvest+=(Number(v)||0);}
  const cropUn=SEEDC.filter(c=>(allMaps.crop&&allMaps.crop.crops&&allMaps.crop.crops.includes(c))).length;
  const treeSet=new Set([...((allMaps.orchard&&allMaps.orchard.unlockedTrees)||[]),...((allMaps.orchard&&allMaps.orchard.trees)||[]).map(t=>t.type)]);
  const treeUn=TREE_TYPES.filter(c=>treeSet.has(c)).length;
  const flowUn=FLOWERC.filter(c=>(allMaps.flower&&allMaps.flower.crops&&allMaps.flower.crops.includes(c))).length;
  const r=rectOf(S.land),area=(r[2]-r[0]+1)*(r[3]-r[1]+1),maxR=rectOf(AREA_SIZES.length-1),maxArea=(maxR[2]-maxR[0]+1)*(maxR[3]-maxR[1]+1);
  const helpersN=S.helpers.filter(visHelper).length;
  const bar=(n,max)=>`<div class="bar"><i style="width:${Math.round((n/Math.max(1,max))*100)}%"></i></div>`;
  body.innerHTML=`
    <div class="stats-grid">
      <div class="stat-tile"><small>Lifetime Harvest</small><b class="num">${fmtNum(totalHarvest)}</b></div>
      <div class="stat-tile"><small>Active Coins</small><b class="num" style="color:var(--gold)">${S.dev?'∞':fmtNum(S.coins)}</b></div>
      <div class="stat-tile"><small>Helpers Here</small><b class="num">${helpersN}</b></div>
      <div class="stat-tile"><small>Cart Train Cap</small><b class="num">${trainCap()}</b></div>
    </div>
    <h3 class="m-sub" style="margin-top:8px">Collection</h3>
    <div class="set-card">
      <div class="stat-row"><span>Crop Farm seeds</span><b class="num">${cropUn} / ${SEEDC.length}</b></div>${bar(cropUn,SEEDC.length)}
      <div class="stat-row"><span>Orchard fruit trees</span><b class="num">${treeUn} / ${TREE_TYPES.length}</b></div>${bar(treeUn,TREE_TYPES.length)}
      <div class="stat-row"><span>Flower Meadow blooms</span><b class="num">${flowUn} / ${FLOWERC.length}</b></div>${bar(flowUn,FLOWERC.length)}
      <div class="stat-row"><span>Current farm land</span><b class="num">${area} / ${maxArea} tiles</b></div>${bar(area,maxArea)}
    </div>
  `;
}

/* ---------- v138: QoL (speed toggle, save backup, chest manager) ---------- */
function syncSpeedBtns(){
  const s0=$('spd-0'),s1=$('spd-1'),s2=$('spd-2'),s3=$('spd-3');
  const sp=S.speed===3?3:(S.speed===2?2:1);
  if(s0)s0.classList.toggle('on',!!paused);
  if(s1)s1.classList.toggle('on',!paused&&sp===1);
  if(s2)s2.classList.toggle('on',!paused&&sp===2);
  if(s3)s3.classList.toggle('on',!paused&&sp===3);
}
if($('spd-0'))$('spd-0').onclick=()=>{if(typeof setPause==='function')setPause(true);syncSpeedBtns()};
if($('spd-1'))$('spd-1').onclick=()=>{if(typeof setPause==='function')setPause(false);S.speed=1;syncSpeedBtns();saveGame();syncSaveStatus()};
if($('spd-2'))$('spd-2').onclick=()=>{if(typeof setPause==='function')setPause(false);S.speed=2;syncSpeedBtns();saveGame();syncSaveStatus()};
if($('spd-3'))$('spd-3').onclick=()=>{if(typeof setPause==='function')setPause(false);S.speed=3;syncSpeedBtns();saveGame();syncSaveStatus()};
addEventListener('keydown',e=>{
  if(e.target&&/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
  if(e.code==='Space'&&typeof started!=='undefined'&&started){e.preventDefault();if(typeof setPause==='function')setPause(!paused);syncSpeedBtns();}
});
syncSpeedBtns();

function syncSaveStatus(){
  const el=$('save-status');if(!el)return;
  if(window._lastSaveTime){
    const d=new Date(window._lastSaveTime);
    const ts=d.toTimeString().slice(0,8);
    el.textContent='Saved · '+ts+' (auto-saves every 5s & on close)';
  }else{
    el.textContent='Auto-saves every 5s & on close.';
  }
}
if($('btn-save-now'))$('btn-save-now').onclick=()=>{
  saveGame();syncSaveStatus();
  if(typeof SND!=='undefined')SND.build();
  pop(CAM.x+cv.width/CAM.z/2,CAM.y+72/CAM.z,'Game saved!','#7dd38a');
};
if($('btn-export'))$('btn-export').onclick=()=>{
  saveGame();syncSaveStatus();
  const raw=localStorage.getItem(SAVE_KEY);if(!raw)return;
  const d=new Date(),stamp=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const blob=new Blob([raw],{type:'application/json'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url;a.download='mossville-backup-'+stamp+'.json';
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
};
if($('btn-import')&&$('import-file')){
  $('btn-import').onclick=()=>{$('import-file').value='';$('import-file').click()};
  $('import-file').onchange=e=>{
    const file=e.target.files&&e.target.files[0];if(!file)return;
    const reader=new FileReader();
    reader.onload=()=>{
      try{
        const data=JSON.parse(String(reader.result||''));
        if(!data||typeof data!=='object'||(!data.maps&&!data.crops&&!data.chests&&typeof data.coins!=='number'))throw new Error('Invalid');
        if(!confirm('Import this backup? It will replace your current save.'))return;
        localStorage.setItem(SAVE_KEY,JSON.stringify(data));
        if(loadGame()){
          sig='';invSig='';shopSig='';chestSig='';
          closeModals();enterGame();syncSaveStatus();
          pop(CAM.x+cv.width/CAM.z/2,CAM.y+72/CAM.z,'Backup imported!','#7dd38a');
        }
      }catch(_){
        alert('That file does not look like a valid Mossville save backup.');
      }
    };
    reader.readAsText(file);
  };
}

let _cmSig='';
function renderChestsMgr(){
  const m=$('m-chests'),body=$('chests-mgr-body');
  if(!m||!body||!m.classList.contains('open'))return;
  const list=S.chests.filter(visChest);
  const sig=list.map((ch,i)=>[i,ch.crop||'',ch.crop?(S.b[ch.crop]||0):0,ch.autosell?1:0,ch.autobuy?1:0].join(':')).join('|')+'|'+S.coins;
  if(sig===_cmSig)return;_cmSig=sig;
  if(!list.length){body.innerHTML='<div class="dim" style="text-align:center;padding:12px">No chests on this map yet.</div>';return;}
  body.innerHTML=list.map(ch=>{
    const idx=S.chests.indexOf(ch),k=ch.crop?CROPS[ch.crop]:null,cnt=k?(S.b[ch.crop]||0):0,val=k?cnt*k.sell:0;
    const img=k&&ASSETS[ch.crop+'_item.png']?`<img src="${ASSETS[ch.crop+'_item.png']}">`:'';
    return `<div class="cm-row">
      <div class="cm-top">${img}
        <div class="cm-info"><b>${k?k.n+' Chest':'Unassigned Chest'}</b><small>${k?(cnt>0?cnt+' stored · '+fmtNum(val)+'c':'Empty'):'Click Edit to pick a crop'}</small></div>
        <div class="cm-acts">
          ${k?`<button class="accent sm" data-cmsell="${idx}" ${cnt?'':'disabled'}>${cnt?'Sell':'Empty'}</button>`:''}
          <button class="ghost sm" data-cmedit="${idx}">Edit</button>
        </div>
      </div>
      ${k?`<div class="cm-toggles">
        <label class="switch-row"><span>Auto-sell</span><input type="checkbox" data-cmas="${idx}" ${ch.autosell?'checked':''}><i class="sw"></i></label>
        <label class="switch-row"><span>Auto-buy ${k.isTree?'saplings':'seeds'}</span><input type="checkbox" data-cmab="${idx}" ${ch.autobuy?'checked':''}><i class="sw"></i></label>
      </div>`:''}
    </div>`;
  }).join('');
  body.querySelectorAll('button[data-cmsell]').forEach(b=>b.onclick=()=>{const ch=S.chests[+b.dataset.cmsell];if(ch&&ch.crop)sellCrop(ch.crop);_cmSig='';renderChestsMgr()});
  body.querySelectorAll('button[data-cmedit]').forEach(b=>b.onclick=()=>{const ch=S.chests[+b.dataset.cmedit];if(ch)openChest(ch)});
  body.querySelectorAll('input[data-cmas]').forEach(cb=>cb.onchange=()=>{const ch=S.chests[+cb.dataset.cmas];if(ch){ch.autosell=cb.checked;saveGame();_cmSig='';renderChestsMgr();ui(true)}});
  body.querySelectorAll('input[data-cmab]').forEach(cb=>cb.onchange=()=>{const ch=S.chests[+cb.dataset.cmab];if(ch){ch.autobuy=cb.checked;saveGame();_cmSig='';renderChestsMgr();ui(true)}});
}
if($('btn-chests-mgr'))$('btn-chests-mgr').onclick=()=>{_cmSig='';openModal('m-chests');renderChestsMgr()};

/* ---------- v143: RimWorld-style Growing Zone picker ---------- */
function syncZonePop(){
 const el=$('zone-pop'),wrap=$('zone-crops');
 if(!el||!wrap)return;
 const show=toolMode==='zone';
 el.classList.toggle('open',show);
 const h=$('hint');if(h)h.classList.toggle('lift2',show);
 if(!show)return;
 const list=S.map==='orchard'?TREE_TYPES.filter(treeUnlocked):[...S.crops].filter(c=>visCrop(c)&&!CROPS[c].shore);
 if(zoneCrop!=='any'&&!list.includes(zoneCrop))zoneCrop=list[0]||'any';
 const icoOf=c=>CROPS[c].isTree?ASSETS['tree_'+c+'.png']:ASSETS[c+'_item.png'];
 wrap.innerHTML=`<button type="button" class="zp-btn${zoneCrop==='any'?' on':''}" data-zc="any">Clear</button>`
  +list.map(c=>{
   const col=ZONE_COLS[c]||'#7dd38a';
   return `<button type="button" class="zp-btn${zoneCrop===c?' on':''}" data-zc="${c}" style="--zc:${col}"><img src="${icoOf(c)||''}" alt=""><span>${CROPS[c].n}</span></button>`;
  }).join('');
 wrap.querySelectorAll('button[data-zc]').forEach(b=>b.onclick=()=>{
  zoneCrop=b.dataset.zc;
  const bb=$('btn-build');if(bb&&toolMode==='zone')bb.textContent='Zone · '+(zoneCrop==='any'?'Clear':CROPS[zoneCrop].n);
  syncZonePop();hint();
 });
}
if($('zone-clear'))$('zone-clear').onclick=()=>{
 const n=Object.keys(S.zones||{}).length;
 if(!n)return;
 if(!confirm('Clear all '+n+' zone tile'+(n===1?'':'s')+' on this farm?'))return;
 S.zones={};saveGame();pop(CAM.x+cv.width/CAM.z/2,CAM.y+72/CAM.z,'Zones cleared','#cfd7cf');
};

/* ---------- v144: Stream Dev Notes & To-Do sidebar (outside canvas) ---------- */
const DN_KEY='mossville_devnotes_v1';
function _dnDefault(){
 return {
  open:true,
  items:[
   {id:'1',text:'RimWorld-style growing zones (v143)',done:true},
   {id:'2',text:'Test drag-zoning on live farm',done:false},
   {id:'3',text:'Open valley clearable land concept',done:false},
   {id:'4',text:'Optional subtle zone borders in play mode',done:false}
  ],
  pad:''
 };
}
let _dn=null,_dnSaveT=null;
function _dnLoad(){
 try{
  const raw=localStorage.getItem(DN_KEY);
  if(!raw)return _dnDefault();
  const d=JSON.parse(raw);
  if(!d||typeof d!=='object')return _dnDefault();
  return {open:d.open!==false,items:Array.isArray(d.items)?d.items:[],pad:typeof d.pad==='string'?d.pad:''};
 }catch(_){return _dnDefault();}
}
function _dnSave(now){
 const status=$('dn-saved');
 if(status)status.textContent='Saving…';
 if(_dnSaveT)clearTimeout(_dnSaveT);
 const write=()=>{try{localStorage.setItem(DN_KEY,JSON.stringify(_dn));if(status)status.textContent='Saved';}catch(_){if(status)status.textContent='Not saved';}};
 if(now)write();else _dnSaveT=setTimeout(write,250);
}
function _dnSyncOpen(){
 const panel=$('dev-notes'),btn=$('btn-notes');
 if(panel)panel.classList.toggle('open',!!_dn.open);
 if(btn)btn.classList.toggle('on',!!_dn.open);
}
function _dnRender(){
 const list=$('dn-list'),cnt=$('dn-count'),pad=$('dn-pad');
 if(!list)return;
 const done=_dn.items.filter(it=>it.done).length;
 if(cnt)cnt.textContent=done+'/'+_dn.items.length;
 if(pad&&document.activeElement!==pad)pad.value=_dn.pad;
 if(!_dn.items.length){
  list.innerHTML='<li class="dn-empty">No ideas yet — add one above!</li>';
  return;
 }
 list.innerHTML=_dn.items.map(it=>`<li class="dn-item${it.done?' done':''}" data-id="${it.id}"><input type="checkbox" ${it.done?'checked':''} aria-label="Mark done"><span class="dn-txt" title="Click to edit"></span><button type="button" class="dn-del" aria-label="Delete item" title="Remove">&times;</button></li>`).join('');
 list.querySelectorAll('.dn-item').forEach(li=>{
  const id=li.dataset.id,it=_dn.items.find(x=>x.id===id);
  if(!it)return;
  const sp=li.querySelector('.dn-txt');
  if(sp)sp.textContent=it.text;
  li.querySelector('input').onchange=e=>{it.done=e.target.checked;_dnSave(true);_dnRender();};
  li.querySelector('.dn-del').onclick=()=>{_dn.items=_dn.items.filter(x=>x.id!==id);_dnSave(true);_dnRender();};
  if(sp)sp.onclick=()=>{
   const inp=document.createElement('input');
   inp.type='text';inp.className='dn-edit';inp.value=it.text;inp.maxLength=140;
   sp.replaceWith(inp);inp.focus();inp.select();
   const finish=ok=>{const v=inp.value.trim();if(ok&&v)it.text=v;_dnSave(true);_dnRender();};
   inp.onblur=()=>finish(true);
   inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();finish(true);}else if(e.key==='Escape'){e.preventDefault();finish(false);}};
  };
 });
}
function _dnInit(){
 if(!$('dev-notes'))return;
 _dn=_dnLoad();
 _dnSyncOpen();
 _dnRender();
 if($('btn-hand')){
 const _bh=$('btn-hand');
 const _icoAct='<span class="gb-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3l14 9-6 1.5L9.5 20z"/></svg></span><span class="gb-lbl">Act</span>';
 const _icoPan='<span class="gb-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 11V6a2 2 0 0 0-4 0v5"/><path d="M14 10V4a2 2 0 0 0-4 0v6"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8a6 6 0 0 0 12 0v-3a2 2 0 0 0-4 0"/></svg></span><span class="gb-lbl">Pan</span>';
 const _syncH=()=>{const isP=(typeof handMode!=='undefined'&&handMode==='pan');_bh.innerHTML=isP?_icoPan:_icoAct;_bh.classList.toggle('open',isP);_bh.title=isP?'Pan mode: drag anywhere to move map safely (H to switch)':'Interact mode: click crops, chests & mosslings (H to switch)';if(typeof cv!=='undefined'&&cv)cv.style.cursor=isP?'grab':''};
 _syncH();
 _bh.onclick=()=>{if(typeof handMode==='undefined')return;handMode=handMode==='pan'?'interact':'pan';if(handMode==='pan'&&typeof toolMode!=='undefined'&&toolMode!=='play'){toolMode='play';if(typeof _rwSyncCats==='function')_rwSyncCats();if($('build-pop'))$('build-pop').classList.remove('open');if($('btn-build'))$('btn-build').classList.remove('open')}_syncH()};
 addEventListener('keydown',e=>{if(e.target&&/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;if(e.key==='h'||e.key==='H'){_bh.click()}});
}
if($('btn-notes'))$('btn-notes').onclick=()=>{_dn.open=!_dn.open;_dnSyncOpen();_dnSave(true);};
 if($('dn-hide'))$('dn-hide').onclick=()=>{_dn.open=false;_dnSyncOpen();_dnSave(true);};
 if($('dn-form'))$('dn-form').onsubmit=e=>{
  e.preventDefault();
  const inp=$('dn-input');if(!inp)return;
  const v=inp.value.trim();if(!v)return;
  _dn.items.unshift({id:String(Date.now())+Math.random().toString(36).slice(2,5),text:v,done:false});
  inp.value='';_dnSave(true);_dnRender();
 };
 if($('dn-pad'))$('dn-pad').oninput=e=>{_dn.pad=e.target.value;_dnSave(false);};
}
_dnInit();

/* ---------- v146: RimWorld-style Architect bar categories & description ---------- */
let _rwCat='all';
function _rwSyncCats(){
 document.querySelectorAll('.rw-tab').forEach(b=>b.classList.toggle('on',b.dataset.bcat===_rwCat));
 document.querySelectorAll('#build-pop .rw-tile[data-cat]').forEach(t=>{
  const cat=t.dataset.cat;
  const hide=_rwCat!=='all'&&cat!=='all'&&cat!==_rwCat;
  t.classList.toggle('cat-hide',hide);
 });
 document.querySelectorAll('#build-pop .rw-sep[data-sep]').forEach(s=>s.classList.toggle('cat-hide',_rwCat!=='all'));
}
document.querySelectorAll('.rw-tab').forEach(b=>b.onclick=()=>{_rwCat=b.dataset.bcat;_rwSyncCats();});
(function(){
 const desc=$('rw-desc');
 if(!desc)return;
 const def='Pick a tool to shape your farm';
 document.querySelectorAll('#build-pop .rw-tile').forEach(t=>{
  t.addEventListener('pointerenter',()=>{if(t.title)desc.textContent=t.title;});
  t.addEventListener('pointerleave',()=>{
   const act=document.querySelector('#build-pop .rw-tile.on');
   desc.textContent=(act&&act.title)?act.title:def;
  });
 });
})();
