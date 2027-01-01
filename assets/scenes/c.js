/* Scenes of part c: 10 finance AI, 11 audit and tax, 12 strategy, 13 bundles, 15 roadmap.
   R: pictures drawn by node and again by the browser. loops: what moves, and the finished still picture. */
(function(){
'use strict';
var X={R:{},loops:{}};
var TAU=Math.PI*2;
var clamp=function(x,a,b){return x<a?a:x>b?b:x},lerp=function(a,b,t){return a+(b-a)*t},io=function(t){return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2};
var r1=function(x){return Math.round(x*10)/10};
function rng(a){return function(){a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
var $=function(s,e){return e.querySelector(s)},$$=function(s,e){return[].slice.call(e.querySelectorAll(s))};
/* a canvas in stage units: sharp at the size it is shown */
function sized(cv,w,h,api){if(!cv||!cv.getContext||!cv.clientWidth)return null;
 var dpr=Math.min(1.5,window.devicePixelRatio||1),k=api.flow()?cv.clientWidth/w:api.scale(),pw=Math.round(w*dpr*k),ph=Math.round(h*dpr*k);
 if(pw<1)return null;if(cv.width!==pw||cv.height!==ph){cv.width=pw;cv.height=ph}
 var x=cv.getContext('2d');x.setTransform(pw/w,0,0,ph/h,0,0);x.clearRect(0,0,w,h);return x}
function glow(rgb){var s=document.createElement('canvas');s.width=s.height=64;var g=s.getContext('2d'),gr=g.createRadialGradient(32,32,0,32,32,32);
 gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.14,'rgba('+rgb+',1)');gr.addColorStop(.34,'rgba('+rgb+',.32)');gr.addColorStop(1,'rgba('+rgb+',0)');g.fillStyle=gr;g.fillRect(0,0,64,64);return s}

/* ================= 15 the roadmap: one thick thread, like the cord of the network ================= */
var STOPX=[140,380,620,860,1100,1340];
var roadY=function(x){var t=(x-140)/1200;return 546-170*t-14*Math.sin(TAU*t)};
X.R.roadY=roadY;X.R.roadX=STOPX;
var CH='0123456789012345678901234567890123456789+-=%.,()';
X.R.roadcord=function(){
 var rnd=rng(2027),o='<svg class="rd-svg" viewBox="0 0 1600 900" aria-hidden="true">',x,k,i;
 var line=function(a,b,off){var d='';for(var q=a;q<b;q+=12)d+=(d?'L':'M')+q+' '+r1(roadY(q)+(off?off(q):0));return d+'L'+b+' '+r1(roadY(b)+(off?off(b):0))};
 /* the body of the cord: brighter for the phase that is live */
 var LIT=380;
 o+='<path class="core" d="'+line(-40,1640)+'"/><path class="core lit" d="'+line(-40,LIT)+'"/>';
 /* the characters that make it */
 var groups={},put=function(cls,gx,gy,ch){var g=groups[cls]||(groups[cls]={x:[],y:[],t:''});g.x.push(Math.round(gx));g.y.push(Math.round(gy));g.t+=ch};
 for(k=0;k<6;k++){var ph=k/6*TAU;for(x=-40+k*1.7;x<1636;x+=10.5){var a=x/52+ph,v=15*Math.sin(a),depth=(Math.cos(a)+1)/2,lv=depth>.7?3:depth>.35?2:1;
   put((x<LIT?'a':'b')+lv,x+rnd()*3,roadY(x)+v+5+(rnd()-.5)*4,CH[(rnd()*CH.length)|0])}}
 for(i=0;i<300;i++){x=-40+rnd()*1660;var off=(rnd()-.5)*(rnd()<.8?78:150);put((x<LIT?'a':'b')+'0',x,roadY(x)+off,CH[(rnd()*CH.length)|0])}
 ['b0','b1','b2','b3','a0','a1','a2','a3'].forEach(function(c){var g=groups[c];if(g)o+='<text class="gl '+c+'" x="'+g.x.join(' ')+'" y="'+g.y.join(' ')+'">'+g.t+'</text>'});
 /* the white strand wound round it */
 [0,Math.PI].forEach(function(p){var f=function(q){return 27*Math.sin(q/44+p)};o+='<path class="strand2" d="'+line(-40,1640,f)+'"/><path class="strand2 lit" d="'+line(-40,LIT,f)+'"/>'});
 /* a relay ring at each stop */
 STOPX.forEach(function(sx,j){var y=r1(roadY(sx));o+='<g class="node n'+(j+1)+'"><ellipse cx="'+sx+'" cy="'+y+'" rx="11" ry="34"/><circle cx="'+sx+'" cy="'+y+'" r="13"/></g>'});
 /* the gate after each phase that has a check */
 [2,3,4,5].forEach(function(n){var gx=(STOPX[n-1]+STOPX[n])/2,y=r1(roadY(gx));o+='<g class="gate" transform="translate('+gx+' '+y+')"><circle r="14"/><path d="M-6 0l4 4 8-9"/></g>'});
 return o+'</svg>'};
X.loops.road=function(slide,api){
 var cv=$('canvas',slide),nodes=$$('.node',slide),stops=$$('.rd-stops>li',slide),sp=null,parts=null;
 var from=STOPX[0],to=STOPX[4],L=to-from,N=7,SPEED=150,rnd=rng(9);
 function make(){if(sp)return;sp={w:glow('196,232,224'),g:glow('236,214,160')};parts=[];for(var i=0;i<N;i++)parts.push({at:i/N,off:(rnd()-.5)*22,ph:rnd()*TAU})}
 function draw(t,still){
  if(api.flow())return;var x=sized(cv,1600,900,api);if(!x)return;make();
  var heat=[0,0,0,0,0,0],i,j;
  x.globalCompositeOperation='lighter';
  var grow=still?1:clamp((t-.5)/1.4,0,1);
  for(i=0;i<N;i++){var p=parts[i],s=((p.at*L+t*SPEED)%L+L)%L,al=Math.min(1,s/50,(L-s)/30)*grow;
   for(j=0;j<9;j++){var q=s-j*11;if(q<0)break;var px=from+q,py=roadY(px)+p.off*Math.cos(q/70+p.ph);
    x.globalAlpha=al*(1-j/9)*(j?0.55:1);var d=j?16-j:34;x.drawImage(i%3?sp.w:sp.g,px-d/2,py-d/2,d,d)}
   for(j=1;j<5;j++){var dx=from+s-STOPX[j];if(dx>=0&&dx<120)heat[j]=Math.max(heat[j],(1-dx/120)*al+(j===4?(1-dx/120)*.5:0))}
   /* the arrival at the first client */
   if(L-s<1)heat[4]=1}
  for(i=0;i<N;i++){var since=((parts[i].at*L+t*SPEED)%L+L)%L/SPEED;if(since<.9&&t*SPEED>L-parts[i].at*L){var u=since/.9,ny=roadY(to);x.globalAlpha=(1-u)*.8*grow;x.strokeStyle='#ecd6a0';x.lineWidth=2.500*(1-u)+.5;x.beginPath();x.ellipse(to,ny,14+u*34,34+u*22,0,0,TAU);x.stroke();heat[4]=Math.max(heat[4],1-u)}}
  /* a pulse runs along the white strand */
  var head=still?520:((t*210)%1500)-40;
  for(i=0;i<2;i++)for(j=0;j<22;j++){var hx=head-j*9;if(hx<-40||hx>1620)continue;var hy=roadY(hx)+27*Math.sin(hx/44+i*Math.PI);x.globalAlpha=(1-j/22)*.8*grow*(hx>1100?.45:1);x.drawImage(sp.w,hx-6,hy-6,12,12)}
  for(j=1;j<5;j++)if(heat[j]>.02){x.globalAlpha=Math.min(1,heat[j])*.85;var ry=roadY(STOPX[j]);x.drawImage(sp.g,STOPX[j]-38,ry-38,76,76)}
  /* the live phase breathes */
  x.globalAlpha=(still?.5:.38+.22*Math.sin(t*1.7))*grow;x.drawImage(sp.g,from-80,roadY(from)-80,160,160);
  x.globalAlpha=1;x.globalCompositeOperation='source-over'}
 return{frame:function(t){draw(t,false)},rest:function(){draw(4.2,true)}}};

/* ================= 10 finance AI ================= */
/* the white tiled room of the site: one vanishing point, back wall, floor and two side walls */
X.R.airoom=function(){
 var W=1600,H=900,cx=W/2,hz=H*.52,yb=H*.80,xl=W*.07,xr=W*.93,n=12,t=(xr-xl)/n,d='',i,k,y,x;
 var line=function(a,b,c,e){d+='M'+r1(a)+' '+r1(b)+'L'+r1(c)+' '+r1(e)};
 for(i=0;i<=n;i++){x=xl+i*t;line(x,0,x,yb);var m=(H-hz)/(yb-hz);line(x,yb,cx+(x-cx)*m,H)}
 for(y=yb;y>0;y-=t)line(xl,y,xr,y);
 for(k=1;k<8;k++){var s=8.5/(8.5-k);y=hz+(yb-hz)*s;var a=cx+(xl-cx)*s,b=cx+(xr-cx)*s;if(y<H+2||a>0)line(Math.max(0,a),y,Math.min(W,b),y);if(a>0){line(a,0,a,y);line(b,0,b,y)}}
 for(y=yb;y>-H;y-=t){var sx=cx/(cx-xl),yy=hz+(y-hz)*sx;line(xl,y,0,yy);line(xr,y,W,yy)}
 return'<svg class="ai-room" viewBox="0 0 1600 900" preserveAspectRatio="none" aria-hidden="true"><path class="fl" d="M'+xl+' '+yb+'H'+xr+'L'+W+' '+r1(hz+(yb-hz)*cx/(cx-xl))+'V900H0V'+r1(hz+(yb-hz)*cx/(cx-xl))+'z"/><path class="ln" d="'+d+'"/></svg>'};
/* centre x, centre y, size and turn: among the giant words, then out at the edges */
var OBJ={
 note:  [[795,215,270,-8],[1452,122,140,8]],
 knot:  [[1352,322,350,-8],[1496,872,270,22]],
 hammer:[[300,418,330,37],[6,890,188,14]],
 check: [[1012,592,176,-10],[44,440,88,8]],
 clip:  [[1372,606,180,-6],[1524,468,108,-30]]};
X.loops.aiwork=function(slide,api){
 var lines=$$('.ai-type .l',slide),objs=$$('.ai-obj',slide).map(function(el,i){var name=el.getAttribute('data-o');return{el:el,name:name,i:i,cv:$('canvas',el),img:null,key:''}});
 var rows=$$('.ai-tbl tbody tr',slide),last=null,at=null,turn=-1,ok=false;
 function one(){/* where the four lines stand when they have become one line */
  if(api.flow()||!lines.length||!lines[0].offsetWidth)return;
  var s=.27,gap=15,x=96,w=lines.map(function(l){return l.offsetWidth});
  lines.forEach(function(l,i){l.style.setProperty('--tx',r1(x-l.offsetLeft)+'px');l.style.setProperty('--ty',r1(96-l.offsetTop)+'px');l.style.setProperty('--s',s);x+=w[i]*s+gap})}
 function load(){objs.forEach(function(o){if(!o.cv||o.img)return;var im=new Image();im.decoding='async';im.onload=function(){o.key=''};im.src=o.el.getAttribute('data-sheet');o.img=im})}
 function sprite(o,frame){var im=o.img;if(!im||!im.complete||!im.naturalWidth)return;
  var f=((frame%24)+24)%24,a=Math.floor(f),m=Math.round(io(clamp((f-a-.3)/.4,0,1))*6)/6,key=a+':'+m;
  if(key===o.key)return;o.key=key;o.el.classList.add('spin');var g=o.cv.getContext('2d'),b=(a+1)%24,s=320;
  g.globalCompositeOperation='source-over';g.clearRect(0,0,s,s);g.globalAlpha=1-m;g.drawImage(im,(a%6)*s,Math.floor(a/6)*s,s,s,0,0,s,s);
  if(m>0){g.globalCompositeOperation='lighter';g.globalAlpha=m;g.drawImage(im,(b%6)*s,Math.floor(b/6)*s,s,s,0,0,s,s)}g.globalAlpha=1}
 function place(p,t,still){
  if(api.flow())return;
  objs.forEach(function(o){var A=OBJ[o.name][0],B=OBJ[o.name][1],k=o.i*1.7,amp=still?0:lerp(1,.35,p),
    x=lerp(A[0],B[0],p)+Math.sin(t*.31+k)*26*amp,y=lerp(A[1],B[1],p)+Math.sin(t*.47+k*2.1)*22*amp-Math.sin(p*Math.PI)*60*(o.i%2?1:-1),
    size=lerp(A[2],B[2],p),rot=lerp(A[3],B[3],p)+(still?0:Math.sin(t*.37+k)*6);
   o.el.style.transform='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,0) rotate('+rot.toFixed(2)+'deg) scale('+(size/400).toFixed(4)+') translate(-200px,-200px)';
   if(o.cv){if(still){o.el.classList.remove('spin');o.key=''}else sprite(o,(o.name==='note'?t*3.4:t*4.2)+p*16)}})}
 /* step two: one workflow after another, the draft travels to the person who approves it */
 function cycle(t){var k=Math.floor(t/2.4)%rows.length,done=(t/2.4)%1>.42;
  if(k===turn&&done===ok)return;turn=k;ok=done;rows.forEach(function(r,i){r.classList.toggle('turn',i===k);r.classList.toggle('ok',i===k&&done)})}
 function calm(){turn=-1;rows.forEach(function(r){r.classList.remove('turn','ok')})}
 one();
 return{
  frame:function(t){var k=api.step();
   if(t===0){at=null;last=k;one();load();calm()}
   else if(k!==last){at=t;last=k;calm()}
   var u=at===null?1:io(clamp((t-at)/1.15,0,1)),p=k===2?u:1-u;
   place(p,t,false);
   var since=at===null?t-2:t-at-2.2;if(k===2&&since>0)cycle(since)},
  rest:function(){one();calm();last=api.step();at=null;place(last===2?1:0,0,true)}}};

/* ================= 11 three countries and 13 bundles: one panel after another has its turn ================= */
function turns(sel,every,wait){return function(slide){var els=$$(sel,slide),cur=-2;
 function set(k){if(k===cur)return;cur=k;els.forEach(function(e,i){e.classList.toggle('hot',i===k)})}
 return{frame:function(t){set(t<wait?-1:Math.floor((t-wait)/every)%els.length)},rest:function(){cur=-2;set(-1)}}}}
X.loops.markets3=function(slide){var a=turns('.tr-p',3.2,2.4)(slide),s=turns('.tr-steps li',1.1,2.6)(slide);
 return{frame:function(t){a.frame(t);s.frame(t)},rest:function(){a.rest();s.rest()}}};
X.loops.bundles4=turns('.bd-p',3,2.6);

/* ================= 12 strategy: the four areas and the part of the print that each one lights ================= */
X.loops.plan6=function(slide){var q=$$('.pl-q',slide),cur=-2;
 function set(k){if(k===cur)return;cur=k;q.forEach(function(e){e.classList.toggle('hot',+e.getAttribute('data-q')===k)})}
 /* each word lights its part of the globe: the riyal at its centre, the pound and the dirham on both sides, the lines and the bridge, everything.
    The others step back but stay easy to read */
 var LIT=[[1,.8,.8,.8],[.8,1,1,.8],[.8,.8,.8,1],[1,1,1,1]],cv=slide.querySelector('canvas.pr'),was=0;
 return{frame:function(t){set(t<1.6?-1:Math.floor((t-1.6)/2.8)%4);var p=cv&&cv._print,to=LIT[cur]||LIT[3],k=Math.min(1,Math.max(0,t-was)*4);was=t;if(p)for(var i=0;i<4;i++)p.lit[i]+=(to[i]-p.lit[i])*k},rest:function(){cur=-2;set(-1);var p=cv&&cv._print;if(p)p.lit=[1,1,1,1]}}};

/* the three cases to 2029, drawn large: the same rule as the site */
function cases(D){var p=D.pl('actual',0,11),m=p.margin,mk=function(g,dm,c){var o=[p.result];for(var n=1;n<=3;n++)o.push(p.revenue*Math.pow(1+g,n)*(m+dm)-p.opex*Math.pow(1+c,n));return o};
 return{base:mk(.08,0,.05),best:mk(.14,.015,.06),worst:mk(-.03,-.015,.03)}}
X.R.plancases=function(e){var D=e.D,k=D.F.k,q=cases(D),fl=e.flow,yr=[2026,2027,2028,2029];
 var w=fl?350:706,h=fl?340:340,ml=fl?42:60,mr=fl?64:90,mt=fl?20:22,mb=fl?32:36,max=6e6,pad=fl?36:52;
 var X_=function(i){return r1(ml+pad+i*(w-ml-mr-pad)/3)},Y=function(v){return r1(mt+(max-v)/max*(h-mt-mb))};
 var line=function(a){return'M'+a.map(function(v,i){return X_(i)+' '+Y(v)}).join('L')};
 var o='<svg class="pl-chart" viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" role="img" aria-label="Operating result '+k(q.base[0])+' in 2026. In 2029: best '+k(q.best[3])+', base '+k(q.base[3])+', worst '+k(q.worst[3])+'.">';
 [0,2e6,4e6,6e6].forEach(function(v){o+='<path class="gl" d="M'+ml+' '+Y(v)+'H'+(w-(fl?6:16))+'"/><text class="ax" x="'+(ml-8)+'" y="'+(Y(v)+6)+'" text-anchor="end">'+D.F.k(v,0)+'</text>'});
 o+='<path class="band fd" style="--d:1.5s" d="'+line(q.best)+'L'+q.worst.map(function(v,i){return[X_(i),Y(v)]}).reverse().map(function(a){return a.join(' ')}).join('L')+'Z"/>';
 var bw=fl?28:58;o+='<rect class="actual gy" style="--d:.4s" x="'+r1(+X_(0)-bw/2)+'" y="'+Y(q.base[0])+'" width="'+bw+'" height="'+r1(Y(0)-Y(q.base[0]))+'"/>';
 yr.forEach(function(t,i){o+='<text class="ax yr" x="'+X_(i)+'" y="'+(h-8)+'" text-anchor="middle">'+t+'</text>'});
 [['worst',1],['base',.85],['best',.7]].forEach(function(c){var a=q[c[0]];o+='<path class="ln '+c[0]+' dr" pathLength="1" style="--d:'+c[1]+'s" d="'+line(a)+'"/>';
  a.forEach(function(v,i){if(!i)return;o+='<circle class="pt '+c[0]+' fd" style="--d:'+(c[1]+.22*i).toFixed(2)+'s" cx="'+X_(i)+'" cy="'+Y(v)+'" r="'+(i===3?(fl?5:8):(fl?3.5:5.5))+'"/>';
   if(!fl||i===3){var dy=c[0]==='worst'?30:-14,dx=0,an='middle';if(i===3){an='start';dx=fl?8:15;dy=fl?6:8}
    o+='<text class="dl '+c[0]+(i===3?' end':'')+' fd" style="--d:'+(c[1]+.22*i+.1).toFixed(2)+'s" x="'+r1(+X_(i)+dx)+'" y="'+r1(+Y(v)+dy)+'" text-anchor="'+an+'">'+k(v)+'</text>'}})});
 o+='<text class="dl big fd" style="--d:.6s" x="'+r1(+X_(0)+(fl?14:0))+'" y="'+r1(Y(q.base[0])-(fl?24:34))+'" text-anchor="'+(fl?'end':'middle')+'">'+k(q.base[0])+'</text>';
 return o+'</svg>'};

if(typeof module!=='undefined'&&module.exports)module.exports=X;else(window.SCENES=window.SCENES||[]).push(X);
})();
