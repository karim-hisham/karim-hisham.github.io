/* Opening screen: a nervous system whose every fibre is made of moving ledger characters.
   One WebGL draw call of points; positions come from paths sampled once into lookup tables.
   World units: 1000 high, x = 0 on the cord. Everything is seeded, so it looks the same each time. */
(function(){
'use strict';
var S=window.SITE,D=window.DATA,el=document.getElementById('top');
if(!el||!S||!D||!el.querySelector('.x-net-canvas'))return;
var cv=el.querySelector('.x-net-canvas'),box=el.querySelector('.x-net-labels'),copy=el.querySelector('.x-net-copy'),labels=[].slice.call(box.children);
var TAU=Math.PI*2,RAD=Math.PI/180,clamp=S.clamp,lerp=S.lerp;
var seed=1,rnd=function(){seed=(seed+0x6D2B79F5)|0;var t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},rr=function(a,b){return a+(b-a)*rnd()};
var smooth=function(t){return t<=0?0:t>=1?1:t*t*(3-2*t)},ease=function(t){return t<=0?0:t>=1?1:1-Math.pow(1-t,3)};

/* ---- characters ---- */
var GL=['0','1','2','3','4','5','6','7','8','9','٠','١','٢','٣','٤','٥','٦','٧','٨','٩','.',',','(',')','%','+','−','=','Dr','Cr'],DOT=30,HALO=31,BLANK=-1;
var pickGlyph=function(r){var q=r();return q<.54?r()*10|0:q<.77?10+(r()*10|0):q<.975?20+(r()*8|0):28+(r()*2|0)};
/* digits of real balances, shown under the pointer */
var bals=D.open().map(function(o){return D.F.k(o.bal)}).join(' '),DIG=new Int8Array(bals.length);
for(var bi=0;bi<bals.length;bi++){var ch=bals.charAt(bi);DIG[bi]=ch===' '?BLANK:ch==='.'?20:ch===','?21:ch==='('?22:ch===')'?23:+ch}

var COL={glyph:[223,241,236],brain:[228,244,240],cord:[196,232,224]},PAIR=[[200,194,232],[170,222,206],[232,184,160],[236,214,160],[160,200,232]],HEX=['#c8c2e8','#aadece','#e8b8a0','#ecd6a0','#a0c8e8'];

/* ---- nerve design: outward x (0 on the cord), y down.
   r: the root, a long S from the cord (shoulder); e: where the leading fibre ends, and its label; up, dn: the two side branches ---- */
var LEFT=[
 {r:[0,298, 10,356, 66,382, 192,386],e:[664,440],up:[430,366],dn:[384,432],sag:-3},
 {r:[0,410, 12,488, 68,504, 190,506],e:[478,574],up:[372,490],dn:[326,560],sag:20},
 {r:[0,508, 10,586, 52,604, 142,626],e:[306,716],up:[262,648],dn:[204,714],sag:12},
 {r:[0,606, 8,680, 40,708, 116,736],e:[262,832],up:[232,760],dn:[158,826],sag:10},
 {r:[0,704, 4,806, 34,858, 100,892],e:[376,962],up:[272,898],dn:[178,968],sag:2}];
var RIGHT=[
 {r:[0,324, 16,400, 92,418, 226,408],e:[516,478],up:[424,378],dn:[378,470],sag:20},
 {r:[0,424, 14,500, 84,520, 212,516],e:[526,610],up:[430,512],dn:[368,592],sag:22},
 {r:[0,522, 12,594, 62,618, 178,638],e:[476,742],up:[404,650],dn:[312,724],sag:16},
 {r:[0,622, 10,694, 52,726, 148,752],e:[424,858],up:[352,766],dn:[254,844],sag:12},
 {r:[0,718, 6,816, 36,864, 100,900],e:[316,964],up:[252,902],dn:[156,972],sag:2}];
var STEM=238,CORD_END=1090,cordX=function(y){return 11*Math.sin((y-262)/172)},cordW=function(y){return lerp(30,17,clamp((y-250)/750))};

/* ---- state ---- */
var vs=1,SQ=function(y){return y<300?y:300+(y-300)*vs},W=0,H=0,sc=1,ox=0,oy=0,zx=0,zy=0,zoom=1,prog=0,dpr=1,narrow=false,tall=false;
var NP,smp,paths,N=0,cap=11000,STEP=4;
var pId=new Int16Array(cap),pS=new Float32Array(cap),pV=new Float32Array(cap),pL=new Float32Array(cap),pWb=new Float32Array(cap),pPh=new Float32Array(cap),pSz=new Float32Array(cap),pA=new Float32Array(cap),pCol=new Uint8Array(cap*3),pG=new Uint8Array(cap),pGl=new Uint8Array(cap),pNx=new Float32Array(cap),pLit=new Float32Array(cap),pDl=new Float32Array(cap),pDu=new Float32Array(cap),pRx=new Float32Array(cap),pRy=new Float32Array(cap),pRv=new Float32Array(cap),pOrd=new Int32Array(cap),cx=new Float32Array(cap),cy=new Float32Array(cap);
var rain=[],atoms=[],shots=[],tips=[],heat=0,gm=[1,1,1,1,1,1,1,1],gt=[1,1,1,1,1,1,1,1];
var intro=0,INTRO=2.85,formed=false,clock=0,ptr={on:false,x:0,y:0},frame=0,stats={n:0,sum:0,max:0};

/* ---- paths ---- */
function cubic(p,t){var u=1-t,a=u*u*u,b=3*u*u*t,c=3*u*t*t,d=t*t*t;return[a*p[0]+b*p[2]+c*p[4]+d*p[6],a*p[1]+b*p[3]+c*p[5]+d*p[7]]}
function poly(p){var o=[],i;for(i=0;i<=40;i++)o.push(cubic(p,i/40));return o}
/* resample a polyline to equal steps; returns the path id */
function addPath(pts,o){var acc=[0],i,L=0;for(i=1;i<pts.length;i++){L+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);acc.push(L)}
 var n=Math.max(2,Math.ceil(L/STEP)+1),off=NP,j=0;for(i=0;i<n;i++){var s=Math.min(L,i*L/(n-1));while(j<pts.length-2&&acc[j+1]<s)j++;var f=(s-acc[j])/((acc[j+1]-acc[j])||1);smp[(off+i)*4]=lerp(pts[j][0],pts[j+1][0],f);smp[(off+i)*4+1]=lerp(pts[j][1],pts[j+1][1],f)}
 for(i=0;i<n;i++){var a=(off+Math.max(0,i-1))*4,b=(off+Math.min(n-1,i+1))*4,dx=smp[b]-smp[a],dy=smp[b+1]-smp[a+1],m=Math.hypot(dx,dy)||1;smp[(off+i)*4+2]=-dy/m;smp[(off+i)*4+3]=dx/m}
 NP+=n;var P={off:off,n:n,L:L,k:(n-1)/(L||1),w0:o.w0||0,w1:o.w1===undefined?(o.w0||0):o.w1,a0:o.a0===undefined?1:o.a0,a1:o.a1===undefined?1:o.a1,braid:o.braid||0,pts:pts};paths.push(P);return paths.length-1}
function addChar(pid,s,v,lane,wob,size,alpha,col,group,dl,du){if(N>=cap)return;var i=N++;pId[i]=pid;pS[i]=s;pV[i]=v;pL[i]=lane;pWb[i]=wob;pPh[i]=rnd()*TAU;pSz[i]=size;pA[i]=alpha;pCol[i*3]=col[0];pCol[i*3+1]=col[1];pCol[i*3+2]=col[2];pG[i]=group;pGl[i]=pickGlyph(rnd);pNx[i]=rr(0,4);pLit[i]=0;pDl[i]=dl;pDu[i]=du;pRx[i]=rnd();pRy[i]=rnd();pRv[i]=rr(130,260);return i}
/* a fibre: several strands of characters along one path */
function fibre(pid,o){var P=paths[pid],n=o.strands,k,j;for(k=0;k<n;k++){var lane=n>1?(k/(n-1)-.5)*2:0,sp=o.space*rr(.94,1.08),m=Math.max(1,Math.floor(P.L/sp)),v=o.dir*rr(o.speed*.85,o.speed*1.15),ph=rnd()*sp;
  for(j=0;j<m;j++){var s=(j*P.L/m+ph)%P.L,u=s/P.L,i=addChar(pid,s,v,lane*rr(.8,1.12)+rr(-.12,.12),rr(.12,.42),rr(o.size0,o.size1)*lerp(1,o.taper||1,u),o.alpha*rr(.62,1),o.col,o.group,o.dl+u*o.dls+rr(0,.16),o.du*rr(.85,1.1));if(i!==undefined)pOrd[i]=o.dir<0?m-j+k*7:j+k*7}}}

/* ---- the brain: two hemispheres of folded ridges, a cerebellum and a stem ---- */
var HEMI=[[5,30],[14,12],[36,2],[66,0],[98,7],[126,22],[145,46],[157,76],[158,104],[150,126],[134,143],[112,150],[102,163],[80,171],[56,166],[42,150],[22,146],[8,136],[4,112],[5,70]];
function spline(p,closed,per){var o=[],n=p.length,i,j;for(i=0;i<(closed?n:n-1);i++){var a=p[(i-1+n)%n],b=p[i],c=p[(i+1)%n],d=p[(i+2)%n];if(!closed){if(i===0)a=b;if(i>=n-2)d=c}
  for(j=0;j<per;j++){var t=j/per,t2=t*t,t3=t2*t;o.push([0,1].map(function(q){return .5*(2*b[q]+(-a[q]+c[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t2+(-a[q]+3*b[q]-3*c[q]+d[q])*t3)}))}}
 o.push(closed?o[0].slice():p[n-1].slice());return o}
function inside(pts,x,y){var c=false,i,j;for(i=0,j=pts.length-1;i<pts.length;j=i++){var a=pts[i],b=pts[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
function edgeDist(pts,x,y){var m=1e9,i;for(i=1;i<pts.length;i++){var ax=pts[i-1][0],ay=pts[i-1][1],dx=pts[i][0]-ax,dy=pts[i][1]-ay,t=clamp(((x-ax)*dx+(y-ay)*dy)/((dx*dx+dy*dy)||1)),d=Math.hypot(x-ax-dx*t,y-ay-dy*t);if(d<m)m=d}return m}
/* labyrinth: band-pass filtered noise settles into winding ridges, like the folds of a cortex */
function labyrinth(w,h,r1,r2){var u=new Float32Array(w*h),i;for(i=0;i<w*h;i++)u[i]=rnd()-.5;
 /* box blur with running sums, so that it costs the same at any radius */
 var tmp=new Float32Array(w*h),A=new Float32Array(w*h),B=new Float32Array(w*h),A1=new Float32Array(w*h),B1=new Float32Array(w*h);
 function line(src,dst,off,step,len,r){var sum=0,n=0,k;for(k=0;k<r&&k<len;k++){sum+=src[off+k*step];n++}for(k=0;k<len;k++){if(k+r<len){sum+=src[off+(k+r)*step];n++}if(k-r-1>=0){sum-=src[off+(k-r-1)*step];n--}dst[off+k*step]=sum/n}}
 function blur(src,o,r){var x,y;for(y=0;y<h;y++)line(src,tmp,y*w,1,w,r);for(x=0;x<w;x++)line(tmp,o,x,w,h,r);return o}
 for(var it=0;it<22;it++){var a=blur(blur(u,A1,r1),A,r1),b=blur(blur(u,B1,r2),B,r2);for(i=0;i<w*h;i++){var v=(a[i]-b[i])*5;u[i]=v<-1?-1:v>1?1:v}}return u}
/* contour lines of the field at a level, as polylines */
function contours(u,w,h,level,ok){var seg={},ends={},list=[],x,y;
 var key=function(x,y,e){return e===0?'h'+x+','+y:e===1?'v'+(x+1)+','+y:e===2?'h'+x+','+(y+1):'v'+x+','+y};
 var pt=function(x,y,e){var a,b,f;if(e===0||e===2){var yy=e===0?y:y+1;a=u[yy*w+x];b=u[yy*w+x+1];f=(level-a)/((b-a)||1e-6);return[x+f,yy]}var xx=e===1?x+1:x;a=u[y*w+xx];b=u[(y+1)*w+xx];f=(level-a)/((b-a)||1e-6);return[xx,y+f]};
 var T={1:[[3,0]],2:[[0,1]],3:[[3,1]],4:[[1,2]],5:[[3,0],[1,2]],6:[[0,2]],7:[[3,2]],8:[[2,3]],9:[[2,0]],10:[[0,1],[2,3]],11:[[2,1]],12:[[1,3]],13:[[1,0]],14:[[0,3]]};
 for(y=0;y<h-1;y++)for(x=0;x<w-1;x++){var c=(u[y*w+x]>level?1:0)|(u[y*w+x+1]>level?2:0)|(u[(y+1)*w+x+1]>level?4:0)|(u[(y+1)*w+x]>level?8:0);if(!T[c])continue;
  T[c].forEach(function(s){var a=key(x,y,s[0]),b=key(x,y,s[1]),g={a:a,b:b,pa:pt(x,y,s[0]),pb:pt(x,y,s[1]),used:false};if(!ok(g.pa[0],g.pa[1])||!ok(g.pb[0],g.pb[1]))return;(ends[a]=ends[a]||[]).push(g);(ends[b]=ends[b]||[]).push(g);list.push(g)})}
 var out=[];function walk(g,from){var line=[from===g.a?g.pa:g.pb];while(g&&!g.used){g.used=true;var to=from===g.a?g.b:g.a;line.push(from===g.a?g.pb:g.pa);var nx=(ends[to]||[]).filter(function(q){return!q.used})[0];g=nx;from=to}out.push(line)}
 list.forEach(function(g){if(!g.used&&(ends[g.a].length===1))walk(g,g.a);else if(!g.used&&ends[g.b].length===1)walk(g,g.b)});list.forEach(function(g){if(!g.used)walk(g,g.a)});return out}
var BX=3,BY=92,BS=1.09;                                /* brain: half gap, top */
function buildBrain(q){var sp=q.space,sz=q.size;
 var base=spline(HEMI,true,8);
 [-1,1].forEach(function(side){
  var out=[],i,arc=0;for(i=0;i<base.length;i++){var a=base[Math.max(0,i-1)],b=base[Math.min(base.length-1,i+1)],p=base[i];if(i)arc+=Math.hypot(p[0]-a[0],p[1]-a[1]);var nx=b[1]-a[1],ny=-(b[0]-a[0]),m=Math.hypot(nx,ny)||1,inner=p[0]<12?.25:1,bump=(Math.pow(Math.abs(Math.sin(arc*Math.PI/(side<0?34:31)+side)),.55)-.6)*7*inner;out.push([p[0]+nx/m*bump,p[1]+ny/m*bump])}
  var world=function(l){return l.map(function(p){return[side*(BX+p[0]*BS*.98),BY+p[1]*BS*(side<0?1:.985)]})};
  /* the rim: the brightest ridge, it draws the silhouette */
  fibre(addPath(world(out),{w0:1.4}),{strands:1,space:sp*.86,dir:side,speed:7,size0:sz*.98,size1:sz*1.14,alpha:.98,col:COL.brain,group:1,dl:1.35,dls:.3,du:.85});
  /* a second rim just inside, fainter */
  /* folds */
  var C=q.cell,gw=Math.round(164/C),gh=Math.round(176/C),u=labyrinth(gw,gh,q.r1,q.r2);
  var ok=function(x,y){var X=x*C,Y=y*C;return inside(out,X,Y)&&edgeDist(out,X,Y)>11};
  contours(u,gw,gh,q.level,ok).forEach(function(line){var l=line.map(function(p){return[p[0]*C,p[1]*C]}),i,L=0;for(i=1;i<l.length;i++)L+=Math.hypot(l[i][0]-l[i-1][0],l[i][1]-l[i-1][1]);if(L<sp*2.4)return;
   for(var k=0;k<2;k++)for(i=1;i<l.length-1;i++)l[i]=[(l[i-1][0]+2*l[i][0]+l[i+1][0])/4,(l[i-1][1]+2*l[i][1]+l[i+1][1])/4];
   fibre(addPath(world(l),{w0:.5}),{strands:1,space:sp*.94,dir:rnd()<.5?-1:1,speed:6,size0:sz*.86,size1:sz*.96,alpha:.8,col:rnd()<.22?PAIR[1]:COL.brain,group:1,dl:1.45,dls:.35,du:.8})});
 });
 /* cerebellum: fine level folia under the hemispheres */
 var rows=q.rows,r,side;for(r=0;r<rows;r++){var t=r/(rows-1),y=262+t*(304-262),half=lerp(92,40,t*t);
  for(side=-1;side<=1;side+=2){var x0=side*22,x1=side*half;fibre(addPath(poly([x0,y+7,side*(half*.42),y+11,side*(half*.75),y+7,x1,y-6-t*5]),{w0:.5}),{strands:1,space:sp*.98,dir:side,speed:6,size0:sz*.8,size1:sz*.94,alpha:lerp(.86,.62,t),col:COL.brain,group:1,dl:1.5,dls:.3,du:.75})}}
 /* stem: from between the hemispheres down into the cord */
 fibre(addPath(poly([0,170,0,205,0,250,cordX(320),320]),{w0:12,w1:24,a0:.55,a1:.9}),{strands:q.stem,space:sp*1.8,dir:-1,speed:9,size0:sz*.9,size1:sz*1.08,alpha:.64,col:COL.glyph,group:2,dl:1.1,dls:.4,du:.8})}

/* ---- cord ---- */
function buildCord(q){var pts=[],y,k;for(y=STEM+50;y<=CORD_END;y+=8)pts.push([cordX(y),y]);
 var pid=addPath(pts,{w0:28,w1:15,braid:1});
 for(k=0;k<q.cord;k++){var P=paths[pid],m=Math.floor(P.L/q.cspace),v=(k%2?1:-1)*rr(8,13);for(var j=0;j<m;j++){var s=(j+rr(0,.5))*P.L/m,u=s/P.L,i=addChar(pid,s,v,k/q.cord*TAU,0,rr(q.size*1.02,q.size*1.24)*lerp(1.05,.88,u),rr(.6,.95)*lerp(1,.75,u),COL.cord,2,.15+u*.45+rr(0,.15),rr(.75,.95));if(i!==undefined)pOrd[i]=j+k*5}}
 /* twelve short bundles, one for each close of the year */
 for(k=0;k<12;k++){y=344+k*56;var x=cordX(y),hw=cordW(y)+26,row;for(row=0;row<q.vrows;row++){var yy=y+row*7.5-3.5;
   fibre(addPath(poly([x-hw,yy+5,x-hw*.4,yy-2,x+hw*.4,yy-2,x+hw,yy+5]),{w0:.8,a0:.75,a1:.75}),{strands:1,space:q.size*.92,dir:k%2?1:-1,speed:4,size0:q.size*.8,size1:q.size*.95,alpha:row?.6:.96,col:COL.glyph,group:2,dl:.7+k*.03,dls:.1,du:.75})}}}

/* ---- nerves ---- */
var spineL=[],spineR=[];
function buildNerves(q,KL,KR){tips=[];spineL=[];spineR=[];
 LEFT.forEach(function(x,i){[-1,1].forEach(function(side){
  var nv=side<0?LEFT[i]:RIGHT[i],k=(side<0?KL:KR)[i],col=PAIR[i],group=3+i,thin=1-i*.07,r=nv.r,y0=r[1];
  var X=function(v){return cordX(y0)+side*v*k},jx=function(v){return v*rr(.97,1.03)},jy=function(v){return v+rr(-6,6)};
  var ry=side<0&&i===0?Math.min(r[7],endY[0][0]-44):r[7],ky=(ry-y0)/(r[7]-y0),Ry=function(v){return y0+(v-y0)*ky};
  var trunk={pts:poly([X(0)+side*3,y0-14,X(r[2]),jy(Ry(r[3])),X(r[4]),jy(Ry(r[5])),X(r[6]),ry])};trunk.chain=trunk.pts;
  var E=[X(nv.e[0]),endY[side<0?0:1][i]],dy=E[1]-nv.e[1],fall=function(p){return[p[0],p[1]+dy*clamp(p[0]/nv.e[0])*.9]},lim=nv.e[0]*k-22,dl=[.55,.95,1.25,1.5];
  /* nothing but the leading fibre reaches past the label end */
  var clip=function(pts,max){var j;for(j=2;j<pts.length;j++)if(side*(pts[j][0]-cordX(y0))>max)return pts.slice(0,j);return pts};
  var at=function(t,u){var p=t.pts,n=p.length-1,j=Math.min(n-1,Math.floor(u*n)),f=u*n-j;return{x:lerp(p[j][0],p[j+1][0],f),y:lerp(p[j][1],p[j+1][1],f),a:Math.atan2(p[j+1][1]-p[j][1],p[j+1][0]-p[j][0]),chain:t.chain.slice(0,t.chain.length-p.length+j+1)}};
  /* a child grows out of its parent along the parent's direction, then bends to its own */
  var grow=function(from,ex,ey){var d=Math.hypot(ex-from.x,ey-from.y),c1x=from.x+Math.cos(from.a)*d*.4,c1y=from.y+Math.sin(from.a)*d*.4,a=Math.atan2(ey-c1y,ex-c1x),bend=a-from.a;bend=Math.atan2(Math.sin(bend),Math.cos(bend));
    var ea=a+bend*.3,pts=poly([from.x,from.y,c1x,c1y,ex-Math.cos(ea)*d*.3,ey-Math.sin(ea)*d*.3,ex,ey]);return{pts:pts,chain:from.chain.concat(pts)}};
  /* rel is an angle off the parent's direction; positive leans to the floor, for both sides */
  var ray=function(from,rel,len){var a=from.a+rel*side*RAD;return grow(from,from.x+Math.cos(a)*len,from.y+Math.sin(a)*len)};
  var strands=function(pts,o){fibre(addPath(pts,o),o)};
  var tip=function(chain){var p=chain[chain.length-1];tips.push({x:p[0],y:p[1],side:side,pair:i,chain:chain,y0:y0})};
  var twig=function(from,rel,len,al,record){var f=ray(from,rel,len),p=clip(f.pts,lim);if(p.length<4)return;strands(p,{w0:1.4,w1:.9,a0:1,a1:.16,strands:1,space:q.sp[3],dir:side,speed:rr(6,11),size0:q.size*.84,size1:q.size*.98,alpha:al,col:col,group:group,dl:dl[3],dls:.35,du:.75});if(record)tip(f.chain.slice(0,f.chain.length-f.pts.length+p.length))};
  /* spines: very short side fibres, as on a dendrite */
  var spines=function(t,count,len,d0){for(var n=0;n<count;n++){var o=at(t,rr(.24,.92)),p=ray(o,rnd()<.68?rr(34,66):-rr(30,56),rr(len*.5,len)).pts;p=clip(p,lim);if(p.length>3)strands(p,{w0:1,w1:.6,a0:1,a1:.12,strands:1,space:q.sp[3],dir:side,speed:rr(5,9),size0:q.size*.8,size1:q.size*.92,alpha:rr(.36,.56),col:col,group:group,dl:d0,dls:.3,du:.75})}};
  var sub=function(from,ex,ey,w){var b=grow(from,ex,ey),p=clip(b.pts,lim+8);strands(p,{w0:w,w1:w*.5,a0:.94,a1:.64,strands:q.st[2],space:q.sp[2],dir:side,speed:rr(7,13),size0:q.size*.9,size1:q.size*1.08,taper:.92,alpha:.82,col:col,group:group,dl:dl[2],dls:.35,du:.8});return{pts:p,chain:b.chain.slice(0,b.chain.length-b.pts.length+p.length)}};
  var ends=function(t,many){var e=at(t,1),f,rel=many?[-22,6,30]:[-16,20];for(f=0;f<rel.length;f++)twig(e,rel[f]+rr(-8,8),rr(36,70),.74,true)};
  /* root */
  strands(trunk.pts,{w0:11*thin,w1:7.5*thin,a0:.5,a1:1,strands:q.st[0]-(i>2&&q.st[0]>4?1:0),space:q.sp[0],dir:side,speed:rr(8,14),size0:q.size*1.08,size1:q.size*1.34,taper:.9,alpha:.96,col:col,group:group,dl:dl[0],dls:.4,du:.8});
  spines(trunk,q.spine,38,dl[1]);
  /* the leading branch carries on to the label */
  var R=at(trunk,1),mid=grow(R,lerp(R.x,E[0],.52),lerp(R.y,E[1],.52)-nv.sag);
  strands(mid.pts,{w0:7.4*thin,w1:5*thin,a0:.98,a1:.9,strands:q.st[1],space:q.sp[1],dir:side,speed:rr(8,14),size0:q.size,size1:q.size*1.2,taper:.93,alpha:.9,col:col,group:group,dl:dl[1],dls:.35,du:.8});
  spines(mid,q.spine,34,dl[2]);
  var M=at(mid,1),next=grow(M,lerp(R.x,E[0],.8),lerp(R.y,E[1],.8)-nv.sag*.7);
  strands(next.pts,{w0:4.6*thin,w1:3*thin,a0:.94,a1:.8,strands:q.st[2],space:q.sp[2],dir:side,speed:rr(8,13),size0:q.size*.92,size1:q.size*1.1,alpha:.86,col:col,group:group,dl:dl[2],dls:.35,du:.8});
  var N2=at(next,1),last=grow(N2,E[0],E[1]);
  strands(last.pts,{w0:1.2,w1:.4,a0:1,a1:.72,strands:1,space:q.sp[3],dir:side,speed:rr(6,10),size0:q.size*.9,size1:q.size,alpha:.82,col:col,group:group,dl:dl[3],dls:.3,du:.75});
  (side<0?spineL:spineR)[i]=trunk.pts.concat(mid.pts,next.pts);
  var end=addChar(addPath([last.pts[last.pts.length-2],E],{}),0,0,0,0,q.size*1.04,.9,col,group,1.75,.75);if(end!==undefined){pS[end]=paths[pId[end]].L-.01;pV[end]=0}
  tip(last.chain);
  /* off the leading branch: one fork up, one down, both shallow */
  var f1=at(mid,.6),s1=ray(f1,rr(22,30),rr(86,112)*(.5+.5*k));ends(sub(f1,at(s1,1).x,at(s1,1).y,3.6*thin),rnd()<q.third);
  var s2=ray(M,-rr(14,20),rr(78,104)*(.5+.5*k));ends(sub(M,at(s2,1).x,at(s2,1).y,3.2*thin),rnd()<q.third);
  twig(N2,rr(22,34),rr(44,70),.7,true);
  /* the two side branches */
  [[fall(nv.up),rr(.72,.8),[-8,12]],[fall(nv.dn),rr(.9,1),[-4,18]]].forEach(function(b,bn){
   var from=at(trunk,b[1]),br=grow(from,X(jx(b[0][0])),jy(b[0][1]));
   strands(br.pts,{w0:6*thin,w1:3.6*thin,a0:.96,a1:.8,strands:q.st[1],space:q.sp[1]*1.04,dir:side,speed:rr(8,14),size0:q.size*.96,size1:q.size*1.16,taper:.9,alpha:.86,col:col,group:group,dl:dl[1],dls:.4,du:.8});
   spines(br,q.spine,32,dl[2]);
   var e2=at(br,1);b[2].forEach(function(rel,sn){var base=sn===0?at(br,rr(.72,.86)):e2,sb=ray(base,rel+rr(-5,5),rr(58,92)*(.5+.5*k)),q2=at(sb,1);ends(sub(base,q2.x,q2.y,3*thin),rnd()<q.third)});
  });
 })})}

/* ---- atoms: signals that run from a fibre tip to the brain and out again ---- */
function buildRoutes(){tips.forEach(function(t){
  var pts=t.chain.slice().reverse(),y,ey=t.y0-6,before=0,i0;for(i0=1;i0<pts.length;i0++)before+=Math.hypot(pts[i0][0]-pts[i0-1][0],pts[i0][1]-pts[i0-1][1]);for(y=ey;y>300;y-=16)pts.push([cordX(y),y]);pts.push([cordX(300),300]);
  var sg=rnd()<.5?-1:1,bx=sg*rr(36,112),by=BY+rr(32,112);pts=pts.concat(poly([cordX(300),300,sg*rr(0,14),236,sg*rr(4,34),190,bx,by]));
  var acc=0,i,j=0,al=[0];for(i=1;i<pts.length;i++){acc+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);al.push(acc)}
  var n=Math.max(2,Math.ceil(acc/5)+1),r=new Float32Array(n*2);for(i=0;i<n;i++){var s=i*acc/(n-1);while(j<pts.length-2&&al[j+1]<s)j++;var f=(s-al[j])/((al[j+1]-al[j])||1);r[i*2]=lerp(pts[j][0],pts[j+1][0],f);r[i*2+1]=lerp(pts[j][1],pts[j+1][1],f)}
  t.route=r;t.L=acc;t.k=(n-1)/acc;t.cordL=acc-before})}
var atomRnd=7,ar=function(){atomRnd=(atomRnd*16807)%2147483647;return atomRnd/2147483647};
function pickTip(side,pair){var l=tips.filter(function(t){return t.side===side&&(pair===undefined||t.pair===pair)});return l[ar()*l.length|0]}
function newAtom(a,k){var pair=k%5,from=k%3===2?1:-1;a.a=pickTip(from,pair);a.b=pickTip(-from,(pair+(ar()<.6?0:1+(ar()*4|0)))%5);a.v=130+90*ar();a.j=(ar()-.5)*9;a.s=0;a.hit=false;return a}
function buildAtoms(n){atomRnd=7;atoms=[];for(var k=0;k<n;k++){var a=newAtom({k:k},k),T=a.a.L+a.b.L;a.s=((k*.61803)%1)*T;a.hit=a.s>a.a.L;atoms.push(a)}}
var AP=[0,0,0,0];function atomPos(a,s){var t=a.a,d=s,back=false;if(s>t.L){t=a.b;d=t.L-(s-a.a.L);back=true}d=clamp(d,0,t.L);var x=d*t.k,i=Math.min(t.route.length/2-2,x|0),f=x-i,r=t.route,px=r[i*2]+(r[i*2+2]-r[i*2])*f,py=r[i*2+1]+(r[i*2+3]-r[i*2+1])*f,dx=r[i*2+2]-r[i*2],dy=r[i*2+3]-r[i*2+1],m=(back?-1:1)*(Math.hypot(dx,dy)||1),j=a.j*(py<200?1:Math.abs(px)<26?3.4:1);AP[0]=px-dy/m*j;AP[1]=py+dx/m*j;AP[2]=t.pair;return AP}

/* ---- rain behind ---- */
function buildRain(){seed=99;rain=[];var gap=narrow?26:30,cols=Math.ceil(W/gap)+1,c,j,step=narrow?16:17;for(c=0;c<cols;c++){var streams=rnd()<(narrow?.5:.7)?1:0;if(rnd()<.18)streams++;while(streams--){var n=5+(rnd()*(narrow?10:18)|0),y0=rr(0,H+n*step),v=rr(12,38),al=rr(.75,1.15),sz=rr(9.5,13.5);for(j=0;j<n;j++){var head=j/(n-1);rain.push({x:c*gap+6,y:y0+j*step,v:v,a:al*lerp(.035,.135,head*head),s:sz,g:pickGlyph(rnd),n:rr(0,5),span:H+n*step+40})}}}}

/* ---- layout and geometry ---- */
var textRects=[],labelRects=[],mask=null,MC=6,mw=0,mh=0;
function measure(){var o=el.getBoundingClientRect(),out=[],add=function(r,p){if(r.width>2&&r.height>2)out.push([r.left-o.left-p,r.top-o.top-p,r.right-o.left+p,r.bottom-o.top+p])};
 [].forEach.call(copy.querySelectorAll('h1,p'),function(e){var g=document.createRange();g.selectNodeContents(e);[].forEach.call(g.getClientRects(),function(r){add(r,12)})});
 [].forEach.call(copy.querySelectorAll('.btn'),function(e){add(e.getBoundingClientRect(),8)});textRects=out}
function buildMask(){mw=Math.ceil(W/MC)+2;mh=Math.ceil(H/MC)+2;mask=new Float32Array(mw*mh);mask.fill(1);
 var put=function(r,low,feather){var x0=Math.max(0,Math.floor((r[0]-feather)/MC)),x1=Math.min(mw-1,Math.ceil((r[2]+feather)/MC)),y0=Math.max(0,Math.floor((r[1]-feather)/MC)),y1=Math.min(mh-1,Math.ceil((r[3]+feather)/MC)),x,y;for(y=y0;y<=y1;y++)for(x=x0;x<=x1;x++){var X=x*MC,Y=y*MC,dx=Math.max(r[0]-X,0,X-r[2]),dy=Math.max(r[1]-Y,0,Y-r[3]),v=low+(1-low)*smooth(Math.hypot(dx,dy)/feather),i=y*mw+x;if(v<mask[i])mask[i]=v}};
 textRects.forEach(function(r){put(r,.09,tall?36:62)});labelRects.forEach(function(r){put(r,.16,16)});
 var il=el.querySelector('.x-net-ill');if(il){var o=el.getBoundingClientRect(),b=il.getBoundingClientRect();put([b.left-o.left,b.top-o.top,b.right-o.left,b.bottom-o.top],.12,24)}}
var maskAt=function(x,y){var i=(x/MC+.5)|0,j=(y/MC+.5)|0;return i<0||j<0||i>=mw||j>=mh?1:mask[j*mw+i]};

function layout(){
 var w=el.clientWidth,h=el.clientHeight;if(!w||!h)return false;W=w;H=h;dpr=Math.min(1.5,window.devicePixelRatio||1);
 tall=W<=900||H>W;narrow=W<=600;measure();vs=!tall?1:narrow?.78:.9;
 if(!tall){
  var strip=52;ox=Math.round(W*.66);sc=Math.min(H/1000,(W-strip-ox)/415);oy=Math.max((H-1000*sc)*.3,82-(BY-4)*sc);
 }else{
  var top=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar'))||64,ct=H;textRects.forEach(function(r){ct=Math.min(ct,r[1])});ct+=12;
  var room=Math.max(240,ct-top);ox=Math.round(W*.5);var deep=SQ(1000)-BY;sc=Math.min((room+Math.min(26,H*.03))/deep,W/(narrow?640:720));
  oy=top+8-BY*sc+Math.max(0,(room-deep*sc)*.35);
 }
 zx=ox;zy=oy+380*sc;
 return true}

function build(){
 /* characters have a floor in pixels so that they stay legible on small screens */
 var q,cssPer=sc,fs=Math.max(1,(tall?6.9:7.9)/(10*cssPer));
 var small=tall&&W<=900&&W*H<600000;
 q=small?{size:9.8*fs,space:9.4*fs,r1:1,r2:4,cell:3.6,level:.25,rows:4,stem:3,cord:3,cspace:13*fs,vrows:1,st:[4,2,1,1],sp:[14*fs,14*fs,11*fs,10.5*fs],spine:2,third:0}
  :{size:10.4*Math.min(1.25,fs),space:8*Math.min(1.3,fs),r1:1,r2:4,cell:3.15,level:.2,rows:6,stem:5,cord:5,cspace:11.5*fs,vrows:2,st:[6,3,2,1],sp:[13.4*fs,12.6*fs,12.6*fs,10.6*fs],spine:4,third:.4};
 seed=20270101;N=0;NP=0;paths=[];smp=new Float32Array(60000*4);
 var k=build.k=reach();buildBrain(q);buildCord(q);buildNerves(q,k[0],k[1]);buildRoutes();buildAtoms(small?38:90);buildRain();build.q=q;
 heat=0}

/* endY: height of each label end, per side. Where no words are in the way the upper nerves fall further, like arms */
var endY=[[0,0,0,0,0],[0,0,0,0,0]],DROOP=[[0,0,0,0,0],[54,40,16,0,0]],DROOP_TALL=[84,62,28,6,0];
function reach(){var KL=[],KR=[],i;for(i=0;i<5;i++){endY[0][i]=LEFT[i].e[1]+(tall?DROOP_TALL[i]:DROOP[0][i]);endY[1][i]=RIGHT[i].e[1]+(tall?DROOP_TALL[i]*(1+.1*(i%2?-1:1)):DROOP[1][i])}
 if(tall){var k=clamp((W/2-6)/sc/(narrow?690:600),.5,1.05);for(i=0;i<5;i++){KL[i]=k;KR[i]=k}return[KL,KR]}
 var kl=clamp(ox/sc/1056,.72,1.14),kr=clamp(((W-52-ox)/sc-140)/516,.56,1.02);
 var wd=function(i,side){var li=box.querySelector('li[data-pair="'+i+'"][data-side="'+side+'"]');return li?li.offsetWidth:90};
 var top=H;textRects.forEach(function(r){top=Math.min(top,r[1])});endY[0][0]=clamp((top-22-oy)/sc,394,LEFT[0].e[1]);
 for(i=0;i<5;i++){endY[0][i]=Math.min(endY[0][i],(H-26-oy)/sc);endY[1][i]=Math.min(endY[1][i],(H-26-oy)/sc)}
 for(i=0;i<5;i++){var y=oy+endY[0][i]*sc,edge=0;textRects.forEach(function(r){if(r[1]<y+20&&r[3]>y-20)edge=Math.max(edge,r[2])});
  KL[i]=clamp((ox+cordX(LEFT[i].r[1])*sc-Math.max(16,edge+7)-wd(i,'in')-18)/sc/LEFT[i].e[0],.36,kl);
  KR[i]=clamp((W-62-wd(i,'out')-20-ox-cordX(RIGHT[i].r[1])*sc)/sc/RIGHT[i].e[0],.36,kr)}
 return[KL,KR]}

/* ---- labels: placed on the drawing, kept clear of the copy, the header, the strip, the edges and each other ---- */
var LB=[];
function placeLabels(){
 var taken=[],bar=tall?(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar'))||64):76,right=W-(W>900?62:8),bottom=H-(W>900?10:52);
 var X=function(x){return ox+x*sc},Y=function(y){return oy+SQ(y)*sc};
 var free=function(r){if(r[0]<12||r[2]>right||r[1]<bar+4||r[3]>bottom)return false;var hit=function(q){return r[0]<q[2]&&r[2]>q[0]&&r[1]<q[3]&&r[3]>q[1]};if(textRects.some(function(q){return hit([q[0]-6,q[1]-6,q[2]+6,q[3]+6])})||taken.some(hit))return false;return true};
 LB=[];labelRects=[];
 var order=labels.slice().sort(function(a,b){var r=function(e){return e.dataset.at?0:e.className.indexOf('flow')>-1?2:1};return r(a)-r(b)});
 order.forEach(function(li){
  var at=li.dataset.at,flow=li.classList.contains('x-net-flow'),pair=li.dataset.pair===undefined?-1:+li.dataset.pair,side=li.dataset.side,cand=[],hide=tall&&!!side;
  li.classList.remove('off','to-l','to-r');if(pair>=0)li.style.setProperty('--c',HEX[pair]);
  if(hide){li.classList.add('off');return}
  var w=li.offsetWidth,h=20,pad=flow?20:17;
  var L=function(x,y){cand.push({x:x-pad-w,y:y-h/2,c:'to-l',ax:x,ay:y})},R=function(x,y){cand.push({x:x+pad,y:y-h/2,c:'to-r',ax:x,ay:y})};
  if(at==='brain'){var by=[150,118,190,96];by.forEach(function(y){R(X(160),Y(y))});by.forEach(function(y){L(X(-162),Y(y))});if(tall)R(X(96),Y(286))}
  else if(at==='cord'){var yy;if(tall){var ct=H;textRects.forEach(function(r){ct=Math.min(ct,r[1])});for(yy=ct-18;yy>Y(420);yy-=12){R(X(cordX((yy-oy)/sc/vs)+22),yy);L(X(cordX((yy-oy)/sc/vs)-22),yy)}}else{for(yy=Math.min(H-34,Y(952));yy>Y(600);yy-=16){R(X(cordX((yy-oy)/sc)+26),yy);L(X(cordX((yy-oy)/sc)-26),yy)}}}
  else if(flow){var nv=LEFT[pair],y0=nv.r[1],yr=RIGHT[pair].r[1];
   if(tall){var s0=pair%2?1:-1,k=build.k[0][pair];
     [s0,-s0].forEach(function(sd){var v=sd>0?RIGHT[pair]:nv,y1=v.r[1];[0,-18,18,-34,34].forEach(function(d){var ex=cordX(y1)+sd*(v.r[6]*.72)*k,ey=y1+(v.r[7]-y1)*.6+d;if(sd<0)L(X(ex),Y(ey));else R(X(ex),Y(ey))})})}
   else{[[-1,spineL[pair]],[1,spineR[pair]]].forEach(function(s){[52,74,40,96,120,146,30,170].forEach(function(off){var sd=s[0],x0=off,x1=off+(w+pad)/sc,top=1e9;s[1].forEach(function(p){var ax=sd*p[0];if(ax>x0-8&&ax<x1+8&&p[1]<top)top=p[1]});if(top>1e8)return;var yy=Y(top)-13*sc-h/2-3;(sd<0?L:R)(X(sd*x0),yy)})})}}
  else{var sd=side==='in'?-1:1,E=(sd<0?LEFT:RIGHT)[pair].e,ex=X(cordX((sd<0?LEFT:RIGHT)[pair].r[1])+sd*E[0]*build.k[sd<0?0:1][pair]),ey=Y(endY[sd<0?0:1][pair]),gp=build.q.size*sc*.36+8;
   /* gap of 8px from the last character */
   cand.push({x:sd<0?ex-gp-w:ex+gp,y:ey-h/2,c:sd<0?'to-l':'to-r'});pad=0}
  var got=null,i2;for(i2=0;i2<cand.length;i2++){var p=cand[i2],rect=[p.x-(p.c==='to-r'?pad:0)-4,p.y-3,p.x+w+(p.c==='to-l'?pad:0)+4,p.y+h+3];if(free(rect)){got=p;got.r=rect;break}}
  if(!got){li.classList.add('off');return}
  taken.push([got.r[0]-14,got.r[1]-6,got.r[2]+14,got.r[3]+6]);labelRects.push([got.x,got.y+1,got.x+w,got.y+h-1]);li.classList.add(got.c);li.style.transform='translate('+Math.round(got.x)+'px,'+Math.round(got.y)+'px)';
  LB.push({li:li,x:got.x+w/2,y:got.y+h/2,pair:pair})});
 box.style.transformOrigin=zx+'px '+zy+'px'}

/* ---- drawing surface: WebGL points, or one still 2D frame when WebGL is missing ---- */
var gl=null,prog3=null,U={},vbo,tex,atlas,ctx2=null,buf=new ArrayBuffer((cap+2600)*24),F32=new Float32Array(buf),U8=new Uint8Array(buf),n=0;
function makeAtlas(){var c=document.createElement('canvas'),x,i;c.width=512;c.height=256;x=c.getContext('2d');x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';
 for(i=0;i<30;i++){var px=(i%8)*64+32,py=(i/8|0)*64+33;x.font=i>=10&&i<20?'600 50px "Segoe UI","Noto Sans Arabic","Geeza Pro",Tahoma,sans-serif':i>=28?'600 31px "Martian Mono",Consolas,monospace':'600 42px "Martian Mono",Consolas,monospace';x.fillText(GL[i],px,i>=10&&i<20?py-2:py)}
 var dot=function(k,stops){var px=(k%8)*64+32,py=(k/8|0)*64+32,g=x.createRadialGradient(px,py,0,px,py,31);stops.forEach(function(s){g.addColorStop(s[0],'rgba(255,255,255,'+s[1]+')')});x.fillStyle=g;x.fillRect(px-32,py-32,64,64)};
 dot(DOT,[[0,1],[.19,1],[.27,.5],[.45,.17],[.7,.05],[1,0]]);dot(HALO,[[0,1],[.25,.66],[.5,.3],[.75,.08],[1,0]]);return c}
function initGL(){var g=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false,powerPreference:'low-power'});if(!g)return false;
 var sh=function(t,src){var s=g.createShader(t);g.shaderSource(s,src);g.compileShader(s);return s},p=g.createProgram();
 g.attachShader(p,sh(g.VERTEX_SHADER,'attribute vec2 p;attribute float s,g;attribute vec4 c;attribute float ad;uniform vec2 res,o;uniform float z,dpr;varying vec4 v;varying vec2 cell;varying float va;void main(){vec2 q=o+(p-o)*z;gl_Position=vec4(q.x/res.x*2.-1.,1.-q.y/res.y*2.,0.,1.);gl_PointSize=s*z*dpr;cell=vec2(mod(g,8.),floor(g/8.+.01));v=c;va=ad;}'));
 g.attachShader(p,sh(g.FRAGMENT_SHADER,'precision mediump float;uniform sampler2D t;varying vec4 v;varying vec2 cell;varying float va;void main(){float a=texture2D(t,(cell+gl_PointCoord)/vec2(8.,4.),-.45).a*v.a;gl_FragColor=vec4(v.rgb*a,a*(1.-va));}'));
 g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))return false;g.useProgram(p);
 ['res','o','z','dpr'].forEach(function(k){U[k]=g.getUniformLocation(p,k)});
 vbo=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,vbo);g.bufferData(g.ARRAY_BUFFER,buf.byteLength,g.DYNAMIC_DRAW);
 var at=function(name,size,type,norm,off){var l=g.getAttribLocation(p,name);g.enableVertexAttribArray(l);g.vertexAttribPointer(l,size,type,norm,24,off)};
 at('p',2,g.FLOAT,false,0);at('s',1,g.FLOAT,false,8);at('g',1,g.FLOAT,false,12);at('c',4,g.UNSIGNED_BYTE,true,16);at('ad',1,g.UNSIGNED_BYTE,true,20);
 g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);gl=g;upload();return true}
function upload(){if(!gl)return;atlas=makeAtlas();if(!tex)tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)}
function emit(x,y,s,g,r,gg,b,a,add){if(a<=.004||g<0)return;var f=n*6,u=n*24+16;F32[f]=x;F32[f+1]=y;F32[f+2]=s;F32[f+3]=g;U8[u]=r;U8[u+1]=gg;U8[u+2]=b;U8[u+3]=a>=1?255:a*255+.5|0;U8[u+4]=add>0?add*255|0:0;n++}

/* ---- one frame ---- */
var GC=24,GW=64,GH=56,GX=-768,GY=-64,head=new Int32Array(GW*GH),nxt=new Int32Array(cap),gridAge=99;
function regrid(){head.fill(-1);for(var i=0;i<N;i++){var a=((cx[i]-GX)/GC)|0,b=((cy[i]-GY)/GC)|0;if(a<0||b<0||a>=GW||b>=GH){nxt[i]=-1;continue}var c=b*GW+a;nxt[i]=head[c];head[c]=i}}
function light(x,y,rad,amt){var a0=((x-rad-GX)/GC)|0,a1=((x+rad-GX)/GC)|0,b0=((y-rad-GY)/GC)|0,b1=((y+rad-GY)/GC)|0,a,b,i,r2=rad*rad;for(b=Math.max(0,b0);b<=Math.min(GH-1,b1);b++)for(a=Math.max(0,a0);a<=Math.min(GW-1,a1);a++)for(i=head[b*GW+a];i>=0;i=nxt[i]){var dx=cx[i]-x,dy=cy[i]-y,d=dx*dx+dy*dy;if(d<r2){var v=amt*(1-d/r2*.75);if(v>pLit[i])pLit[i]=v}}}

function render(t,dt,still){
 if(!N)return;var i,moving=!still&&dt>0;clock=still?0:t;
 var k=moving?Math.min(1,dt*5):1;for(i=0;i<8;i++)gm[i]+=(gt[i]-gm[i])*k;
 var it=still?99:intro,forming=it<INTRO;
 var decay=moving?Math.exp(-dt/.24):0;if(moving)heat*=Math.exp(-dt/.75);else heat=.25;
 var z=zoom,psc=sc,us=sc,gs=1.524*sc;   /* point size for a font size in world units */
 var hov=ptr.on&&!still,hx=0,hy=0,hr=130;if(hov){hx=((ptr.x-zx)/z+zx-ox)/sc;hy=((ptr.y-zy)/z+zy-oy)/sc}
 n=0;
 /* rain */
 var ra=forming?smooth((it-.9)/1.6):1;
 for(i=0;i<rain.length;i++){var R=rain[i];if(moving){R.y+=R.v*dt;if(R.y>H+20)R.y-=R.span;if((R.n-=dt)<0){R.g=pickGlyph(Math.random);R.n=1.2+Math.random()*5}}
  if(R.y<-14)continue;var m=maskAt(zx+(R.x-zx)*z,zy+(R.y-zy)*z);emit(R.x,R.y,R.s*1.524,R.g,150,190,204,R.a*(.35+.65*m)*(forming?.35+.65*ra:1),0)}
 /* a soft light behind the brain that answers each arriving signal */
 var bform=forming?smooth((it-1.5)/1.1):1;
 emit(ox,oy+178*sc,Math.min(620,520*sc),HALO,168,214,208,(.055+.075*heat)*bform*gm[1],.5);
 /* positions */
 for(i=0;i<N;i++){var P=paths[pId[i]],s=pS[i];if(moving){s+=pV[i]*dt;if(s<0)s+=P.L;else if(s>=P.L)s-=P.L;pS[i]=s}
  var x=s*P.k,j=x|0;if(j>=P.n-1)j=P.n-2;var f=x-j,o=(P.off+j)*4,u=s/P.L,px=smp[o]+(smp[o+4]-smp[o])*f,py=smp[o+1]+(smp[o+5]-smp[o+1])*f,w=P.w0+(P.w1-P.w0)*u;
  if(P.braid){var off=w*Math.sin(s*.031+pL[i]+clock*.34)+1.1*Math.sin(pPh[i]);px+=off}
  else if(w){var off2=w*(pL[i]+pWb[i]*Math.sin(s*.045+pPh[i]+clock*.35));px+=smp[o+2]*off2;py+=smp[o+3]*off2}
  cx[i]=px;cy[i]=py<300?py:300+(py-300)*vs}
 if(moving&&(++gridAge>8)){regrid();gridAge=0}
 /* atoms move first, so that the light they leave is drawn in the same frame */
 var AT=[];
 var step=function(a,s,alpha){var p=atomPos(a,s);p[1]=SQ(p[1]);AT.push(p[0],p[1],p[2],alpha,a,s)};
 if(!forming||still){
  var af=still?1:smooth((it-2.15)/.7);
  for(i=0;i<atoms.length;i++){var a=atoms[i],T=a.a.L+a.b.L;if(moving){a.s+=a.v*dt;if(!a.hit&&a.s>=a.a.L){a.hit=true;heat=Math.min(1,heat+.16)}if(a.s>=T){newAtom(a,a.k);T=a.a.L+a.b.L}}
   var al=smooth(a.s/60)*smooth((T-a.s)/60)*af*(a.s>a.a.L-a.a.cordL&&a.s<a.a.L+a.b.cordL?.7:1);step(a,a.s,al);if(moving&&al>.2)light(AP[0],AP[1],build.q.size*1.9,Math.abs(AP[0])<70&&AP[1]>200?al*.34:al)}
  for(i=shots.length-1;i>=0;i--){var sh=shots[i];if(moving){if(sh.wait>0){sh.wait-=dt;continue}sh.s+=520*dt;if(sh.s>=sh.a.L){heat=Math.min(1,heat+.3);shots.splice(i,1);continue}}if(sh.wait>0)continue;step(sh,sh.s,1);light(AP[0],AP[1],30,1)}
 }
 /* characters */
 var hh=heat;
 for(i=0;i<N;i++){
  var wx=cx[i],wy=cy[i],g=pG[i],P2=paths[pId[i]],u2=pS[i]/P2.L,X=ox+wx*sc,Y=oy+wy*sc,alpha=pA[i]*(P2.a0+(P2.a1-P2.a0)*u2),size=pSz[i],gly=pGl[i],add=0,r=pCol[i*3],gg=pCol[i*3+1],b=pCol[i*3+2],lit=pLit[i];
  var near=0;if(hov){var dx=wx-hx,dy=wy-hy,d2=dx*dx+dy*dy;if(d2<hr*hr){near=smooth(1.5-1.5*Math.sqrt(d2)/hr)}}
  if(moving&&!near){if((pNx[i]-=dt)<0){pGl[i]=gly=pickGlyph(Math.random);pNx[i]=lit>.3?.07+Math.random()*.05:.6+Math.random()*3.4}else if(lit>.42&&pNx[i]>.16)pNx[i]=Math.random()*.09}
  if(g===1){alpha*=1+.3*hh;add=.22*hh}
  alpha*=gm[g];if(narrow&&g>2)alpha=Math.min(1,alpha*1.18);
  if(lit>.01){var l=lit>1?1:lit;r+=(255-r)*l*.42;gg+=(255-gg)*l*.42;b+=(255-b)*l*.42;alpha+=(1-alpha)*l*.74*(g>2?Math.min(1,gm[g]):1);size*=1+.13*l;add=Math.max(add,l*.1);pLit[i]=lit*decay}
  if(near){var dg=DIG[(pOrd[i]+pId[i]*13)%DIG.length];gly=dg;alpha=alpha+(1-alpha)*near*.75;r+=(255-r)*near*.4;gg+=(255-gg)*near*.4;b+=(255-b)*near*.4;size*=1+.12*near;add=Math.max(add,near*.3)}
  if(forming){var e=ease((it-pDl[i])/pDu[i]),rx=Math.round(pRx[i]*W/24)*24+8,ry=(pRy[i]*1.5-.55)*H+pRv[i]*it,ta=alpha,ra0=(.06+.2*pRv[i]/260)*smooth(it/.3)*(ry>-20?1:0);
   X=rx+(X-rx)*e;Y=ry+(Y-ry)*e;alpha=ra0+(ta-ra0)*e;if(e<1){r+=(160-r)*(1-e);gg+=(200-gg)*(1-e);b+=(212-b)*(1-e)}size=12/sc+(size-12/sc)*e}
  var m2=maskAt(zx+(X-zx)*z,zy+(Y-zy)*z);
  emit(X,Y,size*gs,gly,r,gg,b,alpha*m2,add*m2)}
 /* atoms on top */
 for(i=0;i<AT.length;i+=6){var ax=AT[i],ay=AT[i+1],pr=AT[i+2],aa=AT[i+3],atom=AT[i+4],as=AT[i+5],c=PAIR[pr],g3=gm[3+pr];if(aa<=.01)continue;
  var dim=Math.min(1,g3*g3+.06),q;
  for(q=3;q>=1;q--){var bs=as-q*7.5;if(bs<0)continue;var bp=atomPos(atom,bs),bx=ox+bp[0]*sc,by=oy+SQ(bp[1])*sc;emit(bx,by,(13-q*2.2)*Math.max(sc,.62),DOT,c[0],c[1],c[2],aa*dim*(.5-q*.12)*maskAt(zx+(bx-zx)*z,zy+(by-zy)*z),.6)}
  var SX=ox+ax*sc,SY=oy+ay*sc,mm=maskAt(zx+(SX-zx)*z,zy+(SY-zy)*z);
  emit(SX,SY,35*Math.max(sc,.62),DOT,(c[0]*2+255)/3|0,(c[1]*2+255)/3|0,(c[2]*2+255)/3|0,aa*dim*mm,.55)}
 paint(z)}
function paint(z){
 if(gl){var pw=Math.round(W*dpr),ph=Math.round(H*dpr);if(cv.width!==pw||cv.height!==ph){cv.width=pw;cv.height=ph}
  gl.viewport(0,0,pw,ph);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform2f(U.res,W,H);gl.uniform2f(U.o,zx,zy);gl.uniform1f(U.z,z);gl.uniform1f(U.dpr,dpr);
  gl.bufferSubData(gl.ARRAY_BUFFER,0,U8.subarray(0,n*24));gl.drawArrays(gl.POINTS,0,n);return}
 if(!ctx2)return;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);var x=ctx2,i;x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,W,H);x.textAlign='center';x.textBaseline='middle';
 for(i=0;i<n;i++){var f=i*6,u=i*24+16,px=F32[f],py=F32[f+1],s=F32[f+2],g=F32[f+3],col='rgba('+U8[u]+','+U8[u+1]+','+U8[u+2]+','+U8[u+3]/255+')';
  if(g>=DOT){var rgb='rgba('+U8[u]+','+U8[u+1]+','+U8[u+2]+',',gr=x.createRadialGradient(px,py,0,px,py,s/2),al=U8[u+3]/255;gr.addColorStop(0,col);
   if(g===DOT){gr.addColorStop(.19,col);gr.addColorStop(.3,rgb+al*.4+')');gr.addColorStop(.5,rgb+al*.12+')')}else gr.addColorStop(.5,rgb+al*.3+')');
   gr.addColorStop(1,rgb+'0)');x.fillStyle=gr;x.fillRect(px-s/2,py-s/2,s,s)}
  else{x.fillStyle=col;x.font='600 '+(s/1.524).toFixed(1)+'px "Martian Mono",monospace';x.fillText(GL[g],px,py)}}}

/* ---- scroll: moving in while the next part arrives ---- */
var nextEl=el.nextElementSibling,asked=false,wrap=el.closest('.opening'),covered=!!wrap&&wrap.classList.contains('is-covered');
if(wrap&&window.MutationObserver)new MutationObserver(function(){var v=wrap.classList.contains('is-covered');if(v===covered)return;covered=v;if(!v){readScroll();draw()}}).observe(wrap,{attributes:true,attributeFilter:['class']});
function readScroll(){asked=false;var p=0;if(nextEl){p=clamp((innerHeight-nextEl.getBoundingClientRect().top)/innerHeight)}
 if(p===prog)return;prog=p;zoom=S.still?1:1+.3*p;
 box.style.transform=zoom===1?'':'scale('+zoom.toFixed(4)+')';box.style.opacity=clamp(1-p*2.2).toFixed(3);
 var o=clamp(1-(p-.62)/.32);copy.style.opacity=o<1?o.toFixed(3):'';copy.style.visibility=o<=0?'hidden':''}
addEventListener('scroll',function(){if(!asked){asked=true;requestAnimationFrame(readScroll)}},{passive:true});

/* ---- pointer ---- */
var nearL=null;
function local(e){var r=el.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]}
el.addEventListener('pointermove',function(e){if(e.pointerType==='touch')return;var p=local(e);ptr.on=true;ptr.x=p[0];ptr.y=p[1];var best=null,bd=170;LB.forEach(function(l){var d=Math.hypot(l.x-p[0],l.y-p[1]);if(d<bd){bd=d;best=l.li}});if(best!==nearL){if(nearL)nearL.classList.remove('near');nearL=best;if(best)best.classList.add('near')}});
el.addEventListener('pointerleave',function(){ptr.on=false;if(nearL){nearL.classList.remove('near');nearL=null}});
el.addEventListener('click',function(e){if(S.still||!formed||e.target.closest('a,button'))return;var p=local(e),z=zoom,wx=((p[0]-zx)/z+zx-ox)/sc,wy=((p[1]-zy)/z+zy-oy)/sc,best=null,bd=1e12;tips.forEach(function(t){var d=(t.x-wx)*(t.x-wx)+(SQ(t.y)-wy)*(SQ(t.y)-wy);if(d<bd){bd=d;best=t}});
 if(!best||shots.length>12)return;for(var k=0;k<3;k++)shots.push({a:best,b:best,s:0,v:520,j:(k-1)*3,wait:k*.11})});

/* ---- scene ---- */
function relayout(){if(!layout())return;var t0=performance.now();build();shots=[];gridAge=99;placeLabels();buildMask();prog=-1;readScroll();
 /* settle positions once so that the light grid and a still frame are ready */
 var q=S.still||!!ctx2;render(clock,0,q);regrid();if(q||formed)render(clock,0,q);stats.build=performance.now()-t0}
function setFormed(v){if(formed===v)return;formed=v;el.classList.toggle('formed',v)}
var ready=false,started=false,sizeKey='';
function start(){if(started)return;started=true;
 if(!initGL())ctx2=cv.getContext('2d');
 cv.addEventListener('webglcontextlost',function(e){e.preventDefault();gl=null});
 cv.addEventListener('webglcontextrestored',function(){tex=null;if(initGL()&&S.still)draw()})}
function go(){ready=true;upload();sizeKey='';resize()}
function resize(){if(!ready)return;var key=el.clientWidth+'x'+el.clientHeight;if(key===sizeKey)return;sizeKey=key;relayout();draw()}
function draw(){if(!ready||!N||covered)return;if(S.still||ctx2){intro=99;setFormed(true);if(S.still){zoom=1;box.style.transform=''}render(0,0,true)}else render(clock,0,false)}
S.scene(el,{
 init:function(){start();var f=document.fonts,done=function(){if(!ready)go()};
  if(f&&f.load){Promise.all([f.load('600 42px "Martian Mono"','0123456789'),f.load('500 14px Archivo'),f.load('600 60px "Bricolage Grotesque"')]).then(function(){if(ready){upload();sizeKey='';resize()}else done()},done);setTimeout(done,900)}else done()},
 resize:resize,draw:draw,
 tick:function(t,dt){if(!ready||!N||covered||ctx2)return;
  var t0=performance.now();if(intro<INTRO){intro+=dt;if(intro>2.3)setFormed(true)}else setFormed(true);
  render(t,dt,false);var ms=performance.now()-t0;if(intro>=INTRO){stats.n++;stats.sum+=ms;if(ms>stats.max)stats.max=ms}else{stats.intro=Math.max(stats.intro||0,ms)}}
});
S.onStill(function(v){zoom=v?1:1+.3*Math.max(0,prog);box.style.transform=zoom===1?'':'scale('+zoom+')';if(v){ptr.on=false;shots=[];pLit.fill(0);if(ready)draw()}else{intro=99}});

window.NET={
 focus:function(i){i=(i>=0&&i<5)?i:-1;var k;for(k=0;k<5;k++)gt[3+k]=i<0?1:k===i?1.3:.2;gt[1]=gt[2]=i<0?1:.8;
  labels.forEach(function(l){var p=l.dataset.pair;l.classList.toggle('dim',i>=0&&p!==undefined&&+p!==i)});if(S.still){gm=gt.slice();if(ready)draw()}},
 stats:function(){return{covered:covered,buildMs:+(stats.build||0).toFixed(1),it:+intro.toFixed(2),points:n,chars:N,rain:rain.length,atoms:atoms.length,frames:stats.n,avg:stats.n?+(stats.sum/stats.n).toFixed(2):0,max:+stats.max.toFixed(2),introMax:+(stats.intro||0).toFixed(2),webgl:!!gl,sc:+sc.toFixed(3),k:build.k}}
};
})();
