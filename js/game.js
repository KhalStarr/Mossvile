
const SHOW_SHORE=false;
const visHelper=h=>{if(!SHOW_SHORE&&h.job==='shore')return false;if(h.job==='orchard')return false;if(S.map==='orchard'&&h.job==='waterer')return false;return true;};
const visCrop=c=>{if(!SHOW_SHORE&&c&&CROPS[c]?.shore)return false;if(S.map==='crop'&&c&&(CROPS[c]?.isTree||CROPS[c]?.flower))return false;if(S.map==='orchard'&&c&&!CROPS[c]?.isTree)return false;if(S.map==='flower'&&c&&!CROPS[c]?.flower)return false;return true;};
const visChest=ch=>!(ch&&ch.crop&&!visCrop(ch.crop));
const visTree=()=>S.map==='orchard';
const T=64,W=34,H=28,cv=document.getElementById('c'),g=cv.getContext('2d');let VW=12,VX=0;
var GAME_READY=false;
const CAM={x:0,y:0,z:1,tx:0,ty:0,tz:1,follow:false},MINZ=.35,MAXZ=2.2;
function setView(){const port=innerWidth<600||innerWidth<innerHeight*.9,vw=port?7:12;if(vw!==VW||!cv.dataset.set){VW=vw;VX=0;cv.width=VW*T;cv.dataset.set=1;if(GAME_READY)frameFarm(true)}g.imageSmoothingEnabled=false}
setView();
const CROPS={
 wheat:{n:'Wheat',t:14,seed:2,sell:4,u:0},
 carrot:{n:'Carrot',t:24,seed:6,sell:10,u:75},
 tomato:{n:'Tomato',t:38,seed:12,sell:19,u:250},
 potato:{n:'Potato',t:56,seed:22,sell:32,u:700},
 corn:{n:'Corn',t:80,seed:36,sell:52,u:1800},
 onion:{n:'Onion',t:108,seed:55,sell:76,u:4200},
 beetroot:{n:'Beetroot',t:140,seed:80,sell:108,u:9000},
 cucumber:{n:'Cucumber',t:180,seed:115,sell:152,u:18500},
 greenbean:{n:'Green Beans',t:205,seed:160,sell:225,u:35000},
 cabbage:{n:'Cabbage',t:245,seed:220,sell:315,u:65000},
 sweetpotato:{n:'Sweet Potato',t:290,seed:300,sell:445,u:115000},
 pumpkin:{n:'Pumpkin',t:340,seed:420,sell:640,u:200000},
 apple:{n:'Apple',t:20,seed:2,sell:6,u:0,treeCost:100,isTree:true},
 orange:{n:'Orange',t:32,seed:6,sell:12,u:0,treeCost:250,isTree:true},
 lemon:{n:'Lemon',t:46,seed:12,sell:21,u:0,treeCost:700,isTree:true},
 peach:{n:'Peach',t:64,seed:22,sell:35,u:0,treeCost:1800,isTree:true},
 cherry:{n:'Cherry',t:86,seed:36,sell:56,u:0,treeCost:4200,isTree:true},
 pear:{n:'Pear',t:112,seed:55,sell:84,u:0,treeCost:9000,isTree:true},
 plum:{n:'Plum',t:142,seed:80,sell:122,u:0,treeCost:18500,isTree:true},
 lime:{n:'Lime',t:176,seed:115,sell:175,u:0,treeCost:35000,isTree:true},
 fig:{n:'Fig',t:214,seed:160,sell:250,u:0,treeCost:65000,isTree:true},
 olive:{n:'Olive',t:256,seed:220,sell:355,u:0,treeCost:115000,isTree:true},
 pomegranate:{n:'Pomegranate',t:300,seed:300,sell:500,u:0,treeCost:200000,isTree:true},
 sugarcane:{n:'Sugar Cane',t:115,seed:460,sell:670,u:2200000,shore:true},
 mint:{n:'Mint',t:130,seed:630,sell:875,u:3200000,shore:true},
 cranberry:{n:'Cranberry',t:150,seed:845,sell:1135,u:4600000,shore:true},
 ginger:{n:'Ginger',t:170,seed:1120,sell:1470,u:6500000,shore:true},
 rhubarb:{n:'Rhubarb',t:195,seed:1480,sell:1915,u:9200000,shore:true},
 rose:{n:'Rose',t:14,seed:2,sell:4,u:0,flower:true},
 tulip:{n:'Tulip',t:24,seed:6,sell:10,u:75,flower:true},
 lily:{n:'Lily',t:38,seed:12,sell:19,u:250,flower:true},
 sunflower:{n:'Sunflower',t:56,seed:22,sell:32,u:700,flower:true},
 peony:{n:'Peony',t:80,seed:36,sell:52,u:1800,flower:true},
 daisy:{n:'Daisy',t:108,seed:55,sell:76,u:4200,flower:true},
 carnation:{n:'Carnation',t:140,seed:80,sell:108,u:9000,flower:true},
 marigold:{n:'Marigold',t:180,seed:115,sell:152,u:18500,flower:true},
 snapdragon:{n:'Snapdragon',t:205,seed:160,sell:225,u:35000,flower:true},
 gladiolus:{n:'Gladiolus',t:245,seed:220,sell:315,u:65000,flower:true},
 hibiscus:{n:'Hibiscus',t:290,seed:300,sell:445,u:115000,flower:true},
 poppy:{n:'Poppy',t:340,seed:420,sell:640,u:200000,flower:true}
};
const FLOWER_TYPES=['rose','tulip','lily','sunflower','peony','daisy','carnation','marigold','snapdragon','gladiolus','hibiscus','poppy'];
const FLOWER_UNLOCK_COST=200000;
const emptyCrops=()=>Object.fromEntries(Object.keys(CROPS).map(k=>[k,0]));
function fmtNum(n){
 n=Number(n)||0;const a=Math.abs(n),sg=n<0?'-':'';
 const trim=v=>v>=100?String(Math.round(v)):v.toFixed(v>=10?1:2).replace(/(\.\d*?)0+$/,'$1').replace(/\.$/,'');
 if(a>=1e9)return sg+trim(a/1e9)+'B';
 if(a>=1e6)return sg+trim(a/1e6)+'M';
 if(a>=1e3)return sg+trim(a/1e3)+'K';
 return String(Math.round(n));
}
// Locked chest sits at top center (16, 6); unlocked land grows left, right, and downward
const CX=16,TOP_Y=6;
const AREA_SIZES=[[8,7],[10,9],[12,11],[16,11],[20,11],[24,11]];
const LAND_COST=[350,1200,3500,9500,24000,55000];
const MAX_CARTS=10,CART_COSTS=[0,4000,12000,32000,75000,165000,350000,720000,1450000,2900000],CART_BONUS=1.25,CART_FULL_BONUS=1.15;
const MAX_CART_CAP_LV=10;
const cartCapEach=()=>25+(Math.min(MAX_CART_CAP_LV,S.cartCapLv||0)*15);
const cartCapCost=()=>Math.round(5000*Math.pow(1.58,S.cartCapLv||0));
const rectOf=i=>{const [w,h]=AREA_SIZES[Math.min(i,AREA_SIZES.length-1)],x0=CX-Math.floor(w/2);return [x0,TOP_Y,x0+w-1,TOP_Y+h-1]};
const inR=(x,y,r)=>x>=r[0]&&x<=r[2]&&y>=r[1]&&y<=r[3];
const unlocked=(x,y)=>inR(x,y,rectOf(S.land));
const LAND=AREA_SIZES.slice(1).map((s,k)=>({g:'L'+(k+1),name:'Expand to '+s[0]+'×'+s[1],dir:s[1]>AREA_SIZES[k][1]?'East, West & South':'East & West only',cost:LAND_COST[k],more:s[0]*s[1]-AREA_SIZES[k][0]*AREA_SIZES[k][1]}));
const isOn=p=>unlocked(p.x,p.y);
const cleared=()=>rectOf(S.land);
const inRect=(x,y,r)=>x>=r[0]&&x<=r[2]&&y>=r[1]&&y<=r[3];
const GOALS=[
 {txt:'Harvest 6 wheat',chk:s=>s.h.wheat>=6,prog:s=>[Math.min(s.h.wheat,6),6],un:'Carrot seeds',fx:()=>{}},
 {txt:'Harvest 8 carrots',chk:s=>s.h.carrot>=8,prog:s=>[Math.min(s.h.carrot,8),8],un:'Tomato seeds',fx:()=>{}},
 {txt:'Harvest 10 tomatoes',chk:s=>s.h.tomato>=10,prog:s=>[Math.min(s.h.tomato,10),10],un:'Potato seeds',fx:()=>{}},
 {txt:'Harvest 15 potatoes',chk:s=>s.h.potato>=15,prog:s=>[Math.min(s.h.potato,15),15],un:'Corn seeds',fx:()=>{}},
 {txt:'Harvest 20 corn',chk:s=>s.h.corn>=20,prog:s=>[Math.min(s.h.corn,20),20],un:'Onion seeds',fx:()=>{}},
 {txt:'Harvest 25 onions',chk:s=>s.h.onion>=25,prog:s=>[Math.min(s.h.onion,25),25],un:'Beetroot seeds',fx:()=>{}},
 {txt:'Harvest 30 beetroot',chk:s=>s.h.beetroot>=30,prog:s=>[Math.min(s.h.beetroot,30),30],un:'Master Farmer title',fx:()=>{}},
];
const HELP={planter:{n:'Planter',base:65,img:'planter',col:'#7dd38a'},waterer:{n:'Waterer',base:95,img:'waterer',col:'#63b3ed'},harvester:{n:'Harvester',base:140,img:'harvester',col:'#e8c56b'},orchard:{n:'Tree Mossling',base:220,img:'orchard',col:'#d47a96'},shore:{n:'Shore Mossling',base:320,img:'shore',col:'#5ac8b8'},hauler:{n:'Hauler',base:120,img:'hauler',col:'#d98855'}};
const emptyRoleUp=()=>Object.fromEntries(Object.keys(HELP).map(k=>[k,{spd:0,cap:0}]));
const S={map:'crop',coins:20,b:emptyCrops(),h:emptyCrops(),crops:new Set(['wheat']),jobs:new Set(['planter','waterer','harvester','orchard','shore','hauler']),roleUp:emptyRoleUp(),plots:9,goal:0,sel:'wheat',helpers:[],hired:0,seeds:{...emptyCrops(),wheat:6},autobuy:false,autosell:false,land:0,carts:1,cartCapLv:0,track2:false,groups:new Set(['base']),fences:{},zones:{},paths:{},sand:{},water:{},unlockedTrees:new Set(),benches:[],trees:[],chests:[{x:16,y:6,crop:'wheat',autosell:false,autobuy:false,paid:0}],speed:1,hideBirdT:0,missingChest:null,dev:false,devCoins:null,tutDone:false,tutStep:0};
const plots=[];
const PM=new Map();
const PL=new Map();
const ITEM_DROPS=[];
function resetStarterPlots(){
 plots.length=0;PM.clear();PL.clear();ITEM_DROPS.length=0;
 for(let y=TOP_Y+1;y<=TOP_Y+3;y++)for(let x=CX-1;x<=CX+1;x++){
  const pl={x,y,g:'base',till:true,crop:null,p:0,wet:false,claim:null};
  plots.push(pl);PM.set(x+','+y,pl);
 }
}
resetStarterPlots();
function ensurePlot(tx,ty){
 const k=tx+','+ty;
 let p=PM.get(k);
 if(!p){p={x:tx,y:ty,g:'free',till:true,crop:null,p:0,wet:false,claim:null};plots.push(p);PM.set(k,p)}
 else p.till=true;
 return p;
}
const IM={};const names=[];
for(const c in CROPS){if(CROPS[c].isTree){names.push([c+'_item',c+'_item.png'],['tree_'+c,'tree_'+c+'.png']);}else{names.push([c+'_seed',c+'_seed.png'],[c+'_item',c+'_item.png']);for(let i=1;i<=4;i++)names.push([c+'_'+i,c+'_'+i+'.png']);}}
names.push(['oak1','oak1.png'],['oak2','oak2.png'],['soil','soil_wang.png'],['fence_h','fence_h.png'],['fence_v','fence_v.png'],['planter','mossling_planter.png'],['waterer','mossling_waterer.png'],['harvester','mossling_harvester.png'],['orchard','mossling_orchard.png'],['hauler','mossling_hauler.png'],['flower','flower_grass.png'],['chest','chest.png'],['rail_v','rail_v.png'],['rail_stop','rail_stop.png'],['minecart','minecart.png'],['rail_h','rail_h.png'],['rail_stop_h','rail_stop_h.png'],['minecart_h','minecart_h.png'],['dirt_path','dirt_path_overlay.png'],['cobble_path','cobble_path_overlay.png'],['bench_N','bench_north.webp'],['bench_S','bench_south.webp'],['bench_E','bench_east.webp'],['bench_W','bench_west.webp'],['grass_sand','grass_sand_wang.png'],['pond','pond_wang.png'],['sand_water','sand_water_wang.png']);
const _PACK_LOADED={core:true,orchard:false,flower:false,shore:false};
const _PACK_PROM={};
function loadImgEntry(k,f){if(IM[k]||!ASSETS[f])return Promise.resolve();return new Promise(r=>{const i=new Image();i.onload=()=>{IM[k]=i;r()};i.onerror=r;i.src=ASSETS[f]})}
function ensurePack(pack){
 if(_PACK_LOADED[pack])return Promise.resolve();
 if(_PACK_PROM[pack])return _PACK_PROM[pack];
 const art=(typeof self!=='undefined'&&self.MOSSVILLE_ART)?self.MOSSVILLE_ART:'art159';
 _PACK_PROM[pack]=new Promise(res=>{
  const s=document.createElement('script');
  s.src='js/assets_'+pack+'.js?v='+art;
  s.onload=()=>{
   _PACK_LOADED[pack]=true;
   const jobs=names.filter(([k,f])=>!IM[k]&&ASSETS[f]).map(([k,f])=>loadImgEntry(k,f));
   Promise.all(jobs).then(()=>{if(typeof shopSig!=='undefined')shopSig='';if(typeof invSig!=='undefined')invSig='';if(typeof chestSig!=='undefined')chestSig='';res()});
  };
  s.onerror=()=>res();
  document.head.appendChild(s);
 });
 return _PACK_PROM[pack];
}
addEventListener('load',()=>{
 let initPack=null;
 try{const raw=localStorage.getItem('hollowbloom_save2');if(raw){const d=JSON.parse(raw);if(d&&d.activeMap==='orchard')initPack='orchard';else if(d&&d.activeMap==='flower')initPack='flower';}}catch(_){}
 const boot=initPack?ensurePack(initPack):Promise.resolve();
 boot.then(()=>Promise.all(names.filter(([k,f])=>ASSETS[f]).map(([k,f])=>loadImgEntry(k,f)))).then(()=>{
  start();
  const bg=()=>{if(initPack!=='orchard')ensurePack('orchard');if(initPack!=='flower')ensurePack('flower');if(SHOW_SHORE)ensurePack('shore')};
  if(typeof requestIdleCallback==='function')requestIdleCallback(bg,{timeout:2500});else setTimeout(bg,1200);
 });
});
const MT={0:15,1:9,2:8,3:1,4:4,5:5,6:13,7:0,8:3,9:14,10:7,11:2,12:11,13:10,14:12,15:16};
const PMT={1:12,2:10,3:11,4:2,5:7,6:14,7:3,8:0,9:13,10:5,11:4,12:1,13:8,14:9,15:6};
const TT={0:16,1:12,2:10,3:11,4:2,5:7,6:14,7:3,8:0,9:13,10:5,11:4,12:1,13:8,14:9,15:15};
function pathAllowed(x,y){if(unlocked(x,y))return true;const r=rectOf(S.land);if(x<r[0]-1||x>r[2]+3)return false;return activeCarts().some(c=>y===trackYOf(c))}
const pathAt=(x,y,k)=>pathAllowed(x,y)&&S.paths[x+','+y]===k?1:0;
const sandAt=(x,y)=>S.sand&&S.sand[x+','+y]?1:0;
const waterAt=(x,y)=>S.water&&S.water[x+','+y]?1:0;
const isShoreSand=(x,y)=>SHOW_SHORE&&unlocked(x,y)&&sandAt(x,y)&&!waterAt(x,y)&&(waterAt(x-1,y)||waterAt(x+1,y)||waterAt(x,y-1)||waterAt(x,y+1)||waterAt(x-1,y-1)||waterAt(x+1,y-1)||waterAt(x-1,y+1)||waterAt(x+1,y+1));
const soilAt=(x,y)=>{const p=PM.get(x+','+y);return p&&isOn(p)&&p.till&&!p.shore?1:0};
const wetAt=(x,y)=>{const p=PM.get(x+','+y);return !!(p&&isOn(p)&&p.till&&!p.shore&&p.wet)};
const deco=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++){const r=Math.sin(x*91.7+y*37.3)*1e4;if(r-Math.floor(r)<.07&&!(x>=CX-2&&x<=CX+2&&y>=TOP_Y&&y<=TOP_Y+4))deco.push([x,y])}
function viewRect(m=0){const vw=cv.width/CAM.z,vh=cv.height/CAM.z;return [CAM.x-m,CAM.y-m,CAM.x+vw+m,CAM.y+vh+m]}
let GRASS=null,_baseCv=null,_soilCv=null,_soilKey='';
function _computeSoilKey(){
 let h=plots.length*131+S.land*997+(S.map==='flower'?3:(S.map==='orchard'?7:11));
 let pCnt=0,wCnt=0,sCnt=0;
 for(const k in S.paths)pCnt=(pCnt+k.length+S.paths[k].charCodeAt(0))|0;
 for(let i=0;i<plots.length;i++){const p=plots[i];if(p.till){h=(h+(p.x*31+p.y)*3)|0;if(p.wet){wCnt++;h=(h+(p.x*73+p.y*17))|0}}}
 if(SHOW_SHORE){for(const k in S.sand)sCnt++;for(const k in S.water)sCnt+=1000;}
 return h+'|'+pCnt+'|'+wCnt+'|'+sCnt+'|'+(IM.soilT?1:0)+(IM.wet?1:0)+(IM.dirt_path?1:0)+(IM.cobble_path?1:0);
}
function invalidateTerrain(){_soilKey=''}
function _rebuildSoilCache(tile){
 if(!_soilCv){_soilCv=document.createElement('canvas');_soilCv.width=W*T;_soilCv.height=H*T}
 const sg=_soilCv.getContext('2d');
 sg.clearRect(0,0,W*T,H*T);
 sg.imageSmoothingEnabled=false;
 const sw=IM.soil;
 if(SHOW_SHORE&&IM.grassSandT){
  for(let y=0;y<=H;y++)for(let x=0;x<=W;x++){
   const m=sandAt(x-1,y-1)|sandAt(x,y-1)<<1|sandAt(x-1,y)<<2|sandAt(x,y)<<3;
   if(!m)continue;const [px,py]=tile(TT[m]);
   sg.drawImage(IM.grassSandT,px,py,64,64,x*T-32-.5,y*T-32-.5,65,65);
  }
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   if(!isShoreSand(x,y))continue;
   const rg=sg.createRadialGradient(x*T+32,y*T+32,8,x*T+32,y*T+32,44);
   rg.addColorStop(0,'rgba(78,52,22,0.22)');rg.addColorStop(1,'rgba(78,52,22,0.06)');
   sg.fillStyle=rg;sg.fillRect(x*T,y*T,T,T);
  }
 }
 if(SHOW_SHORE&&(IM.pondT||IM.sandWaterT)){
  for(let y=0;y<=H;y++)for(let x=0;x<=W;x++){
   const m=waterAt(x-1,y-1)|waterAt(x,y-1)<<1|waterAt(x-1,y)<<2|waterAt(x,y)<<3;
   if(!m)continue;
   const touchSand=sandAt(x-1,y-1)||sandAt(x,y-1)||sandAt(x-1,y)||sandAt(x,y);
   const wim=(touchSand&&IM.sandWaterT)?IM.sandWaterT:(IM.pondT||IM.sandWaterT);
   const [px,py]=tile(TT[m]);
   sg.drawImage(wim,px,py,64,64,x*T-32-.5,y*T-32-.5,65,65);
  }
 }
 for(const [pk,pim] of [['dirt',IM.dirt_path],['cobble',IM.cobble_path]]){
  if(!pim)continue;
  for(let y=0;y<=H;y++)for(let x=0;x<=W;x++){
   const m=pathAt(x-1,y-1,pk)|pathAt(x,y-1,pk)<<1|pathAt(x-1,y,pk)<<2|pathAt(x,y,pk)<<3;
   if(!m)continue;const [px,py]=tile(PMT[m]);
   sg.drawImage(pim,px,py,64,64,x*T-32-.5,y*T-32-.5,65,65);
  }
 }
 for(let y=0;y<=H;y++)for(let x=0;x<=W;x++){
  const m=soilAt(x-1,y-1)|soilAt(x,y-1)<<1|soilAt(x-1,y)<<2|soilAt(x,y)<<3;
  if(!m)continue;const [sx,sy]=tile(MT[m]);
  const cells=[[x-1,y-1],[x,y-1],[x-1,y],[x,y]];
  for(let q=0;q<4;q++){const c=cells[q],wet=wetAt(c[0],c[1]),qx=(q&1)*32,qy=(q>>1)*32;
   sg.drawImage(wet?IM.wet:(IM.soilT||sw),sx+qx,sy+qy,32,32,x*T-32+qx-.75,y*T-32+qy-.75,33.5,33.5)}
 }
}
function drawGround(){
 const sw=IM.soil;const tile=i=>[(i%5)*64,Math.floor(i/5)*64];
 const vr=viewRect(0),x0=Math.max(0,Math.floor(vr[0]/T)),x1=Math.min(W-1,Math.floor(vr[2]/T)),y0=Math.max(0,Math.floor(vr[1]/T)),y1=Math.min(H-1,Math.floor(vr[3]/T));
 if(!_baseCv&&sw){
  const c=document.createElement('canvas');c.width=c.height=64;const [gx,gy]=tile(15);c.getContext('2d').drawImage(sw,gx,gy,64,64,0,0,64,64);
  GRASS=g.createPattern(c,'repeat');
  _baseCv=document.createElement('canvas');_baseCv.width=W*T;_baseCv.height=H*T;
  const bg=_baseCv.getContext('2d');bg.imageSmoothingEnabled=false;
  bg.fillStyle=bg.createPattern(c,'repeat');bg.fillRect(0,0,W*T,H*T);
  if(IM.flower){for(const [x,y] of deco)bg.drawImage(IM.flower,x*T,y*T)}
 }
 const bx=x0*T,by=y0*T,bw=(x1-x0+1)*T,bh=(y1-y0+1)*T;
 if(_baseCv)g.drawImage(_baseCv,bx,by,bw,bh,bx,by,bw,bh);
 drawTufts(vr);if(S.map==='flower')drawMeadow(vr);drawYard();
 g.imageSmoothingEnabled=false;
 const sk=_computeSoilKey();
 if(sk!==_soilKey&&sw){_soilKey=sk;_rebuildSoilCache(tile)}
 if(_soilCv)g.drawImage(_soilCv,bx,by,bw,bh,bx,by,bw,bh);
 // Open-world meadow pond (drawn under props, crops & mosslings)
 drawWorldPond();
 // Gentle dappled woodland edge shading instead of hard box borders
 const r=rectOf(S.land),rx=r[0]*T,ry=r[1]*T,rw=(r[2]-r[0]+1)*T,rh=(r[3]-r[1]+1)*T;
 const cx=rx+rw/2,cy=ry+rh/2,rad=Math.max(rw,rh)*0.95;
 const vig=g.createRadialGradient(cx,cy,Math.min(rw,rh)*0.45,cx,cy,rad*1.35);
 vig.addColorStop(0,'rgba(16,28,12,0)');
 vig.addColorStop(0.68,'rgba(16,28,12,0.12)');
 vig.addColorStop(1,'rgba(16,28,12,0.42)');
 g.fillStyle=vig;
 g.fillRect(0,0,W*T,H*T);
 g.imageSmoothingEnabled=CAM.z<.99;
}
function drawYard(){}
function stage(p){return p.p>=1?4:p.p<.34?1:p.p<.67?2:3}
let toolMode='play',hoverTile=null,benchDir='S',treeType='apple';
let zoneCrop='wheat',zoneDrag=null;
const ZONE_COLS={
 wheat:'#e8c56b',carrot:'#f08a3e',tomato:'#e05a52',potato:'#c99e67',corn:'#e6d24c',onion:'#d698c4',
 beetroot:'#c44569',cucumber:'#5ec47a',greenbean:'#78c257',cabbage:'#8ad67a',sweetpotato:'#c97088',pumpkin:'#e88b2a',
 apple:'#e05d5d',orange:'#f09a3c',lemon:'#e8d44d',peach:'#f2a68d',cherry:'#c93c5e',pear:'#a6d15a',
 plum:'#9e63c4',lime:'#7ad65c',fig:'#7a5ca8',olive:'#8ea862',pomegranate:'#cc4764',
 rose:'#e85d75',tulip:'#f08ab0',lily:'#f0ebd8',sunflower:'#f2c94c',peony:'#f29bb8',daisy:'#e8e8dc',
 carnation:'#e87088',marigold:'#f09436',snapdragon:'#d978c4',gladiolus:'#e07262',hibiscus:'#e84e6b',poppy:'#e0523c'
};
const zoneOf=(tx,ty)=>(S.zones&&S.zones[tx+','+ty])||null;
function applyZoneRect(x0,y0,x1,y1,crop){
 const ax=Math.max(0,Math.min(x0,x1)),bx=Math.min(W-1,Math.max(x0,x1));
 const ay=Math.max(0,Math.min(y0,y1)),by=Math.min(H-1,Math.max(y0,y1));
 if(!S.zones)S.zones={};
 let changed=0;
 for(let ty=ay;ty<=by;ty++)for(let tx=ax;tx<=bx;tx++){
  if(!unlocked(tx,ty)||chestAt(tx,ty))continue;
  const k=tx+','+ty;
  if(!crop||crop==='any'){if(S.zones[k]){delete S.zones[k];changed++}}
  else if(S.zones[k]!==crop){S.zones[k]=crop;changed++}
 }
 if(changed>0){
  if(typeof SND!=='undefined')SND.build();
  const cx=((ax+bx+1)/2)*T,cy=ay*T-8;
  pop(cx,cy,!crop||crop==='any'?'Cleared '+changed+' zone tile'+(changed===1?'':'s'):CROPS[crop].n+' zone ('+changed+')',!crop||crop==='any'?'#cfd7cf':(ZONE_COLS[crop]||'#7dd38a'));
  saveGame();
 }
}
let zoneView='subtle';
try{const zv=localStorage.getItem('mossville_zoneview_v1');if(zv==='subtle'||zv==='full'||zv==='off')zoneView=zv}catch(_){}
function drawZones(){
 const inZoneTool=toolMode==='zone';
 if(!inZoneTool&&zoneView==='off')return;
 const vr=viewRect(T);
 const x0=Math.max(0,Math.floor(vr[0]/T)),x1=Math.min(W-1,Math.floor(vr[2]/T));
 const y0=Math.max(0,Math.floor(vr[1]/T)),y1=Math.min(H-1,Math.floor(vr[3]/T));
 const fillA=inZoneTool?0.28:(zoneView==='full'?0.20:0.07);
 const lineA=inZoneTool?0.92:(zoneView==='full'?0.76:0.36);
 const lw=inZoneTool?3:(zoneView==='full'?2.4:1.6);
 g.save();
 if(!inZoneTool&&zoneView==='subtle')g.setLineDash([6,5]);
 for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++){
  const z=zoneOf(tx,ty);if(!z||!unlocked(tx,ty))continue;
  const col=ZONE_COLS[z]||'#7dd38a',px=tx*T,py=ty*T;
  g.globalAlpha=fillA;g.fillStyle=col;g.fillRect(px,py,T,T);
  g.globalAlpha=lineA;g.strokeStyle=col;g.lineWidth=lw;
  if(zoneOf(tx,ty-1)!==z){g.beginPath();g.moveTo(px,py+1.5);g.lineTo(px+T,py+1.5);g.stroke()}
  if(zoneOf(tx,ty+1)!==z){g.beginPath();g.moveTo(px,py+T-1.5);g.lineTo(px+T,py+T-1.5);g.stroke()}
  if(zoneOf(tx-1,ty)!==z){g.beginPath();g.moveTo(px+1.5,py);g.lineTo(px+1.5,py+T);g.stroke()}
  if(zoneOf(tx+1,ty)!==z){g.beginPath();g.moveTo(px+T-1.5,py);g.lineTo(px+T-1.5,py+T);g.stroke()}
  const ic=frameIcon(z);
  if(ic&&zoneOf(tx-1,ty)!==z&&zoneOf(tx,ty-1)!==z){
   g.globalAlpha=0.92;g.fillStyle='rgba(15,20,17,0.82)';
   g.beginPath();g.roundRect(px+5,py+5,24,24,6);g.fill();
   g.strokeStyle=col;g.lineWidth=1.5;g.stroke();
   g.drawImage(ic,px+8,py+8,18,18);
  }
 }
 if(zoneDrag){
  const ax=Math.min(zoneDrag.x0,zoneDrag.x1),bx=Math.max(zoneDrag.x0,zoneDrag.x1);
  const ay=Math.min(zoneDrag.y0,zoneDrag.y1),by=Math.max(zoneDrag.y0,zoneDrag.y1);
  const col=zoneCrop==='any'?'#ffffff':(ZONE_COLS[zoneCrop]||'#7dd38a');
  const rx=ax*T,ry=ay*T,rw=(bx-ax+1)*T,rh=(by-ay+1)*T;
  g.globalAlpha=0.22;g.fillStyle=col;g.fillRect(rx,ry,rw,rh);
  g.globalAlpha=0.95;g.strokeStyle=col;g.lineWidth=3;g.setLineDash([8,6]);
  g.strokeRect(rx+1.5,ry+1.5,rw-3,rh-3);g.setLineDash([]);
  const lbl=(bx-ax+1)+'×'+(by-ay+1)+' · '+(zoneCrop==='any'?'Clear':CROPS[zoneCrop].n);
  g.font='700 12px -apple-system,BlinkMacSystemFont,"Segoe UI",Inter,system-ui,sans-serif';
  const tw=g.measureText(lbl).width,pw=tw+16,ph=22,lx=rx+rw/2,ly=ry-14;
  g.globalAlpha=0.95;g.fillStyle='rgba(15,20,17,0.92)';
  g.beginPath();g.roundRect(lx-pw/2,ly-ph/2,pw,ph,99);g.fill();
  g.strokeStyle=col;g.lineWidth=1.5;g.stroke();
  g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';
  g.fillText(lbl,lx,ly+0.5);
 }
 g.restore();
}
const TREE_TYPES=['apple','orange','lemon','peach','cherry','pear','plum','lime','fig','olive','pomegranate'];
const SHORE_TYPES=['sugarcane','mint','cranberry','ginger','rhubarb'];
const FINAL_CROP='pumpkin';
const treesUnlocked=()=>S.map==='orchard'||S.crops.has(FINAL_CROP)||S.trees.length>0;
const treeUnlocked=c=>{const i=TREE_TYPES.indexOf(c);if(i<0||!treesUnlocked())return false;if(i===0)return true;const prev=TREE_TYPES[i-1];return (S.unlockedTrees&&S.unlockedTrees.has(prev))||S.trees.some(tr=>tr.type===prev);};
const allTreesUnlocked=()=>TREE_TYPES.every(c=>(S.unlockedTrees&&S.unlockedTrees.has(c))||S.trees.some(tr=>tr.type===c));
const shoreUnlocked=()=>allTreesUnlocked()||SHORE_TYPES.some(c=>S.crops.has(c));
const treeAt=(tx,ty)=>S.trees.find(tr=>tr.x===tx&&tr.y===ty)||null;
function drawFruitTree(tr,preview){
 if(tr.empty&&!preview){
  const cx=tr.x*T+T/2,by=tr.y*T+T-12;
  g.save();
  g.fillStyle='rgba(0,0,0,.18)';g.beginPath();g.ellipse(cx,by+2,18,7,0,0,7);g.fill();
  g.fillStyle='#6b4a2b';g.beginPath();g.ellipse(cx,by,16,6,0,0,7);g.fill();
  g.fillStyle='#845d38';g.beginPath();g.ellipse(cx-2,by-1.5,10,3.5,0,0,7);g.fill();
  g.fillStyle='#4a311a';g.beginPath();g.ellipse(cx,by-.5,3.5,1.8,0,0,7);g.fill();
  g.restore();
  return;
 }
 const pr=Math.max(0,Math.min(1,tr.p||0)),ripe=pr>=1,im=ripe?(IM['tree_'+tr.type]||IM.oak1):IM.oak1;
 if(!im)return;
 const cx=tr.x*T+T/2,by=tr.y*T+T-12;
 const gr=preview?1:(.4+Math.pow(pr,.72)*.6),sz=128*gr;
 let k=0;if(tr._b>0){tr._b=Math.max(0,tr._b-FDT);k=Math.sin(tr._b/.42*Math.PI)*.11}
 g.save();if(preview)g.globalAlpha=.72;
 // Soft ground shadow centered right under the trunk roots (scales with growth)
 g.fillStyle='rgba(0,0,0,.22)';g.beginPath();g.ellipse(cx,by+1,24*gr,6.8*gr,0,0,7);g.fill();
 g.translate(cx,by);g.scale(1-k*.45,1+k);
 g.rotate(Math.sin(NOW*1.1+tr.x*1.7+tr.y)*(.012+.008*(1-gr)));
 // Anchor sprite's actual trunk center (x=65) and root base (y=108, -2px into shadow)
 g.drawImage(im,-sz/2-gr,-sz*(106/128),sz,sz);
 g.restore();
 if(!preview&&!ripe&&typeof hoverTile!=='undefined'&&hoverTile&&hoverTile.x===tr.x&&hoverTile.y===tr.y){
  const bw=36,bh=4,bx=cx-bw/2,bgy=by+9;
  g.fillStyle='rgba(18,14,10,.78)';g.fillRect(bx,bgy,bw,bh);
  g.fillStyle='#7dd38a';g.fillRect(bx,bgy,bw*pr,bh);
 }
}
function isFreeOrchardGrass(tx,ty){
 const k=tx+','+ty;
 return unlocked(tx,ty)&&canBuildAt(tx,ty)&&!PM.has(k)&&!S.fences[k]&&!S.paths[k]&&!S.sand[k]&&!waterAt(tx,ty)&&!benchAt(tx,ty)&&!chestAt(tx,ty)&&!treeAt(tx,ty)&&!S.helpers.some(h=>h.task&&h.task.t==='replant_tree'&&h.task.tx===tx&&h.task.ty===ty);
}
function freeOrchardGrassTiles(){
 const r=rectOf(S.land),out=[];
 for(let ty=r[1];ty<=r[3];ty++)for(let tx=r[0];tx<=r[2];tx++)if(isFreeOrchardGrass(tx,ty))out.push({x:tx,y:ty});
 return out;
}
function pickSapling(requireChest=true){
 const list=TREE_TYPES.filter(c=>treeUnlocked(c)&&(S.seeds[c]||0)>0&&(!requireChest||chestFor(c)));
 if(list.length)return list[Math.floor(Math.random()*list.length)];
 const auto=S.chests.filter(ch=>ch.crop&&CROPS[ch.crop]?.isTree&&treeUnlocked(ch.crop)&&ch.autobuy&&S.coins>=CROPS[ch.crop].seed).map(ch=>ch.crop);
 if(auto.length){
  const pick=auto[Math.floor(Math.random()*auto.length)];
  S.coins-=CROPS[pick].seed;
  S.seeds[pick]=(S.seeds[pick]||0)+1;
  return pick;
 }
 return null;
}
function harvestTree(tr){
 if(!tr)return false;
 if(tr.empty){
  const pick=pickSapling(false)||((S.seeds[tr.type]||0)>0?tr.type:null);
  if(pick){
   S.seeds[pick]=Math.max(0,(S.seeds[pick]||0)-1);
   tr.type=pick;tr.empty=false;tr.p=0;tr._b=.35;tr.claim=null;
   if(typeof SND!=='undefined')SND.plant();
   burst(tr.x*T+T/2,tr.y*T+T-14,'#7dd38a',5,40,32);
   pop(tr.x*T+T/2,tr.y*T+10,CROPS[pick].n+' planted!','#7dd38a');
   return true;
  }
  pop(tr.x*T+T/2,tr.y*T+10,'Need sapling!','#e8c56b');
  return false;
 }
 if(tr.p<1){
  tr.p=Math.min(1,tr.p+0.12);
  tr._b=.25;
  if(typeof SND!=='undefined')SND.water();
  burst(tr.x*T+T/2,tr.y*T+12,'#7dd38a',4,42,34);
  pop(tr.x*T+T/2,tr.y*T-6,tr.p>=1?'Ready!':'+12%','#7dd38a');
  return true;
 }
 const c=tr.type;
 if(!chestFor(c)){S.missingChest=c;pop(tr.x*T+T/2,tr.y*T+10,'Need '+CROPS[c].n+' chest!','#e8c56b');return false}
 const qty=2+Math.floor(Math.random()*2);
 const sap=1+Math.floor(Math.random()*2);
 S.seeds[c]=(S.seeds[c]||0)+sap;
 for(let i=0;i<qty;i++)spawnDrop(c,tr.x*T+T/2,tr.y*T+T/2+6,true);
 if(typeof SND!=='undefined')SND.harvest();
 burst(tr.x*T+T/2,tr.y*T+10,'#7dd38a',6,55,48);
 pop(tr.x*T+T/2,tr.y*T-6,'+'+qty+' '+CROPS[c].n+' · +'+sap+(sap===1?' sapling':' saplings'),'#7dd38a');
 tr.claim=null;const _ti=S.trees.indexOf(tr);if(_ti>=0)S.trees.splice(_ti,1);return true;
}
function fruitTreeAtPt(pt){if(!visTree())return null;
 let best=null;
 for(const tr of S.trees){if(!unlocked(tr.x,tr.y))continue;const cx=tr.x*T+T/2,by=tr.y*T+T-12;if(Math.abs(pt.x-cx)<=36&&pt.y>=by-92&&pt.y<=by+6){if(!best||tr.y>best.y)best=tr}}
 return best;
}
const BENCH_DIRS=['S','E','N','W'];
const BENCH_NAMES={S:'South',E:'East',N:'North',W:'West'};
function benchAt(tx,ty){return S.benches.find(b=>b.x===tx&&b.y===ty)||null}
function releaseBench(b){for(const h of S.helpers){if(h.bench===b){h.bench=null;if(h.state==='sit'||h.state==='to_bench'){h.state='idle';h.t=.2;h.wt=1+Math.random()*1.5}}}}
const BENCH_FIT={
 N:[22,45,92,48,62,43,30],
 S:[34,45,68,47,62,43,30],
 E:[48,31,43,75,38,66,19],
 W:[47,31,42,75,38,66,19]
};
function drawBench(b,preview){
 const d=b.dir||'S',im=IM['bench_'+d]||IM.bench_S;if(!im)return;
 const [sx,sy,sw,sh,dw,dh,sr]=BENCH_FIT[d]||BENCH_FIT.S;
 const cx=b.x*T+T/2,by=b.y*T+T/2+19;
 g.save();if(preview)g.globalAlpha=.72;
 g.fillStyle='rgba(0,0,0,.2)';g.beginPath();g.ellipse(cx,by-2,sr,6.5,0,0,7);g.fill();
 g.drawImage(im,sx,sy,sw,sh,cx-dw/2,by-dh,dw,dh);
 g.restore();
}
function chestAt(tx,ty){return S.chests.find(c=>visChest(c)&&c.x===tx&&c.y===ty)||null}
const CHEST_BASE=40;
const chestCost=()=>Math.round(CHEST_BASE*Math.pow(1.38,Math.max(0,S.chests.length-1)));
function chestFor(crop){return S.chests.find(c=>c.crop===crop)||null}
function canBuildAt(tx,ty){return unlocked(tx,ty)&&!chestAt(tx,ty)}
function drawPlots(){
 if(!hoverTile)return;
 const {tx,ty}=hoverTile,cx=tx*T,cy=ty*T;
 if(toolMode==='play'||toolMode==='zone')return;
 const isPathTool=toolMode==='dirt'||toolMode==='cobble';
 const canHere=toolMode==='erase'?unlocked(tx,ty):(isPathTool?pathAllowed(tx,ty):canBuildAt(tx,ty));
 if(!canHere){
  g.fillStyle='rgba(224,108,98,.18)';g.fillRect(cx+2,cy+2,T-4,T-4);
  g.strokeStyle='rgba(224,108,98,.55)';g.lineWidth=2;g.strokeRect(cx+2,cy+2,T-4,T-4);
  return;
 }
 if(toolMode==='sand'){
  const blocked=!!PM.get(tx+','+ty)||!!waterAt(tx,ty);
  g.fillStyle=blocked?'rgba(224,108,98,.2)':'rgba(228,198,136,.30)';g.fillRect(cx+4,cy+4,T-8,T-8);
  g.strokeStyle=blocked?'rgba(224,108,98,.7)':'rgba(228,198,136,.88)';g.lineWidth=2;g.strokeRect(cx+4,cy+4,T-8,T-8);
 }else if(toolMode==='water'){
  const blocked=!!PM.get(tx+','+ty)||!!S.fences[tx+','+ty]||!!benchAt(tx,ty)||!!treeAt(tx,ty)||!!chestAt(tx,ty);
  g.fillStyle=blocked?'rgba(224,108,98,.2)':'rgba(99,179,237,.30)';g.fillRect(cx+4,cy+4,T-8,T-8);
  g.strokeStyle=blocked?'rgba(224,108,98,.7)':'rgba(99,179,237,.88)';g.lineWidth=2;g.strokeRect(cx+4,cy+4,T-8,T-8);
 }else if(toolMode==='soil'){
  const blocked=!!S.fences[tx+','+ty]||!!waterAt(tx,ty)||!!sandAt(tx,ty);
  g.fillStyle=blocked?'rgba(224,108,98,.2)':'rgba(125,211,138,.22)';g.fillRect(cx+4,cy+4,T-8,T-8);
  g.strokeStyle=blocked?'rgba(224,108,98,.7)':'rgba(125,211,138,.75)';g.lineWidth=2;g.strokeRect(cx+4,cy+4,T-8,T-8);
 }else if(toolMode==='dirt'||toolMode==='cobble'){
  const col=toolMode==='dirt'?'196,154,102':'188,184,178';
  g.fillStyle=`rgba(${col},.28)`;g.fillRect(cx+4,cy+4,T-8,T-8);
  g.strokeStyle=`rgba(${col},.85)`;g.lineWidth=2;g.strokeRect(cx+4,cy+4,T-8,T-8);
 }else if(toolMode==='fence'){
  g.save();g.globalAlpha=.72;drawFenceTile(tx,ty,true);g.restore();
 }else if(toolMode==='bench'){
  const ex=benchAt(tx,ty);
  if(ex){g.fillStyle='rgba(232,197,107,.22)';g.fillRect(cx+4,cy+4,T-8,T-8);g.strokeStyle='rgba(232,197,107,.8)';g.lineWidth=2;g.strokeRect(cx+4,cy+4,T-8,T-8);}
  else{const blocked=!!PM.get(tx+','+ty)||!!S.fences[tx+','+ty]||!!waterAt(tx,ty);if(blocked){g.fillStyle='rgba(224,108,98,.2)';g.fillRect(cx+4,cy+4,T-8,T-8);g.strokeStyle='rgba(224,108,98,.7)';g.lineWidth=2;g.strokeRect(cx+4,cy+4,T-8,T-8)}else drawBench({x:tx,y:ty,dir:benchDir},true);}
 }else if(toolMode==='tree'){
  const blocked=!!PM.get(tx+','+ty)||!!S.fences[tx+','+ty]||!!benchAt(tx,ty)||!!treeAt(tx,ty)||!!waterAt(tx,ty);
  if(blocked){g.fillStyle='rgba(224,108,98,.2)';g.fillRect(cx+4,cy+4,T-8,T-8);g.strokeStyle='rgba(224,108,98,.7)';g.lineWidth=2;g.strokeRect(cx+4,cy+4,T-8,T-8)}
  else drawFruitTree({x:tx,y:ty,type:treeType,p:1,_b:0},true);
 }else if(toolMode==='chest'){
  const blocked=!!PM.get(tx+','+ty)||!!S.fences[tx+','+ty]||!!waterAt(tx,ty);
  g.fillStyle=blocked?'rgba(224,108,98,.2)':'rgba(232,197,107,.22)';g.fillRect(cx+4,cy+4,T-8,T-8);
  g.strokeStyle=blocked?'rgba(224,108,98,.7)':'rgba(232,197,107,.75)';g.lineWidth=2;g.strokeRect(cx+4,cy+4,T-8,T-8);
  if(!blocked&&IM.chest){g.save();g.globalAlpha=.75;g.drawImage(IM.chest,cx+7,cy+5,50,50);g.restore()}
 }else if(toolMode==='erase'){
  g.fillStyle='rgba(224,108,98,.22)';g.fillRect(cx+4,cy+4,T-8,T-8);
  g.strokeStyle='rgba(224,108,98,.75)';g.lineWidth=2;g.strokeRect(cx+4,cy+4,T-8,T-8);
 }
}
const hasFence=(tx,ty)=>!!(S.fences[tx+','+ty]&&unlocked(tx,ty));
function drawVertRail(x,y0,y1){
 const h=y1-y0,w=12;
 // Espresso outline matching new walnut picket fence
 g.fillStyle='#351e10';
 g.fillRect(x,y0,w,h);
 // Warm walnut body
 g.fillStyle='#9c5e2c';
 g.fillRect(x+2,y0,w-4,h);
 // Honey-oak highlight edge
 g.fillStyle='#c48040';
 g.fillRect(x+2,y0,3,h);
 // Right shadow edge
 g.fillStyle='#74411b';
 g.fillRect(x+w-4,y0,2,h);
}
function drawFenceTile(tx,ty,preview){
 if(!IM.fence_h)return;
 const cx=tx*T,cy=ty*T;
 const n=hasFence(tx,ty-1),s=hasFence(tx,ty+1),w=hasFence(tx-1,ty),e=hasFence(tx+1,ty);
 const py=cy+8,ph=48;
 // Back vertical rail connecting upward to neighbor post
 if(n)drawVertRail(cx+26,cy-4,cy+22);
 // New 16-bit picket + rail spans sliced from Fences/Fence/rotations/south.png (x=19..49, y=16..48)
 if(w)g.drawImage(IM.fence_h,19,16,30,32,cx-2,py,30,ph);
 if(e)g.drawImage(IM.fence_h,19,16,30,32,cx+36,py,30,ph);
 // Sturdy walnut post with copper nails sliced from left post (x=12..19, y=16..48)
 g.drawImage(IM.fence_h,12,16,8,32,cx+25,py,14,ph);
 // Front vertical rail connecting downward to neighbor post
 if(s)drawVertRail(cx+26,cy+44,cy+68);
 if(preview&&!n&&!s&&!w&&!e){
  g.strokeStyle='rgba(232,197,107,.55)';g.lineWidth=1.5;g.strokeRect(cx+18,py-2,28,ph+4);
 }
}
function pushFences(L){
 const vr=viewRect(T);
 for(const key in S.fences){
  const ci=key.indexOf(','),tx=+key.slice(0,ci),ty=+key.slice(ci+1);
  if(!unlocked(tx,ty))continue;
  const cx=tx*T,cy=ty*T;
  if(cx<vr[0]||cx>vr[2]||cy<vr[1]||cy>vr[3]+T)continue;
  L.push([cy+56,()=>drawFenceTile(tx,ty,false)]);
 }
}
function drawPlotIcons(){
 const vr=viewRect(T);for(const p of plots){if(!isOn(p)||!p.till||p.shore||!p.crop)continue;
  const cx=p.x*T,cy=p.y*T;if(cx<vr[0]||cx>vr[2]||cy<vr[1]||cy>vr[3]+T)continue;const bob=Math.sin(NOW*2.8+p.x*1.9+p.y)*2;
  if(p.p<1&&!p.wet)drop(cx+T-14,cy+15+bob);
 }
}
/* ---------- polish layer: living crops ---------- */
const PTR={x:0,y:0,on:false};
let FDT=.016,chestT=0;
const hash=(a,b,c)=>{const v=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453;return v-Math.floor(v)};
const LEAFC={wheat:'#d9b84e',carrot:'#5fa84a',tomato:'#4f9a3d',potato:'#6aa84f',corn:'#9cc24c',onion:'#a9c76a',beetroot:'#8a3b55',cucumber:'#5fa84a',greenbean:'#6aa84f',cabbage:'#8fc46a',sweetpotato:'#8a5a6e',pumpkin:'#e0902a',sugarcane:'#7db855',mint:'#45a86b',cranberry:'#c4364a',ginger:'#c49a5a',rhubarb:'#c94f62'};
const easeOutBack=t=>{t=Math.min(1,Math.max(0,t));return 1+2.7*Math.pow(t-1,3)+1.7*Math.pow(t-1,2)};
function plantOffsets(p){
 if(p._off)return p._off;
 const base=[[-15,-13],[15,-13],[-15,13],[15,13],[0,0]],o=[];
 for(let k=0;k<5;k++){const [bx,by]=base[k];
  o.push({ox:bx+(hash(p.x,p.y,k)-.5)*9,oy:by+(hash(p.y,p.x,k+9)-.5)*9,sz:.88+hash(p.x,p.y,k+20)*.24,fl:hash(p.x,p.y,k+40)>.5,ph:hash(p.x,p.y,k+60)*6.28,tint:hash(p.x,p.y,k+80)})}
 return p._off=o;
}
function shock(x,y,r,str){const r2=r*r;for(const pl of PL.values()){const dx=pl.x-x,dy=(pl.y-y)*1.2,d2=dx*dx+dy*dy;if(d2<r2){const d=Math.sqrt(d2);pl.v+=(dx>=0?1:-1)*(1-d/r)*str*3}}}
function movers(dt){
 const M=[];
 for(const h of S.helpers){
  const sp=h._px===undefined?0:Math.hypot(h.x-h._px,h.y-h._py)/Math.max(dt,.001);
  h._px=h.x;h._py=h.y;h._sp=sp;
  if(h.state==='held')M.push({x:h.x,y:h.y,s:150,r:34});
  else if(sp>6)M.push({x:h.x,y:h.y,s:Math.min(sp,170),r:27});
 }
 if(PTR.on)M.push({x:PTR.x,y:PTR.y,s:95,r:24});
 return M;
}
function trackPlots(){
 for(const p of plots){
  if(!isOn(p))continue;
  if(!p.crop||(!p.till&&!p.shore)){p._st=null;p._pop=null;continue}
  const st=stage(p),cx=p.x*T+T/2,cy=p.y*T+T/2+10;
  if(p._st==null){p._st=st;if(p.p<.02){p._pop=0;p._pk='in';burst(cx,cy+6,'#a57d4d',7,50,30);shock(cx,cy,40,.5)}}
  else if(st!==p._st){p._st=st;p._pop=0;p._pk='grow';burst(cx,cy,'#9be07a',6,55,45);shock(cx,cy,40,.4)}
  if(p._pop!=null){p._pop+=FDT;if(p._pop>.6)p._pop=null}
 }
}
function pushCrops(L,MV){
 const dt=FDT;
 const vr=viewRect(T*1.5);for(const p of plots){if(!isOn(p)||(!p.till&&!p.shore)||!p.crop||(p.shore&&!SHOW_SHORE))continue;
  const st=stage(p),im=IM[p.crop+'_'+st];if(!im)continue;
  const cx=p.x*T,cy=p.y*T;if(cx<vr[0]||cx>vr[2]||cy<vr[1]||cy>vr[3]+T)continue;const offs=plantOffsets(p);
  const w0=[0,10,16,22,26][st],isWheat=p.crop==='wheat';
  const hr=1;
  const tugH=p.claim&&p.claim.state==='work'&&p.claim.task&&p.claim.task.t==='harvest'?p.claim:null;
  const tugP=tugH?tugH.wp:0,tugLift=tugH?(tugP>.65?(tugP-.65)*22:Math.abs(Math.sin(NOW*18))*2.5):0;
  let ps=1;
  if(p._pop!=null){const t=p._pop/.42;ps=p._pk==='in'?easeOutBack(t):1+Math.sin(Math.min(1,t)*Math.PI)*.2}
  const thirsty=st>1&&p.p<1&&!p.wet;
  const n=4;
  for(let k=0;k<n;k++){
   const o=offs[k],gx=Math.round(cx+T/2+o.ox),gy=Math.round(cy+T/2+o.oy+12);
   const key=p.x+','+p.y+','+k;let pl=PL.get(key);if(!pl){pl={a:0,v:0,x:gx,y:gy};PL.set(key,pl)}
   pl.x=gx;pl.y=gy;
   let F=0;
   for(const m of MV){
    const d=Math.hypot(gx-m.x,(gy-m.y)*1.25);
    if(d<m.r){const f=1-d/m.r,dir=Math.abs(gx-m.x)<2?(o.fl?1:-1):(gx>m.x?1:-1);F+=dir*f*(m.s/60)*46}
   }
   pl.v+=(F-58*pl.a-5.2*pl.v)*dt;pl.a+=pl.v*dt;
   if(pl.a>.9){pl.a=.9;pl.v*=-.3}else if(pl.a<-.9){pl.a=-.9;pl.v*=-.3}
   if(Math.abs(pl.v)>3.4&&Math.random()<.35){
    fx.push({x:gx+(Math.random()-.5)*10,y:gy-w0*hr*.5*Math.random(),vx:(pl.v>0?1:-1)*(14+Math.random()*26),vy:-14-Math.random()*20,c:LEAFC[p.crop]||'#7dd38a',sz:1.6+Math.random()*1.4,a:0,life:.6+Math.random()*.4,g:55})}
   const isFl=!!CROPS[p.crop]?.flower;
   const sc=p.crop==='beetroot'?.82:p.crop==='cabbage'?.7:1;
   const w=48*o.sz*sc*(p.shore&&st<=2?1.22:1)*(isFl?(st<=2?1.3:1.1):1),h=Math.round(w*hr);
   const sh=tugH?Math.sin(NOW*34+k)*2*(.4+tugP*.8):0;
   const wind=isFl?(Math.sin(NOW*1.7+gx*.034+gy*.021)*.07+Math.sin(NOW*.55+gx*.011)*.045+Math.sin(NOW*3.1+o.ph)*.018):0;
   const idle=isFl?wind*(st>1?1:.6):(isWheat?Math.sin(NOW*1.9+gx*.045+gy*.03)*.065:Math.sin(NOW*1.5+o.ph)*.032)*(st>1?1:.5);
   const droop=thirsty?(o.fl?-.09:.09):0;
   const tug=tugH?Math.sin(NOW*26+k)*.12:0;
   const ang=idle+pl.a+droop+tug;
   const breathe=p.p>=1?1+Math.sin(NOW*3+o.ph)*.03:1;
   const sy=(thirsty?.94:1)*breathe*(1-Math.min(.14,Math.abs(pl.a)*.14))*ps,sx=ps*(1+Math.min(.1,Math.abs(pl.a)*.1));
   const bx=gx+sh,by=gy-tugLift;
   const isSh=!!p.shore;
   L.push([gy,()=>{
    if(isSh){
     if(CAM.z>.45){
      const rw=Math.max(6,w0*o.sz*.44),rh=Math.max(2.5,w0*o.sz*.15);
      g.fillStyle='rgba(120,88,48,.10)';g.beginPath();g.ellipse(bx,by+1,rw*1.5,rh*1.7,0,0,7);g.fill();
      g.fillStyle='rgba(96,66,30,.16)';g.beginPath();g.ellipse(bx,by+1.5,rw,rh,0,0,7);g.fill();
      g.fillStyle='rgba(60,40,16,.14)';g.beginPath();g.ellipse(bx,by+1,rw*.6,rh*.6,0,0,7);g.fill();
     }
    }else if(CAM.z>.65){g.fillStyle='rgba(0,0,0,.16)';g.beginPath();g.ellipse(bx,by+1,w0*o.sz*.48,w0*o.sz*.16,0,0,7);g.fill();}
    g.save();g.translate(bx,by);g.rotate(ang);g.scale(o.fl?-sx:sx,sy);g.drawImage(im,-w/2,-h+2,w,h);g.restore()}]);
  }
 }
}
/* ---------- ambient life ---------- */
const TUFTS=[];for(let i=0;i<Math.round(W*H*1.1);i++)TUFTS.push({x:Math.round(hash(i,1,2)*W*T),y:Math.round(14+hash(i,3,4)*(H*T-20)),ph:hash(i,5,6)*6.28,k:i});
const TUFT_COLS=['#556f2b','#6b8a38','#93b152'];
function drawTufts(vr){
 const x0=vr[0]-8,x1=vr[2]+8,y0=vr[1]-8,y1=vr[3]+24,vis=[];
 for(let i=0;i<TUFTS.length;i++){const t=TUFTS[i];if(t.x>=x0&&t.x<=x1&&t.y>=y0&&t.y<=y1)vis.push(t,Math.sin(NOW*1.5+t.ph+t.x*.012)*1.7)}
 for(let sg=0;sg<3;sg++){
  g.fillStyle=TUFT_COLS[sg];const h=sg*3,sm=sg*0.5;
  for(let i=0;i<vis.length;i+=2){const t=vis[i],sw=vis[i+1],ty=t.y-h;
   g.fillRect(Math.round(t.x-3+sw*sm*1.3),ty-((t.k-1)&1)*2,2,3);
   g.fillRect(Math.round(t.x+sw*sm),ty-(t.k&1)*2,2,3);
   g.fillRect(Math.round(t.x+3+sw*sm*1.3),ty-((t.k+1)&1)*2,2,3);
  }
 }
}
const MEAD_C=['#e0405a','#f6c93a','#f08fb0','#fff0e4','#d96ad6','#ff8a5a','#9ec5ff','#ffffff'];
function drawMeadow(vr){
 // swaying wildflower clumps scattered over the whole meadow
 let i=0;
 for(const t of TUFTS){i++;if(i%3===2)continue;if(t.x<vr[0]-10||t.x>vr[2]+10||t.y<vr[1]-14||t.y>vr[3]+26)continue;
  const sw=Math.sin(NOW*1.6+t.ph+t.x*.014+t.y*.01)*2.2,big=(t.k%5===0);
  for(let b=0;b<(big?3:2);b++){
   const bx=t.x+(b-1)*5+(t.k&1),hgt=big?13+(b%2)*3:9+(b%2)*3,tx=Math.round(bx+sw*(hgt/13)),ty=t.y-hgt;
   g.fillStyle='#4e7a2c';g.fillRect(Math.round(bx),t.y-hgt+3,1,hgt-2);
   g.fillStyle='#6b9a3a';g.fillRect(Math.round(bx)+(b&1?1:-2),t.y-Math.round(hgt*.45),2,1);
   const c=MEAD_C[(t.k+b*3)%MEAD_C.length];
   g.fillStyle=c;g.fillRect(tx-2,ty,5,1);g.fillRect(tx-1,ty-1,3,3);g.fillRect(tx-2,ty+1,5,1);
   g.fillStyle=(c==='#f6c93a'||c==='#ffffff')?'#c98a1e':'#ffe9a0';g.fillRect(tx,ty,1,1);
  }
 }
}
const FLY=[0,1,2].map(i=>({x:200+i*260,y:140+i*90,tx:300,ty:200,ph:i*2,col:['#f6a6c8','#ffe27a','#a9d6ff'][i],sp:26+i*6}));
function drawFlies(dt){
 for(const f of FLY){
  const dx=f.tx-f.x,dy=f.ty-f.y,d=Math.hypot(dx,dy);
  const vr=viewRect(0),vw2=vr[2]-vr[0],vh2=vr[3]-vr[1];
  if(f.x<vr[0]-260||f.x>vr[2]+260||f.y<vr[1]-260||f.y>vr[3]+260){f.x=vr[0]+Math.random()*vw2;f.y=vr[1]+Math.random()*vh2;f.tx=f.x;f.ty=f.y}
  if(d<6){f.tx=vr[0]+50+Math.random()*Math.max(20,vw2-100);f.ty=vr[1]+50+Math.random()*Math.max(20,vh2-120)}
  else{f.x+=dx/d*f.sp*dt;f.y+=dy/d*f.sp*dt}
  const wob=Math.sin(NOW*3+f.ph)*5,fx2=f.x,fy2=f.y+wob-Math.abs(Math.sin(NOW*6+f.ph))*3;
  const flap=Math.abs(Math.sin(NOW*17+f.ph));
  g.fillStyle='rgba(0,0,0,.14)';g.beginPath();g.ellipse(f.x,f.y+26,4,1.6,0,0,7);g.fill();
  g.fillStyle=f.col;
  g.beginPath();g.ellipse(fx2-3.2*flap-.5,fy2-1,3.4*flap+.6,3,-.4,0,7);g.fill();
  g.beginPath();g.ellipse(fx2+3.2*flap+.5,fy2-1,3.4*flap+.6,3,.4,0,7);g.fill();
  g.fillStyle='#3b2a1a';g.fillRect(Math.round(fx2)-1,Math.round(fy2)-3,2,6);
 }
}
const MOTES=[];for(let i=0;i<16;i++)MOTES.push({x:hash(i,7,1)*768,y:hash(i,8,2)*512,ph:hash(i,9,3)*6.28,sp:6+hash(i,4,4)*8});
function drawMotes(dt){
 for(const m of MOTES){m.y-=m.sp*dt;m.x+=Math.sin(NOW*.8+m.ph)*10*dt;if(m.y<-6){m.y=cv.height+6;m.x=Math.random()*cv.width}if(m.x>cv.width+6)m.x=-4;if(m.x<-6)m.x=cv.width+4
  g.globalAlpha=.25+.35*Math.abs(Math.sin(NOW*1.3+m.ph));g.fillStyle='#fff6c4';g.fillRect(Math.round(m.x),Math.round(m.y),2,2)}
 g.globalAlpha=1;
}
/* ---------- atmosphere ---------- */
function dayTint(){return {r:255,g:255,b:255,a:0,night:0}}
const RAIN={amt:0,on:false,t:150+Math.random()*90,waterT:0,drops:[],rip:[]};
for(let i=0;i<58;i++)RAIN.drops.push({x:Math.random()*900,y:Math.random()*600,sp:310+Math.random()*130,len:9+Math.random()*7});
function stepWeather(dt){
 RAIN.t-=dt;
 if(RAIN.t<=0){
  RAIN.on=!RAIN.on;
  RAIN.t=RAIN.on?(35+Math.random()*20):(180+Math.random()*120);
  if(RAIN.on&&typeof pop==='function')pop(CAM.x+cv.width/CAM.z/2,CAM.y+72/CAM.z,'Gentle rain shower','#b8dcf5');
 }
 const target=RAIN.on?1:0;
 RAIN.amt+=(target-RAIN.amt)*Math.min(1,dt*0.45);
 if(RAIN.amt<0.01&&!RAIN.on)RAIN.amt=0;
 if(typeof SND!=='undefined'&&SND.rain)SND.rain(RAIN.amt,paused);
 if(RAIN.amt>0.35){
  RAIN.waterT-=dt;
  if(RAIN.waterT<=0){
   RAIN.waterT=1.4;
   const dry=plots.filter(p=>isOn(p)&&p.till&&!p.shore&&p.crop&&p.p<1&&!p.wet);
   if(dry.length){
    const p=dry[Math.floor(Math.random()*dry.length)];
    p.wet=true;
    RAIN.rip.push({x:p.x*T+T/2,y:p.y*T+T/2+6,r:3,a:0.65});
   }
  }
 }
 for(let i=RAIN.rip.length-1;i>=0;i--){
  const rp=RAIN.rip[i];rp.r+=dt*26;rp.a-=dt*1.1;
  if(rp.a<=0)RAIN.rip.splice(i,1);
 }
}
function drawRipples(){
 if(!RAIN.rip.length)return;
 g.save();
 for(const rp of RAIN.rip){
  g.strokeStyle='rgba(190,228,255,'+rp.a.toFixed(2)+')';
  g.lineWidth=1.5;
  g.beginPath();g.ellipse(rp.x,rp.y,rp.r,rp.r*0.5,0,0,Math.PI*2);g.stroke();
 }
 g.restore();
}
let _atmosKey='',_atmosVg=null,_atmosLg=null;
function drawAtmos(){
 const cw=cv.width,ch=cv.height,ak=cw+'x'+ch;
 if(ak!==_atmosKey){
  _atmosKey=ak;const cx=cw/2;
  _atmosVg=g.createRadialGradient(cx,ch/2,Math.min(cw,ch)*.35,cx,ch/2,Math.max(cw,ch)*.72);
  _atmosVg.addColorStop(0,'rgba(0,0,0,0)');_atmosVg.addColorStop(1,'rgba(8,18,4,.34)');
  _atmosLg=g.createLinearGradient(0,0,0,ch);
  _atmosLg.addColorStop(0,'rgba(255,240,190,.07)');_atmosLg.addColorStop(1,'rgba(40,60,90,.05)');
 }
 g.fillStyle=_atmosVg;g.fillRect(0,0,cw,ch);
 g.fillStyle=_atmosLg;g.fillRect(0,0,cw,ch);
 if(RAIN.amt>0.02){
  g.fillStyle='rgba(28,48,72,'+(RAIN.amt*0.14).toFixed(3)+')';
  g.fillRect(0,0,cw,ch);
  g.strokeStyle='rgba(205,232,255,'+(RAIN.amt*0.42).toFixed(3)+')';
  g.lineWidth=1.1;
  g.beginPath();
  for(const d of RAIN.drops){
   d.x-=d.sp*0.22*FDT;d.y+=d.sp*FDT;
   if(d.y>ch+16||d.x<-16){d.x=Math.random()*(cw+120);d.y=-12-Math.random()*60;}
   g.moveTo(d.x,d.y);g.lineTo(d.x-d.len*0.22,d.y+d.len);
  }
  g.stroke();
 }
}
let BOSS_LAST_MOVE=performance.now()/1000,BOSS_ON=false;
const BOSS_IDLE_SEC=35,BOSS_RADIUS=120,BOSS_BOOST_SEC=6;
cv.addEventListener('pointermove',e=>{const pt=canvasPt(e);PTR.x=pt.x;PTR.y=pt.y;BOSS_LAST_MOVE=performance.now()/1000;BOSS_ON=true});
cv.addEventListener('pointerdown',e=>{const pt=canvasPt(e);PTR.x=pt.x;PTR.y=pt.y;PTR.on=true;BOSS_LAST_MOVE=performance.now()/1000;BOSS_ON=true});
addEventListener('pointerup',()=>{PTR.on=false});cv.addEventListener('pointerleave',()=>{PTR.on=false;BOSS_ON=false});
function drop(x,y){g.save();g.translate(Math.round(x),Math.round(y));
 g.fillStyle='rgba(15,24,36,.42)';g.beginPath();g.arc(0,0,8,0,7);g.fill();
 g.fillStyle='#63b3ed';g.beginPath();g.moveTo(0,-5.5);g.quadraticCurveTo(5,1.5,0,5);g.quadraticCurveTo(-5,1.5,0,-5.5);g.fill();
 g.fillStyle='#c8ebff';g.beginPath();g.arc(-1.5,0.5,1.3,0,7);g.fill();g.restore()}
const DIRS={S:0,E:1,N:2,W:3};
function drawHelper(h){const im=IM[HELP[h.job].img]||IM.planter;if(!im)return;
 const isHeld=h.state==='held',isWork=h.state==='work',isSit=h.state==='sit',tt=isWork&&h.task?h.task.t:'';
 const dropB=h.dropT>0?Math.sin(h.dropT/.26*Math.PI)*9:0;
 const tug=tt==='harvest'?Math.sin(NOW*20):0;
 const yank=tt==='harvest'&&h.wp>.68?(h.wp-.68)/.32:0;
 const hop=isHeld?14:isSit?0:dropB+(h.state==='move'||h.state==='to_bench'?Math.abs(Math.sin(h.anim*9))*5:(tt==='harvest'?Math.max(0,tug)*3+yank*6:(isWork?Math.abs(Math.sin(NOW*9))*3:(h.wpt?Math.abs(Math.sin(h.anim*7))*3.5:0))));
 const dx=Math.round(h.x),dy=Math.round(h.y-hop);
 if(h._sp>18&&h.state!=='held'&&Math.random()<FDT*8){const on=soilAt(Math.floor(h.x/T),Math.floor(h.y/T));fx.push({x:h.x+(Math.random()-.5)*10,y:h.y+1,vx:(Math.random()-.5)*16,vy:-8-Math.random()*10,c:on?'#8a6a45':'#9bb85a',sz:1.6+Math.random(),a:0,life:.35,g:30})}
 g.save();g.translate(dx,dy-30);
 if(!isHeld&&!isWork&&h.state!=='move'&&!(h.dropT>0)&&!h.wpt){const br=Math.sin(NOW*2.2+h.x*.05)*.025;g.scale(1-br*.6,1+br)}
 if(isHeld)g.rotate(Math.sin(NOW*16)*.16);
 else if(tt==='harvest'||tt==='tend_tree'){
  const dirS=h.dir==='W'?1:-1;
  g.rotate((tug*.12+yank*.28)*dirS);
  const sy=1+Math.max(0,tug)*.08+yank*.14;
  g.scale(1/sy,sy);
 }else if(tt==='water'||tt==='tend_shore'){
  g.rotate(Math.sin(NOW*9)*.09);
  if(Math.random()<.16)fx.push({x:h.x+(Math.random()-.5)*18,y:h.y-18,vx:(Math.random()-.5)*28,vy:-12-Math.random()*22,c:'#63b3ed',sz:2.2,a:0,life:.32});
 }else if(tt==='plant'){
  const sy=1-Math.abs(Math.sin(NOW*11))*.09;
  g.scale(1/sy,sy);
  if(Math.random()<.1)fx.push({x:h.x+(Math.random()-.5)*20,y:h.y-2,vx:(Math.random()-.5)*30,vy:-20-Math.random()*18,c:'#a57d4d',sz:2,a:0,life:.3});
 }else if(h.dropT>0){const q=1+Math.sin(h.dropT/.26*Math.PI)*.09;g.scale(q,1/q)}
 g.drawImage(im,DIRS[h.dir]*64,0,64,64,-32,-30,64,64);
 g.restore();
 if(isWork){g.fillStyle='#fff';g.fillRect(h.x-14,h.y+4,28,4);g.fillStyle='#7fd48a';g.fillRect(h.x-14,h.y+4,28*h.wp,4)}
 const sway=h.state==='move'?Math.sin(h.anim*9)*2.5:(isHeld?Math.sin(NOW*16)*4:0);
 const carryY=dy-82+(h.state==='move'?Math.abs(Math.sin(h.anim*9))*1.5:0);
 const _ccl=typeof ccNorm==='function'?ccNorm(h.cc):(h.cc?[h.cc]:[]);
 const _ccf=_ccl[0],_cct=_ccl.reduce((s,e)=>s+e.n,0);
 if(_ccf&&(IM[_ccf.crop+'_item']||IM[_ccf.crop+'_4'])){
  const cx=Math.round(dx+sway);
  g.drawImage(IM[_ccf.crop+'_item']||IM[_ccf.crop+'_4'],cx-18,carryY-2,36,36);
  g.font='bold 11px system-ui';g.lineWidth=3;g.strokeStyle='#000b';g.strokeText('x'+_cct,cx+14,carryY+26);g.fillStyle='#fff';g.fillText('x'+_cct,cx+14,carryY+26);
 }else if(h.cs){
  const cx=Math.round(dx+sway),sim=IM[h.cs.crop+'_seed']||IM[h.cs.crop+'_1'];
  if(sim)g.drawImage(sim,cx-15,carryY+1,30,30);
  g.font='bold 11px system-ui';g.lineWidth=3;g.strokeStyle='#000b';g.strokeText('x'+h.cs.n,cx+14,carryY+26);g.fillStyle='#fff';g.fillText('x'+h.cs.n,cx+14,carryY+26);
 }
}
const FICON={};const FICON_SRC={"sugarcane": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAACL0lEQVR4nO2UXUhTcRjGn7Mdt3mmbQtz4EQKcstieZHC7IuQSFqjbZZRUaNuEroI+rgU74wFkgUWRXgnjcxWRJKzFjWJtkGt0dxyc7XtDE075cplNTv+Y162JbPuoufiuXhf+PF+8L7AP6vjB7aQfHHBn8DCobNk6z4pzvccI38NtJhXk3gyimUlSky+YXPy1FJg1lYL0a7VwJMewgzDoOvkfYqmaRzdrSbX7MEFFl0ozGxsUukOSzCdGoGO3YGr/XfQeWkzqamugLZqEz5m7AO37j3ZVRDwyJ5G0myR43P6HVIjy+Fw3kSjcSW21dQhOvsatkdOKJl5/aIVtrXqeZ1ZLpjjP6GvJwKhoAKJsRR8HIc124VQqAjCwXk8HedQSRS43Hc3t2WDvqlhQ630omb9t/qW+nbY/OfwoDeGzgtn4H7pwIcvDJKv/KDUWmCSQizoyDgDcYZlk3zOUsaeWYlIUgr/xCBAFSP+nsDbH4LpkAqi0hWIDEkxHPVCUryq4foNu/t3ndFZ22syVPJUGYqEYgRYAaYCGYhFRTh4ohYcxyHkySAZmoB90EcBvkXnLciapiTNMlIRFOVl+D4+jVF/AIGIG+vUWogkCszNivFwNHyqkAXSWevofUzxPE+stuGFEXS37ScG40a4XriQCP7AzFcWkbdsVyFAKl8w8bybyMqr4PEOwB2bQvvp2wUfAJUfeIUQQiCTKSGvbl7SNeVVi2lnXdDVkfeb/Bd+1U9f+NFP+kslfwAAAABJRU5ErkJggg==", "mint": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAADC0lEQVR4nL2TW0hUURSG/zPnzH3OHHXGW05z0KyRUaZEMJPGtMRblJkYkZIUiFJ0xacKqrcUeii6UC+iVkREGVFWWlCRpIaSkKmN5IhKTRo6zRmd2zmhMJY6eXnpe9l7rb3Wv9faiw38b0zmhHcriRctFWAuiUktuWAWFArFrC+tYPOPZQtuL8/lmCCG8NsquQg+XoLiqgxh2s6uMPt2H2a1u05tmLHnM5vo527LQYEnCQwMc3j1YhRMOCClSEhpMUIVFILCZWjrtIGNEuFSWTOxZIWDNg9GbAIUtAIhoRSy06NAMxP42DKEYZsXTx5aoFKKoaT/PMHfUAtukHnR3fMNA4MuaBka/RYn1KoIpGzhkbjegH6WR3efgAe3+xEIYr4j+1CuoF4lBimZxKTdi9FvHhgTaSQZNKir64KPV4HjnFhjDAK7Tgu5WITGmp7vXU1dETMF+YUSTPHy6fX5tUZCQnrBjXsRxwIpmxi4JmS4VT8IiZKBdjWBo8fiQZFB6Ou1wutyIyw+OHxBy+nH9c4dSiOcoyRuVj4iYvNMYzlbE0IsAw6MO0bA8WMoL0iFXOHG+z478rOj8bDJBdsH5f3mqw1FC1ouPJ0l0MEeWK2TUKlUKMoLg2VEBuuwBanJRly7/hQROgO4MTc0GglGbRyc/VPnO990nJszA/+m99nwSZqWI3ljFBw/eQx857FWR8FkYNH1+SvWRCWAoigwwRTGJyaxKpaBMU9zdtGhsKye0iZrPUq1DI6xIShD1BCLNHhb20LErIvRx+XorauNUujCNbDZ7OBJHm3NI2ipbyf+OeVpSquLBAp2fGyfgE6ngE8NBMulkBIkmm58krCZke44UzQ0Gg9eNn5Ba13n4oInavYIr5us6LjTShRX5Qpq2otfHI/YmEj8sjtw8UBDwLw5U65+XCj0dkxBb1Chr8c5Izbtv3emmThyeYdgiCcw5XLDQwb8woHJLEsRZDJZwLO8Q9uEytoSoezKzuUp7q/Yl568N0lIK0lfNCGrNMO3LEE/KfnmFfT0H/gNNIIOQa1GXkAAAAAASUVORK5CYII=", "cranberry": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAACiElEQVR4nO2Sy0tUURzHv+feO47zbJxXjI2TNuWkg5GPTLQnFIjtLBcZbYQMQmnRLvwPghYRQkntQqQHpUEGQQ8kTawks0YnU5rU5uE8nMedO/fOPWGQaYJUmzZ+VudwfufDOV++wAb/hYNNh0c6nzVTV/WOK7+fMX8i6NhaQi9ucdKltcvtKnZWkMpJzywCvuDAXwuHjzXSeS6DlvKd6CqupvZdBRMBP4N4Sg1GZO/kGfPIyvlVmyXOb6+h9eosohkJJz1vyfOKasrJACUsRpNp9CmzcKgM8JerEBIWUVNnBWQBl8/2kzUv1Ot05MKBEkSQwZeoH2O1B+mLAI+4RDCVEqFWKdEqUDgSUbS/i8LuUGF89AOe9Hl8Px3cSqHJaGSHh8awze5EjiSCowJKNQp0z0XQXFkKDhSBmRmcyjdhPk0QG5Hx8MEIFIpNjjUZDh46Qu/bHGIBJyMU9sGmtyIEPRJEiTa3FUcbatA76UWuisOjeR6vIhI6OSXYrusYrttPVwk73LULe1qOo6isCBaDFv2zabwJ8ej56MN4Mo1YKInZe49xzmZCmBeRTKUwthACE+Px9W7vjwzbC3fT5S8LKVnvvdYNQQbCAgGbFVFfVYzTOQRez2f0TgXBExZBScJ0fBENhVaYw2l4IjzSjAJ8XATlcn9leGl6SGHnXZTRqKFTsAhw8oA092nfNygBNgu7Pge3wsmpIq3B2VpmAiczgEBw259AocGIjM6Aq6NPyaraEEKgVWuITqNhHSmpp9lsadxrNWORcojJGZx4/ZK02dy0abMWICxueGegtBjlrun37Lo9XNXJgkoaTydwMzixPHfG7MxW5VsYMUvQNj647v0N8E98B30E/ol8S/UFAAAAAElFTkSuQmCC", "ginger": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAAC50lEQVR4nO2TXWiTZxTHf2/epIn9gqRtSj9krUpdC8r6wYZtmBa9kOJ02jpB93ExlU0cY3NTGPXjQrSOIbLdeDNx4IUIKjJElDlWNC5LWVMVg7UaTczy6fumadM3H03yDHshRorFa/1dPc/hnP/hfw4H3jAbIedR8fW65eGn7x2rl3iijmMidO2omC1Xxxzc/X2fCHq8VBTFrIO/fim+69/c+MB3D9lSwqeb+xbOKRi5eVx8tdI8031jz6pOl9OO3iD4ZmA3bd026istVNfXo3rGWP1W/v6L9frnPxcOfS5y2gQrbJ38cvUi3/Yuti94ZyH60nKklMoTNUaRJON2ujDp9OTyc1g26pJMpzUMpnk4Tm4TLe934HXfIxUbR1EUHjnvEPMrhP0ZwtEMnxw5J70oWBA4uL5N9PS+S8uK5UiSjBp8QC6TpihrwOPxUFFRj+KPUddaxd7vT6g1Zp1FlmWy6Bk475YKBHd+tn7TJpvhdEvHMorLilEiQfyjYWoaqrnzz7+UlFtJTWrcDwRpa22mvFRmfCpJa3cn/ptjNH0wUCgYHf5RSDoDWiJGNBSmrqoGLZ3l4VgAa3kF8ekUF8/9xcYt79G0rJsn3v8wGFNo8STxSIKdP9vLHEPDiZkZ7t/QJXRGA0MOB1JekBvP8Oel65SWGSGTRSrJYKks4YtdvZittRhJIeU10olp5plM3Ha4eSr2bCmu0MRxRQ3Q3LwYNaTx2Ksyoeb448Igly7bUcNTNLZ1YG5YhGwycHdoBF1eIzExyeiIi7U7+ji0pUsUWO7vbU9v39VTdOWMm63Hzs7E96xtEDbb27R328hraZKTWTKZBAIZ3yMFz2iYQFChs6uZNXtOFc5wNiKun0TQF2FKidLQOJ+hv2/T1FJLVd18Ag/jLP3osPRKp2eurqaytph4VMN+dQSfL8nwDS/OwVtYF1j4YUPjrPf8Uo583C4O9LUWFP7W/6G4dWa3sFjML3X4mvA/U+w3KI/WdXIAAAAASUVORK5CYII=", "rhubarb": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAACc0lEQVR4nM2TXUiTYRTH/+++3KbzfXXqYrl0rchR60vNqAzpgxRFxLrIizCMMIhumhEru4kIJIJApFGXRl1k9nWRURdqkIozjMmaH6y1NxuzzXe6OffubTxhoGCCW+GF/4vD4fA/P87zHA6w3kUla7xwr5YM2VyQE6Wv6EiaRqvWIj09jM7nbrxttS1xJIlAze2nSIwQfHjvxnyUguXKJs1MXAK7IwzvTx4cxy/zrwpUbpQ3TwdD+M4KaLq4Fw43h0BYAkohxz5TJvhIAMU7SlD3yJ7ck80Pa8k39ywqytT4ysbgcPkhk0mhVqfCaFBg3BPH9TqrP0eVnb3YI1oNSCBA4MRg/QThIAWDJh31Xi28AQH9dgLjZgUqzx/POttygjAMLU4IbDV3HQgGonjTyaLYw2DOo0TPwRB0Gil0dARt1lEwWTRSUlIQI/zuhH8ozAp99awUHfw0csUhqIIsGOQirhPA/Qojk5GBxAlGHT5EZqJDCSc8k7fd5pzx41p+AW7OTmI4T4knDhcYrQSD/fPQb02DTq9E94OBpV2sCrSaGwqP6fJx6NlTqjHCYNtYDPupDHhcBKVlGZCJM0HTKtAZKnXCLTsvmclA70fwGh2kU1MYAY+7w31//A13KogQJWi/0bWif0VBJZOLxsyX4596bejwTqIyZwMG/T60TIwkdVXUYnLbWETOHT2MKBfEq8/j8PE8tjA07k84Xw9wbDWSlGghXDUUkpqTpQiFQnhn/wJ3JIyaPTvxcm668V9gy/TjxS1y2mCyLOTdVVXksamIYC3UVl5NJixNxKzf9V9A0d+F3JICpJYXQJamXJMB159+A/eD8ftC1X6NAAAAAElFTkSuQmCC", "apple": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAACrElEQVR42r2Uv29cRRzEP7N7AYeAbHyXd/6BIyTiGCkpCDahSBGkiFRUVKEAIRo6hERBmyJF/oGIElLShCINDSAoAGEhAQIJEhJ8OR/4gmN+5Hxn393bSfFeFCVOLEdCbLXFzuzMd2YX/uOlBwUcOjFnAIL58eOLW/BhO/D5t476wttHDXDwxKzf/+oNP3FkjGOvTjPYzB9c4ZGJul9+vsq59T7HX5/h5x86zD2zB4bi7GufaceE87W6hQmIHOOFUTrdBBKhIuLidX76d21nhM/WMr83WccpEQJ89PsGn8QbnGQMSyATE3yQ/ua71Wvbz/BwreazWZ18kIPgfLPHbiK7BDeGifZgwMxDZuqRxKnHRjlc3ev7Kvzy4CHHCJNPTrP3xTnan17k2qUWyUYyNgREcqLR7XO1G4kBph4ecrJxWVsUSiLbN8X0mZcYOf40KTceJkjGyWDIbWyBYd/uHJLYpTtdVwCeq9WNjYJovHOBUBETx2ZRbggCmz+utMrbzcyjIzQ7G6SQWOpF5quZv71ezDMURwrv7cstJl/Yj4H255dQFAJWrrQQYEMStLqbKAgRS3d3KRQCi6TE9+e+wCRsIQlhSC5QguX1AQpiuSOsnIgI2pKySQGwMAnsMq28mJmECz6McUoMS18p3KM2i6ttfb3W57duryQqr7SAhGWudjZprvcJBBQCofR5oD7GN3/e7mPl1maQJ9q9CtH9ks7M7BlBhmZ3gxBDkbZMoxcLtSqSv2exP8z/IWGWegGXKhudTZa7/QJpE4No9CLBkKfE3MQ4p1ca9396C7XMr8THy54lEqa5ERHCyUjlFDCzE+Ocbi2xuLqibd/ygeq434xVrFDUwYkkEW+FHcRT2SjvNn/ll7/Wdv6fLlQzL9SyOwY0X808P143/+e6CWFHM5EuHeS/AAAAAElFTkSuQmCC", "orange": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAACmUlEQVR42r2UzUuUURSHn3Pv+06I0eSU48dYo6KWoFktWkQEUX9BbVq0KCiLAiOIti2iReAyiT4sWhVE2xZBG6FFQVBpkimlpI3Z+EGUNe+8954WU5vUTIjO+p7fee75nXPgH4esNCF7eJOKV7DC6K2hBfnBSsUOHClHgDuXvyz6ZlnBEx0pLSo82lZJy064f/srTds9fonPmeUEPXB6fzNSVIYfC227lB1by5m890ZWRHj3YFIjB+5bzPORPNnpiPbKAsk+R9mzz39vyqHWpHbvnSfdkmBmxPExF9AzlABRTjbHVNfFpBosH4Yc5/tCegc+y5KEnR0pPdMakW5JoCqkmgKCoMgpI1iBzIaI1Y2rIJ0lY0fpTkQYk9LrL2dkUUGryrp0hNgE3gEqJLMBazZ6xArUNkN+Emqa4Ps8a+onCWQJU45tqdCu1hhjDPnBIigIigJS1wg1GyE3Bh170OGnYBVjDBf2zHO0fa0uIFQP3oB4SLUnIHbgBMnUoxNvUTySaYAnD5CqDBqGSKkcKrKQMLCgDrCG6f6I6dcOEPz4KCCYmkZ4P4YC2BAdf4dqScL6RUyJPYQG8jlLy25BnYKHUnFFc2N4IyWqibeggBGM8RR1kR6GBqrrImKFwUeG/GsHRpkdLpGiinhFBRRBrCU/UuTTB0sY6ELBKy9m5dzDMpJJhwnABSGFOU/Zeinti4AYiKZjxBqm3kQU5i3drwKuvZiTJQe7s22tXtxXYCoXoKpk6hy5iZDqmgKqwk9EJsYtPcMhVwdmZdnzdbitQs+1Rqg1iFdqsw4Xw1TOkq5yiIWzD0Nu/rYlf7yHxzsqtGtz/Guo8AiBGCwxlwYS9P5G9lcH9lh7Sr0qBkUEYhWMKDf654T/FT8A+wAP7e2TSeUAAAAASUVORK5CYII=", "lemon": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAACbElEQVR42sWUvW+NYRjGf/f9np62p1rVNmhzukqIhhhomMRHLMJgYvAHGAzSmCxiIBEaCYuQ+AfYmByDAUOlgs23Jm292tJXv877vs9laEOEU4dI3PNz/577uu4P+Mdh9TzacqxPHoFygWDoyrOaeV4P8PHlp9ZWcnbub6fUDMdvbdemo+v010CAytknNjmdsWHHCp6+XSBfSj20pfcHcOFP/Bm6M02WBUD09K9g/XBZqE4PT+7tUbEYsXdfOyjgJm7eTigQcfBQF9evjtLc1Myley+sLuDMo20ynKizE1cg4CCoxjENa1aTfYg5dWqEi3dH7LeST+wuC6CxeytW2oAwLHlAno9RXN3BxNBrsiDcfq7nJ+C9C33q37mKxvIRJCPMv0LpOCEdXdQjp9jWwOdXCXkIy8/h3MN+RR0dCGhoP4CZkyX3URoTEGYCi0jjKabeTGNA+fDz2pKDwBEg0smbeGMX4CgELDKwCAQyoSAUFWpLPrGrV4WuTlAGgUVsukBQAma4jHy+SpYkzI7Ng0UYWmawXVTHJ4AI3MGMwBfcAHfkTp58wcypLggJWrvbagNDcMxFNf4IZpg5yBCOmZGOxRDB5MsEBdG6tpnTZ97VltxSzEjnREOTU40nKLS0ICAks4vfRk4yMg9uFEvO8PAsC/Llu/zh1maV1jRi5kggM0zG5OtPSzIMdzh/bZrByrtfLsW3Cgd2l7VyYw9pPMHHl58wRbBkupmBQWltE0EwWKl9vr733QNpMsPUmxlGx6Cn28CMqGDgYnzKuHFuFJfqP7ADe8rKc+NC5b0N7OlVCAaIILhYeW/8j/gKOKkPHsmohb4AAAAASUVORK5CYII=", "peach": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAAC/0lEQVR42r2UT2hcVRTGf+e8NzO1bdKYkmTaJpM/0CYSW1pdVMHiVhB0pVawVVAEpVIUXBXcKNqNLtwWqZoiLly466ZoXQiigoag+dMam07mT2cyTdK8mfcmfe+eLqaIyZRSRTxw4R6433e/e893DvzHIf8UcPDpEfNUcGb88vV8G17vBn7+UJ99f+pRAzjw1JAd/fiwDezr5NmTOeLY/TuFLxzqtZQPtSf6WZi6zjMn+pmdW2fi9R/lnghfGx+2008eZkt3BpfAH5N5Ppib4rfcdgAsga86hjj96zyfzCy04f2/J6+O5+z95x7jvt0ZEGXq/DSKkG6mOZPeAwieKoEzPjr+OHruOzvz+0bSv5KXR3P24dEjbMv6eIPDxKUCjdmAi5PzHHlkLx2DWxETwsU64glrxYCOPZ28MfEtn85clTbC+nvHzM+mSY8fJJ6eIlqso5kU6Z4UXk8v4vnE5RIImED1pwqCsLU7Q9e7X0pblVN9aVQEW62BM5qNhEx2C6iHdPfAji787K6WhJvG9uw2QBBf223zygMDJiKYCUm+QFRscOVSAUPw947B8hLx3DRxpYytJ4AhBqaOoBLy0li/bVSoggkIBmJcnlxk7OEhzBysrhDXlsAMaC3R23vXgovKRoXmIMyHGAaqqA/pvgxiRlwpgQOnStJ0gNAoRASlEDCq1RVINj3ZORBfiYoRKISRA2dYHMN6jN2MkfUYFWudAZwYApg4nGwiPDt7VW6UA26U64QLASuJ49LFK4SLEYZhAlGhSVQMEYGg3KBcrVGuLDNyYJjPZvLtVX7nws+ICGuVkP2DPcxW6ngpj6jYpFlsYJ6BCGuVBiiICNndOzn5+YU7D4eM57NUXSGT8lHPB4XVYoB6gqjevqwBqogK4qArez+pTbZp68Vj+3bZWw+NYg7U8+jt7gQEs9afXast07uzi7fP/8AXf5bv3ssAE3MlSalnJ/aPcPl6hCUxzlqW0pTH8IM53jz3zR3J7ml8vTg6YL4KDuPsdF74v+MWuOdLGK4MyrgAAAAASUVORK5CYII=", "cherry": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAACgklEQVR42rWUS0hUYRTHf+fO+H7euT7S0CzEil5KaWRhiwhqFYW0imjRIghat2tZRJtaFm2DNtEqhEgyIuhBFtomtIdlMpPecUbzzn1897QqEMvK6qw+zvc/P86LA//Y5GcfvUfWaFdPM9npkBuXnglAp23ri2xWVgQEOHt9n+a9AlNpQ8eoR8HLc3ng7cqBAF0HWlVeztHVUcbwyDzP3fyyMdavgMMDE1JbLkznzO/Il1d01FRq/8E2HRx3JdlYQeLXBS0P7OypY/zpLACGGCN/uQJ7mhz99t5aa+uJoxt0xbDu1XVLgnevdXTFJW/psZf4krHS05zSPwbuqHM0+EG/ht674jSWcqihUfudBl12D69t2qVNbg5LhOttcwTzPvs/VXFmekwATjktWmuSjLR7FNIhV1v7sOwy7j1+wsnPY7Ikw65EEXuvXGTjmnaidwU0Z0jGwnlnnXanbN0gRRxoa6V3spTT1e3UH+qjZnc3ZVZicVsAOp1arSivoGzLeuz927kw4FMIfV57afxIKYmFKquIlt6d9L+yyWfSTN26y8THCZz6FHuClD7MuvIdWK4Wnhdwf99hSotL8AIPjQWsiHwUkygSxv0Qbt6mtaQYRcnm8gBk0u4PhiLwKv0Bo8pC4KMqRBKTDiICFFUliTIZBszGBoMwZwxTxjCXEHyNFwMfzbjyfsGQiQKMKq6JyIQxmRBWr2rggetKorGSME4w+sVnMgiYMYZ3fkRVUzNPZ2eXDmUokSOrFo/mFxhdCPggsLllFXdn3gBwbmxEphyLOsfBUyGudnhbrRwfHpSfnq9tTkqPFddTiCJCDHdMnmeuu0jT7diKChHCsDsj/G/7CsFpHHL7wk7rAAAAAElFTkSuQmCC", "wheat": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAACcklEQVR4Xs2US0wTURSG/8uU6fRBpqVALY9gwRpsIhE0AROjkEhcaEJMDLrQhTFGty5M0AUY4mvnAl2xM8awYVejokZdEFQUKKLYaivY1EH6LtMOfV4DiybSGUE3+m3vPV/+k3PuBf53yO8Cvrh9jG6t0WEpxqGhXoWKzjvk3b3zdFnIoePikGytotD3vJf6nRMAk8FK1gC9PoFolIORTwJ8O3YfvyFbWyKXcM5xiSbCAjKEIhRMobHZAjHNg9AIGEa3Jlt41k/f3u+h6+tlhZLgRilJIJ0rg1pnRjIqQq3WgCEqTLyax9jgPip8GIWQ5ovyyApbz44QlUqNTDIMg9WCUk6DuTfTECUW9vY2NLYdwMKSBqYSw8ZC8cmFtTbyK2kQhgGXDmI5mkIqmUX1ti2w2zn4Zr6izpgFKzk3Fuq7bhFx/DJ1e7NwOf0orzQhEgyh6+RBWK1mfJwS8NQxBrAc9pwbLRqM4pTnhk/TT7MuSFIWi99FnDjVAq8f+PHFg3qrDslEDlV1O9HUM/iLQ6W0h1odgZY3QK2VYDSVYfjuNJp26GGpLoeUYmEyG4tkqygKv/klrKQYbLdVYd4VwK7WOvCVWlgam1G9/4piZ7IHj/s7aILVo7bWCK/zM8xVNejsHSnczY33UWbvwOZeyuTQIWqz2+CedeP1mB81tRXovv5SMdF6ChenZvpofPI9GirLwXA5xGME+cgi7Gceblq2SmGxW5oHCEtLEZMSiAREZDIp+LxBpZkpUhA+uHmEMiVq5MU8xHgeLM0jHA78vfBwr4N4JjyIh2KgGh6CLwaz2fLHQlkc17rpo6tHi36Sf8JP6XbqvCYzjOkAAAAASUVORK5CYII=", "beetroot": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAACUklEQVR4Xr2TS0hUURjHf/fOnbkzNmq+xjRttDAlSbIiiYRsoUJMJEm0aSetQgoCCYI2LgpcFmG0lOgBLaRFVIvsQRZFT5vMB5IPGBscG8d53ns9MYHBbbpmIP2W5+P7nf/5+A78L85fPyJOXW4Rv9/Xda1ZnL3anHG+jGwVsGxLNsUehdqO0p/NHT2N4qb/uChxZVFd57FqQ7GqLATiyF+huryIhcN2UbUxm8krIcJbBSPBKUuhZcKSihSBT0mSzxx0n27ge0RHvNcpWqcSDOiWQsmq0tbTJGqWBLGHEqrPSW6/Tuykgm5I9PeNU5dXjFK+xKIW527Pm18ey4T5ZW7G5lP4R0PMBmLYDJm8GRdPBmbZ/NZNqU3G8MgmWRrLhGkOdO4X214bSDM6T9vjuIchNp1C3qmguGy87H2X0W+ZMM2jS48lJSizoTAf7Z7GrJGgpHU9R9s2UVjg/OO0Vkx4bo9POELzTMWXiKR08OpUlOUi2RSihTrabug9MWByZKxN395joqHKy8fhL0yEwtyPhClUDG4FP0sEoelgvSjIdXLnzKDUqO7LWHCTvbfeJ7xuJ7sa6xmf+saEf5yR6CJ+e5TbQ69WfM0ypoQqMmqOmxfPh4hpSWQEDiRs85Y/LQOTcGwhTMpI4pRtIAQxDCY1DUnYMjstMAk1RWU6kSCa1HGrdpK6wVzMwOPIWrUwYy4XalvEh7kICUnDYbNT6crm4uiDVc0vjWkPu6paRSiqcSMwKHnVPCoLcv5JZqI9Z4forjm0+un/jc7tvrWTrSU/AAny2eX2rcB8AAAAAElFTkSuQmCC", "potato": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAAC40lEQVR4Xt2TXYhUZRjHf+ecOXNmRttxP87o4m6u68Iu2cfFRol0syhqJawI4YUXiiIE0U1aBBLd1FUEGUGC3XYTKRKUXVQU4Vq4sEl+Qu6us2dmZ3acPTvnzMz5eM/MK55oIU3Xy/B/9cL7PD/+//d5H/i/S1nJ4OnjL0vXqeP6Gm+e+nnF+gcW/P7JuBzcnCXTmcNZtFmq+DiVRS5fsTl86rcH9qn/5fD8x+My169g5PpoJ7IIAT3rVtNSVBo196GhEvfeTpzYI0eeX4/A5NrFa/R06yQ0DRGqqLqK0ZF6NODn+5+WY9ufwtzYRaqrj5Q0MNdmUREsLQbM3CyzukPBSD0cuPwWUye3y5EtL1LIL2Fu6GepOIvvumQyGZSExvT1Mlcuz2NZNZRukxdeepJE06HQ1Dny3ullTnz44o1tcs/eTUSAkBLfrqHraQKhoGo+1ozPfKHG5IVZdu4e5tnRNXRvGkEnYvaqxfxNh61vnYlZ8VDaosWcZTM1cQsChWQqRRiFVEohN/5Y5Ifvr+P5LkffH2PHgV1kcsN89+V5CrMLJJMKbU3w0Wtb5F1WPBTba+E7gnX9WarVOklDo1YVFK0Glyanef3dHawf6GXyl6tI3SKphTw32ofvBkQiwvfaBK2/U8dAJYBi3qYzl6XZjKg3BJHnY9shO3c/Q+/QRoJAMDw6RDV/i6ZQ0DRJV3eWmb+KlIp19GQrBsaR3/nqVyXwDPLTVWq2j6HptBQDu+qxYbCLWt7idmEBu1QkdCWRECS1BOe+vkhxziPboWOaPTHwvh//7bFxqekqpYZCeS7PK+ODVMp1evs6MVapqKpGFCgUrCpBU1ApN1jTsYpXPzgXs1bczW/eHpMDm3N4YcgTmQx/TloMDK2lvOASNEPaoWTfpz8tc+7blHvlhBkuTZVIp3Vcp4pppikXHLy6S0OkOXTyx3+ZWtHhP/rs4DYZhj6NqI0fKnx4duKRex9z3QHKAzzF1si+ggAAAABJRU5ErkJggg==", "onion": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAACIUlEQVR4Xs2TS2gTURhGz+Q1eYc0qa1GjFARRVwouImCUEU3aheCC1vblVQLBUEQRNzUpSiuCmqriIq4UsEiLtSdtKCIrqwPotaahpDJe2aSzOSKQgshD4hu+m0vnPud/78XVlMmHpwW/9Xn3vyZFcC128ebwmyd3FBTCwxdGBAH+kMM77slTT0bFTnD4OzhaWmZY+kEWC5Auary+l2CySdDomz01sH+pKOGSlZj7QY3QdnJ46dLGKQa+nTUML6YQbIK3ieK7NgT5eXN5yuqHUfMXRYnx2NicORg02Usp6Vy9u4hoVYl8skMnlAItAXGw2F008b9NnUagItTx8S62BZyqgO3Q6b6dR6XR+Z7PElRLxGbfNFWs2GGgY09KKUAgW1HMKw9BPt2gssFpoHNDneGd7dVrgO+Or9fFJQSRv4z6dmHhNZvR/YHcdhlTK+H4BovEYfZRph6YKlgJf8rCwbkFr6QnJ2m8O0taqmEJxBA1wwsfj83zh1t2bJuhmbNRk2vkf+UQA55kSplNLVCRclhNUyKaR2n34fpDLZsWac8MDkj5TM19AyYKQ0toWBJK1TSFVLxDKmfBaqmjaDeWrthyx9/ZOn1yXRp0t8tZ9NZnD47aaWKy+9mUyTK3lNXWm66ARjt38XczBv6KjbcFhXJ7kPLC7q6Q0Q2byUyMtH22TQ9vD42KHCqjF59JH24NCa6wz7sXi/hExf//autmvwGqTDQ5RLYJfYAAAAASUVORK5CYII=", "greenbean": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAACV0lEQVR4Xt2Ue0hTURzHv1dbyy3X8zZ6jgKh1QLDqFkWI9bIF80F1h9jG9SkRA0qLIqov8qKBBEiomLWoKCHw8eEsJFbTlMc9lDYkjXXSodYbTOXQzqxK9guzhrrn+jzz+Eezvmc7/mdcy7w33D8oYbEbkZblcv6ToqyaiUjuWAsnlWWkqj54CUVcXlHmOG2Th/T7ruiILrnRSx5wsJtW3gQLFyAOvthslw4Dzn6XSRdGIZBVk/FhkpYyMEPBIdCSOMAxnMWSiLhwai1sWRRZnTEo/ZZCelxeLF1/SJY7Z8QDglQpF4CndRA5VVmkxwJDddTJwxGJzUnriGGvadkhM+LgE7ng0/z4BwIY3PmXHR3+KGpkpNoojOahulgcYW3HcfI9+BXtLUOQipdDdPjD9Br1+KW0Y1AIAJloQg1N/vATUuF+eoL1i6nhZWPVGTTOh7IBIUOmxvvPQEoFCI0N3pwslyMhpaPGHz3BatWcDE+mQKaXooH5xt/X8Ms7UbSU9dHKSt2k+ydQnT3foamOAOON8Mwt7jB4XKwP38lfP4IqkubZsiisE45KrtoUpMNWQJY233QqkWwdXpgsXrAmc9F+52XlCSThvNtYNbST6+Sd0JOJr6FsIzmQ5WfgaHgGLrsI+h3+uG4/4oZ1/y6lPQODOOs6kncdKyE5mutlFi8GAWFa9Dm8MJU78JoaBwkdarMNyyHSIgaQ//A5J8uxhRH7+lZT6isVkEKTmczfXe7yol19AjRXJYn/0PQVf2aXHJdRrQ1suRlUXIr9jCCHQe2/53on+MnDlLbeKGrlH0AAAAASUVORK5CYII=", "sweetpotato": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAAC1klEQVR4Xt2U3WsUZxTGf7OzO7szSdZko13NZpM0rLW0VogBA20CFpuq0C+U4IWtV63gpf+AeNVrrwr1Lyj0oqBQKBUrFkFolWChxbrp5oNks9mZ3Z2dnY+dmZ23NMLSuBq8bZ/783uf857nHPjf6vqJD8VXswvi2QbjL9PxtWMfCFkRvDrYRzKdQFPi9Mspfn1i9pRLuwGvHp8Tx7J7mTo0Rl23+avqkdXiNCyX5Q2LL+5/31P/QodfFubFfG4fR+ZGMZoR9obgQJ+E6bgUqy7lIHqul+cCb753TuRHNBZXdGIPq/i+IAwikkN9rJZdVsyAtiR3gV9PfSLk/hSf//yN1AO8c+a8ODqbI6FKMJCgtNoiOxzHcgIeLVeIE1FreXhhh7OjM+KtQZXDB/u4s2RsP7DjD258/KmYzPUjVInAbGO7IaqmUKlYVOsOd0s1IhneLWQ5PTdOS2+jm01Kmzbnfvxum9V1eHXqjMikBGu1FukBFavloyUUiusmG4bNk3KT2cMHmJ96hfWKxeOSwVBWxSpLNP2w234XmN+TIJ1OovoRYRRSb7UxQo9G0+PhaoOFmTyFiUHUYY38Ho2lP6r4myH3lnXS8UQvkKBJINKUTQfHD1ja8vFDgeE0WJgeJakpuEKwUqxjOxFKJLB8DzkmkVSeAV6Zfl+MDQ/wy+/r2K6MJAs6okPDD5jMZXi9kGH/a4M8frCF3QxpE+IRY91wUSQJuRPb6dC3Le7/aVNy4Ggui6ok6NhNFlsWJw4NUdNbNEyXwBeo6RiBrXD7tzXkSGIsk+DivW+7w911U64dPyVOvjGB7blU9DZ7h5I06gFrukfRMBgfSXHppx92MHbd5REliRME6KZHsdZmcdMk8iK0lMKb+QwPOk+z92+9EHj97Y9EYX+Gu4+2CKN/AitQpBhtyUcWCp/depq7l9blyXfExYkZcWF8dvtEXZk+3XOq/pv6G2CWQL+YSrqeAAAAAElFTkSuQmCC", "cabbage": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAADlklEQVR4Xr2UW0ybZRjHf6Xf1/ajB0oLPXAQtoHlOKcggU2UROM2Z3QYI8YEncwEbzQeYtTERI2aTL0wS3AhJltC3IWbupixTYcmc8GMzaCwwYoFRkpRzqWUHiiU9jM28YsEFrML/d++7/N7/s/hfeH/Uvu5Zvm9Lx+VbzWfsFnA+dFWORT1I4VXce11yfsaLWwvt7OiyUSn1/NMWZvqZonS/nnQce1AytG7b/QyPRMiEBR58/VqnOYcjh4bZ6BnjPPf9KVCWtqbNnWvAFvbGuTV5VmePlQn2x0CU9NJKrYU4gvMQVJke40Jq8bMi09VceCDBnn//XHe7mzeAE0BPzn9pHxnmYmxqxGG+sLsuteOWhQR1CrMOh2SqMUzGKB6l5FgJMhdtzs5/vk0ufrQhspTwJcf+ULlNGbjm49TUWnFmStQYLEyMT9LUb6NBXw01JXQ1TPPZCDMZGyBwf4oVz3+zYFHzrTIv97wMjYUoXF/HrFVgTuKS5iZXKD7lxsU2XOoLXcyPjzPz70zaKNaHrjHis+9QtOhB9eVnXLo8YTRa7RoEgmQl9m941ku/+bGkWVlz84SLKZ0DrZ28di+YhymXAYnA7iqJR7a64RIgIMf1ynQFPDwqydVklpNaWUmZXl7CETGyLVYceXU0N0/wfHT18lwyMytBBAMEYoLdKyE1ugfWmTck+Doaz3KGilT/v6ij/zCBNvMD+MPLbIU/50fB8+yoyKbF1pLyc+TMGn0rK4myDTLXLi0yLAvRmWNtK6PymLXV23lvuqdTAQvsxyb5TZzGZJ2hs+ODJJt0WAr0CNpRLRiGm63jKRNghpMBhVNb9XLJ97vTrlUgDodbLPXE4x5mQ6OkuUwMdC3hCEjjfzyNLKzLNiMDnqngkSTUfSCgCQmSahlsrLUiksFWJJXjsloYNTvRlwr5OuOEQKRJarultBpBQrTi1gLg2iMEfHAVCiOKOhZCAt0fviD0kMFuLAcQSDM6MQkPm+cxt21eP1uFmOzVOTWMvtHlE9PdWE0pFPk0rKWFEg36Wh77rt171oZyk99XuYYZmTYS3FxBm7vFRw5Nh6vbWFxBs71XCS2pCLdbCGpzcecY90A+0sKfeRah2zbspVTF77CbrNS6SpkeSXOpZ4B/PIw130yx1769qa/zN9SLlw5+YpsyjCTUVpOZ98ZkmEYnRtDrTPw0fNn/xW0qY4fbpbb33nilj/V/1R/Ai0OVkGS81L5AAAAAElFTkSuQmCC", "corn": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAAC1ElEQVR4Xs2UXUjTURjGn/+c+/5yc1ubJrr8jlEgkRB0UVRaeKMRZBlFRIQlQVIKFRFERJKC0seFEFgW3YiipZCBFxqaMhLdUNPKbHNzX7bv7b+d2C6k8Z/YXT2X55z3x/M+7zkH+F+0auoiqbywtjLYPdHEKJztv0TsCxNwTLcy9thbAf2h1Y0jS90XCE9oQdA7jdl5GeiIn1G+pUOLL4rG2nISHa4g2sIAlGV7IRRLUHV7gOKJ1Qwg9efK0GwH2a72ozTzemK9ueckcQzN41n9LoR9DoQpDmi7Fes2D0xTaajsmEyqjyvJ4ZGdl6llsxNDMw2JbFYHjWg9JAD4BXD7lYBIi3DQA5/VmxLGAMaVzpVh1GDGgXPl5NE+PgS7y2CbGwVfQeA0GgGfHKzojsTZ5lc1pPLBsaTBMDIUith4P+LG/RwH+PnFcH61QKHXw24wQCYBYm47GsatuPO6lpTSxXh3YyCpbQbww9gCqjlrKCrUAsIoKJkctk8fIeDJ8WsuHgcHdL4WSksW6uruMTJkXBtVDgV+JhtSvR5mcwAiwU/EIkGEPGzw0th4HOCiqkKG+uqHDBgjw47BU0Qh5UKoksC1aIa2SIUfI4vIkCpA2y242uOEMpeLW9UvU8LiStro+3yR+ENyiJ+/wNHz+2E1fMdMhIdlmQYrnAwIODFsE8bAF69DzNPgsL5l85ab2k6TGM0CzRKgQKfF2PgC+uk8hLUiGKdWkM62ImSWYajzDWWytBNv1JbykW0MZc3pw5dvbiwNj8EoUMFYdhC5JQJIQy7oZCLouOoELE4p0VyhdFkF6J1sYbzlDWDn3R6KDtBYCgLe8mx43CsAicDuTINUIUXbza6k9hTUGUqblcdwmTRllzuISIAN07gb6VwezO4gNNkKNJ94mnIIezQ1m2fYO9xIuIog3va5QEVUyFCLIJbEcO048679tdqfnE35af5T/QbVmg/Ic9GomQAAAABJRU5ErkJggg==", "tomato": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAADAUlEQVR4XtWTXWhbdRiHn/ORpGlS0qYz1q0dDiraaU3XTLQwFGcm3SbWG8tmQRFFQRRB/LhYb8ULb9TijVfzYigOZKIwZU7XfXQQPzbWqTjaxbovs7Yna9JzTk7OOXklp6w6ugx2p7/7//M+7/vjD/+FvPXxkDTyUG9WcGx8WPL50s092zL66HUNdv/wrLz43mBDu3r0f486NXCvtBmX2F2c45HBfiltWI06kKDmuoR8i2/25VEjN+T9A5zZnJG1w2n2nZzCcqocy8ZInC3y5eNfKfWhO0az8unbh5TBVx+8IXH5hmt7WyCb5tZ5i9hlk47zNlpKZfPWuwNA2bODZb5+/7Cy9bWMbH94vQzv7JOJ+x66ZkAwfW8mI9s6HeheTXOqHXJnGNMVZlzh+YlZdu26nc9fOaxseqJf/B6dGDG4LcLGQ+fYMhsmbsP9P54IWIGh+DWkLYpfMFjInQbNY2jaYeOvBnu3pVC+XWr1iKfw8lETJ6myc89f3FXTuLNDJRFSeKenPzANSqnEmpidqYAqiAtzrs7IepfnLiZYjDWR+tlmfOQFWQhPkuuMMDZhk74nDkWLslZjuibcEl26XqAZrN3TK9GIiuW4RP0KyWQrn7zexYGDs7S26RQWTV46YvPGHXHIdGP9cpZqqYpp1ThVUCgmQ4x8n1OWS3nyt0nF8ARbr/LYM318uCGMdWKO9AWX1q4W9u8v0n7Z5rspB/fk72ji4oVhZkFwPSheWepm2fBqzB0D0rxnlOqbHxCemgdb4aOki+OpPJD3+KxQJptK0NHsYVVViqUqnWtipA/+FLBWAGWoT8x1q4h1xan8WUYulYlGhPN/OExXYFLVaDel3jOeXaFJM9l+5twy55qfEqSmEbpgMH/RQEMnpAuG6VNwfAqLOsn2EE+dzq0QuZoVwOOG0LcKWqIqFc/HmPMxSh75aohNnRprDjSGXXfler7oH5B1URtPhQVHKFga3XGfK5FmsuPHG9o1BNbzbm+vOJUaTSGFVDLC00eXjv7/z9/ewD1s2EW8mAAAAABJRU5ErkJggg==", "cucumber": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAACg0lEQVR4Xt3US0hUURzH8e+982ocnZeGOphIIIkUlAmRQlGQaUSkLsIee1tEKzctWkURFS2iWrWJCAnaFkHhQisplVDHB075FnXGcZw7z3vnzgmuJJha1tLf+vw//H/nwIEdnYsPzovfC5r/p3HVtWPCJduxukwbxv8JLL9yWBzcn8fcuM704jJaxrEBlLe7YXVrjWg+l4/NIfCW2DAjEVleWBtvvFlr1N/Whg23TgqnKcnX3hhut4wSUlHCGmoqQfWl4yKZ0dDUPAP/I1h/p0m4bUuUFIJ/NEuZz8HgUIKpARVrnkxDSxGTM2myEzoDXcGtwSPX64TPo1JRFiOmSCws6RR4djEWSLLwQ8ckpampK6KsIIeZUIqMJCE7pc3BtpdnxaF9TiZmo/T1r+BxmlgJaUzOZlgc1zHLEkcbPaBK9PhDBKezxCIqdutq2XWV735oFj6zhc7uIB6XGY/bhH9MJaHozPSr+Iqgqr6QsmIr/kAERRWklQwWi8zQ6y/GigYo4vfEq4edBKIa3xMJwiGdvoEoynKWlaBGWhHUnHZQuteCrMNAf4RYXDfOaRrYV9/DiKEudV4WljSceT6Mt8JOaFI3akyMJqmstFN7wosz38FIQMHt1QnO6QwNqcTDCXzlTj4//rh6gb9AY8upq0IqfSpVtJwSud4Ukek0pbuhtfUAgYkQI2MKmDWm53USMZ3gsqC83MG72x1r2Dpws7zwXxDhWZmMqjE4FqL70wqpKEh2cPts9D7pXodtCYqFR+JNexcd+jzW4lx6vinEkzqpaBYtk8Zsy6HvWdcGbGtw+IbAZOVCWzsje9zkalkQAtnpouv++02hv2b+bdOGr2ln5CeFcB3pOZUXwAAAAABJRU5ErkJggg==", "carrot": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAAB7ElEQVR4XsWSTWgTURSFv5nGdEqm00poxbRmE60gBqTiykXRhQuF4Ka4EwRRKVhUrAsXFYTiQgL1B1FT6lZBXLkX/CmKRSpqxVrjIm0sg2nTxqSmSeZKCynGmZCJC/1Wl8d7555z34X/wc3HJ6Tc9/zd3vX63vP+9bqMx43BoneRi7HDUhIFny9L9P4xaWnLsjCv2p7bTxxQlxvZvsPg5esk6bRGKm3y4dMy5yLDyp/Xawo+mRiQxaUi8a8pPM0eDL9FPJVjKv6dC8MH5frlvorYNQUTny1aDIukmSPg19B1lSMHQqgllelvefoHb1W4tFmuxqkbh0SzfvLmXYb2Ni8NmsKDS8/qj1zG6y0yYyps7AAjoBIMtNJ3Z58cHYpURK75yzK4S25nPMyEfDw8+WjN0enRiBjNm7jaG3OdcA251i0ycVwktlOe7g/ads5xI6rNLBHtEfZsRSanoVFhd7i16nx/p6qg37cCc1mUgsXseJ6Srv+9YOJstzR1dWCl01DKYPkMjKExV/NydLg51AQLKdQfJpNvIXhl3JXYKo6CDV1+SuYSc180Zo12V1HL2DonRnukc0Oe3McMybzOtugr1+5Wse1hp7ZCYSpH3FQIj9Qn5hi5OF/ghbKF8Mj7upw5MnZmr6vl/af8AqYFqCrKDcK0AAAAAElFTkSuQmCC", "pumpkin": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAADEUlEQVR4Xs2T3WscVRjGfzNnZnf2I2xCU11NIjQpJO1GI2qtpHfSInhR/AeCoIiCUCjUG28FQcgfIHqhVG/UIgqiFYJKIaURA4ZqqvGDpLsmWbP5nNnZmXNmzpFdcWOwohcFfc7N4cD743k4zwv/pd764mnz8sVnzW3xcGn+SfP486duD+zta0+Z56ZP/yuY83f241ceMhkR89FMzJXldb7/VXL59KgZ71PclAUmP7xu3Wr2L4+t6YeNN9zP+o1Nrsw0eHW0n6F7y9S2FJlln3PVGkMjHuW7Ja53J70vXD3A6DqcfemsmRxtwNERFt9bwN5pcWaih7lvYpLGCtaaTxRojjySJZACpYr0VxyqL1bMO7LChel3O+AucFhUoX+Yr1/7kiNnRvDwWZ9Z5fyEx+DxApge5j5XHBrKMPbAIEufLvHzpS0q95c4cX2hm97+41YeENz8eJ6ewV5KlWESelluaAanHkSVy0SR4L6TGVYWQ4yMGRjzaEqPZgBHe9RB4CdTEyaNNX5YoDySY++zWepzP1GZHABRRBbyBHtNWlGM5blsL9aRAYwfz1OrGiQebzw23mlBJ3IkDUalaDsiqW6BESSxjQ432L46j2nsIbJZhADX0QRhSt9hB8+z2N2NOFzIEcrfTXYiu8ZBpw6JLCIyNpbQxKGF8DyE1lhZF2M0Saop9cLutoXj5JCRppVoYgUGvQ/UXgYVCxxhIWWKERrh2LgOqEBhjMFoEK4Ay2JzI0I2A+LA0Ff0sJqCUim3Dzx78ZoVbGhqaxFpaJN1HSJjoGVoH20gUTaWEqgwJfAT9uqaVELT13h5wdQH853adH95dS0iZ+dAO8S+w9ZqSP0XRcEFHVho6aLChDAQeNk8Slv4kWHd19SD/W4faPmNZ06ZpbVNTo4V2InaTuCuOwyOY7O3k+Jk4LsfEo6NFYijlG9/DOktZnn0/YUup+uwrWOvz1p2tr1mBSLlsrAiacWCZtuhcahtCFZaGt/XNFWO/KF7DsDauuWC/1lvPnHC2HGKFhbbicX5y1/948z/W78BbnVuOBCy80EAAAAASUVORK5CYII=", "pear": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAADLElEQVR42rWUT2gcZRjGn2++mcnO7ia7TdJNN3SbLjUNppqmMWlLq/1DK039gyKOevAgIl5EkGoPijgGL16kBxE8ePAgXqIIrhCpIO5BxP6xSGiwNCA2tWmS3bS7M7sz830z3+tFReriVNDn+Lzw43l4eV/gPxbrZNr2qNnqpuLApswx4rjw4VvnzgLAi9N39Lz75WLzn4D6rYbjQPt+URTK2/ve3zaSn1673saDr9z9/N5L8ZLP8TiA54jAGAN1AvJbjWoVbHF+vSFY9FW2uysvI9Lca2E6czMqGYq9vWm85tlPgGb+TeXffQKActncvnsof9yMrPvOkzix8O3ylb/OExP+Ubvwgq3dm/F2nTwxUtmytfcpZcSj+/fnny1tLZz54dzKz44DrVrtDP2biBwNAD54b7RSX3qZ6kuO+OnCQ3Lusz30xsw98wAsIrBODbVO6YA36Wl7oDw01L83inS1Vrusu16bc8aUZVJxaqpcYgxwnNsAHjp0UGOM0fBw/lhho9Xfbl1VUnqMFLGWFyqrC31TezbsA0A7dtjJwMOHq9HrJ8eHJyZ6X9W5qWIFLqUPIsA0dC1jRtiQo5cApGx7ViUu5ciRwb4nHy1+MVYujfTkJ8B1g8VxC4wBug7mt4UyU6w4Nl4aPnr02qeJCR+e7n+mXMjuNK0hmc5tYRozkOrKgnMOw+RIW12aigSy3fTYgQObJxOBmaz2iBZYFLoN7rkX4fu/IghchDJAFANEBFKksqmY7943+EDi6Qmpijc1l+VqOnxVg+QCMvLhBxKhG0OIGEREuqFxyzL6EoGuG128IdvbBEXKdBlXBiGIYoiWhOtKtEUEKRVjmhavrQWLiZUXFtyP6ys+W1c+rUch3WgJNJqCGp6A2xaorwtFmo5AGsHXp69WErf843zz8s6xXHljTh9vtSImfBm5jZA3mxF5rowFwNO5XnZ9OZ6pfH6pcju3HH9Trc2VSlZP25N3BkFsLa8G9TCktGmZWhCmfrmypF479c6ZU47jaNVqlZK+zZ+f5P6DA3cNbjaOf3fW/WRyV3aSW2bp9NzqRysrrVXbBp+dRYz/W78BII51LiFC8qcAAAAASUVORK5CYII=", "plum": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAADt0lEQVR42r2UX2gcVRTGvzt3ZjLJbnY32TTbNkarhfxpbVKJIgmlRQQtNQELWUWFovjnUQUffDPkTRBUfOiDDz70QWiFChZF20KbaquSBsEmMRbbJCZNNpvd7O7M7MzcO3fu9aHWbnVTX8Tv9XJ+fPec7xzgPxb5lzf13GBXz5ak0fzR1zOTz789sMdINL+eW/UzoNrZ8nXn+I+npvMA1K0ifTPaawMD+rbh4Wj94skjzQo9Xa/0vZXIpC9RQ4sP3N+C5QX7id8uLn5eCwMArZ4zpRT5eGoqHB8flzNnr7xTtr1KV0W8kXN5jpg6fDucLxf8Z65dXlkaGxvT7vJlRQCiAGBo98Gd6VR6hEWJqDc+2T/vBKWrTD/d2iXaL52Y/gwAHxuDNj4OuRmQ/Gm/6YWDb37Y2ND0UtyM6YX8Gix2DssbsUDGek2DaD9UWemT8zMnPwXg19TdCVRKkc7OQWv/7qFjD27tHNUiHi0VSphfmkOsBVpbZheRsFRxZYEwPwCn5Pjc1HcvLqgFRghR/+ghIUQNdj/yQX+mc3Tg3q2sVUlq536nPXuH6EPdT5IWV8BYu0GIV5Xl4gqLQXv2gf6H362F/X0oHYkG66lGVpX5/Lr56+IiWnZ249F7tmGHzqF8FwmqI0kNLdbQZBY3VqWl6SMAttQFHjrw8mMpvaGtsL6urkzPENvQsSOdRiyKsJjLQ0QSTAhEUsHUDRKKUGmR2r6v7/DjtcC/cmgRs12GwgoZEy5nMNJtcG4sYzZHUS5tgBDAZwxKSVCNQCmlpFKWZViZukAJwGMBEDIEUIhLBa9SgSslKNUglEIQckgALAohZARKCEJ5R2puA72qs2Y3EsYCz+CGDuLaMCIBquvwQo6Ah1AAfMHghxw6pZqhISgxb7VuD7+d/GqiErhrvoqIwwLlCAHb91GuunB8HywK4QkGTzAEYahiZiPhBKsXfzl1vi7Qx8ay6znfeFQnXlCNXM8BUxFYJMClQFUE8AWHwxm44FEi3kw8HnwJIL9JbBSxveJ7nBBXEo36visKQRU291ARPpwwQDGowuOB6EilqNT1yjWn9P7Ndb0tWgvPlY4V25Id3zc2JEcJlBVSLao4G8rjHB73pQZE21OthhlLVFbswvDM9XM/3zQ1oeoAJ1Q2m6WnL3wx35667yco1SWBzkQyoxECEkuktZZ4kmqmOTdvF45MXj1zIZvN0tnZo/KuF7fmHJm9bXsP7d9z+Oi+npEzB/pGTwztevrVW5uRzWYp/g/9AUTK5LOf4Y7eAAAAAElFTkSuQmCC", "lime": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAADDUlEQVR42r1UTWxUVRT+7n3vzbyZaUtahLSFFgmBNBBQrI1O+NUdIZGo6IYAG8KCZQtpQhfPGjcGtyYa3RE2/uyaaCKEDBBAJCYaahugTajTCrTTeW/mzbz37nv3HBeE2N9RE+PZ3nO/852T7/uA/7jEv2k+PPTSQc5ZXWxQ+bvBn0dW6jH/buCxj3rbZRw3V5qyJ9q7M0Mt61IYv1UaAjDisCOHxTAt/GCshuQ4B8xC4RGV67WUkct+8LQius00pJpXF74Z+PFjAKIwXOB/tJrDkM8Hnvt075m3z/fePDywcxCADQDMq59q2QMzhBDgUx/mj3ZuVUNd3fbLSjMmiyHGRo1fph4YF+59dfsSGAICyxgai8EcKUSBB7/ID+TfTH25aUOmnTRrUAzbAmebqQMpfmfN5k3R9JHiDYcduXRtsZTdW/2vvPbu+y23tqzrSNpSXWKqMm6UAxfVIMRcReuJyZBm53LWw1F7/9i3164vZSgXoQvwrt1mf1urwc3meqG4ZiitEMQKpiVgp4SRbbJkJh3y2nY1sNINFwH2HerZ1tFpHEwUMBfMyCn3IWpxAGJGoglEgGVJKVgjY6t9XXv6djQE3Lg79zpJeiFQEc3WZ4UbVhFEEcCAgECoGJpYEBGZJreu78nmGwq77CsRRIYIVARNCqYhEekEaVOiUieECtBaIFZgwBBSLFfJIob1Ev3heToIIhYAQPRMG16N4PqEUDH8qoaKpEwSGQaemmkIeOfS6NXfi3TfqwNlT9N8NcGcRyj7BL8OuC6j5iWUkAUVGxP3vp650hAQQPzgt/iz6ScsH5eSuFxhVGoMzwfmXYI3G8EtyZjMFln3+XPgUdhQ2I7jyO/vTI+nzfobpi1frFZ17FcZvqtldT7RnmskIt2cjiP+KSrlzp5+73hcKDQQ9nM7dfb1rN2+x7yYaxKHmAlxqBONjJnARhLT5eJYcGzyh1+frmS/5SZf0JQ/sXN/rpX72zrMI8WJZESF9id3L969BoBX8/KqofFXovRar57cdRxAekHSCPxf9SexOpLSM+soEwAAAABJRU5ErkJggg==", "fig": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAADoElEQVR42r2US2icVRTH//d+32SencmjOlNrDaGkPqJNUZoiSUlaaUSsYKUjBRVdxUDtQgQVBMdAN7roTpBs3dhkUXRRhLHoJFgpUnVhUlKTWEwzMWaSzuN73fvde48bW9pMgis9uwPn/PifJ/B/W6FQ4ADwzomnj76bHzi5RQi727H/hXcnOGHbn5b/ql48MHCgtH9/12AqnXS+Ll7+YfHqYg0EBgZqojepGxy0x0olle976u3d2ci58z9ff+n5V5498/AjDx0JQ43yytqvc7+Vnyl+Xly7DeTbwUZGRiJjpZIaHXr1dHfmyXO3/sxhL39iMN7KLwihACJ67NGux3NtyeO3YdsCJ/IT1vj4ePhC77H+Nh77OM5ssnTMdGTaznxzduZaeW35OafuzVVrjRvpTOrktg0FwCbyef7y5KQ+1Xfi6J5Y5gso2unIgAxjbF2EpDmrVSq1F6dvFqcSiURu6NjB3MUvS79sCczn89bk5KQeHThV2BVNf5RgHEKHxBhj616AaqioJgNGkQjI4p9c+PH8e5urszbD3hp87f3e3J6z6Yitd3akoIXmmXgcnhAIjGGJSAvVXF8n4+nDndm90esr1y7l83lrdna2ecrD3Yf7juzr/bazPRPNPdDONyp1RgQEnsCN5VWsSgllCCFntFqv62giTjed5eErc99/t+VQurOdH6aIJyrrVTh1j1U2GuCcwXU8EAPiLREYAHHOmW1xxg2L7Nqxu3C3sDsl93f39+5rzX7gul4sattcuIJ5QsAIjbrnw5UhhCFIY0DaQAHMET7FY/H2eKp1qrz+x9I9Ctti6R5Xqo66UuRIySqOC1dICCnhSglHG0il4SkFbttgnDOtlQYhc1/y/p6m0yNwGRgDYzSrBhKMAG5zCG3QkCGIAAkDYQwcpSC1hiHDGGdQUoZNPZyvzl8WxiwFBgjIkE8GtwKJ+j8w3xjUQg1DBF8peMInxhjXMCtltzzdBJxbmivXAvcrBcZXAy9sGIN14SMAoUGEaqigSEMqiUD68IUfplJp7kivODN/dWHLPVxbcH9qacFxIVU2NMYIJbWnNUmjSWpBvvDJDwVFbIuSiXREW9bvZX/jjTdPv94olUr37mEBBT6GMXOo61A2Ze34zICGI1YkwQiwmQVNBtyyEI3GYDiEsaxLixvl0ZmF6SWAGMC2fF8cgAGAnmzvUHs8fdCQeZAzrg2AaCxpcdteaQT1q1fmp4qbc/4T+xsSbPtDOCxS/AAAAABJRU5ErkJggg==", "olive": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAAEHElEQVR42r2UW2xUVRSG/733OXNrmV5opxdaoIWkIClSUGmg0EYUNCQ+EKcheInKQ1WICSYEH0zOnCiEZ9CYGAkRDTEdJTHaAF4IozaKlABqxZZWOtB2Oh2Zmc70nOmcc/bePsggl2J8MK6nnZW9/vXtlf0v4D8O9i/vEU3TaCQSkQBcu/ft2Lxpy4bNazasavv27GA/ZmbyAAgAKLNVaxqorkMUxKSUIISIXXt3Pt3QUP2KFHyVv6KEXhkeO42U521N06iu6xIA6GyCug7RHQyyG2SEEEJ37d95qLEh8IHPqz5YNKeI/j40OnDyxDdbgZgZCoUkADkr4Uvb2sp8UBs7j4bPdXd3s87OTr799e0HamsDL1xPGeApA5Zln7j888iLZz47E9c0jRJCxM3ZFA5SShIKhYh/oq8mNm0eynO75+BH3x0MPv/Ejrl1VW9mMuZFr89z7srg+FenPjl+HABuNJQA7hYEgGAwyMLhMH90eVXR4qZF+yll636dNPbNaZhfThncRjKbrqia6/EUe505bvXCgTfeO/fXzDWq67q4TfDWJAA01dfXPnBf4LRpWUf9K1cMF5f69y1YWF0Hx4aqqFAZwbXx6x+f+vLH0NmTvf0FGHILqVy+dGlL/bziLschQhjTZ366Gj3+WMuyAyMjEx9Gfrt6akvX1tealtbtqZ1XBg9TXBkjj1g8aUZHxjrDb4V7biNsW71867rWhsONC8o9vX1DSI3Z+XTW6qBK2qe6XFNuu+jVtG0FXL7SDRUNtbJyUXnK7XMzn8dValr29MDg6MbP3w1/rwDA+pVr1tXWiUNVFR53bCLp5BzDth2vdyanPpLOXvuUsPplzc3l2zY1L8DI1Ql++cIQ+yWSP8Lbq/ZWpPgKj0txmxkzepNw49qHDgfmqc+BObYlhGpMQmaSFL5KPua2aTY1JarrF7tLWlsWysHoKI3FTJmM0WzasO4/f+l89C7r1ZRX7mGM1thcIp8kIpUAbV7tJ6ub6/1JI1cpObx/xBzEpyaJDUl4nnPHUH2m4wx3vdzV1wGwSDT6t1NmLHpsJs2UXFxVp1N+1VsGsrC6DF5ZKpliCUBIbjGSHXcRc1JwM0E45x5QqhBd1wUiHaLgFAYAnImLLsWThdsdzwnnWMncvEeRtG4kPipy3GF2hpGcxZOmxRPgrjLbUhTuFlNZmt2diCVSEURIQZDM5uXHO1YdKQuoTznUEdwAMuMqNTm+iCPxbAl8T0pBA3ludPf3X75U+HKF2oKXSXt7O2tqaiIDAwMymzSGFUEpUWCZaUIkKVI4SfUMnR9KAHjnjv7yn/YeBUBqimsq1ja3/vBwS5vsWNEu17eu/RqAS9M0CoAFEWT32lTkHjm5ZMn8mkBp9TOcCKN3qO99JDB95/P+l/gT4UHjujLIWhkAAAAASUVORK5CYII=", "pomegranate": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAADgklEQVR42rVUz2tcVRT+zr33vZl5M4nJZBqjxtqGJEqtisTUTZYaRBSCJVD/gQii6LJdDV24ELrRhUgFwaoUG1CKgkUUyaaKCkqUNDalpBTTJmmS+fFm3sy7957jppHGGcSFnuU953z34zvnfMB/HPofcgQAzw4deOCZQ+MylstlSmE4tBrH1d1ctzDdHgUgAjA39tALh3ujWSRJUBrdh7hdtIOI5j+5efWz2zXy917VDfD0xISRcpkmi7krQzqYHi4UjuoNe9Rvu+mR3uiKAPTSxIT5VxpIuXzHJ9n9Hx545NdvDz3hP7j3YX+iNL7Yj/79u9lyF0J7tCgD6iTApx47MjOi1Kvcco8OF3OluG5xdbOKW15QB92CUovVgN9+5/ql87s9HUM5NzurX1la4o+npl6eykdn7i9kDwYNFznHYM/wjtFvNEpGRaH3B3uUOfb4XUMbb9TWfzw3O6vnl5akg+Gpycnnnsr1fj54uN8JafINq9J6SvW1GEkzQaWRoliIZK3a4OVaXTLZyKw4+/y768tfdDAcHR3NHMv3vV8idV+mlEfYY3ThwT4iJmhPyAYKrpminnoyBJU4lqZzlAkzI3/Uej7axrbfA3h8eGxm2OH1LEF8zWrxBLvVRm2lguZWDJeksJ5RTxwS5xF7VrGzbIJgeLA//OWn6vqlPXtYVOpIzopKksSzsxAB2AucTeFaLQgLvBOAgBYz2iJoMKMEUgPKPAng0z2Atbip62IkbwQEB6pWQSYAREAAEi9IGWg6RtsLvAiECEQkLGw6LmWn0nJxLksEQuwEkSFEhgGtEbcZ1jEEBCsMkCAVRqA1skFAISTtALzm2hfvtsqBDLwAlTYwEBp48bAiECGIeLAItr1HmxkgEk/KriWtix2nd6ay+mWF+bvEixGIS9ijmno0HCN2jIq12LIeG9ah7j1awm4gVzAp0fen1xYvdDMHu+JbcwHJ+T6tx1vMNvZea1IKAlgI6t4hFWFF8IOF3oADc/nnxs4cANuxh2VAvZVUN7MUfp1T+mlADTa9p5r30hbPbRZpQSgfZFQxKuiW1r//kNRn5m9cXi4DauG28/wFuABIGVDvpfFmqLNnCzq8mQ+Ce6DNPlZGqzCjgjDDUS767Yazb17YXn/tm63V62WU1UkscFdzuNMgdiV5sTQ2nRHVBwBt5srZnZWvALgutf9P/Ak52tWi6bWvFQAAAABJRU5ErkJggg==", "daisy": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAAEJElEQVR42sWUa0xbZRjHn/c9pz3nlBboBi03S9lAwDICu4RsTsBLHBqoaARxbI4t2RIXYNOo0agpzTam2z6sa4xBY/xilsAHnS4xLERREAKbooxauYwVKLeWS6+nN3rO6yeQmx+Nz6c3b57nl+fyfx6A/9oIIWjzX+XbZSVvmY9dAgC4fPld5c3rl9Rr/gAb/DcHIwAgnZ1fsuEl0Calqx9XypVJ7Xe7Mu45el7drcw9V5H3pB5LULrf7+16MDZ68ejp9x2EEIQQIgAA9HpYW1sbTmRXlIlxqk/UmTtLA4EVlXLnDigvfg5CnQGYWJg2sTJGFvRMgzImLj83rzDHbG6uQQgtrULwP6W24erqaiEhRf1eukZbHfQuqPzj34r2oR8FhibCId1+eDAxM3bf9rCVo0Qxar8diWXxMwd0jxpMpgZmCxChasFi6ZSzHPuEa9lNfCO3hFT4GfO2XyiXy4v8fBD2ZRX6esYs9q6JGRyWF0qXF+dAEas4tv+x0vwtwJZfWyT3Ov6gKYLjaakU+cVUZJ3JAZRSAgJCOCNtFzTW1BWdLnux3h2IwPC8YJWwShIMRoNzTsdaydTqIytXfWGWGv9i3ulO1qo01A6NDsl3HQKKjQUiRoChRVi0D1E0RnRp0VOAMX0rBmQXpVFoL9bX9G4BFpXlDyAJsQ+MjO+dmnXE+nwuMjj8J7bZxkCXrYOlqWFQOFqBBjfhcSqiWOm+j79ucdyZ6XHVnXzZ0/FNt3sDsP/OYKj/e8vg8zWH05zh+cODY6O4/y8r0DQNBdl7ABOAyPwIkOA88lLpEJeQIsx5nQf5yHKlGAFFT/tv322RTeO11/cmqeBECqJ67/PLvpBMPGKdnSLOJSfRpGjAJ9biZfcC0WYWQDiyQnmc/AduB9uKeDK5rbDPfHRGwzEcZ3rDNFJ0srRIq1L0BfmQwICCOnrkBcjK2E1kHIcCfJA8nJjs1utrS2CbzdjWTB+euG6jfedG5jxCKCqxJsTHS+JiuZzkGLVr0jWjxJw/KOWY4mRP9gAAgNFoFDfIBgCgxFBCAwAUvFSc5Q+G6g5SCigUGVIen3ANaL4Cs7zbMjfU4Q0FKh9JVfXE0Fy90WgUrVYr+tcMTzW/8qzL470hhCPZrBtHdIRyZ2dmeJIUcec7lI4I8dH65vrPGwEAGgwNaWajeXp9/NqUM8vKmPLX8t7BINRimugUchlt51f68lj5TzJWakES+oezZz+9u+dARbdWpRKqqqrQFeMVz+aE1qacmQXAUjF2jAU6xAsMLwJWKZnRwsSMXi+F3PrzV4cNBgNtNBr960/d6pXZsnrt5vawjGNtElq6KEFsX5Qn0yySSp5+8+rNKCP5nRCCmpqahPVt2gzb3EMEAORU0/HjCfFyaSS0khbgQwOfXfjqNvyf9jcydr9YCuIsygAAAABJRU5ErkJggg==", "snapdragon": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAADeklEQVR42sWUXWhbZRjHn/d85CQnab5PUjrsrLbdmq6t2qqoY72Y4FgueqEn3owWV+1U5sDRCXNzxzBEcAhT2XCRMWFaXM8GIjhUeqEXtuCFHyBat3VplyZNt5M2OT1Jzteb16uKnW3jlf7vngfePz+e5/8+AP+BEADAW2PDUenCkBMAQJL6GQCA1z589vCJc/teAgAQx0V6vcfU3Q1xXKQAAJTCylndwgkCBCWT39nvDA53E612UjUNDAAgbkCzxpAQQHJCxldelCLGEtlduaX3IkBkbP+RJu4+VmYMmm+ZYq8DAExMBKjxdSiZvxdyQqQAZFzCudYw7fJ5TNL2R/x4z7yz9srtKkTvNcN3tjcKjnFRpBOplJVK1SFMyDKOxWKOLnfL8LJqX6M0V/Mip796804mruSWtVCOA6SxKCHL+OSpfS2jpxNSvRmi93oHGxW1HMA1PRhyOzvLiAxZ7oaQFqD1mlldAK3UkTp28AWDRj86OLqvniFho2qvQNdimar6BbdUBSA63tkcZZ8nO1p8Nh+eEVb2zJLlFCkQu//72KFNZ9gvDfhJnoQRoG0j9qOCVVwiFDC0A+vk59k0FQg1eW548s2xfEhnNfrMU5feSG9K2ONrGP2mIx+f4fHl7nY6SBkm+UHLwdStCuIpP0yWr3sFCG5vckcXghQ/sZrZDQ3fP/zJ8TTWFn81s/1W2WkveCnqp2AJWFcFYl1R4DhPbcccAywpFHKM+3dSL4cH332uJ8w5A0oYhLdnfmG+4rKw1RuBxyNtkMlmSGvZWSMeT1q9zZwYuvh64U1J+gfhmmDuij/yjN/NzS1iXb1pKR28n0Lz5gpSljHBWZ003oPoq2x+7vPHSqcGH3q6mkwmybr/9m4peyTv2YevpaerakDR7SLrZwJdtmA+MBu6/GX3/LyX5afPHLnwMSEEEEJkwy2v6uW2qdEnkBB80HCC7eK/ZlpDV4pM9ehke/HTi/svXf2LBiHYlPDQabFZKVRGDBsfK2nY3Fakpp/saKPud24Z+MjMmQxbiXvVG+d/64wQOSHj9WDWEGoa7G3g+Z102YSVml7cslX4zEI4O7UrmPmg76gFAOfq3b41W+Yc3kmfx68ytKvkc7k0i3d8K4Qjkwf6DlhEkqh/fUxX1Tsywu7uZAYIhvZyxVANSx07n5SXgAACBAT+D/0JqvF4VicdPf0AAAAASUVORK5CYII=", "carnation": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAAEPklEQVR42rWUa0ybVRjHn3PeS+mNQkspnYgVxraMBQU2hgpMFDdkakx0i8FIHB9YAhqikUzGh9cqOE0QjUa3scwsMyaOmowsY4Z5GUvmsgkMsoRFxhiUOy1Q2rfl7Xs9ftjquOzr/p+enJz88vyf5/wPwKMWAUBrz/Y1vZ5/5MfqQwAAH0Cq/kp9/WauvZ0FACAch1feRWthCIB0VFWZLawxy77BsifJbnV0hmYuXI/3nsgOWRrLaVdNdHounVVhaEqUm3YdPdpJOA4jt1tbBSSEIIQQOVvHJeRnmrq0xUC+LCtgtyXA+Njs7U5qNm1AivS2WLZtYZNMSYjVQWDCt8yHlw/kfPdDe4xDxYpPADAAUM9lpnxjFITX/L6AKiMCEoU0nazad9lT6Y7xqcHQnSm3K96yP3GDVcCiZJj1zuwoKyo66enpkdZZ7m/9IiuZgZsR7zQokoxMVjMK+UMgRCUl7DTRV/nwVTUNdZMQf3i33wypyTZYDCzLIVEpLjp27BrAva7uiePw8FiAD/uWJgFhrKgEFnxBWJrnwZxio+mIAu84Up+pVFMOCzwRzi/O/+KfXtRUUOmIrL8dw9Cx4pBt5tPu+OCBRPxkcrZkAd0yi+J0NFyhZMhId0Di1DwsBUJIljW1zpTB6J61ePmByZ1Epbbknvx6cd0MS0uLB6K6KN89MpnbM+3Tu1wpZBQUfG5mAjIlDKqggDHVDqElHvG+BUqSpcJmam7yuHV+rObNlxb+/K1HWAW8fPGa8M+Fm9d3VxQaQynUi+f/HcHnRkdgU2ICVO7YDr7haeAn/WAxMEjCACymtKgBvwBWqgI0ivzddeOPVUBCAAUMBzMz0gwNVpY55fWGRuLjjTm+5bDmZI1gJBqhAJAICFRF0xIoBkcxdbYrGN5/euurZ9weD1m35ZrPqp7gFZr85G4bz3t7T67Lgft4QdQ0xYAL4qzQUJBP5ifnEApENF7RBknL1PZt4JFigVgHXKnWhreaRnVyo3eBJ6Kmv8tQDCp1ONNBUEVJFnTRZBwcsjA7N044hgEA3PeTsiqHHLeLBgBIK8pzipJysJgxw1aJRgVAt0CicW8v7RMua/7fz0QCFREH2/uYKH3kdru1W1m30EOzDADwXuu7RdNz899KYvRpcxCTTSpeytqcseA0WT78Sx+UZFF+o+n9tmoAgOrGyoy25tN34b7dVcC86jzmqcdddSyDy8JRoZBmKGZkItq3FxkGU2xmNdnu/L687sv+jz+vtY1s9C217/NoCD0ArXvY6c50pIgwq6MoABkjQaJwklk3lO1M7xZ1bLC89kj/pUscXVLiXoh1EvtQVgL/n6HH7ZHsloQhlo7zM0h/g0ThTrwujno555Wf9YD7CCHo+RK3CuSBq7WwVUCO4/BX9Sd6BBFdtCWaTjmTEn6No5gOVFKilNU2TyCECAIg8BCbj1T/AePA5cbK2tv8AAAAAElFTkSuQmCC", "lily": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAAERklEQVR42sWUa0xbZRjHn3NpT+k5vdO13VqBCmyTTS6NM+qmY7pBplMilo3p5i6k+6LZjJuXJeTkmJjNTRc/DKMs4geRuFUX0RnGvCSFQdylZA4LDHYp0DDGCvR6enra09cvQmCE+MXE/5c375s8vzzP/3neB+A/FvHgA0KAFRU5Cbe7DwEAdJ77xuEqfzoDa43POLc/V1b75NqRH3/tFgEAWJbFPR7PvHhy7oVlWRzDuAyAW7rWcbYwGugo0ZtTn+B6q7f4xm3FiDAGT+SVy7vPHc+mIv2dju3c1QcTmgcUdHet9V/uPSUkkp0xIWo05JdtJ8h4tpxUE8GJ6J0xPmbSPKKzKhkNK1BMS2tTQfMPQ4O9TUe+CmIACAAAn4E5zziJjw40jqQyqSGzhjn4c2dX9M7wuE9Fme9cH7zBrF392OCBZ1+UqWi0ThDj1NVh/+Y/hBtnMtmJV2dg84H/nNEB7LsVtL1nz0tPbdTo9f72jouTTBbTYjGQZTpZ8CGJDxC/dFw51h8YjRTSNt9rRc9LAIAtANbUuKWP69921L1SvSlHk5HH4wNraCpWFk5If31/sWt9OCEKUVCAQm9NyBntwzsqqlSOHEOpiRhbj+bYNgv8oOnNI1O5wQtt3gtbDEsLLDFEo3BMVBcYLaFQNCpFplK+4UB64KynJ+7IW2aBFE+HBZFECDAfy8oWjE1peQkAKQ0U6uzKwZGp4rJVG8i+0VGmo9crvuGs8ucuzba1e3vhit9XgScxXiWnhsI8St2alsYSudb206dbBZhb+4zqP917rD84fshG58Aqk2V89cqcVpQI7MD5SaWMMjb0BZKU2azaaZDz4s0J8dpPQ/0OvUbbfGL/Kde8sWFZFk+Zx7cYrcQheonF333lllZKxtVLTKZdWkouk2WpkUTSGwgFiAoZGQ7HwwYNqY7YaXvdNB/yLSjZ4/GgNZtKi/G04rzfJ+2/F06Id/n7laPD97C6mjrCPxHCJsKou+1SV1letrXHaFjGM8qlX6/R2dq37X7n5gwHW+xPHj1c++11aXqrnFCjVdZH/Z5bXnW+TUXenxDHFCRBO+w2/va96I7j7zZcdX3hkjXua0zN6zIAYC6XSwYA8PLOzeU6nNhaqdSBZjImDF3ufGuZ2bQ+x86gFSs1EV60lYyL4TacSq9DCGHTuunMohnu+bCmajIU+wxLpi36CJ4qxPF4/nJ7UIno3ZdMEAAxdpjb1+ACAHA6WbnbzYlz42eBe1mnPkOm3wNAG9MgFUsSDhNj6fPVNJNRabW3CZo+WXvwxOBMA/uK+jB3jVtadDkkkjLEyMgogEQJsSSG4QSoVOLl5XY7z9Pq317Y9f4gy7Ikx3FpjuMyi3k/62HL0ZZphlb1KhVMhMhQ3nQCximcVJU/Xn0yFIsFEQKM4zjp3xbsXA+x/PxKecXrxm1UVpYynZIUopD883Ou+Xf4P/U3RIHXcUAH+oAAAAAASUVORK5CYII=", "marigold": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAAEFElEQVR42sWUa2gcVRiGvzOXndmd3U02m93msknRNkljUhXiBQVNFIsV1DTUja3WCG1FtJKKpVKDZTJQYiDWViEFW1EQNLaLpW0o+SFYpIk0NlJN0zQXISZmL0m6ye7Ozs7sXM7xR5s0aao/9YMD58DHw/ud9z0H4L8oIorU8vOeju3bDn3xxs7bDQQtbkURVvSif4KK9wWdW3eaj7FA+4/TrjpDwPW+lHa6ic5o2ly8miX0pYmU98imzjNxQgAhBGQVkIhAIQlw+ETDYTSffFHRrZJAMc/9PEXGzxC6TAD24oE16ScsYoDNoCASJn3YUbhjg3RyEsFNIL0IOxUM0tXHhvEVcfMOD053aAvpPDOLGEXTsDcV9z5oM+DrKDflm05dvsdhVLDleVle1u+dGonml16Nnl7k3J4/CNAnNvh9BfRncsbAaRWbvAcIgzGlpIDoiEclNigMFQfi3YqTXhiK21WkGQ43+8JA8/Olq4CNjSFr3Ay45HmF0pM6YgFofUZFs0MJMJ1uFFUwtJSZvn0e+bUfDLv6/SV9mLlBWNbByrKndH6VKR+eePOD0an4S7ucysYn7SoTiSiI5TBMLzDwwNMBkMdjoMkmYEUHxPMyLirZ6xqL8JpA565t++mjVQoJovtcAqN0RYH9dJwmeEOhlQysgZMZO1wfjIE8qwDjFUDWOWwzkAsl59q3a1719bR/drmxS6ZcPHd5srRi3QBX4C8aRWzlj2My1TViQYmbhperbRC7lgAGUyB4aBSLZgApqpDIEbbYAzl19cHHiy+cG+gBAGCWckdEKhCC8A09VqPq3FR/gr/GCvpzf2pAJpEHnOtVSMUyCCc1oACTfK8brUd075VZ86xf18/fNdgHjzXXIAaXz02me3vGxhw1xe7rC6qF7AYHTwkWvFvHQOT3OHYDhrDGX40kfLWbjodScCuD//pSDr2/rXma146GE2mQs8Ksi1jolUouH2cslFEyaIRQWr+R+2jvx98NiqLISJJkrswhAIhi7c0rWFvL2zDZ94zTgypNjjyMYL+r3LOrhwjUKVW40KW4Q2lf/lxtmWsLAEBV1fBdFBJAgIDsPfJqxV+xxNGsom7Oy1BWmUknNlaumwTG3trvnL/fxdpKn7XIO90J1pdh1aKO974cWC5qyZRgI1D21obdqpqtd9hRrdPpxKMTyq9Vdu63tKJYjhz7RPtbX3UfaNtT/lBLpwEAkVtrRS0bOQiYsDMMzWJTRVRWoagin+OPitLiX1z+gvNb9x8eEkWRaW/pHAMARAgg8Y5vboXCUChkvf1J0zgHMOfgHYNyKuvmaNqRW/TIN5YW9hICCKDVAgBKkiSMEACARO4ELvsoRUqSJLz7YFNDjod30zQKJGfkoc/bvj0L/2f9DTPDz5yCtTYmAAAAAElFTkSuQmCC", "poppy": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAAEM0lEQVR42r2UXWwUZRSGz/fNzM7P7ux0d9tl6bbUQimFpbZaxTYVu/6gSBSJsG0UGyT+XdUoNWAw6bJ6g6ASQ2gMggaorbYJSrxpI0EXxMKFEhEqbVjbAi10y263+zM7Mzszn1clSEvihfFcnZzkvHmfnJwX4D8uNNeQEEA/+RuonkfFFp3jj79z4NxodkVVq8bZHnTiaZ8uWL8fdJRtXRsKyYQQhBAiM7vUnWLBIOChrhp6w9F+vWptRTMnku0uJU/lY6mdWiy2WAQildrZFemREa92UetbBwlzRzgMobkcEgCEAAgAwG+Nz62J2NXtZxYx9ckY6XrjvPLIkKZ6LpoG8mmGUe+RmGk7f+jew8deJkHAKAQmAAB9p1jfs6tKJaDectvwm8sZAZwXVNJjajCoa9frCiWvzBH4848YVGoGIUCWtaxezQL05mYh+7oDVGvqPrHEY55cxKI15yMJI5pUwGkCqkK48jsRaSiqjD8EtJTHUGjKMA0lobjzkumFVV+NfTujg2eaxsYeY8SeWFfoFst/H0nqYcagurUcHowryEXRME/iXHtL6Ku7zcylYYO0j0bliJzRWJIj67+sa6iY0bmFvPnDQFtvPP1u0eWbZkI1cYLCpHieCI64gvqnZZCtFvGDLP2UntOhwkGXDQNvAT1nujBjnVT0PQDw9D8c5hj4WWAtvTaBx8VODjeoGFXHMsiNAYYlGvw6JgXjWQI3NZiIyoLLztKKDkjO6kYG6NJZyB1bek60v3/seRdjbc55xHFZxGOmyKTPFvLQbyVEzuooSQE6RSH4UTUBVB28XtFMUQylYjM6CzkQCFCqqArBpcmHEwmdmbJziiWmX0hyeq1kp+DGhAIFsgGMl4OrcQVSqRwsWWAnV5Lmp7SsDc268sDAAFn1Yk3zfIfwWr7EpwULFIzLupTPg5BK6OQJQTDLGYyzN1SwThumz8uTiMRRu/PIrj09PxyZhQwAwJtcd/cnC8smR1FTtbvIl4/QaYrGYHfx+GuLSf3KIQIcNtdXF+CMjkmHLF8WrdRHr295IX/O1/vl+Dlt3z43bGvpGq+zFRbXlrt3KWqOil7PnJyWLAfHvMxjf7lZhDnbKaeMXznslHYUUXRfijbiA6cH1LuGw6s7NxaNX5s8UsEKfnfWBIeFP+tbWtG2f2LQ7vEw7ddSxmedrZ1tc+3e7hDVBgK8f0Npk2GoQUGkH78UT+emotkTy+c7jBTAleB7X3T4V9Ye5XXIve1cHFkWCCC/34/C4TDMujIQAPOlFGMYTAkL4MgoBGwsayy5x/YNL1j5xm17DwSDDXRo6/4IAETuloe3HAYhiDv3HlRWPvMALXCWmnTayCIdDJkhnz+5oPLMxvvr5c2hQzohBAEADofD5N8ELGrYtIktK5ObBFZwqLLCyimzu+PjnmEgBMFtQfq/1d8pxdZfSPEjAwAAAABJRU5ErkJggg==", "hibiscus": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAAEQElEQVR42sWUW2xUZRSF1z73mTOdznQuMG3phXKRoWYgBTQCARQDSKOGMDXYAkIRE6IYRBPQkOMkkIjRB9SoyIMBJDGtBiM8EDTAgxeCFcFWpZTLVKYCnc507qdzOef3oaAg4Jtxv+7sL2vv9f8L+C+LMUaMgQBQ+5bghL87fumbl19rONbc/EgT1oun21vf+KG9fTYAaJrG3cqgu4I1jXvRffq4KLGBx7sdR/121/PxzEgNFx1yUqVxljXwv0emfNYyfz4ZIIAAdnOWAwB2A9y1alXDycUv2Cl0mLfH2PhcASuGK/CxSxabipFrnsFohpd0asqdMRotu5ctAoDXtdtFEQB0BIN8sLPT7Hp62VoqL04ot1RVu0RhxcHsVXyK2JUdrC4hxjOB7ktXWLkoG42VY8SsUCykozTuoWeFGIKdJtGoSg4AfvH7iQAmy868q5bf5FH0NioZ/MK8jV+jO6v6MDLVP6WGZk6t47xOu6h4VJPxkhQVsk9QS6fxOmn8HTeMPrm6yTrd3ZXNptjF8/1mOlHk/f5aVI33YWdPD0QrD7+pmDYmdE6o9C4dCv+h9vUOXJ78qGtHLqHOmbnrwFoAEABgzTtPLdkbTm8LJmQzey2JyECGzxZLGJvWceliP8IlHWpJRnYoR4skNfDz+bOiAQZB4OsNnbaOmWVrvc0UocTmnbEWZgxyjKuuH8N5PA7c31iLyZOq8XUmhblSOd5yT8RKh5fqVOU+r1eVSWZMljgW/jHHalp3n7oNuOelji2V/c5AnSRfkGQeyiQPm9RYg6RRRIwrQRQ4XB+Koef8AH6NxFnFNILVx0PPMU6RyPnFK2vLbgIFADiuzRMWhPb/Jm0Nfk/JQv1PBbP4YH9ROJcbEvpsBjzZPGYICgYzGeSYTBXdItQROR+15D+XHPbpiXA6f4cpm99bvdLpk/cl9RzisTx6+7KQUAQB7FWhmi1wObhTXb0YTOio8VWUTJUTjo7knnFdtB5ad7Jz+Obj/svuwIIm007K4TLwcUM3jyYH04a3QqlPl0xKp3Ty84ph2iWurtoNhyRwHyKNnnGWmfqsse8+duRU4V+/3vV5mu3gwv7es7lhXzg2ci5nl69Oc1kfvnolabSSi9VlzWN7lPz2RKWtQc3ixO6de8N3ADVN40KhkLlBC9oiQ8kPHnA429RsCUaeHQs0BbYfwoUNqs26PNIX7963rSMAELubmNGkGE0YPPfmstkpPv+R1SO2fZUYNL69Nvyd125RM8OpabvW7Q+6dHm5x1nWARDTNE0IdgT5f25Jo7EFWtK2uMxdL29WLNxifcSclUwXChNJ2TTH7ZYjNuX9jRsrikQh85a5eytsaQlyRw4cSTmdrhM2WdUNnfolEuNRCedqqyZ+6fPNLRGFzBuKcC/YrTckAKx5fbN1XI1zqUWRx+q6jnQidfiTtw9dZowRETH8H/UnSI/CCgmt1DgAAAAASUVORK5CYII=", "gladiolus": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAADeklEQVR42sWUX2hbVRzHf+fcf8lN0vQ2WdONpaNrTdpUZpmKIqygmy/FaR+8tyLixH+dWFGGCIrsNpbpRBA3cGgLRYZTudGHgfjiBgatssnEqu1il2ZNsbZJ87dJbtL77/ggAxPauCf9vp3DOR8+v/M75wD8B0EAAPLZx9pPnXqBAwBQFIUCAHjlw5Gx41NPjAIAiIpIbbUZN06IiogBAEpl/YOkPfOwLMtYkiTzqHTiVl1l3i4a5b/XbWPTCEQRKWK+9dyXQjFLHaisUneFw2HrvVenfB37tM9IjeNtV267BgBw4YKAlS0s64CKqGAAAItKhLyow+uq+bo+evpSv4PzHAeN8++GAT3YFaJEUaQmJyd1SYqYTYFSRLJ6oIfbuyt4JFXIJnkkDOAdlYm1tfXHU8uVEl0USlaFZyORiDkxfcz/0rsjrzUC65QJIcjQd/pM1RzJUku9fvvedj3L96nMBl1xp1Wn6s3aq47fDxzeH8ij1c8ZxrDPfPXrx9saIoRIB8fsF1gm8Id2XdGrJtlUVSMo+PEg+4Bvp9vfx4aKp68V586RPN/mnx9+vmnJY6eP9JY3NgOmCsH72acehKIHsQ6OFtw0xBNL2DSAJLUY5VP7dW9mYHrsjBRvCmzh2HtWAt8dUj3WT31un4/SsBXLLMBv6zlocXnhx+S3AHk76XIHV7DKn71xZ7cFvjk6Nb2sLX6Rohdud+ywmxl6FcfJZbDUEgQCHuBaHMSzfgtmyEaB63bGCRBo2hRREalPnjx/Zc+d3UPzuUX/ovGz6Xd34/v8g1YisWTQRhtxtTrS2bz54rF3hmdBBhyNRknTl0IIoAKbPZE0Zg2upYyuV2fhYmYGp2sa42BzzC/wTToWOrckyzIOh8OkqWE/9OO5uXl4NPdQtsxvHi3UdM6k6EoKEjEX47pIVX0Lcc8P07TqZFrfEBJRiG79ETTmkbGh1we9bRPF7AboDH9+eOjg6L5Dz6Ru5mepM3z2pNjZe3f3yxptjc/mihpVsGJ37PLa0iu5y9i758/3RZFS29uRKIqo8exuhP7nYFO1DructoOoXIMiMfO7Oz0KZpkk6lm7FDJC5N5w2Pw3w7qmOJzCjJ3jKwhsOTdvq5Zs8LVb8H4vSRFzfHyc3EzJdYZGHM+ZneRMq7O114Fr2tXc8tWT8qcFWQaMELLg/8hfUMtzh3Z9o54AAAAASUVORK5CYII=", "sunflower": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAAEJklEQVR42sXUWUxcVRgA4P+cu8x2Zy4zwzYzdShlCUv7wGJVEht4aKzFlJgyaIxRgoFq2kQT4oNPl8FEH2rkATVSbcUYl3ZaSbTE1DZOsUVbI0sBR7a0HWBKmQEGZuHO3Dv3Hh/MVBb7qv/Tf/6cfPn/5D8H4D8ItKPiclne/PCFbnC5KAEEfLL9pOFh99HD1N96DtdYd/HP4pSquzEb54ZZ9mUFcR+1scs6bQauCIVSZ3RZLT17m5okQgAhBGQLSAggAAF93zGkLanK7rRa5BZNImyWVRUSIoZzE0nCcTr0tEOGuZkVyHfqYHEV9/b9nHmsw+OREfwN4gctdQgIIbealadvtpnC7ctTC+bzX80pP1wIqFhRFBojNOELkeh6XPVOSIrnYlDOzaSaG+qV19LYFtBT7kOECLTdztaLYZF8c35euT4pUtMBBYfuJyg5HIUIpUNj8yn8zAGeuruiYt9EGIwkWv97TxuzA2xq8iijHcBRIBXdmQ6jiIgRQyNw5GlBjG/A46UWEI7wUFmRA3o9C1UlWhRaSwKm8T5/xGhOO3Q6cZ9ue6xrfvyd5/1SbmUBB3n2CJIkgKpCFqxOHoicgNHL98BooKCowgLFxWbgVRkQMHNjseXIDlBKys3mbJ3z+qJkzOUM4HqpGIWXEzA7uQbWAgaGBoNwaTAORi2CRhqDbV82uTJtIBvwyEW3+71E2qHSybX+0f6b/ePdGZWl/ERI2u+7h5QLYxIVSRCotmOYnIrCRlKFWAoBlUrB7t0afCmooqUMte5gffXstf6R8S0dulwuyl5jN/KWYBPR8FQ0LFNL95MAMgskw0KKSmPoj+l10CEMjl08AQ1HQEZ3VBG8q8lk5r8u9lunjrXmZOH34xHp8kIwFgwFIq0r0RRucLLwYiWC6dtroMoqKdhjguEFJuAZtNb0nu2d32xQmw8lj5YnlTVDV+eJj08dKdhrkozK0biaIjOLcjwh0ozFZlU1PK/+dJeifhFp05olNdZxvHwcysoZ34BP2QEOe2+FBq/cXIdDhZqGfOe3VWbeHFuKEQT8iflso7JMs2XeqVj41iI+nrPHbDMyjKP9lS+/zqrNQv4Bv7odRAAAbW8/V+Awcr234+v7F0MisSt4o67I7sxn2dOJHDZkyeQOEI2u9YPXP+nue+I7/9DVkQX/gJ/sGJkQQAHW1UgxSjsB5Sm9UYMnV8XhMq3mV4ahV216U19zW/dnTx6sDjhS+qGaHw/JQ1dHFrZ/KvQ/KYGk2KiyekxjQitAWI0jG/4sNtluAKeZOfhG17jXK9B1de5P0xMJgoDcbre6GXzw9BBCYLWYpxhKv44JOybFVZ8W0wZOU/i5SWeeIoSg2lq34jrnSk9FtmNb1kYQBOx2u9VX3205SqlgJySVmZCSs2c6z34B/2f8Bb3QztTkEZrcAAAAAElFTkSuQmCC", "rose": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAAD20lEQVR42sWUXUwcVRiGv3POzszOzrK7LMviLsEC1tJsWwSKtKlFEdNGG2OsCUSsYmNM4aKkqTcmRjOON/WGJrWJiUkTs15oYJs0aupf0oZNTUuwLGKFxNQUaKEsLD/DsjszOz/neKMELciNid/VOTnnPHm/N+/5AP7jIv92+Fnjod3PuoN7y7uf4J/p2C0/H6i8ceXWbQQANgCALMs4mUyy9W/Q+k1bWxufSCRMAICLB1rj2qrRUewRkVHKzV1t5sr3zpSMVQxO0gnTvN798/XuLRW2vhZ7qbVj56cH9zc2V2doZ6RYJNRBOGvavkEjD7UqC+/0+8uYYTU2VFVkwif26TXpmDqeGXf+YrjWAw1OHHUZWr1/UW26N6va4PUQ1bJRJOhlb6Z5JDGbjuYX4A7VnZkG70cCT/s94sTrmyoc/uFddRmnjtZOmGEBANk8xnMiwEMeEYFmQ1YzEMdjNCxRqF/kiG909dKZoRtX1jPw2ooxFO/sP7bNgLq7uoXEYBEO+TwwItowO58FUXCBDQjymg2HdB5vtzkm5a23zjW1xjYEnjz/yoWxehK/gyzgeILcQGD8/jKkPQ5MIh1+z6igcQTcFX6YRRRNq3nwICJgy/avB655iBjunVnO05pI0QuhFav020waykU36sxJECkWIB2w4BuyCo+qJoQdzOaJDRNRtIIqI4swsoGHQ9/dyjS8uP/aXIi1/0KsspSXoid5HzysI7iXyQLnMOBXTDjAe4ExhJYKBZhuKpayQRIeGxi/+EDLjDEUdUPvrtqSPd4qKUsBF37S8qBaNisgmwrMgW2cG9IFkyJCaTnvhprfaNccdZ3cNNine994mnNxJYUl4+bIzGRfEeWaOjMCSLoDw5xJU0UMVy9S2KVjxyF8X9e174/9M9hoo7QPfXCq5ktzdnC0kA2gJToftbmZwg6x3uHEgm2I9wOWWmUhlriAEi/L8BRWlKT9gIeyLOOWlhaUTCZZUSxytjka3icsGeBirv7skYbj1aJ2MCSRSrLqPmwE0QAwoqXeG/0xmZza/C/3nOvxLcxPKLphngLVodtNYsfKSlVfIPD517dz74TqXKfvqsL5hPJxbrOBshab48rRx/XcdDejznMlIYlNFXI5A7v7GKVCjjoD8XjcgDicAQBo628jsbEYUxSFbgpE1JXnEF7BjklySw6WBE6rq4xejgiBHUd6PvxKlmUM7wMoSKGJ9oSzpcKgV5gyLJqRfFJqYVYv4wXMD1vZXx/xVaZufnKCa+xSLFC2HrB/8/DVt9sfEyS2R3L7olouv+xD6NJZ5YuFP+8x+D/qDwXhsCb4w7NoAAAAAElFTkSuQmCC", "peony": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAAEMElEQVR42sWUX2xTVRzHf+fce3v7/7Yd3dqt6wb7xwpjwjQkgG4gJKgsGGNJjNGo0RnCeCAjMRhwNqD1QVAyjPNBNCYa7R7cwxgjMQGjbIubY0IZ3Qab6/7gOnr7v7e9f3p86sRt+mTi9+mc8/DJ9/s95/wA/mOhlQeEEIQQIvn94PnzxvejV2o32W3N3paLJy+/fcZebLUZo0o23Xj8yOy/AvOw6yc/3Gou5Jq0Zn2zTqV29k4NT1xRRp90O58aeBQVlcpaliPRWGrxZuALxuV8r6GlRc6boJdhPh+FEFJGP/t8u6PQek1ZDKlFPgyyxggNWkeFXmaBecA3GjkraOsdsHgrVVDMmdpnJu+HEUIdeQ6VX7zrcqGmpiZWlRA/MXOca2lpTpJpEbjKSqDSKWKJIHQrGVLuzASglNaB2mxWZIYhyXBs49N1W7/1DQ+kAADwcnaPJ1deXftseW3VMzJLK+tq65iiuscoCiOsqLQ4YWQgnklRdmcpnhofR9lFntbZLdhiNW+wm0z78pzlyG6fmwoJ2YgiiNkMn1BZNthBQ2OYG50EtqQISspK4YCMwKhiQbIwMDc1S5jpOSQhSMosNbQK6Jg1nvqK6T1cKtrY59SbITx8B+5JWYiLEjgkCdjqcijcXg9R/02QFmNAGwyQ4SOinlX3OGH9Qp6zHFklUR9hGp2YCM9PLhlBZrc4lO9jE8CXacFk5iCTSACIOaDNapAUnhiIAoKZSXjpG4Pe4n7Dqku5/sOv2V8u+W9sO7jF5hemG68GA3gk/gfUFDphV8VGmPstAHpOCxquCIDSICmRgeH4rDasT+w30LT+597hnr85BADUevbN+gqbuaXMaerPEKXHrFVDX2CIdPuHcgKDc0szCyBEogRyoBDASEOxl0ORXI3XuufIqsgAQBSS5WeCucYThzp3Tk7HTutZBgRI5zrvDWCpch22FlnJvD+A7s8EAeuZ9D5b9YXuD76bALeb/OPXy6uj/aVzd1H6WDCaVDKyJmDFavTytl2uRCTB982NWkwlOuApcWcxXzE4NjaGurq6lJUOobG9kQYA2LR/R0UyLb+6gzFArUDhPYzm7Lw20fz1/E8J34ORvqAemulC5hKH6dc8Hk/O5XOt6RABAHnDe2hvOBa/IIpyjY6n5BqgIpuryqMFrO74NWs6K8eVA96jnUcBAA6ffqX001Nfzq45HBpaGphHytYfo2i0VxCyT2CKZmYWUv0HaW7cwukFrc3Y6W79+HZbW5suGAxmXC4X8Xg8uZVVLT9sK2vFkogWaIxzSAaUFQEX6FSTDeVVP4YkIfR867nb7Vfbac9uT+qv6QQIISAPA5c77OvoyxYYubsaWs2zWDeiCOh3zqDFjxee+SaZSvkJIciz26M8nGolbM0OX3/nxRf0Bg2nyMRGMBm98NbFbvg/9SezQcKM9Fz4owAAAABJRU5ErkJggg==", "tulip": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAAEJ0lEQVR42sWUW2xURRjHv5lzzt4v3e62tHTL2hsthdLaRsQAAjWFipiItYKNUZDafTBoNCZWIKwnMQbTkCgPYoxiSkRMqwkmNHFTElmuKoVub0DZtpZu6fbevZyzZ0/PZXzQQpdAfNP/08xk8sv/+/4zH8B/IY9nI72w9tY3VrRXfGB968iruw4d37vzgasICKDkg0Wqra2lWltbCQColw8eKaEjsc/E8Ym1S4oL7ngNgz2BJTNW99AT30jTs3X+7sGTuy/+8OODZujFG1uFLovdWt+cMM6fjlwKRZ5ZVVzZQ6mw1KxdIY9GisYnZmQMsaq8nEwszsuVJx5719+WNSbXDKnBl1tbFQAAagHW0lJLNbpPRcp2lGRbMPNpoH8sLzNKG5wZaZpQV4AQkcb5MRvF8AqaFyVlAIWRt2BkhylVRwRT4Xmfz0eSHPb1FSMAIFlndTeXI6SkMTklPKUD7+/XIRLn0XPr1wBtNsCwv5/4pyYpPx2itkRyXHK33P76KVZ9aA8BKpjr79V4jVJ4M70sRbYxafTB3jaYF2Royt8E83YdCJMxGBq6C65CpwJRhG8P3+kYsZeuc3/llpIcHvjyjU8kvfTmuduDjp22VSAnVFoMjYMWKJAMGDoGh8EW0EK3OgWIUyA3mom0BowcVnPKQGe3BQBmkoB8XGkz6pmbf8DMPqq/q3ylbEKdwgSmLRhesxWCGOfgCpqGdiUIL9JO4DkOOqbC5Jo1+p1mW34Erv7NuRfKb96u4IXTnd0bXlpjHbUntp7jxlG/loM99tXgslkgOjoCxlQHrCBWeOHpJ2FeR0PfWAgNFCQ2YIuQcfkXf1uSQ4/Hg+OOu9ucOdomUdD0XI0Kmeq45NAnRJJeZCf8XBaocQkjAZNYXFLjoTCVnWASwVum7QPZwsgC555Dn89HnqoqXS0m8JlDh+feseu5OSZFsz0S4VVxOEr9KXKoWR1WR2gO02NRrBr1PGKM79d/e7Sl93zv7CNSvq+m/btO+iWuLsgnVJhTA+Z0vTl9uXVpfJYMqJxAHA5tAU9rN+aEcy4CAGZZVgYAwIu/YUNDAwMA8Hxd1TqLRvvKFoMZSjiS2Jydtb+somj948vMwWKnIWrLLS1zuTI/TJW0a1mWVW+svEEe6XDPxzXPhmPiMZUXXQ4OSYUaTSI3zzWBZU39FUskQBHsOfz2124AAA94MAv3H3VSKHWNdTaTUTkgyVKlWY9dskZPBuPi2XKdQQrPRYN0inm6ad/xMQBwezweDB8BsCgZllQyI/BEUckkUoHwEQWIjFBaKn3N5XReoE2OE7sbv+j79Z+xxrKs+jBYErD585/DWMW3DEbtJEPTl4SoMoAUSsegzGM0wROEELSJ9Sn/NksX9xBVV1drMsote3UGrUYlxMRNCf7vj/50Bv5P/QXBMddIaky6fwAAAABJRU5ErkJggg=="};
function frameIcon(c){
 if(FICON[c])return FICON[c].complete&&FICON[c].width?FICON[c]:null;
 if(!FICON_SRC[c])return null;const i=new Image();i.src=FICON_SRC[c];FICON[c]=i;return null}
function drawChest(ch){
 const x=ch.x*T+32,y=ch.y*T+50;
 let k=0;if(ch._b>0){ch._b=Math.max(0,ch._b-FDT);k=Math.sin(ch._b/.4*Math.PI)*.12}
 g.save();g.translate(x,y+4);g.scale(1-k*.5,1+k);
 if(IM.chest){g.drawImage(IM.chest,-25,-49,50,50)}else{g.fillStyle='#8a5a2b';g.fillRect(-20,-28,40,26)}
 // Wooden item frame on the chest front: beveled wood, brass nails, cream plaque, crisp icon
 g.fillStyle='rgba(0,0,0,.3)';g.fillRect(-12,-28,26,24);
 g.fillStyle='#6b4122';g.fillRect(-13,-30,26,24);
 g.fillStyle='#b27a3f';g.fillRect(-13,-30,26,2);g.fillRect(-13,-30,2,24);
 g.fillStyle='#4a2a14';g.fillRect(-13,-8,26,2);g.fillRect(11,-30,2,24);
 g.fillStyle='#2e1a0c';g.fillRect(-10,-27,20,18);
 g.fillStyle='#f1e3c2';g.fillRect(-9,-26,18,16);
 g.fillStyle='#e2cf9f';g.fillRect(-9,-18,18,8);
 g.fillStyle='rgba(255,255,255,.45)';g.fillRect(-9,-26,18,1);g.fillRect(-9,-26,1,16);
 g.fillStyle='rgba(120,80,30,.35)';g.fillRect(-9,-11,18,1);g.fillRect(8,-26,1,16);
 for(const [nx,ny] of [[-11,-28],[10,-28],[-11,-9],[10,-9]]){g.fillStyle='#7a5a1c';g.fillRect(nx,ny,2,2);g.fillStyle='#f2d27a';g.fillRect(nx,ny,1,1)}
 if(ch.crop&&visCrop(ch.crop)){
  const ic=frameIcon(ch.crop);
  if(ic){const bob=(S.b[ch.crop]||0)>0?Math.round(Math.sin(NOW*3+ch.x)*.6):0;g.drawImage(ic,-9,-27+bob,18,18)}
 }else{
  g.strokeStyle='#b59a6a';g.lineWidth=1;g.setLineDash([2,2]);g.strokeRect(-6.5,-24.5,13,12);g.setLineDash([]);
  g.fillStyle='#a98a58';g.font='bold 10px system-ui';g.textAlign='center';g.fillText('?',0,-15);g.textAlign='left';
 }
 g.restore();
}
function drawStore(){}
const fx=[],MAX_FX=240;
function burst(x,y,col,n=6,spd=65,up=55){
 for(let i=0;i<n&&fx.length<MAX_FX;i++){
  const a=Math.random()*Math.PI*2,sp=(.4+Math.random()*.7)*spd;
  fx.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*.45-up*(.6+Math.random()*.6),c:col,sz:2.5+Math.random()*2.5,a:0,life:.45+Math.random()*.3});
 }
}
function drawFx(dt){
 for(let i=fx.length-1;i>=0;i--){
  const f=fx[i];f.a+=dt;if(f.a>=f.life){const last=fx.pop();if(i<fx.length)fx[i]=last;continue}
  f.vy+=(f.g??190)*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;
  g.globalAlpha=1-f.a/f.life;g.fillStyle=f.c;
  g.beginPath();g.arc(f.x,f.y,f.sz*(1-f.a/f.life*.35),0,7);g.fill();
 }
 g.globalAlpha=1;
}
const pops=[];function pop(x,y,t,c){
 let px=x,py=y;
 for(let pass=0;pass<4;pass++){
  let clash=false;
  for(let i=pops.length-1;i>=Math.max(0,pops.length-14);i--){
   const q=pops[i];if(q.a>0.75)continue;
   if(Math.abs(q.x-px)<92&&Math.abs((q.y-q.a*28)-py)<22){py-=22;px+=(pass%2===0?10:-10);clash=true;break;}
  }
  if(!clash)break;
 }
 pops.push({x:px,y:py,t,c:c||'#fff',a:0});
}
function spawnDrop(crop,x,y,auto){
 const a=Math.random()*Math.PI*2,sp=36+Math.random()*46;
 ITEM_DROPS.push({crop,x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*.65,z:12,vz:125+Math.random()*38,rot:(Math.random()-.5)*.4,vr:(Math.random()-.5)*4,age:0,bounces:0,auto:!!auto,claim:null});
}
function stepDrops(dt){
 const r=rectOf(S.land);
 const x0=(r[0]+.25)*T,x1=(r[2]+.75)*T,y0=(r[1]+.25)*T,y1=(r[3]+.75)*T;
 for(let i=ITEM_DROPS.length-1;i>=0;i--){
  const d=ITEM_DROPS[i];
  if(!visCrop(d.crop))continue;
  d.age+=dt;
  if(d.z>0||d.vz>0){
   d.vz-=430*dt;
   d.z+=d.vz*dt;
   d.x+=d.vx*dt;
   d.y+=d.vy*dt;
   d.rot+=d.vr*dt;
   if(d.x<x0){d.x=x0;d.vx=Math.abs(d.vx)*.5}
   if(d.x>x1){d.x=x1;d.vx=-Math.abs(d.vx)*.5}
   if(d.y<y0){d.y=y0;d.vy=Math.abs(d.vy)*.5}
   if(d.y>y1){d.y=y1;d.vy=-Math.abs(d.vy)*.5}
   if(d.z<=0){
    d.z=0;
    if(Math.abs(d.vz)>38&&d.bounces<2){
     d.vz=-d.vz*.48;
     d.vx*=.58;d.vy*=.58;d.vr*=.45;
     d.bounces++;
    }else{
     d.vz=0;d.vx=0;d.vy=0;d.vr=0;d.rot=0;
    }
   }
  }
  // Auto-scoop manual player drops shortly after they finish bouncing
  if(d.auto&&d.age>1.15&&d.z===0&&!d.claim){
   const ch=chestFor(d.crop);
   if(ch){
    S.b[d.crop]++;S.h[d.crop]++;
    burst(d.x,d.y-6,'#ffe27a',4,35,30);
    ch._b=.28;
   }
   ITEM_DROPS.splice(i,1);
  }
 }
}
function pushDrops(L){
 for(const d of ITEM_DROPS){
  if(!visCrop(d.crop))continue;
  const im=IM[d.crop+'_item']||IM[d.crop+'_4'];
  if(!im)continue;
  const bob=d.z===0?Math.sin(NOW*4+d.x*.1)*1.8:0;
  L.push([d.y+4,()=>{
   const sc=Math.max(.55,1-d.z/85);
   g.fillStyle='rgba(0,0,0,.22)';
   g.beginPath();g.ellipse(d.x,d.y+2,12.5*sc,4.8*sc,0,0,7);g.fill();
   g.save();g.translate(d.x,d.y-14-d.z+bob);g.rotate(d.rot);
   g.drawImage(im,-17,-17,34,34);
   g.restore();
  }]);
 }
}
function drawPops(dt){for(let i=pops.length-1;i>=0;i--){const q=pops[i];q.a+=dt;if(q.a>1.1){pops.splice(i,1);continue}
 g.globalAlpha=Math.min(1,(1.1-q.a)*2);g.font='bold 18px system-ui';g.lineWidth=4;g.strokeStyle='#000a';g.strokeText(q.t,q.x-14,q.y-q.a*28);g.fillStyle=q.c;g.fillText(q.t,q.x-14,q.y-q.a*28);g.globalAlpha=1}}
const TREES=[];
const WIM={};
const WORLD_PROPS=[];
const WORLD_FLIES=[];
// Pure-nature world asset pack (no buildings, no berry bushes)
(function loadWorldAssets(){
 const files=[
  'oak_v3','stump',
  'rock_moss_1','rock_moss_2','rock_moss_3','rock_moss_4',
  'rock_grey_1','rock_grey_2','rock_grey_3',
  'twig_0','twig_1','twig_2','twig_3',
  'fl_0','fl_1','fl_2','fl_3',
  'wf_0','wf_1','wf_2','wf_3',
  'mush_0','mush_1','mush_2','mush_3',
  'lily_0','lily_1','lily_2','lily_3','lily_4',
  'grass_a','grass_b',
  'reed_0','reed_1','reed_2',
  'bfly_blue_open','bfly_blue_closed',
  'bfly_monarch_open','bfly_monarch_closed',
  'snail_leafhat'
 ];
 const art=(typeof self!=='undefined'&&self.MOSSVILLE_ART)?self.MOSSVILLE_ART:'art171';
 files.forEach(k=>{
  const im=new Image();
  im.onload=()=>{WIM[k]=im};
  im.src='world_assets/'+k+'.png?v='+art;
 });
})();
function worldPonds(){
 return [
  {id:'west',cx:9.55*T,cy:7.15*T,rx:1.68*T,ry:1.22*T},
  {id:'east',cx:22.05*T,cy:10.05*T,rx:1.28*T,ry:0.94*T}
 ];
}
function worldPondRect(){
 return worldPonds()[0];
}
function inWorldPond(tx,ty,pad=0){
 return worldPonds().some(p=>{
  const dx=(tx*T+T/2-p.cx)/(p.rx+pad*T);
  const dy=(ty*T+T/2-p.cy)/(p.ry+pad*T);
  return dx*dx+dy*dy<1;
 });
}
function nearestWaterSource(hx,hy){
 let best=null,bestD=1e9;
 // 1. Player-placed custom pond tiles (preferred whenever closer!)
 if(S.water){
  for(const k in S.water){
   if(!S.water[k])continue;
   const parts=k.split(',');
   const tx=+parts[0],ty=+parts[1];
   if(!unlocked(tx,ty))continue;
   const px=tx*T+T/2,py=ty*T+T/2;
   const d=Math.hypot(px-hx,py-hy);
   if(d<bestD){bestD=d;best={x:px,y:py}}
  }
 }
 // 2. Natural woodland ponds around the starter valley
 const r=rectOf(S.land);
 if(S.land===0&&!inR(9,7,r)){
  for(const p of worldPonds()){
   const ang=Math.atan2(hy-p.cy,hx-p.cx);
   const px=p.cx+Math.cos(ang)*(p.rx-6);
   const py=p.cy+Math.sin(ang)*(p.ry-6);
   const d=Math.hypot(px-hx,py-hy);
   if(d<bestD){bestD=d;best={x:px,y:py}}
  }
 }
 return best;
}
function viewBounds(){
 const r=rectOf(S.land);
 return [(r[0]-3.4)*T,(r[1]-2.1)*T,(r[2]+3.4)*T,(r[3]+2.35)*T];
}
function fitZoom(){
 const [,y0,,y1]=viewBounds();
 return Math.max(MINZ,Math.min(MAXZ,cv.height/(y1-y0)));
}
function minZoom(){
 return fitZoom();
}
function clearLand(){
 TREES.length=0;
 WORLD_PROPS.length=0;
 WORLD_FLIES.length=0;
 const r=rectOf(S.land);
 const trRows=activeCarts().map(trackYOf);
 const pondFree=S.land===0&&!inR(9,7,r);
 // 1. Organic open-world oak forest ring (oak1, oak2, oak3 variety)
 for(let ty=r[1]-4;ty<=r[3]+4;ty++){
  for(let tx=r[0]-5;tx<=r[2]+5;tx++){
   if(inR(tx,ty,r))continue;
   if(trRows.includes(ty))continue;
   if(pondFree&&inWorldPond(tx,ty,0.95))continue;
   if(S.clearedTrees&&S.clearedTrees[tx+','+ty])continue;
   const dx=tx<r[0]?r[0]-tx:tx>r[2]?tx-r[2]:0;
   const dy=ty<r[1]?r[1]-ty:ty>r[3]?ty-r[3]:0;
   const ring=Math.max(dx,dy);
   // Carve breathing room around the clearing edges for meadow props & glades
   if(ring===1&&hash(tx,ty,101)<0.56)continue;
   if(ring===2&&hash(tx,ty,102)<0.22)continue;
   if(ring>=4&&hash(tx,ty,103)<0.18)continue;
   const jx=(hash(tx,ty,11)-.5)*28,jy=(hash(tx,ty,22)-.5)*22;
   const ox=tx<r[0]?-18:tx>r[2]?18:0;
   const oy=ty<r[1]?-12:ty>r[3]?46:0;
   const rv=hash(tx,ty,33);
   TREES.push({
    tx,ty,
    x:tx*T+T/2+jx+ox,
    y:ty*T+T-2+jy+oy,
    v:rv>.67?3:rv>.33?2:1,
    s:.88+hash(tx,ty,44)*.38,
    flip:hash(tx,ty,66)>.5,
    fall:-1
   });
  }
 }
 // 2. Curated pure-nature props outside the unlocked clearing
 const addProp=(k,tx,ty,sc=1,flip=false,ox=0,oy=0,w=0,h=0)=>{
  const id=Math.floor(tx)+','+Math.floor(ty)+':'+k;
  if(S.clearedProps&&S.clearedProps[id])return;
  const px=tx*T+T/2+ox,py=ty*T+T-2+oy;
  WORLD_PROPS.push({id,k,tx,ty,x:px,y:py,sc,flip,w,h,sway:hash(tx,ty,88)*6.28});
 };
 // Pond bank reeds, mossy boulders, snail & wildflowers (starter vista)
 if(pondFree){
  const p=worldPondRect();
  addProp('reed_0',7.9,6.2,0.72,false,6,6);
  addProp('reed_1',8.0,7.5,0.78,true,4,2);
  addProp('reed_2',10.6,5.7,0.68,false,0,10);
  addProp('reed_0',10.9,7.6,0.66,true,0,0);
  addProp('rock_moss_1',8.15,8.05,0.48,false,0,0);
  addProp('rock_moss_2',10.85,5.9,0.42,true,0,4);
  addProp('rock_grey_1',7.65,7.05,0.34,false,0,6);
  addProp('snail_leafhat',8.6,8.22,1.65,false,0,0);
  addProp('wf_0',8.8,5.75,1.0,false,0,0);
  addProp('fl_1',10.2,8.45,1.05,true,0,0);
  addProp('wf_2',11.0,8.1,0.95,false,0,0);
  addProp('mush_1',7.85,8.2,1.45,false,0,0);
  // East spring pond bank dressing
  addProp('reed_1',20.95,9.35,0.68,false,0,2);
  addProp('reed_0',23.05,10.55,0.62,true,0,0);
  addProp('rock_moss_3',22.85,9.2,0.38,true,0,0);
  addProp('wf_1',21.2,10.95,0.92,false,0,0);
  // Butterflies drifting around the pond & wildflower glades
  WORLD_FLIES.push(
   {type:'blue',bx:p.cx+24,by:p.cy-26,ax:54,ay:28,sp:0.62,ph:0.2},
   {type:'monarch',bx:p.cx-18,by:p.cy+12,ax:48,ay:32,sp:0.54,ph:2.1},
   {type:'blue',bx:(r[2]+1.6)*T,by:(r[1]+2.2)*T,ax:60,ay:40,sp:0.48,ph:4.0},
   {type:'monarch',bx:(r[0]-0.6)*T,by:(r[3]-0.8)*T,ax:52,ay:30,sp:0.58,ph:1.3},
   {type:'blue',bx:(r[2]+1.4)*T,by:(r[3]-1.4)*T,ax:44,ay:26,sp:0.66,ph:5.2}
  );
 }
 // Scatter stumps, mossy/grey rocks, mushrooms, twigs, grass tufts & wildflower drifts
 const rockKeys=['rock_moss_1','rock_moss_2','rock_moss_3','rock_moss_4','rock_grey_1','rock_grey_2','rock_grey_3'];
 const flKeys=['fl_0','fl_1','fl_2','fl_3','wf_0','wf_1','wf_2','wf_3'];
 const mushKeys=['mush_0','mush_1','mush_2','mush_3'];
 const twigKeys=['twig_0','twig_1','twig_2','twig_3'];
 for(let ty=r[1]-3;ty<=r[3]+3;ty++){
  for(let tx=r[0]-4;tx<=r[2]+4;tx++){
   if(inR(tx,ty,r))continue;
   if(trRows.includes(ty))continue;
   if(pondFree&&inWorldPond(tx,ty,0.45))continue;
   const h1=hash(tx,ty,201),h2=hash(tx,ty,202),h3=hash(tx,ty,203);
   const jx=(h2-.5)*30,jy=(h3-.5)*20;
   const dx=tx<r[0]?r[0]-tx:tx>r[2]?tx-r[2]:0;
   const dy=ty<r[1]?r[1]-ty:ty>r[3]?ty-r[3]:0;
   const ring=Math.max(dx,dy);
   if(ring===1){
    if(h1<0.14)addProp('stump',tx,ty,0.52+h2*0.18,h3>.5,jx,jy);
    else if(h1<0.28)addProp(rockKeys[Math.floor(h2*rockKeys.length)],tx,ty,0.34+h3*0.16,h2>.5,jx,jy);
    else if(h1<0.58)addProp(flKeys[Math.floor(h2*flKeys.length)],tx,ty,0.9+h3*0.35,h2>.5,jx,jy);
    else if(h1<0.72)addProp(mushKeys[Math.floor(h2*mushKeys.length)],tx,ty,1.35+h3*0.45,h2>.5,jx,jy);
    else if(h1<0.86)addProp(h2>.5?'grass_a':'grass_b',tx,ty,0.68+h3*0.24,h2>.5,jx,jy);
    else addProp(twigKeys[Math.floor(h2*twigKeys.length)],tx,ty,1.35+h3*0.4,h2>.5,jx,jy);
   }else{
    if(h1<0.10)addProp(rockKeys[Math.floor(h2*rockKeys.length)],tx,ty,0.32+h3*0.18,h2>.5,jx,jy);
    else if(h1<0.30)addProp(flKeys[Math.floor(h2*flKeys.length)],tx,ty,0.85+h3*0.3,h2>.5,jx,jy);
    else if(h1<0.42)addProp(mushKeys[Math.floor(h2*mushKeys.length)],tx,ty,1.25+h3*0.4,h2>.5,jx,jy);
    else if(h1<0.56)addProp(h2>.5?'grass_a':'grass_b',tx,ty,0.64+h3*0.22,h2>.5,jx,jy);
   }
  }
 }
 // Add a few delicate wildflower tufts tucked gently along the outside rim of the clearing grass
 const rim=[
  [r[0]+0.15,r[1]-0.45],[r[2]-0.25,r[1]-0.45],
  [r[0]-0.52,r[1]+0.6],[r[2]+0.52,r[1]+1.5],
  [r[0]-0.48,r[3]-0.8],[r[2]+0.48,r[3]-0.6]
 ];
 rim.forEach(([fx,fy],idx)=>{
  addProp(flKeys[idx%flKeys.length],fx,fy,0.95,idx%2===0,0,0);
 });
}
function drawOneNaturalPond(p){
 g.save();
 g.beginPath();
 g.ellipse(p.cx,p.cy+2,p.rx+12,p.ry+10,0,0,Math.PI*2);
 g.fillStyle='rgba(46,72,38,0.48)';
 g.fill();
 g.beginPath();
 g.ellipse(p.cx,p.cy,p.rx+5,p.ry+4,0,0,Math.PI*2);
 g.fillStyle='#5c6348';
 g.fill();
 const grad=g.createRadialGradient(p.cx-12,p.cy-10,10,p.cx,p.cy,Math.max(p.rx,p.ry));
 grad.addColorStop(0,'#4e9896');
 grad.addColorStop(0.55,'#35747b');
 grad.addColorStop(1,'#24525a');
 g.beginPath();
 g.ellipse(p.cx,p.cy,p.rx,p.ry,0,0,Math.PI*2);
 g.fillStyle=grad;
 g.fill();
 g.strokeStyle='rgba(205,244,238,0.28)';
 g.lineWidth=1.6;
 const ripN=p.id==='west'?4:3;
 for(let i=0;i<ripN;i++){
  const ph=NOW*0.75+i*1.6+(p.id==='east'?1.2:0);
  const rx=p.cx+(i%2===0?-18:20)+Math.sin(ph)*10;
  const ry=p.cy-18+i*16;
  g.beginPath();
  g.ellipse(rx,ry,14+Math.sin(ph*1.3)*4,3.8,0,0,Math.PI*2);
  g.stroke();
 }
 const lilies=p.id==='west'
  ?[['lily_0',p.cx-38,p.cy-18,1.15],['lily_1',p.cx+28,p.cy+16,1.2],['lily_2',p.cx-14,p.cy+26,1.08],['lily_3',p.cx+38,p.cy-22,1.1],['lily_4',p.cx-52,p.cy+10,1.05]]
  :[['lily_1',p.cx-24,p.cy-12,1.08],['lily_3',p.cx+20,p.cy+14,1.05],['lily_0',p.cx+8,p.cy-18,0.98]];
 lilies.forEach(([k,lx,ly,sc],i)=>{
  const im=WIM[k];if(!im)return;
  const bob=Math.sin(NOW*1.2+i*1.4)*1.6;
  const w=im.width*sc,h=im.height*sc;
  g.drawImage(im,lx-w/2,ly-h/2+bob,w,h);
 });
 g.restore();
}
function drawWorldPond(){
 const r=rectOf(S.land);
 // 1. Natural meadow ponds
 if(S.land===0&&!inR(9,7,r)){
  for(const p of worldPonds())drawOneNaturalPond(p);
 }
 // 2. Player-placed custom pond tiles (S.water) with merged mossy shoreline & shimmer
 if(S.water){
  g.save();
  for(const k in S.water){
   if(!S.water[k])continue;
   const parts=k.split(',');
   const tx=+parts[0],ty=+parts[1];
   if(!unlocked(tx,ty))continue;
   const px=tx*T,py=ty*T;
   const n=waterAt(tx,ty-1),so=waterAt(tx,ty+1),w=waterAt(tx-1,ty),e=waterAt(tx+1,ty);
   const padN=n?0:4,padS=so?0:4,padW=w?0:4,padE=e?0:4;
   // Earthy rim on exposed edges
   g.fillStyle='#5c6348';
   g.fillRect(px+Math.max(0,padW-2),py+Math.max(0,padN-2),T-Math.max(0,padW-2)-Math.max(0,padE-2),T-Math.max(0,padN-2)-Math.max(0,padS-2));
   // Shimmering teal-blue pond water
   g.fillStyle='#357a82';
   g.fillRect(px+padW,py+padN,T-padW-padE,T-padN-padS);
   g.fillStyle='#4a9999';
   g.fillRect(px+padW+4,py+padN+4,Math.max(0,T-padW-padE-8),Math.max(0,T-padN-padS-8));
   // Gentle animated ripple highlight
   const ph=NOW*0.9+(tx*1.3+ty*0.9);
   g.strokeStyle='rgba(205,244,238,0.34)';
   g.lineWidth=1.5;
   g.beginPath();
   g.ellipse(px+T/2+Math.sin(ph)*7,py+T/2+Math.cos(ph*0.8)*4,11+Math.sin(ph*1.4)*3,3.2,0,0,Math.PI*2);
   g.stroke();
  }
  g.restore();
 }
}
function drawWorldProp(pr){
 const im=WIM[pr.k];if(!im)return;
 const w=(pr.w||im.width)*pr.sc,h=(pr.h||im.height)*pr.sc;
 const isTall=pr.k.startsWith('reed_')||pr.k.startsWith('grass_')||pr.k.startsWith('fl_')||pr.k.startsWith('wf_');
 g.save();
 g.translate(pr.x,pr.y);
 if(pr.flip)g.scale(-1,1);
 if(isTall)g.rotate(Math.sin(NOW*1.15+pr.sway)*0.032);
 g.drawImage(im,-w/2,-h+4,w,h);
 g.restore();
}
function drawWorldFlies(){
 if(!WORLD_FLIES.length)return;
 for(const f of WORLD_FLIES){
  const t=NOW*f.sp+f.ph;
  const x=f.bx+Math.sin(t)*f.ax+Math.cos(t*2.1)*10;
  const y=f.by+Math.cos(t*0.85)*f.ay+Math.sin(t*3.2)*6;
  const flap=Math.sin(NOW*14+f.ph)>0?'open':'closed';
  const im=WIM['bfly_'+f.type+'_'+flap];
  if(!im)continue;
  g.save();
  g.translate(x,y);
  if(Math.cos(t)<0)g.scale(-1,1);
  g.drawImage(im,-10,-7,20,14);
  g.restore();
 }
}
function wildReward(k){
 if(k==='stump')return 12;
 if(k.startsWith('rock_'))return 18;
 if(k.startsWith('mush_'))return 8;
 if(k.startsWith('twig_'))return 6;
 return 0;
}
function tryClearWildAt(pt){
 const r=rectOf(S.land);
 // 1. Clearable wild props (stumps, boulders, mushrooms, twigs)
 let bestI=-1,bestD=34;
 for(let i=0;i<WORLD_PROPS.length;i++){
  const pr=WORLD_PROPS[i];
  const rw=wildReward(pr.k);if(!rw)continue;
  if(inR(Math.floor(pr.tx),Math.floor(pr.ty),r))continue;
  const dx=pt.x-pr.x,dy=pt.y-(pr.y-14);
  const d=Math.hypot(dx,dy);
  if(d<bestD){bestD=d;bestI=i}
 }
 if(bestI>=0){
  const pr=WORLD_PROPS[bestI];
  const rw=wildReward(pr.k);
  if(!S.clearedProps)S.clearedProps={};
  S.clearedProps[pr.id]=1;
  WORLD_PROPS.splice(bestI,1);
  S.coins+=rw;
  if(typeof SND!=='undefined'&&SND.harvest)SND.harvest();
  const col=pr.k.startsWith('rock_')?'#b8c2c7':pr.k.startsWith('mush_')?'#e88b7a':'#c79a63';
  burst(pr.x,pr.y-10,col,7,65,50);
  pop(pr.x,pr.y-26,'+'+rw+'c','#e8c56b');
  if(typeof saveGame==='function')saveGame();
  ui();
  return true;
 }
 // 2. Clearable wild oak trees (falling timber animation!)
 let bestT=null,bestTD=48;
 for(let i=0;i<TREES.length;i++){
  const t=TREES[i];
  if(t.fall>=0||inR(t.tx,t.ty,r))continue;
  const dx=pt.x-t.x,dy=pt.y-(t.y-42);
  const d=Math.hypot(dx,dy);
  if(d<bestTD){bestTD=d;bestT=t}
 }
 if(bestT){
  bestT.fall=0;
  if(!S.clearedTrees)S.clearedTrees={};
  S.clearedTrees[bestT.tx+','+bestT.ty]=1;
  S.coins+=25;
  if(typeof SND!=='undefined'&&SND.harvest)SND.harvest();
  burst(bestT.x,bestT.y-36,'#7dd38a',9,75,65);
  burst(bestT.x,bestT.y-20,'#a57d4d',6,55,40);
  pop(bestT.x,bestT.y-64,'+25c','#e8c56b');
  if(typeof saveGame==='function')saveGame();
  ui();
  return true;
 }
 return false;
}
function drawFloor(){}
function treeDraw(t,dt){
 const im=t.v===3?(WIM.oak_v3||IM.oak2||IM.oak1):IM['oak'+t.v];
 if(!im)return;
 let sc=t.s,al=1;
 if(t.fall>=0){t.fall+=dt;sc=t.s*Math.max(0,1-t.fall/.8);al=Math.max(0,1-t.fall/.8)}
 g.save();g.globalAlpha=al;g.translate(t.x,t.y);if(t.flip)g.scale(-1,1);g.rotate(t.fall>=0?t.fall*.8:Math.sin(NOW*.9+t.x*.05)*.012);g.drawImage(im,-64*sc,-122*sc,128*sc,128*sc);g.restore();
}
function clampCam(c){
 const [bx0,by0,bx1,by1]=viewBounds(),bw=bx1-bx0,bh=by1-by0;
 const vw=cv.width/c.z,vh=cv.height/c.z;
 c.x=vw>=bw?(bx0+bx1-vw)/2:Math.max(bx0,Math.min(bx1-vw,c.x));
 c.y=vh>=bh?(by0+by1-vh)/2:Math.max(by0,Math.min(by1-vh,c.y));
}
function camStep(){
 if(!started&&GAME_READY){
  const [bx0,by0,bx1,by1]=viewBounds(),bw=bx1-bx0,bh=by1-by0;
  const z=Math.min(MAXZ,Math.max(fitZoom(),innerWidth<=820?fitZoom()*1.45:fitZoom()*1.18));
  const vw=cv.width/z,vh=cv.height/z;
  const cx=(bx0+bx1-vw)/2,cy=(by0+by1-vh)/2;
  const ax=Math.max(0,(bw-vw)*0.42),ay=Math.max(0,(bh-vh)*0.42);
  CAM.z+=(z-CAM.z)*Math.min(1,FDT*2.5);
  CAM.x=cx+Math.sin(NOW*0.18)*ax;
  CAM.y=cy+Math.sin(NOW*0.12)*ay;
  clampCam(CAM);VX=CAM.x;return;
 }
 keyPan(FDT);if(CAM.follow){const k=Math.min(1,FDT*6);CAM.z+=(CAM.tz-CAM.z)*k;CAM.x+=(CAM.tx-CAM.x)*k;CAM.y+=(CAM.ty-CAM.y)*k;
  if(Math.abs(CAM.tz-CAM.z)<.002&&Math.abs(CAM.tx-CAM.x)<.5&&Math.abs(CAM.ty-CAM.y)<.5)CAM.follow=false}
 clampCam(CAM);VX=CAM.x}
function frameFarm(inst){
 const [x0,y0,x1,y1]=viewBounds();
 let z=minZoom();
 if(innerWidth<=820)z=Math.min(MAXZ,Math.max(z,fitZoom()*1.45));
 const r=rectOf(S.land);
 const fx=innerWidth<=820?(r[0]+r[2]+1)*T/2:(x0+x1)/2;
 const fy=innerWidth<=820?(r[1]+Math.min(r[3]+1,r[1]+6.5))*T/2:(y0+y1)/2;
 CAM.tz=z;CAM.tx=fx-cv.width/z/2;CAM.ty=fy-cv.height/z/2;CAM.follow=true;
 if(inst){CAM.z=z;CAM.x=CAM.tx;CAM.y=CAM.ty;clampCam(CAM);CAM.tx=CAM.x;CAM.ty=CAM.y}}
function zoomAt(cx,cy,f){const r=cv.getBoundingClientRect(),sx=(cx-r.left)/r.width*cv.width,sy=(cy-r.top)/r.height*cv.height;
 const wx=CAM.x+sx/CAM.z,wy=CAM.y+sy/CAM.z;CAM.follow=false;CAM.z=Math.max(minZoom(),Math.min(MAXZ,CAM.z*f));CAM.x=wx-sx/CAM.z;CAM.y=wy-sy/CAM.z;clampCam(CAM);CAM.tz=CAM.z;CAM.tx=CAM.x;CAM.ty=CAM.y}
function zoomCenter(f){const r=cv.getBoundingClientRect();zoomAt(r.left+r.width/2,r.top+r.height/2,f)}
/* minecart train on a single horizontal bottom track (rolls left-to-right off screen) */
const TRAIN_GAP=82;
const trackYOf=()=>rectOf(S.land)[3]+1;
const cartCount=()=>Math.max(1,Math.min(MAX_CARTS,S.carts||1));
const cartParkX=c=>{
 const r=rectOf(S.land),n=cartCount(),cx=(r[0]+r[2]+1)*T/2;
 const lead=cx+(n-1)*TRAIN_GAP/2;
 return lead-(c&&c.idx||0)*TRAIN_GAP;
};
const cartOffX=()=>(rectOf(S.land)[2]+6)*T+48;
const cartStandOf=c=>({x:c.x,y:(rectOf(S.land)[3]+1)*T-6});
const cartStand=()=>cartStandOf(CARTS[0]);
const CARTS=Array.from({length:MAX_CARTS},(_,i)=>({idx:i,x:0,state:'idle',items:[],cap:25,waitT:0,_b:0,full:false}));
CARTS.forEach(c=>c.x=cartParkX(c));
const CART=CARTS[0];
const activeCarts=()=>CARTS.slice(0,cartCount());
const syncCartCaps=()=>{const cp=cartCapEach();CARTS.forEach(c=>c.cap=cp)};
const cartLoadCount=(c=CART)=>c.items.reduce((s,it)=>s+it.n,0);
const trainLoadCount=()=>activeCarts().reduce((s,c)=>s+cartLoadCount(c),0);
const trainCap=()=>{syncCartCaps();return activeCarts().reduce((s,c)=>s+c.cap,0)};
const cartValue=(c=CART)=>{const base=c.items.reduce((s,it)=>s+it.n*(CROPS[it.crop]?.sell||0),0);return Math.round(base*CART_BONUS*(c.full?CART_FULL_BONUS:1))};
const trainValue=(full)=>{const base=activeCarts().reduce((s,c)=>s+c.items.reduce((t,it)=>t+it.n*(CROPS[it.crop]?.sell||0),0),0);return Math.round(base*CART_BONUS*(full?CART_FULL_BONUS:1))};
function addToCart(c,crop,n){
 if(!c||!crop||n<=0)return;
 const ex=c.items.find(it=>it.crop===crop);
 if(ex)ex.n+=n;else c.items.push({crop,n});
 c._b=.28;CART.waitT=0;
}
function sendCart(manual){
 const lead=CART;
 if(!lead||lead.state!=='idle'||trainLoadCount()<=0)return false;
 const full=trainLoadCount()>=trainCap();
 activeCarts().forEach(c=>{c.full=full;c.state='out';c.waitT=0;c._b=.22});
 if(typeof SND!=='undefined'){if(manual&&SND.whistle)SND.whistle();else SND.build();}
 if(manual){const cy=trackYOf(lead)*T+T/2;pop(lead.x,cy-36,'All aboard!','#ffe27a');burst(lead.x-10,cy-14,'#efe9dc',5,32,26);}
 return true;
}
function cartAt(pt){
 for(const c of activeCarts()){
  const cx=c.x,cy=trackYOf(c)*T+T/2;
  if(Math.abs(pt.x-cx)<=40&&Math.abs(pt.y-cy)<=32)return c;
 }
 return null;
}
function stepCarts(dt){
 syncCartCaps();
 const lead=CART,ac=activeCarts(),tail=ac[ac.length-1];
 ac.forEach(c=>{if(c._b>0)c._b=Math.max(0,c._b-dt)});
 const park=cartParkX(lead),off=cartOffX(),cy=trackYOf(lead)*T+T/2;
 if(lead.state==='idle'){
  lead.x=park;
  for(let i=1;i<ac.length;i++){ac[i].x=lead.x-i*TRAIN_GAP;ac[i].state='idle'}
  const n=trainLoadCount();
  if(n>=trainCap()){sendCart();return}
  if(n>0){
   const moreAuto=S.chests.some(ch=>visChest(ch)&&ch.crop&&ch.autosell&&(S.b[ch.crop]||0)>0);
   const carryAuto=S.helpers.some(h=>h.job==='hauler'&&h.on&&ccTotal(h.cc)>0);
   if(!moreAuto&&!carryAuto){
    lead.waitT+=dt;
    if(lead.waitT>=3.5)sendCart();
   }else{lead.waitT=0}
  }else{lead.waitT=0}
 }else if(lead.state==='out'){
  lead.x+=280*dt;
  for(let i=1;i<ac.length;i++){ac[i].x=lead.x-i*TRAIN_GAP;ac[i].state='out'}
  if(Math.random()<dt*16){
   fx.push({x:tail.x-26,y:cy+12+(Math.random()-.5)*6,vx:-14-Math.random()*14,vy:-10-Math.random()*14,c:'#d9c8a6',sz:2.4,a:0,life:.35,g:20});
  }
  if(tail.x>=off){
   const wasFull=!!lead.full,amt=trainValue(wasFull);
   ac.forEach(c=>{c.items=[];c.full=false;c.state='in'});
   if(amt>0){
    S.coins+=amt;
    if(typeof SND!=='undefined')SND.coin(amt);
    pop((rectOf(S.land)[2]+1)*T-24,cy-34,'+'+fmtNum(amt)+'c '+(wasFull?'(Full Bonus!)':'(+25%)'),wasFull?'#ffe27a':'#e8c56b');
   }
   saveGame();
  }
 }else if(lead.state==='in'){
  lead.x-=265*dt;
  for(let i=1;i<ac.length;i++){ac[i].x=lead.x-i*TRAIN_GAP;ac[i].state='in'}
  if(lead.x<=park){
   lead.x=park;lead.state='idle';lead._b=.2;
   for(let i=1;i<ac.length;i++){ac[i].x=park-i*TRAIN_GAP;ac[i].state='idle';ac[i]._b=.2}
   burst(park-30,cy,'#cbb896',4,28,18);
  }
 }
}
function drawTrack(){
 const r=rectOf(S.land),y=trackYOf()*T;
 const x0=(r[0]-8)*T,x1=(r[2]+9)*T,tileW=51;
 if(IM.rail_h){
  for(let x=x0;x<x1;x+=tileW)g.drawImage(IM.rail_h,x,y+8,tileW,48);
 }
 // Draw sturdy iron hitch bars linking every adjacent minecart train car
 const ac=activeCarts();
 if(ac.length>1){
  const cy=y+T/2+6;
  for(let i=1;i<ac.length;i++){
   const xA=ac[i].x+26,xB=ac[i-1].x-26;
   g.fillStyle='#2a1e1a';g.fillRect(xA,cy-4,xB-xA,8);
   g.fillStyle='#786c66';g.fillRect(xA,cy-2,xB-xA,4);
   g.fillStyle='#a89a90';g.fillRect(xA,cy-2,xB-xA,1);
  }
 }
}
function drawCart(c=CART){
 const cx=c.x,cy=trackYOf(c)*T+T/2;
 const k=c._b>0?Math.sin(c._b/.28*Math.PI)*.08:0;
 const wob=c.state==='out'||c.state==='in'?Math.sin(NOW*24)*.9:0;
 g.save();g.translate(cx,cy+wob);g.scale(1+k*.4,1-k*.4);
 g.fillStyle='rgba(0,0,0,.24)';
 g.beginPath();g.ellipse(0,22,29,7,0,0,7);g.fill();
 if(IM.minecart_h){
  g.drawImage(IM.minecart_h,-38,-44,76,69);
 }else{
  g.fillStyle='#6b4426';g.fillRect(-26,-20,52,32);
 }
 // Render loaded crops nestled cleanly inside the open wooden basin of the real cart
 const slots=[[-14,-27],[-5,-29],[5,-28],[14,-26],[-9,-22],[0,-24],[9,-22],[0,-31]];
 const flat=[];
 for(const it of c.items){for(let i=0;i<it.n&&flat.length<slots.length;i++)flat.push(it.crop)}
 g.save();
 g.beginPath();g.rect(-25,-40,50,21);g.clip();
 flat.forEach((cr,i)=>{
  const im=IM[cr+'_item']||IM[cr+'_4'];
  if(!im)return;
  const [ox,oy]=slots[i];
  g.drawImage(im,ox-9,oy-9,18,18);
 });
 g.restore();
 const n=cartLoadCount(c);
 if(c.state==='idle'&&n>0){
  const lbl=n+'/'+c.cap;
  g.font='700 13px -apple-system,BlinkMacSystemFont,"Segoe UI",Inter,system-ui,sans-serif';
  g.textAlign='center';g.textBaseline='middle';
  const tw=g.measureText(lbl).width,pw=Math.max(44,tw+14),ph=20,py=-3;
  g.fillStyle='rgba(18,14,10,0.94)';
  g.beginPath();g.roundRect(-pw/2,py-ph/2,pw,ph,9);g.fill();
  g.strokeStyle='#e8c56b';g.lineWidth=1.5;g.stroke();
  g.lineWidth=2.5;g.strokeStyle='rgba(0,0,0,0.65)';
  g.strokeText(lbl,0,py+.5);
  g.fillStyle='#fff6df';
  g.fillText(lbl,0,py+.5);
  g.textAlign='left';g.textBaseline='alphabetic';
 }
 g.restore();
}
function render(){{const now=performance.now()/1000;FDT=Math.min(.05,Math.max(.001,now-NOW));NOW=now}const MV=movers(FDT);trackPlots();camStep();g.setTransform(1,0,0,1,0,0);g.fillStyle='#1d2e17';g.fillRect(0,0,cv.width,cv.height);g.imageSmoothingEnabled=CAM.z<.99;g.setTransform(CAM.z,0,0,CAM.z,-CAM.x*CAM.z,-CAM.y*CAM.z);drawGround();drawFloor(.016);drawTrack();drawPlots();drawZones();
 {const r=cleared();const L=[];stepDrops(FDT);pushCrops(L,MV);pushDrops(L);pushFences(L);S.benches.forEach(b=>{if(unlocked(b.x,b.y))L.push([b.y*T+54,()=>drawBench(b,false)])});if(visTree())S.trees.forEach(tr=>{if(unlocked(tr.x,tr.y))L.push([tr.y*T+58,()=>drawFruitTree(tr,false)])});activeCarts().forEach(c=>L.push([trackYOf(c)*T+T+4,()=>drawCart(c)]));S.helpers.forEach(h=>{if(!visHelper(h))return;const sy=(h.state==='sit'&&h.bench)?(h.bench.dir==='N'?h.bench.y*T+50:h.bench.y*T+57):h.y;L.push([sy,()=>drawHelper(h)])});S.chests.forEach(ch=>{if(visChest(ch)&&unlocked(ch.x,ch.y))L.push([ch.y*T+50,()=>drawChest(ch)])});for(let i=0;i<WORLD_PROPS.length;i++){const pr=WORLD_PROPS[i];if(inRect(Math.floor(pr.tx),Math.floor(pr.ty),r))continue;L.push([pr.y,()=>drawWorldProp(pr)])}for(let i=TREES.length-1;i>=0;i--){const t=TREES[i];if(t.fall>=0&&t.fall>.8){TREES.splice(i,1);continue}if(t.fall<0&&inRect(t.tx,t.ty,r))continue;L.push([t.y,()=>treeDraw(t,.016)])}L.sort((a,b)=>a[0]-b[0]).forEach(e=>e[1]())}drawPlotIcons();drawRipples();drawFx(FDT);drawFlies(FDT);drawWorldFlies();drawPops(FDT);g.setTransform(1,0,0,1,0,0);drawMotes(FDT);drawAtmos();
 if(S.bird){g.fillStyle='#fff';g.font='22px system-ui';g.fillText('🐦',S.bird.x,S.bird.y)}}

/* player actions */
function rollSeeds() {
    const r = Math.random();
    if (r < 0.50) return 0;
    if (r < 0.85) return 1;
    return 2;
}
function rollYield() {
    const r = Math.random();
    if (r < 0.40) return 1;
    if (r < 0.80) return 2;
    return 3;
}
function harvest(p) {
    if (!p.crop || p.p < 1) return;
    const c = p.crop;
    if (!chestFor(c)) {
        S.missingChest = c;
        pop(p.x * T + T / 2, p.y * T + 20, 'Need ' + CROPS[c].n + ' chest!', '#e8c56b');
        return;
    }
    const s = rollSeeds(), qty = rollYield();
    for (let i = 0; i < qty; i++) spawnDrop(c, p.x * T + T / 2, p.y * T + T / 2 + 8, true);
    S.seeds[c] += s;
    if(typeof SND!=='undefined')SND.harvest();
    burst(p.x*T+T/2,p.y*T+34,'#7dd38a',5,55,48);burst(p.x*T+T/2,p.y*T+42,'#a57d4d',4,45,35);shock(p.x*T+T/2,p.y*T+T/2,56,1.3);
    pop(p.x * T + T / 2, p.y * T + 20, '+' + qty + ' ' + CROPS[c].n + (s ? ' (+' + s + (s === 1 ? ' seed)' : ' seeds)') : ''), '#7dd38a');
    if(p.shore){PM.delete(p.x+','+p.y);const idx=plots.indexOf(p);if(idx>=0)plots.splice(idx,1);return;}
    p.crop = null; p.p = 0; p.wet = false; p.claim = null;
}
function clearPlot(p){
 if(!p)return;
 if(p.claim){p.claim.task=null;p.claim.state='idle';p.claim=null}
 if(p.crop){
  if(p.p>=1){harvest(p)}
  else{S.seeds[p.crop]=(S.seeds[p.crop]||0)+1;pop(p.x*T+T/2,p.y*T+20,'+1 seed','#e8c56b')}
 }
 const k=p.x+','+p.y;
 PM.delete(k);
 for(let j=0;j<4;j++)PL.delete(k+','+j);
 const idx=plots.indexOf(p);
 if(idx>=0)plots.splice(idx,1);
 pop(p.x*T+T/2,p.y*T+34,'Grass','#7dd38a');
}
function chestSellPreview(ch){
 if(!ch||!ch.crop)return {n:0,val:0};
 const other=S.chests.some(c=>c!==ch&&c.crop===ch.crop);
 if(other)return {n:0,val:0};
 const n=S.b[ch.crop]||0,val=n*(CROPS[ch.crop]?.sell||0);
 return {n,val};
}
function removeChest(ch){
 if(!ch||S.chests.length<=1)return false;
 const idx=S.chests.indexOf(ch);if(idx<0)return false;
 const ref=Math.round((ch.paid||0)*.75);
 const {n,val}=chestSellPreview(ch);
 if(val>0){S.b[ch.crop]=0;S.coins+=val;if(typeof SND!=='undefined')SND.coin(val);}
 if(ref>0)S.coins+=ref;
 S.chests.splice(idx,1);
 const total=val+ref;
 const msg=val>0?(ref>0?`Sold ${n} ${CROPS[ch.crop].n} + refund (+${fmtNum(total)}c)`:`Sold ${n} ${CROPS[ch.crop].n} (+${fmtNum(val)}c)`):(ref>0?`Removed (+${fmtNum(ref)}c)`:'Chest removed');
 pop(ch.x*T+T/2,ch.y*T+30,msg,'#e8c56b');
 saveGame();
 return true;
}
function eraseAt(tx,ty){
 if(!unlocked(tx,ty)){if(pathAllowed(tx,ty)&&S.paths[tx+','+ty]){delete S.paths[tx+','+ty];pop(tx*T+T/2,ty*T+30,'Path removed','#e8c56b');saveGame()}return}
 const ch=chestAt(tx,ty);
 if(ch){
  if(S.chests.length<=1){pop(tx*T+T/2,ty*T+26,'Keep 1 chest','#e8c56b');return}
  removeChest(ch);return;
 }
 const k=tx+','+ty;
 const bn=benchAt(tx,ty);if(bn){releaseBench(bn);S.benches.splice(S.benches.indexOf(bn),1);pop(tx*T+T/2,ty*T+30,'Bench removed','#e8c56b');saveGame();return}
 const tr=treeAt(tx,ty);if(tr){if(tr.claim){tr.claim.task=null;tr.claim.state='idle';tr.claim=null}const ref=Math.round((CROPS[tr.type]?.treeCost||0)*.75);if(ref>0)S.coins+=ref;S.trees.splice(S.trees.indexOf(tr),1);pop(tx*T+T/2,ty*T+30,ref?'Removed (+'+fmtNum(ref)+'c)':'Tree removed','#e8c56b');saveGame();return}
 if(S.fences[k]){delete S.fences[k];pop(tx*T+T/2,ty*T+30,'Fence removed','#e8c56b');saveGame();return}
 const p=PM.get(k);
 if(p){clearPlot(p);return}
 if(S.water[k]){delete S.water[k];pop(tx*T+T/2,ty*T+30,'Water removed','#63b3ed');saveGame();return}
 if(S.sand[k]){delete S.sand[k];pop(tx*T+T/2,ty*T+30,'Sand removed','#e0c08c');saveGame();return}
 if(S.paths[k]){delete S.paths[k];pop(tx*T+T/2,ty*T+30,'Path removed','#e8c56b');saveGame();return}
}
function useToolAt(tx,ty){
 const k=tx+','+ty;
 if(toolMode==='erase'){eraseAt(tx,ty);return}
 if(toolMode==='dirt'||toolMode==='cobble'){if(pathAllowed(tx,ty)&&S.paths[k]!==toolMode){S.paths[k]=toolMode;if(typeof SND!=='undefined')SND.build();burst(tx*T+T/2,ty*T+T/2,toolMode==='dirt'?'#c49a66':'#b8b0a8',4,32,22);saveGame()}return}
 if(!canBuildAt(tx,ty))return;
 if(toolMode==='sand'){
  if(!PM.has(k)&&!waterAt(tx,ty)&&!S.sand[k]){S.sand[k]=1;if(typeof SND!=='undefined')SND.build();burst(tx*T+T/2,ty*T+T/2,'#e4c688',4,32,22);saveGame()}
 }else if(toolMode==='water'){
  if(!PM.has(k)&&!S.fences[k]&&!benchAt(tx,ty)&&!treeAt(tx,ty)&&!chestAt(tx,ty)&&!S.water[k]){S.water[k]=1;if(typeof SND!=='undefined')SND.build();burst(tx*T+T/2,ty*T+T/2,'#63b3ed',5,36,24);saveGame()}
 }else if(toolMode==='soil'){
  if(S.fences[k]||waterAt(tx,ty)||sandAt(tx,ty))return;
  if(!PM.has(k)){ensurePlot(tx,ty);if(typeof SND!=='undefined')SND.build();pop(tx*T+T/2,ty*T+30,'Soil placed','#e0c08c')}
 }else if(toolMode==='dirt'||toolMode==='cobble'){
  if(S.paths[k]!==toolMode){S.paths[k]=toolMode;if(typeof SND!=='undefined')SND.build();burst(tx*T+T/2,ty*T+T/2,toolMode==='dirt'?'#c49a66':'#b8b0a8',4,32,22);saveGame()}
 }else if(toolMode==='fence'){
  if(!S.fences[k]&&!benchAt(tx,ty)&&!waterAt(tx,ty)){S.fences[k]=1;if(typeof SND!=='undefined')SND.build();burst(tx*T+T/2,ty*T+T/2,'#c99c62',4,35,28);saveGame()}
 }else if(toolMode==='bench'){
  const ex=benchAt(tx,ty);
  if(ex){ex.dir=BENCH_DIRS[(BENCH_DIRS.indexOf(ex.dir)+1)%4];if(typeof SND!=='undefined')SND.build();pop(tx*T+T/2,ty*T+20,'Facing '+BENCH_NAMES[ex.dir],'#e8c56b');saveGame()}
  else if(!PM.has(k)&&!S.fences[k]&&!waterAt(tx,ty)){S.benches.push({x:tx,y:ty,dir:benchDir});if(typeof SND!=='undefined')SND.build();burst(tx*T+T/2,ty*T+T/2,'#c99c62',5,36,26);pop(tx*T+T/2,ty*T+22,'Bench placed ('+BENCH_NAMES[benchDir]+')','#7dd38a');saveGame()}
 }else if(toolMode==='tree'){
  if(!treesUnlocked()){pop(tx*T+T/2,ty*T+26,'Unlock Pumpkin first','#e8c56b');return}
  if(!treeUnlocked(treeType)){const idx=TREE_TYPES.indexOf(treeType);pop(tx*T+T/2,ty*T+26,'Plant '+CROPS[TREE_TYPES[Math.max(0,idx-1)]].n+' Tree first','#e8c56b');return}
  if(!PM.has(k)&&!S.fences[k]&&!benchAt(tx,ty)&&!treeAt(tx,ty)&&!waterAt(tx,ty)){
   const cost=CROPS[treeType].treeCost;
   if(S.coins<cost){pop(tx*T+T/2,ty*T+26,'Need '+fmtNum(cost)+'c','#e8c56b');return}
   S.coins-=cost;
   S.trees.push({x:tx,y:ty,type:treeType,p:0,claim:null,_b:.35});
   S.unlockedTrees.add(treeType);
   if(typeof SND!=='undefined')SND.build();
   burst(tx*T+T/2,ty*T+T/2,'#7dd38a',6,45,35);
   pop(tx*T+T/2,ty*T+22,CROPS[treeType].n+' tree planted!','#7dd38a');
   saveGame();
  }
 }else if(toolMode==='chest'){
  if(!PM.has(k)&&!S.fences[k]&&!chestAt(tx,ty)&&!waterAt(tx,ty)){
   const cost=chestCost();
   if(S.coins<cost){pop(tx*T+T/2,ty*T+26,'Need '+fmtNum(cost)+'c','#e8c56b');return}
   S.coins-=cost;
   const ch={x:tx,y:ty,crop:null,autosell:false,autobuy:false,paid:cost,_b:.35};
   S.chests.push(ch);
   if(typeof SND!=='undefined')SND.build();
   burst(tx*T+T/2,ty*T+T/2,'#ffe27a',6,45,35);
   pop(tx*T+T/2,ty*T+26,'Click chest to assign','#e8c56b');
   saveGame();
  }
 }else if(toolMode==='erase'){
  eraseAt(tx,ty);
 }
}
function plantShoreAt(tx,ty){
 if(!isShoreSand(tx,ty)||PM.has(tx+','+ty)||S.fences[tx+','+ty]||benchAt(tx,ty)||treeAt(tx,ty)||chestAt(tx,ty))return false;
 const c=S.sel;
 if(!CROPS[c]||!CROPS[c].shore){pop(tx*T+T/2,ty*T+26,'Select a shoreline seed','#e8c56b');return false}
 if((S.seeds[c]||0)<=0){pop(tx*T+T/2,ty*T+26,'No seeds','#e8c56b');return false}
 S.seeds[c]--;
 const pl={x:tx,y:ty,g:'shore',till:false,shore:true,crop:c,p:0,wet:true,claim:null};
 plots.push(pl);PM.set(tx+','+ty,pl);
 if(typeof SND!=='undefined')SND.plant();
 burst(tx*T+T/2,ty*T+T/2,'#7dd38a',5,40,30);
 return true;
}
function act(p){if(!p)return;
 if(p.shore){if(p.p>=1)harvest(p);return}
 if(!p.till){p.till=true;pop(p.x*T+T/2,p.y*T+30,'Soil placed','#e0c08c');return}
 if(!p.crop){const c=S.sel;if(CROPS[c]&&CROPS[c].shore){pop(p.x*T+T/2,p.y*T+26,'Plant on sand next to water','#e8c56b');return}if(S.seeds[c]>0)S.seeds[c]--;else{pop(p.x*T+T/2,p.y*T+30,'No seeds','#e8c56b');return}
  p.crop=c;p.p=0;p.wet=false;p.v=null;if(typeof SND!=='undefined')SND.plant();return}
 if(p.p<1&&!p.wet){p.wet=true;if(typeof SND!=='undefined')SND.water();return}
 if(p.p>=1)harvest(p)}
function plotAt(e){const pt=canvasPt(e);const p=PM.get(Math.floor(pt.x/T)+','+Math.floor(pt.y/T));return p&&isOn(p)?p:null}
function tileAt(e){const pt=canvasPt(e);return{tx:Math.floor(pt.x/T),ty:Math.floor(pt.y/T)}}
function canvasPt(e){const r=cv.getBoundingClientRect();return{x:CAM.x+(e.clientX-r.left)/r.width*cv.width/CAM.z,y:CAM.y+(e.clientY-r.top)/r.height*cv.height/CAM.z}}
function helperAt(pt){let hit=null;for(const h of S.helpers){if(!visHelper(h))continue;if(Math.abs(pt.x-h.x)<=22&&pt.y>=h.y-58&&pt.y<=h.y+6){if(!hit||h.y>hit.y)hit=h}}return hit}
let down=false,lastKey=null,held=null,heldOx=0,heldOy=0,pan=null,pinching=false;
cv.addEventListener('pointerleave',()=>{hoverTile=null});
cv.addEventListener('contextmenu',e=>{e.preventDefault();const {tx,ty}=tileAt(e);eraseAt(tx,ty);ui()});
cv.addEventListener('pointerdown',e=>{if(e.button===2)return;const pt=canvasPt(e),tx=Math.floor(pt.x/T),ty=Math.floor(pt.y/T);const _hitC=toolMode==='play'?cartAt(pt):null;if(_hitC&&sendCart(true)){ui();return}const _hitTr=toolMode==='play'?fruitTreeAtPt(pt):null;if(_hitTr&&harvestTree(_hitTr)){ui();return}const _hitCh=chestAt(tx,ty);if(_hitCh&&toolMode!=='erase'&&toolMode!=='dirt'&&toolMode!=='cobble'){openChest(_hitCh);return}
 if(toolMode==='zone'){if(pinching)return;zoneDrag={x0:tx,y0:ty,x1:tx,y1:ty};down=true;lastKey=tx+','+ty;return}
 if(toolMode!=='play'){if(pinching)return;down=true;lastKey=tx+','+ty;useToolAt(tx,ty);ui();return}
 const h=helperAt(pt);if(h){held=h;heldOx=pt.x-h.x;heldOy=pt.y-h.y;if(h.task&&h.task.p)h.task.p.claim=null;if(h.task&&h.task.drop&&h.task.drop.claim===h)h.task.drop.claim=null;h.task=null;h.wpt=null;h.bench=null;h.state='held';h.dir='S';h.label='Wheee!';cv.style.cursor='grabbing';pop(h.x,h.y-56,'Wheee!','#e8c56b');ui();return}
 if(pinching)return;const pp=plotAt(e);if(!pp){if(!unlocked(tx,ty)&&tryClearWildAt(pt))return;if(isShoreSand(tx,ty)&&CROPS[S.sel]?.shore&&plantShoreAt(tx,ty)){down=true;lastKey=tx+','+ty;ui();return}pan={sx:e.clientX,sy:e.clientY,cx:CAM.x,cy:CAM.y};CAM.follow=false;cv.style.cursor='grabbing';return}
 down=true;lastKey=pp.x+','+pp.y;act(pp);ui()});
cv.addEventListener('pointermove',e=>{if(pinching)return;if(pan){const r=cv.getBoundingClientRect(),k=cv.width/r.width/CAM.z;CAM.x=pan.cx-(e.clientX-pan.sx)*k;CAM.y=pan.cy-(e.clientY-pan.sy)*k;clampCam(CAM);CAM.tx=CAM.x;CAM.ty=CAM.y;return}
 const pt=canvasPt(e),tx=Math.floor(pt.x/T),ty=Math.floor(pt.y/T);hoverTile=(tx>=0&&tx<W&&ty>=0&&ty<H)?{tx,ty}:null;
 if(held){held.x=Math.max(32,Math.min(W*T-32,pt.x-heldOx));held.y=Math.max(58,Math.min(H*T-8,pt.y-heldOy));return}
 cv.style.cursor=toolMode!=='play'?'crosshair':(helperAt(pt)?'grab':'pointer');
 if(zoneDrag){zoneDrag.x1=tx;zoneDrag.y1=ty;return}
 if(!down)return;
 const k=tx+','+ty;
 if(k===lastKey)return;lastKey=k;
 if(toolMode!=='play'){if(toolMode!=='bench'&&toolMode!=='tree')useToolAt(tx,ty);ui();return}
 const p=PM.get(k);if(p&&isOn(p)){act(p);ui()}else if(isShoreSand(tx,ty)&&CROPS[S.sel]?.shore){plantShoreAt(tx,ty);ui()}});
addEventListener('pointerup',()=>{if(zoneDrag){const d=zoneDrag;zoneDrag=null;applyZoneRect(d.x0,d.y0,d.x1,d.y1,zoneCrop);down=false;lastKey=null;ui();return}if(pan){pan=null;cv.style.cursor='pointer'}if(held){held.state='idle';held.t=.15;held.wt=.8+Math.random()*1.2;held.dropT=.26;pop(held.x,held.y-42,'Plop!','#7dd38a');held=null;cv.style.cursor='pointer';ui()}down=false;lastKey=null});
/* camera input: wheel, pinch, keys, buttons */
cv.addEventListener('wheel',e=>{e.preventDefault();zoomAt(e.clientX,e.clientY,e.deltaY<0?1.12:1/1.12)},{passive:false});
const PTS=new Map();let pinchD=0;
cv.addEventListener('pointerdown',e=>{PTS.set(e.pointerId,{x:e.clientX,y:e.clientY});if(PTS.size===2){pinching=true;pan=null;down=false;const [a,b]=[...PTS.values()];pinchD=Math.hypot(a.x-b.x,a.y-b.y)}},true);
cv.addEventListener('pointermove',e=>{if(!PTS.has(e.pointerId))return;PTS.set(e.pointerId,{x:e.clientX,y:e.clientY});if(PTS.size===2){const [a,b]=[...PTS.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(pinchD>0&&d>0)zoomAt((a.x+b.x)/2,(a.y+b.y)/2,d/pinchD);pinchD=d}},true);
const pEnd=e=>{PTS.delete(e.pointerId);if(PTS.size<2){pinchD=0;if(!PTS.size)setTimeout(()=>{pinching=false},60)}};
addEventListener('pointerup',pEnd);addEventListener('pointercancel',pEnd);
const KEYS={};addEventListener('keydown',e=>{if(e.target&&/INPUT|TEXTAREA/.test(e.target.tagName))return;const k=e.key.toLowerCase();if(k==='r'&&toolMode==='bench'){benchDir=BENCH_DIRS[(BENCH_DIRS.indexOf(benchDir)+1)%4];if(typeof hint==='function')hint();return}if('wasd'.includes(k)&&k.length===1||k.startsWith('arrow'))KEYS[k]=1;if(k==='='||k==='+')zoomCenter(1.2);if(k==='-'||k==='_')zoomCenter(1/1.2);if(k==='0'||k==='h')frameFarm(false)});
addEventListener('keyup',e=>{delete KEYS[e.key.toLowerCase()]});
function keyPan(dt){let dx=0,dy=0;if(KEYS.a||KEYS.arrowleft)dx--;if(KEYS.d||KEYS.arrowright)dx++;if(KEYS.w||KEYS.arrowup)dy--;if(KEYS.s||KEYS.arrowdown)dy++;if(dx||dy){CAM.follow=false;CAM.x+=dx*520*dt/CAM.z;CAM.y+=dy*520*dt/CAM.z;clampCam(CAM);CAM.tx=CAM.x;CAM.ty=CAM.y}}
/* sim */
let started=false,paused=true,prev=0,NOW=0,saveT=0;
function update(dt){
 if(S.dev)S.coins=99999999;
 stepWeather(dt);
 plots.forEach(p=>{if(p.shore&&!SHOW_SHORE)return;if(isOn(p)&&p.crop&&p.p<1&&p.wet){p.p=Math.min(1,p.p+dt/CROPS[p.crop].t)}});
 if(visTree())S.trees.forEach(tr=>{if(unlocked(tr.x,tr.y)&&!tr.empty&&tr.p<1){const prev=tr.p;tr.p=Math.min(1,tr.p+dt/CROPS[tr.type].t);if(prev<1&&tr.p>=1){tr._b=.42;burst(tr.x*T+T/2,tr.y*T+T-54,'#ffe27a',6,48,38);}}});
 S.helpers.forEach(h=>{if(visHelper(h))stepHelper(h,dt)});
 // safety net: broke bird
 const grow=plots.filter(isOn).some(p=>p.crop),bask=Object.values(S.b).reduce((a,b)=>a+b,0);
 const minSeed=Math.min(...[...S.crops].filter(c=>!CROPS[c].isTree).map(c=>CROPS[c].seed));
 const seedN=Object.values(S.seeds).reduce((a,b)=>a+b,0);
 if(S.map!=='orchard'&&S.coins<minSeed&&seedN===0&&!grow&&bask===0&&!S.helpers.some(h=>h.cs||ccTotal(h.cc)>0)){S.hideBirdT+=dt;if(S.hideBirdT>3&&!S.bird){S.bird={x:-30,y:90,give:true}}}else S.hideBirdT=0;
 if(S.bird){S.bird.x+=220*dt;if(S.bird.give&&S.bird.x>300){S.bird.give=false;S.seeds.wheat+=3;pop(CAM.x+300/CAM.z,CAM.y+100/CAM.z,'Free seeds x3!','#f3c969')}if(S.bird.x>cv.width+40)S.bird=null}
 const gl=GOALS[S.goal];if(gl&&gl.chk(S)){gl.fx(S);S.goal++;ui(true)}
 stepCarts(dt);
 // Auto-sell requires an active Hauler + minecart delivery (manual Sell still works anytime)
 saveT+=dt;
 if(saveT>=5){saveT=0;saveGame()}
}
let _uiAcc=0;
function loop(t){
 const dt=Math.min(.1,(t-prev)/1000)*S.speed;prev=t;
 if(paused&&started){requestAnimationFrame(loop);return}
 if(!paused)update(dt);
 render();
 _uiAcc+=dt;
 if(_uiAcc>=0.15){_uiAcc=0;ui()}
 requestAnimationFrame(loop);
}
function setPause(v){paused=v;if(typeof SND!=='undefined'&&SND.rain)SND.rain(RAIN.amt,paused);document.getElementById('pause').style.display=v?'flex':'none'}
document.addEventListener('visibilitychange',()=>{if(started){if(document.hidden)saveGame();setPause(document.hidden)}});
addEventListener('pagehide',()=>{if(started)saveGame()});

function makeWet(){
 const c=document.createElement('canvas');c.width=320;c.height=256;const x=c.getContext('2d');x.drawImage(IM.soil,0,0);
 const d=x.getImageData(0,0,320,256),a=d.data;
 const st=document.createElement('canvas');st.width=320;st.height=256;const sx=st.getContext('2d');sx.drawImage(IM.soil,0,0);
 const sd=sx.getImageData(0,0,320,256),sa=sd.data;
 // Remove flat background grass from soil transition tiles so paths hug the soil edge cleanly
 for(let ty=0;ty<4;ty++)for(let tx=0;tx<5;tx++){
  const idx=ty*5+tx;
  for(let py=0;py<64;py++)for(let px=0;px<64;px++){
   const i=((ty*64+py)*320+(tx*64+px))*4,gi=((192+py)*320+px)*4;
   const diff=Math.max(Math.abs(sa[i]-sa[gi]),Math.abs(sa[i+1]-sa[gi+1]),Math.abs(sa[i+2]-sa[gi+2]));
   if(idx===15||diff<=12)sa[i+3]=0;
  }
 }
 sx.putImageData(sd,0,0);IM.soilT=st;
 for(let i=0;i<a.length;i+=4){
  if(sa[i+3]&&a[i]>a[i+1]){a[i]*=.62;a[i+1]*=.62;a[i+2]*=.62}
  a[i+3]=sa[i+3];
 }
 x.putImageData(d,0,0);IM.wet=c
}
function stripWangBg(im){
 if(!im)return null;
 const c=document.createElement('canvas');c.width=320;c.height=256;
 const x=c.getContext('2d');x.drawImage(im,0,0);
 const d=x.getImageData(0,0,320,256),a=d.data;
 for(let ty=0;ty<4;ty++)for(let tx=0;tx<5;tx++){
  const idx=ty*5+tx;
  for(let py=0;py<64;py++)for(let px=0;px<64;px++){
   const i=((ty*64+py)*320+(tx*64+px))*4,bi=((192+py)*320+(64+px))*4;
   const diff=Math.max(Math.abs(a[i]-a[bi]),Math.abs(a[i+1]-a[bi+1]),Math.abs(a[i+2]-a[bi+2]));
   if(idx===16||diff<=10)a[i+3]=0;
  }
 }
 x.putImageData(d,0,0);return c;
}
function makeTerrainSheets(){
 if(SHOW_SHORE){
 IM.grassSandT=stripWangBg(IM.grass_sand);
 IM.pondT=stripWangBg(IM.pond);
 IM.sandWaterT=stripWangBg(IM.sand_water);
 for(const c of SHORE_TYPES){
  for(let st=1;st<=4;st++){
   const k=c+'_'+st,src=IM[k];if(!src||!src.width)continue;
   const cc=document.createElement('canvas');cc.width=src.width;cc.height=src.height;
   const cx=cc.getContext('2d');cx.drawImage(src,0,0);
   const cd=cx.getImageData(0,0,cc.width,cc.height),cp=cd.data;
   for(let i=0;i<cp.length;i+=4){
    if(!cp[i+3])continue;
    let r=cp[i],gr=cp[i+1],b=cp[i+2];
    const avg=(r+gr+b)/3;
    r=avg+(r-avg)*1.08;gr=avg+(gr-avg)*1.08;b=avg+(b-avg)*1.08;
    r=(r-128)*1.04+126;gr=(gr-128)*1.04+126;b=(b-128)*1.04+126;
    cp[i]=Math.max(0,Math.min(255,Math.round(r)));
    cp[i+1]=Math.max(0,Math.min(255,Math.round(gr)));
    cp[i+2]=Math.max(0,Math.min(255,Math.round(b)));
   }
   cx.putImageData(cd,0,0);IM[k]=cc;
  }
 }
 }
 // Create a seafoam-teal Shore Mossling sprite from the Tree/Planter base so no extra asset bloat is needed
 if(SHOW_SHORE&&IM.harvester){
  const sc=document.createElement('canvas');sc.width=IM.harvester.width;sc.height=IM.harvester.height;
  const sx=sc.getContext('2d');sx.drawImage(IM.harvester,0,0);
  const sd=sx.getImageData(0,0,sc.width,sc.height),p=sd.data;
  for(let i=0;i<p.length;i+=4){
   if(!p[i+3])continue;
   const r=p[i],g2=p[i+1],b=p[i+2];
   if(r<65&&g2<65&&b<65)continue;
   // Shift warm gold/green tones into cozy seafoam aqua
   p[i]=Math.min(255,Math.round(r*0.52+b*0.20));
   p[i+1]=Math.min(255,Math.round(g2*0.92+r*0.16));
   p[i+2]=Math.min(255,Math.round(b*0.55+g2*0.52+r*0.12));
  }
  sx.putImageData(sd,0,0);IM.shore=sc;
 }
}
function start(){makeWet();makeTerrainSheets();clearLand();GAME_READY=true;frameFarm(true);ui(true);requestAnimationFrame(t=>{prev=t;loop(t)})}
