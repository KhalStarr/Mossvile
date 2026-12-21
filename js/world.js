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
const NAT_ATLAS={"nr2":[0,0,104,178,2.0],"nr0":[105,0,84,154,2.0],"tr0":[190,0,128,128,1.0],"tr1":[319,0,128,128,1.0],"tr2":[448,0,128,128,1.0],"tr3":[577,0,128,128,1.0],"tr4":[706,0,128,128,1.0],"tr5":[835,0,128,128,1.0],"tr6":[0,179,128,128,1.0],"tr7":[129,179,128,128,1.0],"tr8":[258,179,128,128,1.0],"tr9":[387,179,128,128,1.0],"nr1":[516,179,92,120,2.0],"nr3":[609,179,90,120,2.0],"nr4":[700,179,88,104,2.0],"bf7":[789,179,88,90,2.0],"bf0":[878,179,90,88,2.0],"bf4":[0,308,98,86,2.0],"bf5":[99,308,94,86,2.0],"bf1":[194,308,96,84,2.0],"bf2":[291,308,94,82,2.0],"bf6":[386,308,100,82,2.0],"bf3":[487,308,100,80,2.0],"bp1":[588,308,84,78,2.0],"bp3":[673,308,82,74,2.0],"bp4":[756,308,82,74,2.0],"nm0":[839,308,60,72,4.0],"nm1":[900,308,68,72,4.0],"nm2":[0,395,64,72,4.0],"nm3":[65,395,68,72,4.0],"nm5":[134,395,64,72,4.0],"nm6":[199,395,56,72,4.0],"nm7":[256,395,68,72,4.0],"nm8":[325,395,60,72,4.0],"bp5":[386,395,82,72,2.0],"bp2":[469,395,82,70,2.0],"bp0":[552,395,84,68,2.0],"bp6":[637,395,80,68,2.0],"gv4":[718,395,50,65,1.19],"nw0":[769,395,64,64,2.0],"nw1":[834,395,64,64,2.0],"nw2":[899,395,64,64,2.0],"nw3":[0,468,64,64,2.0],"nw4":[65,468,64,64,2.0],"nw5":[130,468,64,64,2.0],"nw6":[195,468,64,64,2.0],"nw7":[260,468,64,64,2.0],"nw8":[325,468,64,64,2.0],"nw9":[390,468,64,64,2.0],"nw10":[455,468,64,64,2.0],"nw11":[520,468,64,64,2.0],"nw12":[585,468,64,64,2.0],"nw13":[650,468,64,64,2.0],"nw14":[715,468,64,64,2.0],"nw15":[780,468,64,64,2.0],"nw16":[845,468,64,64,2.0],"nw17":[910,468,64,64,2.0],"nw18":[0,533,64,64,2.0],"nw19":[65,533,64,64,2.0],"nw20":[130,533,64,64,2.0],"nw21":[195,533,64,64,2.0],"nw22":[260,533,64,64,2.0],"nw23":[325,533,64,64,2.0],"nw24":[390,533,64,64,2.0],"nw25":[455,533,64,64,2.0],"nw26":[520,533,64,64,2.0],"nw27":[585,533,64,64,2.0],"nw28":[650,533,64,64,2.0],"nw29":[715,533,64,64,2.0],"nw30":[780,533,64,64,2.0],"nw31":[845,533,64,64,2.0],"nw32":[910,533,64,64,2.0],"nw33":[0,598,64,64,2.0],"nw34":[65,598,64,64,2.0],"gv5":[130,598,58,61,1.208],"gv6":[189,598,65,61,1.204],"gv7":[255,598,53,59,1.205],"gv13":[309,598,59,59,1.204],"gv12":[369,598,53,56,1.205],"gv0":[423,598,59,55,1.204],"gv3":[483,598,62,55,1.192],"gv1":[546,598,55,54,1.196],"gv14":[602,598,64,54,1.208],"nm9":[667,598,72,52,4.0],"gv2":[740,598,58,50,1.208],"gv15":[799,598,58,49,1.208],"nm4":[858,598,72,48,4.0],"nl0":[931,598,48,48,4.0],"nl1":[0,663,48,48,4.0],"nl2":[49,663,40,48,4.0],"nl4":[90,663,40,48,4.0],"nl5":[131,663,48,48,4.0],"nl6":[180,663,48,48,4.0],"nl8":[229,663,48,48,4.0],"nl9":[278,663,44,48,4.0],"ns0":[323,663,48,48,4.0],"ns4":[372,663,44,48,4.0],"ns5":[417,663,44,48,4.0],"gv8":[462,663,60,48,1.2],"gv11":[523,663,61,48,1.196],"gv9":[585,663,59,47,1.204],"nl3":[645,663,48,44,4.0],"ns7":[694,663,48,44,4.0],"ns8":[743,663,48,44,4.0],"gv10":[792,663,62,44,1.192],"nl7":[855,663,48,40,4.0],"ns6":[904,663,48,40,4.0],"ns9":[953,663,48,40,4.0],"ns1":[0,712,48,36,4.0],"nk7":[49,712,46,36,1.0],"nk0":[96,712,44,34,1.0],"nk1":[141,712,46,34,1.0],"ns2":[188,712,48,32,4.0],"nk2":[237,712,44,32,1.0],"nk5":[282,712,43,32,1.0],"nk3":[326,712,44,31,1.0],"nk6":[371,712,43,31,1.0],"nk4":[415,712,45,28,1.0],"ns3":[461,712,48,24,4.0]};
const TREE_BOT={"tr0":103,"tr1":103,"tr2":107,"tr3":107,"tr4":108,"tr5":106,"tr6":108,"tr7":107,"tr8":108,"tr9":108};
let _natImg=null;(function(){const im=new Image();im.onload=()=>{_natImg=im};im.src='world_assets/nature_atlas.png?v='+(self.MOSSVILLE_ART||'a')})();
const DEC=new Array(W*H).fill(null);            // ground litter per tile (leaves, acorns, pinecones, petals…)
const WILD_REWARD={stump:12,rock:18,mush:8,twig:6,tree:25,reed:2,flower:2,grass:1,mound:6,shell:2,leaf:1,bush:4};
function wildKind(k){
 if(k==='stump')return'stump';if(k.startsWith('rock_')||k.startsWith('nk'))return'rock';
 if(k.startsWith('bp')||k.startsWith('bf'))return'bush';if(k.startsWith('gv'))return'grass';if(k.startsWith('grass_')||k==='nr1'||k==='nr4')return'grass';if(k.startsWith('reed_')||k.startsWith('nr'))return'reed';
 if(k.startsWith('nm'))return'mush';if(k.startsWith('nt')||k.startsWith('twig_'))return'twig';
 if(k.startsWith('nw')||k.startsWith('fl_')||k.startsWith('wf_'))return'flower';
 if(k.startsWith('nd'))return'mound';if(k.startsWith('ns'))return'shell';
 return'leaf';
}
function wildReward(k){return WILD_REWARD[wildKind(k)]||0}
function drawNat(o,sc,sway){
 const r=NAT_ATLAS[o.k];if(!r||!_natImg)return;
 g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
 if(o.cl){for(const c of o.cl){const rr=NAT_ATLAS[c.k]||r,q=rr[4]||1,w=rr[2]/q*sc*c.s,h=rr[3]/q*sc*c.s;g.save();g.translate(o.x+c.dx,o.y+c.dy);if(c.f)g.scale(-1,1);g.rotate((c.r||0)+(sway?Math.sin(NOW*1.15+o.sway+c.dx*.09)*.04:0));g.drawImage(_natImg,rr[0],rr[1],rr[2],rr[3],-w/2,-h+3,w,h);g.restore()}g.restore();return}
 const q=r[4]||1,w=r[2]/q*sc,h=r[3]/q*sc;
 g.translate(o.x,o.y);if(o.flip)g.scale(-1,1);
 if(sway)g.rotate(Math.sin(NOW*1.15+o.sway)*.035);
 g.drawImage(_natImg,r[0],r[1],r[2],r[3],-w/2,-h+3,w,h);g.restore();
}

function flowerCluster(tx,ty,n,spread,salt,key){
 const a=[],m=/^([a-z]+)(\d+)$/.exec(key||'nw0'),pre=m[1],idx=+m[2],cnt=pre==='nw'?35:pre==='nm'?10:10;
 for(let i=0;i<n;i++){
  const h=hash(tx*3+i,ty*5+i,500+salt),h2=hash(tx*5+i,ty*3+i,600+salt);
  const k=(i>0&&h2<.28)?pre+((idx+1+Math.floor(hash(tx,ty,700+i+salt)*(cnt-1)))%cnt):key;
  a.push({k,dx:(hash(tx,ty,510+i+salt)-.5)*spread,dy:(hash(tx,ty,520+i+salt)-.5)*spread*.5,s:.6+h*.4,f:h>.5,r:(h2-.5)*.22});
 }
 a.sort((p,q)=>p.dy-q.dy);return a;
}
function grassCluster(tx,ty,n,spread,lo,hi,salt){
 const keys=['gv0','gv1','gv2','gv3','gv4','gv5','gv6','gv7','gv8','gv9','gv10','gv11','gv12','gv13','gv14','gv15'],a=[];
 for(let i=0;i<n;i++){const h=hash(tx*3+i,ty*7+i,900+salt),h2=hash(tx*5+i,ty*2+i,910+salt);
  a.push({k:keys[Math.floor(h2*16)%16],dx:(hash(tx,ty,920+i+salt)-.5)*spread,dy:(hash(tx,ty,930+i+salt)-.5)*spread*.55,s:lo+h*(hi-lo),f:h>.5,r:(h2-.5)*.16})}
 a.sort((p,q)=>p.dy-q.dy);return a;
}
function rockCluster(tx,ty,key,sc){
 const a=[],n=1+Math.floor(hash(tx,ty,801)*4);
 for(let i=0;i<n;i++){
  const h=hash(tx*7+i,ty*11+i,802),h2=hash(tx*13+i,ty*5+i,803);
  a.push({k:i===0?key:'nk'+Math.floor(h2*8),dx:i===0?(h-.5)*8:(hash(tx,ty,810+i)-.5)*72,dy:i===0?0:(hash(tx,ty,820+i)-.3)*30,s:i===0?(.85+h*.5):(.4+h*.5),f:h2>.5,r:(h-.5)*.5});
 }
 a.sort((p,q)=>p.dy-q.dy);return a;
}
const N=(p,n)=>Array.from({length:n},(_,i)=>p+i),N0=N;
function genWorld(){
 if(!_terrBuilt)buildTerrain();
 TREES.length=0;WORLD_PROPS.length=0;WORLD_FLIES.length=0;FALLING.length=0;CLUT.fill(null);DEC.fill(null);
 BLK.set(TERR_FLAGS);
 if(!window._TUFT0)window._TUFT0=TUFTS.slice();
 if(window._TUFT0.length<W*H*2)for(let i=window._TUFT0.length;i<Math.round(W*H*3.4);i++)window._TUFT0.push({x:Math.round(hash(i,1,2)*W*T),y:Math.round(14+hash(i,3,4)*(H*T-20)),ph:hash(i,5,6)*6.28,k:i});
 TUFTS.length=0;for(const t of window._TUFT0){const tx=Math.floor(t.x/T),ty=Math.floor(t.y/T);if(!inWorld(tx,ty)||!(BLK[ty*W+tx]&6))TUFTS.push(t)}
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
 const pick=(arr,u)=>arr[Math.floor(u*arr.length)%arr.length];
 const rockKeys=N0('nk',8);
 const wfl=N('nw',35),mush=N('nm',9),twig=N('nt',10),leaf=N('nl',10),acorn=N('na',10),pine=N('np',10),mound=N('nd',10),shell=N('ns',10),reeds=N('nr',5);
 const clearedT=S.clearedTrees||{},clearedP=S.clearedProps||{};
 const addTree=(tx,ty)=>{
  const k=tx+','+ty;if(clearedT[k])return;
  const rv=hash(tx,ty,33);
  const t={tree:true,tx,ty,x:tx*T+T/2+(hash(tx,ty,11)-.5)*30,y:ty*T+T-2+(hash(tx,ty,22)-.5)*20,v:1+Math.floor(rv*13),s:1.9+hash(tx,ty,44)*.7,flip:hash(tx,ty,66)>.5,fall:-1,tint:Math.floor(hash(tx,ty,55)*5),rot:(hash(tx,ty,56)-.5)*.07,sx:.93+hash(tx,ty,57)*.14};
  TREES.push(t);CLUT[ty*W+tx]=t;BLK[ty*W+tx]|=1;
 };
 const addProp=(key,tx,ty,sc)=>{
  const id=tx+','+ty+':'+key;if(clearedP[id])return;
  const o={id,k:key,tx,ty,x:tx*T+T/2+(hash(tx,ty,77)-.5)*34,y:ty*T+T-2+(hash(tx,ty,78)-.5)*22,sc,flip:hash(tx,ty,79)>.5,sway:hash(tx,ty,88)*6.28,w:0,h:0};
  if(key.startsWith('nm'))o.cl=flowerCluster(tx,ty,2+Math.floor(hash(tx,ty,92)*3),32,7,key);
  if(key.startsWith('nw'))o.cl=flowerCluster(tx,ty,6+Math.floor(hash(tx,ty,91)*6),46,0,key);
  if(key.startsWith('gv'))o.cl=grassCluster(tx,ty,3+Math.floor(hash(tx,ty,93)*3),44,.32,.55,0);
  if(key.startsWith('nk'))o.cl=rockCluster(tx,ty,key,sc);
  WORLD_PROPS.push(o);CLUT[ty*W+tx]=o;BLK[ty*W+tx]|=1;
 };
 const addDecor=(tx,ty,keys,n,scLo,scHi,tag)=>{
  if(clearedP[tx+','+ty+':d'])return;
  const arr=DEC[ty*W+tx]||[];
  for(let i=0;i<n;i++){
   const h=hash(tx*7+i,ty*3+i,300+tag);
   const q={k:pick(keys,hash(tx,ty,310+i+tag)),x:tx*T+8+hash(tx,ty,320+i+tag)*(T-16),y:ty*T+16+hash(tx,ty,330+i+tag)*(T-14),sc:scLo+h*(scHi-scLo),flip:h>.5,sway:h*6.28};
   if(q.k.startsWith('gv'))q.cl=grassCluster(tx,ty,2+Math.floor(h*2),26,.2,.36,20+i);
   if(q.k.startsWith('nw'))q.cl=flowerCluster(tx,ty,3+Math.floor(h*3),28,40+i,q.k);
   arr.push(q);
  }
  DEC[ty*W+tx]=arr;BLK[ty*W+tx]|=8;
 };
 const isTreeAt=(x,y)=>inWorld(x,y)&&CLUT[y*W+x]&&CLUT[y*W+x].tree;
 // distance-to-water mask so ponds sit in open meadow
 const nearW=new Uint8Array(W*H);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(!(TERR_FLAGS[y*W+x]&6))continue;for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const nx=x+dx,ny=y+dy;if(inWorld(nx,ny))nearW[ny*W+nx]=Math.max(nearW[ny*W+nx],5-Math.max(Math.abs(dx),Math.abs(dy)))}}
 const fern=N('gv',16),bush=N('bp',7),fbush=N('bf',8);
 for(let ty=0;ty<H;ty++)for(let tx=0;tx<W;tx++){
  const idx=ty*W+tx,fl=BLK[idx];
  if(fl&2)continue;
  const k=tx+','+ty;
  if(used.has(k)||inHome(tx,ty,0)||inDepot(tx,ty))continue;
  const u=hash(tx,ty,201),u2=hash(tx,ty,202),u3=hash(tx,ty,203),roll=hash(tx,ty,204);
  const edge=Math.min(tx,ty,W-1-tx,H-1-ty);
  const f=_fbm(tx*.05+3,ty*.05+9,5);                    // big biome noise: forests vs meadows
  const rock=_fbm(tx*.13+30,ty*.13+7,9);
  const flo=_fbm(tx*.09+12,ty*.09+40,13);
  const mois=_fbm(tx*.1+70,ty*.1+3,17);
  let forest=_smooth(.47,.54,f);                         // sharp edge = proper forest borders
  forest=Math.max(forest,Math.min(1,(8-edge)/5));        // world-edge forest wall
  forest*=nearW[idx]?Math.max(0,1-nearW[idx]*.4):1;      // keep a meadow clearing around every pond
  const hx=tx>=HOME[0]-4&&tx<=HOME[2]+4&&ty>=HOME[1]-3&&ty<=HOME[3]+7;   // no canopy over the starter clearing
  const nearHome=inHome(tx,ty,2);
  if(fl&4){
   if(u<.16)addProp(pick(shell,u2),tx,ty,1.25+u3*.7);
   else if(u<.2)addProp(pick(rockKeys,u2),tx,ty,.7+u3*.35);
   continue;
  }
  if(edge<3&&u<.99){addTree(tx,ty);continue}
  let nearWater=false;
  for(let dy=-1;dy<=1&&!nearWater;dy++)for(let dx=-1;dx<=1;dx++){const nx=tx+dx,ny=ty+dy;if(inWorld(nx,ny)&&(BLK[ny*W+nx]&2)){nearWater=true;break}}
  if(nearWater){
   if(u<.45)addProp(pick(reeds,u2),tx,ty,.62+u3*.3);
   else if(u<.55)addProp(pick(rockKeys,u2),tx,ty,.85+u3*.4);
   else if(u<.78)addProp(pick(wfl,u2),tx,ty,.8+u3*.3);
   continue;
  }
  const inForest=forest>.5;
  const grove=_fbm(tx*.1+50,ty*.1+20,23),groveP=forest<.15?(.012+.075*_smooth(.45,.62,grove)):0;
  if(!hx&&u<forest*(.52-(isTreeAt(tx-1,ty)?.2:0)-(isTreeAt(tx,ty-1)?.2:0)-(isTreeAt(tx-1,ty-1)?.08:0)))addTree(tx,ty);
  else if(!hx&&!inForest&&u<groveP&&!(isTreeAt(tx-1,ty)||isTreeAt(tx-2,ty)||isTreeAt(tx,ty-1)||isTreeAt(tx,ty-2)||isTreeAt(tx-1,ty-1)||isTreeAt(tx+1,ty-1)||isTreeAt(tx-2,ty-1)||isTreeAt(tx-1,ty-2)))addTree(tx,ty);   // scattered trees out in the meadow
  else if(inForest){
   // forest floor: ferns, mushroom clusters, mossy rocks, stumps — kept sparse and tidy
   if(roll<.2)addProp(pick(fern,u2),tx,ty,1);
   else if(roll<.3)addProp(pick(bush,u2),tx,ty,.95+u3*.5);
   else if(roll<.35+mois*.05)addProp(pick(mush,u2),tx,ty,1.2+u3*.5);
   else if(roll<.38)addProp(pick(rockKeys,u2),tx,ty,1.0+u3*.7);
   else if(roll<.405)addProp('stump',tx,ty,.5+u3*.25);
  }else{
   // meadow: tall grass, flower clusters in glades, a few rocks
   const sc=nearHome?.7:1;
   const pRock=(rock>.7?.12:.01)*sc,pFlower=(.07+.45*_smooth(.4,.6,flo))*sc,pBush=.09*sc,pGrass=.22*sc,pMush=.012*sc,pStump=.004*sc;
   let c=0;
   if(roll<(c+=pRock))addProp(pick(rockKeys,u2),tx,ty,1.0+u3*.8);
   else if(roll<(c+=pFlower))addProp(pick(wfl,u2),tx,ty,.8+u3*.3);
   else if(roll<(c+=pBush))addProp(u2<.8?pick(bush,u3):pick(fbush,u3),tx,ty,.95+u3*.5);
   else if(roll<(c+=pGrass))addProp(pick(fern,u2),tx,ty,1)
   else if(roll<(c+=pMush))addProp(pick(mush,u2),tx,ty,1.3+u3*.5);
   else if(roll<(c+=pStump))addProp('stump',tx,ty,.5+u3*.25);
  }
  // ground cover
  const dr=hash(tx,ty,205),dr2=hash(tx,ty,208);
  if(inForest){ if(dr<.35)addDecor(tx,ty,leaf,1,1.2,1.7,2); if(dr2<.3)addDecor(tx,ty,fern,1,.2,.36,6) }
  else if(!nearHome||dr<.5){
   if(dr<.2)addDecor(tx,ty,wfl,1,.7,.9,3);
   if(dr2<.6)addDecor(tx,ty,fern,1,.2,.36,6);
  }
 }
 const fr=_rng(WORLD_SEED+5);
 for(let i=0;i<60;i++){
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
  const i=ty*W+tx,o=CLUT[i];
  if(o)L.push([o.y,()=>drawClutter(o)]);
  const d=DEC[i];
  if(d){const k=tx+','+ty;if(!(PM.has(k)||S.zones[k]||S.paths[k]||S.fences[k]))for(const q of d)L.push([ty*T+8+(q.y-ty*T)*.1,()=>drawNat(q,q.sc,q.k.startsWith('nw')||q.k.startsWith('gv'))])}
 }
 for(let i=FALLING.length-1;i>=0;i--){const t=FALLING[i];if(t.fall>.8){FALLING.splice(i,1);continue}L.push([t.y,()=>treeDraw(t,.016)])}
}
function drawClutter(o){
 if(o.tree){
  treeDraw(o,.016);return;
 }
 const k=wildKind(o.k);
 if(NAT_ATLAS[o.k])drawNat(o,o.sc,k==='flower'||k==='reed'||k==='grass');else drawWorldProp(o);
}

/* ---------- clearing ---------- */
function clearDecor(tx,ty){
 const i=ty*W+tx;if(!DEC[i])return 0;
 DEC[i]=null;BLK[i]&=~8;
 if(!S.clearedProps)S.clearedProps={};S.clearedProps[tx+','+ty+':d']=1;return 1;
}
function clearOne(o,fxOn){
 const idx=o.ty*W+o.tx;
 CLUT[idx]=null;BLK[idx]&=~1;clearDecor(o.tx,o.ty);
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
 if(!best){
  if(inWorld(cx,cy)&&DEC[cy*W+cx]&&unlocked(cx,cy)){clearDecor(cx,cy);S.coins+=1;burst(pt.x,pt.y,'#9fcf7a',4,45,35);pop(pt.x,pt.y-12,'+1c','#e8c56b');saveGame();ui();return true}
  return false;
 }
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
 for(let ty=ay;ty<=by;ty++)for(let tx=ax;tx<=bx;tx++){if(DEC[ty*W+tx]&&unlocked(tx,ty)){clearDecor(tx,ty);coins+=1}}
 if(n){
  if(typeof SND!=='undefined'&&SND.harvest)SND.harvest();
  pop(((ax+bx+1)/2)*T,ay*T-8,'Cleared '+n+' · +'+coins+'c','#e8c56b');
  if(typeof saveGame==='function')saveGame();
 }else pop(((ax+bx+1)/2)*T,ay*T-8,'Nothing to clear here','#cfd7cf');
 return n;
}

/* ---------- tree variety: slight tints, lean and width per tree ---------- */
const _tvc={};
const TREE_TINTS=['','rgba(255,205,80,.17)','rgba(60,150,170,.15)','rgba(15,25,40,.2)','rgba(255,255,225,.13)'];
function treeVariant(im,key,tint){
 if(!tint||!im.width)return im;
 const id=key+':'+tint;if(_tvc[id])return _tvc[id];
 const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');
 x.drawImage(im,0,0);x.globalCompositeOperation='source-atop';x.fillStyle=TREE_TINTS[tint];x.fillRect(0,0,c.width,c.height);
 return _tvc[id]=c;
}
const _tcrop={};
function treeBase(v){
 if(v<=3)return v===3?(WIM.oak_v3||IM.oak2||IM.oak1):IM['oak'+v];
 const k='tr'+(v-4),r=NAT_ATLAS[k];if(!r||!_natImg)return null;
 if(_tcrop[k])return _tcrop[k];
 const c=document.createElement('canvas');c.width=r[2];c.height=r[3];c.getContext('2d').drawImage(_natImg,r[0],r[1],r[2],r[3],0,0,r[2],r[3]);
 return _tcrop[k]=c;
}
function treeDraw(t,dt){
 const base=treeBase(t.v);
 if(!base)return;
 const im=treeVariant(base,'o'+t.v,t.tint|0);
 let sc=t.s,al=1;
 if(t.fall>=0){t.fall+=dt;sc=t.s*Math.max(0,1-t.fall/.8);al=Math.max(0,1-t.fall/.8)}
 const sx=sc*(t.sx||1);
 const bot=t.v===1?105:t.v===2?103:t.v===3?100:(TREE_BOT['tr'+(t.v-4)]||104)-3;
 g.save();g.globalAlpha=al;g.translate(t.x,t.y);if(t.flip)g.scale(-1,1);
 g.rotate(t.fall>=0?t.fall*.8:(t.rot||0)+Math.sin(NOW*.9+t.x*.05)*.012);
 g.drawImage(im,-64*sx,-bot*sc,128*sx,128*sc);g.restore();
}
