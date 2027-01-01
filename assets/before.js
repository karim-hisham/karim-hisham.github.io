/* Chapter 1: one isometric office, six characters to poke, and the change from Before to Connected */
(function(){
'use strict';
var S=window.SITE,D=window.DATA,d=document,sec=d.getElementById('before');
if(!S||!D||!sec)return;
var svg=S.$('.x-before-room',sec),stage=S.$('.x-before-stage',sec),hits=S.$('.x-before-hits',sec),chipBox=S.$('.x-before-chips',sec),
 bubble=S.$('.x-before-bubble',sec),live=S.$('.x-before-live',sec);
var NS='http://www.w3.org/2000/svg',INK='#0e1c31',EDGE='#2f4f78',clamp=S.clamp,io=S.io,lerp=S.lerp;

/* ---------- small helpers ---------- */
function el(tag,at,par){var e=d.createElementNS(NS,tag);for(var k in at)e.setAttribute(k,at[k]);if(par)par.appendChild(e);return e}
function set(e,k,v){v=''+v;var c=e._c||(e._c={});if(c[k]!==v){c[k]=v;e.setAttribute(k,v)}}
function r1(n){return Math.round(n*10)/10}
function X(x,y){return 600+(x-y)*38}
function Y(x,y,z){return 210+(x+y)*19-(z||0)*40}
function P(x,y,z){return r1(X(x,y))+','+r1(Y(x,y,z))}
function g(par,at){return el('g',at||{},par)}
function path(par,dd,fill,at){var a={d:dd,fill:fill||'none'};for(var k in at)a[k]=at[k];return el('path',a,par)}
function ink(w,c){return{stroke:c||INK,'stroke-width':w,'stroke-linejoin':'round','stroke-linecap':'round'}}
function face(par,pts,fill,at){return path(par,'M'+pts.map(function(p){return P(p[0],p[1],p[2])}).join('L')+'Z',fill,at)}
/* a box: top lightest, the face on screen right (+x) in between, the face on screen left (+y) darkest */
function box(par,x,y,z,w,dp,h,c,sw){var at=sw===0?{}:ink(sw||1.4,EDGE),o=g(par);
 face(o,[[x,y+dp,z+h],[x+w,y+dp,z+h],[x+w,y+dp,z],[x,y+dp,z]],c[1],at);
 face(o,[[x+w,y,z+h],[x+w,y+dp,z+h],[x+w,y+dp,z],[x+w,y,z]],c[2],at);
 face(o,[[x,y,z+h],[x+w,y,z+h],[x+w,y+dp,z+h],[x,y+dp,z+h]],c[0],at);return o}
/* flat drawing laid onto a wall or the floor: u runs right, v runs down */
function onL(par,x,y,z){return g(par,{transform:'matrix(1,-0.5,0,1,'+r1(X(x,y))+','+r1(Y(x,y,z))+')'})}
function onR(par,x,y,z){return g(par,{transform:'matrix(1,0.5,0,1,'+r1(X(x,y))+','+r1(Y(x,y,z))+')'})}
function onF(par,x,y,z){return g(par,{transform:'matrix(1,0.5,-1,0.5,'+r1(X(x,y))+','+r1(Y(x,y,z))+')'})}
function rect(par,x,y,w,h,fill,at){var a={x:x,y:y,width:w,height:h,fill:fill};for(var k in at)a[k]=at[k];return el('rect',a,par)}
function circ(par,x,y,r,fill,at){var a={cx:x,cy:y,r:r,fill:fill};for(var k in at)a[k]=at[k];return el('circle',a,par)}
function oval(par,x,y,rx,ry,fill,at){var a={cx:x,cy:y,rx:rx,ry:ry,fill:fill};for(var k in at)a[k]=at[k];return el('ellipse',a,par)}
function mix(a,b,t){return a.map(function(v,i){return r1(v+(b[i]-v)*t)})}
function Q(n){return'M'+n[0]+' '+n[1]+'Q'+n[2]+' '+n[3]+' '+n[4]+' '+n[5]}
var seed=7;function rnd(){seed=(seed*48271)%2147483647;return seed/2147483647}
function seg(k,a,b){return clamp((k-a)/(b-a))}

/* ---------- polylines: used for floor lines, atoms and routes ---------- */
function poly(pts){var L=[0];for(var i=1;i<pts.length;i++)L[i]=L[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);return{p:pts,L:L,len:L[L.length-1]}}
function along(pl,f){var s=clamp(f)*pl.len,L=pl.L,i=1;while(i<L.length-1&&L[i]<s)i++;var a=pl.p[i-1],b=pl.p[i],t=(s-L[i-1])/((L[i]-L[i-1])||1);return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]}
function dOf(pts){return'M'+pts.map(function(p){return r1(p[0])+' '+r1(p[1])}).join('L')}
/* straight isometric runs with rounded corners, given in floor units */
function rounded(way,rad){var out=[way[0]];for(var i=1;i<way.length-1;i++){var a=way[i-1],b=way[i],c=way[i+1],l1=Math.hypot(b[0]-a[0],b[1]-a[1]),l2=Math.hypot(c[0]-b[0],c[1]-b[1]),q=Math.min(rad,l1/2,l2/2),
  p=[b[0]+(a[0]-b[0])*q/l1,b[1]+(a[1]-b[1])*q/l1],n=[b[0]+(c[0]-b[0])*q/l2,b[1]+(c[1]-b[1])*q/l2];
  for(var j=0;j<=8;j++){var t=j/8,u=1-t;out.push([u*u*p[0]+2*u*t*b[0]+t*t*n[0],u*u*p[1]+2*u*t*b[1]+t*t*n[1]])}}
 out.push(way[way.length-1]);return out.map(function(p){return[X(p[0],p[1]),Y(p[0],p[1],0)]})}
/* smooth curve through points (cables, ribbon) */
function curve(p){var s='M'+r1(p[0][0])+' '+r1(p[0][1]);for(var i=0;i<p.length-1;i++){var a=p[i-1]||p[i],b=p[i],c=p[i+1],e=p[i+2]||c;
  s+='C'+r1(b[0]+(c[0]-a[0])/6)+' '+r1(b[1]+(c[1]-a[1])/6)+' '+r1(c[0]-(e[0]-b[0])/6)+' '+r1(c[1]-(e[1]-b[1])/6)+' '+r1(c[0])+' '+r1(c[1])}return s}

/* the AI sign as a line: two fine waves that cross, laid along a polyline and closing to nothing at both ends */
function strand(pl,amp,wave){var a='',b='',n=Math.ceil(pl.len/3.5),ease=Math.min(22,pl.len/4);
 for(var i=0;i<=n;i++){var s=pl.len*i/n,p=along(pl,s/pl.len),q=along(pl,(s+2)/pl.len),o=along(pl,(s-2)/pl.len),dx=q[0]-o[0],dy=q[1]-o[1],l=Math.hypot(dx,dy)||1,
   k=amp*Math.sin(s/wave*Math.PI*2)*clamp(Math.min(s,pl.len-s)/ease),nx=-dy/l*k,ny=dx/l*k;
  a+=(i?'L':'M')+r1(p[0]+nx)+' '+r1(p[1]+ny);b+=(i?'L':'M')+r1(p[0]-nx)+' '+r1(p[1]-ny)}
 return[a,b]}
/* draws both waves and returns a function that lays them down from the start, t from 0 to 1 */
function weave(par,pl){var ps=strand(pl,4.6,30).map(function(dd){var p=path(par,dd,'none',{stroke:'#fff','stroke-width':1.25,'stroke-linecap':'round','stroke-linejoin':'round',opacity:.92});return{p:p,L:0}});
 return function(t){ps.forEach(function(x){if(!x.L){x.L=Math.ceil((x.p.getTotalLength&&x.p.getTotalLength())||pl.len*1.4)+4;x.p.setAttribute('stroke-dasharray',x.L+' '+x.L)}set(x.p,'stroke-dashoffset',r1(x.L*(1-t)));set(x.p,'visibility',t>0?'visible':'hidden')})}}

/* ---------- things that change with the state ---------- */
var morph=[],papers=[],idles=[],who={},order=[];
function onK(f){morph.push(f)}

/* ---------- paper ---------- */
function slab(par,cx,cy,hw,hd,t,rot,top){var o=g(par,{transform:'rotate('+r1(rot)+' '+r1(cx)+' '+r1(cy)+')'}),a=ink(1.5);
 path(o,'M'+r1(cx-hw)+' '+r1(cy)+'L'+r1(cx)+' '+r1(cy+hd)+'v'+t+'L'+r1(cx-hw)+' '+r1(cy+t)+'Z','#c3d4ea',a);
 path(o,'M'+r1(cx)+' '+r1(cy+hd)+'L'+r1(cx+hw)+' '+r1(cy)+'v'+t+'L'+r1(cx)+' '+r1(cy+hd+t)+'Z','#e4edf8',a);
 path(o,'M'+r1(cx-hw)+' '+r1(cy)+'L'+r1(cx)+' '+r1(cy-hd)+'L'+r1(cx+hw)+' '+r1(cy)+'L'+r1(cx)+' '+r1(cy+hd)+'Z',top||'#fff',a);return o}
/* a tower of paper on the floor or a desk: sheets drawn one by one, slightly turned */
function tower(par,x,y,z,n,t0){var o=g(par),cx=X(x,y),cy=Y(x,y,z),sheets=[];
 for(var i=0;i<n;i++){var tab=i%7===4,e=slab(o,cx+(rnd()-.5)*5,cy-5-i*5,17+(rnd()-.5)*2,8.5,5,(rnd()-.5)*8,tab?['#ead7a6','#e4c2c9','#afcdbd'][(i/7|0)%3]:'#fff');sheets.push(e)}
 papers.push({g:o,cx:cx,cy:cy-n*3,t0:t0,atoms:Math.max(2,n/5|0),h:n*5});return o}

/* ---------- characters ---------- */
function person(par,id,x,y,box_){var o=g(par,{transform:'translate('+r1(X(x,y))+' '+r1(Y(x,y,0))+')'}),w=g(o,{'class':'who','data-id':id}),
 c={id:id,X:X(x,y),Y:Y(x,y,0),g:w,hit:box_,blink:1+rnd()*3,eyes:[],t0:rnd()*5};who[id]=c;return c}
/* a body: flat tint and one shade on the side away from the light, drawn as its own shape (clip paths are too slow to repaint) */
function blob(par,dd,tint,shade,crescent){path(par,dd,tint);path(par,crescent,shade)}
function limb(par,n,w){var p=path(par,n?Q(n):'M0 0','none',ink(w||3.6));return p}
function hand(par,tint){return circ(par,0,0,5.6,tint,ink(2.6))}
function at(e,x,y,extra){set(e,'transform','translate('+r1(x)+' '+r1(y)+')'+(extra||''))}
function shoe(par){var s=g(par);path(s,'M-5 1C-6-6-1-9 4-7C6-4 10-4 13-3C16-2 16 1 13 2L-3 2Q-5 2-5 1Z',INK,ink(2));path(s,'M6-3.4q4 .2 6 1.4','none',{stroke:'#8fa8cc','stroke-width':1.4,'stroke-linecap':'round',fill:'none'});return s}
function putShoe(s,n,dir,rot){set(s,'transform','translate('+n[4]+' '+n[5]+') scale('+dir+' 1)'+(rot?' rotate('+r1(rot)+' -3 0)':''))}
function eyes(c,par,list,r){var o=g(par),y=list[0][1];list.forEach(function(p){circ(o,p[0],p[1],r||3.2,INK);circ(o,p[0]+1,p[1]-1.1,.9,'#fff')});c.eyes.push({g:o,y:y});return o}
function blink(c,s){c.eyes.forEach(function(e){set(e.g,'transform',s>=1?'':'translate(0 '+e.y+') scale(1 '+s+') translate(0 '+(-e.y)+')')})}
function cheeks(par,x,y,gap,col){oval(par,x-gap,y,4.6,2.8,col,{opacity:.75});oval(par,x+gap,y,4.6,2.8,col,{opacity:.75})}
function shine(par,dd,col){path(par,dd,'none',{stroke:col,'stroke-width':4,'stroke-linecap':'round'})}
function shadow(par,rx){oval(par,-7,1,rx,rx*.32,INK,{opacity:.22})}

/* 1. accountant: pear, clay, a tower of paper taller than itself, legs crossed under it */
function accountant(par){var c=person(par,'accountant',4.15,8.75,[-46,-204,76,8]),o=c.g,T='#e6bfa8',SH='#c98f73';
 shadow(o,40);
 var l1=limb(o),l2=limb(o),s1=shoe(o),s2=shoe(o);
 var up=g(o),arm0=limb(up);
 var body='M0-130C15-130 20-118 21-105C22-93 34-84 37-67C41-45 24-36 0-36C-24-36-41-45-37-67C-34-84-22-93-21-105C-20-118-15-130 0-130Z';
 blob(up,body,T,SH,'M0-130C-15-130-20-118-21-105C-22-93-34-84-37-67C-41-45-24-36 0-36C14-36 25-39 31-44C23-42 13-42 2-42C-19-42-32-50-28-68C-25-83-13-93-12-106C-11-119-8-127 0-130Z');
 path(up,'M-27.5-87L-21-86L-7-60L8-86L27.5-87C31-81 35.5-75 37-67C41-45 24-36 0-36C-24-36-41-45-37-67C-35.5-75-31-81-27.5-87Z','#a96b52',ink(2.4));path(up,'M-7-60V-37','none',ink(2.2));
 [-52,-43].forEach(function(y){circ(up,-13,y,2.3,'#f4dccd',ink(1.4))});
 path(up,body,'none',ink(3));
 shine(up,'M9-121q8 6 9 17','#f6ded0');
 var fc=g(up);cheeks(fc,-6,-99,14,SH);eyes(c,fc,[[-13,-105],[2,-105]]);var mouth=path(fc,'M0 0','none',ink(2.8));
 var visor=g(up,{transform:'translate(0 -3.5)'});path(visor,'M-22-119C-14-129 14-129 22-119L20-115C8-121-8-121-20-115Z','#37725f',ink(2.6));
 path(visor,'M-21-117C-10-121 8-121 19-117C14-110 4-108-4-110C-12-111-18-113-21-117Z','#5c9a84',ink(2.4));
 /* the paper it is carrying */
 var tw=g(up),tlo=g(tw),thi=g(tw),sheets=[];
 for(var i=0;i<24;i++){var tab=i%8===5;var e=g(i<13?tlo:thi);slab(e,45+(rnd()-.5)*6+(i>17?(i-17)*1.1:0),-57-i*6,23+(rnd()-.5)*3,9,6,(rnd()-.5)*7,tab?['#ead7a6','#afcdbd','#c9c4e2'][i/8|0]:'#fff');sheets.push(e)}
 var h0=hand(up,T),arm1=limb(up),h1=hand(up,T);
 var one=g(up);rect(one,-13,-19,27,35,'#fff',{rx:2.5,stroke:INK,'stroke-width':2.6});path(one,'M-7-11h13M-7-5h15M-7 1h10','none',ink(1.8,'#7d93b3'));path(one,'M-3 8l4 4l8-9','none',ink(3,'#37725f'));
 var h1b=hand(up,T);
 var A0=[-31,-76,-34,-22,27,-42],A1=[-30,-76,-48,-66,-40,-46],B0=[30,-92,82,-98,70,-68],B1=[26,-82,52,-70,46,-92],L0=[-9,-42,-3,-20,13,-4],L1=[-11,-42,-14,-22,-14,-4],R0=[9,-42,7,-27,-13,-5],R1=[11,-42,14,-22,14,-4];
 var cur={k:0};
 onK(function(k){var e=io(seg(k,.5,.95));cur.k=k;var a=mix(L0,L1,e),b=mix(R0,R1,e),A=mix(A0,A1,e),B=mix(B0,B1,e);
  set(l1,'d',Q(a));set(l2,'d',Q(b));putShoe(s1,a,e<.5?1:-1);putShoe(s2,b,e<.5?-1:1);set(arm0,'d',Q(A));set(arm1,'d',Q(B));at(h0,A[4],A[5]);at(h1,B[4],B[5]);at(h1b,B[4]-2,B[5]+9);
  sheets.forEach(function(s,i){var t0=.1+(23-i)*.017,u=seg(k,t0-.09,t0);set(s,'opacity',u>=1?0:1);set(s,'transform',u>0?'translate(0 '+r1(-16*u)+')':'')});
  var o1=seg(k,.55,.75);set(one,'opacity',o1);set(h1b,'opacity',o1);at(one,B[4]+6,B[5]-6,' rotate(7)');
  set(mouth,'d',Q(mix([-12,-93,-5,-98,2,-94],[-13,-97,-5,-88,3,-97],e)));set(fc,'transform','translate('+r1(5*e)+' 0)')});
 papers.push({g:null,cx:c.X+45,cy:c.Y-130,t0:.16,atoms:9,h:130});
 c.idle=function(t,k){var w=Math.sin(t*1.96),a=(1-seg(k,0,.3));set(tw,'transform','rotate('+r1(w*1.5*a)+' 45 -50)');set(thi,'transform','rotate('+r1((Math.sin(t*1.96-.9)*2.6)*a)+' 45 -135)');set(up,'transform','translate('+r1(w*1.1*a)+' '+r1(Math.abs(w)*1.4*a+Math.sin(t*1.5)*.8*(1-a))+')')};
 c.dur=1.5;c.react=function(u,k){if(k>.5){at(one,46+6,-98-Math.sin(u*Math.PI)*14,' rotate('+r1(7-14*Math.sin(u*Math.PI))+')');at(h1,46,-92-Math.sin(u*Math.PI)*14);at(h1b,44,-83-Math.sin(u*Math.PI)*14);return}
  for(var i=16;i<24;i++){var n=i-16,v=clamp(u*1.25-n*.012),h=Math.sin(v*Math.PI),dir=n%2?1:-1;set(sheets[i],'transform',u>=1?'':'translate('+r1(dir*h*(8+n*4.5))+' '+r1(-h*(14+n*7))+') rotate('+r1(dir*h*(14+n*5))+' 45 '+(-57-i*6)+')')}};
 c.head=[-4,-134];c.face=[-6,-108];c.solid=[[-44,-134,20,8],[20,-202,76,-40]];c.flight=[[-6,-268,98,-195]];return c}

/* 2. analyst: tall capsule, sky, a small tie */
function analyst(par){var c=person(par,'analyst',5.3,1.98,[-48,-164,48,8]),o=c.g,T='#adc7e0',SH='#7c9fc6';
 shadow(o,28);
 var L=[-9,-58,-12,-32,-11,-4],R=[9,-58,14,-32,12,-4],l1=limb(o),l2=limb(o),s1=shoe(o),s2=shoe(o);
 set(l1,'d',Q(L));set(l2,'d',Q(R));putShoe(s1,L,-1);putShoe(s2,R,1);
 var a0=limb(o),a1=limb(o);
 var body='M-23-136C-23-150-13-159 0-159C13-159 23-150 23-136L23-76C23-62 13-53 0-53C-13-53-23-62-23-76Z';
 blob(o,body,T,SH,'M0-159C-13-159-23-150-23-136V-76C-23-62-13-53 0-53C9-53 16-57 20-63C15-59 10-58 4-58C-7-58-15-66-15-78V-137C-15-148-10-155 0-159Z');
 path(o,'M-23-76H23C23-62 13-53 0-53C-13-53-23-62-23-76Z','#335e8b',ink(2.4));path(o,'M-23-76H-15C-15-66-11-58-4-53.4C-15-55-23-64-23-76Z','#27496e');rect(o,-4,-76,8,6,'#ead7a6',ink(1.8));
 path(o,body,'none',ink(3));shine(o,'M6-151q11 3 12 16','#d9e8f6');
 var nk=g(o);path(nk,'M-13-112L0-105L13-112L11-101L0-105L-11-101Z','#fff',ink(2.2));path(nk,'M-4-105L4-105L3-100L6-84L0-77L-6-84L-3-100Z','#a55a3f',ink(2.2));
 var fc=g(o);cheeks(fc,0,-125,14,SH);eyes(c,fc,[[-8,-134],[8,-134]]);var mouth=path(fc,'M0 0','none',ink(2.8));
 var h0=hand(o,T),h1=hand(o,T);
 var P0=[-21,-102,-44,-92,-60,-114],C0=[-21,-100,-40,-74,-9,-113],P1=[21,-102,44,-92,60,-114],C1=[21,-100,40,-74,9,-113],E0=[-21,-102,-40,-84,-31,-64],E1=[21,-102,40,-84,31,-64];
 var turn=0,cur=0;
 function pose(){var e=io(seg(cur,.5,.95)),w=(turn+1)/2,a=mix(mix(P0,C0,w),E0,e),b=mix(mix(C1,P1,w),E1,e);set(a0,'d',Q(a));set(a1,'d',Q(b));at(h0,a[4],a[5]);at(h1,b[4],b[5]);
  var s=turn*(1-e);set(fc,'transform','translate('+r1(s*8)+' 0)');set(nk,'transform','translate('+r1(s*3)+' 0)');set(mouth,'d',Q(mix([-5,-117,0,-121,5,-117],[-7,-119,0,-112,7,-119],e)))}
 onK(function(k){cur=k;pose()});
 var flick=0;
 c.idle=function(t,k,dt){var p=(t%4.6)/4.6,goal=p<.5?-1:1;if(flick){goal=flick}turn+=(goal-turn)*Math.min(1,dt*6);pose()};
 c.still=function(){turn=-.6;pose()};
 c.dur=1.2;c.react=function(u){flick=u>=1?0:u<.4?1:u<.75?-1:.2};
 c.head=[0,-162];c.top=-188;c.face=[0,-130];return c}

/* 3. treasurer: round ball, sand, on a swivel chair among four small screens */
function treasurer(par){var c=person(par,'treasurer',9.05,5.5,[-68,-128,68,12]),o=c.g,T='#ead7a6',SH='#cfae67',CH='#45699a';
 shadow(o,42);
 var base=g(o);
 [[-30,-3],[30,-3],[-18,8],[18,8],[0,-12]].forEach(function(p){path(base,'M0-10L'+p[0]+' '+p[1],'none',ink(6.5));path(base,'M0-10L'+p[0]+' '+p[1],'none',{stroke:CH,'stroke-width':2.6,'stroke-linecap':'round'});circ(base,p[0],p[1]+3,4,INK)});
 rect(base,-4.5,-38,9,29,'#8fa8cc',ink(2.6));
 var backB=g(o);path(backB,'M-31-48V-94Q-31-108-16-108H16Q31-108 31-94V-48Z',CH,ink(3));
 path(o,'M-36-44v7c0 5 16 9 36 9s36-4 36-9v-7Z','#33537d',ink(3));oval(o,0,-44,36,9,CH,ink(3));
 var lg=g(o),l1=limb(lg),l2=limb(lg),s1=shoe(lg),s2=shoe(lg);var L=[-15,-47,-37,-40,-27,-15],R=[15,-47,37,-42,31,-17];set(l1,'d',Q(L));set(l2,'d',Q(R));putShoe(s1,L,-1);putShoe(s2,R,1);
 var a0=limb(o),a1=limb(o);
 var bd=g(o),body='M0-122C23-122 40-104 40-82C40-60 23-43 0-43C-23-43-40-60-40-82C-40-104-23-122 0-122Z';
 blob(bd,body,T,SH,'M0-122C-23-122-40-104-40-82C-40-60-23-43 0-43C15-43 28-50 35-62C27-53 17-50 6-50C-15-50-31-65-31-85C-31-103-19-118 0-122Z');path(bd,body,'none',ink(3));shine(bd,'M14-115q15 8 19 24','#f8edcd');
 var fc=g(o);cheeks(fc,0,-82,21,SH);eyes(c,fc,[[-11,-91],[11,-91]]);var mouth=path(fc,'M0 0','none',ink(2.8));
 var lan=g(fc);path(lan,'M-33-70L0-55L33-70','none',ink(2.4,'#335e8b'));
 [['#adc7e0',-13,24],['#e6bfa8',-5,8],['#afcdbd',4,-8],['#c9c4e2',12,-24]].forEach(function(f){var k=g(lan,{transform:'translate('+(f[1]*.5)+' -56) rotate('+f[2]+')'});rect(k,-4.6,3,9.2,14,f[0],{rx:3.5,stroke:INK,'stroke-width':1.8});circ(k,0,6,1.5,INK)});
 var hs=g(o);path(hs,'M-38-88C-42-136 42-136 38-88','none',ink(7.5));path(hs,'M-38-88C-42-136 42-136 38-88','none',{stroke:'#45699a','stroke-width':2.8,fill:'none'});
 var cupL=rect(hs,-46,-101,12,23,'#45699a',{rx:5.5,stroke:INK,'stroke-width':2.8}),cupR=rect(hs,34,-101,12,23,'#45699a',{rx:5.5,stroke:INK,'stroke-width':2.8});
 var mic=g(hs);path(mic,'M-40-81Q-36-66-19-73','none',ink(2.8));oval(mic,-17,-74,5,4,INK);
 var backF=g(o,{opacity:0});path(backF,'M-31-44V-92Q-31-106-16-106H16Q31-106 31-92V-44Z',CH,ink(3));path(backF,'M-19-92H19M-19-80H19','none',ink(2.4,'#2c4a72'));
 var h0=hand(o,T),h1=hand(o,T),tok=g(o);rect(tok,-7,-11,14,21,'#adc7e0',{rx:5,stroke:INK,'stroke-width':2.4});rect(tok,-4,-7,8,6,'#e8f1fa',{stroke:INK,'stroke-width':1.4});
 var A0=[-34,-80,-64,-68,-57,-104],B0=[34,-80,63,-66,56,-88],A1=[-36,-78,-48,-52,-13,-52],B1=[36,-78,48,-52,13,-52],e=0;
 function arms(spin){var a=mix(A0,A1,e),b=mix(B0,B1,e),cs=Math.cos(spin),sn=Math.sin(spin),sq=function(n){return[r1(n[0]*cs),n[1],r1(n[2]*cs),n[3],r1(n[4]*cs),n[5]]};
  a=sq(a);b=sq(b);set(a0,'d',Q(a));set(a1,'d',Q(b));at(h0,a[4],a[5]);at(h1,b[4],b[5]);at(tok,a[4],a[5]-11,' rotate(-14)');set(tok,'opacity',1-seg(e,0,.5))}
 function spinTo(a,tw){var cs=Math.cos(a),sn=Math.sin(a),front=cs>-.05;
  set(fc,'transform',a?'translate('+r1(sn*30)+' 0) scale('+r1(Math.max(.05,cs)*100)/100+' 1)':'translate('+r1(tw*6)+' 0)');set(fc,'opacity',front?1:0);
  set(mic,'opacity',front?1:0);set(mic,'transform','translate('+r1((cs-1)*-30+sn*26)+' 0)');
  set(cupL,'x',r1(-40*cs-6+sn*6));set(cupR,'x',r1(40*cs-6+sn*6));
  set(backB,'transform','translate('+r1(-sn*18+tw*-5)+' 0) scale('+r1(Math.max(.3,Math.abs(cs))*100)/100+' 1)');set(backB,'opacity',front?1:0);
  set(backF,'opacity',front?0:1);set(backF,'transform','scale('+r1(Math.max(.25,Math.abs(cs))*100)/100+' 1)');
  set(lg,'transform',a?'scale('+r1(cs*100)/100+' 1)':'');arms(a)}
 var spin=0;
 onK(function(k){e=io(seg(k,.5,.95));set(mouth,'d',Q(mix([-7,-76,0,-80,7,-76],[-9,-78,0,-68,9,-78],e)));spinTo(spin,0)});
 c.idle=function(t){if(!spin)spinTo(0,Math.sin(t*1.57))};
 c.still=function(){spin=0;spinTo(0,0)};
 c.dur=1.15;c.react=function(u){spin=u>=1?0:io(u)*Math.PI*2;spinTo(spin,0)};
 c.head=[0,-130];c.face=[0,-86];return c}

/* the treasurer's four screens, each on its own stand */
function bankScreens(par){var list=[[-1.75,.0,1.65,'#e6bfa8',1],[-1.75,-1.05,1.65,'#afcdbd',1],[-.3,-1.75,1.75,'#c9c4e2',-1],[.4,-1.35,.9,'#ead7a6',-1]],tx=9.05,ty=5.5,ons=[],offs=[];
 list.forEach(function(s,i){var x=tx+s[0],y=ty+s[1],z=s[2],px=X(x,y),py=Y(x,y,0),o=g(par);
  oval(o,px,py,12,5,'#35577f',ink(2));rect(o,px-2.2,py-z*40,4.4,z*40,'#8fa8cc',ink(1.8));
  var f=g(o,{transform:'matrix(1,'+(s[4]*.5)+',0,1,'+r1(px)+','+r1(py-z*40)+')'});
  rect(f,-22,-18,44,32,'#22395e',{rx:3,stroke:INK,'stroke-width':2.4});rect(f,-18,-14,36,24,'#dfeaf6');rect(f,-18,-14,36,6,s[3]);circ(f,-14,-11,1.7,INK);
  var b=g(f);path(b,'M-13-3h20','none',ink(2,'#9db2cf'));rect(b,-13,0,26,7,'#fff',{stroke:'#35577f','stroke-width':1});var dots=[];[-8,-3,2,7].forEach(function(u){dots.push(circ(b,u,3.5,1.5,INK))});offs.push({g:b,dots:dots,i:i});
  var a=g(f);if(i===0){var w=D.cash().close,lo=Math.min.apply(0,w),hi=Math.max.apply(0,w);path(a,'M'+w.map(function(v,j){return r1(-14+j*28/(w.length-1))+' '+r1(6-(v-lo)/((hi-lo)||1)*11)}).join('L'),'none',ink(2.2,'#37725f'));path(a,'M-14 7.5h28','none',ink(1.2,'#9db2cf'))}
  else path(a,'M-7 0l5 5l10-9','none',ink(3,'#37725f'));ons.push(a)});
 onK(function(k){var u=seg(k,.6,.9);offs.forEach(function(x){set(x.g,'opacity',1-u)});ons.forEach(function(x){set(x,'opacity',u)})});
 idles.push(function(t){offs.forEach(function(x){var n=Math.floor((t*3+x.i*1.7)%7);x.dots.forEach(function(q,j){set(q,'opacity',j<n?1:0)})})})}

/* 4. controller: wide dome, sage, four arms */
function controller(par){var c=person(par,'controller',7.75,9.35,[-104,-132,108,8]),o=c.g,T='#afcdbd',SH='#7fa892';
 shadow(o,62);
 var L=[-19,-42,-25,-24,-23,-4],R=[19,-42,25,-24,23,-4],l1=limb(o),l2=limb(o),s1=shoe(o),s2=shoe(o);set(l1,'d',Q(L));set(l2,'d',Q(R));putShoe(s1,L,-1);putShoe(s2,R,1);
 var body_=g(o),arms=[limb(body_),limb(body_),limb(body_),limb(body_)];
 var body='M-62-52C-62-93-35-119 0-119C35-119 62-93 62-52Q62-38 47-38L-47-38Q-62-38-62-52Z';
 blob(body_,body,T,SH,'M0-119C-35-119-62-93-62-52Q-62-38-47-38H47Q57-38 60.5-46Q54-43 45-44H-38Q-51-44-51-58C-51-90-30-114 0-119Z');
 path(body_,'M-61.6-57Q0-48 61.6-57L62-48Q0-39-62-48Z','#37725f',ink(2.4));rect(body_,-6,-55,12,10,'#ead7a6',{rx:2,stroke:INK,'stroke-width':1.8});
 path(body_,body,'none',ink(3));shine(body_,'M19-110q23 10 31 31','#d7ebe1');
 var fc=g(body_);cheeks(fc,0,-80,24,SH);eyes(c,fc,[[-13,-90],[13,-90]]);var brow=g(fc);path(brow,'M-19-99l11 2M19-99l-11 2','none',ink(2.4));var mouth=path(fc,'M0 0','none',ink(2.8));
 path(body_,'M-11-66L0-60L11-66','none',ink(2.4));
 var hs=[0,1,2,3].map(function(){return hand(body_,T)});
 /* phone */
 var ph=g(body_);path(ph,'M-8-21C-16-18-16 18-8 21L-1 19C2 15-1 11-4 11C-8 6-8-6-4-11C-1-11 2-15-1-19Z','#45699a',ink(2.6));
 var ring=path(ph,'M-17-12q-6 5-6 12M-23-17q-9 8-9 18','none',ink(2.4,'#dff1ec'));
 /* mug */
 var mugW=g(body_),mug=g(mugW);path(mug,'M11-9c10-1 10 14 0 13','none',ink(4.5));path(mug,'M-12-15H12V6Q12 14 4 14H-4Q-12 14-12 6Z','#f8f8f6',ink(2.8));rect(mug,-12,-6,24,7,'#a55a3f');path(mug,'M-12-6h24M-12 1h24','none',ink(1.6));oval(mug,0,-15,12,3.4,'#6b4a3a',ink(2.4));
 var steam=g(mugW);path(steam,'M-4-22q-6-6 0-12t0-11M6-23q-5-5 0-10t0-8','none',ink(2.2,'#dff1ec'));
 var drops=g(mugW,{opacity:0});[[-12,-30],[3,-38],[15,-27],[-20,-18]].forEach(function(p){path(drops,'M'+p[0]+' '+p[1]+'q4 6 0 8q-4-2 0-8Z','#8a5f47',ink(1.6))});
 /* pen */
 var pen=g(body_);path(pen,'M-4-24H4V10L0 20L-4 10Z','#ead7a6',ink(2.4));path(pen,'M-4-24H4V-17H-4Z','#a55a3f',ink(2));path(pen,'M-2 13L0 18L2 13Z',INK);
 /* calendar */
 var cal=g(body_);rect(cal,-19,-19,38,40,'#fff',{rx:4,stroke:INK,'stroke-width':2.8});path(cal,'M-19-8H19V-15Q19-19 15-19H-15Q-19-19-19-15Z','#335e8b',ink(2.4));
 path(cal,'M-10-24v9M10-24v9','none',ink(3));for(var i=0;i<9;i++)rect(cal,-13+(i%3)*10,-3+(i/3|0)*8,6,4.5,'#b9c8dd');
 var red=circ(cal,7,15,7,'none',{stroke:'#a55a3f','stroke-width':2.6}),tick=path(cal,'M-9 5l7 8l13-15','none',ink(4.5,'#37725f'));
 var U0=[-50,-82,-92,-68,-77,-101],U1=[-52,-80,-86,-68,-59,-55],M0=[50,-82,86,-72,80,-108],M1=[50,-82,88,-72,81,-101],N0=[-57,-62,-94,-44,-91,-67],N1=[-56,-60,-88,-44,-82,-28],C0=[57,-62,80,-30,82,-50],C1=[57,-62,86,-34,84,-56];
 var e=0,jolt=0,nod=0;
 function pose(){var a=[mix(U0,U1,e),mix(M0,M1,e),mix(N0,N1,e),mix(C0,C1,e)];a[0][5]=r1(a[0][5]+nod*(1-e));a[1][5]=r1(a[1][5]-jolt*.25);
  a.forEach(function(n,i){set(arms[i],'d',Q(n));at(hs[i],n[4],n[5])});
  at(ph,a[0][4]+7,a[0][5]-2,' rotate('+r1(12+nod)+')');set(ph,'opacity',1-seg(e,.1,.5));
  at(mugW,a[1][4]+8,a[1][5]-8);set(mug,'transform',jolt?'translate(0 '+r1(-jolt)+') rotate('+r1(-jolt*.6)+')':'');
  at(pen,a[2][4],a[2][5],' rotate('+r1(-18+nod*3)+')');set(pen,'opacity',1-seg(e,.1,.5));
  at(cal,a[3][4]+7,a[3][5]-7,' rotate('+r1(6-6*e)+')')}
 onK(function(k){e=io(seg(k,.5,.95));set(mouth,'d',Q(mix([-9,-73,0,-74,9,-73],[-11,-75,0,-64,11,-75],e)));set(brow,'opacity',1-e);set(red,'opacity',1-e);set(tick,'opacity',seg(k,.75,1));set(ring,'opacity',1-e);pose()});
 c.idle=function(t){nod=Math.sin(t*2.4)*2.4;var p=(t%2.6)/2.6;set(ring,'transform','translate('+r1(p<.35?Math.sin(p*90)*1.5:0)+' 0)');set(steam,'transform','translate(0 '+r1(-((t%2)/2)*6)+')');set(steam,'opacity',r1(Math.sin((t%2)/2*Math.PI)*10)/10);set(fc,'transform','translate('+r1(Math.sin(t*1.25)*3)+' 0)');pose()};
 c.still=function(){nod=0;jolt=0;pose()};
 c.dur=.95;c.react=function(u,k){var h=u>=1?0:Math.sin(Math.min(1,u*1.5)*Math.PI);if(u>.667&&u<1)h=Math.sin((u-.667)*3*Math.PI)*.22;jolt=h*(k>.5?9:30);set(drops,'opacity',k<.5&&u>.1&&u<.65?1:0);set(drops,'transform','translate(0 '+r1(-h*14+6)+')');pose()};
 c.head=[0,-123];c.face=[0,-86];c.flight=[[58,-182,112,-120]];return c}

/* 5. auditor: upright rounded rectangle, lilac, round glasses, clipboard, tapping foot */
function auditor(par){var c=person(par,'auditor',9.35,2.35,[-46,-164,36,12]),o=c.g,T='#c9c4e2',SH='#9d95c6';
 shadow(o,33);
 var L=[-12,-54,-14,-30,-14,-4],R=[12,-54,15,-30,15,-5],l1=limb(o),l2=limb(o),s1=shoe(o),s2=shoe(o);set(l1,'d',Q(L));set(l2,'d',Q(R));putShoe(s1,L,-1);putShoe(s2,R,1);
 var a0=limb(o),a1=limb(o);
 var body='M-28-141Q-28-156-13-156H13Q28-156 28-141V-65Q28-50 13-50H-13Q-28-50-28-65Z';
 blob(o,body,T,SH,'M-13-156Q-28-156-28-141V-65Q-28-50-13-50H13Q23-50 26.5-58Q22-55 13-55H-8Q-19-55-19-68V-142Q-19-152-13-156Z');
 path(o,'M-28-100H-12L0-82L12-100H28V-65Q28-50 13-50H-13Q-28-50-28-65Z','#625d9b',ink(2.4));path(o,'M0-82V-50','none',ink(2.2));
 path(o,body,'none',ink(3));shine(o,'M10-148q11 1 11 14','#e6e3f4');
 path(o,'M-11-103L0-98L11-103L11-92L0-98L-11-92Z','#a55a3f',ink(2.2));
 /* a pencil tucked on top */
 var pc=g(o,{transform:'translate(19 -153) rotate(58)'});path(pc,'M-3-14H3V11L0 18L-3 11Z','#ead7a6',ink(2));rect(pc,-3,-17,6,5,'#e4c2c9',{stroke:INK,'stroke-width':1.8});
 var fc=g(o);cheeks(fc,0,-114,19,SH);
 [-11,11].forEach(function(x){circ(fc,x,-129,10,'#eef2fb',ink(2.8))});path(fc,'M-1.5-130q1.5-2 3 0M-21-131l-7-3M21-131l7-3','none',ink(2.6));
 eyes(c,fc,[[-10,-129],[10,-129]],3);var mouth=path(fc,'M0 0','none',ink(2.8));
 var roll=g(o);var strip=g(roll);path(strip,'M-14 0H14V50Q14 55 8 57L-24 62Q-36 64-34 55Q-32 49-24 51L-14 49Z','#fff',ink(2.4));
 for(var i=0;i<6;i++){path(strip,'M-9 '+(8+i*7.5)+'h4M-2 '+(8+i*7.5)+'h11','none',ink(2,'#7d93b3'))}path(strip,'M-33 55q4 5 10 3','none',ink(1.8));
 var board=g(o);rect(board,-21,-27,42,52,'#b89a6c',{rx:4,stroke:INK,'stroke-width':2.8});rect(board,-16,-19,32,39,'#fff',{stroke:INK,'stroke-width':1.6});
 rect(board,-9,-31,18,10,'#8fa8cc',{rx:3,stroke:INK,'stroke-width':2.4});
 var marks=g(board),ticks=g(board);for(i=0;i<4;i++){path(marks,'M-12 '+(-11+i*8.5)+'h4v4h-4ZM-3 '+(-9+i*8.5)+'h14','none',ink(1.6,'#5b7398'));path(ticks,'M-12 '+(-10+i*8.5)+'l3 3l5-6','none',ink(2.4,'#37725f'))}
 var h0=hand(o,T),pn=g(o),h1=hand(o,T);path(pn,'M-2.6-15H2.6V8L0 14L-2.6 8Z','#335e8b',ink(2));
 var A=[-27,-102,-53,-84,-36,-70],B=[27,-102,48,-64,14,-66];set(a0,'d',Q(A));set(a1,'d',Q(B));at(h0,-36,-70);at(h1,14,-66);
 at(board,-14,-74,' rotate(-5)');at(strip,-13,-55);
 var open=0;
 function unroll(v){open=v;set(strip,'opacity',v>0?1:0);set(strip,'transform','translate(-13 -55) scale(1 '+r1(Math.max(.02,v)*100)/100+')')}
 onK(function(k){var e=io(seg(k,.5,.95));set(mouth,'d',Q(mix([-6,-108,0,-111,6,-108],[-8,-111,0,-103,8,-111],e)));set(ticks,'opacity',seg(k,.7,.95));set(marks,'opacity',1);unroll(open)});
 c.idle=function(t,k,dt){var p=t%3.4,tap=p<1.6?Math.abs(Math.sin(p*Math.PI*2.5)):0;tap*=1-seg(k,.3,.7);putShoe(s2,R,1,-tap*22);set(pn,'transform','translate('+r1(15+Math.sin(t*5)*(p>2?2:0))+' '+r1(-69)+') rotate(-52)');set(fc,'transform','translate('+r1(p>2.2?-3:0)+' '+r1(p>2.2?1.5:0)+')')};
 c.still=function(){putShoe(s2,R,1,-14*(1-seg(S_k,.3,.7)));set(pn,'transform','translate(15 -69) rotate(-52)')};
 c.dur=.8;c.react=function(u,k){if(k>.5){unroll(0);at(board,-14,-74-Math.sin(Math.min(1,u)*Math.PI)*10,' rotate(-5)');return}unroll(S.out(Math.min(1,u)))};
 c.close=function(){unroll(0)};
 c.head=[0,-162];c.face=[0,-125];return c}

/* 6. manager: drop shape, rose, at the door, hand to the brow */
function manager(par){var c=person(par,'manager',1.75,9.1,[-62,-188,60,8]),o=c.g,T='#e4c2c9',SH='#c2919d';
 shadow(o,34);
 var L=[-11,-48,-15,-28,-13,-4],R=[11,-48,19,-30,14,-4],l1=limb(o),l2=limb(o),s1=shoe(o),s2=shoe(o);set(l1,'d',Q(L));set(l2,'d',Q(R));putShoe(s1,L,-1);putShoe(s2,R,1);
 var a0=limb(o);
 var body='M3-146C4-133 35-108 35-77C35-56 20-44 0-44C-20-44-35-56-35-77C-35-105-6-128 3-146Z';
 blob(o,body,T,SH,'M3-146C-6-128-35-105-35-77C-35-56-20-44 0-44C13-44 24-49 30-58C23-51 14-49 5-49C-13-49-26-61-26-79C-26-103-8-124 3-146Z');
 path(o,'M-34.8-79L-15-72L0-53L15-72L34.8-79L35-77C35-56 20-44 0-44C-20-44-35-56-35-77Z','#98506a',ink(2.4));path(o,'M-15-72L-8-60L0-53L8-60L15-72','none',ink(2.2,'#f3dde1'));circ(o,1,-49,2.4,'#f3dde1');
 path(o,body,'none',ink(3));shine(o,'M13-117q14 13 17 29','#f6e3e7');
 var fc=g(o);cheeks(fc,0,-82,19,SH);eyes(c,fc,[[-9,-91],[9,-91]]);var mouth=path(fc,'M0 0','none',ink(2.8));
 var h0=hand(o,T),rep=g(o),a1=limb(o),h1=hand(o,T),flat=g(o);
 path(flat,'M-13 1C-12-5 4-7 12-4C17-2 16 4 10 5L-8 5C-12 5-14 4-13 1Z',T,ink(2.6));
 rect(rep,-17,-22,34,43,'#fff',{rx:3,stroke:INK,'stroke-width':2.6});path(rep,'M-11-14h17','none',ink(2.2,'#5b7398'));[[-11,10,'#adc7e0'],[-3,17,'#7c9fc6'],[5,23,'#335e8b']].forEach(function(b){rect(rep,b[0],14-b[1],6,b[1],b[2])});path(rep,'M-12 14h25','none',ink(1.6));
 var qm=g(o),qd='M-9-9C-9-21 12-22 12-10C12-2 2-2 2 7';path(qm,qd,'none',ink(11));path(qm,qd,'none',{stroke:'#fff','stroke-width':5,'stroke-linecap':'round',fill:'none'});circ(qm,2,19,5,'#fff',ink(3));
 var A0=[-31,-74,-59,-62,-30,-52],A1=[-31,-70,-64,-66,-56,-106],wag=0;
 var waves=path(o,'M-68-116q-6 8-3 18M-75-121q-10 14-4 29','none',ink(2.4,'#dff1ec'));
 var B0=[29,-80,62,-98,23,-104],B1=[32,-76,50,-52,50,-70],e=0,hop=0,bob=0,look=0;
 function pose(){var l=mix(A0,A1,e);l[4]=r1(l[4]+wag*e);set(a0,'d',Q(l));at(h0,l[4],l[5]);set(waves,'opacity',seg(e,.7,1));
  var b=mix(B0,B1,e);b[4]=r1(b[4]+look*2*(1-e));set(a1,'d',Q(b));at(h1,b[4],b[5]);set(h1,'opacity',e>.5?1:0);set(flat,'opacity',e>.5?0:1);at(flat,b[4]-9,b[5]-1,' rotate(-10)');
  at(rep,b[4]+9,b[5]-14,' rotate(7)');set(rep,'opacity',seg(e,.45,.8));
  at(qm,4,-173+bob-hop,' rotate('+r1(9+hop*.25)+')');set(qm,'opacity',1-seg(e,0,.4))}
 onK(function(k){e=io(seg(k,.5,.95));set(mouth,'d',Q(mix([-6,-75,0,-79,6,-75],[-8,-78,0,-69,8,-78],e)));pose()});
 c.idle=function(t){var p=t%5;wag=p<2?Math.sin(t*7)*4:0;look=p<1.6?-1:p<2.5?0:p<4.1?1:0;bob=Math.sin(t*2.1)*3;var cur=c.look||0;cur+=(look-cur)*.08;c.look=cur;set(fc,'transform','translate('+r1(cur*6*(1-e*.7))+' 0)');pose()};
 c.still=function(){hop=0;bob=0;look=0;wag=0;set(fc,'transform','translate(-3 0)');pose()};
 c.dur=1.1;c.react=function(u,k){var v=u>=1?0:Math.abs(Math.sin(u*Math.PI*3))*(1-u*.55);if(k>.5){at(rep,59,-84-v*12,' rotate(7)');return}hop=v*24;pose()};
 c.head=[0,-150];c.face=[0,-88];c.flight=[[-20,-228,30,-184]];return c}
var S_k=0;

/* ---------- the room ---------- */
var flows=[],flyers=[],clockA=0,hands,noise,monitors=[];
function build(){
 svg.textContent='';
 /* the room is drawn once on a working sheet, then cut into stacked layers (back to front) so that only what moves is repainted */
 var sheet=el('svg',{viewBox:'0 0 1200 820',width:1200,height:820,style:'position:absolute;visibility:hidden'},svg),
  layer=function(name,box_){var o=g(sheet);layers.push({name:name,g:o,box:box_});return o};
 var room=layer('back');
 /* ground shadow and slab */
 face(room,[[2.6,2.6,-1.7],[9.6,2.6,-1.7],[9.6,9.6,-1.7],[2.6,9.6,-1.7]],'#162b49',{opacity:.75});
 face(room,[[-.3,10,0],[10,10,0],[10,10,-.6],[-.3,10,-.6]],'#3f608b');
 face(room,[[10,-.3,0],[10,10,0],[10,10,-.6],[10,-.3,-.6]],'#4c6f9b');
 face(room,[[-.3,-.3,0],[10,-.3,0],[10,10,0],[-.3,10,0]],'#6d93c0');
 for(var i=2;i<10;i+=2){path(room,'M'+P(i,0,0)+'L'+P(i,10,0),'none',{stroke:'#668bb8','stroke-width':1.2});path(room,'M'+P(0,i,0)+'L'+P(10,i,0),'none',{stroke:'#668bb8','stroke-width':1.2})}
 /* walls, with a cut thickness */
 face(room,[[0,0,0],[0,10,0],[0,10,4.6],[0,0,4.6]],'#8fb0d4');
 face(room,[[0,0,0],[10,0,0],[10,0,4.6],[0,0,4.6]],'#7ea2ca');
 face(room,[[0,0,0],[0,10,0],[0,10,.2],[0,0,.2]],'#6c8fb9');face(room,[[0,0,0],[10,0,0],[10,0,.2],[0,0,.2]],'#5f83ae');
 face(room,[[-.3,10,-.6],[0,10,-.6],[0,10,4.6],[-.3,10,4.6]],'#6d8fb8');
 face(room,[[10,-.3,-.6],[10,0,-.6],[10,0,4.6],[10,-.3,4.6]],'#8fb0d4');
 face(room,[[-.3,-.3,4.6],[10,-.3,4.6],[10,0,4.6],[0,0,4.6],[0,10,4.6],[-.3,10,4.6]],'#a9c4e2');
 path(room,'M'+P(0,0,0)+'L'+P(0,0,4.6),'none',{stroke:'#6c8fb9','stroke-width':1.5});
 door(room);whiteboard(room);wallStuff(room);
 whiteboardNotes(layer('notes'));clock(layer('clock'));wallScreen(layer('screen'));
 var floorG=layer('floor',[198,190,1002,622]);
 ledgerGlow(floorG);
 floorLines(floorG);floorThings(floorG);
 /* the moving atoms get a sheet of their own, so the lines and strands under them are painted once */
 var dotsG=layer('dots',[198,190,1002,622]);flows.forEach(function(f){f.dots.forEach(function(e){dotsG.appendChild(e)})});
 plant(layer('plant'));leftDesk(layer('desk1'));deskAnalyst(layer('desk2'));cabinets(layer('cabinets'));
 beam(layer('beam',[560,100,840,260]));
 var person_=function(f){var o=layer('who');var c=f(o),h=[c.hit].concat(c.flight||[]);
  layers[layers.length-1].box=[c.X+Math.min.apply(0,h.map(function(r){return r[0]}))-30,c.Y+Math.min.apply(0,h.map(function(r){return r[1]}))-30,c.X+Math.max.apply(0,h.map(function(r){return r[2]}))+30,c.Y+Math.max.apply(0,h.map(function(r){return r[3]}))+30]};
 person_(analyst);
 column(layer('column',[555,196,645,440]));
 sideStacks(layer('stacks'));
 person_(manager);person_(auditor);person_(accountant);
 var screensBack=layer('banks');person_(treasurer);bankScreens(screensBack);
 printer(layer('printer'));
 person_(controller);
 makeFlyers(layer('air',[200,0,1000,650]));
 order=['accountant','analyst','treasurer','controller','auditor','manager'];
}
var layers=[];
/* give every layer its own small drawing, sized to what it can ever show */
function cut(){
 var grow=function(a,b){return a?[Math.min(a[0],b.x),Math.min(a[1],b.y),Math.max(a[2],b.x+b.width),Math.max(a[3],b.y+b.height)]:[b.x,b.y,b.x+b.width,b.y+b.height]},found=[];
 [1,0].forEach(function(v){S_k=v;morph.forEach(function(f){f(v)});layers.forEach(function(l,i){if(!l.box)found[i]=grow(found[i],l.g.getBBox())})});
 var sheet=svg.firstChild;
 layers.forEach(function(l,i){if(!l.box)l.box=[found[i][0]-14,found[i][1]-14,found[i][2]+14,found[i][3]+14];l.svg=el('svg',{'class':'l-'+l.name,focusable:'false'},svg);l.svg.appendChild(l.g);layers[l.name]=l});
 svg.removeChild(sheet)}
function showLayers(){var f=function(n,v){var l=layers[n];if(l)set(l.svg,'visibility',v?'visible':'hidden')};f('beam',k>.4);f('column',k>.1);f('air',k>0&&k<1);f('dots',k>.8)}

function door(par){var o=onL(par,0,9.55,3.35);
 rect(o,-4,-4,62,138,'#c8daee',ink(1.6,EDGE));rect(o,2,2,50,132,'#223f66');
 path(o,'M2 2L38 11V140L2 134Z','#5c81ad',ink(1.8,EDGE));path(o,'M9 16L31 21V62L9 58ZM9 72L31 76V122L9 119Z','none',ink(1.6,'#46689a'));circ(o,31,70,3,'#dff1ec',ink(1.4));}
function whiteboard(par){var o=onL(par,0,5.4,3.9);
 rect(o,-5,-5,160,104,'#c8daee',ink(1.8,EDGE));rect(o,0,0,150,94,'#f4f8fd',ink(1,'#b9cbe4'));rect(o,28,99,96,6,'#a9c4e2',ink(1.4,EDGE));
 [[40,'#a55a3f'],[58,'#335e8b'],[76,'#37725f']].forEach(function(m){rect(o,m[0],96,13,4,m[1],{rx:1.5})});
}
function whiteboardNotes(par){var o=onL(par,0,5.4,3.9);
 var scr=g(o);path(scr,'M8 10q20-7 40 1t36-1M92 88q16-6 30-1t20-4','none',ink(1.6,'#8ea5c6'));path(scr,'M118 12q14 4 22 20m-1-9l1 9l-9-2','none',ink(1.6,'#a55a3f'));
 var neat=g(o,{opacity:0});[62,48,70,54,66,40].forEach(function(w,i){var y=11+i*14.4;path(neat,'M30 '+y+'h'+w,'none',ink(4,'#b9cbe4'));path(neat,'M122 '+y+'l4 4l8-9','none',ink(2.6,'#37725f'));if(i<5)path(neat,'M8 '+(y+7.2)+'H142','none',{stroke:'#dbe6f4','stroke-width':1})});
 var cols=['#ead7a6','#e4c2c9','#afcdbd','#adc7e0','#ead7a6','#c9c4e2','#e6bfa8'],notes=[],keep=[2,7,9,14,16,22],nk=0;
 for(var i=0;i<30;i++){var c=i%6,r=i/6|0,x=7+c*23.5+(rnd()-.5)*10,y=6+r*16.4+(rnd()-.5)*8,rot=(rnd()-.5)*22,n=g(o),isKeep=keep.indexOf(i)>-1;
  rect(n,-10,-8.5,20,17,cols[(i*3+r)%7],{stroke:EDGE,'stroke-width':1});path(n,'M-6-3h11M-6 1h8'+(i%3?'M-6 5h10':''),'none',ink(1.3,'#53698c'));
  notes.push({g:n,x:x+3,y:y+3,rot:rot,keep:isKeep,to:isKeep?[17,11+(nk++)*14.4]:null,d:rnd()})}
 onK(function(k){set(scr,'opacity',1-seg(k,.2,.5));set(neat,'opacity',seg(k,.6,.9));notes.forEach(function(n){var e=io(seg(k,.08+n.d*.3,.5+n.d*.3)),x,y,rot,op=1,sc=1;
   if(n.keep){x=lerp(n.x,n.to[0],e);y=lerp(n.y,n.to[1],e);rot=n.rot*(1-e);sc=1-.42*e}else{x=n.x+(n.d-.5)*18*e;y=n.y+150*e*e;rot=n.rot+(n.d-.5)*220*e;op=1-seg(e,.65,1)}
   set(n.g,'transform','translate('+r1(x)+' '+r1(y)+') rotate('+r1(rot)+') scale('+r1(sc*100)/100+')');set(n.g,'opacity',r1(op*100)/100)})});}
function clock(par){var o=onL(par,0,6.45,3.85);
 circ(o,0,0,24,'#eef4fb',ink(3.4));circ(o,0,0,18.5,'none',{stroke:'#c8daee','stroke-width':1});
 for(var i=0;i<12;i++){var a=i*Math.PI/6,l=i%3?15.5:13.5;path(o,'M'+r1(Math.sin(a)*l)+' '+r1(-Math.cos(a)*l)+'L'+r1(Math.sin(a)*18)+' '+r1(-Math.cos(a)*18),'none',ink(i%3?1.2:2.2))}
 var hh=path(o,'M0 2V-9','none',ink(3.4)),mm=path(o,'M0 3V-15','none',ink(2.4));circ(o,0,0,2.6,'#a55a3f',ink(1.4));hands=[hh,mm];
 var blur=path(o,'M27-9q4 8 1 17M31-14q6 13 2 26','none',ink(2,'#dff1ec'));onK(function(k){set(blur,'opacity',1-seg(k,.1,.6))});}
function setClock(){set(hands[0],'transform','rotate('+r1((clockA/12+300)%360)+')');set(hands[1],'transform','rotate('+r1(clockA%360)+')')}
function wallStuff(par){
 /* month-end calendar */
 var o=onR(par,.45,0,3.75);rect(o,0,0,44,48,'#f4f8fd',ink(1.6,EDGE));rect(o,0,0,44,12,'#335e8b',ink(1.6,EDGE));path(o,'M10-4v8M34-4v8','none',ink(2.4));
 for(var i=0;i<31;i++)rect(o,4+(i%7)*5.4,16+(i/7|0)*6,3.4,3.4,'#9db2cf');circ(o,4+2*5.4+1.7,16+4*6+1.7,5.4,'none',{stroke:'#a55a3f','stroke-width':2.2});
 /* a shelf of binders */
 box(par,2.2,0,3.35,2.1,.34,.1,['#c8daee','#8fadd3','#a9c4e2']);
 var bx=2.28;[['#dbe7f5',.2,.72],['#335e8b',.2,.72],['#adc7e0',.22,.62],['#dbe7f5',.18,.68],['#625d9b',.2,.7],['#afcdbd',.22,.6]].forEach(function(b){box(par,bx,.04,3.45,b[1],.26,b[2],[b[0],b[0],b[0]],1.6);var f=onR(par,bx,.3,3.45+b[2]);rect(f,1.5,6,b[1]*38-3,8,'#fff',{opacity:.85});bx+=b[1]+.035});
 var lean=onR(par,bx+.08,.3,4.05);path(lean,'M3 0L11 2L7 24L-1 22Z','#e6bfa8',ink(1.6,EDGE));}
function wallScreen(par){var o=onR(par,4.9,0,4.42);
 rect(o,-5,-5,150,96,'#1c3357',{rx:5,stroke:INK,'stroke-width':3});rect(o,0,0,140,86,'#12233d');
 var sw=g(o);noise=g(sw);noise.frames=[0,1,2].map(function(n){var f=g(noise,n?{display:'none'}:{}),dd=['','','',''];
  for(var i=0;i<100;i++){var w=r1(3+rnd()*14);dd[i%4]+='M'+r1(2+rnd()*(136-w))+' '+r1(2+rnd()*79)+'h'+w+'v2.2h'+(-w)+'z'}
  ['#4c6a96','#7f9cc4','#2f4a74','#b7cbe8'].forEach(function(c,j){path(f,dd[j],c)});return f});
 var band=rect(sw,0,30,140,13,'#b7cbe8',{opacity:.16});noise.band=band;
 var ch=g(sw,{opacity:0}),b=D.aging().bucket,mx=Math.max.apply(0,b),cols=['#aadece','#a0c8e8','#c8c2e8','#ecd6a0','#e8b8a0','#e8bcc6'],bars=[];
 [18,36,54].forEach(function(y){path(ch,'M8 '+y+'H120','none',{stroke:'#213a62','stroke-width':1})});
 b.forEach(function(v,i){var h=Math.max(6,v/mx*66),r=rect(ch,10+i*18,74,13,0,cols[i],{rx:1.5});bars.push({r:r,h:h})});
 path(ch,'M6 74.5H120','none',ink(1.6,'#dff1ec'));
 onK(function(k){set(noise,'opacity',1-seg(k,.55,.7));set(band,'opacity',.16*(1-seg(k,.55,.7)));set(ch,'opacity',seg(k,.6,.72));bars.forEach(function(x,i){var e=io(seg(k,.66+i*.025,.86+i*.025));set(x.r,'height',r1(x.h*e));set(x.r,'y',r1(74-x.h*e))})})}

/* ---- floor: lines, loose sheets, cables, printer ribbon ---- */
var COL=[4.75,4.75],COLH=4.05;
function floorLines(par){var c=COL,routes=[
 ['accountant',[[3.5,8.75],[3.5,6.6],[c[0],6.6],c],'#e8b8a0'],
 ['analyst',[[5.75,2.0],[5.75,c[1]],c],'#a0c8e8'],
 ['treasurer',[[9.05,5.5],[7.4,5.5],[7.4,c[1]],c],'#ecd6a0'],
 ['controller',[[7.75,9.35],[7.75,7.4],[5.75,7.4],[5.75,c[1]],c],'#aadece'],
 ['auditor',[[9.35,2.35],[9.35,3.7],[6.6,3.7],[6.6,c[1]],c],'#c8c2e8'],
 ['manager',[[1.75,9.1],[1.75,5.7],[3,5.7],[3,c[1]],c],'#e8bcc6'],
 ['desk',[[1.4,3.7],[c[0],3.7],c],'#dff1ec']];
 routes.forEach(function(r,i){var pl=poly(rounded(r[1],.55)),o=g(par),under=path(o,dOf(pl.p),'none',{stroke:r[2],'stroke-width':8,opacity:.18,'stroke-linejoin':'round','stroke-linecap':'round'}),
   line=path(o,dOf(pl.p),'none',{stroke:r[2],'stroke-width':2.4,'stroke-linejoin':'round','stroke-linecap':'round'});
  var len=Math.ceil(pl.len+4);[under,line].forEach(function(p){p.setAttribute('stroke-dasharray',len+' '+len)});
  var lay=weave(o,pl);
  var end=pl.p[0],node=g(o);oval(node,end[0],end[1],9,4.5,'none',{stroke:r[2],'stroke-width':2});
  var dots=[circ(o,0,0,3.8,r[2]),circ(o,0,0,3.8,'#fff')];
  flows.push({pl:pl,dots:dots,off:i*.37,id:r[0],col:r[2]});
  onK(function(k){var t=io(seg(k,.04+i*.015,.48+i*.015));set(under,'stroke-dashoffset',r1(len*(1-t)));set(line,'stroke-dashoffset',r1(len*(1-t)));lay(io(seg(k,.5+i*.02,.88+i*.02)));set(o,'opacity',t>0?1:0);set(node,'opacity',seg(k,.3,.5));set(dots[0],'opacity',seg(k,.82,1));set(dots[1],'opacity',seg(k,.82,1))})})}
function floorThings(par){
 /* cables: tangled, then straight */
 var cables=[
  {a:[[1.2,4.9],[2.4,5.2],[2.0,3.9],[3.2,4.6],[2.5,5.6],[3.6,5.1],[3.1,3.6],[4.4,4.3]],b:[[1.2,4.9],[1.65,4.9],[2.1,4.9],[2.55,4.9],[3,4.9],[3.45,4.9],[3.9,4.9],[4.5,4.9]]},
  {a:[[3.6,1.6],[4.4,2.9],[3.2,2.8],[3.9,1.9],[4.6,3.4],[3.4,3.7],[4.2,4.1],[4.6,4.5]],b:[[4.4,1.6],[4.4,2],[4.4,2.4],[4.4,2.8],[4.4,3.2],[4.4,3.6],[4.4,4],[4.4,4.5]]},
  {a:[[9.1,6.9],[8.1,6.1],[8.9,5.9],[7.9,6.9],[7.2,5.7],[8.1,5.5],[6.4,5.6],[5,5.1]],b:[[9.1,6.9],[8.5,6.9],[8,6.9],[8,6.2],[8,5.15],[7,5.15],[6,5.15],[5,5.15]]}];
 cables.forEach(function(c){var p=path(par,'M0 0','none',ink(2.6,'#1f3a60'));onK(function(k){var e=io(seg(k,.2,.75));set(p,'d',curve(c.a.map(function(q,i){var x=lerp(q[0],c.b[i][0],e),y=lerp(q[1],c.b[i][1],e);return[X(x,y),Y(x,y,0)]})));set(p,'opacity',r1((1-.45*e)*100)/100)})});
 /* printer ribbon */
 var mid=[[9.1,7.25],[8.5,7.5],[7.8,6.8],[7.0,7.35],[6.3,6.75],[6.8,6.0],[6.0,5.8],[5.3,6.3],[5.5,7.0],[5.0,7.4]],dense=[];
 for(var i=0;i<mid.length-1;i++){var a=mid[i-1]||mid[i],b=mid[i],c=mid[i+1],e=mid[i+2]||c;for(var j=0;j<6;j++){var t=j/6,t2=t*t,t3=t2*t;dense.push([0,1].map(function(q){return .5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-e[q])*t2+(3*b[q]-a[q]-3*c[q]+e[q])*t3)}))}}
 dense.push(mid[mid.length-1]);
 var L=[],R=[];dense.forEach(function(p,i){var q=dense[i+1]||p,o=dense[i-1]||p,dx=q[0]-o[0],dy=q[1]-o[1],l=Math.hypot(dx,dy)||1,nx=-dy/l*.24,ny=dx/l*.24;L.push([X(p[0]+nx,p[1]+ny),Y(p[0]+nx,p[1]+ny,.02)]);R.push([X(p[0]-nx,p[1]-ny),Y(p[0]-nx,p[1]-ny,.02)])});
 var rib=g(par),parts=[];for(i=0;i<L.length-1;i+=6){var seg_=g(rib),to=Math.min(L.length-1,i+6),Ls=L.slice(i,to+1),Rs=R.slice(i,to+1);
  path(seg_,dOf(Ls.concat(Rs.slice().reverse()))+'Z','#f4f8fd');path(seg_,dOf(Ls),'none',ink(1.8));path(seg_,dOf(Rs),'none',ink(1.8));
  for(j=1;j<Ls.length-1;j+=2){path(seg_,'M'+r1(lerp(Ls[j][0],Rs[j][0],.2))+' '+r1(lerp(Ls[j][1],Rs[j][1],.2))+'L'+r1(lerp(Ls[j][0],Rs[j][0],j%4===1?.8:.6))+' '+r1(lerp(Ls[j][1],Rs[j][1],j%4===1?.8:.6)),'none',ink(1.6,'#7d93b3'))}
  parts.push({g:seg_,x:(Ls[3]||Ls[0])[0],y:(Ls[3]||Ls[0])[1]})}
 var n=parts.length;parts.forEach(function(p,i){papers.push({g:p.g,cx:p.x,cy:p.y,t0:.12+(n-1-i)*.035,atoms:1,h:0})});
 /* loose sheets */
 [[2.6,7.4,12],[2.2,6.9,-30],[6.3,8.6,24],[5.6,9.2,-14],[6.9,2.6,38],[7.9,4.1,-22],[3.2,2.7,55],[8.4,8.7,8],[5.1,5.9,-40],[2.9,9.4,30],[9.4,8.9,-34]].forEach(function(s,i){
  var f=onF(par,s[0],s[1],.02),o=g(f),h=g(o,{transform:'rotate('+s[2]+')'});rect(h,-12,-15,24,30,'#f4f8fd',ink(1.6));path(h,'M-7-8h14M-7-3h14M-7 2h9'+(i%2?'M-7 7h12':''),'none',ink(1.4,'#7d93b3'));
  papers.push({g:o,cx:X(s[0],s[1]),cy:Y(s[0],s[1],0),t0:.1+((i*5)%11)*.025,atoms:1,h:0,flat:true})});}

/* ---- furniture ---- */
var WOOD=['#eef4fb','#a9c4e2','#c8daee'],LEG=['#8fadd3','#4c6f9b','#6d8fb8'];
function desk(par,x,y,w,dp,h){var t=.16;
 [[x+.06,y+.06],[x+w-.2,y+.06],[x+.06,y+dp-.2],[x+w-.2,y+dp-.2]].forEach(function(p){box(par,p[0],p[1],0,.14,.14,h-t,LEG,1.2)});
 box(par,x,y,h-t,w,dp,t,WOOD)}
function cup(par,x,y,z,col){var px=X(x,y),py=Y(x,y,z),o=g(par);path(o,'M'+(px+7)+' '+(py-12)+'q8 0 7 6t-8 5','none',ink(2.4));path(o,'M'+(px-8)+' '+(py-14)+'V'+(py-2)+'q8 5 16 0V'+(py-14),col,ink(2.4));oval(o,px,py-14,8,3.6,'#6b4a3a',ink(2));return o}
function leftDesk(par){var o=g(par);
 desk(o,.22,2.3,1.45,3.5,1.35);
 /* monitor facing into the room */
 box(o,.62,3.55,1.35,.34,.5,.06,['#35577f','#1f3a60','#2b4a73'],1.6);box(o,.72,3.74,1.4,.1,.12,.4,['#35577f','#1f3a60','#2b4a73'],1.4);
 box(o,.68,3.0,1.72,.14,1.6,1.05,['#45699a','#1f3a60','#2b4a73'],2);
 var s=onL(o,.82,4.52,2.69);rect(s,0,0,55,34,'#dfeaf6');for(var i=0;i<5;i++){path(s,'M5 '+(6+i*6)+'h14M23 '+(6+i*6)+'h10M37 '+(6+i*6)+'h13','none',ink(1.8,'#7d93b3'))}
 var cells=rect(s,21,16,15,6,'none',{stroke:'#a55a3f','stroke-width':1.8});
 var ok=g(s);rect(ok,0,0,55,34,'#dfeaf6');path(ok,'M19 17l7 7l12-14','none',ink(4,'#37725f'));
 onK(function(k){set(ok,'opacity',seg(k,.65,.85))});
 /* keyboard, cup, phone */
 var kb=onF(o,1.38,3.3,1.36);rect(kb,-8,0,16,40,'#c8daee',ink(1.4,EDGE));path(kb,'M-3 4v32M3 4v32','none',ink(1,'#7d93b3'));
 cup(o,1.35,5.3,1.35,'#f4f8fd');
 tower(o,.72,2.72,1.35,15,.2);tower(o,1.2,2.55,1.35,7,.26);tower(o,.7,5.25,1.35,10,.3);
 /* drawers under the desk */
 box(o,.35,4.75,0,1.15,.9,1.1,['#c8daee','#8fadd3','#b9cde6']);var f=onL(o,1.5,5.65,1.1);path(f,'M3 13h28M3 27h28','none',ink(1.4,EDGE));path(f,'M12 7h10M12 21h10M12 35h10','none',ink(2.6,EDGE));}
function deskAnalyst(par){var o=g(par);
 desk(o,1.85,.25,4.3,1.3,1.4);
 [[2.15,'m0'],[4.45,'m1']].forEach(function(m){var x=m[0],w=1.55;
  box(o,x+.55,.55,1.4,.46,.34,.05,['#35577f','#1f3a60','#2b4a73'],1.6);box(o,x+.72,.64,1.45,.12,.08,.4,['#35577f','#1f3a60','#2b4a73'],1.4);
  box(o,x,.62,1.78,w,.14,1.18,['#45699a','#22395e','#2b4a73'],2.4);
  var s=onR(o,x+.07,.765,2.88);rect(s,0,0,w*38-5.4,39,'#dfeaf6');
  var l=g(s);rect(l,4,4,22,4,'#335e8b');for(var i=0;i<4;i++){path(l,'M5 '+(14+i*6.5)+'h'+(14+(i*7)%11)+'M34 '+(14+i*6.5)+'h'+(9+(i*5)%9),'none',ink(1.8,'#7d93b3'))}
  monitors.push({x:X(x+w/2,.765),y:Y(x+w/2,.765,2.36)});});
 var kb=onF(o,3.9,1.05,1.41);rect(kb,0,0,44,15,'#c8daee',ink(1.4,EDGE));path(kb,'M4 5h36M4 10h36','none',ink(1,'#7d93b3'));
 cup(o,2.15,1.25,1.4,'#e6bfa8');tower(o,6.0,1.25,1.4,4,.34);}
function cabinets(par){var o=g(par),C=['#dbe7f5','#8fadd3','#b9cde6'];
 [7.55,8.65].forEach(function(x,n){box(o,x,.08,0,1.02,.82,2.05,C);
  var f=onR(o,x,.9,2.05);for(var i=0;i<3;i++){rect(f,3,4+i*26,32.5,23,'#a9c4e2',ink(1.4,EDGE));rect(f,13,8+i*26,13,4,'#f4f8fd',ink(1,EDGE));path(f,'M14 16h11','none',ink(2.8,EDGE))}
  /* an open drawer with sheets sticking out */
  var dz=n?.2:1.5,op=g(o),sh=g(op);
  var back=onR(sh,x+.12,1.06,dz+.38);[[3,-16,-7],[10,-22,4],[17,-14,10],[22,-19,-3]].forEach(function(p){rect(back,p[0],p[1],12,22,'#f4f8fd',{stroke:INK,'stroke-width':1.5,transform:'rotate('+p[2]+' '+(p[0]+6)+' '+p[1]+')'})});
  box(op,x+.08,.9,dz,.86,.46,.38,['#35577f','#a9c4e2','#8fadd3']);op.insertBefore(box(op,x+.08,.9,dz,.86,.46,.02,['#35577f','#a9c4e2','#8fadd3']),sh);op.appendChild(sh);
  var front=box(op,x+.08,1.34,dz,.86,.08,.42,['#c8daee','#a9c4e2','#c8daee']);var ff=onR(front,x+.08,1.42,dz+.42);path(ff,'M10 8h13','none',ink(2.8,EDGE));
  onK(function(k){var e=io(seg(k,.35+n*.1,.65+n*.1));set(op,'transform','translate('+r1(20*e)+' '+r1(-10*e)+')');set(op,'opacity',r1(1-seg(e,.75,1)))});
  papers.push({g:null,cx:X(x+.5,1.2),cy:Y(x+.5,1.2,dz+.7),t0:.28+n*.08,atoms:3,h:0})});
 box(o,8.9,.2,2.05,.6,.5,.3,['#adc7e0','#5d83b0','#7ea2ca']);
}
function sideStacks(par){tower(par,.72,6.6,0,11,.22);}
function printer(par){var o=g(par),x=9.0,y=6.85;
 box(o,x,y,0,.92,.85,.72,['#f4f8fd','#a9c4e2','#dbe7f5'],1.8);
 box(o,x+.08,y+.07,.72,.76,.5,.2,['#dbe7f5','#8fadd3','#c8daee'],1.6);
 var back=onR(o,x+.18,y+.22,1.5);var sheet=g(back);rect(sheet,0,0,20,26,'#fff',ink(1.6));path(sheet,'M4 6h12M4 11h12M4 16h8','none',ink(1.3,'#7d93b3'));
 var f=onL(o,x+.92,y+.74,.5);rect(f,0,0,26,8,'#22395e',{rx:2});
 var led=circ(o,X(x+.25,y+.85),Y(x+.25,y+.85,.5),3,'#a55a3f',ink(1.4));
 onK(function(k){set(sheet,'opacity',1-seg(k,.1,.4));set(led,'fill',k>.6?'#aadece':'#a55a3f')});}
function plant(par){var px=X(.8,.85),py=Y(.8,.85,0),o=g(par);
 oval(o,px-4,py+1,21,8,INK,{opacity:.18});
 var leaves=[[[-4,-40],[-30,-82],[-44,-34]],[[2,-42],[26,-88],[46,-42]],[[-2,-44],[-6,-104],[-26,-68]],[[3,-42],[12,-70],[30,-16]],[[-3,-40],[-14,-66],[-30,-10]]],
     up=[[[-4,-42],[-18,-80],[-28,-94]],[[2,-44],[18,-84],[30,-92]],[[0,-46],[-1,-92],[2,-122]],[[3,-42],[22,-60],[34,-66]],[[-3,-42],[-22,-58],[-34,-64]]],fills=['#37725f','#4f8e77','#6aa58c','#5a9880','#47856f'];
 var stems=g(o),list=leaves.map(function(l,i){var s=path(stems,'M0 0','none',ink(3,'#1f4d3f')),lf=g(stems);path(lf,'M0 0C8-11 22-10 30 0C22 10 8 11 0 0Z',fills[i],ink(2.4));path(lf,'M2 0H22','none',ink(1.4,'#2b5c4c'));return{s:s,lf:lf}});
 path(o,'M'+(px-17)+' '+(py-36)+'L'+(px-12)+' '+(py-3)+'q12 7 24 0L'+(px+17)+' '+(py-36),'#c8876a',ink(3));path(o,'M'+(px-17)+' '+(py-36)+'q17 8 34 0v6q-17 8-34 0Z','#a55a3f',ink(2.4));oval(o,px,py-36,17,6,'#6b4a3a',ink(2.6));
 onK(function(k){var e=io(seg(k,.5,.95));list.forEach(function(x,i){var a=leaves[i],b=up[i],m=a.map(function(p,j){return[px+lerp(p[0],b[i===i?j:j][0],e),py+lerp(p[1],b[j][1],e)]});
   set(x.s,'d','M'+px+' '+(py-34)+'Q'+r1(m[1][0])+' '+r1(m[1][1])+' '+r1(m[2][0])+' '+r1(m[2][1]));var dx=m[2][0]-m[1][0],dy=m[2][1]-m[1][1];set(x.lf,'transform','translate('+r1(m[2][0]-dx*.18)+' '+r1(m[2][1]-dy*.18)+') rotate('+r1(Math.atan2(dy,dx)*180/Math.PI)+')')})})}

/* ---- the ledger column and the line up to the wall screen ---- */
var colDots=[],beamDots=[],beamPl,colPl;
function ledgerGlow(par){var px=X(COL[0],COL[1]),py=Y(COL[0],COL[1],0),o=g(par);
 oval(o,px,py+2,56,28,'#dff1ec',{opacity:.09});oval(o,px,py+2,38,19,'#dff1ec',{opacity:.14});
 onK(function(k){set(o,'opacity',seg(k,.15,.45))})}
function column(par){var o=g(par),x=COL[0]-.27,y=COL[1]-.27,w=.54,px=X(COL[0],COL[1]);
 var glow=[path(o,'M0 0','none',{stroke:'#dff1ec','stroke-width':16,opacity:.1,'stroke-linejoin':'round'}),path(o,'M0 0','none',{stroke:'#dff1ec','stroke-width':8,opacity:.2,'stroke-linejoin':'round'})];
 var fl=path(o,'M0 0','#b4ddd5',ink(1.6,'#37725f')),fr=path(o,'M0 0','#dff1ec',ink(1.6,'#37725f')),top=path(o,'M0 0','#fff',ink(1.6,'#37725f')),rows=path(o,'M0 0','none',{stroke:'#37725f','stroke-width':1.3,opacity:.55});
 colDots=[0,1,2].map(function(){return circ(o,px,0,3.6,'#37725f')});
 colPl=poly([[px,Y(COL[0],COL[1],0)],[px,Y(COL[0],COL[1],COLH)]]);
 onK(function(k){var h=COLH*io(seg(k,.14,.5));set(o,'opacity',h>0.02?1:0);
  var a=function(q,r,z){return P(q,r,z)};
  set(fl,'d','M'+a(x,y+w,h)+'L'+a(x+w,y+w,h)+'L'+a(x+w,y+w,0)+'L'+a(x,y+w,0)+'Z');
  set(fr,'d','M'+a(x+w,y,h)+'L'+a(x+w,y+w,h)+'L'+a(x+w,y+w,0)+'L'+a(x+w,y,0)+'Z');
  set(top,'d','M'+a(x,y,h)+'L'+a(x+w,y,h)+'L'+a(x+w,y+w,h)+'L'+a(x,y+w,h)+'Z');
  var out='M'+a(x,y+w,0)+'L'+a(x,y+w,h)+'L'+a(x,y,h)+'L'+a(x+w,y,h)+'L'+a(x+w,y,0);glow.forEach(function(e){set(e,'d',out)});
  var s='';for(var z=.25,i=0;z<h-.1;z+=.25,i++){s+='M'+a(x+.06,y+w,z)+'L'+a(x+(i%3?.46:.3),y+w,z)+'M'+a(x+w,y+w-.08,z)+'L'+a(x+w,y+(i%2?.08:.24),z)}set(rows,'d',s||'M0 0');
  colDots.forEach(function(c){set(c,'opacity',seg(k,.82,1))})})}
function beam(par){var o=g(par),z=COLH,pts=[[X(COL[0],COL[1]),Y(COL[0],COL[1],z)],[X(COL[0],0),Y(COL[0],0,z)],[X(4.87,0),Y(4.87,0,z)]];
 beamPl=poly(pts);var under=path(o,dOf(pts),'none',{stroke:'#dff1ec','stroke-width':8,opacity:.2,'stroke-linejoin':'round','stroke-linecap':'round'}),line=path(o,dOf(pts),'none',{stroke:'#dff1ec','stroke-width':2.2,'stroke-linejoin':'round','stroke-linecap':'round'}),len=Math.ceil(beamPl.len+4);
 [under,line].forEach(function(p){p.setAttribute('stroke-dasharray',len+' '+len)});
 var lay=weave(o,beamPl);
 beamDots=[circ(o,0,0,3.6,'#aadece'),circ(o,0,0,3.6,'#fff')];
 onK(function(k){var t=io(seg(k,.45,.66));set(o,'opacity',t>0?1:0);set(under,'stroke-dashoffset',r1(len*(1-t)));set(line,'stroke-dashoffset',r1(len*(1-t)));lay(io(seg(k,.66,.9)));beamDots.forEach(function(c){set(c,'opacity',seg(k,.82,1))})})}

/* ---- paper turning into atoms, and back ---- */
function makeFlyers(par){
 var cols=['#e8b8a0','#aadece','#a0c8e8','#c8c2e8','#ecd6a0','#e8bcc6','#dff1ec'],n=0;
 papers.forEach(function(p){
  /* the nearest floor line takes this paper */
  var best=null,bd=1e9,bi=0;flows.forEach(function(f,fi){f.pl.p.forEach(function(q,i){var dd=Math.hypot(q[0]-p.cx,(q[1]-p.cy-(p.flat?0:40))*1.6);if(dd<bd){bd=dd;best=f;bi=i}})});
  for(var j=0;j<p.atoms;j++){var sx=p.cx+(rnd()-.5)*22,sy=p.cy+(rnd()-.5)*(p.h*.7+8),pts=[[sx,sy],[sx,sy-22]].concat(best.pl.p.slice(bi)).concat(colPl.p).concat(beamPl.p.slice(1));
   flyers.push({e:circ(par,0,0,4.2,cols[flows.indexOf(best)],{stroke:INK,'stroke-width':1.4,opacity:0}),pl:poly(pts),t0:p.t0+j*.012,dur:.4+rnd()*.06});n++}});
 papers.forEach(function(p){if(!p.g)return;var e=p.g;onK(function(k){var u=seg(k,p.t0-.1,p.t0+.01);set(e,'opacity',u>=1?0:r1((1-seg(u,.6,1))*100)/100);
   set(e,'transform',u>0&&!p.flat?'translate('+r1(p.cx)+' '+r1(p.cy-26*io(u))+') scale('+r1((1-.8*u)*100)/100+') translate('+r1(-p.cx)+' '+r1(-p.cy)+')':u>0?'translate(0 '+r1(-30*u)+') scale('+r1((1-.8*u)*100)/100+')':'')})});
 var fly=function(k){flyers.forEach(function(f){var u=(k-f.t0+.03)/f.dur;if(u<=0||u>=1||k>=1){set(f.e,'opacity',0);return}var q=along(f.pl,io(u));set(f.e,'opacity',u>.94?r1((1-u)*16):1);set(f.e,'cx',r1(q[0]));set(f.e,'cy',r1(q[1]))})};fly.always=1;onK(fly)}

/* ---------- state and clock ---------- */
var k=0,target=0,T=0,frame=0,built=false,current=null,reacting=[],heard={},nHeard=0,noiseT=0;
/* while the change runs, the atoms move every frame and the rest takes turns, half each frame */
function applyK(part){S_k=k;for(var i=0;i<morph.length;i++)if(part===undefined||morph[i].always||i%2===part)morph[i](k);showLayers();sec.classList.toggle('is-on',target===1)}
function flow(t){var a=seg(k,.82,1);if(a<=0)return;
 flows.forEach(function(f){var u=(t*.085*420/f.pl.len+f.off)%1,v=1-(t*.06*420/f.pl.len+f.off*2.3+.4)%1;[u,v].forEach(function(w,i){var q=along(f.pl,w),e=f.dots[i];set(e,'cx',r1(q[0]));set(e,'cy',r1(q[1]))})});
 colDots.forEach(function(e,i){var q=along(colPl,(t*.22+i/3)%1);set(e,'cy',r1(q[1]))});
 beamDots.forEach(function(e,i){var u=(t*.16+i*.5)%1,q=along(beamPl,i?1-u:u);set(e,'cx',r1(q[0]));set(e,'cy',r1(q[1]))})}
function tick(t,dt){T=t;
 var changing=k!==target;
 if(changing){k=target>k?Math.min(target,k+dt/2.1):Math.max(target,k-dt/2.1);applyK(k===target?undefined:frame%2)}
 /* the slow idle loops take turns, two people and then the next two or three, so each frame repaints less */
 frame++;
 for(var i=0;i<order.length;i++){var c=who[order[i]];if(!changing&&(frame+i)%3===0)c.idle(t+c.t0,k,dt*3);
  c.blink-=dt;if(c.blink<0){c.blink=2.6+((i*1.37+t)%2.6);}blink(c,c.blink<.13&&c.blink>0?.15:1)}
 for(i=reacting.length-1;i>=0;i--){var r=reacting[i];r.t+=dt;var u=Math.min(1,r.t/r.c.dur);r.c.react(u,k);if(u>=1)reacting.splice(i,1)}
 if(!changing&&frame%3===1)for(i=0;i<idles.length;i++)idles[i](t);
 clockA+=dt*lerp(260,6,io(k));if(frame%3===2)setClock();
 if(!changing&&k<.7){noiseT+=dt;if(noiseT>.11){noiseT=0;var nf=noise.frames;noise.at=((noise.at||0)+1)%3;for(i=0;i<3;i++)set(nf[i],'display',i===noise.at?'inline':'none');set(noise.band,'y',r1((t*38)%73))}}
 flow(t)}
function still(){if(!built)return;reacting.length=0;k=target;applyK();
 order.forEach(function(id){var c=who[id];if(c.still)c.still();else c.idle(1.1,k,1);blink(c,1)});
 who.accountant.idle(.6,k,1);
 if(current){var c=who[current];if(c.id==='auditor')c.react(1,k)}
 idles.forEach(function(f){f(1.4)});clockA=k>.5?60:205;setClock();flow(2.6)}

/* ---------- layout: buttons, chips and the bubble follow the drawing ---------- */
var view={s:1,ox:0,oy:0},buttons={},chips=[],aiTag=S.$('.x-before-ai',sec);
function layout(){if(!built)return;var phone=innerWidth<=900,W=stage.clientWidth,vb=phone?[238,4,726,650]:[205,4,790,656];
 if(phone&&W>600)vb=[205,4,790,656];
 if(phone){var h=Math.round(W*vb[3]/vb[2]);stage.style.height=h+'px'}else stage.style.height='';
 var H=stage.clientHeight;
 var s=Math.min(W/vb[2],H/vb[3]);view={s:s,ox:(W-vb[2]*s)/2-vb[0]*s,oy:(H-vb[3]*s)/2-vb[1]*s,W:W,H:H};
 layers.forEach(function(l){var x=Math.floor(l.box[0]*s+view.ox),y=Math.floor(l.box[1]*s+view.oy),w=Math.ceil((l.box[2]-l.box[0])*s)+1,h=Math.ceil((l.box[3]-l.box[1])*s)+1;
  l.svg.style.left=x+'px';l.svg.style.top=y+'px';l.svg.style.width=w+'px';l.svg.style.height=h+'px';l.svg.setAttribute('viewBox',[(x-view.ox)/s,(y-view.oy)/s,w/s,h/s].join(' '))});
 order.forEach(function(id){var c=who[id],b=buttons[id],h=c.hit,l=(c.X+h[0])*s+view.ox,t=(c.Y+h[1])*s+view.oy,w=(h[2]-h[0])*s,ht=(h[3]-h[1])*s;
  if(w<48){l-=(48-w)/2;w=48}if(ht<48){t-=(48-ht)/2;ht=48}
  b.style.left=Math.round(l)+'px';b.style.top=Math.round(t)+'px';b.style.width=Math.round(w)+'px';b.style.height=Math.round(ht)+'px'});
 chips.forEach(function(e,i){var m=monitors[i],x=m.x*s+view.ox,y=m.y*s+view.oy+(s<.75?(i?7:-7):0);e.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px) translate(-50%,-50%) skewY(26.5deg)';e.style.fontSize=clamp(15*s,14,21)+'px'});
 /* under the left edge of the floor, where the room is not */
 if(!phone&&aiTag){var ax=stage.offsetLeft+330*s+view.ox,ay=stage.offsetTop+568*s+view.oy,w_=aiTag.offsetWidth,h_=aiTag.offsetHeight,ct=S.$('.x-before-switch',sec),cr=ct.parentNode.offsetLeft+ct.offsetWidth;
  aiTag.style.left=Math.round(clamp(ax-w_/2,cr+24,sec.clientWidth-w_-60))+'px';aiTag.style.top=Math.round(Math.min(ay-h_/2,sec.clientHeight-h_-16))+'px'}
 if(current&&!bubble.hidden)placeBubble(who[current])}
function lineOf(id){return S.$('li[data-id="'+id+'"]',sec)}
/* the speech card: try above, beside and below; never over the speaker, never outside the picture, and over as few other faces as it can */
function cross(a,b){return Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]))}
function placeBubble(c){
 var s=view.s,sr=sec.getBoundingClientRect(),st=stage.getBoundingClientRect(),bx=st.left-sr.left,by=st.top-sr.top,phone=innerWidth<=900,
  px=function(vx){return vx*s+view.ox+bx},py=function(vy){return vy*s+view.oy+by},
  box_=function(p,r){return[px(p.X+r[0])-5,py(p.Y+r[1])-5,px(p.X+r[2])+5,py(p.Y+r[3])+5]},
  solid=(c.solid||[c.hit]).concat(!S.still&&!target&&c.flight||[]).map(function(r){return box_(c,r)}),hx=px(c.X+c.head[0]),fy=py(c.Y+c.face[1]);
 if(c.id==='analyst')monitors.forEach(function(m){var x=px(m.x),y=py(m.y);solid.push([x-36,y-22,x+36,y+22])});
 var faces=order.filter(function(id){return id!==c.id}).map(function(id){return box_(who[id],[who[id].face[0]-26,who[id].face[1]-22,who[id].face[0]+26,who[id].face[1]+22])});
 /* the words on the left are not to be covered */
 var words=S.$$('.x-before .idx,.x-before h2 span,.x-before-say',sec).filter(function(e){return getComputedStyle(e).visibility!=='hidden'}).map(function(e){var q=d.createRange();q.selectNodeContents(e);var r=q.getBoundingClientRect();return[r.left-sr.left-6,r.top-sr.top-6,r.right-sr.left+6,r.bottom-sr.top+6]});
 var strip=phone?8:64,minX=phone?8:Math.max(8,bx-40),maxX=sr.width-strip,
  minY=Math.max((phone?70:82)-sr.top,phone?by-40:8),maxY=Math.min(sr.height-8,innerHeight-sr.top-(phone?54:8));
 if(maxY-minY<150){minY=phone?by-40:8;maxY=sr.height-8}
 var best=null;
 [0,200,172,148].some(function(w){
  bubble.className='x-before-bubble';bubble.style.maxWidth=w?w+'px':'';bubble.style.left=bubble.style.top='0px';
  var bw=bubble.offsetWidth,bh=bubble.offsetHeight,list=[];
  var l=Math.min.apply(0,solid.map(function(r){return r[0]})),r_=Math.max.apply(0,solid.map(function(r){return r[2]})),bot=Math.max.apply(0,solid.map(function(r){return r[3]}));
  var topAt=function(x){var t=1e9;solid.forEach(function(r){if(r[2]>x&&r[0]<x+bw)t=Math.min(t,r[1])});return t<1e9?t:solid[0][1]};
  [hx-bw/2,hx-bw+26,hx-26,hx-bw+60,hx-60].forEach(function(x){x=clamp(x,minX,maxX-bw);list.push(['',x,topAt(x)-bh-14,0])});
  [0,-bh*.45,bh*.45].forEach(function(d){list.push(['side-r',r_+13,fy-bh/2+d,60]);list.push(['side-l',l-13-bw,fy-bh/2+d,60])});
  [hx-bw/2,hx-bw+26,hx-26].forEach(function(x){list.push(['below',x,bot+15,140])});
  list.forEach(function(q){var x=clamp(q[1],minX,maxX-bw),y=clamp(q[2],minY,Math.max(minY,maxY-bh)),box=[x,y,x+bw,y+bh],
    own=solid.reduce(function(a,r){return a+cross(box,r)},0),other=faces.reduce(function(a,r){return a+cross(box,r)},0)+words.reduce(function(a,r){return a+cross(box,r)},0)*4,
    off=q[0]==='side-r'||q[0]==='side-l'?Math.abs(clamp(fy-y,18,bh-18)+y-fy):Math.abs(clamp(hx-x,20,bw-20)+x-hx),
    cost=own*1000+other*.12+off*6+q[3]+w*0+(w?90:0)+Math.abs(x+bw/2-hx)*.25+Math.abs(q[1]-x)*2;
   if(!best||cost<best.cost)best={cost:cost,cls:q[0],x:x,y:y,w:w,bw:bw,bh:bh,own:own}});
  return best.own===0&&best.w===0&&best.cost<500});
 bubble.style.maxWidth=best.w?best.w+'px':'';
 bubble.style.setProperty('--tx',clamp(hx-best.x,20,best.bw-20)+'px');bubble.style.setProperty('--ty',clamp(fy-best.y,18,best.bh-18)+'px');
 bubble.style.left=Math.round(best.x)+'px';bubble.style.top=Math.round(best.y)+'px';bubble.className='x-before-bubble'+(best.cls?' '+best.cls:'')}
function swapDigits(s){var a=s.split('');for(var i=1;i<a.length;i++){var j=i+1;while(j<a.length&&!/\d/.test(a[j]))j++;if(j<a.length&&/\d/.test(a[i])&&a[i]!==a[j]){var t=a[i];a[i]=a[j];a[j]=t;break}}return a.join('')}
function showChips(on){var tot=D.F.k(D.pl('budget',0,11).revenue),v=target?[tot,D.F.date(D.AS_AT)]:[tot,swapDigits(tot)];chips.forEach(function(e,i){e.textContent=v[i];e.classList.toggle('on',on)})}
function quiet(){bubble.hidden=true;showChips(false);if(current){var c=who[current];if(c.close)c.close()}current=null;reacting.length=0;
 order.forEach(function(id){var c=who[id];c.react(1,target);if(c.close)c.close()})}
function poke(id){var c=who[id],li=lineOf(id);
 if(current&&current!==id){var o=who[current];reacting=reacting.filter(function(r){return r.c!==o});o.react(1,k);if(o.close)o.close()}
 current=id;reacting=reacting.filter(function(r){return r.c!==c});
 var title=li.querySelector('b').textContent,text=li.querySelector('[data-s='+(target?'after':'before')+']').textContent;
 bubble.firstChild.textContent=title;bubble.children[1].textContent=text;bubble.hidden=false;bubble.classList.remove('pop');void bubble.offsetWidth;placeBubble(c);if(!S.still)bubble.classList.add('pop');
 live.textContent='';live.textContent=title+': '+text;
 showChips(id==='analyst');
 if(S.still){if(id==='auditor')c.react(1,k);flow(2.6)}else reacting.push({c:c,t:0});
 if(!heard[id]){heard[id]=1;nHeard++;count()}}
/* the line under the switch: a tally in Before, one sentence in Connected */
function count(){var tally=S.$('.x-before-tally',sec);tally.firstChild.textContent=nHeard;tally.hidden=target===1||nHeard===6;S.$('.x-before-done',sec).hidden=target===1||nHeard<6;S.$('.x-before-linked',sec).hidden=target!==1}
function init(){
 if(built)return;build();cut();built=true;
 var names=['accountant','analyst','treasurer','controller','auditor','manager'];
 names.forEach(function(id){var b=d.createElement('button');b.type='button';b.className='x-before-hit';b.setAttribute('aria-label',lineOf(id).querySelector('b').textContent);b.dataset.who=id;b.style.zIndex=Math.round(who[id].Y);
  b.onclick=function(){poke(id)};var hot=function(v){return function(){who[id].g.classList.toggle('hot',v)}};b.addEventListener('pointerenter',hot(true));b.addEventListener('pointerleave',hot(false));b.addEventListener('focus',hot(true));b.addEventListener('blur',hot(false));
  hits.appendChild(b);buttons[id]=b});
 chips=[0,1].map(function(){var e=d.createElement('span');e.className='x-before-chip';chipBox.appendChild(e);return e});
 applyK();order.forEach(function(id){var c=who[id];if(c.still)c.still()});setClock();idles.forEach(function(f){f(1.4)});layout()}
S.$$('.x-before-switch input',sec).forEach(function(r){r.addEventListener('change',function(){if(!r.checked)return;init();target=+r.value;quiet();count();sec.classList.toggle('is-on',target===1);
  if(S.still)still()})});
d.addEventListener('keydown',function(e){if(e.key==='Escape'&&!bubble.hidden)quiet()});
var checked=S.$('.x-before-switch input:checked',sec);if(checked&&checked.value==='1'){target=k=1;count()}
S.scene(sec,{margin:Math.round(innerHeight*2.7)/* ready while the panels are on screen, so the Tab key finds the six people */,init:init,resize:function(){layout()},tick:tick,draw:still});
})();
