/* ============================================================
   Mossville — the one big open world
   Ponds, sandy beaches, wild clutter (trees, rocks, stumps, flowers…)
   and the clearing mechanic. Everything outside the starter clearing
   starts wild: clear it to make room for zones, soil and buildings.
   (No berry bushes yet — those are saved for future crops.)
   ============================================================ */
const WORLD_SEED=7;
const CLUT=new Array(W*H).fill(null);          // one wild object per tile
const FALLING=[];                               // trees mid-fall animation
const WLILY=[];                                 // lily pads floating on ponds
const WATERT=[];                                // water tiles (for shimmer)
const SHORE_PTS=[];                             // pond-edge points mosslings refill at
let WPONDS=[],TERR_FLAGS=null,_terrCv=null,_terrBuilt=false;

const _rng=seed=>{let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}};
const _vn=(x,y,s)=>{const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);const a=hash(xi,yi,s),b=hash(xi+1,yi,s),c=hash(xi,yi+1,s),d=hash(xi+1,yi+1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v};
const _fbm=(x,y,s)=>_vn(x,y,s)*.55+_vn(x*2.1,y*2.1,s+3)*.3+_vn(x*4.3,y*4.3,s+7)*.15;
const _h2=(x,y)=>{let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263);h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return(h>>>0)/4294967296};
const _smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};

/* ---------- pond layout ---------- */
function genPondList(){
 const rnd=_rng(WORLD_SEED),list=[],trY=HOME[3]+1;
 const hx0=HOME[0]-10,hx1=HOME[2]+11,hy0=HOME[1]-2,hy1=trY+3;
 // [radius in tiles, has beach]  — a couple of big sandy lakes plus lots of mini ponds
 const spec=[[6.4,1],[5.6,1],[4.6,1],[3.8,0],[3.4,1],[3.0,0],[2.8,0],[2.6,0],[2.5,0],[2.4,0],[2.3,0],[2.7,1]];
 for(const [R,beach] of spec){
  const bw=beach?1.3+R*.1:0,ext=R*1.25+bw+1;
  for(let tries=0;tries<1500;tries++){
   const cx=ext+2+rnd()*(W-2*(ext+2)),cy=ext+2+rnd()*(H-2*(ext+2));
   const mx=Math.max(hx0-cx,0,cx-hx1),my=Math.max(hy0-cy,0,cy-hy1);
   if(Math.hypot(mx,my)<ext*.8)continue;
   if(list.some(q=>Math.hypot(q.cx-cx,q.cy-cy)<(q.ext+ext)*.85))continue;
   list.push({cx,cy,R,bw,ext,beach,asp:.7+rnd()*.3,rot:rnd()*3.14,a1:rnd()*6.28,a2:rnd()*6.28,a3:rnd()*6.28,dir:rnd()*6.28});
   break;
  }
 }
 return list;
}
function pondDist(p,x,y){ // returns [d, beachBandInD]  (d<1 = water)
 const dx=x-p.cx,dy=y-p.cy,c=Math.cos(p.rot),s=Math.sin(p.rot);
 const u=dx*c+dy*s,v=(-dx*s+dy*c)/p.asp,r=Math.hypot(u,v),th=Math.atan2(v,u);
 const rt=p.R*(1+.15*Math.sin(2*th+p.a1)+.09*Math.sin(3*th+p.a2)+.05*Math.sin(5*th+p.a3));
 const band=p.beach?(p.bw/p.R)*(.55+.9*(.5+.5*Math.cos(th-p.dir))):0;
 return [r/rt,band];
}

/* ---------- terrain: Wang tilesets (dual grid) ---------- */
const WANG={pond:null,sandwater:null,grasssand:null};
const WANG_SRC={pond:'world_assets/wang_pond.png',sandwater:'world_assets/wang_sandwater.png',grasssand:'world_assets/wang_grasssand.png'};
let WTILES=[],_wangLoaded=0;
const WANG_MAP={8:0,12:1,4:2,7:3,11:4,10:5,15:6,5:7,13:8,14:9,2:10,3:11,1:12,9:13,6:14}; // corner mask (NW1 NE2 SW4 SE8) -> tile in the 5x4 sheet
function loadWang(){
 for(const k in WANG_SRC){
  const im=new Image();
  im.onload=()=>{WANG[k]={img:im,map:WANG_MAP};_wangLoaded++};
  im.src=WANG_SRC[k]+(self.MOSSVILLE_ART?'?v='+self.MOSSVILLE_ART:'');
 }
}
function buildTerrain(){
 WPONDS=genPondList();
 TERR_FLAGS=new Uint8Array(W*H);WTILES=[];
 WATERT.length=0;SHORE_PTS.length=0;WLILY.length=0;
 const VW_=W+1,VH_=H+1,VW=new Uint8Array(VW_*VH_),VS=new Uint8Array(VW_*VH_);
 // vertex field: VW bit1 = bank-pond water, bit2 = beach-lake water; VS = sandy ground (beach incl. water)
 for(const p of WPONDS){
  const x0=Math.max(0,Math.floor(p.cx-p.ext-1)),x1=Math.min(W,Math.ceil(p.cx+p.ext+1));
  const y0=Math.max(0,Math.floor(p.cy-p.ext-1)),y1=Math.min(H,Math.ceil(p.cy+p.ext+1));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const [d,b]=pondDist(p,x,y),i=y*VW_+x;
   if(d<1){VW[i]|=p.beach?2:1;VS[i]=1}
   else if(p.beach&&d<1+b*.95)VS[i]=1;
  }
 }

 // round the vertex fields off (majority filter) so ponds come out as soft blobs, not stair-steps
 const smooth=(F,bit,passes)=>{for(let k=0;k<passes;k++){const N=F.slice();for(let y=1;y<H;y++)for(let x=1;x<W;x++){let c=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(F[(y+dy)*VW_+x+dx]&bit)c++;const i=y*VW_+x;if(c>=5)N[i]|=bit;else N[i]&=~bit}F.set(N)}};
 smooth(VW,1,2);smooth(VW,2,2);
 for(let y=0;y<=H;y++)for(let x=0;x<=W;x++){const i=y*VW_+x;if(VS[i]&&!(VW[i]))VS[i]=1}
 const VSb=new Uint8Array(VW_*VH_);for(let i=0;i<VS.length;i++)VSb[i]=VS[i]&&!(VW[i]&1)?1:0;
 smooth(VSb,1,2);
 for(let i=0;i<VS.length;i++)VS[i]=VSb[i]||(VW[i]&2)?1:0;
 // sand must fully surround beach-lake water, and bank ponds stay pure grass
 for(let y=1;y<H;y++)for(let x=1;x<W;x++){if(VW[y*VW_+x]&2){for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)VS[(y+dy)*VW_+x+dx]=1}}
 const vi=(x,y)=>y*VW_+x;
 const water=[],beachW=[];
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const c=[vi(x,y),vi(x+1,y),vi(x,y+1),vi(x+1,y+1)];
  let wm=0,sm=0,bw=false;
  c.forEach((k,j)=>{if(VW[k]){wm|=1<<j;if(VW[k]&2)bw=true}if(VS[k])sm|=1<<j});
  const idx=y*W+x;
  if(wm){TERR_FLAGS[idx]|=2}
  else if(sm)TERR_FLAGS[idx]|=4;
  if(sm)WTILES.push({x,y,s:'grasssand',m:sm,l:0});
  if(wm)WTILES.push({x,y,s:bw?'sandwater':'pond',m:wm,l:1});
  if(wm===15)water.push({x,y});
  if(wm&&wm!==15)SHORE_PTS.push({x:x*T+T/2,y:y*T+T/2});
 }
 WTILES.sort((a,b)=>a.l-b.l);
 const rnd=_rng(WORLD_SEED+11);
 for(const t of water)WATERT.push({x:t.x*T,y:t.y*T,ph:rnd()*6.28,o:[[8+rnd()*44,8+rnd()*44],[8+rnd()*44,8+rnd()*44]],r:rnd()});
 for(const p of WPONDS){
  const n=p.R<2.2?1:Math.round(p.R*1.1);
  for(let t=0,got=0;t<80&&got<n;t++){
   const a=rnd()*6.28,rr=Math.sqrt(rnd())*p.R*.62;
   const x=p.cx+Math.cos(a)*rr*p.asp,y=p.cy+Math.sin(a)*rr*p.asp;
   if(pondDist(p,x,y)[0]>.55)continue;
   if(WLILY.some(l=>Math.hypot(l.x-x*T,l.y-y*T)<44))continue;
   WLILY.push({k:'lily_'+Math.floor(rnd()*5),x:x*T,y:y*T,sc:.85+rnd()*.3,ph:rnd()*6.28});got++;
  }
 }
 _terrBuilt=true;
 if(!_wangLoaded&&!_wangStarted){_wangStarted=true;loadWang()}
}
let _wangStarted=false;

/* ---------- animated water + lilies (drawn over the wang tiles) ---------- */
function drawWorldPond(){
 if(!_terrBuilt)buildTerrain();
 const vr=viewRect(0);
 const m=64,x0=vr[0]-m,x1=vr[2]+m,y0=vr[1]-m,y1=vr[3]+m;
 g.save();g.imageSmoothingEnabled=false;
 for(let i=0;i<WTILES.length;i++){
  const t=WTILES[i],px=t.x*T,py=t.y*T;
  if(px<x0||px>x1||py<y0||py>y1)continue;
  const w=WANG[t.s];if(!w)continue;
  const idx=w.map[t.m];if(idx===undefined)continue;
  g.drawImage(w.img,(idx%5)*64,((idx/5)|0)*64,64,64,px,py,T+.5,T+.5);
 }
 for(let i=0;i<WATERT.length;i++){
  const t=WATERT[i];
  if(t.x<x0||t.x>x1||t.y<y0||t.y>y1)continue;
  for(let s=0;s<2;s++){
   const a=(Math.sin(NOW*1.5+t.ph+s*2.9)+1)/2;
   if(a>.8){const al=(a-.8)*4.2;g.fillStyle='rgba(238,255,252,'+al.toFixed(2)+')';
    const px=Math.round(t.x+t.o[s][0]),py=Math.round(t.y+t.o[s][1]);
    g.fillRect(px,py,3,3);g.fillRect(px-2,py+1,7,1);g.fillRect(px+1,py-2,1,7)}
  }
  if(t.r<.22){ // drifting ripple ring
   const ph=NOW*.8+t.ph,rx=t.x+32+Math.sin(ph)*9,ry=t.y+32+Math.cos(ph*.8)*5;
   g.strokeStyle='rgba(210,246,242,'+(0.16+0.12*Math.sin(ph*1.3)).toFixed(2)+')';g.lineWidth=1.6;
   g.beginPath();g.ellipse(rx,ry,12+Math.sin(ph*1.2)*3,3.4,0,0,7);g.stroke();
  }
 }
 for(const l of WLILY){
  if(l.x<x0||l.x>x1||l.y<y0||l.y>y1)continue;
  const im=WIM[l.k];if(!im)continue;
  const bob=Math.sin(NOW*1.2+l.ph)*1.6,w=im.width*l.sc,h=im.height*l.sc;
  g.drawImage(im,l.x-w/2,l.y-h/2+bob,w,h);
 }
 g.restore();
}
function worldPonds(){return []}
function worldPondRect(){return {cx:HOME[0]*T,cy:HOME[1]*T,rx:1,ry:1}}
function inWorldPond(){return false}
function nearestWaterSource(hx,hy){
 let best=null,bd=1e9;
 if(S.water){for(const k in S.water){if(!S.water[k])continue;const [tx,ty]=k.split(',').map(Number);const px=tx*T+T/2,py=ty*T+T/2,d=Math.hypot(px-hx,py-hy);if(d<bd){bd=d;best={x:px,y:py}}}}
 for(let i=0;i<SHORE_PTS.length;i++){const q=SHORE_PTS[i],d=Math.hypot(q.x-hx,q.y-hy);if(d<bd){bd=d;best=q}}
 return best;
}

/* ---------- wild clutter ---------- */
const WILD_REWARD={stump:12,rock:18,mush:8,twig:6,tree:25,reed:2,flower:1,grass:1};
function wildKind(k){return k==='stump'?'stump':k.startsWith('rock_')?'rock':k.startsWith('mush_')?'mush':k.startsWith('twig_')?'twig':k.startsWith('reed_')?'reed':(k.startsWith('fl_')||k.startsWith('wf_'))?'flower':k.startsWith('grass_')?'grass':'twig'}
function wildReward(k){return WILD_REWARD[wildKind(k)]||0}

function genWorld(){
 if(!_terrBuilt)buildTerrain();
 TREES.length=0;WORLD_PROPS.length=0;WORLD_FLIES.length=0;FALLING.length=0;CLUT.fill(null);
 BLK.set(TERR_FLAGS);
 // keep grass tufts off the water & sand
 if(!window._TUFT0)window._TUFT0=TUFTS.slice();
 TUFTS.length=0;for(const t of window._TUFT0){const tx=Math.floor(t.x/T),ty=Math.floor(t.y/T);if(!inWorld(tx,ty)||!(BLK[ty*W+tx]&6))TUFTS.push(t)}
 // tiles already in use (older saves, placed buildings, zones…) stay clear
 const used=new Set();
 for(const p of plots)used.add(p.x+','+p.y);
 for(const k in S.zones)used.add(k);
 for(const k in S.fences)used.add(k);
 for(const k in S.paths)used.add(k);
 for(const k in (S.sand||{}))used.add(k);
 for(const k in (S.water||{}))used.add(k);
 S.chests.forEach(c=>used.add(c.x+','+c.y));
 S.benches.forEach(b=>used.add(b.x+','+b.y));
 S.trees.forEach(t=>used.add(t.x+','+t.y));
 const trY=HOME[3]+1;
 const inHome=(x,y,m)=>x>=HOME[0]-m&&x<=HOME[2]+m&&y>=HOME[1]-m&&y<=HOME[3]+m;
 const inDepot=(x,y)=>y>=trY&&y<=trY+2&&x>=HOME[0]-9&&x<=HOME[2]+10;
 const rockKeys=['rock_moss_1','rock_moss_2','rock_moss_3','rock_moss_4','rock_grey_1','rock_grey_2','rock_grey_3'];
 const flKeys=['fl_0','fl_1','fl_2','fl_3','wf_0','wf_1','wf_2','wf_3'];
 const mushKeys=['mush_0','mush_1','mush_2','mush_3'];
 const twigKeys=['twig_0','twig_1','twig_2','twig_3'];
 const reedKeys=['reed_0','reed_1','reed_2'];
 const clearedT=S.clearedTrees||{},clearedP=S.clearedProps||{};
 const addTree=(tx,ty)=>{
  const k=tx+','+ty;if(clearedT[k])return;
  const rv=hash(tx,ty,33);
  const t={tree:true,tx,ty,x:tx*T+T/2+(hash(tx,ty,11)-.5)*26,y:ty*T+T-2+(hash(tx,ty,22)-.5)*18,v:rv>.67?3:rv>.33?2:1,s:.86+hash(tx,ty,44)*.4,flip:hash(tx,ty,66)>.5,fall:-1};
  TREES.push(t);CLUT[ty*W+tx]=t;BLK[ty*W+tx]|=1;
 };
 const addProp=(key,tx,ty,sc)=>{
  const id=tx+','+ty+':'+key;if(clearedP[id])return;
  const px=tx*T+T/2+(hash(tx,ty,77)-.5)*30,py=ty*T+T-2+(hash(tx,ty,78)-.5)*20;
  const o={id,k:key,tx,ty,x:px,y:py,sc,flip:hash(tx,ty,79)>.5,sway:hash(tx,ty,88)*6.28,w:0,h:0};
  WORLD_PROPS.push(o);CLUT[ty*W+tx]=o;BLK[ty*W+tx]|=1;
 };
 for(let ty=0;ty<H;ty++)for(let tx=0;tx<W;tx++){
  const idx=ty*W+tx,fl=BLK[idx];
  if(fl&2)continue;
  const k=tx+','+ty;
  if(used.has(k)||inHome(tx,ty,0)||inDepot(tx,ty))continue;
  const u=hash(tx,ty,201),u2=hash(tx,ty,202),u3=hash(tx,ty,203);
  const edge=Math.min(tx,ty,W-1-tx,H-1-ty);
  const wall=edge<3?1:_smooth(3,9,9-edge)*.0;           // hard forest wall at the very edge
  const f=_fbm(tx*.085,ty*.085,5);                      // grove noise
  const rock=_fbm(tx*.16+30,ty*.16+7,9);                // rocky outcrops
  const flo=_fbm(tx*.12+12,ty*.12+40,13);               // wildflower glades
  const forest=Math.max(0,Math.min(1,_smooth(.36,.62,f)*.95+(edge<8?(8-edge)/8*.7:0)));
  const nearHome=inHome(tx,ty,2);
  if(fl&4){ // beach: just pebbles and the odd rock
   if(u<.05)addProp(rockKeys[Math.floor(u2*rockKeys.length)],tx,ty,.28+u3*.14);
   continue;
  }
  if(edge<3&&u<.97){addTree(tx,ty);continue}
  // pond banks: reeds, rocks and flowers
  let nearWater=false;
  for(let dy=-1;dy<=1&&!nearWater;dy++)for(let dx=-1;dx<=1;dx++){const nx=tx+dx,ny=ty+dy;if(inWorld(nx,ny)&&(BLK[ny*W+nx]&2)){nearWater=true;break}}
  if(nearWater){
   if(u<.34)addProp(reedKeys[Math.floor(u2*3)],tx,ty,.62+u3*.18);
   else if(u<.46)addProp(rockKeys[Math.floor(u2*rockKeys.length)],tx,ty,.34+u3*.16);
   else if(u<.6)addProp(flKeys[Math.floor(u2*flKeys.length)],tx,ty,.9+u3*.3);
   continue;
  }
  const pTree=nearHome?0:forest*(.62+.2*_vn(tx*.5,ty*.5,3));
  if(u<pTree){addTree(tx,ty);continue}
  const r=u3; // second roll for smaller props
  const scale=nearHome?.5:1;
  const pRock=(rock>.66?.34:.015)*scale,pFlower=(.05+.3*_smooth(.4,.65,flo))*(1-forest*.7)*scale,
        pMush=(.02+forest*.12)*scale,pStump=(.006+forest*.05)*scale,pGrass=(.11-forest*.04)*scale,pTwig=.03*scale;
  let acc=pTree;const roll=hash(tx,ty,204);
  let c=0;
  if(roll<(c+=pRock))addProp(rockKeys[Math.floor(u2*rockKeys.length)],tx,ty,.32+r*.2);
  else if(roll<(c+=pFlower))addProp(flKeys[Math.floor(u2*flKeys.length)],tx,ty,.88+r*.32);
  else if(roll<(c+=pMush))addProp(mushKeys[Math.floor(u2*4)],tx,ty,1.25+r*.45);
  else if(roll<(c+=pStump))addProp('stump',tx,ty,.52+r*.2);
  else if(roll<(c+=pGrass))addProp(u2>.5?'grass_a':'grass_b',tx,ty,.66+r*.26);
  else if(roll<(c+=pTwig))addProp(twigKeys[Math.floor(u2*4)],tx,ty,1.35+r*.4);
 }
 // butterflies drift over the glades and ponds
 const fr=_rng(WORLD_SEED+5);
 for(let i=0;i<46;i++){
  const bx=(3+fr()*(W-6))*T,by=(3+fr()*(H-6))*T;
  WORLD_FLIES.push({type:fr()>.5?'blue':'monarch',bx,by,ax:36+fr()*40,ay:22+fr()*26,sp:.42+fr()*.3,ph:fr()*6.28});
 }
 for(const p of WPONDS)for(let i=0;i<2;i++)WORLD_FLIES.push({type:i?'blue':'monarch',bx:p.cx*T+(i?30:-30),by:p.cy*T-20,ax:50,ay:30,sp:.5+i*.1,ph:i*2.1+p.cx});
}
function clearLand(){genWorld()}

function pushWorld(L){
 const vr=viewRect(40);
 const x0=Math.max(0,Math.floor(vr[0]/T)-1),x1=Math.min(W-1,Math.floor(vr[2]/T)+1);
 const y0=Math.max(0,Math.floor(vr[1]/T)),y1=Math.min(H-1,Math.floor((vr[3]+140)/T));
 for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++){
  const o=CLUT[ty*W+tx];if(!o)continue;
  L.push([o.y,()=>drawClutter(o)]);
 }
 for(let i=FALLING.length-1;i>=0;i--){const t=FALLING[i];if(t.fall>.8){FALLING.splice(i,1);continue}L.push([t.y,()=>treeDraw(t,.016)])}
}
function drawClutter(o){
 if(o.tree){
  g.fillStyle='rgba(18,34,12,.24)';g.beginPath();g.ellipse(o.x,o.y-1,30*o.s,9*o.s,0,0,7);g.fill();
  treeDraw(o,.016);return;
 }
 const k=wildKind(o.k);
 if(k==='rock'||k==='stump'){g.fillStyle='rgba(18,34,12,.22)';g.beginPath();g.ellipse(o.x,o.y-1,26*o.sc+4,6+4*o.sc,0,0,7);g.fill()}
 drawWorldProp(o);
}

/* ---------- clearing ---------- */
function clearOne(o,fxOn){
 const idx=o.ty*W+o.tx;
 CLUT[idx]=null;BLK[idx]&=~1;
 let reward;
 if(o.tree){
  o.fall=0;FALLING.push(o);const i=TREES.indexOf(o);if(i>=0)TREES.splice(i,1);
  if(!S.clearedTrees)S.clearedTrees={};S.clearedTrees[o.tx+','+o.ty]=1;
  reward=WILD_REWARD.tree;
  if(fxOn){burst(o.x,o.y-36,'#7dd38a',9,75,65);burst(o.x,o.y-20,'#a57d4d',6,55,40)}
 }else{
  const i=WORLD_PROPS.indexOf(o);if(i>=0)WORLD_PROPS.splice(i,1);
  if(!S.clearedProps)S.clearedProps={};S.clearedProps[o.id]=1;
  reward=wildReward(o.k);
  if(fxOn){const kd=wildKind(o.k);burst(o.x,o.y-10,kd==='rock'?'#b8c2c7':kd==='mush'?'#e88b7a':(kd==='flower'||kd==='grass'||kd==='reed')?'#7dd38a':'#c79a63',7,65,50)}
 }
 S.coins+=reward;
 return reward;
}
function tryClearWildAt(pt){
 const cx=Math.floor(pt.x/T),cy=Math.floor(pt.y/T);
 let best=null,bd=1e9;
 for(let ty=cy-1;ty<=cy+3;ty++)for(let tx=cx-1;tx<=cx+1;tx++){
  if(!inWorld(tx,ty))continue;const o=CLUT[ty*W+tx];if(!o)continue;
  const oy=o.tree?o.y-58*o.s:o.y-14,lim=o.tree?58*o.s:36,d=Math.hypot(pt.x-o.x,pt.y-oy);
  if(d<lim&&d<bd){bd=d;best=o}
 }
 if(!best)return false;
 const r=clearOne(best,true);
 if(typeof SND!=='undefined'&&SND.harvest)SND.harvest();
 if(r>0)pop(best.x,best.y-(best.tree?64:26),'+'+r+'c','#e8c56b');
 if(typeof saveGame==='function')saveGame();
 ui();
 return true;
}
function clearWildRect(x0,y0,x1,y1){
 const ax=Math.max(0,Math.min(x0,x1)),bx=Math.min(W-1,Math.max(x0,x1)),ay=Math.max(0,Math.min(y0,y1)),by=Math.min(H-1,Math.max(y0,y1));
 let n=0,coins=0,fx=0;
 for(let ty=ay;ty<=by;ty++)for(let tx=ax;tx<=bx;tx++){
  const o=CLUT[ty*W+tx];if(!o)continue;
  coins+=clearOne(o,fx++<36);n++;
 }
 if(n){
  if(typeof SND!=='undefined'&&SND.harvest)SND.harvest();
  pop(((ax+bx+1)/2)*T,ay*T-8,'Cleared '+n+' · +'+coins+'c','#e8c56b');
  if(typeof saveGame==='function')saveGame();
 }else pop(((ax+bx+1)/2)*T,ay*T-8,'Nothing to clear here','#cfd7cf');
 return n;
}
