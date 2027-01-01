/* Chapter 2: workflows and finance operations.
   One pinned stage: opening, five operations, closing. Scroll position sets every state (nothing is stored in time,
   so scrolling back is exact); the shared clock only moves the atoms and shuffles the cards. */
(function(){
'use strict';
var S=window.SITE,d=document,sec=d.getElementById('workflows');if(!S||!sec)return;
var $=S.$,$$=S.$$,clamp=S.clamp,lerp=S.lerp,io=S.io;
var out=function(t){return 1-Math.pow(1-t,3)},ramp=function(u,a,len){return clamp((u-a)/len)};
var OPEN=70,OP=128,END=90,TOTAL=OPEN+5*OP+END;   /* in svh of scroll; the section is TOTAL + 100 high */
var stage=$('.x-flow-stage',sec),rail=$('.x-flow-rail',sec),side=$('.x-flow-side',sec),nowEl=$('.x-flow-now',sec),btns=$$('[data-go]',sec),
 opening=$('.x-flow-open',sec),endEl=$('.x-flow-end',sec),mq=matchMedia('(max-width:900px)'),NS='http://www.w3.org/2000/svg';
var pin=false,small=mq.matches,W=0,H=0,cur=-2,origins=[],ready=false;

var ops=$$('.x-flow-op',sec).map(function(el){return{el:el,say:$('.x-flow-say',el),spans:$$('.x-flow-say span',el),echo:$('.x-flow-echo',el),body:$('.x-flow-body',el),
 map:$('.x-flow-map',el),svg:$('.x-flow-map>svg',el),canvas:$('.x-flow-map>canvas',el),core:$('.x-flow-core',el),steps:$$('.x-flow-steps li',el),checks:$$('.x-flow-checks li',el),
 cards:$$('.x-flow-cards>li',el),deck:$('.x-flow-deck',el),swap:false,ink:el.dataset.ink,next:$('.x-flow-next',el),tells:$('.x-flow-tells',el),order:[0,1,2],timer:0,hold:false,busy:false,u:null,w:0,h:0,pts:[],len:0,ty:0,mainL:null,mainR:null,twigs:[],drawn:false,
 who:$('.x-flow-who',el),lift:0,late:false,echoOut:false,wave:null,waveOn:false,strands:[],
 /* the steps AI helps with, as numbers 0 to 5 */
 ai:$$('.x-flow-steps li',el).map(function(li,k){return li.classList.contains('is-ai')?k:-1}).filter(function(k){return k>=0})}});

var end={close:$('.x-flow-close',endEl),web:$('.x-flow-web',endEl),svg:$('.x-flow-spokes',endEl),canvas:$('.x-flow-web canvas',endEl),gl:$('.x-flow-gl',endEl),
 minis:$$('.x-flow-minis li',endEl),spokes:[],w:0,h:0,u:null,hit:-1};
var open={intro:$('.x-flow-intro',opening),box:$('.x-flow-scatter',opening),pills:$$('.x-flow-scatter span',opening),paths:[],w:0,h:0,u:null};
var osvg=$('svg',open.box);for(var k=0;k<4;k++){var p=d.createElementNS(NS,'path');osvg.appendChild(p);open.paths.push(p)}

/* ---------- the figures, read from the data each time the page runs ---------- */
(function(){var D=window.DATA;if(!D)return;var F=D.F,signed=function(x){return(x<0?'\u2212':'+')+F.k(Math.abs(x))};
 var ag=D.aging(),pa=D.pl('actual',0,11),pb=D.pl('budget',0,11),ap=D.apAging(),days=D.CLOSEDAYS;
 var fig={dso:Math.round(D.dso()),share:F.p(ag.overdue/ag.total),over90:F.k(ag.over90),owed:F.k(ap.total),run:F.k(D.RUNS[0].total),hold:F.k(ap.hold),
  cash:F.k(D.CASH0),low:F.k(D.cash({late:14}).low),floor:F.k(D.FLOOR),close:days[days.length-1],jan:days[0],result:F.k(pa.result),vsb:signed(pa.result-pb.result),
  risk:signed(D.RISK.reduce(function(t,r){return t+r[1]/100*r[2]},0))};
 $$('[data-fig]',sec).forEach(function(el){var v=fig[el.dataset.fig];if(v!==undefined)el.textContent=v})})();

/* ---------- geometry ---------- */
var num=function(el,n){return parseFloat(el.style.getPropertyValue(n))};
var fx=function(n){return Math.round(n*10)/10};
function bez(a){return a.map(function(q){return fx(q[0])+','+fx(q[1])}).join(' ')}
/* smooth curve through the seven points, as two branches that both leave the centre */
function branches(p){var seg=function(i){var a=p[i-1]||p[i],b=p[i],c=p[i+1],e=p[i+2]||c;return[b,[b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6],[c[0]-(e[0]-b[0])/6,c[1]-(e[1]-b[1])/6],c]};
 var path=function(l){return'M'+bez([l[0][0]])+l.map(function(s){return'C'+bez(s.slice(1))}).join('')};
 return[path([2,1,0].map(function(i){return seg(i).slice().reverse()})),path([3,4,5].map(seg))]}
function sample(path,step){var L=path.getTotalLength(),n=Math.max(2,Math.ceil(L/step)),a=[];for(var i=0;i<=n;i++){var q=path.getPointAtLength(L*i/n);a.push([q.x,q.y])}a.len=L;return a}
function fit(c,w,h){var r=Math.min(1.5,S.dpr()),cw=Math.round(w*r),ch=Math.round(h*r);if(c.width!==cw||c.height!==ch){c.width=cw;c.height=ch}var x=c.getContext('2d');x.setTransform(r,0,0,r,0,0);return x}

/* ---------- the AI strand: two fine waves that cross, laid along a line given as points ---------- */
function waves(pts,amp,wl){var L=[0],i,j=1;for(i=1;i<pts.length;i++)L[i]=L[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);
 var len=L[L.length-1],n=Math.max(2,Math.ceil(len/3)),ds=len/n,ease=Math.min(24,len/4),A=[],B=[],
  at=function(s){s=clamp(s,0,len);while(j>1&&L[j-1]>s)j--;while(j<pts.length-1&&L[j]<s)j++;var a=pts[j-1],b=pts[j],t=(s-L[j-1])/((L[j]-L[j-1])||1);return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]};
 for(i=0;i<=n;i++){var s=i*ds,p=at(s),q=at(s+4),o=at(s-4),dx=q[0]-o[0],dy=q[1]-o[1],m=Math.hypot(dx,dy)||1,k=amp*Math.sin(s/wl*Math.PI*2)*clamp(Math.min(s,len-s)/ease),nx=-dy/m*k,ny=dx/m*k;
  A.push([p[0]+nx,p[1]+ny]);B.push([p[0]-nx,p[1]-ny])}
 return{a:A,b:B,ds:ds,len:len}}
function lineD(a){return'M'+a.map(function(q){return fx(q[0])+' '+fx(q[1])}).join('L')}
function strandPaths(svg,cls,list){if(!list.length)for(var i=0;i<2;i++){var p=d.createElementNS(NS,'path');p.setAttribute('class',cls);svg.appendChild(p);list.push(p)}return list}
function nearest(pts,q){var best=0,bd=1e12;for(var i=0;i<pts.length;i++){var dx=pts[i][0]-q[0],dy=pts[i][1]-q[1],m=dx*dx+dy*dy;if(m<bd){bd=m;best=i}}return best}

/* ---------- side notes on wide screens ----------
   Each has a designed place. Where a short or narrow window would crowd it, it hangs somewhere else near its
   step, and if nowhere is clear it is left out. Gaps: 16 between pills, 20 to the figures, 26 to the statement. */
function gap(a,b){return Math.max(a[0]-b[2],b[0]-a[2],a[1]-b[3],b[1]-a[3])}
function box(x,y,w,h){return[x-w/2,y-h/2,x+w/2,y+h/2]}
function obstacles(o,pts,core,w,h){var ox=o.map.offsetLeft,oy=o.map.offsetTop,list=[],add=function(r,g){list.push({r:r,g:g})};
 o.steps.forEach(function(li,k){add(box(pts[k][0],pts[k][1],li.offsetWidth,li.offsetHeight),16)});
 add(box(core[0],core[1],o.core.offsetWidth+14,o.core.offsetHeight+14),14);
 var tx=o.tells.offsetLeft-ox,ty=o.tells.offsetTop-oy,row=h+200;
 $$('.x-flow-tl,.x-flow-tells dl>div,.x-flow-ill',o.tells).forEach(function(el){var x=tx+el.offsetLeft,y=ty+el.offsetTop;row=Math.min(row,y);add([x,y,x+el.offsetWidth,y+el.offsetHeight],20)});
 var dx=o.deck.offsetLeft-ox-34,dy=o.deck.offsetTop-oy-36;add([dx,dy,dx+o.deck.offsetWidth+80,h+200],12);
 /* the small statement at the top left, and the row of who does what */
 var head=pin?o.echo:o.say,wide=0;$$('span',head).forEach(function(sp){var r=d.createRange();r.selectNodeContents(sp);wide=Math.max(wide,r.getBoundingClientRect().width)});
 var sx=head.offsetLeft-ox,sy=head.offsetTop-oy;add([sx,sy,sx+wide,sy+head.offsetHeight],20);
 $$('.x-flow-who>div',o.who.parentNode).forEach(function(el){var x=o.who.offsetLeft-ox+el.offsetLeft,y=o.who.offsetTop-oy+el.offsetTop;row=Math.min(row,y);add([x,y,x+el.offsetWidth,y+el.offsetHeight],14)});
 list.row=row;return list}
function placeNote(o,j,k,s,want,list){var li=o.checks[j],hw=li.offsetWidth/2,hh=li.offsetHeight/2,sw=o.steps[k].offsetWidth/2,w=o.w,h=o.h,
  X=want[0],Y=want[1],low=list.row-22-hh;
 var tries=[[X,Y],[X,Math.min(Y,low)],[X,s[1]-84],[s[0]+sw+hw+30,s[1]-46],[s[0]-sw-hw-30,s[1]-46],[s[0]+hw*.5+36,s[1]-80],[s[0]-hw*.5-36,s[1]-80],
  [s[0]+sw+hw+44,s[1]+6],[s[0]-sw-hw-44,s[1]+6],[s[0]+sw+hw+14,s[1]+58],[s[0]-sw-hw-14,s[1]+58],[s[0]+hw*.6+20,s[1]+66],[s[0]-hw*.6-20,s[1]+66],[s[0],s[1]-112],[s[0]+sw+hw+60,s[1]-96],[s[0]-sw-hw-60,s[1]-96]];
 for(var i=0;i<tries.length;i++){var x=clamp(tries[i][0],hw,w+12-hw),y=clamp(tries[i][1],hh-40,h+30-hh),r=box(x,y,hw*2,hh*2);
  if(list.every(function(b){return gap(r,b.r)>=b.g})){list.push({r:r,g:16});li.style.left=fx(x)+'px';li.style.top=fx(y)+'px';return[x,y]}}
 li.style.display='none';return null}
function layoutMap(o){var w=o.map.clientWidth,h=o.map.clientHeight;if(!w||!h)return;o.w=w;o.h=h;
 var pts=o.steps.map(function(li){return[num(li,small?'--px':'--x')*w/100,num(li,small?'--py':'--y')*h/100]}),c=[w/2,h*(small?.48:.47)];
 var b=branches([pts[0],pts[1],pts[2],c,pts[3],pts[4],pts[5]]);
 o.svg.setAttribute('viewBox','0 0 '+w+' '+h);
 var g=$(small?'.x-flow-tall':'.x-flow-wide',o.svg),paths=$$('path',g);o.mainL=paths[0];o.mainR=paths[1];o.twigs=paths.slice(2);
 o.mainL.setAttribute('d',b[0]);o.mainR.setAttribute('d',b[1]);
 var taken=small?null:obstacles(o,pts,c,w,h);
 o.checks.forEach(function(li,j){li.style.display=li.style.left=li.style.top='';var k=+li.dataset.at,s=pts[k],e,c;
  if(small){/* beside its step, on the empty side of the column */
   var left=li.classList.contains('x-flow-l'),hw=li.offsetWidth/2,gap=o.steps[k].offsetWidth/2+hw+(w<500?14:44);e=[clamp(s[0]+(left?-gap:gap),hw,w-hw),num(li,'--py')*h/100];li.style.left=fx(e[0])+'px';
   var x0=s[0]+(left?-1:1)*o.steps[k].offsetWidth/2,x1=e[0]+(left?1:-1)*hw,mx=(x0+x1)/2;c='M'+bez([s])+'L'+bez([[x0,s[1]]])+'C'+bez([[mx,s[1]],[mx,e[1]],[x1,e[1]]])+'L'+bez([e])}
  else{e=placeNote(o,j,k,s,[num(li,'--x')*w/100,num(li,'--y')*h/100],taken);
   c=e?'M'+bez([s])+'C'+bez([[lerp(s[0],e[0],.65),s[1]],[e[0],lerp(e[1],s[1],.6)],e]):''}
  o.twigs[j].setAttribute('d',c)});
 o.twigLen=o.twigs.map(function(p){return p.getTotalLength()});
 var L=sample(o.mainL,5),R=sample(o.mainR,5);o.lenL=L.len;o.lenR=R.len;o.len=L.len+R.len;o.pts=L.slice().reverse().concat(R.slice(1));
 /* the strand runs from the first step AI helps with to the last */
 o.wave=null;if(o.ai.length>1){var i0=nearest(o.pts,pts[o.ai[0]]),i1=nearest(o.pts,pts[o.ai[o.ai.length-1]]);o.wave=waves(o.pts.slice(i0,i1+1),small?5.5:7.5,small?30:40);
  strandPaths(o.svg,'x-flow-wave',o.strands);o.strands[0].setAttribute('d',lineD(o.wave.a));o.strands[1].setAttribute('d',lineD(o.wave.b));o.waveLen=o.strands.map(function(p){return p.getTotalLength()})}
 o.ctx=fit(o.canvas,w,h);o.drawn=false}

function layoutEnd(){var w=end.web.clientWidth,h=end.web.clientHeight;if(!w||!h)return;end.w=w;end.h=h;end.svg.setAttribute('viewBox','0 0 '+w+' '+h);
 var g=[end.gl.offsetLeft,end.gl.offsetTop];
 if(!end.spokes.length)end.svg.textContent='';
 if(!end.spokes.length)end.minis.forEach(function(li){var p=d.createElementNS(NS,'path');p.style.setProperty('--tone','var('+li.style.getPropertyValue('--tone').slice(4,-1)+')');end.svg.appendChild(p);end.spokes.push({el:p,color:li.dataset.hex})});
 end.minis.forEach(function(li,i){var e=[li.offsetLeft,li.offsetTop],dx=e[0]-g[0],dy=e[1]-g[1],s=end.spokes[i],bend=small?.14:.2;
  s.el.setAttribute('d','M'+bez([g])+'C'+bez([[g[0]+dx*.35-dy*bend,g[1]+dy*.35+dx*bend],[g[0]+dx*.7-dy*bend*.9,g[1]+dy*.7+dx*bend*.9],e]));
  var pts=sample(s.el,5);s.pts=pts;s.len=pts.len;
  var wv=waves(pts,small?4.5:6.5,small?28:38);if(!s.w){s.w=[];strandPaths(end.svg,'x-flow-sw',s.w);s.w.forEach(function(p){p.style.setProperty('--tone',s.el.style.getPropertyValue('--tone'))})}
  s.w[0].setAttribute('d',lineD(wv.a));s.w[1].setAttribute('d',lineD(wv.b));s.wlen=s.w.map(function(p){return p.getTotalLength()});var m=Math.sqrt(dx*dx+dy*dy)||1;s.dx=dx/m;s.dy=dy/m;
  /* how far it may travel without leaving the drawing */
  s.x0=Math.min(0,li.offsetWidth/2-e[0]);s.x1=Math.max(0,w-e[0]-li.offsetWidth/2);s.y0=Math.min(0,li.offsetHeight/2-e[1]);s.y1=Math.max(0,h-e[1]-li.offsetHeight/2)});
 end.ctx=fit(end.canvas,w,h)}

/* ---------- opening: five names drawn together ---------- */
var FROM=[[7,16],[27,98],[55,4],[72,94],[92,24]],TO=[[9,66],[29,42],[49,66],[69,42],[89,66]],
 SFROM=[[26,2],[74,20],[24,55],[76,66],[40,94]],STO=[[31,6],[66,28],[34,50],[66,72],[34,94]];
function renderOpen(u){if(open.u===u||!open.w)return;open.u=u;var e=io(ramp(u,0,.86)),a=small?SFROM:FROM,b=small?STO:TO,at=[];
 open.pills.forEach(function(el,i){var x=lerp(a[i][0],b[i][0],e)*open.w/100,y=lerp(a[i][1],b[i][1],e)*open.h/100;at.push([x,y]);el.style.left=fx(x)+'px';el.style.top=fx(y)+'px'});
 open.paths.forEach(function(p,i){var s=at[i],t=at[i+1],m=small?[[s[0],lerp(s[1],t[1],.6)],[t[0],lerp(s[1],t[1],.4)]]:[[lerp(s[0],t[0],.5),s[1]],[lerp(s[0],t[0],.5),t[1]]];
  p.setAttribute('d','M'+bez([s])+'C'+bez([m[0],m[1],t]));var q=io(ramp(u,.12+i*.13,.34));
  if(q>=1){p.style.strokeDasharray='none';p.style.strokeDashoffset=0}else{var L=p.getTotalLength();p.style.strokeDasharray=L+' '+L;p.style.strokeDashoffset=L*(1-q)}p.style.visibility=q>0?'':'hidden'})}

/* ---------- one operation at local progress u ---------- */
function circle(i,u){if(u>=.14)return'';var o=origins[i]||[40,120],R=Math.sqrt(Math.pow(Math.max(o[0],W-o[0]),2)+Math.pow(Math.max(o[1],H-o[1]),2));return'circle('+fx(io(u/.14)*R+1)+'px at '+fx(o[0])+'px '+fx(o[1])+'px)'}
function draw(path,len,q){if(q>=1){path.style.strokeDasharray='none';path.style.strokeDashoffset=0}else{path.style.strokeDasharray=len+' '+len;path.style.strokeDashoffset=len*(1-q)}path.style.visibility=q>0?'':'hidden'}
function renderOp(i,u){var o=ops[i];if(o.u===u)return;o.u=u;
 o.el.style.clipPath=circle(i,u);
 var come=out(ramp(u,.065,.07)),move=io(ramp(u,.44,.12)),sw=o.swap;
 o.spans.forEach(function(s,k){s.classList.toggle('is-lit',u>=[.1,.21,.32][k])});
 if(small){o.say.style.transform='translate3d(0,'+fx(o.ty*(1-move*.55)+(1-come)*26)+'px,0)';o.say.style.opacity=come*(1-ramp(u,.44,.07));o.echo.classList.toggle('is-on',u>=.51)}
 else{/* the big lines move up, shrink and give way to the three small ones */
  var k=o.k,in_=ramp(u,.475,.055);o.say.style.transform='translate3d(0,'+fx(o.ty*(1-move)+(1-come)*30)+'px,0) scale('+lerp(1,k,move).toFixed(4)+')';o.say.style.opacity=(come*(1-ramp(u,.45,.045))).toFixed(3);
  o.echo.style.opacity=in_.toFixed(3);o.echo.style.transform=in_<1?'translate3d(0,'+fx((1-in_)*12)+'px,0)':''}
 o.core.classList.toggle('is-on',u>=.51);
 var line=io(ramp(u,.515,sw?.085:.11));if(o.mainL){draw(o.mainL,o.lenL,line);draw(o.mainR,o.lenR,line)}
 var run=io(ramp(u,sw?.69:.72,.07));if(o.wave)o.strands.forEach(function(p,j){draw(p,o.waveLen[j],run)});o.waveOn=run>=1;
 o.who.classList.toggle('is-on',u>=(o.late?.895:sw?.66:.68));
 o.steps.forEach(function(li,k){li.classList.toggle('is-on',u>=(sw?.55+k*.027:.57+k*.034))});
 o.checks.forEach(function(li,j){var q=ramp(u,(sw?.71:.745)+j*.026,.04);if(o.twigs[j])draw(o.twigs[j],o.twigLen[j],q);li.classList.toggle('is-on',q>.55)});
 /* on a phone the map makes way for the cards and the figures */
 var gone=sw?io(ramp(u,.805,.045)):0,rise=sw?io(ramp(u,.848,.045)):0;o.map.style.opacity=sw?(1-gone).toFixed(3):'';o.map.style.transform=gone?'translate3d(0,'+fx(-26*gone)+'px,0)':'';
 if(small){o.who.style.transform=rise?'translate3d(0,'+fx(-o.lift*rise)+'px,0)':'';o.echo.style.opacity=o.echoOut&&rise?(1-rise).toFixed(3):''}
 o.next.style.pointerEvents=sw&&u<.9?'none':'';
 o.tells.classList.toggle('is-on',u>=(sw?.9:.6));
 o.order.forEach(function(c,slot){var li=o.cards[c],t=ramp(u,(sw?.875:.62)+(2-slot)*(sw?.016:.045),sw?.075:.11),e=out(t);
  li.style.transform=t>=1?'':'translate3d('+fx((1-e)*W*(small?.18:.035))+'px,'+fx((1-e)*H*(small?.5:.52))+'px,0) rotate('+fx((1-e)*18)+'deg)';li.style.visibility=t>0?'':'hidden'});
 if(u<(sw?.93:.8))o.timer=0}

/* ---------- closing ---------- */
function renderEnd(u){if(end.u===u)return;end.u=u;
 endEl.style.clipPath=circle(5,u);
 var a=out(ramp(u,.03,.11));end.close.style.opacity=a;end.close.style.transform='translate3d(0,'+fx((1-a)*24)+'px,0)';
 var g=out(ramp(u,.06,.14));end.gl.style.opacity=g;end.gl.style.transform='translate(-50%,-50%) scale('+lerp(.6,1,g).toFixed(3)+')';
 end.minis.forEach(function(li,i){var s=end.spokes[i];if(!s)return;var t=ramp(u,.1+i*.035,.38),e=io(t),reach=(small?.4:.3)*end.w*(1-e);
  li.style.opacity=clamp((e-.4)/.6).toFixed(3);li.style.transform='translate(-50%,-50%) translate3d('+fx(clamp(s.dx*reach,s.x0,s.x1))+'px,'+fx(clamp(s.dy*reach*.5,s.y0,s.y1))+'px,0)';
  var q=io(ramp(u,.42+i*.028,.16));draw(s.el,s.len,q);s.w.forEach(function(p,j){draw(p,s.wlen[j],q)})})}

/* ---------- atoms ---------- */
var sprites={};
function sprite(color){if(sprites[color])return sprites[color];var c=d.createElement('canvas'),n=48;c.width=c.height=n;var x=c.getContext('2d'),g=x.createRadialGradient(24,24,7,24,24,24);
 var rgb=parseInt(color.slice(1),16),r=rgb>>16,gg=rgb>>8&255,b=rgb&255,f=function(al){return'rgba('+r+','+gg+','+b+','+al+')'};
 g.addColorStop(0,f(color==='#ffffff'?.95:.4));g.addColorStop(1,f(0));x.fillStyle=g;x.fillRect(0,0,n,n);x.fillStyle=color;x.beginPath();x.arc(24,24,9.4,0,7);x.fill();return sprites[color]=c}
function along(pts,len,s){var n=pts.length-1,f=clamp(s/len)*n,i=Math.min(n-1,f|0),q=f-i,a=pts[i],b=pts[i+1];return[a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q]}
function dot(x,img,p,size){x.drawImage(img,p[0]-size/2,p[1]-size/2,size,size)}
function atoms(o,t,alpha){var x=o.ctx;if(!x||!o.pts.length)return;x.clearRect(0,0,o.w,o.h);if(alpha<=0){o.drawn=false;return}o.drawn=true;x.globalAlpha=alpha;
 var img=sprite(o.ink),white=sprite('#ffffff'),n=Math.max(3,Math.round(o.len/(small?230:330))),v=small?52:78,size=small?21:25;
 for(var dir=0;dir<2;dir++)for(var k=0;k<n;k++){var s=(t*v+(k+dir*.47)*o.len/n)%o.len;if(dir)s=o.len-s;x.globalAlpha=alpha*clamp(Math.min(s,o.len-s)/36);dot(x,(dir*n+k)%3===2?white:img,along(o.pts,o.len,s),size)}
 if(o.wave&&o.waveOn&&!S.still)pulse(x,o.wave,(t*(small?58:80))%(o.wave.len+230),alpha);
 x.globalAlpha=1}
/* a short bright stretch of the strand travels from one AI step to the next */
function pulse(x,w,head,alpha){var n=w.a.length-1;x.strokeStyle='#ffffff';x.lineCap='round';x.lineJoin='round';
 [[110,3,.55],[56,4.6,1]].forEach(function(p){var mid=head-55,i0=Math.max(0,Math.floor((mid-p[0]/2)/w.ds)),i1=Math.min(n,Math.ceil((mid+p[0]/2)/w.ds));if(i1-i0<2)return;x.globalAlpha=alpha*p[2];x.lineWidth=p[1];
  [w.a,w.b].forEach(function(q){x.beginPath();x.moveTo(q[i0][0],q[i0][1]);for(var i=i0+1;i<=i1;i++)x.lineTo(q[i][0],q[i][1]);x.stroke()})})}
/* a change in one workflow goes into the ledger and comes out in the other four */
function web(t,alpha,still){var x=end.ctx;if(!x||!end.spokes.length)return;x.clearRect(0,0,end.w,end.h);if(alpha<=0)return;x.globalAlpha=alpha;
 if(still){end.spokes.forEach(function(s,i){dot(x,sprite(s.color),along(s.pts,s.len,s.len*(i%2?.52:.62)),28)});x.globalAlpha=1;return}
 end.spokes.forEach(function(s,i){var f=((t*.17+i*.37)%1),back=i%2;dot(x,sprite(s.color),along(s.pts,s.len,(back?1-f:f)*s.len),19)});
 var T=2.9,turn=Math.floor(t/T),tau=t-turn*T,src=turn%5,col=sprite(end.spokes[src].color),from=end.spokes[src];
 if(tau<1.15)dot(x,col,along(from.pts,from.len,(1-io(tau/1.15))*from.len),36);
 else{if(end.hit!==turn){end.hit=turn;end.gl.classList.remove('is-hit');requestAnimationFrame(function(){end.gl.classList.add('is-hit')})}
  if(tau<2.4){var q=io((tau-1.15)/1.25);end.spokes.forEach(function(s,i){if(i!==src)dot(x,col,along(s.pts,s.len,q*s.len),31)})}}
 x.globalAlpha=1}

/* ---------- the stage ---------- */
function live(el,on){if(el.classList.contains('is-live')!==on)el.classList.toggle('is-live',on)}
function setCurrent(i){if(cur===i)return;cur=i;btns.forEach(function(b){var on=+b.dataset.go===i;if(on)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});
 nowEl.textContent=i<0?'Workflows':btns[i].textContent.trim();side.classList.toggle('is-all',i===5)}
function frac(){var r=sec.getBoundingClientRect(),L=r.height-innerHeight;return L>0?clamp(-r.top/L):0}
var at={i:-1,u:0};
function where(p){var t=p*TOTAL;if(t<OPEN)return{i:-1,u:t/OPEN};if(t<OPEN+5*OP){var k=Math.floor((t-OPEN)/OP);return{i:k,u:(t-OPEN-k*OP)/OP}}return{i:5,u:clamp((t-OPEN-5*OP)/END)}}
var inside=false;
function progress(p){inside=p>0&&p<1;if(!ready)return;if(!pin){reading();return}at=where(p);var i=at.i,u=at.u,under=u<.14;
 var o0=i<0||(i===0&&under);live(opening,o0);if(o0)renderOpen(i<0?u:1);
 ops.forEach(function(o,k){var on=k===i||(k===i-1&&under);live(o.el,on);if(on)renderOp(k,k===i?u:1);if(k!==i&&o.drawn){o.ctx.clearRect(0,0,o.w,o.h);o.drawn=false}});
 live(endEl,i===5);if(i===5)renderEnd(u);
 /* the sidebar moves on once the new colour covers about half the screen */
 setCurrent(under&&u<.07?i-1:i);}

/* nothing pinned: the sidebar follows the block being read */
function reading(){var line=innerHeight*.45,found=-1;ops.forEach(function(o,k){if(o.el.getBoundingClientRect().top<line)found=k});if(endEl.getBoundingClientRect().top<line)found=5;setCurrent(found)}
function clear(){[opening,endEl,end.close,end.gl].concat(end.minis,ops.map(function(o){return o.el}),ops.map(function(o){return o.say}),ops.map(function(o){return o.map})).forEach(function(el){el.style.clipPath=el.style.transform=el.style.opacity=''});
 ops.forEach(function(o){o.next.style.pointerEvents='';o.who.style.transform=o.who.style.bottom=o.echo.style.opacity=o.echo.style.transform=o.map.style.bottom='';o.waveOn=false});
 ops.forEach(function(o){o.u=null;o.spans.forEach(function(s){s.classList.remove('is-lit')});o.cards.forEach(function(li){li.style.transform=li.style.visibility=''});
  $$('path',o.svg).forEach(function(p){p.style.strokeDasharray=p.style.strokeDashoffset=p.style.visibility=''})});
 end.spokes.forEach(function(s){[s.el].concat(s.w||[]).forEach(function(p){p.style.strokeDasharray=p.style.strokeDashoffset=p.style.visibility=''})});
 $$('.is-live',sec).forEach(function(el){el.classList.remove('is-live')});end.u=null;open.u=null}

/* tone of each block when nothing is pinned, so the header stays readable while the blocks pass under it */
function tones(){var set=function(el,tone,bg){if(pin){el.removeAttribute('data-tone');el.removeAttribute('data-bar')}else{el.dataset.tone=tone;el.dataset.bar=bg}};
 set(opening,'light','#f8f8f6');ops.forEach(function(o){set(o.el,'light',o.el.dataset.hex)});set(endEl,'light','#f8f8f6')}

function mode(){pin=!S.flat();sec.classList.toggle('is-pin',pin);tones()}

function layout(){ready=true;small=mq.matches;clear();W=stage.clientWidth;H=pin?stage.clientHeight:innerHeight;
 var bar=small?64:76;
 /* sidebar items, as points the colour can grow from */
 var s=side.getBoundingClientRect(),mt=parseFloat(getComputedStyle(side).marginTop)||0;
 origins=btns.map(function(b){var r=b.getBoundingClientRect();if(!r.width)return[s.left+s.width/2-rail.getBoundingClientRect().left+rail.offsetLeft,mt+s.height/2];return[r.left-s.left+r.width/2+rail.offsetLeft,r.top-s.top+r.height/2+mt]});
 ops.forEach(function(o){o.map.style.removeProperty('--mh');o.el.classList.remove('is-swap');o.swap=o.late=o.echoOut=false;o.lift=0;
  if(small&&pin){var wide=W>=600,room=H-(bar+60)-52,echoH=o.echo.offsetHeight+22,whoH=o.who.offsetHeight+14,mh,
     below=34+(wide?Math.max(o.deck.offsetHeight+22,o.tells.offsetHeight):o.deck.offsetHeight+18+o.tells.offsetHeight),avail=room-echoH-whoH-below,low=wide?430:390;
   if(avail>=low)mh=Math.min(avail,580);
   else{o.swap=true;mh=clamp(room-echoH-whoH-4,300,wide?580:520);
    /* a short screen: the row waits for the cards, and the three small lines make room for it */
    o.late=echoH+mh+whoH>room+4;if(o.late)mh=clamp(room-echoH-4,300,520);
    o.echoOut=echoH+whoH+below>room+10;o.lift=Math.round(mh+(o.echoOut?echoH:0));
    o.el.classList.add('is-swap');o.el.style.setProperty('--lift',o.lift+'px')}
   o.map.style.setProperty('--mh',Math.round(mh)+'px')}
  o.say.style.fontSize='';
  if(!small){/* the row sits above the figures and the map ends above the row */
   o.who.style.bottom=Math.round(o.el.clientHeight-o.tells.offsetTop+14)+'px';o.map.style.bottom=Math.round(o.el.clientHeight-o.who.offsetTop+10)+'px'}
  if(!small&&pin){/* the big statement: three lines, none of them on more than two rows */
   var fs=parseFloat(getComputedStyle(o.say).fontSize),most=H-bar-90,tall=function(){return o.say.offsetHeight>most||o.spans.some(function(sp){return sp.offsetHeight>fs*1.06*2.4||sp.scrollWidth>o.say.clientWidth+1})};
   for(var n=0;n<24&&tall();n++){fs-=2;o.say.style.fontSize=fs+'px'}
   o.k=parseFloat(getComputedStyle(o.echo).fontSize)/fs}
  o.ty=pin?Math.max(0,bar+(H-bar)*(small?.47:.46)-o.say.offsetHeight/2-o.say.offsetTop):0;
  layoutMap(o)});
 open.box.style.removeProperty('--st');if(small&&pin)open.box.style.setProperty('--st',Math.round(open.intro.offsetTop+open.intro.offsetHeight+30)+'px');
 open.w=open.box.clientWidth;open.h=open.box.clientHeight;
 end.web.style.removeProperty('--wt');if(small&&pin)end.web.style.setProperty('--wt',Math.round(end.close.offsetTop+end.close.offsetHeight+14)+'px');
 layoutEnd();
 if(pin){cur=-2;progress(frac());if(S.mark)S.mark()}
 else{open.u=null;renderOpen(1);end.u=null;cur=-2;reading();finished()}}

function finished(){ops.forEach(function(o){atoms(o,3.1,1)});web(0,1,true)}

function cycle(o){if(o.busy)return;var li=o.cards[o.order[0]],turn=function(){li.classList.remove('is-away');o.order.push(o.order.shift());o.order.forEach(function(c,s){o.cards[c].dataset.slot=s});o.busy=false};
 o.timer=0;if(S.still){turn();return}o.busy=true;li.classList.add('is-away');setTimeout(turn,330)}
ops.forEach(function(o){o.next.addEventListener('click',function(){cycle(o)});
 o.next.addEventListener('pointerenter',function(e){if(e.pointerType==='mouse')o.hold=true});o.next.addEventListener('pointerleave',function(){o.hold=false});
 o.next.addEventListener('focus',function(){if(o.next.matches(':focus-visible'))o.hold=true});o.next.addEventListener('blur',function(){o.hold=false})});

/* ---------- getting to a part ---------- */
function goTo(i,u,instant){if(!pin){var el=i<5?ops[i].el:endEl;scrollTo({top:el.getBoundingClientRect().top+scrollY-(small?72:0),behavior:instant||S.still?'auto':'smooth'});return}
 var t=i<5?OPEN+(i+u)*OP:OPEN+5*OP+u*END,r=sec.getBoundingClientRect();
 scrollTo({top:Math.ceil(r.top+scrollY+t/TOTAL*(r.height-innerHeight)),behavior:instant||S.still?'instant':'smooth'})}
btns.forEach(function(b){b.addEventListener('click',function(){var i=+b.dataset.go;goTo(i,i<5?.36:.85)})});
/* keyboard: focusing something in a part that is not on screen brings that part up, finished */
stage.addEventListener('focusin',function(e){if(!pin||!e.target.matches(':focus-visible'))return;var el=e.target.closest('.x-flow-op,.x-flow-end');if(!el)return;
 var i=el===endEl?5:+el.dataset.i;if(i===at.i&&at.u>(i<5?(ops[i].swap?.93:.8):.6))return;goTo(i,i<5?.975:.85,true)});
/* a screen reader or find-in-page must not scroll the pinned stage inside itself */
stage.addEventListener('scroll',function(){stage.scrollTop=0;stage.scrollLeft=0});

mode();
S.progress(sec,progress);
/* once the pinned stage starts to leave, the header needs a solid ground behind it */
function leaving(){var gone=pin&&sec.getBoundingClientRect().bottom<innerHeight-1;if(gone!==sec.hasAttribute('data-bar')){if(gone)sec.dataset.bar='#f8f8f6';else sec.removeAttribute('data-bar')}}
addEventListener('scroll',leaving,{passive:true});addEventListener('load',leaving);
/* laid out once, while the six panels above are standing still */
S.scene(stage,{margin:Math.round(innerHeight*2.9),resize:layout,
 tick:function(t,dt){if(!pin)return;var i=at.i,u=at.u;
  if(i>=0&&i<5){var o=ops[i],a=ramp(u,.62,.08);if(o.swap)a*=1-ramp(u,.805,.03);if(a>0||o.drawn)atoms(o,t,a);
   if(u>=(o.swap?.94:.8)&&!o.hold){o.timer+=dt;if(o.timer>=3)cycle(o)}}
  else if(i===5)web(t,ramp(u,.5,.1),false)},
 draw:function(){if(!pin)finished()}});
S.onFlat(function(){if(pin===!S.flat())return;var was=inside?pin?at.i:cur:mode_index();mode();cur=-2;if(ready){layout();if(was!==null){if(was<0)scrollTo({top:sec.getBoundingClientRect().top+scrollY,behavior:'instant'});else goTo(was,was<5?.975:.85,true)}}});
/* which part is on screen now, to keep the reader there when movement is paused or played */
function mode_index(){var r=sec.getBoundingClientRect(),mid=innerHeight*.5;if(r.top>mid||r.bottom<mid)return null;
 if(pin)return at.i;var found=-1;ops.forEach(function(o,k){if(o.el.getBoundingClientRect().top<mid)found=k});if(endEl.getBoundingClientRect().top<mid)found=5;return found}
var again=function(){if(ready)layout()};
if(d.fonts&&d.fonts.ready)d.fonts.ready.then(again);
addEventListener('load',again);
(mq.addEventListener?mq.addEventListener.bind(mq,'change'):mq.addListener.bind(mq))(again);
})();