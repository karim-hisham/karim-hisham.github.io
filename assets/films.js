/* Six short films, twelve seconds each, drawn in code. Every draw is a pure function of time on a 1600 by 900 stage,
   so a film can play, pause and be scrubbed, and its last frame equals its first. */
(function(root){
'use strict';
var D=root.DATA,F=D.F,PI=Math.PI,TAU=PI*2,LEN=12;
var INK='#13253f',NUM='#f1f2ef',PAPER='#f8f8f6',T=['#e6bfa8','#afcdbd','#adc7e0','#c9c3e2','#ead7a6','#e4c2c9'],DK=['#a55a3f','#37725f','#335e8b','#625d9b','#86631c','#98506a'];
var FAM='Archivo,"Helvetica Neue",Arial,sans-serif';

/* ---- time ---- */
var clamp=function(x){return x<0?0:x>1?1:x},lerp=function(a,b,t){return a+(b-a)*t};
var P=function(t,a,d){return clamp((t-a)/d)};
var out=function(x){var y=1-x;return 1-y*y*y*y},io=function(x){return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2};
var E=function(t,a,d){return out(P(t,a,d))},I=function(t,a,d){return io(P(t,a,d))};
var rng=function(s){return function(){s=(s*48271)%2147483647;return s/2147483647}};

/* ---- shapes and type ---- */
function box(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function disc(c,x,y,r,col){if(r<=0)return;c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
function poly(c,pts,col){c.fillStyle=col;c.beginPath();for(var i=0;i<pts.length;i+=2)i?c.lineTo(pts[i],pts[i+1]):c.moveTo(pts[i],pts[i+1]);c.closePath();c.fill()}
function face(c,px,weight,width){c.font=(width||'expanded')+' '+(weight||900)+' '+px+'px '+FAM}
function text(c,s,x,y,px,col,o){o=o||{};face(c,px,o.w,o.st);c.fillStyle=col;c.textAlign=o.al||'left';c.textBaseline=o.base||'alphabetic';c.fillText(s,x,y)}
/* one value replaces another by rolling upwards inside a window */
function roll(c,a,b,p,x,y,px,col,o){if(p<=0)return text(c,a,x,y,px,col,o);if(p>=1)return text(c,b,x,y,px,col,o);
 c.save();c.beginPath();c.rect(x-px*3,y-px*.8,px*6,px*.84);c.clip();text(c,a,x,y-p*px,px,col,o);text(c,b,x,y+(1-p)*px,px,col,o);c.restore()}

/* the caption line: an ink strip that wipes in from the left and leaves to the right */
function captions(c,t,list,o,s,oy){
 for(var i=0;i<list.length;i++){var q=list[i],a=q[0],b=q[1];if(t<a||t>b+.3)continue;
  var px=Math.max(44,(o.capPx||0)/s);face(c,px,700,'semi-expanded');var w=c.measureText(q[2]).width;
  if(w>1420){px*=1420/w;face(c,px,700,'semi-expanded');w=c.measureText(q[2]).width}
  var h=px*1.55,x=64,y=(o.capBottom?(o.capBottom-oy)/s:874)-h,full=w+px*1.1,g=E(t,a,.45),l=I(t,b,.28);
  c.save();c.beginPath();c.rect(x+full*l,y,Math.max(0,full*(g-l)),h);c.clip();
  box(c,x,y,full,h,INK);text(c,q[2],x+px*.55,y+h*.53+(1-E(t,a+.06,.45))*h,px,PAPER,{w:700,st:'semi-expanded',base:'middle'});c.restore();
 }
}
function film(id,title,bg,poster,caps,scene,zoom){
 return{id:id,title:title,len:LEN,poster:poster,zoom:zoom,line:caps.map(function(q){return q[2]}).join('. ')+'.',
  draw:function(c,t,w,h,o){o=o||{};t=((t%LEN)+LEN)%LEN;
   var top=o.top||0,bot=o.bottom||0,ah=Math.max(40,h-top-bot),s=Math.min(w/1600,ah/900)*(o.zoom||1),ox=(w-1600*s)/2,oy=top+(ah-900*s)/2;
   c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;box(c,0,0,w,h,bg);
   c.setTransform(s,0,0,s,ox,oy);var V={x0:-ox/s,y0:-oy/s,x1:(w-ox)/s,y1:(h-oy)/s};
   c.save();scene(c,t,V);c.restore();
   if(o.cap!==false)captions(c,t,caps,o,s,oy);
   c.setTransform(1,0,0,1,0,0);
  }};
}

/* =============== 1. Noise =============== */
var FIG207=D.INV.filter(function(v){return v.c===D.HERO.c&&v.amt===18000})[0];
var AMT=F.k(D.HERO.amt),FIGS=[AMT,FIG207?F.k(FIG207.amt):'18.0',AMT,'8.14',null];
var SHX=[262,531,800,1069,1338],SHY=[420,520,392,530,436],SHA=[-.1,.07,-.035,.1,-.085],KIND=[0,1,0,2,1];
var PILE=[[-62,10,-.34],[44,-22,.27],[-8,8,.06],[58,34,-.2],[-36,-30,.42]];
var TANGLE=(function(){var r=rng(977),pairs=[[0,1],[1,3],[2,4],[0,2],[3,4],[1,4],[0,3]];return pairs.map(function(p,k){var m=[];for(var i=0;i<3;i++)m.push([r()*1300-650,r()*560-280,r()*TAU]);return{a:p[0],b:p[1],m:m,col:[INK,PAPER,DK[0],INK,PAPER,DK[0],INK][k]}})})();
function sheet(c,x,y,a,sc,kind,fig,old,rp){
 var w=240,h=326,fill=[INK,PAPER,DK[0]][kind],ink=[PAPER,INK,PAPER][kind],bar=[DK[0],T[0],T[0]][kind],k=54;
 c.save();c.translate(x,y);c.rotate(a);c.scale(sc,sc);
 var pts=[-w/2,-h/2,w/2-k,-h/2,w/2,-h/2+k,w/2,h/2,-w/2,h/2];
 c.strokeStyle=T[0];c.lineWidth=16;c.lineJoin='miter';poly(c,pts,fill);c.stroke();poly(c,pts,fill);
 poly(c,[w/2-k,-h/2,w/2-k,-h/2+k,w/2,-h/2+k],kind===1?T[0]:NUM);
 box(c,-w/2+24,-h/2+34,96,18,bar);
 var put=function(v,yy){if(v)text(c,v,0,yy,76,ink,{al:'center'});else box(c,-42,yy-36,84,20,ink)};
 if(rp===undefined||rp>=1)put(fig,6);else{c.save();c.beginPath();c.rect(-w/2,-62,w,86);c.clip();put(old,6-rp*92);put(fig,6+(1-rp)*92);c.restore()}
 box(c,-w/2+24,56,(w-48)*.8,14,bar);box(c,-w/2+24,87,(w-48)*.52,14,bar);box(c,-w/2+24,118,(w-48)*.66,14,bar);
 c.restore();
}
function noise(c,t,V){
 var pile=I(t,8.35,.55),fall=Math.pow(P(t,9.5,.62),2.2),shake=t>8.75&&t<9.55?Math.sin(P(t,8.75,.8)*PI):0;
 var cx=800,cy=450,i,lift=I(t,4.75,.55);
 /* the day counter, across the top */
 if(t>4.9&&t<10){var inn=E(t,4.95,.5),gone=I(t,9.3,.45),yy=-(1-inn)*420-gone*440;
  var day=t<6.15?'3':t<7.25?'9':String(D.CLOSEDAYS[0]),prev=t<6.15?'3':t<7.25?'3':'9',at=t<6.15?0:t<7.25?6.15:7.25;
  c.save();c.translate(0,yy);
  text(c,'Day',820,328,300,INK,{al:'right'});roll(c,prev,day,at?E(t,at,.4):1,890,328,300,NUM);c.restore()}
 /* the dot: the one clean signal, first and last */
 var dr=t<9.9?26:26+10*Math.sin(P(t,9.9,.5)*PI);
 if(t<1||t>9.85)disc(c,cx,cy,t>9.85?dr*E(t,9.9,.3):dr,INK);
 if(t>10.12&&t<11.1){var rp=E(t,10.12,.9),lw=18*(1-P(t,10.12,.9));if(lw>3){c.strokeStyle=INK;c.lineWidth=lw;c.beginPath();c.arc(cx,cy,30+330*rp,0,TAU);c.stroke()}}
 if(fall>=1)return;
 /* where each sheet is */
 var S=[];
 for(i=0;i<5;i++){
  var x,y,a,sc,m;
  if(i===2){if(t<.2)continue;var s0=E(t,.2,.55),mv=E(t,2.4,.6);x=lerp(lerp(V.x1+280,800,s0),SHX[2],mv);y=lerp(450,SHY[2],mv);a=lerp(lerp(.16,0,s0),SHA[2],mv);sc=lerp(1.5,1,mv)}
  else{var st=2.45+[0,1,0,2,3][i]*.13;if(t<st)continue;m=E(t,st,.55);x=lerp(800,SHX[i],m);y=lerp(450,SHY[i],m);a=SHA[i]*m;sc=lerp(1.3,1,m)}
  x=lerp(x,800+(x-800)*.93,lift);y+=150*lift;sc*=1-.15*lift;
  x+=Math.sin(t*1.7+i*2)*5*P(t,3.4,1);y+=Math.cos(t*1.3+i)*6*P(t,3.4,1);
  x=lerp(x,800+PILE[i][0],pile);y=lerp(y,560+PILE[i][1],pile);a=lerp(a,PILE[i][2],pile);sc=lerp(sc,1.06,pile);
  x+=Math.sin(t*61+i*3)*16*shake;y+=Math.cos(t*47+i*5)*11*shake;a+=Math.sin(t*53+i)*.05*shake;
  x=lerp(x,cx,fall);y=lerp(y,cy,fall);sc*=1-fall*.97;a+=fall*2.4*(i%2?1:-1);
  S[i]={x:x,y:y,a:a,sc:sc};
 }
 [0,1,3,4,2].forEach(function(i){var s=S[i];if(!s)return;var st=2.45+[0,1,0,2,3][i]*.13,landed=i===2?1:P(t,st+.55,.35);sheet(c,s.x,s.y,s.a,s.sc,KIND[i],landed>0?FIGS[i]:AMT,AMT,i===2||FIGS[i]===AMT?1:out(landed))});
 /* the lines that try to join them */
 if(t>4.9&&S[0]){var wild=.35+P(t,6,2)*.75;c.lineJoin=c.lineCap='round';
  TANGLE.forEach(function(L,k){var f=E(t,5+k*.34,.75);if(f<=0)return;var A=S[L.a],B=S[L.b],pts=[[A.x,A.y+110*A.sc]],j;
   for(j=0;j<3;j++){var m=L.m[j],mx=lerp(A.x,B.x,(j+1)/4)+(m[0]*.55+Math.sin(t*3.1+m[2])*46*wild)*wild,my=lerp(A.y,B.y,(j+1)/4)+40+(m[1]*.62+Math.cos(t*2.7+m[2])*40*wild)*wild;
    mx=lerp(mx,800,pile);my=lerp(my,560,pile);mx=lerp(mx,cx,fall);my=lerp(my,cy,fall);pts.push([mx,my])}
   pts.push([B.x,B.y+110*B.sc]);
   /* sample the curve so it can be drawn part of the way */
   var path=[],p0=pts[0];
   for(j=1;j<pts.length-1;j++){var p1=pts[j],p2=j<pts.length-2?[(p1[0]+pts[j+1][0])/2,(p1[1]+pts[j+1][1])/2]:pts[j+1];for(var u=0;u<=12;u++){var v=u/12,q=1-v;path.push([q*q*p0[0]+2*q*v*p1[0]+v*v*p2[0],q*q*p0[1]+2*q*v*p1[1]+v*v*p2[1]])}p0=p2}
   var n=Math.max(1,Math.round((path.length-1)*f));c.strokeStyle=L.col;c.lineWidth=10*(1-fall*.6);c.beginPath();c.moveTo(path[0][0],path[0][1]);for(j=1;j<=n;j++)c.lineTo(path[j][0],path[j][1]);c.stroke();
   disc(c,path[0][0],path[0][1],15*(1-fall),L.col);disc(c,path[n][0],path[n][1],15*(1-fall),L.col);
  });
 }
}

/* =============== 2. One order, six gates =============== */
var GATES=['Order','Deliver','Invoice','Remind','Receive','Match'],GX=[230,466,702,938,1174,1410],AT=[1,2.22,3.44,4.66,5.88,7.1],FLOOR=640,BARX=1810,PERIOD=2500;
var ST=D.story();
function doors(c,gx,op){
 for(var side=-1;side<=1;side+=2){var hx=gx+side*68,fx=hx-side*66*(1-.8*op),top=226,bot=FLOOR-5,sw=34*op;
  poly(c,[hx,top,fx,top-sw,fx,bot+sw,hx,bot],DK[1]);
  var kx=lerp(hx,fx,.82);box(c,kx-7*(1-op*.6),(top+bot)/2-8,14*(1-op*.6),34,PAPER)}
}
function gate(c,i,op){
 var gx=GX[i];box(c,gx-82,212,14,FLOOR-212,INK);box(c,gx+68,212,14,FLOOR-212,INK);box(c,gx-96,188,192,38,INK);
 text(c,GATES[i],gx,158,38,INK,{al:'center',w:800,st:'semi-expanded'});
}
function orderDot(c,x,y,t,rings){
 var turn=x/90,i;
 for(i=5;i>=0;i--){var q=rings?E(t,AT[i],.42):0;if(q<=0)continue;var r=(52+10*(i+1))*lerp(1.8,1,q),col=[INK,PAPER,DK[1],INK,PAPER,INK][i],a=turn+i*1.05;
  c.strokeStyle=col;c.lineWidth=7;c.beginPath();c.arc(x,y,r-1,a+.2,a+TAU-.2);c.stroke()}
 disc(c,x,y,56,INK);text(c,AMT,x,y+2,41,PAPER,{al:'center',base:'middle'});
}
function radius(t){var r=56;for(var i=0;i<6;i++)r+=10*E(t,AT[i],.42);return r}
function orderScene(c,t,V,ox,fresh){
 var i,tt=fresh?0:t;
 c.save();c.translate(ox,0);
 box(c,-400,FLOOR-5,2000,10,INK);
 var x=84;for(i=0;i<6;i++){var m=I(tt,AT[i]-.66,.66);x=lerp(x,GX[i],m)}
 x=lerp(x,1600,I(tt,7.95,.55));
 var ops=GX.map(function(_,i){return E(tt,AT[i]-.46,.46)});
 for(i=0;i<6;i++){gate(c,i,ops[i]);if(ops[i]>.97)doors(c,GX[i],ops[i])}
 var rad=radius(tt),y=FLOOR-5-rad-2,fall=P(tt,8.5,.5),rise=E(tt,9.15,1.15),barTop=lerp(V.y1+40,610,E(tt,8.05,.6))-300*rise;
 if(fall>0){x=lerp(1600,BARX,fall);y=lerp(y,barTop-rad-2,fall*fall)-Math.sin(fall*PI)*90}
 orderDot(c,x,y,tt,!fresh);
 for(i=0;i<6;i++)if(ops[i]<=.97)doors(c,GX[i],ops[i]);
 if(!fresh&&t>7.9){
  box(c,BARX-160,barTop,320,V.y1-barTop+40,DK[1]);box(c,BARX-182,barTop,364,16,INK);
  text(c,'Cash',BARX,barTop+104,56,PAPER,{al:'center',w:800});
  var v=Math.round(lerp(ST.cash[0],ST.cash[1],rise)/100)*100;text(c,F.k(v),BARX,barTop+194,80,PAPER,{al:'center'});
 }
 c.restore();
}
function gates(c,t,V){
 /* the step number, huge and pale, under the line */
 var step=0,i;for(i=0;i<6;i++)if(t>=AT[i]-.3)step=i+1;
 if(step&&t<10.5){var at=AT[step-1]-.3,p=E(t,at,.4),gone=I(t,8,.5);c.save();c.translate(0,gone*460);
  roll(c,step>1?String(step-1):'',String(step),p,1390,940,420,NUM,{al:'center'});c.restore()}
 var pan=-640*I(t,8,.9)-(PERIOD-640)*I(t,10.9,1.08);
 orderScene(c,t,V,pan,false);
 if(t>10.5)orderScene(c,t,V,pan+PERIOD,true);
}

/* =============== 3. One entry climbs =============== */
var AG=D.aging(),UNIT=D.HERO.amt,COUNT=AG.bucket.map(function(v){return Math.max(1,Math.round(v/UNIT))});
var ROWS=(function(){var open=D.open(),all=open.filter(function(o){return o.inv!==D.HERO}),pick=[],i,step=all.length/14;for(i=0;i<14;i++)pick.push(all[Math.floor(i*step+2)%all.length]);
 pick.splice(7,0,open.filter(function(o){return o.inv===D.HERO})[0]);
 return pick.map(function(o){return[o.no,'Customer '+o.c,F.day(o.date)+' '+D.date(o.date).y,F.k(o.bal),o.late?o.late+' days late':'Not yet due']})})();
var CELL=[[-854,260],[-586,290],[-288,230],[-50,100],[58,270]],HEAD=['Invoice','Customer','Issued','Open','Days late'];
var COLX=function(i){return-266+(i-2)*870},BASE=50;
var SQ=(function(){var out=[],k=0;COUNT.forEach(function(n,col){for(var j=0;j<n;j++){if(col===2&&j===2)continue;
  out.push({x:COLX(col)+(j%6)*108,y:BASE-100-Math.floor(j/6)*108,col:col,row:k%15,at:4.45+col*.06+(j/n)*.5});k++}});return out})();
var CAM=[[0,3.6,0,0],[1.05,3.6,0,0],[1.55,1.12,-263,0],[2.75,1.08,-263,0],[3.5,.49,-263,-54],[4.4,.47,-263,-54],[5.9,.292,489,-1000],[6.35,.288,489,-1010],[7.1,.228,485,-1195],[8.2,.224,485,-1195],[9.35,.05,485,-1195],[10.05,.046,485,-1195],[11.35,3.6,0,0],[12,3.6,0,0]];
function camera(t){
 var i=1;while(i<CAM.length-1&&t>CAM[i][0])i++;var a=CAM[i-1],b=CAM[i],u=io(P(t,a[0],b[0]-a[0]));
 var k=Math.exp(lerp(Math.log(a[1]),Math.log(b[1]),u)),f=a[1]===b[1]?u:(1/k-1/a[1])/(1/b[1]-1/a[1]);
 return{k:k,x:lerp(a[2],b[2],f),y:lerp(a[3],b[3],f)};
}
function miniPage(c,i,j,x,y,g){
 var W=5970,H=3510,h=Math.abs(i*7+j*13)%4,n;
 c.save();c.translate(x+W/2,y+H/2);c.scale(g,g);c.translate(-W/2,-H/2);
 box(c,0,0,W,H,(i+j)&1?PAPER:NUM);box(c,300,300,1800+h*300,190,INK);box(c,300,590,1200,100,DK[2]);
 if(h===0){for(n=0;n<9;n++){var bh=500+((n*37+i*11+j*5)%13+13)%13*140;box(c,450+n*580,3050-bh,360,bh,n%3?DK[2]:INK)}}
 else if(h===1){var a=-PI/2;[[.46,DK[2]],[.31,INK],[.23,T[2]]].forEach(function(s){c.strokeStyle=s[1];c.lineWidth=520;c.beginPath();c.arc(1700,2080,850,a,a+TAU*s[0]);c.stroke();a+=TAU*s[0]});for(n=0;n<4;n++)box(c,3300,1300+n*440,2200-n*330,190,n?DK[2]:INK)}
 else if(h===2){c.strokeStyle=DK[2];c.lineWidth=130;c.lineJoin='round';c.beginPath();for(n=0;n<10;n++){var yy=2800-n*150-((n*53+i*7+j*3)%7+7)%7*130;n?c.lineTo(450+n*560,yy):c.moveTo(450,yy)}c.stroke();box(c,400,3050,5200,60,INK)}
 else{for(n=0;n<8;n++){box(c,300,1000+n*290,5370,26,T[2]);box(c,360,1090+n*290,900,110,INK);box(c,2300,1090+n*290,700+((n*3+i)%4+4)%4*200,110,DK[2]);box(c,4600,1090+n*290,760,110,DK[2])}}
 c.restore();
}
function boardPage(c,x,y,g,t){
 var W=5970,H=3510,n;c.save();c.translate(x+W/2,y+H/2);c.scale(g,g);c.translate(-W/2,-H/2);
 box(c,0,0,W,H,PAPER);text(c,'Board page',340,800,640,INK);box(c,340,1000,5290,40,INK);
 var up=E(t,9,.7);
 for(n=0;n<3;n++){box(c,340+n*1830,1240,1630,560,n?NUM:T[2]);box(c,520+n*1830,1380,700,110,INK);box(c,520+n*1830,1580,(600+n*190)*up+250,130,DK[2])}
 for(n=0;n<9;n++){var bh=380+((n*5)%9)*110;if(n===8)bh=380+((n*5)%9)*110*up+420*up;box(c,460+n*580,3200-bh,360,bh,n===8?DK[0]:DK[2])}
 box(c,340,3200,5290,50,INK);
 var ring=P(t,9,.5);if(ring>0){c.strokeStyle=DK[0];c.lineWidth=110;c.globalAlpha=ring;c.strokeRect(-140,-140,W+280,H+280);c.globalAlpha=1}
 c.restore();
}
function climb(c,t,V){
 var cam=camera(t),k=cam.k,AX=800,AY=424,i,gone=I(t,10.15,.85),keep=1-gone;
 c.translate(AX,AY);c.scale(k,k);c.translate(-cam.x,-cam.y);
 var seen={x0:cam.x+(V.x0-AX)/k,x1:cam.x+(V.x1-AX)/k,y0:cam.y+(V.y0-AY)/k,y1:cam.y+(V.y1-AY)/k};
 c.save();c.scale(keep,keep);
 if(keep>0){
  /* other pages */
  if(t>8.3){var PW=6500,PH=4050;for(i=-3;i<=3;i++)for(var j=-3;j<=3;j++){if(!i&&!j)continue;var x=485-2985+i*PW,y=-2950+j*PH;if(x>seen.x1||x+5970<seen.x0||y>seen.y1||y+3510<seen.y0)continue;var g=E(t,8.35+(Math.abs(i)+Math.abs(j))*.09,.45)*(1-I(t,10.05,.5));if(g>0){if(i===1&&!j)boardPage(c,x,y,g,t);else miniPage(c,i,j,x,y,g)}}}
  /* this page */
  var pg=E(t,6.45,.55);
  if(pg>0){c.save();c.translate(485,-1195);c.scale(pg,pg);c.translate(-485,1195);box(c,-2500,-2950,5970,3510,PAPER);
   text(c,'Receivables aging',-2250,-2630,200,INK);text(c,'As at '+F.date(D.AS_AT),-2250,-2490,104,INK,{w:600,st:'semi-expanded'});
   text(c,'Total '+F.k(AG.total),3220,-2630,200,DK[2],{al:'right'});box(c,-2250,-2410,5470,16,INK);c.restore()}
 }
 /* the table, until its cells become squares */
 if(t>1.1&&t<5.6){
  for(i=0;i<15;i++){var dist=Math.abs(i-7),yy=(i-7)*108-50;
   var inRow=i===7?E(t,1.2,.4):E(t,2.85+dist*.065,.38);if(inRow<=0)continue;
   for(var q=0;q<5;q++){if(i===7&&q===3)continue;var cw=CELL[q][1],x0=CELL[q][0],col=q===3;
    var appear=i===7?E(t,1.3+Math.abs(q-3)*.08,.3):inRow,leave=I(t,4.4+dist*.035+(col?.28:0),.34),w=cw*appear*(1-leave);if(w<=1)continue;
    var xx=q<3?x0+cw-w:q>3?x0:x0+(cw-w)/2;box(c,xx,yy,w,100,i===7?PAPER:NUM);
    if(appear>.75&&leave<.2&&k*30>4.5){c.save();c.beginPath();c.rect(xx,yy,w,100);c.clip();text(c,ROWS[i][q],x0+cw/2,yy+53,31,INK,{al:'center',base:'middle',w:i===7?800:600,st:'semi-expanded'});c.restore()}}
  }
  var hd=E(t,3.35,.4)*(1-I(t,4.4,.35));
  if(hd>0)for(i=0;i<5;i++){var cw2=CELL[i][1]*hd;box(c,CELL[i][0],-8*108-50,cw2,100,INK);if(hd>.8&&k*30>4.5)text(c,HEAD[i],CELL[i][0]+CELL[i][1]/2,-8*108+3,i===3?27:31,PAPER,{al:'center',base:'middle',w:700,st:'semi-expanded'})}
 }
 /* the squares: each one stands for the amount of our entry */
 if(t>4.4){
  for(i=0;i<SQ.length;i++){var s=SQ[i];if(t<s.at)continue;var m=I(t,s.at,.85);
   var fx=-50,fy=(s.row-7)*108-50,x2=lerp(fx,s.x,m),y2=lerp(fy,s.y,m)-Math.sin(m*PI)*(s.col===2?60:240);
   box(c,x2,y2,100,100,s.col>3?INK:DK[2])}
 }
 if(t>5.7){
  var lb=I(t,5.7,.6);box(c,-2100,BASE+14,5180*lb,16,INK);
  for(i=0;i<6;i++){var up=E(t,5.9+i*.07,.5),topY=BASE-Math.ceil(COUNT[i]/6)*108;if(up<=0)continue;
   text(c,F.k(AG.bucket[i]),COLX(i)+320,topY-52+(1-up)*140,150,i>3?INK:DK[2],{al:'center'});
   text(c,D.BUCKET[i],COLX(i)+320,BASE+170+(1-up)*60,100,INK,{al:'center',w:700,st:'semi-expanded'})}
 }
 c.restore();
 /* our entry: the same clay square at every scale */
 var side=Math.max(100,16/k),pulse=P(t,8.9,.4)*(1-P(t,10.2,.4));
 if(pulse>0){var rr=(30+8*Math.sin(t*7))/k;c.strokeStyle=DK[0];c.lineWidth=5/k;c.beginPath();c.arc(0,0,rr*pulse,0,TAU);c.stroke()}
 box(c,-side/2,-side/2,side,side,DK[0]);
 if(side*k>30)text(c,AMT,0,3,34,PAPER,{al:'center',base:'middle'});
}

/* =============== 4. The reading is done =============== */
var RAIN=(function(){var r=rng(4243),out=[],ch=['0','1','2','3','4','5','6','7','8','9','.',',','%','(',')','+','=','Dr','Cr'],i;
 for(i=0;i<170;i++){out.push({x:(i%34)*56-110+r()*46,y:r()*1180,n:3+Math.floor(r()*4),line:r()<.55,len:28+r()*52,a:(r()-.5)*2.4,ch:ch[Math.floor(r()*ch.length)],col:r()<.55?INK:r()<.55?PAPER:DK[3],px:26+r()*22})}return out})();
var TRAY=[430,800,1170],TNAME=['Match','Draft','Check'];
function card(c,x,y,w,h){box(c,x-w/2,y-h/2,w,h,PAPER);box(c,x-w/2+14,y-h*.14,w*.42,h*.28,INK);box(c,x+w/2-14-w*.22,y-h*.14,w*.22,h*.28,DK[3])}
function reading(c,t,V){
 var off=V.y1+90,barY=lerp(off,392,I(t,.65,1.1));if(t>6.9)barY=lerp(392,104,I(t,6.95,.6));if(t>10.8)barY=lerp(104,off,I(t,10.85,1.05));
 var i;
 /* untidy above the bar */
 c.save();c.beginPath();c.rect(V.x0,V.y0,V.x1-V.x0,barY-V.y0);c.clip();c.lineCap='butt';
 var span=1180;
 RAIN.forEach(function(d){var y=(d.y+d.n*span/LEN*t)%span-120;
  if(d.line){var dx=Math.cos(d.a+PI/2)*d.len/2,dy=Math.sin(d.a+PI/2)*d.len/2;c.strokeStyle=d.col;c.lineWidth=8;c.beginPath();c.moveTo(d.x-dx,y-dy);c.lineTo(d.x+dx,y+dy);c.stroke()}
  else{c.font='600 '+d.px+'px "Martian Mono",monospace';c.textAlign='center';c.textBaseline='middle';c.fillStyle=d.col;c.fillText(d.ch,d.x,y)}});
 c.restore();
 /* tidy below it: three lanes */
 var lanes=E(t,1.5,.5)*(1-I(t,6.9,.35));
 if(lanes>0){c.strokeStyle=PAPER;c.lineWidth=5;c.setLineDash([16,18]);c.lineDashOffset=-((t*102)%34);
  TRAY.forEach(function(x){c.beginPath();c.moveTo(x,barY+24);c.lineTo(x,barY+24+(720-barY)*lanes);c.stroke()});c.setLineDash([])}
 var trayY=I(t,7.25,.55)*420+(1-E(t,1.15,.55))*420;
 var drawTray=function(x,front){if(!front){box(c,x-160,640+trayY,16,176,INK);box(c,x+144,640+trayY,16,176,INK);box(c,x-160,800+trayY,320,16,INK)}else{box(c,x-160,744+trayY,320,72,INK)}};
 TRAY.forEach(function(x){drawTray(x,false)});
 /* cards */
 var sheetIn=E(t,7,.6),ex=I(t,10.45,.65)*1500;
 if(sheetIn>0){var sw=560*sheetIn,sh=520*sheetIn;box(c,800-sw/2+ex,452-sh/2,sw,sh,PAPER);if(sheetIn>.6)box(c,594+ex,226,240*P(t,7.35,.3),26,INK)}
 for(i=0;i<14;i++){var st=1.95+i*.33;if(t<st)continue;var k=i%3,slot=Math.floor(i/3),go=E(t,st,.55);
  var x=TRAY[k],y=lerp(barY-4,722-slot*36,go),w=258,h=30;
  var m=I(t,7.05+i*.028,.6);
  if(m>0){x=lerp(x,800,m);y=lerp(y,292+i*27,m)-Math.sin(m*PI)*70;w=lerp(258,450,m);h=lerp(30,16,m)}
  if(m<=0){c.save();c.beginPath();c.rect(V.x0,barY+13,V.x1-V.x0,900);c.clip();card(c,x,y,w,h);c.restore()}
  else if(m<1)card(c,x,y,w,h);
  else{box(c,x-w/2+ex,y-h/2,w*(i%4===3?.62:.74),h,i%3?INK:DK[3]);box(c,x+w/2-92+ex,y-h/2,92,h,DK[3])}
 }
 TRAY.forEach(function(x,k){drawTray(x,true);text(c,TNAME[k],x,796+trayY,48,PAPER,{al:'center',w:800})});
 /* the bar that reads */
 box(c,V.x0,barY-13,V.x1-V.x0,26,INK);
 var hx=800+Math.sin(t*TAU/3)*620;box(c,hx-70,barY-13,140,26,DK[3]);box(c,hx-8,barY-24,16,48,PAPER);
 /* the hand comes down and stamps */
 if(t>8.6){var pop=E(t,8.62,.25),r=lerp(1.18,1,pop);
  c.save();c.translate(800+ex,470);c.rotate(-.15);c.scale(r,r);disc(c,0,0,196,PAPER);c.strokeStyle=DK[3];c.lineWidth=20;c.beginPath();c.arc(0,0,184,0,TAU);c.stroke();c.lineWidth=7;c.beginPath();c.arc(0,0,155,0,TAU);c.stroke();
  box(c,-238,-62,476,124,DK[3]);text(c,'Approved',0,5,72,PAPER,{al:'center',base:'middle'});c.restore()}
 if(t>7.9&&t<9.15){var down=Math.pow(P(t,7.95,.42),3),up=I(t,8.55,.55),y0=V.y0-240,yy=lerp(lerp(y0,470,down),y0,up),sq=Math.sin(P(t,8.36,.24)*PI);
  box(c,800-56,y0-600,112,yy-y0+600-100,INK);c.save();c.translate(800,yy);c.scale(1+.14*sq,1-.12*sq);disc(c,0,0,208,INK);disc(c,0,0,140,DK[3]);c.restore()}
}

/* =============== 5. Three clocks =============== */
var NR=34,NH=26,RR=170,RH=130;
var GEAR=[{name:'UAE',top:'E-invoicing',bot:'Corporate tax',apart:[290,440],joined:[540.2,630],dir:5*PI/6,speed:1.15,disc:INK,rim:PAPER,face:PAPER,tx:INK},
 {name:'KSA',top:'E-invoicing',bot:'VAT and zakat',apart:[800,440],joined:[800,180],dir:-PI/2,speed:-.7,disc:DK[4],rim:PAPER,face:PAPER,tx:INK},
 {name:'UK',top:'FRS 102',bot:'Controls',apart:[1310,440],joined:[1059.8,630],dir:PI/6,speed:2.05,disc:PAPER,rim:INK,face:INK,tx:PAPER}];
GEAR.forEach(function(g){var pit=TAU/NR,a=g.dir+PI-pit*(.5-NH*g.dir/TAU);a=a-Math.round(a/pit)*pit;g.mesh=a;
 g.a4=g.speed*4;g.lock=TAU*Math.round((g.a4+(g.speed>0?1.4:-1.4))/TAU)+a;
 var end=g.lock-NH/NR*.46*5.6;g.end=end;g.home=TAU*(g.speed>0?Math.floor(end/TAU):Math.ceil(end/TAU))});
function angle(g,t){
 if(t<4)return g.speed*t;
 if(t<5.2)return lerp(g.a4,g.lock,out(P(t,4,1.2)));
 if(t<10.8)return g.lock-NH/NR*.46*(t-5.2);
 return lerp(g.end,g.home,io(P(t,10.8,1.2)));
}
function cog(c,r,n,a,col){
 var p=TAU/n,i,j,Q=[[-.34,-11],[-.19,10],[.19,10],[.34,-11]];c.beginPath();
 for(i=0;i<n;i++){var m=a+i*p;for(j=0;j<4;j++){var aa=m+Q[j][0]*p,rr=r+Q[j][1];i||j?c.lineTo(Math.cos(aa)*rr,Math.sin(aa)*rr):c.moveTo(Math.cos(aa)*rr,Math.sin(aa)*rr)}}
 c.closePath();c.strokeStyle=T[4];c.lineWidth=10;c.lineJoin='miter';c.stroke();c.fillStyle=col;c.fill();
}
function arcText(c,s,r,mid,col,under){
 face(c,27,800,'semi-expanded');c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';
 var total=c.measureText(s).width,a=mid+(under?1:-1)*total/r/2,i;
 for(i=0;i<s.length;i++){var w=c.measureText(s[i]).width,m=a+(under?-1:1)*w/r/2;c.save();c.rotate(m);c.translate(r,0);c.rotate(under?-PI/2:PI/2);c.fillText(s[i],0,0);c.restore();a+=(under?-1:1)*w/r}
}
function clocks(c,t,V){
 var join=I(t,4,1.15)-I(t,10.8,1.1),shrink=lerp(1,.9,join),hub=E(t,4.35,.75)*(1-I(t,10.75,.55)),ha=t<5.2?0:.46*(Math.min(t,10.8)-5.2);
 var nudge=t>5.15&&t<5.5?Math.sin(P(t,5.15,.35)*PI)*.035:0;
 c.translate(800,456);c.scale(shrink+nudge,shrink+nudge);c.translate(-800,-456);
 if(hub>0){c.save();c.translate(800,480);c.scale(hub,hub);cog(c,RH,NH,ha,INK);disc(c,0,0,102,PAPER);
  var say=E(t,5.2,.4);if(say>0){c.scale(say,say);text(c,'One',0,-6,40,INK,{al:'center'});text(c,'ledger',0,38,40,INK,{al:'center'})}c.restore()}
 GEAR.forEach(function(g,i){
  var x=lerp(g.apart[0],g.joined[0],join),y=lerp(g.apart[1],g.joined[1],join),a=angle(g,t),j;
  c.save();c.translate(x,y);cog(c,RR,NR,a,g.disc);
  c.save();c.rotate(a);arcText(c,g.top,133,-PI/2,g.rim,false);arcText(c,g.bot,133,PI/2,g.rim,true);box(c,126,-7,14,14,g.rim);box(c,-140,-7,14,14,g.rim);c.restore();
  disc(c,0,0,104,g.face);
  for(j=0;j<12;j++){c.save();c.rotate(j*TAU/12);box(c,-3,-99,6,j%3?10:18,g.tx);c.restore()}
  /* the hand ticks, each clock at its own pace, then all three together */
  var beat=[.5,.75,.36][i],n,ticks=0;
  if(t<4){n=t/beat;ticks=Math.floor(n)+out(clamp((n%1)*3.2))}else if(t>=5.2&&t<10.8){n=(t-5.2)/.5;ticks=Math.floor(n)+out(clamp((n%1)*3.2))}
  c.save();c.rotate(ticks*TAU/12);poly(c,[-10,-56,0,-88,10,-56],g.tx);box(c,-4,-60,8,14,g.tx);c.restore();
  text(c,g.name,0,4,g.name.length>2?56:62,g.tx,{al:'center',base:'middle'});
  c.restore();
 });
 /* where the teeth meet */
 var hit=P(t,5.18,.55);
 if(hit>0&&hit<1)GEAR.forEach(function(g){var px=800+Math.cos(g.dir)*RH,py=480+Math.sin(g.dir)*RH;c.strokeStyle=INK;c.lineWidth=9*(1-hit)+3;
  for(var j=-1;j<=1;j+=2)for(var k=-1;k<=1;k++){var aa=g.dir+j*PI/2+k*.4,r0=30+70*out(hit),r1=r0+34*(1-hit);c.beginPath();c.moveTo(px+Math.cos(aa)*r0,py+Math.sin(aa)*r0);c.lineTo(px+Math.cos(aa)*r1,py+Math.sin(aa)*r1);c.stroke()}});
}

/* =============== 6. From plan to listing =============== */
var PAST=[200,470,300,500,390,432,480,455,580,388,700,430];
var CASES=[{n:'Best',y:170,col:DK[5],w:14},{n:'Base',y:318,col:INK,w:22},{n:'Worst',y:610,col:PAPER,w:14}];
var LAND=null,CASH=[.76,.64,.49,.32,.2,.27,.46,.7,.9],DOT=[200,470];
var SPOT=[[-110,300,-.5],[420,-260,.35],[900,1180,-.3],[1500,-240,.45],[1900,500,-.4]];
var CHART=[260,636,370,590,480,612,590,522,700,548,810,456,920,478,1030,372,1140,398,1250,286,1340,214];
/* part of a polyline, from one fraction of its length to another. Returns the far end */
function part(c,p,f0,f1,col,w){
 var n=p.length/2,len=[],all=0,i,a,b,u,v,d,at=0,end=null;if(f1<=f0)return null;
 for(i=1;i<n;i++){d=Math.hypot(p[2*i]-p[2*i-2],p[2*i+1]-p[2*i-1]);len.push(d);all+=d}
 a=f0*all;b=f1*all;c.strokeStyle=col;c.lineWidth=w;c.lineCap=c.lineJoin='round';c.beginPath();
 for(i=1;i<n;i++){d=len[i-1];if(at+d>=a&&at<=b&&d>0){u=clamp((a-at)/d);v=clamp((b-at)/d);
   var x0=p[2*i-2],y0=p[2*i-1],x1=p[2*i],y1=p[2*i+1];
   if(end===null)c.moveTo(lerp(x0,x1,u),lerp(y0,y1,u));end=[lerp(x0,x1,v),lerp(y0,y1,v)];c.lineTo(end[0],end[1])}at+=d}
 c.stroke();return end;
}
function curve(x0,y0,x1,y1){var out=[],i;for(i=0;i<=24;i++){var u=i/24,v=1-u;out.push(v*v*v*x0+3*v*v*u*(x0+(x1-x0)*.42)+3*v*u*u*(x0+(x1-x0)*.62)+u*u*u*x1,v*v*v*y0+3*v*v*u*y0+3*v*u*u*y1+u*u*u*y1)}return out}
/* the dot map of the new country, and the place where the pin lands */
function land(){
 if(LAND)return LAND;var M=root.MAPS,d=M?M.dots('ksa',660,590,23,6):[],best=null,bd=1e9;
 d=d.map(function(q){return[q[0]+780,q[1]+110]});
 d.forEach(function(q){var k=Math.hypot(q[0]-1190,q[1]-400);if(k<bd){bd=k;best=q}});
 return LAND={dots:d,pin:best||[1190,400]};
}
function plan(c,t){
 if(t>=3.9)return;
 var go=I(t,2.9,.75),gone=I(t,2.85,.45),past=I(t,.25,1.15),fan=I(t,1.35,1.05),fold=I(t,2.85,.5),pin=land().pin,i;
 /* the ground line of the plan, and today */
 var say=E(t,1.15,.4)*(1-fold);
 if(say>0){c.save();c.globalAlpha=say;box(c,200,690,1110,8,INK);box(c,696,668,8,52,INK);
  c.strokeStyle=INK;c.lineWidth=5;c.setLineDash([10,16]);c.beginPath();c.moveTo(700,120);c.lineTo(700,668);c.stroke();c.setLineDash([]);
  text(c,'Today',700,96,48,INK,{al:'center',w:800,st:'semi-expanded'});
  text(c,'Past years',200,756,44,INK,{w:700,st:'semi-expanded'});text(c,'Plan',1310,756,44,INK,{al:'right',w:700,st:'semi-expanded'});c.restore()}
 part(c,PAST,gone,past,INK,18);
 CASES.forEach(function(k,j){
  if(j===1&&go>0){var ex=lerp(1300,pin[0],go),ey=lerp(k.y,pin[1],go),sx=lerp(700,200,go),sy=lerp(430,250,go);part(c,curve(sx,sy,ex,ey),I(t,3.4,.5),1,INK,k.w)}
  else{var f=fan*(1-fold);part(c,curve(700,430,1300,k.y),0,f,k.col,k.w);if(f>.02){var q=curve(700,430,1300,k.y),m=Math.round(f*24)*2;disc(c,q[m],q[m+1],k.w*.9,k.col)}}
  var lb=E(t,2.0+j*.1,.35)*(1-fold);if(lb>0){c.save();c.globalAlpha=lb;text(c,k.n,1344,k.y+18,54,INK,{w:j===1?900:700,st:'semi-expanded'});c.restore()}
 });
 if(past>=1&&go<1)disc(c,700,430,26*(1-go),INK);
 if(past>0&&past<1){var e=part(c,PAST,0,past,INK,18);if(e)disc(c,e[0],e[1],22,INK)}
}
function country(c,t,V){
 if(t<3||t>6.35)return;var L=land(),pin=L.pin,i,off=-1750*I(t,5.75,.6);
 c.save();c.translate(off,0);
 L.dots.forEach(function(q){var k=E(t,3.05+Math.hypot(q[0]-pin[0],q[1]-pin[1])/900,.4);if(k>0)disc(c,q[0],q[1],7.4*k,INK)});
 /* the cash it takes: down first, then back */
 var head=E(t,3.9,.4);
 if(head>0){c.save();c.globalAlpha=head;text(c,'Cash',140,214,60,INK,{w:800,st:'semi-expanded'});c.restore();box(c,140,660,590*head,10,INK)}
 for(i=0;i<CASH.length;i++){var up=E(t,4.05+i*.12,.45),h=CASH[i]*390*up;if(h>0)box(c,140+i*66,660-h,48,h,i===4?DK[5]:i>4?PAPER:INK)}
 var drop=P(t,3.7,.42);
 if(drop>0){var y=lerp(V.y0-60,pin[1],drop*drop),sq=Math.sin(P(t,4.12,.28)*PI)*.14,hit=P(t,4.12,.6);
  if(hit>0&&hit<1){c.strokeStyle=DK[5];c.lineWidth=14*(1-hit);c.beginPath();c.ellipse(pin[0],pin[1],20+110*out(hit),8+44*out(hit),0,0,TAU);c.stroke()}
  c.save();c.translate(pin[0],y);c.scale(1+sq,1-sq);
  c.strokeStyle=T[5];c.lineWidth=14;c.lineJoin='round';c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-18,-34,-62,-62,-62,-108);c.arc(0,-108,62,PI,TAU);c.bezierCurveTo(62,-62,18,-34,0,0);c.closePath();c.stroke();c.fillStyle=DK[5];c.fill();
  disc(c,0,-108,24,PAPER);c.restore()}
 c.restore();
}
/* one page of the pack: the plan, the market, the cash, the numbers, the words */
function page(c,kind,w,h){
 var x=-w/2,y=-h/2,i;box(c,x,y,w,h,PAPER);box(c,x+24,y+26,w*.5,20,INK);box(c,x+24,y+58,w*.32,10,DK[5]);
 if(kind===0){[[DK[5],-86],[INK,-46],[T[5],36]].forEach(function(k){part(c,[x+26,20,x+88,6,w/2-28,k[1]+20],0,1,k[0],10)})}
 else if(kind===1){var L=land();L.dots.forEach(function(q,n){if(n%3===0)disc(c,(q[0]-1110)*.27,(q[1]-405)*.27+12,3.6,INK)});disc(c,(L.pin[0]-1110)*.27,(L.pin[1]-405)*.27+12,14,DK[5])}
 else if(kind===2){for(i=0;i<6;i++){var bh=CASH[i+2]*150;box(c,x+28+i*32,y+h-60-bh,22,bh,i===2?DK[5]:INK)}box(c,x+24,y+h-56,w-48,8,INK)}
 else if(kind===3){for(i=0;i<6;i++){box(c,x+24,y+104+i*30,w*.38,10,INK);box(c,w/2-24-w*.2,y+104+i*30,w*.2,10,DK[5])}box(c,x+24,y+h-42,w-48,8,INK)}
 else{for(i=0;i<7;i++)box(c,x+24,y+104+i*28,(w-48)*[1,.86,.94,.62,1,.9,.55][i],10,INK)}
}
function pack(c,t,V){
 if(t<5.9||t>9.5)return;var i,gather=I(t,7.35,.6),cover=I(t,7.95,.5),away=I(t,8.95,.5);
 c.save();c.translate(0,-1050*away);
 if(cover<1)for(i=0;i<5;i++){var m=E(t,6.0+i*.1,.75),s=SPOT[i];
  var x=lerp(s[0],220+i*290,m),y=lerp(s[1],400,m),a=lerp(s[2]*3,0,m),w=lerp(230,240,m);
  x=lerp(x,800+(i-2)*9,gather);y=lerp(y,400-(i-2)*9,gather);var sc=lerp(1,1.3,gather);
  c.save();c.translate(x,y);c.rotate(a);c.scale(sc,sc);box(c,-w/2+10,-160+12,w,320,DK[5]);page(c,i,w,320);c.restore()}
 if(cover>0){var cw=400*cover,X=600;
  box(c,X+26,174,400,470,DK[5]);box(c,X+13,162,400,470,PAPER);box(c,X,150,cw,470,INK);box(c,X,150,Math.min(cw,44),470,DK[5]);
  if(cover>.98){var k=E(t,8.4,.4);c.save();c.globalAlpha=k;text(c,'Investor',X+88,282,58,PAPER,{w:800,st:'semi-expanded'});text(c,'pack',X+88,352,58,PAPER,{w:800,st:'semi-expanded'});
   part(c,[X+88,540,X+150,512,X+205,526,X+270,468,X+352,420],0,E(t,8.45,.5),T[5],14);box(c,X+88,564,264,8,PAPER);c.restore()}
 }
 c.restore();
}
function listing(c,t){
 if(t<9)return;var i,turn=I(t,10,.55),end=I(t,11.45,.5);
 /* four points of the list, ticked; then the list stands up as the axis of the chart */
 for(i=0;i<4;i++){var inn=E(t,9.05+i*.07,.4);if(inn<=0)continue;
  var y=190+i*140,bx=lerp(470,260,turn),size=lerp(76,30,turn)*(1-end),by=y+(1-inn)*500;
  by=lerp(by,196+i*128,turn);
  var bw=(560-i%2*110)*(1-turn);if(bw>1){box(c,586,by-26,bw,22,INK);box(c,586,by+14,bw*.6,14,PAPER)}
  if(size>1){box(c,bx-size/2,by-size/2,size,size,PAPER);var tk=E(t,9.35+i*.14,.25);
   if(tk>0&&turn<.6)part(c,[bx-26,by+2,bx-7,by+21,bx+30,by-22],0,tk*(1-turn/.6),DK[5],15)}
 }
 var ax=E(t,10.15,.45)*(1-end);
 if(ax>0){part(c,[260,140,260,700],1-ax,1,INK,14);part(c,[260,700,1360,700],0,ax,INK,14)}
 var f=I(t,10.4,.95);
 /* volumes under the price line */
 for(i=0;i<11;i++){var v=E(t,10.4+i*.08,.3)*(1-end),vh=(30+((i*7)%11)*9)*v;if(vh>1)box(c,CHART[2*i]-(i?26:-18),690-vh,44,vh,PAPER)}
 if(f>0&&end<1){var e=part(c,CHART,0,f*(1-end),DK[5],18);if(e&&end<=0)disc(c,e[0],e[1],26,INK)}

}
function toListing(c,t,V){
 plan(c,t);country(c,t,V);pack(c,t,V);listing(c,t);
 /* the point it all starts from, and comes back to */
 var start=t<.55?1-P(t,.3,.25):0,back=I(t,11.45,.55);
 if(start>0)disc(c,DOT[0],DOT[1],26*start,INK);
 if(back>0){var e=[lerp(1340,DOT[0],back),lerp(214,DOT[1],back)];disc(c,e[0],e[1],26,INK)}
}

root.FILMS=[
 film('noise','From five files to one answer',T[0],7.95,[[.4,2.45,'A manager asks for one number'],[2.7,5,'Five files give five answers'],[7.2,9.5,'In January the report took '+D.CLOSEDAYS[0]+' days'],[9.9,11.7,'Connected systems give one answer']],noise,1.1),
 film('gates','One order, from sale to cash',T[1],4.95,GATES.map(function(n,i){return[AT[i]-.38,AT[i]+.6,n]}).concat([[8.6,11,'The cash is in the bank and matched']]),gates,1.02),
 film('climb','One entry updates every report',T[2],6.35,[[.1,1.5,'One entry is posted'],[1.65,3.2,'It joins the customer’s account'],[3.35,4.9,'The aging table updates'],[5.05,6.9,'Each square in the chart is '+AMT],[7.05,8.6,'The report page updates'],[8.75,10.2,'The board page updates'],[10.35,11.7,'Every total leads back to the entry']],climb,1.08),
 film('reading','AI prepares, your team approves',T[3],9.45,[[.3,2,'Invoices, receipts and messages arrive'],[2.2,4.5,'AI reads and sorts them'],[4.75,7.05,'It matches, drafts and checks'],[8.6,10.8,'A person approves each entry']],reading,1.16),
 film('clocks','Three countries, one calendar',T[4],8.2,[[.3,2.1,'The UAE, Saudi Arabia and the UK'],[2.35,4.4,'Each has its own filing dates'],[5.1,7.35,'We plan them in one calendar'],[7.65,10.7,'One ledger supports every return']],clocks,1.14),
 film('listing','From plan to listing',T[5],2.7,[[.4,2.8,'A business plan with three cases'],[3.15,5.8,'A new country, with the cash it needs'],[6.2,8.8,'A pack for investors and banks'],[9.2,11.4,'Reporting ready for a listing']],toListing,1.08)
];
})(typeof window!=='undefined'?window:globalThis);
