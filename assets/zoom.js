/* Chapter 3: the endless zoom (seven pictures, each inside a detail of the one before) and the climb back up */
(function(){
'use strict';
var S=window.SITE,D=window.DATA;if(!S||!D)return;
var sec=S.$('.x-zoom');if(!sec)return;
var $=function(s,e){return S.$(s,e||sec)},$$=function(s,e){return S.$$(s,e||sec)},d=document;
var F=D.F,clamp=S.clamp,smooth=S.smooth,lerp=S.lerp;
/* ---- every figure, from DATA ---- */
var A=D.aging(),H=D.HERO,ST=D.story();
var CO=A.open.filter(function(o){return o.c===H.c}).sort(function(a,b){return a.date-b.date});
var CUSTOMER=D.cust(H.c),OWED=D.sum(CO,'bal'),LINE1=12000,LINE2=4400,LINE3=H.amt-LINE1-LINE2;
var MONTHS='January February March April May June July August September October November December'.split(' ');
var dueD=D.date(H.due),DUELONG=dueD.d+' '+MONTHS[dueD.m];
var WORDS=['no','one','two','three','four','five','six','seven','eight','nine'];
var minus=function(s){return '\u2212'+s};
var V={nMkt:String(D.MKT.length),nOpen:String(A.open.length),nCust:String(CO.length),nCustWord:WORDS[CO.length]||String(CO.length),
 asAt:F.date(D.AS_AT),total:F.k(A.total),over90:F.k(A.over90),amt:F.k(ST.amt),late:String(ST.late),cust:String(H.c),owed:F.k(ST.owed[0]),owed1:F.k(ST.owed[1]),dueLong:DUELONG,
 line1:F.k(LINE1),line2:F.k(LINE2),line3:F.k(LINE3),b2after:F.k(ST.bucket[1]),cash0:F.k(ST.cash[0]),cash1:F.k(ST.cash[1]),dso0:ST.dso[0].toFixed(1),dso1:ST.dso[1].toFixed(1),od0:F.p(ST.overdue[0]),od1:F.p(ST.overdue[1]),
 dOwed:minus(F.k(ST.amt)),dBucket:minus(F.k(ST.amt)),dCash:'+'+F.k(ST.amt),dDso:minus((+ST.dso[0].toFixed(1)-+ST.dso[1].toFixed(1)).toFixed(1)),dOd:minus(((+(ST.overdue[0]*100).toFixed(1))-(+(ST.overdue[1]*100).toFixed(1))).toFixed(1))+' points'};
A.bucket.forEach(function(x,i){V['b'+i]=F.k(x)});
V.nFlow=String($$('.x-zoom-flows li').length);
CO.forEach(function(o,i){V['r'+i+'no']=o.no;V['r'+i+'date']=F.date(o.date);V['r'+i+'due']=F.date(o.due);V['r'+i+'late']=String(o.late);V['r'+i+'amt']=F.k(o.bal)});
$$('[data-v]').forEach(function(e){var v=V[e.getAttribute('data-v')];if(v!==undefined&&e.textContent!==v)e.textContent=v});
/* ---- the brain of the opening screen: the same outline, folds, cerebellum and stem as assets/net.js draws ---- */
var HEMI=[[5,30],[14,12],[36,2],[66,0],[98,7],[126,22],[145,46],[157,76],[158,104],[150,126],[134,143],[112,150],[102,163],[80,171],[56,166],[42,150],[22,146],[8,136],[4,112],[5,70]];
var brainCache={};
function brainShape(small){if(brainCache[small])return brainCache[small];
 var q=small?{r1:1,r2:4,cell:3.6,level:.25,rows:4}:{r1:1,r2:4,cell:3.15,level:.2,rows:6},rnd=rng(20270101),BX=3,BY=92,BS=1.09,out={rims:[],folds:[],cereb:[]};
 function spline(p,per){var o=[],n=p.length,i,j;for(i=0;i<n;i++){var a=p[(i-1+n)%n],b=p[i],c=p[(i+1)%n],e=p[(i+2)%n];for(j=0;j<per;j++){var t=j/per,t2=t*t,t3=t2*t;o.push([0,1].map(function(k){return .5*(2*b[k]+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-e[k])*t2+(-a[k]+3*b[k]-3*c[k]+e[k])*t3)}))}}o.push(o[0].slice());return o}
 function inside(pts,x,y){var c=false,i,j;for(i=0,j=pts.length-1;i<pts.length;j=i++){var a=pts[i],b=pts[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
 function edgeDist(pts,x,y){var m=1e9,i;for(i=1;i<pts.length;i++){var ax=pts[i-1][0],ay=pts[i-1][1],dx=pts[i][0]-ax,dy=pts[i][1]-ay,t=clamp(((x-ax)*dx+(y-ay)*dy)/((dx*dx+dy*dy)||1)),h=Math.sqrt(Math.pow(x-ax-dx*t,2)+Math.pow(y-ay-dy*t,2));if(h<m)m=h}return m}
 function labyrinth(w,h,r1,r2){var u=new Float32Array(w*h),tmp=new Float32Array(w*h),i,it;for(i=0;i<w*h;i++)u[i]=rnd()-.5;
  function blur(src,r){var o=new Float32Array(w*h),x,y,k,s,n;for(y=0;y<h;y++)for(x=0;x<w;x++){s=0;n=0;for(k=-r;k<=r;k++){var xx=x+k;if(xx>=0&&xx<w){s+=src[y*w+xx];n++}}tmp[y*w+x]=s/n}for(y=0;y<h;y++)for(x=0;x<w;x++){s=0;n=0;for(k=-r;k<=r;k++){var yy=y+k;if(yy>=0&&yy<h){s+=tmp[yy*w+x];n++}}o[y*w+x]=s/n}return o}
  for(it=0;it<22;it++){var a=blur(blur(u,r1),r1),b=blur(blur(u,r2),r2);for(i=0;i<w*h;i++){var v=(a[i]-b[i])*5;u[i]=v<-1?-1:v>1?1:v}}return u}
 function contours(u,w,h,level,ok){var ends={},list=[],x,y;
  var key=function(x,y,e){return e===0?'h'+x+','+y:e===1?'v'+(x+1)+','+y:e===2?'h'+x+','+(y+1):'v'+x+','+y};
  var pt=function(x,y,e){var a,b,f;if(e===0||e===2){var yy=e===0?y:y+1;a=u[yy*w+x];b=u[yy*w+x+1];f=(level-a)/((b-a)||1e-6);return[x+f,yy]}var xx=e===1?x+1:x;a=u[y*w+xx];b=u[(y+1)*w+xx];f=(level-a)/((b-a)||1e-6);return[xx,y+f]};
  var Q={1:[[3,0]],2:[[0,1]],3:[[3,1]],4:[[1,2]],5:[[3,0],[1,2]],6:[[0,2]],7:[[3,2]],8:[[2,3]],9:[[2,0]],10:[[0,1],[2,3]],11:[[2,1]],12:[[1,3]],13:[[1,0]],14:[[0,3]]};
  for(y=0;y<h-1;y++)for(x=0;x<w-1;x++){var c=(u[y*w+x]>level?1:0)|(u[y*w+x+1]>level?2:0)|(u[(y+1)*w+x+1]>level?4:0)|(u[(y+1)*w+x]>level?8:0);if(!Q[c])continue;
   Q[c].forEach(function(s){var a=key(x,y,s[0]),b=key(x,y,s[1]),g={a:a,b:b,pa:pt(x,y,s[0]),pb:pt(x,y,s[1]),used:false};if(!ok(g.pa[0],g.pa[1])||!ok(g.pb[0],g.pb[1]))return;(ends[a]=ends[a]||[]).push(g);(ends[b]=ends[b]||[]).push(g);list.push(g)})}
  var res=[];function walk(g,from){var line=[from===g.a?g.pa:g.pb];while(g&&!g.used){g.used=true;var to=from===g.a?g.b:g.a;line.push(from===g.a?g.pb:g.pa);var nx=(ends[to]||[]).filter(function(q){return!q.used})[0];g=nx;from=to}res.push(line)}
  list.forEach(function(g){if(!g.used&&ends[g.a].length===1)walk(g,g.a);else if(!g.used&&ends[g.b].length===1)walk(g,g.b)});list.forEach(function(g){if(!g.used)walk(g,g.a)});return res}
 var base=spline(HEMI,8);
 [-1,1].forEach(function(side){var o=[],i,arc=0;
  for(i=0;i<base.length;i++){var a=base[Math.max(0,i-1)],b=base[Math.min(base.length-1,i+1)],p=base[i];if(i)arc+=Math.sqrt(Math.pow(p[0]-a[0],2)+Math.pow(p[1]-a[1],2));var nx=b[1]-a[1],ny=-(b[0]-a[0]),m=Math.sqrt(nx*nx+ny*ny)||1,inner=p[0]<12?.25:1,bump=(Math.pow(Math.abs(Math.sin(arc*Math.PI/(side<0?34:31)+side)),.55)-.6)*7*inner;o.push([p[0]+nx/m*bump,p[1]+ny/m*bump])}
  var world=function(l){return l.map(function(p){return[side*(BX+p[0]*BS*.98),BY+p[1]*BS*(side<0?1:.985)]})};
  out.rims.push(world(o));
  var C=q.cell,gw=Math.round(164/C),gh=Math.round(176/C),u=labyrinth(gw,gh,q.r1,q.r2);
  contours(u,gw,gh,q.level,function(x,y){var X=x*C,Y=y*C;return inside(o,X,Y)&&edgeDist(o,X,Y)>11}).forEach(function(line){var l=line.map(function(p){return[p[0]*C,p[1]*C]}),i,k,L=0;
   for(i=1;i<l.length;i++)L+=Math.sqrt(Math.pow(l[i][0]-l[i-1][0],2)+Math.pow(l[i][1]-l[i-1][1],2));if(L<20)return;
   for(k=0;k<2;k++)for(i=1;i<l.length-1;i++)l[i]=[(l[i-1][0]+2*l[i][0]+l[i+1][0])/4,(l[i-1][1]+2*l[i][1]+l[i+1][1])/4];
   out.folds.push(world(l))})});
 for(var r=0;r<q.rows;r++){var t=r/(q.rows-1),y=262+t*42,half=lerp(92,40,t*t);[-1,1].forEach(function(side){var p=[[side*22,y+7],[side*half*.42,y+11],[side*half*.75,y+7],[side*half,y-6-t*5]],line=[],i;
   for(i=0;i<=16;i++){var k=i/16,v=1-k,a=v*v*v,b=3*v*v*k,c=3*v*k*k,e=k*k*k;line.push([a*p[0][0]+b*p[1][0]+c*p[2][0]+e*p[3][0],a*p[0][1]+b*p[1][1]+c*p[2][1]+e*p[3][1]])}out.cereb.push(line)})}
 return brainCache[small]=out}
/* ---- drawing helpers ---- */
var INK='#13253f',MUTED='#5a6470',CLAY='#a55a3f',GLYPH='#dff1ec',SEGC=['#2f5f94','#c98f2b','#2a9d84','#c8644c','#8d7fcb'];
var TINT=['#e6bfa8','#afcdbd','#adc7e0','#c9c3e2','#ead7a6','#e4c2c9'],TONE=['#a55a3f','#37725f','#335e8b','#625d9b','#86631c','#98506a'],GL=['#e8b8a0','#aadece','#a0c8e8','#c8c2e8','#ecd6a0','#e8bcc6'];
var CHARS='DrCr0123456789=+\u2212%DrCr\u00b7',TAU=Math.PI*2,MONO='"Martian Mono",monospace';
/* one colour per workflow, the same as the opening and chapter 2: plan to perform, order to cash, purchase to pay, cash, record to report */
var PC=['#c8c2e8','#aadece','#e8b8a0','#ecd6a0','#a0c8e8'];
var n1=function(x){return Math.round(x*10)/10};
function rng(s){return function(){s=(s*48271)%2147483647;return s/2147483647}}
function R(x,y,w,h,a){return '<rect x="'+n1(x)+'" y="'+n1(y)+'" width="'+n1(w)+'" height="'+n1(h)+'" '+(a||'')+'/>'}
function T(x,y,s,size,a){return '<text x="'+n1(x)+'" y="'+n1(y)+'" font-size="'+size+'" '+(a||'')+'>'+s+'</text>'}
function C(x,y,r,a){return '<circle cx="'+n1(x)+'" cy="'+n1(y)+'" r="'+n1(r)+'" '+(a||'')+'/>'}
function E(x,y,rx,ry,a){return '<ellipse cx="'+n1(x)+'" cy="'+n1(y)+'" rx="'+n1(rx)+'" ry="'+n1(ry)+'" '+(a||'')+'/>'}
function P(dd,a){return '<path d="'+dd+'" '+(a||'')+'/>'}
var f=function(c){return 'fill="'+c+'"'},B8='font-weight="800"',B7='font-weight="700"',B6='font-weight="600"',END='text-anchor="end"',MID='text-anchor="middle"';
var sk=function(c,w,o){return 'fill="none" stroke="'+c+'" stroke-width="'+w+'"'+(o!==undefined?' stroke-opacity="'+o+'"':'')+' stroke-linecap="round"'};
/* a soft living outline: an ellipse with two slow waves in it. The same function draws the shape, its membrane and its miniature one level up */
function blobPt(cx,cy,rx,ry,seed,wob,a){var k=1+wob*(Math.sin(3*a+seed)+.6*Math.sin(5*a+seed*2.3))/1.6;return[cx+rx*k*Math.cos(a),cy+ry*k*Math.sin(a)]}
function blobPts(cx,cy,rx,ry,seed,wob,n){var a=[],i;n=n||48;for(i=0;i<=n;i++)a.push(blobPt(cx,cy,rx,ry,seed,wob,i/n*TAU));return a}
function blob(cx,cy,rx,ry,seed,wob){var n=40,p=blobPts(cx,cy,rx,ry,seed,wob,n),s='M'+n1(p[0][0])+' '+n1(p[0][1]),i;
 for(i=0;i<n;i++){var a=p[(i-1+n)%n],b=p[i],c=p[i+1],e=p[(i+2)%n];s+='C'+n1(b[0]+(c[0]-a[0])/6)+' '+n1(b[1]+(c[1]-a[1])/6)+' '+n1(c[0]-(e[0]-b[0])/6)+' '+n1(c[1]-(e[1]-b[1])/6)+' '+n1(c[0])+' '+n1(c[1])}return s+'Z'}
function sample(path,n){var c=parseCurve(path),a=[],i;for(i=0;i<=n;i++)a.push(bez(c,i/n*.9999));return a}
/* ledger characters set along a line: the texture that membranes and nerves are made of */
function along(x,pts,step,size,color,alpha,seed){var r=rng(seed||7),i,acc=step/2;x.save();x.fillStyle=color;x.font='500 '+size+'px '+MONO;x.textAlign='center';x.textBaseline='middle';
 for(i=1;i<pts.length;i++){var a=pts[i-1],b=pts[i],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.sqrt(dx*dx+dy*dy);if(!len)continue;while(acc<=len){var k=acc/len;x.save();x.translate(a[0]+dx*k,a[1]+dy*k);x.rotate(Math.atan2(dy,dx));x.globalAlpha=alpha*(.6+.4*r());x.fillText(CHARS.charAt(Math.floor(r()*CHARS.length)),0,0);x.restore();acc+=step}acc-=len}
 x.restore()}
function dot(g,x,y,r){g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}
function quad(a,c,b,k){var v=1-k;return[v*v*a[0]+2*v*k*c[0]+k*k*b[0],v*v*a[1]+2*v*k*c[1]+k*k*b[1]]}
/* atoms running along a bent line a-c-b */
function flow(g,l,t,count,speed,phase,rad,color){var i,k,q,ga=g.globalAlpha;g.fillStyle=color;for(i=0;i<count;i++){k=((t*speed+phase+i/count)%1+1)%1;q=quad(l[0],l[1],l[2],k);g.globalAlpha=ga*Math.min(1,k*6,(1-k)*6);dot(g,q[0],q[1],rad)}g.globalAlpha=ga}

/* ======== 1. Market: three cells under a microscope ======== */
function market(nw){var w=nw?360:900,h=nw?480:700,r=rng(11);
 var cells=nw?[{n:'United Kingdom',x:118,y:98,rx:106,ry:88,c:TINT[2],k:8,s:1},{n:'UAE',x:281,y:192,rx:70,ry:70,c:TINT[4],k:8,s:4},{n:'Saudi Arabia',x:166,y:362,rx:150,ry:112,c:TINT[1],k:12,s:2}]
  :[{n:'United Kingdom',x:200,y:195,rx:172,ry:155,c:TINT[2],k:10,s:1},{n:'UAE',x:715,y:208,rx:152,ry:144,c:TINT[4],k:9,s:4},{n:'Saudi Arabia',x:450,y:486,rx:240,ry:198,c:TINT[1],k:13,s:2}];
 var ns=nw?15:26,F0=nw?[200,366]:[505,482],fr=1/7,mr=nw?[170,228]:[385,315],nuclei=[],art='',txt='';
 cells.forEach(function(c,ci){var ly=c.y-c.ry+(nw?30:52),half=c.n.length*ns*.3+10;c.ly=ly;var tries=0,got=0,min=nw?26:46;
  while(got<c.k&&tries++<900){var a=r()*TAU,q=Math.sqrt(r()),x=c.x+Math.cos(a)*q*(c.rx-(nw?20:36)),y=c.y+Math.sin(a)*q*(c.ry-(nw?18:32));
   if(Math.abs(x-c.x)<half+(nw?8:14)&&Math.abs(y-(ly-ns*.35))<(nw?19:32))continue;if(Math.abs(x-F0[0])<mr[0]*fr+(nw?14:30)&&Math.abs(y-F0[1])<mr[1]*fr+(nw?12:26))continue;
   if(nuclei.some(function(o){return Math.abs(o.x-x)<min&&Math.abs(o.y-y)<min*.75}))continue;nuclei.push({x:x,y:y,rx:(nw?8:13)+r()*(nw?4:7),ry:(nw?6:10)+r()*(nw?3:5),c:c.c,a:r()*TAU,ph:r()*TAU});got++}
  art+=P(blob(c.x,c.y,c.rx,c.ry,c.s,.028),f(c.c)+' fill-opacity=".09"')+P(blob(c.x,c.y,c.rx,c.ry,c.s,.028),sk(c.c,1.2,.55))+P(blob(c.x,c.y,c.rx-(nw?7:12),c.ry-(nw?7:12),c.s,.028),sk(c.c,1,.28));
  txt+=T(c.x,ly,c.n,ns,MID+' '+B7+' '+f('#fff'))});
 /* the company we fall into: the next level, seven times smaller */
 var k=fr,rx=mr[0]*k,ry=mr[1]*k;
 art+=E(F0[0],F0[1],rx*1.55,ry*1.55,f(TINT[1])+' fill-opacity=".07"')+E(F0[0],F0[1],rx*1.28,ry*1.28,f(TINT[1])+' fill-opacity=".11"')+P(blob(F0[0],F0[1],rx,ry,2,.022),f(BG[1])+' stroke="'+TINT[1]+'" stroke-width="2.4"')+P(blob(F0[0],F0[1],rx-2,ry-2,2,.022),sk(TINT[1],.8,.5));
 var org=orgLayout(nw),mc=nw?[180,240]:[450,350];org.list.forEach(function(o){art+=E(F0[0]+(o.x-mc[0])*k,F0[1]+(o.y-mc[1])*k,org.rx*k,org.ry*k,f(o.c))});
 art+=E(F0[0],F0[1],org.fx*k,org.fy*k,f('#f1f8f5'))+E(F0[0],F0[1],org.cx*k,org.cy*k,f(BG[2]));
 var links=nw?[[[212,62],[292,58],[292,118]],[[52,174],[10,230],[40,300]],[[286,266],[300,300],[274,284]]]
  :[[[366,150],[458,90],[565,158]],[[190,348],[170,450],[214,478]],[[718,352],[730,446],[688,458]]];
 if(nw)links[2]=[[262,266],[270,300],[250,262]];
 links.forEach(function(l){art+=P('M'+l[0]+'Q'+l[1]+' '+l[2],sk(GLYPH,1.4,.3))+C(l[0][0],l[0][1],nw?2.5:3.5,f(GLYPH))+C(l[2][0],l[2][1],nw?2.5:3.5,f(GLYPH))});
 return{w:w,h:h,f:F0,ring:nw?36:74,art:art,txt:txt,thread:nw?'M0 452 C 70 470 130 420 '+[F0[0]-22,F0[1]+14]:'M0 668 C 190 690 320 560 '+[F0[0]-50,F0[1]+24],
  tex:function(x){cells.forEach(function(c){var ex=nw?5:8;along(x,blobPts(c.x,c.y,c.rx+ex,c.ry+ex,c.s,.028,90),nw?6.5:10,nw?7:10.5,c.c,.85,c.s*31);along(x,blobPts(c.x,c.y,c.rx-ex*.6,c.ry-ex*.6,c.s,.028,90),nw?6.5:10,nw?5.5:8,c.c,.5,c.s*57);
     var rr=rng(c.s*101),i;x.fillStyle=c.c;for(i=0;i<(nw?26:60);i++){var a=rr()*TAU,q=Math.sqrt(rr())*.9;x.globalAlpha=.12+rr()*.18;dot(x,c.x+Math.cos(a)*q*c.rx,c.y+Math.sin(a)*q*c.ry,(nw?1:1.4)+rr()*1.6)}x.globalAlpha=1})},
  live:function(g,t){var d2=nw?2.5:4;nuclei.forEach(function(o){var x=o.x+Math.sin(t*.35+o.ph)*d2,y=o.y+Math.cos(t*.28+o.ph*1.7)*d2;g.fillStyle=o.c;g.strokeStyle=o.c;g.globalAlpha=.24;g.beginPath();g.ellipse(x,y,o.rx,o.ry,o.a,0,TAU);g.fill();g.globalAlpha=.85;g.lineWidth=nw?1:1.4;g.stroke();g.globalAlpha=.75;dot(g,x+Math.cos(o.a)*o.rx*.28,y+Math.sin(o.a)*o.ry*.28,o.ry*.34)});g.globalAlpha=1;
    links.forEach(function(l,i){flow(g,l,t,2,.11,i*.23,nw?2.4:3.4,'#fff');flow(g,[l[2],l[1],l[0]],t,2,.09,i*.31+.25,nw?2:2.8,GL[1])})}}}

/* ======== 2. Company: one cell, six organs, Finance in the middle ======== */
function orgLayout(nw){var c=[0,1,4,5,2];var names=['Sales','Operations','Purchasing','People','Projects'];
 var pos=nw?[[180,76],[288,170],[262,364],[98,364],[72,170]]:[[450,134],[694,268],[604,530],[296,530],[206,268]];
 return{rx:nw?56:86,ry:nw?35:58,fx:nw?58:96,fy:nw?58:86,cx:nw?175/7:440/7,cy:nw?235/7:360/7,list:pos.map(function(p,i){var tint=[0,4,3,5,2][i];return{n:names[i],x:p[0],y:p[1],c:TINT[tint],d:TONE[tint],s:i*1.7+1}})}}
function company(nw){var w=nw?360:900,h=nw?480:700,c=nw?[180,240]:[450,350],M=nw?[170,228]:[385,315],o=orgLayout(nw),art='',txt='',lines=[];
 var mem=blob(c[0],c[1],M[0],M[1],2,.022);
 o.list.forEach(function(q,i){var dx=c[0]-q.x,dy=c[1]-q.y,L=Math.sqrt(dx*dx+dy*dy),ux=dx/L,uy=dy/L,a=[q.x+ux*(nw?36:62),q.y+uy*(nw?36:62)],b=[c[0]-ux*(nw?58:92),c[1]-uy*(nw?58:90)],m=[(a[0]+b[0])/2,(a[1]+b[1])/2],off=nw?9:18;
  var l1=[a,[m[0]-uy*off,m[1]+ux*off],b],l2=[b,[m[0]+uy*off,m[1]-ux*off],a];lines.push(l1,l2);art+=P('M'+a+'Q'+l1[1]+' '+b,sk(q.c,1.3,.45))+P('M'+b+'Q'+l2[1]+' '+a,sk(q.c,1.3,.45))});
 o.list.forEach(function(q){var rx=o.rx,ry=o.ry;
  art+=P(blob(q.x,q.y,rx+(nw?4:7),ry+(nw?4:7),q.s,.05),sk(q.c,1.2,.6))+P(blob(q.x,q.y,rx,ry,q.s,.05),f(q.c))+P(blob(q.x,q.y,rx-(nw?5:8),ry-(nw?5:8),q.s,.05),sk(q.d,1.2,.5));
  /* folds inside the organ, kept clear of its name */
  var folds='';[-1,1].forEach(function(v){var y=q.y+v*ry*.52,x0=q.x-rx*.42,seg=rx*.14,s='M'+n1(x0)+' '+n1(y),i;for(i=0;i<6;i++)s+='q'+n1(seg/2)+' '+((i%2?1:-1)*(nw?4:7))+' '+n1(seg)+' 0';folds+=P(s,sk(q.d,nw?1.2:1.8,.55))});art+=folds;
  txt+=T(q.x,q.y+(nw?5:8),q.n,nw?15:22,MID+' '+B7+' '+f(INK))});
 /* Finance, the brightest organ, already holds the next picture */
 art+=E(c[0],c[1],o.fx*1.24,o.fy*1.24,f('#f1f8f5')+' fill-opacity=".1"')+E(c[0],c[1],o.fx*1.12,o.fy*1.12,f('#f1f8f5')+' fill-opacity=".16"')+E(c[0],c[1],o.fx,o.fy,f('#f1f8f5'))+E(c[0],c[1],o.cx,o.cy,f(BG[2]));
 var ks=[o.cx/34,o.cy/28];art+=P('M'+c[0]+' '+n1(c[1]-o.cy*.52)+'V'+n1(c[1]+o.cy*.72),sk(GLYPH,1.4,.8))+E(c[0],c[1]-o.cy*.52,o.cx*.18,o.cy*.15,f(GLYPH));
 [-.24,-.06,.12,.3,.48].forEach(function(v,i){var y=c[1]+v*o.cy;[-1,1].forEach(function(s){art+=P('M'+c[0]+' '+n1(y)+'q'+n1(s*o.cx*.25)+' 0 '+n1(s*o.cx*(i===1&&s>0?.5:.62))+' '+n1(o.cy*.1),sk(PC[i],1.2))})});
 txt+=T(c[0],c[1]+o.fy-(nw?11:15),'Finance',nw?15:23,MID+' '+B8+' '+f(INK));
 return{w:w,h:h,f:c,ring:nw?52:90,plate:P(mem,f(BG[1])+' stroke="'+TINT[1]+'" stroke-width="'+(nw?2:3)+'"'),art:art,txt:txt,
  thread:nw?'M344 30 C 270 60 236 130 '+[c[0]+36,c[1]-46]:'M860 40 C 660 80 590 200 '+[c[0]+70,c[1]-62],
  tex:function(x){along(x,blobPts(c[0],c[1],M[0]+(nw?2:3),M[1]+(nw?2:3),2,.022,140),nw?7:11,nw?7.5:12,TINT[1],.9,91);along(x,blobPts(c[0],c[1],M[0]-(nw?9:16),M[1]-(nw?9:16),2,.022,140),nw?7:11,nw?6:9,TINT[1],.5,37);
    var r=rng(5),i;x.fillStyle=TINT[1];x.font='500 '+(nw?7:10)+'px '+MONO;x.textAlign='center';for(i=0;i<(nw?90:240);i++){var a=r()*TAU,q=Math.sqrt(r())*.9,px=c[0]+Math.cos(a)*q*M[0],py=c[1]+Math.sin(a)*q*M[1];x.globalAlpha=.09+r()*.17;if(i%3)dot(x,px,py,1+r()*(nw?1.4:2.4));else x.fillText(CHARS.charAt(Math.floor(r()*CHARS.length)),px,py)}x.globalAlpha=1},
  live:function(g,t){lines.forEach(function(l,i){flow(g,l,t,2,.2,i*.37,nw?3:4.5,i%2?'#fff':o.list[i>>1].c)})}}}

/* ======== 4 (drawn first: its chart also appears in miniature on level 3). Report: Receivables aging ======== */
function aged(nw){var out={art:'',txt:''},g=A.grid;
 if(!nw){var x0=80,pitch=128,bw=76,base=594,k=356/2200000,focal;
  out.art+=R(60,base,776,1.5,f('#b9c0c7'));
  D.BUCKET.forEach(function(nm,j){var x=x0+j*pitch,y=base;D.SEG.forEach(function(_,i){var v=g[i][j];if(!v)return;var hh=Math.max(4,v*k);y-=hh;out.art+=R(x,y,bw,hh,f(SEGC[i]));if(i===0&&j===2)focal=[x+bw/2,y+hh/2];y-=2});
   out.txt+=T(x+bw/2,y-8,F.k(A.bucket[j]),20,MID+' '+B7+' '+f(INK))+T(x+bw/2,base+36,nm,18,MID+' '+f(MUTED))});
  out.f=focal;return out}
 var y0=216,step=41,bh=22,bx=118,mx=150,kk=mx/2200000;
 D.BUCKET.forEach(function(nm,j){var y=y0+j*step,x=bx;D.SEG.forEach(function(_,i){var v=g[i][j];if(!v)return;var ww=Math.max(4,v*kk);out.art+=R(x,y,ww,bh,f(SEGC[i]));if(i===0&&j===2)out.f=[x+ww/2,y+bh/2];x+=ww+2});
  out.txt+=T(28,y+16,nm,14.5,f(MUTED))+T(x+4,y+16,F.k(A.bucket[j]),14.5,B7+' '+f(INK))});
 return out}
function report(nw){var ch=aged(nw),fc=ch.f,w=nw?360:900,h=nw?480:700,art='',txt='',lg='';
 var page=nw?[4,4,352,472]:[20,20,860,660];
 var plate=R(page[0]+3,page[1]+6,page[2],page[3],'rx="10" '+f(INK)+' fill-opacity=".07"')+R(page[0],page[1],page[2],page[3],'rx="10" fill="#fff" stroke="#d6dbdf" stroke-width="1.5"');
 if(!nw){txt+=T(60,84,'Receivables aging',36,B8+' '+f(INK)+' letter-spacing="-.8"')+T(60,118,'As at '+V.asAt,20,B7+' '+f(CLAY))
   +T(490,66,'Total owed',18,f(MUTED))+T(490,116,V.total,48,B8+' '+f(INK))+T(712,66,'Over 90 days',18,f(MUTED))+T(712,116,V.over90,48,B8+' '+f(CLAY));
  art+=R(60,144,780,1.5,f('#d6dbdf'))+R(684,50,1.5,72,f('#d6dbdf'));
  [60,198,350,510,620].forEach(function(x,i){art+=R(x,171,14,14,f(SEGC[i]));txt+=T(x+22,184,D.SEG[i],18,f(INK))});
  txt+=T(60,660,'Amounts in thousands',18,f(MUTED));
  /* the callout for the one thin slice */
  art+=P('M'+(fc[0]+43)+' '+fc[1]+'h11V462h10',sk(INK,1.3));
  txt+=T(fc[0]+70,459,'Enterprise '+V.amt,21,B8+' '+f(INK))+T(fc[0]+70,486,V.late+' days late',19,B7+' '+f(CLAY))}
 else{txt+=T(28,46,'Receivables aging',24,B8+' '+f(INK)+' letter-spacing="-.4"')+T(28,69,'As at '+V.asAt,15,B7+' '+f(CLAY))+T(28,98,'Total owed',14.5,f(MUTED))+T(28,132,V.total,32,B8+' '+f(INK))+T(196,98,'Over 90 days',14.5,f(MUTED))+T(196,132,V.over90,32,B8+' '+f(CLAY));
  art+=R(28,147,304,1.5,f('#d6dbdf'));
  [[28,169],[124,169],[222,169],[28,192],[124,192]].forEach(function(p,i){art+=R(p[0],p[1]-10,11,11,f(SEGC[i]));txt+=T(p[0]+17,p[1],D.SEG[i],14.5,f(INK))});
  txt+=T(332,464,'Amounts in thousands',14.5,END+' '+f(MUTED))+T(198,fc[1]+5,V.amt+' is '+V.late+' days late',14.5,B7+' '+f(CLAY))}
 return{w:w,h:h,f:fc,ringBox:nw?[14,30]:[86,14],pulse:nw?6:9,plate:plate,art:art+ch.art,txt:txt+ch.txt,thread:nw?'M104 480 C 104 400 106 330 '+fc:'M306 700 C 306 630 310 598 '+fc}}

/* ======== 3. Finance: a small nervous system written in ledger characters ======== */
function finance(nw){var w=nw?360:900,h=nw?480:700,cx=nw?116:368,art='',txt='',strands=[],nerves=[],names=['Plan to perform','Order to cash','Purchase to pay','Cash and treasury','Record to report'];
 var ys=nw?[140,214,298,370,438]:[250,332,420,506,590],RC=nw?[292,226]:[806,332],RS=nw?[344/7,464/7]:[860/7,660/7];
 /* the brain of the opening screen */
 var shape=brainShape(nw),bk=nw?.42:.78,btop=nw?20:34,world=function(l){return l.map(function(q){return[cx+q[0]*bk,btop+(q[1]-92)*bk]})};
 var rims=shape.rims.map(world),folds=shape.folds.map(world),cereb=shape.cereb.map(world);
 var line=function(l){return 'M'+l.map(function(q){return n1(q[0])+' '+n1(q[1])}).join('L')};
 art+=P(rims.map(function(l){return line(l)+'Z'}).join(''),f(GLYPH)+' fill-opacity=".07" stroke="'+GLYPH+'" stroke-opacity=".3" stroke-width="1.1" stroke-linejoin="round"');
 art+=P(folds.map(line).join(''),sk(GLYPH,nw?.9:1.1,.26))+P(cereb.map(line).join(''),sk(GLYPH,1,.24));
 var by=btop+(170-92)*bk;
 [-1,0,1].forEach(function(s){strands.push([[cx+s*(nw?3:7),by],[cx+s*(nw?5:9),btop+(320-92)*bk]])});
 var end=nw?458:640;
 var cordTop=btop+(300-92)*bk,cord='M'+cx+' '+n1(cordTop)+'L'+cx+' '+end;art+=P(cord,sk(GLYPH,nw?7:11,.1))+P(cord,sk(GLYPH,1,.3));
 [-1,0,1].forEach(function(s){var x=cx+s*(nw?5:9);strands.push([[x,cordTop],[x,end-(s?16:0)]])});
 [-1,0,1].forEach(function(s){var p='M'+cx+' '+(end-6)+'Q'+(cx+s*(nw?8:16))+' '+(end+(nw?2:10))+' '+(cx+s*(nw?14:30))+' '+(end+(nw?14:32));art+=P(p,sk(GLYPH,1,.3));strands.push(sample(p,10))});
 var reach=0,tuft=function(x,y,s,c,seed){var r=rng(seed),out='',i;reach=x;for(i=0;i<5;i++){var a=(i-2)*.42+(r()-.5)*.2,l=(nw?9:20)+r()*(nw?6:14),ex=x+s*Math.cos(a)*l,ey=y+Math.sin(a)*l;reach=Math.max(reach,ex+(nw?1.6:2.6));out+=P('M'+n1(x)+' '+n1(y)+'Q'+n1(x+s*l*.6)+' '+n1(y)+' '+n1(ex)+' '+n1(ey),sk(c,1.1,.7))+C(ex,ey,nw?1.6:2.6,f(c))}return out+C(x,y,nw?3:5,f(c))};
 ys.forEach(function(y,i){var c=PC[i],otc=i===1,dy=nw?6:18;
  art+=E(cx,y,nw?9:15,nw?5:8,f(c)+' fill-opacity=".9"');
  var xr=otc?RC[0]-RS[0]/2:cx+(nw?44:150),yr=otc?RC[1]:y+dy,rp='M'+(cx+4)+' '+y+'C'+(cx+(nw?22:80))+' '+y+' '+(otc?xr-(nw?30:90):cx+(nw?28:90))+' '+yr+' '+n1(xr)+' '+n1(yr);
  var xl=cx-(nw?74:206),yl=y+dy*1.4,lp='M'+(cx-4)+' '+y+'C'+(cx-(nw?30:80))+' '+y+' '+(cx-(nw?44:120))+' '+yl+' '+xl+' '+yl;
  nerves.push({p:rp,c:c,i:i},{p:lp,c:c,i:i});art+=P(rp,sk(c,otc?3:1.6,otc?1:.75))+P(lp,sk(c,1.6,.75))+tuft(xl,yl,-1,c,i*13+3);
  /* each name starts a clear step after the last dot of its fibre */
  if(!otc){art+=tuft(xr,yr,1,c,i*17+9);txt+=T(reach+(nw?9:15),yr+(nw?5:7),names[i],nw?15:20,B7+' '+f(c))}
  else txt+=nw?T(cx+20,y-16,names[i],15,B7+' '+f(c)):T(cx+202,y-22,names[i],20,B7+' '+f(c))});
 /* the report, waiting at the end of Order to cash: a true miniature of the next picture */
 var rep=report(nw),mc=nw?[180,240]:[450,350];
 art+=R(RC[0]-RS[0]/2-7,RC[1]-RS[1]/2-7,RS[0]+14,RS[1]+14,'rx="7" '+f(GL[1])+' fill-opacity=".18"')+R(RC[0]-RS[0]/2,RC[1]-RS[1]/2,RS[0],RS[1],'rx="1.5" fill="#fff"')
  +'<g transform="translate('+RC+') scale('+(1/7)+') translate('+(-mc[0])+' '+(-mc[1])+')">'+rep.art+'<g>'+(nw?R(24,30,180,18,f(INK))+R(24,112,110,24,f(INK))+R(196,112,60,24,f(CLAY)):R(60,60,310,28,f(INK))+R(60,104,190,15,f(CLAY))+R(506,82,150,36,f(INK))+R(712,82,100,36,f(CLAY)))+'</g></g>';
 txt+=T(RC[0],RC[1]+RS[1]/2+(nw?30:46),'Receivables',nw?16:22,MID+' '+B8+' '+f('#fff'));
 return{w:w,h:h,f:RC,ringBox:[RS[0]+(nw?14:16),RS[1]+(nw?14:16)],
  pulse:nw?8:10,plate:E(w/2,h/2,nw?175:440,nw?235:360,f(BG[2])),art:art,txt:txt,thread:nw?'M360 96 C 340 120 312 150 '+[RC[0]+6,RC[1]-RS[1]/2-8]:'M900 170 C 850 180 820 220 '+[RC[0]+16,RC[1]-RS[1]/2-10],
  tex:function(x){rims.forEach(function(p,i){along(x,p,nw?4.4:7.6,nw?5.2:9,GLYPH,.98,i+3)});folds.forEach(function(p,i){along(x,p,nw?4:6.8,nw?4.4:7,i%5===2?PC[1]:GLYPH,.84,i+19)});cereb.forEach(function(p,i){along(x,p,nw?4.2:6.6,nw?4.4:6.8,GLYPH,.72,i+61)});
    strands.forEach(function(p,i){along(x,p,nw?6:9.5,nw?6:9,GLYPH,.8,i+41)});
    nerves.forEach(function(n,i){var pts=sample(n.p,30).map(function(q){return[q[0],q[1]-(nw?5:8)]});along(x,pts,nw?7:11,nw?5.5:8.5,n.c,.7,i+71)});
    var r=rng(23),i;x.fillStyle=GLYPH;for(i=0;i<(nw?50:120);i++){x.globalAlpha=.07+r()*.18;dot(x,w*.04+r()*w*.92,h*.03+r()*h*.94,.7+r()*1.5)}x.globalAlpha=1},
  live:function(g,t){nerves.forEach(function(n,k){var c=n.c2||(n.c2=parseCurve(n.p)),j;g.fillStyle='#fff';for(j=0;j<2;j++){var u=((t*(.16+.02*n.i)+j/2+k*.17)%1+1)%1,v=(k%2)^j?1-u:u,q=bez(c,v*.999);g.globalAlpha=Math.min(1,u*6,(1-u)*6);dot(g,q[0],q[1],nw?2.4:3.6)}});g.globalAlpha=1}}}

/* ======== 5. Customer: the statement of one account ======== */
var MKTNAME=['the UAE','Saudi Arabia','the United Kingdom'];
function statement(nw){var w=nw?360:900,h=nw?480:700,art='',txt='',hi,page=nw?[4,4,352,472]:[20,20,860,660],rule=CLAY;
 var plate=R(page[0]+3,page[1]+6,page[2],page[3],'rx="8" '+f(INK)+' fill-opacity=".07"')+R(page[0],page[1],page[2],page[3],'rx="8" fill="#fff" stroke="#d6dbdf" stroke-width="1.5"');
 var where=D.SEG[CUSTOMER.seg]+', '+MKTNAME[CUSTOMER.mkt];
 /* the sheet opens out of the thin slice, carrying its highlighted row with it */
 plate=R(page[0]-6,page[1]-2,page[2]+12,page[3]+16,'rx="14" '+f(INK)+' fill-opacity=".1"')+plate.replace('stroke="#d6dbdf"','stroke="#a3adba"')+(nw?R(24,215,312,50,f('#f3e6c3'))+R(24,215,4,50,f(CLAY)):R(60,323,792,54,f('#f3e6c3'))+R(60,323,6,54,f(CLAY)));
 if(!nw){var ys=[350,404,458,512];
  txt+=T(60,86,'Customer '+V.cust,36,B8+' '+f(INK)+' letter-spacing="-.8"')+T(60,120,'Statement as at '+V.asAt,20,B7+' '+f(CLAY))+T(60,152,where+', payment terms '+CUSTOMER.terms+' days',18,f(MUTED))
   +T(500,68,'Owed',18,f(MUTED))+T(500,118,V.owed,48,B8+' '+f(INK))+T(662,68,'Oldest',18,f(MUTED))+T(662,118,V.r0late+' days',48,B8+' '+f(CLAY));
  art+=R(636,52,1.5,72,f('#d6dbdf'))+R(60,186,780,1.5,f('#d6dbdf'));
  txt+=T(80,290,'Invoice',18,B6+' '+f(MUTED))+T(290,290,'Issued',18,B6+' '+f(MUTED))+T(450,290,'Due',18,B6+' '+f(MUTED))+T(700,290,'Days late',18,END+' '+B6+' '+f(MUTED))+T(840,290,'Amount',18,END+' '+B6+' '+f(MUTED));
  CO.forEach(function(o,i){var y=ys[i],b=i?'':' '+B8;if(i%2)art+=R(60,y-27,792,54,f('#f3f4f4'));
   txt+=T(80,y+7,o.no,21,B6+' '+f(INK)+b)+T(290,y+7,V['r'+i+'date'],21,f(INK))+T(450,y+7,V['r'+i+'due'],21,f(INK))+T(700,y+7,V['r'+i+'late'],21,END+' '+f(o.late?'#8f4a32':MUTED)+(o.late?' '+B8:''))+T(840,y+8,V['r'+i+'amt'],i?21:24,END+' '+f(INK)+b)});
  art+=R(60,307,792,2,f(rule))+R(248,268,2,272,f(rule))+R(60,545,792,2,f(INK));
  txt+=T(80,586,'Total',22,B8+' '+f(INK))+T(840,589,V.owed,32,END+' '+B8+' '+f(INK))+T(60,656,'Amounts in thousands',18,f(MUTED));
  hi=[813,350]}
 else{var yn=[240,290,340,390];
  txt+=T(28,46,'Customer '+V.cust,26,B8+' '+f(INK)+' letter-spacing="-.4"')+T(28,70,'Statement as at '+V.asAt,15,B7+' '+f(CLAY))+T(28,92,where,14.5,f(MUTED))
   +T(28,124,'Owed',14.5,f(MUTED))+T(28,158,V.owed,32,B8+' '+f(INK))+T(190,124,'Oldest',14.5,f(MUTED))+T(190,158,V.r0late+' days',32,B8+' '+f(CLAY));
  art+=R(28,174,304,1.5,f('#d6dbdf'));
  txt+=T(36,202,'Invoice',14.5,B6+' '+f(MUTED))+T(256,202,'Days late',14.5,END+' '+B6+' '+f(MUTED))+T(328,202,'Amount',14.5,END+' '+B6+' '+f(MUTED));
  CO.forEach(function(o,i){var y=yn[i];if(i%2)art+=R(24,y-25,312,50,f('#f3f4f4'));
   txt+=T(36,y-3,o.no,16,(i?B6:B8)+' '+f(INK))+T(36,y+17,'due '+V['r'+i+'due'],14.5,f(MUTED))+T(256,y+6,V['r'+i+'late'],17,END+' '+f(o.late?'#8f4a32':MUTED)+(o.late?' '+B8:''))+T(328,y+6,V['r'+i+'amt'],i?17:19,END+' '+f(INK)+(i?'':' '+B8))});
  art+=R(28,214,304,2,f(rule))+R(180,188,1.5,226,f(rule))+R(28,418,304,2,f(INK));
  txt+=T(36,443,'Total',17,B8+' '+f(INK))+T(328,445,V.owed,22,END+' '+B8+' '+f(INK))+T(36,465,'Amounts in thousands',14.5,f(MUTED));
  hi=[311,240]}
 return{w:w,h:h,f:hi,ring:nw?23:32,unfold:1,plate:plate,art:art,txt:txt,thread:nw?'M360 150 C 356 190 346 222 336 236':'M900 470 C 872 440 880 370 848 354'}}

/* ======== 6. Invoice: one sheet, with the other three behind it ======== */
function invoice(nw){var w=nw?360:900,h=nw?480:700,art='',txt='',tot,plate;
 var sheet=function(x,y,ww,hh,fill){return R(x+4,y+8,ww,hh,'rx="4" '+f(INK)+' fill-opacity=".09"')+R(x,y,ww,hh,'rx="4" fill="'+(fill||'#fff')+'" stroke="#d6dbdf" stroke-width="1.2"')};
 var tilt=function(a,x,y,s){return '<g transform="rotate('+a+' '+x+' '+y+')">'+s+'</g>'};
 var stamp=function(cx,cy,sw,sh,size,base){return{art:tilt(-9,cx,cy,R(cx-sw/2,cy-sh/2,sw,sh,'rx="8" '+sk(CLAY,nw?2.5:3.5))+R(cx-sw/2+6,cy-sh/2+6,sw-12,sh-12,'rx="4" '+sk(CLAY,1.2))),txt:tilt(-9,cx,cy,T(cx,cy+size*.35,V.late+' days late',size,MID+' '+B8+' '+f(CLAY)))}};
 if(!nw){plate=R(20,8,860,684,'rx="22" '+f(BG[5])+' class="edge" stroke="#c9d1d9" stroke-width="1.5"');
  var behind=function(i,a,x,y,ww,hh,tx,anchor,ty){var o=CO[i];art+=tilt(a,x+ww/2,y+hh/2,sheet(x,y,ww,hh,'#fbfbfa'));
   txt+=tilt(a,x+ww/2,y+hh/2,T(tx,ty,o.no,18,anchor+' '+B7+' '+f(INK))+T(tx,ty+27,'Due '+F.day(o.due),18,anchor+' '+f(MUTED))+T(tx,ty+60,F.k(o.bal),26,anchor+' '+B8+' '+f(MUTED)))};
  var o3=CO[3];art+=tilt(1.4,450,340,sheet(248,14,404,600,'#f6f7f6'));txt+=tilt(1.4,450,340,T(272,46,o3.no,18,B7+' '+f(MUTED))+T(628,46,F.k(o3.bal)+', due '+F.day(o3.due),18,END+' '+f(MUTED)));
  behind(1,-4,96,84,420,566,120,'',140);behind(2,3.6,384,84,420,566,780,END,140);
  var s=stamp(370,606,214,62,27);
  art+=tilt(-1.1,450,375,sheet(220,68,460,612)+R(260,300,380,1.5,f(INK))+R(260,366,380,1,f('#d6dbdf'))+R(260,412,380,1,f('#d6dbdf'))+R(260,470,380,2,f(INK))+s.art);
  txt+=tilt(-1.1,450,375,T(260,136,'Invoice',48,B8+' '+f(INK)+' letter-spacing="-1.2"')+T(640,134,H.no,22,END+' '+B7+' '+f(INK))+T(260,178,'To: Customer '+V.cust,20,B6+' '+f(INK))
   +T(260,222,'Issued',18,f(MUTED))+T(260,248,V.r0date,20,f(INK))+T(452,222,'Due',18,f(MUTED))+T(452,248,V.r0due,20,B8+' '+f(CLAY))
   +T(260,290,'Description',18,f(MUTED))+T(640,290,'Amount',18,END+' '+f(MUTED))
   +T(260,342,'Monthly service',20,f(INK))+T(640,342,V.line1,20,END+' '+f(INK))+T(260,396,'Extra hours',20,f(INK))+T(640,396,V.line2,20,END+' '+f(INK))+T(260,446,'Travel',20,f(INK))+T(640,446,V.line3,20,END+' '+f(INK))
   +T(260,520,'Total',24,B8+' '+f(INK))+T(640,528,V.amt,54,END+' '+B8+' '+f(INK))+T(640,662,'Amounts in thousands',18,END+' '+f(MUTED))+s.txt);
  tot=[586,508]}
 else{plate=R(6,6,348,468,'rx="16" '+f(BG[5])+' class="edge" stroke="#c9d1d9"');
  art+=tilt(3,180,240,sheet(34,24,292,436,'#f6f7f6'))+tilt(-2.6,180,240,sheet(34,24,292,436,'#fbfbfa'));
  var s2=stamp(132,408,152,44,19);
  art+=sheet(30,18,300,448)+R(56,190,248,1.5,f(INK))+R(56,236,248,1,f('#d6dbdf'))+R(56,272,248,1,f('#d6dbdf'))+R(56,318,248,2,f(INK))+s2.art;
  txt+=T(56,64,'Invoice',32,B8+' '+f(INK)+' letter-spacing="-.6"')+T(304,62,H.no,15,END+' '+B7+' '+f(INK))+T(56,94,'To: Customer '+V.cust,16,B6+' '+f(INK))
   +T(56,128,'Issued',14.5,f(MUTED))+T(56,149,V.r0date,15,f(INK))+T(194,128,'Due',14.5,f(MUTED))+T(194,149,V.r0due,15,B8+' '+f(CLAY))
   +T(56,180,'Description',14.5,f(MUTED))+T(304,180,'Amount',14.5,END+' '+f(MUTED))
   +T(56,218,'Monthly service',15.5,f(INK))+T(304,218,V.line1,15.5,END+' '+f(INK))+T(56,260,'Extra hours',15.5,f(INK))+T(304,260,V.line2,15.5,END+' '+f(INK))+T(56,298,'Travel',15.5,f(INK))+T(304,298,V.line3,15.5,END+' '+f(INK))
   +T(56,358,'Total',18,B8+' '+f(INK))+T(304,366,V.amt,38,END+' '+B8+' '+f(INK))+T(304,452,'Amounts in thousands',14.5,END+' '+f(MUTED))+s2.txt;
  tot=[268,353]}
 return{w:w,h:h,f:tot,ring:nw?44:60,plate:plate,art:art,txt:txt,thread:nw?'M360 300 C 340 300 330 352 318 353':'M900 560 C 800 570 740 508 648 508'}}

/* ======== 7. Entry: two lines that agree, and the atom between them ======== */
function entry(nw){var w=nw?360:900,h=nw?480:700,c=nw?[180,244]:[450,356],size=nw?21:42,y1=nw?124:196,y2=nw?366:524,orbit=nw?34:48,half=nw?25:37,art='',txt='';
 var line=function(y,side,name,col){return T(c[0],y,'<tspan fill="#8fa2b8">'+side+' </tspan><tspan fill="#fff">'+name+' </tspan><tspan fill="'+col+'" font-weight="700">'+V.amt+'</tspan>',size,MID+' class="mono" font-weight="500" font-stretch="75%" xml:space="preserve"')};
 txt+=line(y1,'Dr','Receivables',GL[0])+line(y2,'Cr','Revenue',GL[2]);
 art+=C(c[0],c[1],orbit+half,sk(GLYPH,1,.4))+C(c[0],c[1],2.5,f(GLYPH))
  +P('M'+c[0]+' '+(y1+(nw?14:26))+'V'+(c[1]-orbit-half-(nw?10:16)),sk(GL[0],1.2,.5))+P('M'+c[0]+' '+(c[1]+orbit+half+(nw?10:16))+'V'+(y2-(nw?30:52)),sk(GL[2],1.2,.5));
 var dust=[],r=rng(97),i,tries=0;while(dust.length<(nw?52:120)&&tries++<2000){var x=r()*w,y=r()*h;if((Math.abs(y-(y1-size*.35))<size*1.1||Math.abs(y-(y2-size*.35))<size*1.1)&&Math.abs(x-w/2)<w*.4)continue;var dx=x-c[0],dy=y-c[1];if(dx*dx+dy*dy<Math.pow(orbit+half,2)*1.5)continue;
  dust.push({x:x,y:y,s:(nw?7:9)+r()*(nw?5:9),a:.1+r()*.3,ph:r()*TAU,ch:CHARS.charAt(Math.floor(r()*CHARS.length)),c:r()<.16?GL[r()<.5?0:2]:GLYPH})}
 return{w:w,h:h,f:c,plate:C(c[0],c[1],nw?236:430,f(BG[6])),art:art,txt:txt,thread:nw?'M0 244 C 40 214 70 274 '+(c[0]-orbit-half)+' 244':'M0 356 C 140 296 240 420 '+(c[0]-orbit-half)+' 356',
  live:function(g,t){g.textAlign='center';g.textBaseline='middle';dust.forEach(function(q){g.font='500 '+Math.round(q.s)+'px '+MONO;g.fillStyle=q.c;g.globalAlpha=q.a*(.75+.25*Math.sin(t*.6+q.ph));g.fillText(q.ch,q.x+Math.sin(t*.17+q.ph)*(nw?7:12),q.y+Math.cos(t*.13+q.ph*2)*(nw?6:10))});g.globalAlpha=1;
   var a=t*.8-Math.PI*.62;[0,1].forEach(function(i){var an=a+i*Math.PI,x=c[0]+Math.cos(an)*orbit,y=c[1]+Math.sin(an)*orbit,col=GL[i?2:0],j;
     g.strokeStyle=col;g.lineWidth=2;g.lineCap='round';for(j=0;j<10;j++){g.globalAlpha=.8*(1-j/10);g.beginPath();g.arc(c[0],c[1],orbit+half,an-(j+1)*.11,an-j*.11);g.stroke()}g.globalAlpha=1;
     /* each half is a half disc, flat side turned to its partner */
     g.fillStyle=col;g.beginPath();g.arc(x,y,half,an-Math.PI/2,an+Math.PI/2);g.closePath();g.fill()})}}}
var PICS=[market,company,finance,report,statement,invoice,entry];
/* ---- the dive ---- */
var levels=$$('.x-zoom-level'),dive=$('.x-zoom-dive'),stage=$('.x-zoom-stage'),side=$('.x-zoom-side'),view=$('.x-zoom-levels');
var ruler=$('.x-zoom-ruler'),rol=$('ol',ruler),bead=$('.x-zoom-bead'),now=$('.x-zoom-now'),read=$('.x-zoom-read');
var N=levels.length,B=7,BG=['#0e1c31','#14294a','#0e1c31','#f8f8f6','#ffffff','#eceff1','#0e1c31'];
var NAMES=levels.map(function(l){return l.getAttribute('data-name')});
var COUNT=levels.map(function(l){return[$('.x-zoom-count b',l).textContent,$('.x-zoom-count span',l).textContent]});
var SAY=levels.map(function(l){return $('.x-zoom-say',l).textContent});
var pics=[],dom=[],made=0,built=false,near=false,isDive=false,narrow=false,geo=null,Z=0,cur=-1,lastBg='',clock=0;

function svg(w,h,cls,inner){return '<svg class="'+cls+'" viewBox="0 0 '+w+' '+h+'" aria-hidden="true" focusable="false">'+inner+'</svg>'}
function texture(c,p,k){var W=Math.round(p.w*k),H=Math.round(p.h*k);if(c.width!==W||c.height!==H){c.width=W;c.height=H}var x=c.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,W,H);x.setTransform(k,0,0,k,0,0);if(p.tex)p.tex(x)}
function make(i){var l=levels[i],p=PICS[i](narrow),pic=$('.x-zoom-pic',l),art=$('.x-zoom-art',l);
  if(!art){art=d.createElement('div');art.className='x-zoom-art';art.setAttribute('aria-hidden','true');pic.appendChild(art)}
  art.style.cssText='--ar:'+p.w+'/'+p.h;
  art.innerHTML=svg(p.w,p.h,'plate',p.plate||'')+'<canvas class="tex"></canvas>'+svg(p.w,p.h,'art',p.art||'')+'<canvas class="live"></canvas>'+svg(p.w,p.h,'tx',p.txt||'');
  pics[i]=p;dom[i]={li:l,art:art,plate:art.children[0],tex:art.children[1],shp:art.children[2],live:art.children[3],g:art.children[3].getContext('2d'),tx:art.children[4],on:null,wc:null}}
function build(isNarrow){if(isNarrow!==narrow)made=0;narrow=isNarrow;while(made<N)make(made++);built=true;
 sec.classList.add('has-art');
 if(d.fonts&&d.fonts.load)Promise.all([d.fonts.load('500 12px "Martian Mono"'),d.fonts.load('700 20px Archivo')]).then(function(){paintTextures()},function(){})}
/* textures are drawn at the size they are seen at rest; moving things get a canvas of their own inside each level, so a child always covers its parent */
function paintTextures(){var r=window.devicePixelRatio||1;pics.forEach(function(p,i){var o=dom[i],cssW=isDive&&geo?p.w*geo.fit:(o.art.clientWidth||p.w),k=cssW/p.w;
  texture(o.tex,p,clamp(k*Math.min(r,2),.6,2.4));var c=o.live,q=clamp(k*Math.min(r,1.5),.5,2),W=Math.round(p.w*q),H=Math.round(p.h*q);if(c.width!==W||c.height!==H){c.width=W;c.height=H}
  drawLive(i,isDive?clock:0,isDive?o.mk:1)})}
function drawLive(j,t,mark){var o=dom[j],p=pics[j],g=o.g,k=o.live.width/p.w;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,o.live.width,o.live.height);g.setTransform(k,0,0,k,0,0);g.globalAlpha=1;
 if(mark===undefined)mark=1;if(mark>.01&&p.thread)thread(g,p,t,mark,j);if(p.live){g.save();p.live(g,t);g.restore()}if(mark>.01&&j<N-1)ring(g,p,t,mark,j);g.globalAlpha=1}
function drawAll(t){if(isDive)dom.forEach(function(o,j){if(o.on&&o.s<2.2)drawLive(j,t,o.mk)})}

function layout(){if(!isDive){var w=($('.x-zoom-pic',levels[0]).clientWidth)||900,n=w<620;if(n!==narrow||!built)build(n);paintTextures();return}
 var sw=stage.clientWidth,sh=stage.clientHeight,small=S.small(),cs=getComputedStyle(d.documentElement),bar=parseFloat(cs.getPropertyValue('--bar'))||76,strip=parseFloat(cs.getPropertyValue('--strip'))||0;
 var sr=side.getBoundingClientRect(),st=stage.getBoundingClientRect();
 var vx=small?0:Math.round(sr.right-st.left-6),vw=sw-vx,vh=sh;
 var pad=small?{l:6,r:6,t:Math.round(sr.bottom-st.top+6),b:52}:{l:24,r:strip+20,t:bar+14,b:14};
 var uw=vw-pad.l-pad.r,uh=vh-pad.t-pad.b,n2=uw<620;if(n2!==narrow||!built)build(n2);
 var p=pics[0],fit=Math.min(uw/p.w,uh/p.h,1.5);
 geo={vx:vx,vw:vw,vh:vh,fit:fit,cx:pad.l+uw/2,cy:pad.t+uh/2,small:small};
 stage.style.setProperty('--vx',vx+'px');stage.style.setProperty('--ml',small?'0px':'56px');
 stage.style.setProperty('--mt0',(small?pad.t-44:bar-12)+'px');stage.style.setProperty('--mt',(small?pad.t+4:bar+22)+'px');
 dom.forEach(function(o,i){o.art.style.width=(pics[i].w*fit)+'px';o.art.style.height=(pics[i].h*fit)+'px';o.on=null;o.wc=null});
 paintTextures();measureRuler();apply(Z)}

/* where every visible level is on screen: a point a of level i is drawn at (X + a*K, Y + a*K) */
var tf=[];
function camera(z){var i=Math.min(N-2,Math.floor(z)),u=z-i,p=pics[i],fit=geo.fit,c=[p.w/2,p.h/2],bu=Math.pow(B,u);
 var o0x=geo.cx-c[0]*fit,o0y=geo.cy-c[1]*fit,px=o0x+p.f[0]*fit,py=o0y+p.f[1]*fit,qx=(B*px-geo.cx)/(B-1),qy=(B*py-geo.cy)/(B-1);
 var K=bu*fit,X=qx+bu*(o0x-qx),Y=qy+bu*(o0y-qy);
 for(var j=0;j<N;j++)tf[j]=null;
 tf[i]={K:K,X:X,Y:Y};
 tf[i+1]={K:K/B,X:X+(p.f[0]-c[0]/B)*K,Y:Y+(p.f[1]-c[1]/B)*K};
 if(i>0){var q=pics[i-1];tf[i-1]={K:K*B,X:X+(c[0]-q.f[0]*B)*K,Y:Y+(c[1]-q.f[1]*B)*K}}}
function alphas(s){return{fade:1-clamp((s-2.6)/1.8),plate:clamp((s-.15)/.08),art:clamp((s-.18)/.24),tx:clamp((s-.62)/.28)*(1-clamp((s-1.22)/.55))}}
var op=function(e,v){v=v>.995?1:v<.005?0:Math.round(v*200)/200;if(e._o!==v){e._o=v;e.style.opacity=v}};
function apply(z){if(!geo)return;Z=z;camera(z);
 dom.forEach(function(o,j){var t=tf[j],s=t?t.K/geo.fit:0,a=t&&alphas(s),on=!!t&&a.plate>0&&a.fade>0;
  if(on!==o.on){o.on=on;o.art.style.display=on?'block':'none'}
  if(!on)return;
  var st=Math.abs(s-1)<.03;if(st!==o.st){o.st=st;o.art.classList.toggle('settled',st)}
  o.s=s;o.mk=(j?clamp((s-.75)/.25):1)*(1-clamp((s-1.05)/.5));
  var wc=s>1.02;if(wc!==o.wc){o.wc=wc;o.art.style.willChange=wc?'transform':'auto'}
  o.art.style.transform='translate('+t.X.toFixed(2)+'px,'+t.Y.toFixed(2)+'px) scale('+s.toFixed(5)+')';
  op(o.art,a.fade);
  var p=pics[j],pl=j?a.plate:1,ar=j?a.art:1;
  if(p.unfold){var k=clamp((s-.16)/.42);o.plate.style.transform=k<1?'scaleY('+(.06+.94*smooth(k)).toFixed(3)+')':'';ar=clamp((s-.3)/.22)}
  op(o.plate,pl);op(o.tex,ar);op(o.shp,ar);op(o.tx,j?a.tx:a.tx+(s<1?1:0))});
 var i=Math.min(N-2,Math.floor(z)),u=z-i,mix=smooth(clamp((u-.5)/.42)),bg=blend(BG[i],BG[i+1],mix);
 if(bg!==lastBg){lastBg=bg;stage.style.setProperty('--zbg',bg);var light=lum(bg)>.52;sec.classList.toggle('is-light',light);var tone=light?'light':'dark';if(sec.dataset.tone!==tone)sec.dataset.tone=tone}
 setCurrent(clamp(Math.round(z),0,N-1),z);drawAll(clock)}
function blend(a,b,t){if(t<=0)return a;if(t>=1)return b;var x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16),o=0,k;for(k=16;k>=0;k-=8)o=o*256+Math.round(lerp(x>>k&255,y>>k&255,t));return '#'+(o+16777216).toString(16).slice(1)}
function lum(h){var n=parseInt(h.slice(1),16);return(.2126*(n>>16&255)+.7152*(n>>8&255)+.0722*(n&255))/255}

var LIGHT=[0,0,0,1,1,1,0];
function thread(g,p,t,a,j){var c=p.curve||(p.curve=parseCurve(p.thread)),light=LIGHT[j],i,q;
 g.save();g.lineCap='round';g.strokeStyle=light?'#335e8b':'#dff1ec';g.globalAlpha=a*(light?.4:.34);g.lineWidth=p.w>500?1.4:1.1;g.stroke(p.path2d||(p.path2d=new Path2D(p.thread)));
 g.fillStyle=light?'#335e8b':'#ffffff';for(i=0;i<5;i++){var k=((t*.16+i/5)%1+1)%1;q=bez(c,k);g.globalAlpha=a*Math.min(1,k*5,(1-k)*7);g.beginPath();g.arc(q[0],q[1],p.w>500?3:2.4,0,6.2832);g.fill()}
 g.restore()}
function ring(g,p,t,a,j){var light=LIGHT[j],k=(t*.55)%1,R=p.ring||(p.w>500?20:15),K=1;g.save();g.strokeStyle=light?'#a55a3f':'#ffffff';g.lineWidth=2/K;g.globalAlpha=a*.9;var B2=p.ringBox,round=function(x,w,h,r){var l=p.f[0]-w/2,t=p.f[1]-h/2;x.beginPath();x.moveTo(l+r,t);x.arcTo(l+w,t,l+w,t+h,r);x.arcTo(l+w,t+h,l,t+h,r);x.arcTo(l,t+h,l,t,r);x.arcTo(l,t,l+w,t,r);x.closePath()};
 if(B2)round(g,B2[0],B2[1],Math.min(8,B2[0]/2,B2[1]/2));else{g.beginPath();g.arc(p.f[0],p.f[1],R,0,6.2832)}g.stroke();
 g.globalAlpha=a*.8*(1-k);if(B2){var m=k*(p.pulse||10);round(g,B2[0]+m*2,B2[1]+m*2,Math.min(8,B2[0]/2,B2[1]/2)+m)}else{g.beginPath();g.arc(p.f[0],p.f[1],R+k*R*(R>50?.5:1.1),0,6.2832)}g.stroke();g.restore()}
/* threads are one or two cubic or quadratic curves written as path data: M, C and Q */
function parseCurve(s){var re=/([MCQL])([^MCQL]*)/g,m,segs=[],at=[0,0];while((m=re.exec(s))){var n=m[2].trim().split(/[\s,]+/).map(Number);if(m[1]==='M')at=n;else if(m[1]==='Q'){segs.push([at,[n[0],n[1]],[n[0],n[1]],[n[2],n[3]],1]);at=[n[2],n[3]]}else if(m[1]==='C'){segs.push([at,[n[0],n[1]],[n[2],n[3]],[n[4],n[5]]]);at=[n[4],n[5]]}else{segs.push([at,at,[n[0],n[1]],[n[0],n[1]]]);at=n}}
 segs.forEach(function(q){if(q[4]){var a=q[0],c=q[1],b=q[3];q[1]=[a[0]+2/3*(c[0]-a[0]),a[1]+2/3*(c[1]-a[1])];q[2]=[b[0]+2/3*(c[0]-b[0]),b[1]+2/3*(c[1]-b[1])]}});return segs}
function bez(segs,k){var n=segs.length,i=Math.min(n-1,Math.floor(k*n)),u=k*n-i,q=segs[i],v=1-u,a=v*v*v,b=3*v*v*u,c=3*v*u*u,e=u*u*u;return[a*q[0][0]+b*q[1][0]+c*q[2][0]+e*q[3][0],a*q[0][1]+b*q[1][1]+c*q[2][1]+e*q[3][1]]}

/* ---- left column: ruler, sentence, readout ---- */
var rows=[],btns=[],beadAt=[];
NAMES.forEach(function(n,i){var li=d.createElement('li'),b=d.createElement('button'),p=d.createElement('p'),sp=d.createElement('span');b.type='button';sp.textContent=n;b.appendChild(sp);b.setAttribute('aria-label',(i+1)+' of '+N+': '+n);p.textContent=SAY[i];li.appendChild(b);li.appendChild(p);rol.appendChild(li);rows.push(li);btns.push(b);b.onclick=function(){jump(i)}});
function measureRuler(){if(!geo)return;var keep=cur<0?0:cur;beadAt=rows.map(function(_,i){return null});rows.forEach(function(li,i){li.classList.toggle('on',i===keep);if(i===keep)btns[i].setAttribute('aria-current','step');else btns[i].removeAttribute('aria-current')});
 beadAt=btns.map(function(b){var li=b.parentNode;return geo.small?li.offsetLeft+li.offsetWidth/2:li.offsetTop+b.offsetHeight/2});
 ruler.style.setProperty('--last',(ruler.offsetHeight-(rows[N-1].offsetTop+17))+'px');moveBead(Z)}
function moveBead(z){if(!beadAt.length)return;var i=Math.min(N-2,Math.floor(z)),y=lerp(beadAt[i],beadAt[i+1],z-i);bead.style.transform=geo.small?'translate('+(y-6.5).toFixed(1)+'px,0)':'translate(0,'+y.toFixed(1)+'px)'}
function setCurrent(c,z){if(c!==cur){var first=cur<0,dir=c>cur?1:-1;cur=c;
  read.children[0].textContent=COUNT[c][0];read.children[1].textContent=COUNT[c][1];
  now.innerHTML='<b></b><span></span>';now.children[0].textContent=NAMES[c];now.children[1].textContent=SAY[c];
  if(!first&&!S.still&&read.animate){read.animate([{opacity:0,transform:'translateY('+14*dir+'px)'},{opacity:1,transform:'none'}],{duration:320,easing:'cubic-bezier(.16,1,.3,1)'})}
  measureRuler()}else moveBead(z)}

/* ---- scroll to z: a soft staircase, each level rests for about half of its scroll ---- */
var PAD=.3,SPAN=N-1+2*PAD;
function stair(t){t=clamp(t,0,N-1);var i=Math.min(N-2,Math.floor(t)),w=t-i;return i+.08*w+.92*smooth(clamp((w-.22)/.56))}
function fromP(p){return stair(p*SPAN-PAD)}
function pFor(i){return i<=0?0:i>=N-1?1:(i+PAD)/SPAN}
function jump(i){var r=dive.getBoundingClientRect();window.scrollTo({top:Math.round(scrollY+r.top+pFor(i)*(r.height-innerHeight)),behavior:S.still?'auto':'smooth'})}

/* ---- switching between the dive and the plain sequence ---- */
function setMode(){var want=!S.flat();if(want===isDive&&built)return;isDive=want;
 sec.classList.toggle('is-dive',want);ruler.hidden=now.hidden=read.hidden=!want;
 levels.forEach(function(l,i){if(want){l.removeAttribute('data-tone');l.removeAttribute('data-bar')}else{l.setAttribute('data-tone',i>=3&&i<=5?'light':'dark');l.setAttribute('data-bar',BG[i])}});
 if(!want){sec.dataset.tone='dark';sec.classList.remove('is-light');lastBg='';dom.forEach(function(o){o.art.style.cssText='--ar:'+pics[dom.indexOf(o)].w+'/'+pics[dom.indexOf(o)].h;['plate','tex','shp','tx'].forEach(function(k){o[k].style.cssText='';o[k]._o=undefined});o.art._o=undefined;o.on=o.wc=null});geo=null}
 else dom.forEach(function(o){o.art.style.cssText='';o.art._o=undefined});
 cur=-1;if(want&&!near){setCurrent(0,0);return}layout();if(want){Z=fromP(curP());apply(Z)}}
function curP(){var r=dive.getBoundingClientRect(),L=r.height-innerHeight;return L>0?clamp(-r.top/L):0}
/* which level is being read, kept while scrolling, so that pausing or turning the phone does not lose it */
var inDive=false,seen=0;
function nearest(){var best=1e9,k=0;levels.forEach(function(l,i){var b=l.getBoundingClientRect(),dist=Math.abs((b.top+b.bottom)/2-innerHeight/2);if(dist<best){best=dist;k=i}});return k}
S.progress(dive,function(p){inDive=p>0&&p<1;if(!isDive)seen=nearest();else if(geo)apply(fromP(p))});
var lastW=0,lastH=0;
S.scene(dive,{margin:900,init:function(){near=true},resize:function(){var w=stage.clientWidth,h=isDive?stage.clientHeight:0;if(w!==lastW||h!==lastH){lastW=w;lastH=h;layout();if(isDive&&geo)apply(fromP(curP()))}},
 tick:function(t){clock=t;drawAll(t)},draw:function(){drawAll(clock)}});
S.onFlat(function(){near=true;var want=!S.flat();if(want===isDive&&built)return;var r=dive.getBoundingClientRect(),inside=inDive||r.top<innerHeight*.5&&r.bottom>innerHeight*.5,k=!isDive?seen:cur<0?0:cur;
 setMode();lastW=stage.clientWidth;lastH=isDive?stage.clientHeight:0;
 if(inside){if(isDive){var q=dive.getBoundingClientRect();window.scrollTo({top:Math.round(scrollY+q.top+pFor(k)*(q.height-innerHeight)),behavior:'instant'})}else window.scrollTo({top:Math.round(scrollY+levels[k].getBoundingClientRect().top-20),behavior:'instant'})}S.mark()});
setMode();
/* the seven pictures are made one by one in quiet moments, several screens before they are needed */
if(!built)(function(){var quiet=window.requestIdleCallback?function(f){requestIdleCallback(f,{timeout:2000})}:function(f){setTimeout(f,150)},
  next=function(){if(built||S.still||made>=N)return;make(made++);quiet(next)},
  io=new IntersectionObserver(function(e){if(!e[e.length-1].isIntersecting)return;io.disconnect();if(!built&&!made){narrow=innerWidth<632;quiet(next)}},{rootMargin:Math.round(innerHeight*7)+'px 0px'});io.observe(dive)})();

/* ---- the climb: one receipt travels back up and changes a number at every level ---- */
var climb=$('.x-zoom-climb'),ladder=$('.x-zoom-ladder'),strips=$$('.x-zoom-strip'),post=$('.x-zoom-post'),atom=$('.x-zoom-atom'),lit=$('.x-zoom-thread>i'),live=$('.x-zoom-live');
var nodes=strips.map(function(){var i=d.createElement('i');i.className='x-zoom-node';i.setAttribute('aria-hidden','true');ladder.appendChild(i);return i}),mids=[],timers=[],state='ready',at=0;
sec.classList.add('has-climb');post.hidden=false;
/* once the signal has passed, each level also says what it showed before */
strips.forEach(function(li){var old=S.$('.x-zoom-roll .was',li);if(!old)return;var p=d.createElement('span');p.className='x-zoom-prev';p.textContent='was '+old.textContent;var chg=S.$('.x-zoom-chg',li);chg.insertBefore(p,chg.firstChild)});
var SAID='Posted. Dr Bank, Cr Receivables '+V.amt+'. Invoice '+H.no+' is paid. Customer '+V.cust+' now owes '+V.owed1+'. 31 to 60 days is now '+V.b2after+'. Cash on hand is now '+V.cash1+'. Days to collect is now '+V.dso1+'. Overdue share is now '+V.od1+'.';
function hideOld(li,on){S.$$('.was',li).forEach(function(e){if(on)e.setAttribute('aria-hidden','true');else e.removeAttribute('aria-hidden')});S.$$('.is',li).forEach(function(e){if(on)e.removeAttribute('aria-hidden');else e.setAttribute('aria-hidden','true')})}
function place(){mids=strips.map(function(li){return li.offsetTop+li.offsetHeight/2});nodes.forEach(function(n,i){n.style.top=mids[i]+'px'});move(at)}
function move(k){at=k;if(!mids.length)return;atom.style.transform='translateY('+mids[k].toFixed(1)+'px)';lit.style.transform='scaleY('+(k/(strips.length-1)).toFixed(4)+')'}
function light(k){strips[k].classList.add('on');nodes[k].classList.add('on');hideOld(strips[k],true)}
function finish(){state='done';climb.classList.add('is-done');ladder.classList.remove('is-busy');post.textContent='Start again';post.removeAttribute('aria-disabled');live.textContent=SAID}
function reset(){timers.forEach(clearTimeout);timers=[];state='ready';climb.classList.remove('is-done');ladder.classList.remove('is-busy');strips.forEach(function(li,i){li.classList.remove('on');nodes[i].classList.remove('on');hideOld(li,false)});move(0);post.textContent='Post the receipt';post.removeAttribute('aria-disabled');live.textContent=''}
var STEP=650;
post.addEventListener('click',function(){if(state==='running')return;if(state==='done'){reset();return}
 if(S.still){strips.forEach(function(_,k){light(k)});move(strips.length-1);finish();return}
 /* on a small screen, bring the whole ladder into view before the signal starts */
 var below=ladder.getBoundingClientRect().bottom-(innerHeight-(S.small()?58:16)),spare=post.getBoundingClientRect().top-(S.small()?76:90);if(below>0&&spare>0)window.scrollBy({top:Math.min(below,spare),behavior:'smooth'});
 state='running';ladder.classList.add('is-busy');post.setAttribute('aria-disabled','true');live.textContent='';
 strips.forEach(function(_,k){timers.push(setTimeout(function(){move(k);timers.push(setTimeout(function(){light(k);if(k===strips.length-1)finish()},k?440:60))},k*STEP))})});
S.onStill(function(v){if(v&&state==='running'){timers.forEach(clearTimeout);strips.forEach(function(_,k){light(k)});move(strips.length-1);finish()}});
strips.forEach(function(li){hideOld(li,false)});place();
if(window.ResizeObserver)new ResizeObserver(place).observe(ladder);
})();
