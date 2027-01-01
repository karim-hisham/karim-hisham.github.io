/* Web slides, part b: the scenes "threads" (4), s5 to s9. R draws from the data (node writes it into the page, the
   browser draws it again); loops move it. Every picture ends in a finished state, which print and the pause button show. */
(function(){
'use strict';
var X={R:{},loops:{}},R=X.R;
var AIM='<svg class="aim" viewBox="0 0 24 12" aria-hidden="true"><path d="M1 2c4.500 0 6 8 11 8s6.500-8 11-8M1 10c4.500 0 6-8 11-8s6.500 8 11 8"/></svg>';
var TICK='<svg class="tk" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.200 8.400l3.300 3.300 6.300-7"/></svg>';
var r1=function(x){return Math.round(x*10)/10};
var clamp=function(x,a,b){return x<a?a:x>b?b:x};
var ease=function(x){x=clamp(x,0,1);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2};
var out=function(x){x=clamp(x,0,1);return 1-Math.pow(1-x,3)};
var ph=function(t,a,b){return clamp((t-a)/(b-a),0,1)};
var bez=function(a,b,c,d,t){var u=1-t;return u*u*u*a+3*u*u*t*b+3*u*t*t*c+t*t*t*d};
/* a canvas that covers the stage: sharp at the real size of the screen */
function surface(cv,api){var x=cv.getContext('2d');return function(){var w=cv.clientWidth,h=cv.clientHeight;if(!w)return null;
 var dpr=Math.min(2,window.devicePixelRatio||1)*(api.flow()?1:api.scale()),pw=Math.round(w*dpr),phh=Math.round(h*dpr);
 if(cv.width!==pw||cv.height!==phh){cv.width=pw;cv.height=phh}
 x.setTransform(pw/1600,0,0,phh/900,0,0);x.clearRect(0,0,1600,900);return x}}
function glow(color,core){var s=document.createElement('canvas');s.width=s.height=48;var g=s.getContext('2d'),gr=g.createRadialGradient(24,24,0,24,24,24);
 gr.addColorStop(0,core);gr.addColorStop(.2,color);gr.addColorStop(.34,color+'66');gr.addColorStop(1,color+'00');g.fillStyle=gr;g.fillRect(0,0,48,48);return s}
/* points along a run of lines and curves, for lights that travel on a thread */
function sampler(segs){var pts=[],acc=[0],L=0;
 segs.forEach(function(s,k){var n=s.length===2?2:28;for(var i=k?1:0;i<=n;i++){var t=i/n,p=s.length===2?[s[0][0]+(s[1][0]-s[0][0])*t,s[0][1]+(s[1][1]-s[0][1])*t]:[bez(s[0][0],s[1][0],s[2][0],s[3][0],t),bez(s[0][1],s[1][1],s[2][1],s[3][1],t)];
   if(pts.length){L+=Math.hypot(p[0]-pts[pts.length-1][0],p[1]-pts[pts.length-1][1]);acc.push(L)}pts.push(p)}});
 return{L:L,at:function(d){var lo=0,hi=acc.length-1;d=clamp(d,0,L);while(hi-lo>1){var m=(lo+hi)>>1;if(acc[m]<=d)lo=m;else hi=m}
   var f=(d-acc[lo])/((acc[hi]-acc[lo])||1),a=pts[lo],b=pts[hi];return[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]}}}
/* the receipt of a slide: moved inside the slide, and its place is told to the movement between slides */
function receipt(slide,api){var el=slide.querySelector('.trav');if(!el)return null;
 if(el._home===undefined)el._home=[+el.dataset.x,+el.dataset.y],el._point=el.classList.contains('point');
 var home=el._home,r=+el.dataset.rad;
 var o={el:el,home:home,put:function(x,y,turn){el.dataset.x=r1(x);el.dataset.y=r1(y);
   el.style.transform=api.flow()?'':'translate('+r1(x-home[0])+'px,'+r1(y-home[1])+'px)'+(turn?' rotate('+r1(turn)+'deg)':'')}};
 /* once the slide has left the screen, it goes back to where it arrives */
 slide._recHome=function(){o.put(home[0],home[1]);el.classList.toggle('point',el._point);if(el.firstChild)el.firstChild.style.cssText=''};
 if(!slide._watch){slide._watch=new MutationObserver(function(){var c=slide.classList;if(!c.contains('cur')&&!c.contains('prev'))slide._recHome()});
  slide._watch.observe(slide,{attributes:true,attributeFilter:['class']})}
 return o}

/* ==================== 4: five workflows, threads into one ledger ==================== */
var HUB=[1400,532],BY=[284,408,532,656,780],SX=[374,540,706,872,1038];
var WF=[
 {n:'Order to cash',c:'#2f8a70',tint:'#afcdbd',st:[['contract','Signed contract','p'],['van','Delivery',''],['invoice','Sales invoice','a'],['phone','Collection call',''],['receipt','Receipt matched','a']]},
 {n:'Purchase to pay',c:'#b35f3d',tint:'#e6bfa8',st:[['request','Purchase request',''],['stamp','Approval','p'],['box','Goods received',''],['bill','Supplier invoice','a'],['payslips','Payment run','p']]},
 {n:'Cash and treasury',c:'#93701d',tint:'#ead7a6',st:[['bank','Bank statement','a'],['cheque','Cheque',''],['swift','SWIFT transfer',''],['coins','Petty cash',''],['token','Payment release','p']]},
 {n:'Record to report',c:'#37719f',tint:'#adc7e0',st:[['taccount','Journal entry','a'],['match','Reconciliation','a'],['calendar','Month-end close',''],['lock','Period locked','p'],['binder','Audit file','']]},
 {n:'Plan to perform',c:'#6f5fb5',tint:'#c9c3e2',st:[['budget','Budget sheet',''],['payslip','Payroll',''],['forecast','Forecast','a'],['sticky','Variance notes','a'],['board','Board pack','p']]}];
var STRANDS=5,X0=-20,X1=1084;
/* one fine thread: it braids loosely along its band, then runs into the ledger */
function thY(i,j,x){var o=(j-2)*4.6*Math.cos(x/150+j*1.35+i*.7);return BY[i]+o+1.8*Math.sin(x/61+j*2.2+i)}
function thEnd(i,j){var x=1342,y=HUB[1]+(i-2)*19+(j-2)*3;return[x,y]}
function thSegs(i,j){var s=[],p=[],x;for(x=X0;x<=X1;x+=46)p.push([x,thY(i,j,x)]);
 if(p[p.length-1][0]<X1)p.push([X1,thY(i,j,X1)]);
 for(x=0;x<p.length-1;x++){var a=p[x],b=p[x+1],d=(b[0]-a[0])/3,m=function(q){var l=p[Math.max(0,q-1)],r=p[Math.min(p.length-1,q+1)];return(r[1]-l[1])/((r[0]-l[0])||1)};
  s.push([a,[a[0]+d,a[1]+m(x)*d],[b[0]-d,b[1]-m(x+1)*d],b])}
 var q=p[p.length-1],e=thEnd(i,j),k=(i-2)*(i-2);
 s.push([q,[q[0]+120+k*4,q[1]],[e[0]-150,e[1]],e]);s.push([e,[HUB[0],HUB[1]+(i-2)*6]]);
 return s}
var path=function(segs){return segs.map(function(s,k){var o=k?'':'M'+r1(s[0][0])+' '+r1(s[0][1]);return o+(s.length===2?'L'+r1(s[1][0])+' '+r1(s[1][1]):'C'+r1(s[1][0])+' '+r1(s[1][1])+' '+r1(s[2][0])+' '+r1(s[2][1])+' '+r1(s[3][0])+' '+r1(s[3][1]))}).join('')};
R.thBands=function(e){var T=e.T,o='<svg class="th-lines" viewBox="0 0 1600 900" aria-hidden="true">';
 WF.forEach(function(w,i){o+='<g class="g'+i+'" style="stroke:'+w.c+'">';for(var j=0;j<STRANDS;j++)o+='<path class="dr" pathLength="1" style="--d:'+(.05*i+.02*j).toFixed(2)+'s;stroke-width:'+(j===2?2:1.2)+'" d="'+path(thSegs(i,j))+'"/>';o+='</g>'});
 o+='</svg><canvas class="th-fx" aria-hidden="true"></canvas><div class="th-bands">';
 WF.forEach(function(w,i){o+='<section class="th-w w'+i+'" style="--c:'+w.c+';--tint:'+w.tint+';--y:'+BY[i]+'"><h3 class="b" style="--d:'+(.15+.07*i).toFixed(2)+'s">'+w.n+'</h3><ol>';
  w.st.forEach(function(s,k){o+='<li class="b" style="--x:'+SX[k]+';--d:'+(.25+.1*k+.07*i).toFixed(2)+'s"><div><span class="th-tile">'+T.svg(s[0])+(s[2]==='a'?'<i class="th-ai">'+AIM+'</i>':s[2]==='p'?'<i class="th-ok">'+TICK+'</i>':'')+'</span><span class="th-name">'+s[1]+(s[2]?'<span class="vh">, '+(s[2]==='a'?'AI prepares':'your people approve')+'</span>':'')+'</span></div></li>'});
  o+='</ol></section>'});
 return o+'</div>'};
X.loops['b-threads']=function(slide,api){
 var cv=slide.querySelector('.th-fx'),open=surface(cv,api),groups=[].slice.call(slide.querySelectorAll('.th-lines g')),bands=[].slice.call(slide.querySelectorAll('.th-w'));
 var lines=[],sp=WF.map(function(w){return glow(w.c,'#ffffff')}),turn=-2;
 WF.forEach(function(w,i){for(var j=0;j<STRANDS;j++){var s=sampler(thSegs(i,j));lines.push({s:s,i:i,at:((i*.37+j*.61)%1)*s.L,v:74+((i*13+j*29)%40)})}});
 var main=WF.map(function(w,i){return sampler(thSegs(i,2))});
 var set=function(k){if(k===turn)return;turn=k;slide.classList.toggle('turning',k>=0);
  bands.forEach(function(b,i){b.classList.toggle('on',i===k)});groups.forEach(function(g,i){g.classList.toggle('on',i===k)})};
 function paper(x,p,a,alpha){x.save();x.globalAlpha=alpha;x.translate(p[0],p[1]);x.rotate(a);x.fillStyle='#fff';x.strokeStyle='#13253f';x.lineWidth=1.6;
  x.beginPath();x.moveTo(-9,-12);x.lineTo(4,-12);x.lineTo(9,-7);x.lineTo(9,12);x.lineTo(-9,12);x.closePath();x.fill();x.stroke();
  x.beginPath();x.moveTo(-5,-5);x.lineTo(5,-5);x.moveTo(-5,0);x.lineTo(5,0);x.moveTo(-5,5);x.lineTo(1,5);x.stroke();x.restore()}
 function draw(t,still){var x=open();if(!x)return;if(api.flow())return;
  for(var n=0;n<lines.length;n++){var l=lines[n],d=(l.at+l.v*t)%l.s.L,p=l.s.at(d),on=l.i===turn,r=on?19:turn<0?15:12;
   x.globalAlpha=clamp(Math.min(d/60,(l.s.L-d)/90),0,1)*(on||turn<0?1:.55)*(still?1:ph(t,.5,1.6));x.drawImage(sp[l.i],p[0]-r/2,p[1]-r/2,r,r)}
  x.globalAlpha=1;
  /* a little paper on the workflow that has its turn */
  if(!still&&turn>=0){var s=main[turn],k=((t-2.2)%3)/3,from=300,dd=from+(s.L-from-60)*(k*k*(3-2*k)),q=s.at(dd),q2=s.at(dd+8);
   paper(x,q,Math.atan2(q2[1]-q[1],q2[0]-q[0])*.6+Math.sin(t*5)*.08,clamp(Math.min(k/.08,(1-k)/.1),0,1))}}
 return{frame:function(t){set(t<2.2?-1:Math.floor((t-2.2)/3)%5);draw(t,false)},rest:function(){set(-1);draw(2.4,true)}}};

/* ==================== 5: the closing calendar ==================== */
var TR=[['#ead7a6','#86631c','bank'],['#afcdbd','#37725f','invoice'],['#e6bfa8','#a55a3f','bill'],['#e3e7ea','#5f6b7a','box'],['#e4c2c9','#98506a','payslip'],['#adc7e0','#335e8b','board']];
var MC={left:96,top:252,w:1076,lab:236,head:52,lane:58};MC.dw=(MC.w-MC.lab-8)/6;
var STATE={done:'<svg class="mc-ic done" viewBox="0 0 14 14" aria-hidden="true"><circle class="f" cx="7" cy="7" r="7"/><path class="w" d="M3.700 7.300l2.200 2.200 4.400-4.700"/></svg>',
 review:'<svg class="mc-ic review" viewBox="0 0 14 14" aria-hidden="true"><circle class="s" cx="7" cy="7" r="6.100"/><path class="f" d="M7 .9a6.100 6.100 0 0 0 0 12.200z"/></svg>',
 wait:'<svg class="mc-ic wait" viewBox="0 0 14 14" aria-hidden="true"><circle class="s d" cx="7" cy="7" r="6.100"/></svg>'};
var WORD={done:'Done',review:'In review',wait:'Waiting'};
var dayX=function(d){return MC.lab+(d-1)*MC.dw};
R.mcCoin=function(){return[r1(MC.left+dayX(1)+MC.dw/2),MC.top]};
function mcRows(C){var y=MC.head;return C.tracks.map(function(_,t){var used={},n=1;C.plans.month.steps.forEach(function(s){if(s.track===t){used[s.day]=(used[s.day]||0)+1;n=Math.max(n,used[s.day])}});
  var h=n*MC.lane+11,o={y:y,h:h};y+=h;return o})}
R.mcBoard=function(e){var C=e.C,T=e.T,m=C.at('month',4),rows=mcRows(C),o='',h=rows[5].y+rows[5].h;
 o+='<div class="mc-grid" style="--h:'+h+';--dw:'+r1(MC.dw)+'"><div class="mc-today fd" style="--x:'+r1(dayX(4))+';--d:.2s" aria-hidden="true"><b>Day 4, today</b></div><ol class="mc-days" aria-hidden="true">';
 for(var d=1;d<=6;d++)o+='<li style="--x:'+r1(dayX(d))+'">Day '+d+'</li>';o+='</ol>';
 C.tracks.forEach(function(name,t){var used={};
  o+='<section class="mc-trk" style="--y:'+rows[t].y+';--h:'+rows[t].h+';--tint:'+TR[t][0]+';--tone:'+TR[t][1]+'"><h3 class="b" style="--d:'+(.06*t).toFixed(2)+'s">'+T.svg(TR[t][2])+'<span>'+name+'</span></h3><ul>';
  m.steps.filter(function(s){return s.track===t}).forEach(function(s){var k=used[s.day]||0;used[s.day]=k+1;var last=s.short==='Lock period';
   o+='<li class="mc-st '+s.state+' b'+(last?' last':'')+'" data-day="'+s.day+'" style="--x:'+r1(dayX(s.day)+4)+';--k:'+k+';--d:'+(.15+.06*s.day+.02*t).toFixed(2)+'s"><b>'+s.short+'</b><span class="mc-meta">'+STATE.done+STATE.review+STATE.wait+'<span class="vh mc-word">'+WORD[s.state]+'</span><span class="mc-flow"><span>'+WORD[s.state]+'</span>, day '+s.day+'</span>'+(s.ai?'<i>'+AIM+'<span class="vh">AI prepares this task</span></i>':'')+'</span><span class="mc-who">'+s.who+'</span>'
    +(last?'<span class="mc-lock">'+T.svg('lock')+'<em>Period locked</em></span>':'')+'</li>'});
  o+='</ul></section>'});
 return o+'</div>'};
function mcList(e,day,closed){var C=e.C,T=e.T;
 if(closed){var s=C.plans.month.steps.filter(function(q){return q.short==='Lock period'})[0];
  return'<div class="mc-closed">'+T.svg('lock')+'<h3>Period locked</h3><p>Signed off by the '+s.who.toLowerCase()+'</p></div>'}
 var l=C.at('month',day).steps.filter(function(q){return q.state==='review'});
 return'<h3>In review on day '+day+'</h3><ul>'+l.map(function(q){return'<li style="--tone:'+TR[q.track][1]+'"><b>'+q.short+'</b><span>'+q.who+'</span></li>'}).join('')+'</ul>'}
R.mcSide=function(e){var m=e.C.at('month',4);
 return'<ul class="mc-counts" aria-label="Month end tasks">'+[['done',m.done,'done'],['review',m.review,'in review'],['wait',m.wait,'waiting'],['ai',m.ai,'prepared by AI']].map(function(x,i){return'<li class="mc-k-'+x[0]+' b" style="--d:'+(.3+.08*i).toFixed(2)+'s"><strong data-k="'+x[0]+'">'+x[1]+'</strong><span>'+(x[0]==='ai'?AIM:STATE[x[0]])+x[2]+'</span></li>'}).join('')+'</ul><div class="mc-list b" style="--d:.6s">'+mcList(e,4,false)+'</div>'};
X.loops['b-cal']=function(slide,api){
 var env={C:window.CLOSE,T:window.THINGS},q=function(s){return[].slice.call(slide.querySelectorAll(s))};
 var col=slide.querySelector('.mc-today'),flag=col&&col.firstElementChild,blocks=q('.mc-st'),nums=q('.mc-counts strong'),list=slide.querySelector('.mc-list'),c=receipt(slide,api),was='';
 var START=1.3,STEP=1.15;
 function show(day,closed,still){var key=day+':'+closed+':'+still;if(key===was)return;was=key;
  var m=env.C.at('month',closed?7:day);
  blocks.forEach(function(b,i){var st=m.steps.filter(function(s){return s.track===b._t&&s.short===b._n})[0].state;
   b.classList.remove('done','review','wait');b.classList.add(st);b._w.textContent=WORD[st];b._f.textContent=WORD[st]});
  slide.classList.toggle('closed',closed);
  nums.forEach(function(n){var v=String(m[n.getAttribute('data-k')]);if(n.textContent!==v)n.textContent=v});
  if(list)list.innerHTML=mcList(env,day,closed);
  if(flag)flag.textContent=still?'Day 4, today':'Day '+day}
 blocks.forEach(function(b){b._t=[].indexOf.call(slide.querySelectorAll('.mc-trk'),b.closest('.mc-trk'));b._n=b.querySelector('b').textContent;b._w=b.querySelector('.mc-word');b._f=b.querySelector('.mc-flow>span')});
 function place(d){var x=dayX(d);if(col)col.style.setProperty('--x',r1(x));if(c)c.put(MC.left+x+MC.dw/2,MC.top)}
 return{frame:function(t){var k=clamp((t-START)/STEP,0,6),n=Math.min(5,Math.floor(k)),f=k-n;
   /* the column slides on to the next day at the end of each day */
   var pos=1+Math.min(5,n+(n<5?ease((f-.6)/.4):0)),day=Math.min(6,Math.floor(pos+.5));
   place(pos);show(day,k>=6,false)},
  rest:function(){was='';place(4);show(4,false,true)}}};

/* ==================== 6: one receipt updates every report ==================== */
var DD={hub:[760,472],sys:[292,402,512,622,732],fig:[318,450,582]};
var SYS=[['bank','Bank','#ecd6a0','#ead7a6'],['bill','Supplier invoices','#e8b8a0','#e6bfa8'],['invoice','Billing','#aadece','#afcdbd'],['payslip','Payroll','#c8c2e8','#c9c3e2'],['budget','Budget files','#a0c8e8','#adc7e0']];
function ddIn(i,j){var y=DD.sys[i],h=DD.hub,o=(j-1)*5,ey=h[1]+(i-2)*24+(j-1)*7;
 return[[[372,y+o*.6],[500+j*12,y+o*1.6],[530-j*14,ey],[668,ey]],[[668,ey],[h[0],h[1]+(i-2)*8]]]}
function ddOut(i,j){var h=DD.hub,y=DD.fig[i],o=(j-1)*5,sy=h[1]+(i-1)*34+(j-1)*8;
 return[[[h[0],h[1]+(i-1)*10],[846,sy]],[[846,sy],[920+j*8,sy],[914-j*8,y+o],[996,y+o*.5]]]}
R.ddScene=function(e){var D=e.D,T=e.T,k=D.F.k,s=D.story(),o='<svg class="dd-lines" viewBox="0 0 1600 900" aria-hidden="true">',i,j;
 for(i=0;i<5;i++){o+='<g style="stroke:'+SYS[i][2]+'">';for(j=0;j<3;j++)o+='<path class="dr" pathLength="1" style="--d:'+(.15+.05*i)+'s;stroke-width:'+(j===1?2.2:1.1)+'" d="'+path(ddIn(i,j))+'"/>';o+='</g>'}
 o+='<g class="dd-out">';for(i=0;i<3;i++)for(j=0;j<3;j++)o+='<path class="dr" pathLength="1" style="--d:'+(.6+.07*i)+'s;stroke-width:'+(j===1?2.2:1.1)+'" d="'+path(ddOut(i,j))+'"/>';
 o+='</g><g class="dd-plane">';[2,1,0].forEach(function(n){var h=DD.hub,hw=112,hh=40,cy=h[1]-6+(n-1)*38,P=function(u,v){return r1(h[0]+(u-v)*hw)+' '+r1(cy+(u+v-1)*hh)},q='';
   for(j=1;j<4;j++)q+='M'+P(j/4,0)+'L'+P(j/4,1)+'M'+P(0,j/4)+'L'+P(1,j/4);
   o+='<g class="p'+n+' b" style="--d:'+(.35+.12*(2-n)).toFixed(2)+'s"><path class="sh" d="M'+P(0,0)+'L'+P(1,0)+'L'+P(1,1)+'L'+P(0,1)+'Z"/><path class="gr" d="'+q+'"/>';
   [[.125,.375],[.375,.125],[.625,.625],[.875,.375],[.375,.875]].forEach(function(c,i){if((i+n)%2)return;o+='<path class="ce" d="M'+P(c[0]-.125,c[1]-.125)+'L'+P(c[0]+.125,c[1]-.125)+'L'+P(c[0]+.125,c[1]+.125)+'L'+P(c[0]-.125,c[1]+.125)+'Z"/>'});o+='</g>'});
 o+='</g><g class="dd-on"><path class="dr" pathLength="1" style="--d:1s" d="M1146 648V676"/><path class="dr" pathLength="1" style="--d:1.15s" d="M1270 756H1290"/></g></svg><canvas class="dd-fx" aria-hidden="true"></canvas>';
 o+='<h3 class="dd-cap sys b">Your systems</h3><ul class="dd-sys">';
 SYS.forEach(function(x,i){o+='<li class="b" style="--y:'+DD.sys[i]+';--tint:'+x[3]+';--d:'+(.08+.07*i).toFixed(2)+'s"><span class="dd-tile">'+T.svg(x[0])+'</span><span>'+x[1]+'</span></li>'});
 o+='</ul><p class="dd-model b" style="--d:.5s">One data model</p><h3 class="dd-cap rep b" style="--d:.6s">Reports in your brand</h3><dl class="dd-figs">';
 [['Cash',k(s.cash[0]),k(s.cash[1]),1],['Receivables',k(s.total[0]),k(s.total[1]),0],['Days to collect',s.dso[0].toFixed(1),s.dso[1].toFixed(1),0]].forEach(function(x,i){
  o+='<div class="b" style="--y:'+DD.fig[i]+';--d:'+(.7+.1*i).toFixed(2)+'s"><dt><b>'+x[0]+'</b><span>'+x[1]+' to</span></dt><dd><span class="dd-roll"><span><b aria-hidden="true">'+x[1]+'</b><b>'+x[2]+'</b></span></span><svg class="dd-dir" viewBox="0 0 16 16" aria-hidden="true"><path d="'+(x[3]?'M8 13V3M3.500 7.500 8 3l4.500 4.500':'M8 3v10M3.500 8.500 8 13l4.500-4.500')+'"/></svg></dd></div>'});
 o+='</dl><div class="dd-ai b" style="--d:1.1s"><h3>'+AIM+'AI insight</h3><p>Cash is higher and customers pay a little sooner.</p></div>'
  +'<div class="dd-you b" style="--d:1.25s"><h3>Your decision</h3><p><span class="dd-tick">'+TICK+'</span>The forecast is updated</p></div>'
  +'<div class="dd-receipt" aria-hidden="true"><span>'+T.svg('receipt')+'</span><b>'+k(s.amt)+'</b></div>';
 return o};
X.loops['b-data']=function(slide,api){
 var cv=slide.querySelector('.dd-fx'),open=surface(cv,api),rc=slide.querySelector('.dd-receipt');
 var ins=[],outs=[],sp=SYS.map(function(s){return glow(s[2],'#ffffff')}),white=glow('#dff1ec','#ffffff'),i,j,was='';
 for(i=0;i<5;i++)for(j=0;j<3;j++){var s=sampler(ddIn(i,j));ins.push({s:s,i:i,at:((i*.41+j*.33)%1)*s.L,v:52+((i*11+j*17)%28)})}
 for(i=0;i<3;i++)outs.push(sampler(ddOut(i,1)));
 var bankPath=sampler([[[186,DD.sys[0]],[372,DD.sys[0]]]].concat(ddIn(0,1)));
 var CYCLE=9.4;
 function state(cls){var key=cls.join(' ');if(key===was)return;was=key;['arrived','said','decided','dd-back'].forEach(function(n){slide.classList.toggle(n,cls.indexOf(n)>=0)})}
 function draw(t,k,still){var x=open();if(!x||api.flow())return;
  for(var n=0;n<ins.length;n+=1){var l=ins[n],d=(l.at+l.v*t)%l.s.L,p=l.s.at(d);x.globalAlpha=clamp(Math.min(d/40,(l.s.L-d)/60),0,1)*.8*(still?1:ph(t,.6,1.6));x.drawImage(sp[l.i],p[0]-7,p[1]-7,14,14)}
  /* the change runs on from the data model to the three figures */
  if(!still)for(n=0;n<3;n++)for(var m=0;m<3;m++){var u=ph(k,2.9+m*.22+n*.08,3.75+m*.22+n*.08);if(u<=0||u>=1)continue;var q=outs[n].at(ease(u)*outs[n].L),r=26-m*5;x.globalAlpha=1-m*.25;x.drawImage(white,q[0]-r/2,q[1]-r/2,r,r)}
  x.globalAlpha=1}
 return{frame:function(t){var k=t%CYCLE;
   var s=[];if(k>=3.3&&k<8.7)s.push('arrived');if(k>=4.3&&k<8.7)s.push('said');if(k>=5.3&&k<8.7)s.push('decided');if(k>=8.7||(t>CYCLE&&k<1))s.push('dd-back');state(s);
   if(rc){var u=ph(k,.9,2.8),on=k>.5&&k<2.8,p=bankPath.at(ease(u)*(bankPath.L-46));
    rc.style.opacity=on?r1(Math.min(ph(k,.5,.9),1-ph(k,2.5,2.8))*100)/100:0;
    rc.style.transform='translate('+r1(p[0])+'px,'+r1(p[1])+'px) scale('+(1-.45*ph(k,2.3,2.8)).toFixed(3)+')'}
   draw(t,k,false)},
  rest:function(){state(['arrived','said','decided']);if(rc){rc.style.opacity=0}draw(2.4,0,true)}}};

/* ==================== 7: the wall of reports ==================== */
var BRANDS=['#1f4e79','#1f7a70','#8a2f45'];
X.loops['b-wall']=function(slide,api){
 var wall=slide.querySelector('.nr-wall'),sw=[].slice.call(slide.querySelectorAll('.nr-sw i')),was=-2;
 function colour(i){var mine=window.BRAND&&BRAND.get().color;if(mine)i=-1;if(i===was)return;was=i;
  if(i<0)slide.style.removeProperty('--brand');else slide.style.setProperty('--brand',BRANDS[i]);
  sw.forEach(function(s,k){s.classList.toggle('on',k===i)})}
 function cam(a,dx,dy){if(wall)wall.style.transform=api.flow()?'':'perspective(2300px) translate3d('+r1(dx)+'px,'+r1(dy)+'px,0) rotateY('+a.toFixed(2)+'deg) rotateX(2.500deg)'}
 return{frame:function(t){colour(Math.floor(t/4)%3);
   /* after the arrival the camera walks slowly along the wall */
   var k=(1-Math.cos(Math.max(0,t-1)*Math.PI*2/26))/2;cam(-11+8*k,-18*k,-8*k)},
  rest:function(){was=-2;colour(0);cam(-9,-6,-3)}}};

/* ==================== 8: working capital ==================== */
var WC={left:96,w:1076};
var wcAt=function(w,days){return WC.left+days/(w.dso+w.dio)*WC.w};
R.wcCoin=function(e){var w=e.D.wc();return[Math.round((wcAt(w,w.dpo)+wcAt(w,w.dso+w.dio))/2),500]};
R.wcScene=function(e){var D=e.D,T=e.T,k=D.F.k,w=D.wc(),all=w.dso+w.dio,p=function(x){return(x/all*100).toFixed(2)+'%'},d=function(x){return x.toFixed(1)};
 var bar=function(cls,from,len,delay,thing,tint,label,amt){return'<div class="wc-seg '+cls+'" style="--l:'+p(from)+';--w:'+p(len)+';--tint:'+tint+'"><h3 class="b" style="--d:'+delay+'s">'+label+'</h3><div class="wc-bar gx" style="--d:'+delay+'s"></div><p class="wc-val b" style="--d:'+(delay+.25)+'s"><span class="wc-tile">'+T.svg(thing)+'</span><span><b>'+d(len)+'</b> days</span></p><p class="wc-amt b" style="--d:'+(delay+.35)+'s">'+amt+'</p></div>'};
 var o='<div class="wc-axis" aria-hidden="true">'+[[0,'Stock arrives'],[w.dio,'Sale'],[w.dpo,'Supplier paid'],[all,'Customer pays']].map(function(q,i){return'<span class="m'+i+' b" style="left:'+p(q[0])+';--d:'+(.05+.08*i)+'s">'+q[1]+'</span><u class="m'+i+' fd" style="left:'+p(q[0])+';--d:'+(.2+.08*i)+'s"></u>'}).join('')+'</div>';
 o+='<div class="wc-row one">'+bar('stock',0,w.dio,.15,'box','#ead7a6','Stock stays','Stock '+k(w.stock))+bar('collect',w.dio,w.dso,.3,'invoice','#adc7e0','Customers pay after','Customers owe '+k(w.ar))+'</div>';
 o+='<div class="wc-row two">'+bar('pay',0,w.dpo,.6,'bill','#afcdbd','Suppliers are paid after','You owe suppliers '+k(w.ap))+'</div>';
 o+='<div class="wc-gap" style="--l:'+p(w.dpo)+';--w:'+p(w.ccc)+'"><div class="wc-bar gx" style="--d:.9s" aria-hidden="true"></div><p class="wc-big b" style="--d:1.05s"><strong>'+d(w.ccc)+'</strong> <span>days</span></p></div>';
 o+='<div class="wc-say b" style="--d:1.15s"><h3>The gap is the cash you fund</h3><p>Cash in between <b>'+k(w.net)+'</b></p><p class="wc-sum">'+d(w.dso)+' + '+d(w.dio)+' − '+d(w.dpo)+' = '+d(w.ccc)+' days</p></div>';
 return o};
R.wcCard=function(e){var D=e.D,k=D.F.k,w=D.wc(11),x=D.wcCase({dso:w.dso-10,dpo:w.dpo+2});
 return'<p class="lead">Collect 10 days earlier and pay suppliers 2 days later:</p><p class="big"><strong>'+k(x.released)+'</strong><span>of cash released</span></p><div class="wc-split" aria-hidden="true"><i class="gx" style="flex:'+x.fromAr+';--d:1.5s"></i><i class="gx" style="flex:'+x.fromAp+';--d:1.65s"></i></div><dl><div><dt>From collecting sooner</dt><dd>'+k(x.fromAr)+'</dd></div><div><dt>From paying suppliers later</dt><dd>'+k(x.fromAp)+'</dd></div></dl>'};

/* ==================== 9: thirteen weeks of cash ==================== */
var CF={left:96,top:172,w:1424,h:506,ml:82,mr:24,mt:20,mb:50,max:2e6,r:40};
function cfGeo(fl){var g=fl?{w:350,h:400,ml:48,mr:12,mt:18,mb:46,max:2e6,r:12}:CF;
 g.X=function(i){return g.ml+i*(g.w-g.ml-g.mr)/13};g.Y=function(v){return g.mt+(g.max-v)/g.max*(g.h-g.mt-g.mb)};return g}
var pts=function(g,c){return[c.open].concat(c.close).map(function(v,i){return[g.X(i),g.Y(v)]})};
var lineD=function(p){return'M'+p.map(function(q){return r1(q[0])+' '+r1(q[1])}).join('L')};
R.cfCoin=function(e){var g=cfGeo(false),L=e.D.cash({late:14});return[r1(CF.left+g.X(0)),r1(CF.top+g.Y(L.open)-CF.r)]};
R.cfChart=function(e){var D=e.D,k=D.F.k,fl=e.flow,g=cfGeo(fl),X=g.X,Y=g.Y,P=D.cash(),L=D.cash({late:14}),M=D.cash({late:14,hold:7}),fs=fl?16:20,w=g.w,h=g.h;
 var o='<svg class="cf-chart" viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" role="img" aria-label="Cash at the end of each of 13 weeks. Plan lowest '+k(P.low)+'. Customers 14 days late lowest '+k(L.low)+' in week '+L.lowWeek+', below the minimum of '+k(P.floor)+'. Supplier payments moved one week, lowest '+k(M.low)+'.">';
 o+='<rect class="cf-under fd" style="--d:.5s" x="'+g.ml+'" y="'+r1(Y(P.floor))+'" width="'+(w-g.ml-g.mr)+'" height="'+r1(Y(0)-Y(P.floor))+'"/>';
 [0,5e5,1e6,15e5,2e6].forEach(function(v){o+='<path class="gl" d="M'+g.ml+' '+r1(Y(v))+'H'+(w-g.mr)+'"/><text class="ax" x="'+(g.ml-10)+'" y="'+r1(Y(v)+fs*.34)+'" text-anchor="end">'+k(v,0)+'</text>'});
 for(var i=0;i<=13;i++)if(!fl||i===0||(i%2===1&&i>1))o+='<text class="ax" x="'+r1(X(i))+'" y="'+(h-g.mb+fs+8)+'" text-anchor="middle">'+(i===0?'Now':i)+'</text>';
 o+='<text class="ax" x="'+(w-g.mr)+'" y="'+(h-2)+'" text-anchor="end">Week</text>';
 o+='<path class="floor fd" style="--d:.3s" d="M'+g.ml+' '+r1(Y(P.floor))+'H'+(w-g.mr)+'"/>';
 o+='<path class="ln cf-p" pathLength="1" d="'+lineD(pts(g,P))+'"/><path class="ln cf-l" pathLength="1" d="'+lineD(pts(g,L))+'"/><path class="ln cf-h" d="'+lineD(pts(g,M))+'"/>';
 var pt=function(c,v,cls){return'<circle class="pt '+cls+'" cx="'+r1(X(c.lowWeek))+'" cy="'+r1(Y(v))+'" r="'+(fl?5:7)+'"/>'};
 o+=pt(P,P.low,'cf-p')+pt(L,L.low,'cf-l')+pt(M,M.low,'cf-h');
 var tx=function(cls,x,y,t,an){return'<text class="dl '+cls+'" x="'+r1(x)+'" y="'+r1(y)+'" text-anchor="'+(an||'middle')+'">'+t+'</text>'};
 o+=tx('cf-l big cf-low',X(L.lowWeek)+(fl?8:0),Y(L.low)+(fl?22:42),k(L.low)+' in week '+L.lowWeek,fl?'start':'middle');
 if(!fl){o+=tx('cf-h cf-mlow',X(M.lowWeek),Y(M.low)-16,k(M.low));
  o+=tx('cf-p cf-pname',X(13),Y(P.close[12])-34,'Plan','end');
  o+=tx('cf-h cf-hname',X(10),Y(1505000),'Supplier payments')+tx('cf-h cf-hname',X(10),Y(1505000)+27,'moved one week');
  o+=tx('cf-l cf-lname',X(8)+6,Y(L.close[7])+44,'Customers 14 days late');
  o+='<g class="cf-safe fd" style="--d:.7s" transform="translate('+r1(w-g.mr-52)+' '+r1(Y(P.floor)-47)+')">'+e.T.svg('safe').replace('<svg ','<svg x="0" y="0" width="50" height="50" ')+'</g>';
  o+=tx('floor-t',w-g.mr,Y(P.floor)+28,'Minimum '+k(P.floor),'end')}
 return o+'</svg>'};
X.loops['b-cash']=function(slide,api){
 var D=window.DATA,c=receipt(slide,api),q=function(s){return slide.querySelector(s)};
 var plan=q('.ln.cf-p'),late=q('.ln.cf-l'),hold=q('.ln.cf-h');
 var P=D.cash(),L=D.cash({late:14}),M=D.cash({late:14,hold:7}),g=cfGeo(api.flow()),a=pts(g,L),b=pts(g,M);
 var len=[0];for(var i=1;i<a.length;i++)len.push(len[i-1]+Math.hypot(a[i][0]-a[i-1][0],a[i][1]-a[i-1][1]));
 var total=len[len.length-1],low=len[L.lowWeek];
 var on=function(sel,v){[].forEach.call(slide.querySelectorAll(sel),function(e){e.style.opacity=v})};
 var at=function(d){var i=1;while(i<len.length-1&&len[i]<d)i++;var f=(d-len[i-1])/(len[i]-len[i-1]||1);return[a[i-1][0]+(a[i][0]-a[i-1][0])*f,a[i-1][1]+(a[i][1]-a[i-1][1])*f]};
 var dash=function(p,v){if(!p)return;p.style.strokeDasharray=v>=1?'none':'1 1';p.style.strokeDashoffset=v>=1?0:(1-v).toFixed(4);p.style.opacity=v<=0?0:1};
 function draw(t){
  dash(plan,ease(ph(t,.2,1.6)));on('.pt.cf-p,.dl.cf-p',ph(t,1.4,1.8));
  /* the receipt moves along the late payments and becomes the point of the low week */
  var u=ph(t,1,3.2),roll=low*(u<.7?u/.7*.72:.72+.28*out((u-.7)/.3)),rest=ph(t,3.4,4.6),head=roll+(total-low)*ease(rest);
  dash(late,t<1?0:head/total);on('.dl.cf-lname',ph(t,4.1,4.6));on('.pt.cf-l,.dl.cf-low',ph(t,3,3.4));
  if(c&&!api.flow()){var p=at(roll),gone=ph(t,3,3.4);c.put(CF.left+p[0],CF.top+p[1]-CF.r*(1-gone),9*Math.sin(roll/46)*(1-u));c.el.firstChild.style.opacity=1-gone;c.el.firstChild.style.transform=gone?'scale('+(1-.6*gone).toFixed(3)+')':'';c.el.classList.toggle('point',gone>=1)}
  /* moving the supplier payments lifts the line */
  var v=ease(ph(t,4.9,6.3));
  if(hold){hold.setAttribute('d',lineD(a.map(function(s,i){return[s[0],s[1]+(b[i][1]-s[1])*v]})));hold.style.opacity=ph(t,4.9,5.2)}
  var h=q('.pt.cf-h');if(h){h.setAttribute('cy',r1(a[M.lowWeek][1]+(b[M.lowWeek][1]-a[M.lowWeek][1])*v));h.style.opacity=ph(t,4.9,5.2)}
  on('.dl.cf-mlow,.dl.cf-hname',ph(t,6.1,6.6))}
 return{frame:draw,rest:function(){draw(60)}}};

if(typeof module!=='undefined'&&module.exports)module.exports=X;else(window.SCENES=window.SCENES||[]).push(X);
})();
