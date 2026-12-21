/* helpers */
const plotPt=p=>({x:p.x*T+T/2,y:p.y*T+T-6});
const NAMES=['Daisy','Fern','Basil','Poppy','Clover','Willow','Juniper','Ivy','Rowan','Sage','Hazel','Briar'];
const hLvl=h=>1+(h.spd||0)+(h.cap||0);
const MAX_ROLE_LV=10;
const roleLv=(job,k)=>Math.min(MAX_ROLE_LV,(S.roleUp&&S.roleUp[job]&&S.roleUp[job][k])||0);
const hSpeed=()=>72;
const hCap=()=>10;
const hWork=()=>1;
const roleSpdCost=job=>Math.round(120*Math.pow(1.65,roleLv(job,'spd')));
const roleCapCost=job=>Math.round(150*Math.pow(1.70,roleLv(job,'cap')));
const hSpdCost=h=>roleSpdCost(h.job);
const hCapCost=h=>roleCapCost(h.job);
const STORE={x:CX*T+32,y:TOP_Y*T+50,tx:CX,ty:TOP_Y},STAND={x:CX*T+32,y:TOP_Y*T+70};
function spawnHelper(job,paid){
 const hx=[[14+SX,7+SY],[18+SX,7+SY],[14+SX,9+SY],[18+SX,9+SY]][S.hired%4];S.hired++;
 S.helpers.push({name:NAMES[(S.hired-1)%NAMES.length],on:true,job,paid:paid??0,spd:0,cap:0,x:hx[0]*T+T/2,y:hx[1]*T+T/2,state:'idle',dir:'S',anim:0,tgt:null,wp:0,t:0});
}
const ccNorm=cc=>!cc?[]:(Array.isArray(cc)?cc.filter(e=>e&&e.crop&&e.n>0):(cc.crop&&cc.n>0?[cc]:[]));
const ccTotal=cc=>ccNorm(cc).reduce((s,e)=>s+e.n,0);
const ccFirst=cc=>ccNorm(cc)[0]||null;
function ccAdd(h,crop,n){
 if(!crop||n<=0)return;
 const arr=ccNorm(h.cc).map(e=>({crop:e.crop,n:e.n}));
 const ex=arr.find(e=>e.crop===crop);
 if(ex)ex.n+=n;else arr.push({crop,n});
 h.cc=arr.length?arr:null;
}
function ccPopCrop(h,crop){
 const arr=ccNorm(h.cc);
 let taken=0;const keep=[];
 for(const e of arr){if(e.crop===crop)taken+=e.n;else keep.push(e);}
 h.cc=keep.length?keep:null;
 return taken;
}
const dist=(x,y,q)=>Math.hypot(q.x-x,q.y-y);
const dist2=(x,y,q)=>{const dx=q.x-x,dy=q.y-y;return dx*dx+dy*dy};
function nearestPlot(h,l){let b=null,bd=1e18;for(let i=0;i<l.length;i++){const p=l[i],dx=p.x*T+T/2-h.x,dy=p.y*T+T-6-h.y,d=dx*dx+dy*dy;if(d<bd){bd=d;b=p}}return b}
function nearestOpenCart(h){let b=null,bd=1e18;for(const c of activeCarts()){if(c.state==='idle'&&cartLoadCount(c)<c.cap){const d=dist2(h.x,h.y,cartStandOf(c));if(d<bd){bd=d;b=c}}}return b}
function pickSeed(requireChest,shoreOnly){
 const match=c=>!CROPS[c].isTree&&(shoreOnly===undefined?true:(shoreOnly?!!CROPS[c].shore:!CROPS[c].shore));
 const st=Object.keys(CROPS).filter(c=>match(c)&&(S.seeds[c]||0)>0&&(!requireChest||chestFor(c)));
 if(st.length)return st[Math.floor(Math.random()*st.length)];
 const auto=S.chests.filter(ch=>ch.crop&&match(ch.crop)&&ch.autobuy&&S.coins>=CROPS[ch.crop].seed).map(ch=>ch.crop);
 if(auto.length)return auto[Math.floor(Math.random()*auto.length)];
 return null;
}
function findShoreSpots(){
 const out=[];
 for(const k in (S.sand||{})){
  const [tx,ty]=k.split(',').map(Number);
  if(isShoreSand(tx,ty)&&!PM.has(k)&&!S.fences[k]&&!benchAt(tx,ty)&&!treeAt(tx,ty)&&!chestAt(tx,ty))out.push({x:tx,y:ty});
 }
 return out;
}

function treeThink(h){
 const job=h.job,cc=h.cc,cs=h.cs;
 const canHarvest=job==='harvester',canPlant=job==='planter';
 const chestStand=ch=>({x:ch.x*T+32,y:ch.y*T+70});
 if(canHarvest){
  const nearDrop=(list)=>{let b=null,bd=1e9;for(const d of list){const dd=dist(h.x,h.y,d);if(dd<bd){bd=dd;b=d}}return b};
  const fruitDrops=ITEM_DROPS.filter(d=>!d.claim&&!d.auto&&CROPS[d.crop]?.isTree&&chestFor(d.crop));
  const tot=ccTotal(cc),cf=ccFirst(cc);
  if(tot>0){
   if(tot<hCap(h)&&fruitDrops.length){const dr=nearDrop(fruitDrops);dr.claim=h;return {t:'pickup',drop:dr,pt:{x:dr.x,y:dr.y+6},d:.18}}
   const moreTr=S.trees.filter(tr=>unlocked(tr.x,tr.y)&&!tr.claim&&!tr.empty&&chestFor(tr.type)&&tr.p>=1);
   if(tot<hCap(h)&&moreTr.length){const tr=moreTr.reduce((a,b)=>dist(h.x,h.y,{x:a.x*T+32,y:a.y*T+64})<dist(h.x,h.y,{x:b.x*T+32,y:b.y*T+64})?a:b);tr.claim=h;return {t:'harvest_tree',tree:tr,pt:{x:tr.x*T+32,y:tr.y*T+66},d:.6}}
   const ch=chestFor(cf.crop);
   if(!ch){S.missingChest=cf.crop;return null}
   return {t:'deliver',chest:ch,crop:cf.crop,pt:chestStand(ch),d:.4};
  }else{
   if(fruitDrops.length){const dr=nearDrop(fruitDrops);dr.claim=h;return {t:'pickup',drop:dr,pt:{x:dr.x,y:dr.y+6},d:.18}}
   const readyTrees=S.trees.filter(tr=>unlocked(tr.x,tr.y)&&!tr.claim&&!tr.empty&&tr.p>=1);
   const treesWithChest=readyTrees.filter(tr=>chestFor(tr.type));
   if(treesWithChest.length){const tr=treesWithChest.reduce((a,b)=>dist(h.x,h.y,{x:a.x*T+32,y:a.y*T+64})<dist(h.x,h.y,{x:b.x*T+32,y:b.y*T+64})?a:b);tr.claim=h;return {t:'harvest_tree',tree:tr,pt:{x:tr.x*T+32,y:tr.y*T+66},d:.6}}
   if(readyTrees.length)S.missingChest=readyTrees[0].type;
  }
  return null;
 }
 if(canPlant){
  const tiles=freeOrchardGrassTiles();
  if(tiles.length){
   const zTiles=tiles.filter(tl=>{const z=zoneOf(tl.x,tl.y);return z&&treeUnlocked(z)&&((S.seeds[z]||0)>0||(S.chests.some(ch=>ch.crop===z&&ch.autobuy)&&S.coins>=CROPS[z].seed))});
   if(zTiles.length){
    const tl=zTiles[Math.floor(Math.random()*zTiles.length)],z=zoneOf(tl.x,tl.y);
    return {t:'replant_tree',tx:tl.x,ty:tl.y,crop:z,pt:{x:tl.x*T+32,y:tl.y*T+66},d:.45};
   }
  }
  return null;
 }
 
 return null;
}
function farmerThink(h){
 const t=farmerThinkCore(h);
 if(t)return t;
 return treeThink(h);
}
function farmerThinkCore(h){
 const job=h.job,P=plots.filter(p=>isOn(p)&&!p.claim),cc=h.cc,cs=h.cs;
 const canHarvest=job==='harvester';
 const canOrchard=job==='orchard';
 const canShore=job==='shore';
 const canWater=job==='waterer';
 const canPlant=job==='planter';

 const chestStand=ch=>({x:ch.x*T+32,y:ch.y*T+70});
 if(canOrchard){
  const nearDrop=(list)=>{let b=null,bd=1e9;for(const d of list){const dd=dist(h.x,h.y,d);if(dd<bd){bd=dd;b=d}}return b};
  const fruitDrops=ITEM_DROPS.filter(d=>!d.claim&&!d.auto&&CROPS[d.crop]?.isTree&&chestFor(d.crop));
  const tot=ccTotal(cc),cf=ccFirst(cc);
  if(tot>0){
   if(tot<hCap(h)&&fruitDrops.length){const dr=nearDrop(fruitDrops);dr.claim=h;return {t:'pickup',drop:dr,pt:{x:dr.x,y:dr.y+6},d:.18}}
   const moreTr=S.trees.filter(tr=>unlocked(tr.x,tr.y)&&!tr.claim&&chestFor(tr.type)&&tr.p>=1);
   if(tot<hCap(h)&&moreTr.length){const tr=moreTr.reduce((a,b)=>dist(h.x,h.y,{x:a.x*T+32,y:a.y*T+64})<dist(h.x,h.y,{x:b.x*T+32,y:b.y*T+64})?a:b);tr.claim=h;return {t:'harvest_tree',tree:tr,pt:{x:tr.x*T+32,y:tr.y*T+66},d:.8}}
   const ch=chestFor(cf.crop);
   if(!ch){S.missingChest=cf.crop;return null}
   return {t:'deliver',chest:ch,crop:cf.crop,pt:chestStand(ch),d:.4};
  }else{
   if(fruitDrops.length){const dr=nearDrop(fruitDrops);dr.claim=h;return {t:'pickup',drop:dr,pt:{x:dr.x,y:dr.y+6},d:.18}}
   const readyTrees=S.trees.filter(tr=>unlocked(tr.x,tr.y)&&!tr.claim&&tr.p>=1);
   const treesWithChest=readyTrees.filter(tr=>chestFor(tr.type));
   if(treesWithChest.length){const tr=treesWithChest.reduce((a,b)=>dist(h.x,h.y,{x:a.x*T+32,y:a.y*T+64})<dist(h.x,h.y,{x:b.x*T+32,y:b.y*T+64})?a:b);tr.claim=h;return {t:'harvest_tree',tree:tr,pt:{x:tr.x*T+32,y:tr.y*T+66},d:.8}}
   if(readyTrees.length)S.missingChest=readyTrees[0].type;
   const tendTrees=S.trees.filter(tr=>unlocked(tr.x,tr.y)&&!tr.claim&&tr.p<1&&(!tr._tendCd||NOW>=tr._tendCd));
   if(tendTrees.length){const tr=tendTrees.reduce((a,b)=>dist(h.x,h.y,{x:a.x*T+32,y:a.y*T+64})<dist(h.x,h.y,{x:b.x*T+32,y:b.y*T+64})?a:b);tr.claim=h;return {t:'tend_tree',tree:tr,pt:{x:tr.x*T+32,y:tr.y*T+66},d:.55}}
  }
 }
 if(canShore){
  const nearDrop=(list)=>{let b=null,bd=1e9;for(const d of list){const dd=dist(h.x,h.y,d);if(dd<bd){bd=dd;b=d}}return b};
  const shoreDrops=ITEM_DROPS.filter(d=>!d.claim&&!d.auto&&CROPS[d.crop]?.shore&&chestFor(d.crop));
  const tot=ccTotal(cc),cf=ccFirst(cc);
  if(tot>0){
   if(tot<hCap(h)&&shoreDrops.length){const dr=nearDrop(shoreDrops);dr.claim=h;return {t:'pickup',drop:dr,pt:{x:dr.x,y:dr.y+6},d:.18}}
   const more=P.filter(p=>p.shore&&p.crop&&chestFor(p.crop)&&p.p>=1);
   if(tot<hCap(h)&&more.length){const p=nearestPlot(h,more);return {t:'harvest',p,pt:plotPt(p),d:.55}}
   const ch=chestFor(cf.crop);
   if(!ch){S.missingChest=cf.crop;return null}
   return {t:'deliver',chest:ch,crop:cf.crop,pt:chestStand(ch),d:.4};
  }
  if(shoreDrops.length){const dr=nearDrop(shoreDrops);dr.claim=h;return {t:'pickup',drop:dr,pt:{x:dr.x,y:dr.y+6},d:.18}}
  const shoreReady=P.filter(p=>p.shore&&p.crop&&p.p>=1);
  const shoreWithChest=shoreReady.filter(p=>chestFor(p.crop));
  if(shoreWithChest.length){const p=nearestPlot(h,shoreWithChest);return {t:'harvest',p,pt:plotPt(p),d:.55}}
  if(shoreReady.length)S.missingChest=shoreReady[0].crop;
  const shoreSpots=findShoreSpots();
  if(cs&&cs.n>0&&CROPS[cs.crop]?.shore){
   if(shoreSpots.length){const p=nearestPlot(h,shoreSpots);return {t:'plant',shore:true,tx:p.x,ty:p.y,pt:plotPt(p),d:.5}}
   const rch=chestFor(cs.crop);
   if(!rch){S.missingChest=cs.crop;return null}
   return {t:'return_seeds',chest:rch,crop:cs.crop,pt:chestStand(rch),d:.4};
  }
  if(!cs&&shoreSpots.length){
   const ssc=pickSeed(true,true);
   if(ssc){const fch=chestFor(ssc);return {t:'fetch',crop:ssc,chest:fch,pt:chestStand(fch),d:.6,need:shoreSpots.length}}
   const anySS=pickSeed(false,true);
   if(anySS&&!chestFor(anySS))S.missingChest=anySS;
  }
  const tendShore=P.filter(p=>p.shore&&p.crop&&p.p<1&&(!p._tendCd||NOW>=p._tendCd));
  if(tendShore.length){const p=nearestPlot(h,tendShore);return {t:'tend_shore',p,pt:plotPt(p),d:.65}}
 }
 if(canHarvest){
  const nearDrop=(list)=>{let b=null,bd=1e9;for(const d of list){const dd=dist(h.x,h.y,d);if(dd<bd){bd=dd;b=d}}return b};
  const freeDrops=ITEM_DROPS.filter(d=>!d.claim&&!d.auto&&!CROPS[d.crop]?.isTree&&!CROPS[d.crop]?.shore&&chestFor(d.crop));
  const tot=ccTotal(cc),cf=ccFirst(cc);
  if(tot>0){
   if(tot<hCap(h)&&freeDrops.length){const dr=nearDrop(freeDrops);dr.claim=h;return {t:'pickup',drop:dr,pt:{x:dr.x,y:dr.y+6},d:.18}}
   const more=P.filter(p=>p.till&&!p.shore&&p.crop&&chestFor(p.crop)&&p.p>=1);
   if(tot<hCap(h)&&more.length){const p=nearestPlot(h,more);return {t:'harvest',p,pt:plotPt(p),d:.55}}
   const ch=chestFor(cf.crop);
   if(!ch){S.missingChest=cf.crop;return null}
   return {t:'deliver',chest:ch,crop:cf.crop,pt:chestStand(ch),d:.4};
  }else{
   if(freeDrops.length){const dr=nearDrop(freeDrops);dr.claim=h;return {t:'pickup',drop:dr,pt:{x:dr.x,y:dr.y+6},d:.18}}
   const allReady=P.filter(p=>p.till&&!p.shore&&p.crop&&p.p>=1);
   const withChest=allReady.filter(p=>chestFor(p.crop));
   if(withChest.length){const p=nearestPlot(h,withChest);return {t:'harvest',p,pt:plotPt(p),d:.55}}
   if(allReady.length)S.missingChest=allReady[0].crop;
  }
 }
 if(canWater){
  const dry=P.filter(p=>p.till&&!p.shore&&p.crop&&p.p<1&&!p.wet);
  if(dry.length){
   const wLeft=(typeof h.water==='number')?h.water:10;
   if(wLeft<=0&&typeof nearestWaterSource==='function'){
    const src=nearestWaterSource(h.x,h.y);
    if(src)return {t:'refill',pt:src,d:.45};
   }
   const p=nearestPlot(h,dry);return {t:'water',p,pt:plotPt(p),d:.55};
  }
 }
 if(canPlant){
  const empty=P.filter(p=>p.till&&!p.shore&&!p.crop);
  const canGrow=c=>c&&!CROPS[c].isTree&&!CROPS[c].shore&&chestFor(c)&&((S.seeds[c]||0)>0||S.chests.some(ch=>ch.crop===c&&ch.autobuy&&S.coins>=CROPS[c].seed));
  if(cs&&cs.n>0&&!CROPS[cs.crop]?.shore){
   const zMatch=empty.filter(p=>zoneOf(p.x,p.y)===cs.crop);
   if(zMatch.length){const p=nearestPlot(h,zMatch);return {t:'plant',p,pt:plotPt(p),d:.4}}
   const unzoned=empty.filter(p=>!zoneOf(p.x,p.y));
   if(unzoned.length){const p=nearestPlot(h,unzoned);return {t:'plant',p,pt:plotPt(p),d:.4}}
   const rch=chestFor(cs.crop);
   if(!rch){S.missingChest=cs.crop;return null}
   return {t:'return_seeds',chest:rch,crop:cs.crop,pt:chestStand(rch),d:.4};
  }
  if(job==='planter'&&!cs){
   if(empty.length){
    const zMap=new Map();
    for(const p of empty){const z=zoneOf(p.x,p.y);if(z)zMap.set(z,(zMap.get(z)||0)+1)}
    const zReady=[...zMap.keys()].filter(canGrow);
    if(zReady.length){
     const zc=zReady[Math.floor(Math.random()*zReady.length)];
     const fch=chestFor(zc);
     return {t:'fetch',crop:zc,chest:fch,pt:chestStand(fch),d:.45,need:zMap.get(zc)};
    }
    const unzoned=empty.filter(p=>!zoneOf(p.x,p.y));
    if(unzoned.length){
     const sc=pickSeed(true,false);
     if(sc){const fch=chestFor(sc);return {t:'fetch',crop:sc,chest:fch,pt:chestStand(fch),d:.45,need:unzoned.length}}
     const anyS=pickSeed(false,false);
     if(anyS&&!chestFor(anyS))S.missingChest=anyS;
     else if(!anyS&&checkSafetyNet()){const rc=pickSeed(true,false);if(rc){const fch=chestFor(rc);return {t:'fetch',crop:rc,chest:fch,pt:chestStand(fch),d:.6,need:unzoned.length}}}
    }
   }
  }
 }
 if(job==='hauler'){
  const c=nearestOpenCart(h),tot=ccTotal(cc);
  if(tot>0&&c)return {t:'to_cart_drop',cart:c,pt:cartStandOf(c),d:.28};
  if(c&&tot===0){
   const autos=S.chests.filter(ch=>visChest(ch)&&ch.crop&&ch.autosell&&(S.b[ch.crop]||0)>0);
   if(autos.length){
    let b=null,bestScore=-1e9;
    for(const ch of autos){
     const diff=(h._lastHaulCrop&&ch.crop!==h._lastHaulCrop)?1:0;
     const amt=S.b[ch.crop]||0;
     const d=dist(h.x,h.y,chestStand(ch));
     const score=diff*10000+amt*10-d*.01;
     if(score>bestScore){bestScore=score;b=ch}
    }
    return {t:'to_cart_pick',chest:b,crop:b.crop,cart:c,pt:chestStand(b),d:.28};
   }
  }
  return null;
 }
 return null;
}
function checkSafetyNet(){
 if(S.coins>=CROPS.wheat.seed)return false;
 if(Object.values(S.seeds).some(n=>n>0))return false;
 if(Object.values(S.b).some(n=>n>0))return false;
 if(ITEM_DROPS.length)return false;
 if(plots.some(p=>isOn(p)&&p.crop))return false;
 if(S.helpers.some(h=>ccTotal(h.cc)>0||(h.cs&&h.cs.n>0)))return false;
 S.seeds.wheat=(S.seeds.wheat||0)+2;
 pop(STORE.x,STORE.y+40,'Gift: +2 Wheat seeds!','#7dd38a');
 saveGame();
 return true;
}
const LBL={plant:['Going to plant','Planting'],water:['Going to water','Watering'],harvest:['Going to harvest','Harvesting'],harvest_tree:['Going to tree','Picking fruit'],tend_tree:['Going to tend','Tending tree'],replant_tree:['Going to replant','Replanting tree'],refill:['Going to the pond','Refilling'],tend_shore:['Going to mist','Misting crop'],pickup:['Picking up crop','Grabbing crop'],deliver:['Heading to storage','Dropping off'],fetch:['Going for seeds','Taking seeds'],return_seeds:['Returning seeds','Storing seeds'],to_cart_pick:['Heading to chest','Loading bundle'],to_cart_drop:['Hauling to cart','Loading cart']};
function validTask(tk){
 if(tk.t==='to_cart_pick')return !!(tk.chest&&S.chests.includes(tk.chest)&&tk.chest.crop===tk.crop&&tk.chest.autosell&&(S.b[tk.crop]||0)>0&&tk.cart&&tk.cart.state==='idle'&&cartLoadCount(tk.cart)<tk.cart.cap);
 if(tk.t==='to_cart_drop')return !!(tk.cart&&tk.cart.state==='idle'&&cartLoadCount(tk.cart)<tk.cart.cap);
 if(tk.t==='fetch'||tk.t==='return_seeds')return !!(tk.chest&&S.chests.includes(tk.chest)&&(!tk.crop||tk.chest.crop===tk.crop));
 if(tk.t==='deliver')return !!(tk.chest&&S.chests.includes(tk.chest));
 if(tk.t==='pickup')return !!(tk.drop&&ITEM_DROPS.includes(tk.drop));
 if(tk.t==='harvest_tree')return !!(tk.tree&&S.trees.includes(tk.tree)&&!tk.tree.empty&&tk.tree.p>=1);
 if(tk.t==='replant_tree')return !!(typeof tk.tx==='number'&&unlocked(tk.tx,tk.ty)&&!treeAt(tk.tx,tk.ty)&&!chestAt(tk.tx,tk.ty)&&!benchAt(tk.tx,tk.ty)&&!S.fences[tk.tx+','+tk.ty]&&!S.paths[tk.tx+','+tk.ty]&&!waterAt(tk.tx,tk.ty));
 if(tk.t==='tend_tree')return !!(tk.tree&&S.trees.includes(tk.tree)&&tk.tree.p<1);
 if(tk.t==='tend_shore')return !!(tk.p&&PM.has(tk.p.x+','+tk.p.y)&&tk.p.crop&&tk.p.p<1);
 if(tk.t==='plant'&&tk.shore)return !PM.has(tk.tx+','+tk.ty)&&isShoreSand(tk.tx,tk.ty);
 const p=tk.p;if(!p)return true;if(!PM.has(p.x+','+p.y))return false;
 return tk.t==='plant'?p.till&&!p.crop:tk.t==='water'?p.crop&&p.p<1&&!p.wet:p.crop&&p.p>=1
}
function finishTask(h,tk){
 const p=tk.p;
 if(tk.t==='plant'){
  if(tk.shore){
   if(typeof SND!=='undefined')SND.plant();shock(tk.tx*T+T/2,tk.ty*T+T/2,44,.5);
   const sp={x:tk.tx,y:tk.ty,g:'shore',till:false,shore:true,crop:h.cs.crop,p:0,wet:true,claim:null};
   plots.push(sp);PM.set(tk.tx+','+tk.ty,sp);
   if(--h.cs.n<=0)h.cs=null;
  }else{if(typeof SND!=='undefined')SND.plant();shock(p.x*T+T/2,p.y*T+T/2,44,.5);p.crop=h.cs.crop;p.p=0;p.wet=false;p.v=null;if(--h.cs.n<=0)h.cs=null}
 }
 else if(tk.t==='refill'){h.water=10;if(typeof SND!=='undefined')SND.water();shock(h.x,h.y+6,46,.55);burst(h.x,h.y-8,'#63b3ed',8,46,34);pop(h.x,h.y-30,'+10 water','#63b3ed')}
 else if(tk.t==='water'){h.water=Math.max(0,((typeof h.water==='number')?h.water:10)-1);p.wet=true;if(typeof SND!=='undefined')SND.water();shock(p.x*T+T/2,p.y*T+T/2,50,.6);burst(p.x*T+T/2,p.y*T+26,'#63b3ed',7,40,30)}
 else if(tk.t==='harvest'){
  const c=p.crop,s=rollSeeds();
  S.seeds[c]+=s;
  if(typeof SND!=='undefined')SND.harvest();
  if(s>0)pop(p.x*T+T/2,p.y*T+20,'+'+s+(s===1?' seed':' seeds'),'#e8c56b');
  shock(p.x*T+T/2,p.y*T+T/2,56,1.2);burst(p.x*T+T/2,p.y*T+32,'#7dd38a',6,60,55);burst(p.x*T+T/2,p.y*T+40,'#a57d4d',5,48,40);
  const qty=rollYield();
  for(let i=0;i<qty;i++)spawnDrop(c,p.x*T+T/2,p.y*T+T/2+8,false);
  if(p.shore){PM.delete(p.x+','+p.y);const idx=plots.indexOf(p);if(idx>=0)plots.splice(idx,1);}else{p.crop=null;p.p=0;p.wet=false;p.v=null;}
 }
 else if(tk.t==='tend_tree'&&tk.tree){
  const tr=tk.tree;
  tr.p=Math.min(1,tr.p+0.12);tr._tendCd=NOW+22;tr._b=.25;tr.claim=null;
  burst(tr.x*T+32,tr.y*T+16,'#7dd38a',5,46,36);
  pop(tr.x*T+32,tr.y*T-2,'+12%','#7dd38a');
  if(typeof SND!=='undefined')SND.plant();
 }
 else if(tk.t==='tend_shore'&&p){
  p.p=Math.min(1,p.p+0.12);p._tendCd=NOW+18;
  burst(p.x*T+T/2,p.y*T+28,'#63b3ed',6,38,28);
  pop(p.x*T+T/2,p.y*T+18,'+12%','#63b3ed');
  if(typeof SND!=='undefined')SND.water();
 }
 else if(tk.t==='harvest_tree'&&tk.tree){
  const tr=tk.tree,c=tr.type;
  const qty=2+Math.floor(Math.random()*2);
  const sap=1+Math.floor(Math.random()*2);
  S.seeds[c]=(S.seeds[c]||0)+sap;
  for(let i=0;i<qty;i++)spawnDrop(c,tr.x*T+32,tr.y*T+T/2+6,false);
  if(typeof SND!=='undefined')SND.harvest();
  burst(tr.x*T+32,tr.y*T+12,'#7dd38a',6,55,48);
  pop(tr.x*T+32,tr.y*T-2,'+'+sap+(sap===1?' sapling':' saplings'),'#e8c56b');
  tr.claim=null;const _ti=S.trees.indexOf(tr);if(_ti>=0)S.trees.splice(_ti,1);
 }
 else if(tk.t==='replant_tree'&&typeof tk.tx==='number'){
  const c=(tk.crop&&(S.seeds[tk.crop]||0)>0)?tk.crop:(pickSapling(true)||pickSapling(false));
  if(c&&!treeAt(tk.tx,tk.ty)){
   S.seeds[c]=Math.max(0,(S.seeds[c]||0)-1);
   S.trees.push({x:tk.tx,y:tk.ty,type:c,p:0,claim:null,_b:.35});
   if(typeof SND!=='undefined')SND.plant();
   burst(tk.tx*T+32,tk.ty*T+T-14,'#7dd38a',5,40,32);
  }
 }
 else if(tk.t==='pickup'&&tk.drop){
  const idx=ITEM_DROPS.indexOf(tk.drop);
  if(idx>=0){
   const c=tk.drop.crop;
   ITEM_DROPS.splice(idx,1);
   ccAdd(h,c,1);
   burst(tk.drop.x,tk.drop.y-8,'#ffe27a',4,32,26);
   if(typeof SND!=='undefined')SND.plant();
  }
 }
 else if(tk.t==='deliver'&&ccTotal(h.cc)>0){
  const cf=tk.crop||ccFirst(h.cc)?.crop;
  const ch=tk.chest||chestFor(cf);
  if(!ch||!ch.crop){S.missingChest=cf;return}
  const amt=ccPopCrop(h,ch.crop);
  if(amt>0){
   S.b[ch.crop]+=amt;S.h[ch.crop]+=amt;
   const cx=ch.x*T+32,cy=ch.y*T+50;
   pop(cx,cy-30,'+'+amt+' '+CROPS[ch.crop].n,'#7dd38a');
   ch._b=.4;burst(cx,cy-22,'#ffe27a',10,75,65);
  }
 }
 else if(tk.t==='fetch'){
  const c=tk.crop&&chestFor(tk.crop)?tk.crop:pickSeed(true,h.job==='shore');
  if(c){
   const ch=chestFor(c);
   const n=Math.min(hCap(h),Math.max(1,tk.need||hCap(h)));
   let have=Math.min(n,S.seeds[c]);
   S.seeds[c]-=have;
   while(have<n&&ch&&ch.autobuy&&S.coins>=CROPS[c].seed){S.coins-=CROPS[c].seed;have++}
   if(have>0){h.cs={crop:c,n:have};const fcx=(ch?ch.x:STORE.tx)*T+32,fcy=(ch?ch.y:STORE.ty)*T+50;pop(fcx,fcy-30,'Seeds ×'+have,'#e8c56b')}
  }
 }
 else if(tk.t==='return_seeds'&&h.cs&&h.cs.n>0){
  const ch=tk.chest||chestFor(h.cs.crop);
  if(!ch||!ch.crop){S.missingChest=h.cs.crop;return}
  const n=h.cs.n,c=h.cs.crop;
  S.seeds[c]=(S.seeds[c]||0)+n;
  h.cs=null;
  const cx=ch.x*T+32,cy=ch.y*T+50;
  pop(cx,cy-30,'Returned ×'+n,'#e8c56b');
  ch._b=.35;burst(cx,cy-22,'#e8c56b',6,48,40);
  if(typeof SND!=='undefined')SND.plant();
 }
 else if(tk.t==='to_cart_pick'&&tk.chest&&tk.crop){
  const c=tk.cart||CART;
  const avail=S.b[tk.crop]||0,hRoom=Math.max(0,hCap(h)-ccTotal(h.cc)),cRoom=Math.max(0,c.cap-cartLoadCount(c)-ccTotal(h.cc));
  const take=Math.min(hRoom,avail,cRoom);
  if(take>0){
   S.b[tk.crop]-=take;
   ccAdd(h,tk.crop,take);
   h._lastHaulCrop=tk.crop;
   tk.chest._b=.3;
   if(typeof SND!=='undefined')SND.plant();
  }
 }
 else if(tk.t==='to_cart_drop'&&ccTotal(h.cc)>0){
  const c=tk.cart||CART;
  let room=Math.max(0,c.cap-cartLoadCount(c)),loaded=0;
  const keep=[];
  for(const e of ccNorm(h.cc)){
   if(room<=0){keep.push(e);continue;}
   const take=Math.min(e.n,room);
   if(take>0){addToCart(c,e.crop,take);room-=take;loaded+=take;}
   if(e.n-take>0)keep.push({crop:e.crop,n:e.n-take});
  }
  h.cc=keep.length?keep:null;
  if(loaded>0){
   pop(c.x,trackYOf(c)*T-24,'+'+loaded+' loaded','#ffe27a');
   burst(c.x,trackYOf(c)*T-8,'#ffe27a',6,45,35);
   if(typeof SND!=='undefined')SND.build();
  }
 }
}
function benchSeatOf(b){const cx=b.x*T+T/2,by=b.y*T+T-8;if(b.dir==='N')return{x:cx,y:by-14};if(b.dir==='E')return{x:cx+4,y:by-13};if(b.dir==='W')return{x:cx-4,y:by-13};return{x:cx,y:by-11}}
function findOpenBench(h){
 if(!S.benches||!S.benches.length)return null;
 let best=null,bd=1e9;
 for(const b of S.benches){
  if(!unlocked(b.x,b.y))continue;
  if(S.helpers.some(o=>o!==h&&o.bench===b))continue;
  const d=dist(h.x,h.y,benchSeatOf(b));
  if(d<bd){bd=d;best=b}
 }
 return best;
}
function pickWanderPt(h){
 const fr=rectOf(S.land);
 for(let i=0;i<8;i++){
  const x=(fr[0]+.6)*T+Math.random()*((fr[2]-fr[0]-.2)*T);
  const y=(fr[1]+1.2)*T+Math.random()*((fr[3]-fr[1]-.8)*T);
  if(dist(x,y,STORE)>56&&dist(x,y,h)>36)return {x,y};
 }
 return {x:STAND.x+(Math.random()-.5)*60,y:STAND.y+26+Math.random()*24};
}
function idleLabel(h){
 if(h.job==='hauler'){
  const ac=activeCarts();
  if(ac.every(c=>c.state==='out'))return 'Cart delivering…';
  if(ac.every(c=>c.state==='in'))return 'Cart returning…';
  if(ac.every(c=>c.state!=='idle'))return 'Carts busy…';
  if(h.cc)return 'Waiting for cart';
  if(!S.chests.some(ch=>ch.crop&&ch.autosell))return 'Set chest Auto-sell';
  return 'Waiting for crops';
 }
 if((h.job==='harvester'||h.job==='orchard'||h.job==='shore')&&ccFirst(h.cc)&&!chestFor(ccFirst(h.cc).crop))return 'Need '+CROPS[ccFirst(h.cc).crop].n+' chest!';
 if((h.job==='planter'||h.job==='shore')&&h.cs&&h.cs.n>0&&!chestFor(h.cs.crop))return 'Need '+CROPS[h.cs.crop].n+' chest!';
 if(h.job==='planter'&&!plots.some(p=>isOn(p)&&p.till&&!p.crop)&&Object.values(S.zones||{}).some(z=>CROPS[z]&&CROPS[z].isTree)){
  const openGrass=freeOrchardGrassTiles().length>0;
  if(openGrass&&!TREE_TYPES.some(c=>treeUnlocked(c)&&(S.seeds[c]||0)>0)&&!S.chests.some(ch=>ch.crop&&CROPS[ch.crop]?.isTree&&ch.autobuy))return 'Out of saplings';
  return openGrass?'Planting trees':'Orchard full';
 }
 if(h.job==='harvester'&&S.trees.length&&!plots.some(p=>isOn(p)&&p.crop&&p.p>=1)){
  return S.trees.some(tr=>unlocked(tr.x,tr.y)&&!tr.empty&&tr.p>=1)?'Need matching chest':'Waiting for fruit';
 }
 const emptyN=h.job==='planter'&&plots.some(p=>isOn(p)&&p.till&&!p.crop);
 if(emptyN&&!h.cs){
  const sWith=pickSeed(true),sAny=pickSeed(false);
  if(!sWith&&sAny)return 'Need '+CROPS[sAny].n+' chest!';
  if(!sAny)return 'Out of seeds';
 }
 return 'Wandering';
}
function bossMult(h,dt){
 if(!h.on)return 1;
 const now=performance.now()/1000,idle=(now-BOSS_LAST_MOVE)>=BOSS_IDLE_SEC;
 if(BOSS_ON&&typeof PTR!=='undefined'&&Math.hypot(PTR.x-h.x,PTR.y-h.y)<=BOSS_RADIUS){
  const was=(h._bossT||0)>0;
  h._bossT=BOSS_BOOST_SEC;
  if(!was&&(h.state==='move'||h.state==='work')){
   if(typeof pop==='function')pop(h.x,h.y-52,'!','#ffe27a');
   if(typeof burst==='function')burst(h.x,h.y-10,'#e8d9b8',3,26,20);
  }
 }
 if((h._bossT||0)>0){h._bossT=Math.max(0,h._bossT-dt);return 1.18;}
 return idle?0.88:1;
}
function stepHelper(h,dt){
 if(h.dropT>0)h.dropT=Math.max(0,h.dropT-dt);
 if(h.state==='held'){h.label='Wheee!';return}
 const bm=bossMult(h,dt);
 const startTask=tk=>{h.bench=null;h.wpt=null;h.task=tk;if(tk.p)tk.p.claim=h;h.state='move';h.label=LBL[tk.t][0];};
 if(h.state==='to_bench'){
  if(!h.bench||!S.benches.includes(h.bench)){h.bench=null;h.state='idle';return}
  if(h.on){h.t+=dt;if(h.t>=.15){h.t=0;const tk=farmerThink(h);if(tk){startTask(tk);return}}}
  const sp2=benchSeatOf(h.bench),dx=sp2.x-h.x,dy=sp2.y-h.y,d=Math.hypot(dx,dy);
  if(d<4){
   if(h.on){const tk=farmerThink(h);if(tk){startTask(tk);return}}
   h.x=sp2.x;h.y=sp2.y;h.dir=h.bench.dir||'S';h.state='sit';h.sitT=8+Math.random()*12;h.t=0;h.label='Resting on bench';return;
  }
  const sp=Math.round(hSpeed(h)*.6)*dt;h.x+=dx/d*Math.min(sp,d);h.y+=dy/d*Math.min(sp,d);h.anim+=dt*.8;
  h.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?'E':'W'):(dy>0?'S':'N');return;
 }
 if(h.state==='sit'){
  if(!h.bench||!S.benches.includes(h.bench)){h.bench=null;h.state='idle';return}
  const sp2=benchSeatOf(h.bench);h.x=sp2.x;h.y=sp2.y;h.dir=h.bench.dir||'S';
  if(!h.on){h.label='Resting on bench';return}
  h.t+=dt;
  if(h.t>=.15){h.t=0;const tk=farmerThink(h);if(tk){startTask(tk);return}}
  h.sitT=(h.sitT??8)-dt;
  if(h.sitT<=0){h.bench=null;h.state='idle';h.t=.15;h.wt=2+Math.random()*3;h.wpt=pickWanderPt(h)}
  return;
 }
 if(h.state==='idle'){
  if(!h.on){const b=findOpenBench(h);if(b){h.bench=b;h.wpt=null;h.state='to_bench';h.label='Going to rest';return}h.label='Resting';h.wpt=null;return}
  h.t+=dt;
  if(h.t>=.15){
   h.t=0;
   const tk=farmerThink(h);
   if(tk){startTask(tk);return}
   h.label=idleLabel(h);
  }
  if(h.wpt){
   const dx=h.wpt.x-h.x,dy=h.wpt.y-h.y,d=Math.hypot(dx,dy);
   if(d<4){h.wpt=null;h.wt=1.4+Math.random()*2.6;h.dir='S';return}
   const sp=Math.round(hSpeed(h)*.5)*dt;h.x+=dx/d*Math.min(sp,d);h.y+=dy/d*Math.min(sp,d);h.anim+=dt*.75;
   h.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?'E':'W'):(dy>0?'S':'N');
  }else{
   h.wt=(h.wt??(1+Math.random()*2))-dt;
   if(h.wt<=0){
    const tk=farmerThink(h);
    if(tk){startTask(tk);return}
    h.t=0;
    const b=findOpenBench(h);if(b&&Math.random()<.65){h.bench=b;h.state='to_bench';h.label='Going to rest';return}
    h.wpt=pickWanderPt(h);
   }
  }
  return;
 }
 const tk=h.task;
 if(h.state==='move'){
  if(!validTask(tk)){if(tk.p)tk.p.claim=null;if(tk.tree&&tk.tree.claim===h)tk.tree.claim=null;if(tk.drop&&tk.drop.claim===h)tk.drop.claim=null;h.task=null;h.state='idle';h.t=.15;return}
  if(tk.t==='pickup'&&tk.drop){tk.pt.x=tk.drop.x;tk.pt.y=tk.drop.y+6}
  const dx=tk.pt.x-h.x,dy=tk.pt.y-h.y,d=Math.hypot(dx,dy);
  if(d<3){h.state='work';h.wp=0;h.label=LBL[tk.t][1];return}
  const sp=hSpeed(h)*bm*dt;h.x+=dx/d*Math.min(sp,d);h.y+=dy/d*Math.min(sp,d);h.anim+=dt*bm;
  h.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?'E':'W'):(dy>0?'S':'N');return;
 }
 if(h.state==='work'){
  h.wp+=dt*hWork(h)*bm/tk.d;
  if(h.wp>=1){if(validTask(tk))finishTask(h,tk);if(tk.p)tk.p.claim=null;if(tk.tree&&tk.tree.claim===h)tk.tree.claim=null;if(tk.drop&&tk.drop.claim===h)tk.drop.claim=null;h.task=null;h.state='idle';h.dir='S';h.t=.15;h.wt=1.8+Math.random()*1.4}
 }
}
