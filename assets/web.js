/* Draws the web as a map and moves a camera over it. No libraries. */
(function(){
var C=window.CORPUS,RM=matchMedia('(prefers-reduced-motion: reduce)').matches,INK='#14152b';
var SYS='http://www.w3.org/2000/svg',rad=Math.PI/180,RINGS=[190,420,667,1010,1290,1560],HALF=22.5,VR=850,TW=360,TH=236;
function P(r,d){return[r*Math.cos(d*rad),r*Math.sin(d*rad)]}
function f(p){return p[0].toFixed(1)+' '+p[1].toFixed(1)}
function mix(h,w,t){var a=parseInt(h.slice(1),16),b=parseInt(w.slice(1),16),o=0;[16,8,0].forEach(function(s){o|=Math.round(((a>>s)&255)*(1-t)+((b>>s)&255)*t)<<s});return'#'+(o+(1<<24)).toString(16).slice(1)}
function lerp(a,b,t){return a+(b-a)*t}
function smooth(t){t=Math.max(0,Math.min(1,t));return t*t*t*(t*(6*t-15)+10)}
var SLOT={3:[[1075,-12],[1215,1],[1075,13]],4:[[480,-12],[480,12],[1090,-12],[1150,12]],5:[[480,-12],[480,12],[1075,-14],[1215,0],[1075,14]],9:[[480,-12],[480,12],[960,-17.5],[1060,0],[960,17.5],[1150,-15],[1240,-5.3],[1240,5.3],[1150,15]]};
var POS={};C.parts.forEach(function(p){var s=SLOT[p.pieces.length];p.pieces.forEach(function(x,i){POS[x[0]]=P(s[i][0],p.a+s[i][1])})});
function esc(s){return s.replace(/&/g,'&amp;')}
function two(s){if(s.length<15||s.indexOf(' ')<0)return[s];var w=s.split(' '),b=[s],m=99;for(var i=1;i<w.length;i++){var a=w.slice(0,i).join(' '),c=w.slice(i).join(' '),x=Math.max(a.length,c.length);if(x<m){m=x;b=[a,c]}}return b}

/* ---- report tiles: standard layouts, invented figures ---- */
function T(x,y,s,c,a){return'<text x="'+x+'" y="'+y+'"'+(c?' class="'+c+'"':'')+(a?' text-anchor="'+a+'"':'')+'>'+esc(s)+'</text>'}
function R(x,y,w,h,fill,c,st){return'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'"'+(c?' class="'+c+'"':'')+(st?' style="'+st+'"':'')+'/>'}
function d(i){return'transition-delay:'+(i*70+250)+'ms'}
var TILE={
 route:function(p){var l=['Email','Meetings','Chat'],r=['Prepare','Review','People'],o=T(20,36,'Every request gets an owner','h');
  [[0,0],[0,1],[1,0],[1,2],[2,1],[2,2]].forEach(function(e,i){var a=84+e[0]*52,b=84+e[1]*52;o+='<path class="dr" pathLength="1" style="'+d(i)+'" d="M116 '+a+'C180 '+a+' 176 '+b+' 240 '+b+'" stroke="'+p.col+'" stroke-width="4" fill="none"/>'});
  l.forEach(function(n,i){o+=T(20,90+i*52,n)+'<circle cx="112" cy="'+(84+i*52)+'" r="7" fill="'+INK+'"/>'});
  r.forEach(function(n,i){o+=R(240,66+i*52,100,36,mix(p.col,'#ffffff',.78))+T(290,90+i*52,n,'b','middle')});return o},
 day:function(p){var o=T(20,36,'14 of 20 tasks are done today','h');[['Receivables',5],['Payables',4],['Treasury',3],['Ledger',2]].forEach(function(r,i){var y=62+i*41;o+=T(20,y+20,r[0]);for(var k=0;k<5;k++)o+=R(150+k*38,y,30,28,k<r[1]?p.col:'#e5e7ee',k<r[1]?'pop':'',k<r[1]?d(i*2+k):'')+(k<r[1]?'<path class="pop" style="'+d(i*2+k)+'" d="M'+(158+k*38)+' '+(y+14)+'l5 6 10-12" stroke="'+INK+'" stroke-width="3" fill="none"/>':'')});return o},
 close:function(p){var o=T(20,36,'90 of 110 lines are done','h');[['Bank',24,24],['Revenue',18,21],['Payables',22,26],['Assets',11,14],['Payroll',9,9],['Reporting',6,16]].forEach(function(r,i){var y=58+i*28;o+=T(20,y+14,r[0])+R(122,y,150,16,'#e5e7ee')+R(122,y,(150*r[1]/r[2]).toFixed(1),16,p.col,'gx',d(i))+T(340,y+14,r[1]+' / '+r[2],'b','end')});return o},
 cash:function(p){var v=[620,600,560,590,540,500,470,430,390,450,520,560,610],x=function(i){return 24+i*26},y=function(n){return 196-(n-300)*.36},o=T(20,36,'Cash dips in week 9, above the floor','h');
  o+='<path class="fade" d="M'+v.map(function(n,i){return x(i)+' '+y(n).toFixed(1)}).join('L')+'L336 196L24 196Z" fill="'+mix(p.col,'#ffffff',.6)+'"/><path class="dr" pathLength="1" d="M'+v.map(function(n,i){return x(i)+' '+y(n).toFixed(1)}).join('L')+'" stroke="#0d6f9c" stroke-width="4" fill="none"/>';
  o+='<path d="M24 '+y(350)+'H336" stroke="#c22f2f" stroke-width="2.5" stroke-dasharray="7 6"/>'+T(336,y(350)+17,'Agreed minimum','n','end')+'<circle class="pop" style="'+d(10)+'" cx="'+x(8)+'" cy="'+y(390)+'" r="8" fill="#fff" stroke="'+INK+'" stroke-width="4"/>'+T(24,220,'Week 1')+T(336,220,'Week 13','','end');return o},
 plan:function(p){var o=T(20,36,'Forecast lands 280 below budget','h'),z=188,k=.033,cum=0;[['Budget',3500,1],['Sales',-750],['Direct',200],['People',250],['Other',20],['Forecast',3220,1]].forEach(function(r,i){var x=20+i*55,top,h;if(r[2]){top=r[1];h=r[1];cum=r[1]}else{top=Math.max(cum,cum+r[1]);h=Math.abs(r[1]);cum+=r[1]}
  o+=R(x,(z-top*k).toFixed(1),45,Math.max(3,h*k).toFixed(1),r[2]?INK:r[1]<0?'#c22f2f':'#0b7d5d','gy',d(i))+T(x+22.5,z-top*k-7,r[1]<0?'('+-r[1]+')':r[1].toLocaleString('en-US'),r[1]<0?'n s':'b s','middle')+T(x+22.5,z+20,r[0],'s','middle')});return o+'<path d="M20 '+z+'H340" stroke="'+INK+'" stroke-width="2"/>'},
 review:function(p){var o=T(20,36,'One balance of five needs support','h');[['Bank',1],['Receivables',1],['Fixed assets',1],['Payables',0],['Accruals',1]].forEach(function(r,i){var y=56+i*34;o+=(r[1]?'':R(12,y,336,31,mix(p.col,'#ffffff',.84)))+T(20,y+21,r[0],r[1]?'':'b')+(r[1]?T(312,y+21,'Supported','','end')+'<path class="pop" style="'+d(i*2)+'" d="M322 '+(y+15)+'l5 6 10-12" stroke="#0b7d5d" stroke-width="3.5" fill="none"/>':T(312,y+21,'5,400 unexplained','n b','end')+'<path class="pop" style="'+d(i*2)+'" d="M338 '+(y+15)+'h-14m6-6-6 6 6 6" stroke="#c22f2f" stroke-width="3.5" fill="none"/>')});return o},
 standards:function(p){var o=T(20,36,'One format for every file','h')+T(20,72,'As it arrives','m')+T(200,72,'House format','m');[['-1250','(1,250)','n b'],['1250000','1,250,000','b'],['rev q3 v2','Revenue, Q3','b'],['see attached','Source: ledger','b']].forEach(function(r,i){var y=84+i*35;o+=T(20,y+22,r[0])+'<path class="dr" pathLength="1" style="'+d(i*2)+'" d="M128 '+(y+16)+'H178m-8-7 8 7-8 7" stroke="#6a4fd0" stroke-width="3" fill="none"/>'+T(200,y+22,r[1],r[2]+' fade')});return o},
 industries:function(p){var o=T(20,36,'What each industry watches first','h');[['Software','Net retention','#2f55d4'],['Real estate','Work in progress','#0b7d5d'],['Media','Net revenue','#ff6a3d'],['Consumer goods','Expiry risk','#b3246b'],['Telecom','Lease liability','#0d6f9c']].forEach(function(r,i){var y=56+i*34;o+=R(20,y+4,8,22,r[2],'gy',d(i*2))+T(40,y+21,r[0])+T(340,y+21,r[1],'b fade','end')});return o}
};

/* ---- the drawing ---- */
function band(i,k){var a=C.parts[i].a,r=RINGS[k],q=RINGS[k+1];return'M'+f(P(r,a-HALF))+'Q'+f(P(r*.8,a))+' '+f(P(r,a+HALF))+'L'+f(P(q,a+HALF))+'Q'+f(P(q*.8,a))+' '+f(P(q,a-HALF))+'Z'}
function ringPt(u){var i=Math.min(7,Math.floor(u)),t=u-i,a=C.parts[i].a,r=RINGS[2],A=P(r,a-HALF),B=P(r*.8,a),D=P(r,a+HALF),m=1-t;return[m*m*A[0]+2*m*t*B[0]+t*t*D[0],m*m*A[1]+2*m*t*B[1]+t*t*D[1]]}
function bend(a,b){var p=POS[a],q=POS[b],k=C.index[a].part===C.index[b].part?1.06:.42;return[(p[0]+q[0])/2*k,(p[1]+q[1])/2*k]}
function curve(a,b){return'M'+f(POS[a])+'Q'+f(bend(a,b))+' '+f(POS[b])}
var TR=[[0,0]];for(var u=.5;u<=7.5001;u+=1/24)TR.push(ringPt(Math.min(u,7.5)));TR.push([0,0]);
function markup(){var o='<g class="cam"><g class="land">';
 C.parts.forEach(function(p,i){o+='<g class="sec" data-part="'+p.id+'">';for(var k=0;k<5;k++)o+='<path class="bd" style="--k:'+k+'" d="'+band(i,k)+'" fill="'+mix(p.col,k%2?'#ffffff':INK,k%2?.09:.05)+'"/>';o+='</g>'});
 o+='</g><g class="silk">';C.parts.forEach(function(p,i){o+='<path class="sp" pathLength="1" d="M'+f(P(190,p.a+HALF))+'L'+f(P(1620,p.a+HALF))+'"/><path class="sp thin" pathLength="1" d="M'+f(P(190,p.a))+'L'+f(P(1345,p.a))+'"/>';RINGS.forEach(function(r,k){if(k)o+='<path class="rg" pathLength="1" style="--k:'+k+'" d="M'+f(P(r,p.a-HALF))+'Q'+f(P(r*.8,p.a))+' '+f(P(r,p.a+HALF))+'"/>'})});
 o+='</g><g class="threads">'+C.threads.map(function(t,i){return'<path class="th" data-t="'+i+'" d="'+curve(t[0],t[1])+'"/>'}).join('')+'</g>';
 o+='<g class="hub"><circle r="196"/><text y="-4">'+C.hub.name+'</text><text class="hs" y="34">Every figure</text><text class="hs" y="62">ties back here</text></g>';
 C.parts.forEach(function(p){var c=P(770,p.a);o+='<g class="tile" data-part="'+p.id+'" transform="translate('+(c[0]-TW/2).toFixed(1)+' '+(c[1]-TH/2).toFixed(1)+')"><rect width="'+TW+'" height="'+TH+'" fill="#fff"/>'+TILE[p.id](p)+'</g>'});
 C.parts.forEach(function(p){p.pieces.forEach(function(x){var q=POS[x[0]],l=two(x[1]);o+='<g class="nd" data-id="'+x[0]+'" data-part="'+p.id+'" transform="translate('+f(q)+')"><circle class="hit" r="46"/><circle class="w-dot" r="15"/><text fill="'+p.ink+'" stroke="'+p.col+'">'+l.map(function(s,i){return'<tspan x="0" y="'+(41+i*22)+'">'+esc(s)+'</tspan>'}).join('')+'</text></g>'})});
 o+='<g class="names">'+C.parts.map(function(p){var c=P(850,p.a),l=two(p.name);return'<g class="nm" data-part="'+p.id+'" transform="translate('+f(c)+')"><text fill="'+p.ink+'" stroke="'+p.col+'">'+l.map(function(s,i){return'<tspan x="0" dy="'+(i?'1.08em':(l.length>1?'-.2em':'.35em'))+'">'+esc(s)+'</tspan>'}).join('')+'</text></g>'}).join('')+'</g></g>';return o}

/* The map is drawn once and then only moved and scaled, which the graphics chip does.
   The trail, the marker and the beads sit on a thin live layer above it. */
var WORLD=3320;
function Web(host,opt){opt=opt||{};this.host=host;this.opt=opt;var b=this.box=document.createElement('div');b.className='w-world';
 var s=this.svg=document.createElementNS(SYS,'svg');s.setAttribute('class','web');s.setAttribute('aria-hidden','true');s.setAttribute('viewBox',[-WORLD/2,-WORLD/2,WORLD,WORLD].join(' '));s.innerHTML=markup();b.appendChild(s);host.appendChild(b);
 this.names=s.querySelector('.names');this.th=[].slice.call(s.querySelectorAll('.th'));this.beads=[];this.base=0;this.cur=null;this.step=0;
 if(opt.live){var cv=this.cv=document.createElement('canvas');cv.className='w-live';cv.setAttribute('aria-hidden','true');host.appendChild(cv);this.g=cv.getContext('2d')}
 this.size();var me=this;s.addEventListener('click',function(e){var n=e.target.closest('.nd');if(n&&me.near){if(opt.onPiece)opt.onPiece(n.dataset.id);return}var g=e.target.closest('.sec,.nm,.tile');if(g&&opt.onPart)opt.onPart(g.dataset.part)})}
Web.prototype.size=function(){var b=this.host.getBoundingClientRect();this.w=b.width||1;this.h=b.height||1;this.lab=0;if(this.cv){var d=this.dpr=Math.min(2,window.devicePixelRatio||1);this.cv.width=this.w*d;this.cv.height=this.h*d}};
Web.prototype.fit=function(pad,w,h){return Math.min((w||this.w)-pad,(h||this.h)-pad)/3060};
/* redraw at the scale now on screen: when the view rests, or when it has grown too much to stay sharp */
Web.prototype.draw=function(k){this.base=k;this.svg.setAttribute('width',WORLD*k);this.svg.setAttribute('height',WORLD*k)};
/* c: {a:angle, r:distance from the ledger, k:zoom}; focus in pixels */
Web.prototype.set=function(c,fx,fy,rest){this.cur=c;var p=P(c.r,c.a);if(c.dx){p[0]+=c.dx;p[1]+=c.dy}this.at=p;this.fx=fx;this.fy=fy;
 if(!this.base||c.k/this.base>1.5||c.k/this.base<.3||rest&&Math.abs(c.k/this.base-1)>.004)this.draw(c.k);
 var q=c.k/this.base;this.box.style.transform='translate3d('+(fx-(p[0]+WORLD/2)*c.k).toFixed(2)+'px,'+(fy-(p[1]+WORLD/2)*c.k).toFixed(2)+'px,0) scale('+q.toFixed(5)+')';
 var near=c.k>.47;if(near!==this.near){this.near=near;this.svg.classList.toggle('near',near)}
 if(!near&&!this.lab){this.lab=1;this.names.style.fontSize=((this.w<600?12.5:this.w<1000?16:20)/c.k).toFixed(1)+'px';if(this.g)this.tags=[].map.call(this.names.children,function(n,i){var b=n.getBBox(),q=P(850,C.parts[i].a);return[q[0]+b.x,q[1]+b.y,b.width,b.height]})}};
Web.prototype.walk=function(s){this.step=s};/* 0 at the ledger, 1..8 at a part, 9 back at the ledger */
function spot(s){/* place on the trail, as an index into TR */var n=TR.length-3;return s<=1?s:s<=8?1+(s-1)/7*n:1+n+(s-8)}
function at(i){var a=Math.min(TR.length-1,Math.floor(i)),b=Math.min(TR.length-1,a+1),t=i-a;return[lerp(TR[a][0],TR[b][0],t),lerp(TR[a][1],TR[b][1],t)]}
Web.prototype.live=function(t){var g=this.g;if(!g)return;var k=this.cur.k,x0=this.fx-this.at[0]*k,y0=this.fy-this.at[1]*k,d=this.dpr,X=function(p){return p[0]*k+x0},Y=function(p){return p[1]*k+y0},W=this.w,H=this.h;
 g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,W,H);g.save();
 /* pass behind the ledger, and behind the reports or the area names */
 g.beginPath();g.rect(0,0,W,H);g.moveTo(x0+196*k,y0);g.arc(x0,y0,196*k,0,7);
 if(this.near)C.parts.forEach(function(p){var c=P(770,p.a);g.rect(X(c)-TW/2*k,Y(c)-TH/2*k,TW*k,TH*k)});else(this.tags||[]).forEach(function(b){g.rect(b[0]*k+x0,b[1]*k+y0,b[2]*k,b[3]*k)});
 g.clip('evenodd');
 g.lineJoin=g.lineCap='round';g.strokeStyle=INK;
 if(this.step>.02){var e=spot(this.step),n=Math.floor(e),m=at(e);g.beginPath();g.moveTo(X(TR[0]),Y(TR[0]));for(var i=1;i<=n&&i<TR.length;i++)g.lineTo(X(TR[i]),Y(TR[i]));g.lineTo(X(m),Y(m));g.lineWidth=Math.max(3,13*k);g.stroke();
  g.beginPath();g.arc(X(m),Y(m),Math.max(5,21*k),0,7);g.fillStyle='#fff';g.fill();g.lineWidth=Math.max(3,12*k);g.stroke()}
 if(t!==null){var on=this.focused;g.fillStyle=on?'#fff':INK;this.beads.forEach(function(b){var s=((t/4200+b.o)%1),u=1-s,q=[u*u*b.a[0]+2*u*s*b.c[0]+s*s*b.b[0],u*u*b.a[1]+2*u*s*b.c[1]+s*s*b.b[1]];g.beginPath();g.arc(X(q),Y(q),on?Math.max(3.5,7*k):Math.max(2.5,15*k),0,7);g.fill()})}
 g.restore()};
Web.prototype.focus=function(part,piece){var full=!part&&this.step>8.5,key=part+'|'+piece+full;if(key===this.key)return;this.key=key;this.focused=!!part;var on=[];
 this.svg.classList.toggle('has-part',!!part);this.svg.firstChild.classList.toggle('full',full);this.svg.querySelectorAll('.sec,.tile,.nd,.nm').forEach(function(g){g.classList.toggle('on',g.dataset.part===part)});
 this.svg.querySelectorAll('.nd').forEach(function(n){n.classList.toggle('sel',n.dataset.id===piece);n.classList.toggle('kin',!!piece&&C.near(piece).indexOf(n.dataset.id)>-1)});
 this.th.forEach(function(p,i){var t=C.threads[i],y=piece?t.indexOf(piece)>-1:part?C.index[t[0]].part.id===part||C.index[t[1]].part.id===part:true;p.classList.toggle('on',y&&!!(part||piece));if(y)on.push(t)});
 this.beads=on.slice(0,18).map(function(t,i){return{a:POS[t[0]],b:POS[t[1]],c:bend(t[0],t[1]),o:(i*.37)%1}})};
window.WEB={Web:Web,P:P,POS:POS,VR:VR,RM:RM,lerp:lerp,smooth:smooth,TH:TH};
})();
