/* Chapter 3: the endless zoom (seven pictures, each inside a detail of the one before) and the climb back up.
   Two routes lead down from Finance: receivables and payables. Every figure comes from DATA, the rule labels from RULES, the outlines from MAPS. */
(function(){
'use strict';
var S=window.SITE,D=window.DATA,M=window.MAPS,RU=window.RULES;if(!S||!D||!M||!RU)return;
var sec=S.$('.x-zoom');if(!sec)return;
var $=function(s,e){return S.$(s,e||sec)},$$=function(s,e){return S.$$(s,e||sec)},d=document;
var F=D.F,clamp=S.clamp,smooth=S.smooth,lerp=S.lerp;
/* ---- every figure, from DATA ---- */
var A=D.aging(),H=D.HERO,ST=D.story();
var CO=A.open.filter(function(o){return o.c===H.c}).sort(function(a,b){return a.date-b.date});
var CUSTOMER=D.cust(H.c),OWED=D.sum(CO,'bal'),LINE1=12000,LINE2=4400,LINE3=H.amt-LINE1-LINE2;
/* payables: the bill the story follows is the one held as a possible duplicate */
var AP=D.apAging(),APO=D.apOpen(),BX=APO.filter(function(o){return o.hold==='Possible duplicate'})[0];
var SB=APO.filter(function(o){return o.s===BX.s}).sort(function(a,b){return a.date-b.date}),SOWED=D.sum(SB,'bal'),SUP=D.SUPP.filter(function(s){return s.id===BX.s})[0];
var BLINE2=16500,BLINE1=BX.bal-BLINE2,WC=D.wc();
var RES=D.pl('actual',0,11).result,BUDGET=D.pl('budget',0,11).result;
var MONTHS='January February March April May June July August September October November December'.split(' ');
var dueD=D.date(H.due),DUELONG=dueD.d+' '+MONTHS[dueD.m];
var WORDS=['no','one','two','three','four','five','six','seven','eight','nine'];
var minus=function(s){return '\u2212'+s},word=function(n){return WORDS[n]||String(n)};
var V={nMkt:String(M.keys.length),nOpen:String(A.open.length),nCust:String(CO.length),nCustWord:word(CO.length),
 asAt:F.date(D.AS_AT),total:F.k(A.total),over90:F.k(A.over90),amt:F.k(ST.amt),late:String(ST.late),cust:String(H.c),owed:F.k(ST.owed[0]),owed1:F.k(ST.owed[1]),dueLong:DUELONG,
 line1:F.k(LINE1),line2:F.k(LINE2),line3:F.k(LINE3),b2after:F.k(ST.bucket[1]),cash0:F.k(ST.cash[0]),cash1:F.k(ST.cash[1]),dso0:ST.dso[0].toFixed(1),dso1:ST.dso[1].toFixed(1),od0:F.p(ST.overdue[0]),od1:F.p(ST.overdue[1]),
 dOwed:minus(F.k(ST.amt)),dBucket:minus(F.k(ST.amt)),dCash:'+'+F.k(ST.amt),dDso:minus((+ST.dso[0].toFixed(1)-+ST.dso[1].toFixed(1)).toFixed(1)),dOd:minus(((+(ST.overdue[0]*100).toFixed(1))-(+(ST.overdue[1]*100).toFixed(1))).toFixed(1))+' points',
 wcNet:F.k(WC.net),
 nBill:String(APO.length),apTotal:F.k(AP.total),apHold:F.k(AP.hold),supp:String(BX.s),sowed:F.k(SOWED),sowed1:F.k(SOWED-BX.bal),nSupp:String(SB.length),nSuppWord:word(SB.length),
 bno:BX.no,bdate:F.date(BX.date),bdue:F.date(BX.due),bamt:F.k(BX.bal),bline1:F.k(BLINE1),bline2:F.k(BLINE2),
 g1after:F.k(AP.bucket[BX.b]-BX.bal),apAfter:F.k(AP.total-BX.bal),res0:F.k(RES),res1:F.k(RES+BX.bal),bud0:F.k(RES-BUDGET),bud1:F.k(RES+BX.bal-BUDGET),
 dSupp:minus(F.k(BX.bal)),dLate:minus(F.k(BX.bal)),dAp:minus(F.k(BX.bal)),dRes:'+'+F.k(BX.bal),dBud:'+'+F.k(BX.bal)};
A.bucket.forEach(function(x,i){V['b'+i]=F.k(x)});
AP.bucket.forEach(function(x,i){V['g'+i]=F.k(x)});
V.nFlow=String($$('.x-zoom-flows li').length);
V.nTeams=String($$('.x-zoom-level[data-level="1"] .x-zoom-words li').length);
CO.forEach(function(o,i){V['r'+i+'no']=o.no;V['r'+i+'date']=F.date(o.date);V['r'+i+'due']=F.date(o.due);V['r'+i+'late']=String(o.late);V['r'+i+'amt']=F.k(o.bal)});
SB.forEach(function(o,i){V['s'+i+'no']=o.no;V['s'+i+'date']=F.date(o.date);V['s'+i+'due']=F.date(o.due);V['s'+i+'late']=String(o.late);V['s'+i+'amt']=F.k(o.bal);V['s'+i+'st']=o.hold?'On hold':'Approved'});
RU.lines.forEach(function(l,i){V['l'+i+'name']=l.name;V['l'+i+'text']=l.text});
$$('[data-v]').forEach(function(e){var v=V[e.getAttribute('data-v')];if(v!==undefined&&e.textContent!==v)e.textContent=v});
/* ---- the open print, small: on the Finance picture the globe stands over the cord, the pound, the riyal and the dirham on its curve.
   It is a still taken from the print itself at the very size it is seen, once for each size; without WebGL, a saved picture of it ---- */
var stills={},wanted={},flatPic=null;
/* the saved picture: its size, the side of a currency in it, and the foot of the riyal */
var PIC={w:1080,h:480,g:130,b:200};
/* in the picture's own units: the centre, the side g of a currency, the foot of the riyal b, how far the other two stand from it,
   the box the still fills, and the top of the cord */
function spot(nw){return nw?{cx:134,b:86,g:50,off:98,x:-53,y:0,w:375,hh:184,top:122,pitch:2.2}
 :{cx:368,b:152,g:96,off:187,x:8,y:0,w:720,hh:328,top:186,pitch:2.7}}
/* the riyal in the middle and highest, the pound and the dirham a third of a side lower; and the horizon under them */
function cells(q){return[[q.cx,q.b],[q.cx-q.off,q.b+q.g*.32],[q.cx+q.off,q.b+q.g*.32]]}
function horizonY(q){return q.b+q.g*.47}
/* the still fades out towards its own edges, so that it never ends in a line; where it reaches past the left of the art, from there */
function soften(x,W,H,from,to){x.globalCompositeOperation='destination-out';
 [[from,0,to,0],[W,0,W*.88,0],[0,0,0,H*.1],[0,H,0,H*.72]].forEach(function(e){var g=x.createLinearGradient(e[0],e[1],e[2],e[3]);g.addColorStop(0,'#000');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,W,H)});x.globalCompositeOperation='source-over'}
function saved(){if(flatPic)return;flatPic=new Image();flatPic.onload=function(){paintTextures()};flatPic.src='assets/slides/print-levels.webp'}
function takeStill(nw,k){var key=(nw?'n':'w')+k;if(wanted[key])return key;wanted[key]=true;
 var q=spot(nw),c=d.createElement('canvas'),made=null,at=cells(q).map(function(p){return[p[0]-q.x,p[1]-q.y,q.g]});
 try{made=window.PRINT&&window.PRINT.mount(c,{still:true,keep:true,w:q.w,h:q.hh,dpr:k,time:7,
   place:function(){return{sar:at[0],gbp:at[1],aed:at[2],y:horizonY(q)-q.y,pitch:q.pitch,span:q.g*4,gain:1.14}},
   onready:function(){var o=d.createElement('canvas');o.width=c.width;o.height=c.height;var x=o.getContext('2d');x.drawImage(c,0,0);var z=o.width/q.w,l=Math.max(0,-q.x)*z;soften(x,o.width,o.height,l,l+(nw?20*z:o.width*.12));stills[key]=o;
    var gl=c.getContext('webgl'),lose=gl&&gl.getExtension('WEBGL_lose_context');if(lose)lose.loseContext();setTimeout(paintTextures,0)}})}catch(e){made=null}
 if(!made)saved();return key}
function drawPrint(x,nw){var q=spot(nw),k=Math.round(x.getTransform().a*100)/100,im=stills[takeStill(nw,k)],n;
 /* until the still of this size is ready, one of another size stands in */
 if(!im)for(n in stills)if(n.charAt(0)===(nw?'n':'w'))im=stills[n];
 if(im){x.save();x.setTransform(1,0,0,1,0,0);x.drawImage(im,Math.round(q.x*k),Math.round(q.y*k),Math.round(q.w*k),Math.round(q.hh*k));x.restore()}
 else if(flatPic&&flatPic.complete&&flatPic.naturalWidth){var z=q.g/PIC.g;x.drawImage(flatPic,q.cx-PIC.w*z/2,q.b-PIC.b*z,PIC.w*z,PIC.h*z)}}
/* the print in a few strokes: a small globe with its meridians and parallels, long lines out to both sides and a bridge arch over it */
function tinyPrint(x,y,u){var p=function(a){return a.map(function(v,i){return i%2?n1(y+v*u):n1(x+v*u)}).join(' ')},out='';
 out+=P('M'+p([-14,9])+'A'+n1(14*u)+' '+n1(14*u)+' 0 0 1 '+p([14,9]),sk(PC[1],1.1));
 [[-12.1,3,6],[-9.3,-.5,1.8]].forEach(function(l){out+=P('M'+p([l[0],l[1]])+'Q'+p([0,l[2]])+' '+p([-l[0],l[1]]),sk(PC[1],.8,.8))});
 [-7.5,0,7.5].forEach(function(m){out+=P('M'+p([0,-4])+'Q'+p([m,0])+' '+p([m,9]),sk(PC[1],.8,.8))});
 out+=P('M'+p([-24,10])+'Q'+p([-12,7.6])+' '+p([0,9])+'Q'+p([12,10.4])+' '+p([24,8]),sk(PC[4],.9,.95))+P('M'+p([-19,13])+'Q'+p([0,11.4])+' '+p([19,13]),sk(PC[4],.8,.6));
 out+=P('M'+p([-18,5])+'Q'+p([-10,-11])+' '+p([0,-7.5])+'Q'+p([10,-11])+' '+p([18,5]),sk(GLYPH,1.2));
 [[-18,5,PC[0]],[0,-7.5,PC[1]],[18,5,PC[3]]].forEach(function(m){out+=C(x+m[0]*u,y+m[1]*u,1.9*u,f(m[2]))});return out}
/* where the ledger characters run: out of the head of the cord and along the horizon to one side, under the currencies */
function horizon(nw,s){var q=spot(nw),x0=q.cx+s*(nw?12:22),xe=q.cx+s*(nw?(s<0?110:150):340),y0=q.top-(nw?1:3),y1=horizonY(q)+(nw?9:0),l=[],i;
 for(i=0;i<=40;i++){var u=i/40;l.push([x0+(xe-x0)*Math.pow(u,1.15),y0-(y0-y1)*Math.sin(Math.min(1,u*3.2)*Math.PI/2)+Math.sin(u*8+s*2)*(nw?2:4.5)*u])}return l}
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

/* ======== 1. Countries: three maps, companies on them, and one difference in the rules on each line between them ======== */
var MTONE={uae:'#ecd6a0',ksa:'#aadece',uk:'#a0c8e8'},WHITE='#ffffff';
var FOCAL=[46,23.8];
var HOUSES={uk:[[-0.6,51.6],[-2.2,53.3],[-4.2,55.9],[-3.6,51.9],[-6.6,54.6],[-1.3,52.4],[-1.8,54.6]],
 uae:[[54.4,23.9],[55.15,24.85],[52.9,23.35],[56.05,25.15],[54.3,23.15],[55.35,23.75]],
 ksa:[[40.2,22],[49.4,26],[38.2,27],[43.5,19.3],[50.3,21.2],[44.3,27.3],[46.9,19.9]]};
var INNER={uk:[[0,5],[5,1],[1,6],[6,2],[3,1],[4,2]],uae:[[0,1],[1,3],[0,4],[4,2],[0,5],[5,3]],ksa:[[0,2],[2,5],[5,1],[1,4],[4,6],[6,3],[3,0]]};
/* the three lines between the countries: from one company to another, through the place where its label sits */
var JOIN={'uae-ksa':[['uae',0],['ksa',4]],'ksa-uk':[['ksa',3],['uk',3]],'uae-uk':[['uk',2],['uae',1]]};
function countries(nw){var w=nw?360:900,h=nw?480:700,ns=nw?15:26,fr=1/7,mr=nw?[170,228]:[385,315],art='',txt='',at={},maps=[],inner=[];
 var lay=nw?{uk:{x:10,y:8,w:118,h:174,nx:69,ny:202},uae:{x:204,y:84,w:146,h:112,nx:282,ny:76},ksa:{x:40,y:260,w:294,h:216,ll:[44.6,28.3]}}
  :{uk:{x:58,y:20,w:240,h:342,nx:254,ny:214,start:1},uae:{x:576,y:118,w:300,h:236,nx:664,ny:196},ksa:{x:232,y:298,w:490,h:398,ll:[44.5,28.4]}};
 M.keys.forEach(function(k){var l=lay[k],fit=M.fit(k,l.w,l.h,0),to=function(ll){var q=fit(ll[0],ll[1]);return[l.x+q[0],l.y+q[1]]},col=MTONE[k];
  maps.push({k:k,l:l,col:col,to:to});at[k]=HOUSES[k].map(to);
  art+='<g transform="translate('+l.x+' '+l.y+')">'+P(M.path(k,l.w,l.h,0),f(col)+' fill-opacity=".07" stroke="'+col+'" stroke-width="'+(nw?1:1.4)+'" stroke-opacity=".95" stroke-linejoin="round"')+'</g>';
  INNER[k].forEach(function(p,i){var a=at[k][p[0]],b=at[k][p[1]],dx=b[0]-a[0],dy=b[1]-a[1],v=(i%2?1:-1)*.14,c=[(a[0]+b[0])/2-dy*v,(a[1]+b[1])/2+dx*v];inner.push({l:[a,c,b],col:col,ph:(i*.37)%1});art+=P('M'+a[0].toFixed(1)+' '+a[1].toFixed(1)+'Q'+c[0].toFixed(1)+' '+c[1].toFixed(1)+' '+b[0].toFixed(1)+' '+b[1].toFixed(1),sk(col,1,.28))})});
 /* the company we fall into: the next level, seven times smaller */
 var F0=maps.filter(function(m){return m.k==='ksa'})[0].to(FOCAL),k=fr,rx=mr[0]*k,ry=mr[1]*k;
 /* the lines and their labels */
 var mid=nw?{'uae-uk':[262,26],'ksa-uk':[94,234],'uae-ksa':[298,234]}:{'uae-uk':[452,76],'ksa-uk':[134,500],'uae-ksa':[786,436]},links=[],size=nw?15:18;
 RU.lines.forEach(function(r){var key=r.a+'-'+r.b,j=JOIN[key];if(!j)return;var a=at[j[0][0]][j[0][1]],b=at[j[1][0]][j[1][1]],m=mid[key],c=[2*m[0]-(a[0]+b[0])/2,2*m[1]-(a[1]+b[1])/2],l=[a,c,b],bw=Math.max(r.name.length*size*.6,r.text.length*size*.53)+(nw?14:30),bh=nw?42:60;
  links.push(l);art+=P('M'+a[0].toFixed(1)+' '+a[1].toFixed(1)+'Q'+c[0].toFixed(1)+' '+c[1].toFixed(1)+' '+b[0].toFixed(1)+' '+b[1].toFixed(1),sk(GLYPH,nw?1.2:1.5,.42));
  txt+=R(m[0]-bw/2,m[1]-bh/2,bw,bh,'rx="'+(nw?9:12)+'" fill="'+BG[0]+'" stroke="'+GLYPH+'" stroke-opacity=".42" stroke-width="1.2"')+T(m[0],m[1]-(nw?3:4),r.name,size,MID+' '+B8+' '+f(WHITE))+T(m[0],m[1]+(nw?15:20),r.text,size,MID+' '+f('#c7d6e0'))});
 art+=E(F0[0],F0[1],rx*1.55,ry*1.55,f(TINT[1])+' fill-opacity=".09"')+E(F0[0],F0[1],rx*1.28,ry*1.28,f(TINT[1])+' fill-opacity=".14"')+P(blob(F0[0],F0[1],rx,ry,2,.022),f(BG[1])+' stroke="'+TINT[1]+'" stroke-width="2.4"')+P(blob(F0[0],F0[1],rx-2,ry-2,2,.022),sk(TINT[1],.8,.5));
 var org=orgLayout(nw),mc=nw?[180,240]:[450,350];org.list.forEach(function(o){art+=E(F0[0]+(o.x-mc[0])*k,F0[1]+(o.y-mc[1])*k,org.rx*k,org.ry*k,f(o.c))});
 art+=E(F0[0],F0[1],org.fx*k,org.fy*k,f('#f1f8f5'))+E(F0[0],F0[1],org.cx*k,org.cy*k,f(BG[2]));
 maps.forEach(function(m){var l=m.l,q=l.ll?m.to(l.ll):[l.nx,l.ny];txt+=T(q[0],q[1],M.name[m.k],ns,(l.start?'':MID)+' '+B7+' '+f(WHITE)+' stroke="'+BG[0]+'" stroke-width="'+(nw?4:6)+'" stroke-linejoin="round" paint-order="stroke"')});
 return{w:w,h:h,f:F0,ring:nw?40:76,art:art,txt:txt,thread:nw?'M0 452 C 40 470 110 440 '+[F0[0]-36,F0[1]+14]:'M0 660 C 170 700 330 600 '+[F0[0]-82,F0[1]+30],
  tex:function(x){maps.forEach(function(m){var l=m.l,step=nw?5:8.4;x.fillStyle=m.col;x.globalAlpha=.5;M.dots(m.k,l.w,l.h,step,0).forEach(function(p){dot(x,l.x+p[0],l.y+p[1],nw?1.15:1.75)})});x.globalAlpha=1},
  live:function(g,t){var i;inner.forEach(function(n,i){if(i%2)return;flow(g,n.l,t,1,.16,n.ph,nw?1.8:2.6,'#fff')});
   maps.forEach(function(m){at[m.k].forEach(function(p,j){g.fillStyle=m.col;g.strokeStyle=m.col;g.globalAlpha=.42;g.lineWidth=nw?1:1.3;g.beginPath();g.arc(p[0],p[1],(nw?6:10.5)+Math.sin(t*1.1+j*1.9+m.l.x)*(nw?.5:.9),0,TAU);g.stroke();g.globalAlpha=1;g.fillStyle=j%3?m.col:'#fff';dot(g,p[0],p[1],nw?2.9:4.8)})});
   links.forEach(function(l,i){flow(g,l,t,3,.065,i*.23,nw?2.4:3.4,'#fff');flow(g,[l[2],l[1],l[0]],t,2,.055,i*.31+.25,nw?2:2.8,GL[1])});g.globalAlpha=1}}}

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
 var ks=[o.cx/34,o.cy/28];art+=P('M'+c[0]+' '+n1(c[1]-o.cy*.34)+'V'+n1(c[1]+o.cy*.72),sk(GLYPH,1.4,.8))+tinyPrint(c[0],c[1]-o.cy*.5,o.cy*.027);
 [-.24,-.06,.12,.3,.48].forEach(function(v,i){var y=c[1]+v*o.cy;[-1,1].forEach(function(s){art+=P('M'+c[0]+' '+n1(y)+'q'+n1(s*o.cx*.25)+' 0 '+n1(s*o.cx*(i===1&&s>0?.5:.62))+' '+n1(o.cy*.1),sk(PC[i],1.2))})});
 txt+=T(c[0],c[1]+o.fy-(nw?11:15),'Finance',nw?15:23,MID+' '+B8+' '+f(INK));
 return{w:w,h:h,f:c,ring:nw?52:90,plate:P(mem,f(BG[1])+' stroke="'+TINT[1]+'" stroke-width="'+(nw?2:3)+'"'),art:art,txt:txt,
  thread:nw?'M344 30 C 270 60 236 130 '+[c[0]+36,c[1]-46]:'M860 40 C 660 80 590 200 '+[c[0]+70,c[1]-62],
  tex:function(x){along(x,blobPts(c[0],c[1],M[0]+(nw?2:3),M[1]+(nw?2:3),2,.022,140),nw?7:11,nw?7.5:12,TINT[1],.9,91);along(x,blobPts(c[0],c[1],M[0]-(nw?9:16),M[1]-(nw?9:16),2,.022,140),nw?7:11,nw?6:9,TINT[1],.5,37);
    var r=rng(5),i;x.fillStyle=TINT[1];x.font='500 '+(nw?7:10)+'px '+MONO;x.textAlign='center';for(i=0;i<(nw?90:240);i++){var a=r()*TAU,q=Math.sqrt(r())*.9,px=c[0]+Math.cos(a)*q*M[0],py=c[1]+Math.sin(a)*q*M[1];x.globalAlpha=.09+r()*.17;if(i%3)dot(x,px,py,1+r()*(nw?1.4:2.4));else x.fillText(CHARS.charAt(Math.floor(r()*CHARS.length)),px,py)}x.globalAlpha=1},
  live:function(g,t){lines.forEach(function(l,i){flow(g,l,t,2,.2,i*.37,nw?3:4.5,i%2?'#fff':o.list[i>>1].c)})}}}

/* ======== 4 (drawn first: its chart also appears in miniature on level 3). Report: aging of receivables, or of payables ======== */
/* fixed order of the four bill categories */
var CATC=['#2f5f94','#c98f2b','#2a9d84','#8d7fcb'];
function aged(nw,ap){var out={art:'',txt:''},g=ap?AP.grid:A.grid,names=ap?D.CAT:D.SEG,col=ap?CATC:SEGC,tot=ap?AP.bucket:A.bucket,top=ap?1100000:2200000,fi=0,fj=ap?BX.b:2;
 if(ap)fi=BX.cat;
 if(!nw){var x0=80,pitch=128,bw=76,base=594,k=356/top,focal;
  out.art+=R(60,base,776,1.5,f('#b9c0c7'));
  D.BUCKET.forEach(function(nm,j){var x=x0+j*pitch,y=base;names.forEach(function(_,i){var v=g[i][j];if(!v)return;var hh=Math.max(4,v*k);y-=hh;out.art+=R(x,y,bw,hh,f(col[i]));if(i===fi&&j===fj)focal=[x+bw/2,y+hh/2];y-=2});
   out.txt+=T(x+bw/2,y-8,F.k(tot[j]),20,MID+' '+B7+' '+f(INK))+T(x+bw/2,base+36,nm,18,MID+' '+f(MUTED))});
  out.f=focal;return out}
 var y0=216,step=41,bh=ap?24:22,bx=118,mx=ap?166:150,kk=mx/top;
 D.BUCKET.forEach(function(nm,j){var y=y0+j*step,x=bx;names.forEach(function(_,i){var v=g[i][j];if(!v)return;var ww=Math.max(4,v*kk);out.art+=R(x,y,ww,bh,f(col[i]));if(i===fi&&j===fj)out.f=[x+ww/2,y+bh/2];x+=ww+2});
  out.txt+=T(28,y+(ap?17:16),nm,14.5,f(MUTED))+T(x+4,y+(ap?17:16),F.k(tot[j]),14.5,B7+' '+f(INK))});
 return out}
function report(nw,ap){var ch=aged(nw,ap),fc=ch.f,w=nw?360:900,h=nw?480:700,art='',txt='',names=ap?D.CAT:D.SEG,col=ap?CATC:SEGC;
 var title=ap?'Payables aging':'Receivables aging',h1=ap?'Owed to suppliers':'Total owed',h2=ap?'On hold':'Over 90 days',v1=ap?V.apTotal:V.total,v2=ap?V.apHold:V.over90;
 var page=nw?[4,4,352,472]:[20,20,860,660];
 var plate=R(page[0]+3,page[1]+6,page[2],page[3],'rx="10" '+f(INK)+' fill-opacity=".07"')+R(page[0],page[1],page[2],page[3],'rx="10" fill="#fff" stroke="#d6dbdf" stroke-width="1.5"');
 if(!nw){txt+=T(60,84,title,36,B8+' '+f(INK)+' letter-spacing="-.8"')+T(60,118,'As at '+V.asAt,20,B7+' '+f(CLAY))
   +T(490,66,h1,18,f(MUTED))+T(490,116,v1,48,B8+' '+f(INK))+T(712,66,h2,18,f(MUTED))+T(712,116,v2,48,B8+' '+f(CLAY));
  art+=R(60,144,780,1.5,f('#d6dbdf'))+R(684,50,1.5,72,f('#d6dbdf'));
  (ap?[60,266,398,628]:[60,198,350,510,620]).forEach(function(x,i){art+=R(x,171,14,14,f(col[i]));txt+=T(x+22,184,names[i],18,f(INK))});
  txt+=T(60,660,'Amounts in thousands',18,f(MUTED));
  /* the callout for the marked part */
  var cx=ap?fc[0]+41:fc[0]+43;
  art+=P('M'+cx+' '+fc[1]+'h'+(ap?12:11)+'V462h10',sk(INK,1.3));
  txt+=T(fc[0]+70+(ap?2:0),459,ap?D.CAT[BX.cat]+' '+V.bamt:'Enterprise '+V.amt,21,B8+' '+f(INK))+T(fc[0]+70+(ap?2:0),486,ap?'One bill, on hold':V.late+' days late',19,B7+' '+f(CLAY))}
 else{txt+=T(28,46,title,24,B8+' '+f(INK)+' letter-spacing="-.4"')+T(28,69,'As at '+V.asAt,15,B7+' '+f(CLAY))+T(28,98,h1,14.5,f(MUTED))+T(28,132,v1,32,B8+' '+f(INK))+T(196,98,h2,14.5,f(MUTED))+T(196,132,v2,32,B8+' '+f(CLAY));
  art+=R(28,147,304,1.5,f('#d6dbdf'));
  (ap?[[28,169],[192,169],[28,192],[192,192]]:[[28,169],[124,169],[222,169],[28,192],[124,192]]).forEach(function(p,i){art+=R(p[0],p[1]-10,11,11,f(col[i]));txt+=T(p[0]+17,p[1],names[i],14.5,f(INK))});
  txt+=T(332,464,'Amounts in thousands',14.5,END+' '+f(MUTED))+T(ap?212:198,fc[1]+5,ap?V.bamt+' is on hold':V.amt+' is '+V.late+' days late',14.5,B7+' '+f(CLAY))}
 return{w:w,h:h,f:fc,ringBox:ap?(nw?[fc[0]>0?22:22,32]:[86,32]):(nw?[14,30]:[86,14]),pulse:nw?6:9,plate:plate,art:art+ch.art,txt:txt+ch.txt,thread:nw?'M104 480 C 104 400 106 330 '+fc:ap?'M306 700 C 306 640 298 590 '+fc:'M306 700 C 306 630 310 598 '+fc}}

/* ======== 3. Finance: a small nervous system written in ledger characters, with the AI strand round its cord ======== */
function finance(nw,ap){var w=nw?360:900,h=nw?480:700,q=spot(nw),cx=q.cx,art='',txt='',strands=[],nerves=[],names=['Plan to perform','Order to cash','Purchase to pay','Cash and treasury','Record to report'];
 var ys=nw?[138,196,300,388,438]:[236,318,444,536,604],RCS=nw?[[300,202],[300,308]]:[[810,308],[810,462]],RS=nw?[344/7,464/7]:[860/7,660/7],side=ap?1:0,RC=RCS[side];
 /* the globe of the open print stands over the cord */
 var cordTop=q.top,runs=[horizon(nw,-1),horizon(nw,1)];
 var line=function(l){return 'M'+l.map(function(q){return n1(q[0])+' '+n1(q[1])}).join('L')};
 /* the top of the cord opens into the globe */
 [-1,0,1].forEach(function(s){strands.push(sample('M'+(cx+s*(nw?4:8))+' '+(cordTop+(nw?8:14))+'Q'+(cx+s*(nw?5:9))+' '+(cordTop-(nw?6:10))+' '+(cx+s*(nw?22:40))+' '+(cordTop-(s?(nw?11:20):(nw?17:30))),10))});
 var end=nw?446:644;
 var cord='M'+cx+' '+n1(cordTop)+'L'+cx+' '+end;art+=P(cord,sk(GLYPH,nw?7:11,.1))+P(cord,sk(GLYPH,1,.3));
 [-1,0,1].forEach(function(s){var x=cx+s*(nw?5:9);strands.push([[x,cordTop],[x,end-(s?16:0)]])});
 [-1,0,1].forEach(function(s){var p='M'+cx+' '+(end-6)+'Q'+(cx+s*(nw?8:16))+' '+(end+(nw?2:10))+' '+(cx+s*(nw?14:30))+' '+(end+(nw?14:32));art+=P(p,sk(GLYPH,1,.3));strands.push(sample(p,10))});
 /* the AI strand: two fine waves crossing, wound round the cord */
 var waves=[-1,1].map(function(s){var l=[],y0=cordTop-(nw?4:8),y1=end-(nw?2:4),y,A0=nw?11:18,len=nw?76:128;for(y=y0;y<=y1+.1;y+=nw?3:4){var e=Math.min(1,(y-y0)/(len*.4),(y1-y)/(len*.4));l.push([cx+s*A0*e*Math.sin((y-y0)/len*TAU),y])}return l});
 var reach=0,tuft=function(x,y,s,c,seed){var r=rng(seed),out='',i;reach=x;for(i=0;i<5;i++){var a=(i-2)*.42+(r()-.5)*.2,l=(nw?9:20)+r()*(nw?6:14),ex=x+s*Math.cos(a)*l,ey=y+Math.sin(a)*l;reach=Math.max(reach,ex+(nw?1.6:2.6));out+=P('M'+n1(x)+' '+n1(y)+'Q'+n1(x+s*l*.6)+' '+n1(y)+' '+n1(ex)+' '+n1(ey),sk(c,1.1,.7))+C(ex,ey,nw?1.6:2.6,f(c))}return out+C(x,y,nw?3:5,f(c))};
 ys.forEach(function(y,i){var c=PC[i],to=i===1?0:i===2?1:-1,focal=to===side,dy=nw?6:18;
  art+=E(cx,y,nw?9:15,nw?5:8,f(c)+' fill-opacity=".9"');
  var xr=to>=0?RCS[to][0]-RS[0]/2:cx+(nw?44:150),yr=to>=0?RCS[to][1]:y+dy,rp='M'+(cx+4)+' '+y+'C'+(cx+(nw?22:80))+' '+y+' '+(to>=0?xr-(nw?30:90):cx+(nw?28:90))+' '+yr+' '+n1(xr)+' '+n1(yr);
  var xl=cx-(nw?74:206),yl=y+(i===4?dy*.6:dy*1.4),lp='M'+(cx-4)+' '+y+'C'+(cx-(nw?30:80))+' '+y+' '+(cx-(nw?44:120))+' '+yl+' '+xl+' '+yl;
  nerves.push({p:rp,c:c,i:i},{p:lp,c:c,i:i});art+=P(rp,sk(c,focal?3.2:1.8,focal?1:.75))+P(lp,sk(c,1.6,.75))+tuft(xl,yl,-1,c,i*13+3);
  /* each name starts a clear step after the last dot of its fibre */
  if(to<0){art+=tuft(xr,yr,1,c,i*17+9);txt+=T(reach+(nw?9:15),yr+(nw?5:7),names[i],nw?15:20,B7+' '+f(c))}
  else txt+=nw?T(cx+15,y-16,names[i],15,B7+' '+f(c)):T(cx+196,y-22,names[i],20,B7+' '+f(c))});
 /* the two reports, waiting at the end of Order to cash and of Purchase to pay: true miniatures of the next picture */
 var mc=nw?[180,240]:[450,350];
 [0,1].forEach(function(to){var rep=report(nw,!!to),c=RCS[to],on=to===side;
  art+='<g'+(on?'':' opacity=".94"')+'>'+R(c[0]-RS[0]/2-7,c[1]-RS[1]/2-7,RS[0]+14,RS[1]+14,'rx="7" '+f(GL[to?0:1])+' fill-opacity=".18"')+R(c[0]-RS[0]/2,c[1]-RS[1]/2,RS[0],RS[1],'rx="1.5" fill="#fff"')
   +'<g transform="translate('+c+') scale('+(1/7)+') translate('+(-mc[0])+' '+(-mc[1])+')">'+rep.art+'<g>'+(nw?R(24,30,180,18,f(INK))+R(24,112,110,24,f(INK))+R(196,112,60,24,f(CLAY)):R(60,60,310,28,f(INK))+R(60,104,190,15,f(CLAY))+R(506,82,150,36,f(INK))+R(712,82,100,36,f(CLAY)))+'</g></g></g>';
  txt+=T(c[0],c[1]+RS[1]/2+(nw?23:34),to?'Payables':'Receivables',nw?(on?16:15):(on?22:19),MID+' '+(on?B8:B6)+' '+f(on?'#fff':'#b4c0cc'))});
 var thr=nw?(ap?'M360 424 C 356 384 352 330 '+[RC[0]+RS[0]/2+8,RC[1]]:'M360 96 C 340 120 312 140 '+[RC[0]+6,RC[1]-RS[1]/2-8])
   :(ap?'M900 590 C 898 540 896 480 '+[RC[0]+RS[0]/2+10,RC[1]]:'M900 150 C 850 160 820 200 '+[RC[0]+16,RC[1]-RS[1]/2-10]);
 return{w:w,h:h,f:RC,ringBox:[RS[0]+(nw?14:16),RS[1]+(nw?14:16)],texKey:'finance',
  pulse:nw?8:10,plate:E(w/2,h/2,nw?175:440,nw?235:360,f(BG[2])),art:art+waves.map(function(l){return P(line(l),sk('#ffffff',nw?1.3:1.8,.92)+' stroke-linejoin="round"')}).join(''),txt:txt,thread:thr,
  tex:function(x){drawPrint(x,nw);
    /* a soft light where the cord enters the globe, then the characters run out along the horizon and thin away */
    var gy=cordTop-(nw?4:6),gr=x.createRadialGradient(cx,gy,0,cx,gy,q.g*.9);gr.addColorStop(0,'rgba(176,222,204,.16)');gr.addColorStop(1,'rgba(176,222,204,0)');x.fillStyle=gr;x.fillRect(cx-q.g*.9,gy-q.g*.9,q.g*1.8,q.g*1.8);
    runs.forEach(function(l,k){var far=k?'#f0d9a4':'#cfc6ee',below=l.map(function(p,j){return[p[0],p[1]+(nw?7:11)*Math.min(1,j/8)]});
      /* set from left to right on both sides, so that they are never upside down */
      [.8,.54,.32,.15].forEach(function(a,j){var at=j*10,set=function(v){var c=v.slice(at,at+11);return k?c:c.reverse()};along(x,set(l),nw?5.6:9.6,nw?4.8:8,j<2?GLYPH:far,a,3+j+k*9);along(x,set(below),nw?8:14,nw?4.2:6.6,far,a*.55,31+j+k*9)})});
    strands.forEach(function(p,i){along(x,p,nw?6:9.5,nw?6:9,GLYPH,.8,i+41)});
    nerves.forEach(function(n,i){var pts=sample(n.p,30).map(function(q){return[q[0],q[1]-(nw?5:8)]});along(x,pts,nw?7:11,nw?5.5:8.5,n.c,.7,i+71)});
    var r=rng(23),i,on=cells(q),free=function(px,py){return on.every(function(c){return Math.abs(px-c[0])>q.g*.55||py<c[1]-q.g*1.05||py>c[1]+q.g*.05})};x.fillStyle=GLYPH;for(i=0;i<(nw?50:120);i++){x.globalAlpha=.07+r()*.18;var px=w*.04+r()*w*.92,py=h*.03+r()*h*.94,pr=.7+r()*1.5;if(free(px,py))dot(x,px,py,pr)}x.globalAlpha=1},
  live:function(g,t){runs.forEach(function(l,k){var n=l.length-1,j;for(j=0;j<3;j++){var u=((t*.11+j/3+k*.17)%1+1)%1,v=u*n,i=Math.min(n-1,Math.floor(v)),m=v-i;g.fillStyle=j?'#fff':k?'#f0d9a4':'#cfc6ee';g.globalAlpha=Math.min(1,u*6,(1-u)*2.2);dot(g,lerp(l[i][0],l[i+1][0],m),lerp(l[i][1],l[i+1][1],m),nw?1.8:2.8)}});g.globalAlpha=1;nerves.forEach(function(n,k){var c=n.c2||(n.c2=parseCurve(n.p)),j;g.fillStyle='#fff';for(j=0;j<2;j++){var u=((t*(.16+.02*n.i)+j/2+k*.17)%1+1)%1,v=(k%2)^j?1-u:u,q=bez(c,v*.999);g.globalAlpha=Math.min(1,u*6,(1-u)*6);dot(g,q[0],q[1],nw?2.4:3.6)}});
    waves.forEach(function(l,k){var n=l.length-1,j;g.fillStyle='#fff';for(j=0;j<2;j++){var u=((t*.14+j/2+k*.25)%1+1)%1,v=(k?1-u:u)*n,i=Math.min(n-1,Math.floor(v)),m=v-i;g.globalAlpha=Math.min(1,u*8,(1-u)*8);dot(g,lerp(l[i][0],l[i+1][0],m),lerp(l[i][1],l[i+1][1],m),nw?2.2:3.2)}});g.globalAlpha=1}}}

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

/* ======== 5, payables. Supplier: the statement of one account, in the same table style ======== */
function supplier(nw){var w=nw?360:900,h=nw?480:700,art='',txt='',hi,page=nw?[4,4,352,472]:[20,20,860,660],rule=CLAY,where=D.CAT[SUP.cat]+', '+MKTNAME[SUP.mkt],late=function(o){return o.late?'#8f4a32':MUTED},hl=SB.map(function(o){return o.no}).indexOf(BX.no);
 var plate=R(page[0]-6,page[1]-2,page[2]+12,page[3]+16,'rx="14" '+f(INK)+' fill-opacity=".1"')+R(page[0]+3,page[1]+6,page[2],page[3],'rx="8" '+f(INK)+' fill-opacity=".07"')+R(page[0],page[1],page[2],page[3],'rx="8" fill="#fff" stroke="#a3adba" stroke-width="1.5"');
 if(!nw){var ys=[366,426,486],oldest=Math.max.apply(null,SB.map(function(o){return o.late}));
  plate+=R(60,ys[hl]-30,792,60,f('#f3e6c3'))+R(60,ys[hl]-30,6,60,f(CLAY));
  txt+=T(60,86,'Supplier '+V.supp,36,B8+' '+f(INK)+' letter-spacing="-.8"')+T(60,120,'Statement as at '+V.asAt,20,B7+' '+f(CLAY))+T(60,152,where+', payment terms '+SUP.terms+' days',18,f(MUTED))
   +T(522,68,'Is owed',18,f(MUTED))+T(522,118,V.sowed,48,B8+' '+f(INK))+T(684,68,'Oldest',18,f(MUTED))+T(684,118,oldest+' days',48,B8+' '+f(CLAY));
  art+=R(658,52,1.5,72,f('#d6dbdf'))+R(60,186,780,1.5,f('#d6dbdf'));
  var hd=B6+' '+f(MUTED);
  txt+=T(80,302,'Bill',18,hd)+T(250,302,'Date',18,hd)+T(386,302,'Due',18,hd)+T(592,302,'Days late',18,END+' '+hd)+T(704,302,'Amount',18,END+' '+hd)+T(736,302,'Status',18,hd);
  SB.forEach(function(o,i){var y=ys[i],on=i===hl,b=on?' '+B8:'';if(i%2&&!on)art+=R(60,y-30,792,60,f('#f3f4f4'));
   txt+=T(80,y+7,o.no,21,B6+' '+f(INK)+b)+T(250,y+7,V['s'+i+'date'],21,f(INK))+T(386,y+7,V['s'+i+'due'],21,f(INK))+T(592,y+7,V['s'+i+'late'],21,END+' '+f(late(o))+(o.late?' '+B8:''))+T(704,y+8,V['s'+i+'amt'],on?24:21,END+' '+f(INK)+b)+T(736,y+7,V['s'+i+'st'],on?20:19,f(o.hold?'#8f4a32':MUTED)+(o.hold?' '+B8:''))});
  var tb=ys[SB.length-1]+36;
  art+=R(60,321,792,2,f(rule))+R(228,280,2,tb-285,f(rule))+R(60,tb,792,2,f(INK));
  txt+=T(80,tb+41,'Total',22,B8+' '+f(INK))+T(704,tb+44,V.sowed,32,END+' '+B8+' '+f(INK))+T(60,656,'Amounts in thousands',18,f(MUTED));
  hi=[678,ys[hl]]}
 else{var yn=[240,290,340,390];
  plate+=R(24,yn[hl]-25,312,50,f('#f3e6c3'))+R(24,yn[hl]-25,4,50,f(CLAY));
  var old=Math.max.apply(null,SB.map(function(o){return o.late}));
  txt+=T(28,46,'Supplier '+V.supp,26,B8+' '+f(INK)+' letter-spacing="-.4"')+T(28,70,'Statement as at '+V.asAt,15,B7+' '+f(CLAY))+T(28,92,where,14.5,f(MUTED))
   +T(28,124,'Is owed',14.5,f(MUTED))+T(28,158,V.sowed,32,B8+' '+f(INK))+T(190,124,'Oldest',14.5,f(MUTED))+T(190,158,old+' days',32,B8+' '+f(CLAY));
  art+=R(28,174,304,1.5,f('#d6dbdf'));
  var hn=B6+' '+f(MUTED);
  txt+=T(34,202,'Bill',14.5,hn)+T(196,202,'Days late',14.5,END+' '+hn)+T(262,202,'Amount',14.5,END+' '+hn)+T(273,202,'Status',14.5,hn);
  SB.forEach(function(o,i){var y=yn[i],on=i===hl;if(i%2&&!on)art+=R(24,y-25,312,50,f('#f3f4f4'));
   txt+=T(34,y-3,o.no,15.5,(on?B8:B6)+' '+f(INK))+T(34,y+17,'due '+F.day(o.due),14.5,f(MUTED))+T(196,y+6,V['s'+i+'late'],17,END+' '+f(late(o))+(o.late?' '+B8:''))+T(262,y+6,V['s'+i+'amt'],on?18:17,END+' '+f(INK)+(on?' '+B8:''))+T(273,y+6,V['s'+i+'st'],14.5,f(o.hold?'#8f4a32':MUTED)+(o.hold?' '+B8:''))});
  var tn=yn[SB.length-1]+28;
  art+=R(28,214,304,2,f(rule))+R(124,188,1.5,tn-192,f(rule))+R(28,tn,304,2,f(INK));
  txt+=T(34,tn+27,'Total',17,B8+' '+f(INK))+T(262,tn+29,V.sowed,22,END+' '+B8+' '+f(INK))+T(34,464,'Amounts in thousands',14.5,f(MUTED));
  hi=[245,yn[hl]]}
 return{w:w,h:h,f:hi,ring:nw?23:31,unfold:1,plate:plate,art:art,txt:txt,thread:nw?'M360 150 C 356 186 340 '+(hi[1]-28)+' '+(hi[0]+18)+' '+(hi[1]-16):'M900 240 C 872 336 760 332 '+(hi[0]+28)+' '+(hi[1]-14)}}

/* ======== 6, payables. Bill: one sheet from the supplier, with the other two behind it ======== */
function bill(nw){var w=nw?360:900,h=nw?480:700,art='',txt='',tot,plate,others=SB.filter(function(o){return o.no!==BX.no});
 var sheet=function(x,y,ww,hh,fill){return R(x+4,y+8,ww,hh,'rx="4" '+f(INK)+' fill-opacity=".09"')+R(x,y,ww,hh,'rx="4" fill="'+(fill||'#fff')+'" stroke="#d6dbdf" stroke-width="1.2"')};
 var tilt=function(a,x,y,s){return '<g transform="rotate('+a+' '+x+' '+y+')">'+s+'</g>'};
 var stamp=function(cx,cy,sw,sh,size,sub){return{art:tilt(-7,cx,cy,R(cx-sw/2,cy-sh/2,sw,sh,'rx="8" '+sk(CLAY,nw?2.5:3.5))+R(cx-sw/2+6,cy-sh/2+6,sw-12,sh-12,'rx="4" '+sk(CLAY,1.2))),txt:tilt(-7,cx,cy,T(cx,cy-(nw?2:3),'On hold',size,MID+' '+B8+' '+f(CLAY))+T(cx,cy+(nw?17:24),'Possible duplicate',sub,MID+' '+B7+' '+f(CLAY)))}};
 if(!nw){plate=R(20,8,860,684,'rx="22" '+f(BG[5])+' class="edge" stroke="#c9d1d9" stroke-width="1.5"');
  var behind=function(o,a,x,y,ww,hh,tx,anchor,ty){art+=tilt(a,x+ww/2,y+hh/2,sheet(x,y,ww,hh,'#fbfbfa'));
   txt+=tilt(a,x+ww/2,y+hh/2,T(tx,ty,o.no,17,anchor+' '+B7+' '+f(INK))+T(tx,ty+27,'Due '+F.day(o.due),18,anchor+' '+f(MUTED))+T(tx,ty+60,F.k(o.bal),26,anchor+' '+B8+' '+f(MUTED)))};
  if(others[0])behind(others[0],-4,96,84,420,566,118,'',140);if(others[1])behind(others[1],3.6,384,84,420,566,784,END,140);
  var s=stamp(378,606,250,86,30,19);
  art+=tilt(-1.1,450,375,sheet(220,68,460,612)+R(260,300,380,1.5,f(INK))+R(260,358,380,1,f('#d6dbdf'))+R(260,408,380,2,f(INK))+s.art);
  txt+=tilt(-1.1,450,375,T(260,136,'Bill',48,B8+' '+f(INK)+' letter-spacing="-1.2"')+T(640,134,BX.no,22,END+' '+B7+' '+f(INK))+T(260,178,'From: Supplier '+V.supp,20,B6+' '+f(INK))
   +T(260,222,'Date',18,f(MUTED))+T(260,248,V.bdate,20,f(INK))+T(452,222,'Due',18,f(MUTED))+T(452,248,V.bdue,20,B8+' '+f(CLAY))
   +T(260,290,'Description',18,f(MUTED))+T(640,290,'Amount',18,END+' '+f(MUTED))
   +T(260,336,'Delivery support',20,f(INK))+T(640,336,V.bline1,20,END+' '+f(INK))+T(260,390,'Extra shifts',20,f(INK))+T(640,390,V.bline2,20,END+' '+f(INK))
   +T(260,494,'Total',24,B8+' '+f(INK))+T(640,502,V.bamt,54,END+' '+B8+' '+f(INK))+T(640,662,'Amounts in thousands',18,END+' '+f(MUTED))+s.txt);
  tot=[578,483]}
 else{plate=R(6,6,348,468,'rx="16" '+f(BG[5])+' class="edge" stroke="#c9d1d9"');
  art+=tilt(3,180,240,sheet(34,24,292,436,'#f6f7f6'))+tilt(-2.6,180,240,sheet(34,24,292,436,'#fbfbfa'));
  var s2=stamp(148,394,180,62,21,14.5);
  art+=sheet(30,18,300,448)+R(56,190,248,1.5,f(INK))+R(56,236,248,1,f('#d6dbdf'))+R(56,282,248,2,f(INK))+s2.art;
  txt+=T(56,64,'Bill',32,B8+' '+f(INK)+' letter-spacing="-.6"')+T(304,62,BX.no,15,END+' '+B7+' '+f(INK))+T(56,94,'From: Supplier '+V.supp,16,B6+' '+f(INK))
   +T(56,128,'Date',14.5,f(MUTED))+T(56,149,V.bdate,15,f(INK))+T(194,128,'Due',14.5,f(MUTED))+T(194,149,V.bdue,15,B8+' '+f(CLAY))
   +T(56,180,'Description',14.5,f(MUTED))+T(304,180,'Amount',14.5,END+' '+f(MUTED))
   +T(56,218,'Delivery support',15.5,f(INK))+T(304,218,V.bline1,15.5,END+' '+f(INK))+T(56,264,'Extra shifts',15.5,f(INK))+T(304,264,V.bline2,15.5,END+' '+f(INK))
   +T(56,322,'Total',18,B8+' '+f(INK))+T(304,330,V.bamt,38,END+' '+B8+' '+f(INK))+T(304,452,'Amounts in thousands',14.5,END+' '+f(MUTED))+s2.txt;
  tot=[268,317]}
 return{w:w,h:h,f:tot,ring:nw?40:66,plate:plate,art:art,txt:txt,thread:nw?'M360 262 C 340 262 330 316 314 317':'M900 550 C 800 550 740 486 644 483'}}

/* ======== 7. Entry: two lines that agree, and the atom between them ======== */
function entry(nw,ap){var w=nw?360:900,h=nw?480:700,c=nw?[180,244]:[450,356],size=nw?21:42,y1=nw?124:196,y2=nw?366:524,orbit=nw?34:48,half=nw?25:37,art='',txt='',amt=ap?V.bamt:V.amt;
 var line=function(y,side,name,col){return T(c[0],y,'<tspan fill="#8fa2b8">'+side+' </tspan><tspan fill="#fff">'+name+' </tspan><tspan fill="'+col+'" font-weight="700">'+amt+'</tspan>',size,MID+' class="mono" font-weight="500" font-stretch="75%" xml:space="preserve"')};
 txt+=line(y1,'Dr',ap?'Direct costs':'Receivables',GL[0])+line(y2,'Cr',ap?'Payables':'Revenue',GL[2]);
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
/* ---- the dive ---- */
var levels=$$('.x-zoom-level'),dive=$('.x-zoom-dive'),stage=$('.x-zoom-stage'),side=$('.x-zoom-side');
var ruler=$('.x-zoom-ruler'),rol=$('ol',ruler),bead=$('.x-zoom-bead'),now=$('.x-zoom-now'),read=$('.x-zoom-read'),switches=$$('.x-zoom-switch');
var N=7,B=7,BG=['#0e1c31','#14294a','#0e1c31','#f8f8f6','#ffffff','#eceff1','#0e1c31'];
/* the route that is shown, and how far the picture has cross-faded towards payables (0 receivables, 1 payables) */
var route='ar',mix=0,mixRaf=0;
function itemOf(lv,r){return levels.filter(function(l){var q=l.getAttribute('data-route');return +l.getAttribute('data-level')===lv&&(!q||q===r)})[0]}
var INFO={};['ar','ap'].forEach(function(r){INFO[r]=[];for(var i=0;i<N;i++){var l=itemOf(i,r);INFO[r].push({name:$('h3',l).textContent,say:$('.x-zoom-say',l).textContent,n:$('.x-zoom-count b',l).textContent,unit:$('.x-zoom-count>span',l).textContent})}});
/* the twelve pictures: two for the levels that differ between the routes */
var SPEC=[[0,'',countries],[1,'',company],[2,'ar',finance],[3,'ar',report],[4,'ar',statement],[5,'ar',invoice],[6,'ar',entry],[2,'ap',finance],[3,'ap',report],[4,'ap',supplier],[5,'ap',bill],[6,'ap',entry]];
var faces=[],slot=[],made=0,built=false,near=false,isDive=false,narrow=false,geo=null,Z=0,cur=-1,lastBg='',clock=0;

function svg(w,h,cls,inner){return '<svg class="'+cls+'" viewBox="0 0 '+w+' '+h+'" aria-hidden="true" focusable="false">'+inner+'</svg>'}
function texture(c,p,k,from){if(!p.tex){c.width=c.height=1;return}var W=Math.round(p.w*k),H=Math.round(p.h*k);if(c.width!==W||c.height!==H){c.width=W;c.height=H}var x=c.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,W,H);
 if(from&&from.width===W){x.drawImage(from,0,0);return}x.setTransform(k,0,0,k,0,0);p.tex(x)}
function make(i){var sp=SPEC[i],lv=sp[0],r=sp[1],p=sp[2](narrow,r==='ap'),l=itemOf(lv,r||'ar'),pic=$('.x-zoom-pic',l),art=$('.x-zoom-art[data-face="'+(r||'one')+'"]',l);
  if(!art){art=d.createElement('div');art.className='x-zoom-art'+(lv===2&&r==='ap'?' second':'');art.setAttribute('aria-hidden','true');art.setAttribute('data-face',r||'one');pic.appendChild(art)}
  art.style.cssText='--ar:'+p.w+'/'+p.h;
  art.innerHTML=svg(p.w,p.h,'plate',p.plate||'')+'<canvas class="tex"></canvas>'+svg(p.w,p.h,'art',p.art||'')+'<canvas class="live"></canvas>'+svg(p.w,p.h,'tx',p.txt||'');
  var o={lv:lv,route:r,p:p,li:l,art:art,plate:art.children[0],tex:art.children[1],shp:art.children[2],live:art.children[3],g:art.children[3].getContext('2d'),tx:art.children[4],on:null,wc:null};
  faces[i]=o;(slot[lv]=slot[lv]||{})[r||'ar']=o}
function build(isNarrow){if(isNarrow!==narrow)made=0;narrow=isNarrow;while(made<SPEC.length)make(made++);built=true;
 sec.classList.add('has-art');
 if(d.fonts&&d.fonts.load)Promise.all([d.fonts.load('500 12px "Martian Mono"'),d.fonts.load('700 20px Archivo')]).then(function(){paintTextures()},function(){})}
/* textures are drawn at the size they are seen at rest; moving things get a canvas of their own inside each level, so a child always covers its parent */
function paintTextures(){var r=window.devicePixelRatio||1,done={};faces.forEach(function(o){var p=o.p,cssW=isDive&&geo?p.w*geo.fit:(o.art.clientWidth||p.w),k=cssW/p.w;
  texture(o.tex,p,clamp(k*Math.min(r,2),.6,2.4),p.texKey&&done[p.texKey]);if(p.texKey)done[p.texKey]=o.tex;var c=o.live,q=clamp(k*Math.min(r,1.5),.5,2),W=Math.round(p.w*q),H=Math.round(p.h*q);if(c.width!==W||c.height!==H){c.width=W;c.height=H}
  drawLive(o,isDive?clock:0,isDive?o.mk:1)})}
function drawLive(o,t,mark){var p=o.p,g=o.g,k=o.live.width/p.w,j=o.lv;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,o.live.width,o.live.height);g.setTransform(k,0,0,k,0,0);g.globalAlpha=1;
 if(mark===undefined)mark=1;if(mark>.01&&p.thread)thread(g,p,t,mark,j);if(p.live){g.save();p.live(g,t);g.restore()}if(mark>.01&&j<N-1)ring(g,p,t,mark,j);g.globalAlpha=1}
function drawAll(t){if(isDive)faces.forEach(function(o){if(o.on&&o.s<2.2)drawLive(o,t,o.mk)})}

function layout(){if(!isDive){var w=($('.x-zoom-pic',levels[0]).clientWidth)||900,n=w<620;if(n!==narrow||!built)build(n);paintTextures();return}
 var sw=stage.clientWidth,sh=stage.clientHeight,small=S.small(),cs=getComputedStyle(d.documentElement),bar=parseFloat(cs.getPropertyValue('--bar'))||76,strip=parseFloat(cs.getPropertyValue('--strip'))||0;
 var sr=side.getBoundingClientRect(),st=stage.getBoundingClientRect();
 var vx=small?0:Math.round(sr.right-st.left-6),vw=sw-vx,vh=sh;
 var pad=small?{l:6,r:6,t:Math.round(sr.bottom-st.top+6),b:52}:{l:24,r:strip+20,t:bar+14,b:14};
 var uw=vw-pad.l-pad.r,uh=vh-pad.t-pad.b,n2=uw<620;if(n2!==narrow||!built)build(n2);
 var p=faces[0].p,fit=Math.min(uw/p.w,uh/p.h,1.5);
 geo={vx:vx,vw:vw,vh:vh,fit:fit,cx:pad.l+uw/2,cy:pad.t+uh/2,small:small};
 stage.style.setProperty('--vx',vx+'px');stage.style.setProperty('--ml',small?'0px':'56px');
 stage.style.setProperty('--mt0',(small?pad.t-44:bar-12)+'px');stage.style.setProperty('--mt',(small?pad.t+4:bar+22)+'px');
 faces.forEach(function(o){o.art.style.width=(o.p.w*fit)+'px';o.art.style.height=(o.p.h*fit)+'px';o.on=null;o.wc=null});
 paintTextures();measureRuler();apply(Z)}

/* the point of a level that the next one grows out of; between the two routes it moves with the cross-fade */
function focus(i){var a=slot[i].ar.p.f,o=slot[i].ap;if(!o)return a;var b=o.p.f;return[lerp(a[0],b[0],mix),lerp(a[1],b[1],mix)]}
/* where every visible level is on screen: a point a of level i is drawn at (X + a*K, Y + a*K) */
var tf=[];
function camera(z){var i=Math.min(N-2,Math.floor(z)),u=z-i,p=slot[i].ar.p,pf=focus(i),fit=geo.fit,c=[p.w/2,p.h/2],bu=Math.pow(B,u);
 var o0x=geo.cx-c[0]*fit,o0y=geo.cy-c[1]*fit,px=o0x+pf[0]*fit,py=o0y+pf[1]*fit,qx=(B*px-geo.cx)/(B-1),qy=(B*py-geo.cy)/(B-1);
 var K=bu*fit,X=qx+bu*(o0x-qx),Y=qy+bu*(o0y-qy);
 for(var j=0;j<N;j++)tf[j]=null;
 tf[i]={K:K,X:X,Y:Y};
 tf[i+1]={K:K/B,X:X+(pf[0]-c[0]/B)*K,Y:Y+(pf[1]-c[1]/B)*K};
 if(i>0){var qf=focus(i-1);tf[i-1]={K:K*B,X:X+(c[0]-qf[0]*B)*K,Y:Y+(c[1]-qf[1]*B)*K}}}
function alphas(s){return{fade:1-clamp((s-2.6)/1.8),plate:clamp((s-.15)/.08),art:clamp((s-.18)/.24),tx:clamp((s-.62)/.28)*(1-clamp((s-1.22)/.55))}}
var op=function(e,v){v=v>.995?1:v<.005?0:Math.round(v*200)/200;if(e._o!==v){e._o=v;e.style.opacity=v}};
function apply(z){if(!geo)return;Z=z;camera(z);
 faces.forEach(function(o){var j=o.lv,t=tf[j],s=t?t.K/geo.fit:0,a=t&&alphas(s),w=o.route?(o.route==='ap'?mix:1-mix):1,on=!!t&&a.plate>0&&a.fade>0&&w>.004;
  if(on!==o.on){o.on=on;o.art.style.display=on?'block':'none'}
  if(!on)return;
  var st=Math.abs(s-1)<.03;if(st!==o.st){o.st=st;o.art.classList.toggle('settled',st)}
  o.s=s;o.mk=(j?clamp((s-.75)/.25):1)*(1-clamp((s-1.05)/.5));
  var wc=s>1.02;if(wc!==o.wc){o.wc=wc;o.art.style.willChange=wc?'transform':'auto'}
  o.art.style.transform='translate('+t.X.toFixed(2)+'px,'+t.Y.toFixed(2)+'px) scale('+s.toFixed(5)+')';
  op(o.art,a.fade*w);
  var p=o.p,pl=j?a.plate:1,ar=j?a.art:1;
  if(p.unfold){var k=clamp((s-.16)/.42);o.plate.style.transform=k<1?'scaleY('+(.06+.94*smooth(k)).toFixed(3)+')':'';ar=clamp((s-.3)/.22)}
  op(o.plate,pl);op(o.tex,ar);op(o.shp,ar);op(o.tx,j?a.tx:a.tx+(s<1?1:0))});
 var i=Math.min(N-2,Math.floor(z)),u=z-i,m=smooth(clamp((u-.5)/.42)),bg=blend(BG[i],BG[i+1],m);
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
INFO.ar.forEach(function(x,i){var li=d.createElement('li'),b=d.createElement('button'),p=d.createElement('p'),sp=d.createElement('span');b.type='button';b.appendChild(sp);li.appendChild(b);li.appendChild(p);rol.appendChild(li);rows.push(li);btns.push(b);b.onclick=function(){jump(i)}});
function nameRuler(){INFO[route].forEach(function(x,i){btns[i].firstChild.textContent=x.name;btns[i].setAttribute('aria-label',(i+1)+' of '+N+': '+x.name);rows[i].lastChild.textContent=x.say})}
function measureRuler(){if(!geo)return;var keep=cur<0?0:cur;rows.forEach(function(li,i){li.classList.toggle('on',i===keep);if(i===keep)btns[i].setAttribute('aria-current','step');else btns[i].removeAttribute('aria-current')});
 beadAt=btns.map(function(b){var li=b.parentNode;return geo.small?li.offsetLeft+li.offsetWidth/2:li.offsetTop+b.offsetHeight/2});
 ruler.style.setProperty('--last',(ruler.offsetHeight-(rows[N-1].offsetTop+btns[N-1].offsetHeight/2))+'px');moveBead(Z)}
function moveBead(z){if(!beadAt.length)return;var i=Math.min(N-2,Math.floor(z)),y=lerp(beadAt[i],beadAt[i+1],z-i);bead.style.transform=geo.small?'translate('+(y-6.5).toFixed(1)+'px,0)':'translate(0,'+y.toFixed(1)+'px)'}
function writeCurrent(c){var x=INFO[route][c];
 read.children[0].textContent=x.n;read.children[1].textContent=x.unit;
 now.innerHTML='<b></b><span></span>';now.children[0].textContent=x.name;now.children[1].textContent=x.say}
function setCurrent(c,z){if(c!==cur){var first=cur<0,dir=c>cur?1:-1;cur=c;
  writeCurrent(c);
  if(!first&&!S.still&&read.animate){read.animate([{opacity:0,transform:'translateY('+14*dir+'px)'},{opacity:1,transform:'none'}],{duration:320,easing:'cubic-bezier(.16,1,.3,1)'})}
  measureRuler()}else moveBead(z)}

/* ---- the switch between the two routes: it stays where the reader is, and the picture cross-fades ---- */
function hideOther(){levels.forEach(function(l){var r=l.getAttribute('data-route');if(!r)return;if(isDive&&r!==route)l.setAttribute('aria-hidden','true');else l.removeAttribute('aria-hidden')})}
function setRoute(r,atOnce){if(r===route)return;route=r;
 switches.forEach(function(s){S.$$('button',s).forEach(function(b){b.setAttribute('aria-pressed',b.getAttribute('data-set')===r)})});
 hideOther();nameRuler();
 if(cur>=0){writeCurrent(cur);measureRuler();if(!atOnce&&!S.still&&cur>2&&read.animate)[read,now,rows[cur].lastChild].forEach(function(e){e.animate([{opacity:0},{opacity:1}],{duration:300})})}
 climbRoute(r);
 var to=r==='ap'?1:0,from=mix,t0=performance.now();cancelAnimationFrame(mixRaf);
 if(atOnce||S.still||!isDive||!geo){mix=to;if(isDive&&geo)apply(Z);return}
 (function step(){var k=clamp((performance.now()-t0)/300);mix=lerp(from,to,smooth(k));apply(Z);if(k<1)mixRaf=requestAnimationFrame(step)})()}
switches.forEach(function(s){s.hidden=false;s.addEventListener('click',function(e){var b=e.target.closest('button');if(b)setRoute(b.getAttribute('data-set'))})});

/* ---- scroll to z: a soft staircase, each level rests for about half of its scroll ---- */
var PAD=.3,SPAN=N-1+2*PAD;
function stair(t){t=clamp(t,0,N-1);var i=Math.min(N-2,Math.floor(t)),w=t-i;return i+.08*w+.92*smooth(clamp((w-.22)/.56))}
function fromP(p){return stair(p*SPAN-PAD)}
function pFor(i){return i<=0?0:i>=N-1?1:(i+PAD)/SPAN}
function jump(i){var r=dive.getBoundingClientRect();window.scrollTo({top:Math.round(scrollY+r.top+pFor(i)*(r.height-innerHeight)),behavior:S.still?'auto':'smooth'})}

/* ---- switching between the dive and the plain sequence ---- */
function setMode(){var want=!S.flat();if(want===isDive&&built)return;isDive=want;
 sec.classList.toggle('is-dive',want);ruler.hidden=now.hidden=read.hidden=!want;switches[0].hidden=!want;
 levels.forEach(function(l){var i=+l.getAttribute('data-level');if(want){l.removeAttribute('data-tone');l.removeAttribute('data-bar')}else{l.setAttribute('data-tone',i>=3&&i<=5?'light':'dark');l.setAttribute('data-bar',BG[i])}});
 hideOther();
 if(!want){sec.dataset.tone='dark';sec.classList.remove('is-light');lastBg='';faces.forEach(function(o){o.art.style.cssText='--ar:'+o.p.w+'/'+o.p.h;['plate','tex','shp','tx'].forEach(function(k){o[k].style.cssText='';o[k]._o=undefined});o.art._o=undefined;o.on=o.wc=null});geo=null}
 else faces.forEach(function(o){o.art.style.cssText='';o.art._o=undefined});
 cur=-1;if(want&&!near){setCurrent(0,0);return}layout();if(want){Z=fromP(curP());apply(Z)}}
function curP(){var r=dive.getBoundingClientRect(),L=r.height-innerHeight;return L>0?clamp(-r.top/L):0}
/* which picture is being read, kept while scrolling, so that pausing or turning the phone does not lose it */
var inDive=false,seen=null;
function nearest(){var best=1e9,k=levels[0];levels.forEach(function(l){var b=l.getBoundingClientRect(),dist=Math.abs((b.top+b.bottom)/2-innerHeight/2);if(dist<best){best=dist;k=l}});return k}
S.progress(dive,function(p){inDive=p>0&&p<1;if(!isDive)seen=nearest();else if(geo)apply(fromP(p))});
var lastW=0,lastH=0;
S.scene(dive,{margin:900,init:function(){near=true},resize:function(){var w=stage.clientWidth,h=isDive?stage.clientHeight:0;if(w!==lastW||h!==lastH){lastW=w;lastH=h;layout();if(isDive&&geo)apply(fromP(curP()))}},
 tick:function(t){clock=t;drawAll(t)},draw:function(){drawAll(clock)}});
S.onFlat(function(){near=true;var want=!S.flat();if(want===isDive&&built)return;var r=dive.getBoundingClientRect(),inside=inDive||r.top<innerHeight*.5&&r.bottom>innerHeight*.5,k=cur<0?0:cur;
 if(!isDive){var l=seen||levels[0];k=+l.getAttribute('data-level');if(l.getAttribute('data-route'))setRoute(l.getAttribute('data-route'),true)}
 setMode();lastW=stage.clientWidth;lastH=isDive?stage.clientHeight:0;
 if(inside){if(isDive){var q=dive.getBoundingClientRect();window.scrollTo({top:Math.round(scrollY+q.top+pFor(k)*(q.height-innerHeight)),behavior:'instant'})}else window.scrollTo({top:Math.round(scrollY+itemOf(k,route).getBoundingClientRect().top-20),behavior:'instant'})}S.mark()});

/* ---- the climb: one entry travels back up and changes a figure at every level ---- */
var climb=$('.x-zoom-climb'),post=$('.x-zoom-post'),live=$('.x-zoom-live'),timers=[],state='ready',STEP=650;
var LABEL={ar:'Post the receipt',ap:'Cancel the bill'};
var SAID={ar:'Posted. Dr Bank, Cr Receivables '+V.amt+'. Invoice '+H.no+' is paid. Customer '+V.cust+' now owes '+V.owed1+'. 31 to 60 days is now '+V.b2after+'. Cash on hand is now '+V.cash1+'. Days to collect is now '+V.dso1+'. Overdue share is now '+V.od1+'.',
 ap:'Cancelled. Dr Payables, Cr Direct costs '+V.bamt+'. Bill '+V.bno+' is cancelled. Supplier '+V.supp+' is now owed '+V.sowed1+'. 1 to 30 days late is now '+V.g1after+'. Owed to suppliers is now '+V.apAfter+'. Operating result is now '+V.res1+'. Against budget is now '+V.bud1+'.'};
var lads={};
['ar','ap'].forEach(function(r){var box=$('.x-zoom-stack[data-route="'+r+'"]'),ladder=$('.x-zoom-ladder',box),strips=$$('.x-zoom-strip',box);
 var o=lads[r]={ladder:ladder,strips:strips,atom:$('.x-zoom-atom',box),lit:$('.x-zoom-thread>i',box),mids:[],at:0,
  nodes:strips.map(function(){var i=d.createElement('i');i.className='x-zoom-node';i.setAttribute('aria-hidden','true');ladder.appendChild(i);return i})};
 /* once the signal has passed, each level also says what it showed before */
 strips.forEach(function(li){var old=S.$('.x-zoom-roll .was',li);if(old){var p=d.createElement('span'),t=old.textContent;p.className='x-zoom-prev';p.textContent='was '+t.charAt(0).toLowerCase()+t.slice(1);var chg=S.$('.x-zoom-chg',li);chg.insertBefore(p,chg.firstChild)}hideOld(li,false)});
 if(window.ResizeObserver)new ResizeObserver(function(){place(o)}).observe(ladder)});
sec.classList.add('has-climb');climb.setAttribute('data-route',route);post.hidden=false;switches[1].hidden=false;
function hideOld(li,on){S.$$('.was',li).forEach(function(e){if(on)e.setAttribute('aria-hidden','true');else e.removeAttribute('aria-hidden')});S.$$('.is',li).forEach(function(e){if(on)e.removeAttribute('aria-hidden');else e.setAttribute('aria-hidden','true')})}
function place(o){if(!o.ladder.offsetHeight)return;o.mids=o.strips.map(function(li){return li.offsetTop+li.offsetHeight/2});o.nodes.forEach(function(n,i){n.style.top=o.mids[i]+'px'});move(o,o.at)}
function move(o,k){o.at=k;if(!o.mids.length)return;o.atom.style.transform='translateY('+o.mids[k].toFixed(1)+'px)';o.lit.style.transform='scaleY('+(k/(o.strips.length-1)).toFixed(4)+')'}
function light(o,k){o.strips[k].classList.add('on');o.nodes[k].classList.add('on');hideOld(o.strips[k],true)}
function complete(o){o.strips.forEach(function(_,k){light(o,k)});move(o,o.strips.length-1);finish(o)}
function finish(o){state='done';climb.classList.add('is-done');o.ladder.classList.remove('is-busy');post.textContent='Start again';post.removeAttribute('aria-disabled');live.textContent=SAID[route]}
function reset(){timers.forEach(clearTimeout);timers=[];state='ready';climb.classList.remove('is-done');for(var r in lads){var o=lads[r];o.ladder.classList.remove('is-busy');o.strips.forEach(function(li,i){li.classList.remove('on');o.nodes[i].classList.remove('on');hideOld(li,false)});move(o,0)}post.textContent=LABEL[route];post.removeAttribute('aria-disabled');live.textContent=''}
function climbRoute(r){climb.setAttribute('data-route',r);reset();place(lads[r])}
post.addEventListener('click',function(){if(state==='running')return;if(state==='done'){reset();return}
 var o=lads[route];
 if(S.still){complete(o);return}
 /* on a small screen, bring the whole ladder into view before the signal starts */
 var below=o.ladder.getBoundingClientRect().bottom-(innerHeight-(S.small()?58:16)),spare=post.getBoundingClientRect().top-(S.small()?76:90);if(below>0&&spare>0)window.scrollBy({top:Math.min(below,spare),behavior:'smooth'});
 state='running';o.ladder.classList.add('is-busy');post.setAttribute('aria-disabled','true');live.textContent='';
 o.strips.forEach(function(_,k){timers.push(setTimeout(function(){move(o,k);timers.push(setTimeout(function(){light(o,k);if(k===o.strips.length-1)finish(o)},k?440:60))},k*STEP))})});
S.onStill(function(v){if(v&&state==='running'){timers.forEach(clearTimeout);complete(lads[route])}});
place(lads.ar);

nameRuler();
setMode();
/* the pictures are made one by one in quiet moments, several screens before they are needed */
if(!built)(function(){var quiet=window.requestIdleCallback?function(f){requestIdleCallback(f,{timeout:2000})}:function(f){setTimeout(f,150)},
  next=function(){if(built||S.still||made>=SPEC.length)return;make(made++);quiet(next)},
  io=new IntersectionObserver(function(e){if(!e[e.length-1].isIntersecting)return;io.disconnect();if(!built&&!made){narrow=innerWidth<632;quiet(next)}},{rootMargin:Math.round(innerHeight*7)+'px 0px'});io.observe(dive)})();
})();
