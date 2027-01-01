/* Chapter 6: strategy, expansion and IPO.
   First the calculations, as pure functions (exported for node). Then the four tools and the open print.
   All amounts inside the calculations are in thousands. */
(function(){
'use strict';

/* ======== calculations ======== */
var M={};
/* today, from the profit and loss of the data file */
M.start=function(D){var p=D.pl('actual',0,11),dep=p.cost[D.COST.indexOf('Depreciation')];
 return{rev:p.revenue/1000,margin:p.margin,opex:p.opex/1000,result:p.result/1000,dep:dep/1000,room:(D.cash().low-D.FLOOR)/1000}};
/* three cases: best and worst follow the base (points added to growth, margin and the increase in other costs) */
M.CASES={best:{g:6,m:1.5,c:1},base:{g:0,m:0,c:0},worst:{g:-11,m:-1.5,c:-2}};
M.plan=function(s,a){var o={years:[2026,2027,2028,2029]};
 Object.keys(M.CASES).forEach(function(k){var d=M.CASES[k],g=(a.g+d.g)/100,m=a.m+d.m/100,c=(a.c+d.c)/100,rev=[s.rev],res=[s.result];
  for(var y=1;y<=3;y++){var r=s.rev*Math.pow(1+g,y);rev.push(r);res.push(M.nz(r*m-s.opex*Math.pow(1+c,y)))}
  o[k]={rev:rev,res:res}});return o};
M.nz=function(x){return Math.abs(x)<.05?0:x};
/* a loss gives no value by the multiple method */
M.value=function(result,mult){return result>0?result*mult:0};
/* market entry: set-up cost, cost per person a month, office and systems a month */
M.MARKET={uae:{setup:95,person:13,office:9},ksa:{setup:120,person:12,office:8},uk:{setup:85,person:14.5,office:10}};
M.DIRECT=.35;M.RAMP=3;M.LAG=2;M.MONTHS=24;
M.market=function(key,people,first,sales){var c=M.MARKET[key],cum=[],res=[],sold=[],total=0,low=0,lowMonth=0,turn=0,year2=0,t;
 for(t=1;t<=M.MONTHS;t++){var ramp=t<=first?0:Math.min(1,(t-first)/M.RAMP),v=people*sales*ramp,direct=v*M.DIRECT,costs=people*c.person+c.office;sold.push(v);
  var cash=(t>M.LAG?sold[t-1-M.LAG]:0)-costs-direct-(t===1?c.setup:0);total=M.nz(total+cash);cum.push(total);
  var r=M.nz(v-direct-costs);res.push(r);
  if(total<low-1e-9){low=total;lowMonth=t}
  if(!turn&&r>0)turn=t;
  if(t>12)year2+=r}
 return{cum:cum,res:res,sales:sold,need:M.nz(-low),lowMonth:lowMonth,turn:turn,year2:M.nz(year2)}};
/* one payment a year that repays the loan with interest */
M.annuity=function(amount,ratePct,years){var r=ratePct/100;return r?amount*r/(1-Math.pow(1+r,-years)):amount/years};
M.LIMIT=1.25;
M.funding=function(s,a){var pay=M.annuity(a.amount,a.rate,a.years),before=M.value(s.result,a.mult),sold=a.amount/(before+a.amount);
 return{pay:pay,cover:(s.result+s.dep)/pay,before:before,sold:sold,kept:1-sold}};
/* what each stock market asks for, read out of the sentences of rules.js */
M.SET='Set in the market’s rules';
M.MARKETS={adx:{name:'ADX',c:'uae'},dfm:{name:'DFM',c:'uae'},main:{name:'Saudi Main Market',c:'ksa'},nomu:{name:'Nomu',c:'ksa'},lse:{name:'LSE Main Market',c:'uk'},aim:{name:'AIM',c:'uk'}};
M.facts=function(R){var L=R.topic('list'),A=R.topic('after'),get=function(re,s,f){var m=re.exec(s);return m?f(m):M.SET};
 var years=/(\w+) years of audited accounts/,quarter=/Quarterly accounts in (\w+ (?:days|months))/,annual=/annual accounts in (\w+ (?:days|months))/i;
 var y=function(m){return m[1]+' years'},q=function(m){return'Quarterly, in '+m[1]},an=function(m){return'In '+m[1]};
 var uae={years:get(years,L.uae.text,y),share:get(/(\d+%) of shares in public hands for the (first category)/,L.uae.text,function(m){return m[1]+', '+m[2]}),regular:get(quarter,A.uae.text,q),annual:get(annual,A.uae.text,an)};
 var none={years:M.SET,share:M.SET,regular:M.SET,annual:M.SET};
 return{adx:uae,dfm:uae,
  main:{years:get(years,L.ksa.text,y),share:get(/(\d+%) in public hands/,L.ksa.text,function(m){return m[1]}),regular:get(quarter,A.ksa.text,q),annual:get(annual,A.ksa.text,an)},
  nomu:{years:get(/or (one year) of accounts on Nomu/i,L.ksa.text,function(m){return m[1].charAt(0).toUpperCase()+m[1].slice(1)+' of accounts'}),share:M.SET,regular:get(/(Half-yearly) on Nomu/,A.ksa.text,function(m){return m[1]+', after listing'}),annual:M.SET},
  lse:{years:M.SET,share:get(/(\d+%) in public hands/,L.uk.text,function(m){return m[1]}),regular:get(/Half-year accounts in (\w+ months)/,A.uk.text,function(m){return'Half-yearly, in '+m[1]}),annual:get(annual,A.uk.text,an),value:get(/(£\d+ million) market value/,L.uk.text,function(m){return m[1]})},
  aim:{years:none.years,share:none.share,regular:none.regular,annual:none.annual,value:get(/AIM sets (no minimum) value/,L.uk.text,function(m){return'No minimum'})}}};
if(typeof module!=='undefined'&&module.exports){module.exports=M;return}

/* ======== the page ======== */
var S=window.SITE,D=window.DATA,R=window.RULES,MAPS=window.MAPS;
var root=document.querySelector('.x-brain');if(!root||!S||!D)return;
var $=function(s,e){return(e||root).querySelector(s)},$$=function(s,e){return[].slice.call((e||root).querySelectorAll(s))};
var out=function(k,v){$$('[data-o="'+k+'"]').forEach(function(e){if(e.textContent!==v)e.textContent=v})};
var START=M.start(D),FACTS=R?M.facts(R):null;
var today=Math.round(START.margin*1000)/10;
var st={tab:'plan',g:8,m:START.margin,c:5,mult:6,country:'uae',n:5,first:4,sales:28,amount:1500,from:null,rate:7,years:5,x:'adx'};
var k1=function(v){return D.F.k(M.nz(v)*1000)},pc=function(v,p){return D.F.p(v,p)};
var num=function(v){return(v<0?'−':'')+String(Math.round(Math.abs(v)*100)/100)};

/* ---- sliders ---- */
var sliders=[];
function slider(id,get,set,show,say){var el=document.getElementById('x-brain-'+id),o=$('output[for="x-brain-'+id+'"]'),x={el:el,paint:function(){var v=get();if(document.activeElement!==el||Math.abs(+el.value-v)>+el.step)el.value=v;
   el.style.setProperty('--p',((+el.value-el.min)/(el.max-el.min)*100).toFixed(2)+'%');o.innerHTML=show(v);el.setAttribute('aria-valuetext',say(v))}};
 el.addEventListener('input',function(){set(+el.value);render()});sliders.push(x);return x}
var word=function(v,one,many){return v+' <small>'+(v===1?one:many)+'</small>'};
var isToday=function(){return Math.abs(st.m-START.margin)<1e-9};
slider('g',function(){return st.g},function(v){st.g=v},function(v){return num(v)+'%'},function(v){return v+' per cent a year'});
slider('m',function(){return isToday()?today:Math.round(st.m*1000)/10},function(v){st.m=Math.abs(v-today)<.001?START.margin:v/100},function(v){return v.toFixed(1)+'%'+(isToday()?' <small>as today</small>':'')},function(v){return v.toFixed(1)+' per cent'+(isToday()?', as today':'')});
slider('c',function(){return st.c},function(v){st.c=v},function(v){return num(v)+'%'},function(v){return v+' per cent a year'});
['mult','mult2'].forEach(function(id){slider(id,function(){return st.mult},function(v){st.mult=v},function(v){return num(v)+'×'},function(v){return v+' times the result'})});
slider('n',function(){return st.n},function(v){st.n=v},function(v){return word(v,'person','people')},function(v){return v+' people'});
slider('f',function(){return st.first},function(v){st.first=v},function(v){return word(v,'month','months')},function(v){return v+(v===1?' month':' months')});
slider('s',function(){return st.sales},function(v){st.sales=v},function(v){return k1(v)},function(v){return v+' thousand a month'});
slider('a',function(){return st.amount},function(v){st.amount=v;st.from=null},function(){return k1(st.amount)},function(){return k1(st.amount)+' thousand'});
slider('r',function(){return st.rate},function(v){st.rate=v},function(v){return num(v)+'%'},function(v){return v+' per cent a year'});
slider('y',function(){return st.years},function(v){st.years=v},function(v){return word(v,'year','years')},function(v){return v+' years'});

/* ---- charts: drawn at their real size, so that type stays 14px ---- */
var n1=function(v){return Math.round(v*10)/10};
function txt(x,y,s,a){return'<text x="'+n1(x)+'" y="'+n1(y)+'" '+(a||'')+'>'+s+'</text>'}
function seg(x1,y1,x2,y2,a){return'<line x1="'+n1(x1)+'" y1="'+n1(y1)+'" x2="'+n1(x2)+'" y2="'+n1(y2)+'" '+a+'/>'}
function dot(x,y,r,a){return'<circle cx="'+n1(x)+'" cy="'+n1(y)+'" r="'+r+'" '+a+'/>'}
function line(p){return'M'+p.map(function(q){return n1(q[0])+' '+n1(q[1])}).join('L')}
function ticks(lo,hi,n){var span=hi-lo||1,raw=span/n,mag=Math.pow(10,Math.floor(Math.log(raw)/Math.LN10)),step=[1,2,2.5,5,10].map(function(m){return m*mag}).filter(function(s){return s>=raw})[0];
 var a=Math.floor(lo/step)*step,b=Math.ceil(hi/step)*step,o=[],v;for(v=a;v<=b+step/2;v+=step)o.push(Math.abs(v)<1e-6?0:v);return o}
var short=function(v){var s=Math.abs(v).toLocaleString('en-US',{maximumFractionDigits:0});return v<0?'('+s+')':s};
function chart(id){var el=document.getElementById(id),c={el:el,i:-1,xs:[],tip:null,mark:null,draw:null};
 var set=function(i){if(!c.xs.length)return;i=S.clamp(i,0,c.xs.length-1);c.i=i;var m=$('.mark',el);if(m)m.innerHTML=c.mark(i);var r=el.getBoundingClientRect();S.tip(c.tip(i),r.left+c.xs[i],r.top+c.top(i))};
 var clear=function(){c.i=-1;var m=$('.mark',el);if(m)m.innerHTML='';S.tip()};
 var near=function(e){var x=e.clientX-el.getBoundingClientRect().left,best=0;c.xs.forEach(function(v,i){if(Math.abs(v-x)<Math.abs(c.xs[best]-x))best=i});set(best)};
 el.addEventListener('pointermove',near);el.addEventListener('pointerdown',near);el.addEventListener('pointerleave',function(e){if(e.pointerType!=='touch')clear()});
 el.addEventListener('focus',function(){if(c.i<0&&el.matches(':focus-visible'))set(c.xs.length-1)});el.addEventListener('blur',clear);
 el.addEventListener('keydown',function(e){var d={ArrowLeft:-1,ArrowRight:1,Home:-99,End:99}[e.key];if(e.key==='Escape')return clear();if(!d)return;e.preventDefault();set((c.i<0?(d>0?-1:c.xs.length):c.i)+d)});
 addEventListener('scroll',function(){if(c.i>=0)clear()},{passive:true});
 c.paint=function(){var W=el.clientWidth,H=el.clientHeight;if(!W||!H)return;el.innerHTML='<svg viewBox="0 0 '+W+' '+H+'" aria-hidden="true">'+c.draw(W,H)+'<g class="mark"></g></svg>';if(c.i>=0){var m=$('.mark',el);m.innerHTML=c.mark(c.i)}};
 var lw=0;new ResizeObserver(function(){if(el.clientWidth!==lw){lw=el.clientWidth;c.paint()}}).observe(el);
 return c}

var chPlan=chart('x-brain-ch-plan'),chMarket=chart('x-brain-ch-market'),plan,mkt;
var CASE=[['best','Best','#2f7d66'],['base','Base','#13253f'],['worst','Worst','#b8523a']];
chPlan.draw=function(W,H){var narrow=W<420,L=50,Rm=narrow?84:116,T=22,B=24,all=[0];CASE.forEach(function(c){all=all.concat(plan[c[0]].res)});
 var tk=ticks(Math.min.apply(0,all),Math.max.apply(0,all),4),lo=tk[0],hi=tk[tk.length-1];
 var X=function(i){return L+(W-L-Rm)*i/3},Y=function(v){return T+(H-T-B)*(hi-v)/(hi-lo)},o='';
 tk.forEach(function(v){o+=seg(L-6,Y(v),W-Rm,Y(v),'stroke="'+(v===0?'#13253f':'#d6dbdf')+'" stroke-width="1"')+txt(L-12,Y(v)+5,short(v),'text-anchor="end"')});
 plan.years.forEach(function(y,i){o+=txt(X(i),H-4,y,'text-anchor="'+(i?'middle':'start')+'"')});
 var pts=function(k){return plan[k].res.map(function(v,i){return[X(i),Y(v)]})};
 o+='<path class="late" d="'+line(pts('best'))+'L'+line(pts('worst').reverse()).slice(1)+'Z" fill="#13253f" fill-opacity=".08"/>';
 CASE.forEach(function(c){o+='<path class="ln" pathLength="1" d="'+line(pts(c[0]))+'" fill="none" stroke="'+c[2]+'" stroke-width="'+(c[0]==='base'?3:2.2)+'" stroke-linejoin="round"/>'});
 /* direct labels at the ends, kept apart */
 var lab=CASE.map(function(c){return{c:c,y:Y(plan[c[0]].res[3])}});lab.forEach(function(l){l.ty=l.y});
 for(var i=1;i<3;i++)lab[i].ty=Math.max(lab[i].ty,lab[i-1].ty+18);
 var over=lab[2].ty-(H-B);if(over>0){lab[2].ty-=over;for(i=1;i>=0;i--)lab[i].ty=Math.min(lab[i].ty,lab[i+1].ty-18)}
 o+='<g class="late">';lab.forEach(function(l){o+=dot(X(3),l.y,4,'fill="'+l.c[2]+'"')+txt(X(3)+12,l.ty+5,(narrow?'':l.c[1]+' ')+'<tspan class="v" style="font-weight:700;fill:'+l.c[2]+'">'+k1(plan[l.c[0]].res[3])+'</tspan>')});o+='</g>';
 o+=dot(X(0),Y(plan.base.res[0]),5,'fill="#fff" stroke="#13253f" stroke-width="2.5"');
 /* the label stands on two lines above the first point, clear of the steepest line */
 var y0=Y(plan.base.res[0]),up=Math.max(0,(y0-Y(plan.best.res[1]))/(X(1)-X(0))*56),ly=Math.max(T+14,y0-Math.max(13,up+7));
 o+=txt(X(0)+2,ly-15,'Actual','class="k halo"')+txt(X(0)+2,ly,k1(plan.base.res[0]),'class="k halo"');
 chPlan.xs=[0,1,2,3].map(X);chPlan.top=function(i){return Y(Math.max(plan.best.res[i],plan.base.res[i]))-6};
 chPlan.mark=function(i){var s=seg(X(i),T,X(i),H-B,'stroke="#13253f" stroke-width="1" stroke-dasharray="3 3"');(i?CASE:[CASE[1]]).forEach(function(c){s+=dot(X(i),Y(plan[c[0]].res[i]),5,'fill="'+c[2]+'" stroke="#fff" stroke-width="2"')});return s};
 return o};
chPlan.tip=function(i){var y=plan.years[i];return i?'<b>'+y+'</b>Best '+k1(plan.best.res[i])+'<br>Base '+k1(plan.base.res[i])+'<br>Worst '+k1(plan.worst.res[i])+'<br>Revenue, base '+k1(plan.base.rev[i]):'<b>2026 actual</b>Result '+k1(plan.base.res[0])+'<br>Revenue '+k1(plan.base.rev[0])};
chMarket.draw=function(W,H){var L=58,Rm=12,T=24,B=24,m=mkt;
 var mn=Math.min(0,Math.min.apply(0,m.cum)),mx=Math.max(0,Math.max.apply(0,m.cum)),tk=ticks(mn-(mx-mn)*.14,mx,4),lo=tk[0],hi=tk[tk.length-1];
 var X=function(i){return L+(W-L-Rm)*i/23},Y=function(v){return T+(H-T-B)*(hi-v)/(hi-lo)},o='';
 tk.forEach(function(v){o+=seg(L-6,Y(v),W-Rm,Y(v),'stroke="'+(v===0?'#13253f':'#d6dbdf')+'" stroke-width="'+(v===0?1.5:1)+'"')+txt(L-12,Y(v)+5,short(v),'text-anchor="end"')});
 [1,6,12,18,24].forEach(function(t){o+=txt(X(t-1),H-4,(t===1?'Month ':'')+t,'text-anchor="'+(t===1?'start':t===24?'end':'middle')+'"')});
 var pts=m.cum.map(function(v,i){return[X(i),Y(v)]}),area=line(pts)+'L'+n1(X(23))+' '+n1(Y(0))+'L'+n1(X(0))+' '+n1(Y(0))+'Z',z=Y(0);
 o+='<clipPath id="x-brain-below"><rect x="0" y="'+n1(z)+'" width="'+W+'" height="'+n1(Math.max(0,H-z))+'"/></clipPath><clipPath id="x-brain-above"><rect x="0" y="0" width="'+W+'" height="'+n1(z)+'"/></clipPath>';
 o+='<g class="late"><path d="'+area+'" fill="#b8523a" fill-opacity=".14" clip-path="url(#x-brain-below)"/><path d="'+area+'" fill="#2f7d66" fill-opacity=".16" clip-path="url(#x-brain-above)"/></g>';
 o+='<path class="ln" pathLength="1" d="'+line(pts)+'" fill="none" stroke="#13253f" stroke-width="2.5" stroke-linejoin="round"/>';
 o+='<g class="late">';
 if(m.turn){var tx=X(m.turn-1),end=tx>W*.62;o+=seg(tx,T-6,tx,H-B,'stroke="#2f7d66" stroke-width="1.5" stroke-dasharray="4 4"')+txt(tx+(end?-6:6),T-10,'Covers its costs: month '+m.turn,'class="halo" text-anchor="'+(end?'end':'start')+'" style="fill:#256552;font-weight:700"')}
 else o+=txt(W-Rm,T-10,'Costs are not covered within 24 months','text-anchor="end" style="fill:#a3452f;font-weight:700"');
 var lx=X(m.lowMonth-1),ly=Y(-m.need),left=lx>W*.6;
 o+=dot(lx,ly,5,'fill="#b8523a" stroke="#fff" stroke-width="2"')+txt(lx+(left?-9:8),Math.min(H-B-5,ly+15),'Lowest '+k1(-m.need),'class="k halo" text-anchor="'+(left?'end':'start')+'"');
 o+='</g>';
 chMarket.xs=m.cum.map(function(_,i){return X(i)});chMarket.top=function(i){return Y(m.cum[i])-6};
 chMarket.mark=function(i){return seg(X(i),T,X(i),H-B,'stroke="#13253f" stroke-width="1" stroke-dasharray="3 3"')+dot(X(i),Y(m.cum[i]),5,'fill="#13253f" stroke="#fff" stroke-width="2"')};
 return o};
chMarket.tip=function(i){return'<b>Month '+(i+1)+'</b>Sales '+k1(mkt.sales[i])+'<br>Result of the month '+k1(mkt.res[i])+'<br>Cumulative cash '+k1(mkt.cum[i])};

/* ---- the four tools ---- */
var RENDER={
 plan:function(){plan=M.plan(START,{g:st.g,m:st.m,c:st.c});
  out('p-rev',k1(START.rev));out('p-margin',pc(START.margin));out('p-opex',k1(START.opex));out('p-result',k1(START.result));
  out('p-best',k1(plan.best.res[3]));out('p-base',k1(plan.base.res[3]));out('p-worst',k1(plan.worst.res[3]));out('p-rev29',k1(plan.base.rev[3]));
  var v=function(k){return M.value(plan[k].res[3],st.mult)};
  out('p-value',v('base')?k1(v('base')):'No value');out('p-basis','Result in 2029 times '+num(st.mult));
  out('p-range',!v('best')?'A loss gives no value by this method':!v('worst')?'Worst case: a loss, no value. Best case '+k1(v('best')):'Worst to best case: '+k1(v('worst'))+' to '+k1(v('best')));
  chPlan.paint()},
 market:function(){var c=M.MARKET[st.country];mkt=M.market(st.country,st.n,st.first,st.sales);
  out('a-setup',k1(c.setup));out('a-person',k1(c.person));out('a-office',k1(c.office));out('a-direct',pc(M.DIRECT,0));
  out('m-need',k1(mkt.need));var falling=mkt.lowMonth===M.MONTHS;
  out('m-low',falling?'Still falling in month 24':'Lowest point, in month '+mkt.lowMonth);
  out('m-turn',mkt.turn?'Month '+mkt.turn:'None');out('m-turnnote',mkt.turn?'The monthly result turns positive':'Not within 24 months');
  out('m-y2',k1(mkt.year2));out('m-room',k1(START.room));
  var gap=outside();out('m-verdict',gap>0?'This plan needs '+k1(gap)+' of outside funding.':'Your own cash covers this plan.');
  $('#x-brain-tofund').hidden=!(gap>0);
  chMarket.paint()},
 fund:function(){var f=M.funding(START,{amount:st.amount,rate:st.rate,years:st.years,mult:st.mult});
  out('f-pay',k1(f.pay));out('f-cover',f.cover.toFixed(1)+' times');
  var ok=f.cover>=M.LIMIT,flag=$('[data-o=f-flag]'),bar=$('.x-brain-gauge-bar'),MAX=8;
  flag.textContent=ok?'✓ Above the limit':'✕ Below the limit';flag.className='x-brain-flag '+(ok?'good':'bad');
  bar.classList.toggle('bad',!ok);bar.style.setProperty('--v',Math.min(1,f.cover/MAX).toFixed(4));bar.style.setProperty('--l',(M.LIMIT/MAX*100)+'%');
  out('f-limit',String(M.LIMIT));
  out('f-before',k1(f.before));out('f-beforenote','2026 operating result '+k1(START.result)+' times '+num(st.mult));
  out('f-sold',pc(f.sold));out('f-own2',pc(f.kept));ring($('[data-o=f-ring1]'),1);ring($('[data-o=f-ring2]'),f.kept);
  var from=$('[data-o=f-from]');from.hidden=st.from===null;
  if(st.from!==null)from.textContent=st.from<200?'The market entry case needs '+k1(st.from)+' of outside funding. The smallest amount here is '+k1(200)+'.':'The amount is the outside funding of the market entry case.'},
 ipo:function(){var seen={},list=[],c=M.MARKETS[st.x].c;
  if(R){['list','after'].forEach(function(t){R.topic(t)[c].src.forEach(function(s){if(!seen[s[1]]){seen[s[1]]=1;list.push(s)}})});
   var ul=$('[data-o=i-src]'),key=c;if(ul.dataset.k!==key){ul.dataset.k=key;ul.innerHTML='';var by={},names=[];list.forEach(function(s){if(!by[s[0]]){by[s[0]]=[];names.push(s[0])}by[s[0]].push(s[1])});
    names.forEach(function(name){var li=document.createElement('li'),many=by[name].length>1;li.appendChild(document.createTextNode(many?'Source: '+name+', ':'Source: '));
     by[name].forEach(function(url,i){var a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener';a.textContent=many?'page '+(i+1):name;li.appendChild(a)});ul.appendChild(li)})}
   out('i-asat','Rules as at '+R.asAt+'. General information, not advice.')}
  $$('.x-brain-asks table').forEach(function(t){t.classList.toggle('on',t.dataset.x===st.x)});
  $$('.x-brain-markets button').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.x===st.x)});
  ready()}
};
function render(){sliders.forEach(function(s){s.paint()});RENDER[st.tab]()}
var outside=function(){return M.nz(mkt.need-START.room)};
function ring(svg,kept){var C=2*Math.PI*18,arc=function(col,from,len){return'<circle cx="22" cy="22" r="18" stroke="'+col+'" stroke-dasharray="'+(len*C).toFixed(2)+' '+C.toFixed(2)+'" stroke-dashoffset="'+(-from*C).toFixed(2)+'" transform="rotate(-90 22 22)"/>'};
 svg.innerHTML=kept>=1?arc('#13253f',0,1):arc('#13253f',0,kept)+arc('#c7849a',kept,1-kept)}

/* facts of the six markets, written from the rules file */
if(FACTS)$$('.x-brain-asks table').forEach(function(t){var f=FACTS[t.dataset.x];$$('td[data-f]',t).forEach(function(td){var v=f[td.dataset.f];td.textContent=v;td.classList.toggle('none',v===M.SET)})});
$$('.x-brain-markets button').forEach(function(b){b.addEventListener('click',function(){st.x=b.dataset.x;render()})});
var boxes=$$('.x-brain-ready input');
function ready(){var n=boxes.filter(function(b){return b.checked}).length,open=boxes.filter(function(b){return!b.checked})[0],N=boxes.length,o='',i;
 var pt=function(r,a){return(100-r*Math.cos(a)).toFixed(2)+' '+(100-r*Math.sin(a)).toFixed(2)};
 for(i=0;i<N;i++){var a=Math.PI*i/N+.008,z=Math.PI*(i+1)/N-.008;o+='<path d="M'+pt(98,a)+'A98 98 0 0 1 '+pt(98,z)+'L'+pt(68,z)+'A68 68 0 0 0 '+pt(68,a)+'Z" fill="'+(i<n?'#98506a':'#e4e0e3')+'"/>'}
 $('[data-o=i-ring]').innerHTML=o;out('i-count',n+' of '+N+' ready');out('i-next',open?'Next: '+open.dataset.next:'All eight items are ready.')}
boxes.forEach(function(b){b.addEventListener('change',ready)});
out('i-close',D.CLOSEDAYS[D.CLOSEDAYS.length-1]+' working days at the last close');

/* country buttons with their small dot maps */
$$('.x-brain-countries button').forEach(function(b){var svg=$('svg',b);
 if(MAPS)svg.innerHTML=MAPS.dots(b.dataset.c,56,40,3.4,1).map(function(p){return'<circle cx="'+p[0].toFixed(1)+'" cy="'+p[1].toFixed(1)+'" r="1.25"/>'}).join('');
 b.addEventListener('click',function(){st.country=b.dataset.c;$$('.x-brain-countries button').forEach(function(q){q.setAttribute('aria-pressed',q===b)});render()})});

/* ---- choosing an area ---- */
var tabs=$$('[role=tab]'),KEYS=tabs.map(function(t){return t.dataset.k}),panels=$$('[role=tabpanel]'),timer=0,pic=null;
function drawOnce(){[chPlan,chMarket].forEach(function(c){var e=c.el;e.classList.remove('drawing');void e.offsetWidth;e.classList.add('drawing')});clearTimeout(timer);timer=setTimeout(function(){chPlan.el.classList.remove('drawing');chMarket.el.classList.remove('drawing')},800)}
function select(k){if(k===st.tab)return;st.tab=k;S.tip();chPlan.i=chMarket.i=-1;
 tabs.forEach(function(t){var on=t.dataset.k===k;t.setAttribute('aria-selected',on);t.tabIndex=on?0:-1});
 panels.forEach(function(p){var on=p.id==='x-brain-'+k;p.classList.toggle('on',on);p.classList.toggle('fade',on)});
 drawOnce();render();if(pic)pic.choose(KEYS.indexOf(k))}
tabs.forEach(function(t,i){t.addEventListener('click',function(){select(t.dataset.k)});
 t.addEventListener('keydown',function(e){var j={ArrowRight:i+1,ArrowDown:i+1,ArrowLeft:i-1,ArrowUp:i-1,Home:0,End:tabs.length-1}[e.key];if(j===undefined)return;e.preventDefault();j=(j+tabs.length)%tabs.length;tabs[j].focus();select(tabs[j].dataset.k)})});
$('#x-brain-tofund').addEventListener('click',function(){var gap=outside();st.from=gap;st.amount=S.clamp(Math.round(gap*10)/10,200,4000);select('fund');
 var h=$('#x-brain-fund h3');h.tabIndex=-1;h.focus({preventScroll:true});var r=$('.x-brain-tool').getBoundingClientRect();if(r.top<0||r.top>innerHeight*.5)scrollTo({top:scrollY+r.top-(S.small()?70:88),behavior:S.still?'auto':'smooth'})});

/* the market case is worked out once at the start, so that the funding link knows its amount */
mkt=M.market(st.country,st.n,st.first,st.sales);
render();
new IntersectionObserver(function(e,o){if(e[e.length-1].isIntersecting){o.disconnect();drawOnce();render()}},{threshold:.25}).observe($('.x-brain-tool'));
if(document.fonts)document.fonts.ready.then(function(){render()});

/* ======== the print ======== */
/* The open currency print (print.js) fills the left of the chapter: one globe whose lines open into a horizon that runs to the page edge
   and under the desk. The pound, the riyal and the dirham stand on its curve, the same size each, and the arches of a bridge join them.
   A cord of ledger characters rises into the globe and thins out along the horizon, and the signals of the five workflows climb it and
   run out to both sides. Each tab lights its part: market entry the currencies and the bridge, the others the globe and its lines.
   Two canvases of one size: the print, and over it the cord and the signals. Nothing written ever crosses a currency. */
var stage=$('.x-brain-stage'),pcv=$('.x-brain-print'),cv=$('.x-brain-cv'),g=cv.getContext('2d'),print=null;
var TAU=Math.PI*2,CHARS='DrCr0123456789=+−%DrCr·',MONO='"Martian Mono",ui-monospace,monospace';
var HUES=['#c8c2e8','#aadece','#e8b8a0','#ecd6a0','#a0c8e8'];
/* for each tab: light on the riyal, the pound, the dirham and the lines; the glow; how strongly money runs through the open lines; and over the bridge */
var LIT=[[.86,.86,.86,1],[1,1,1,.8],[.84,.84,.84,1],[.94,.94,.94,1]],GLOW=[0,0,1,1],FLOW=[0,0,1,.45],ARCH=[0,1,0,0];
/* the side currencies stand this many sides from the riyal. Then the saved picture for a browser without WebGL: its size, the side of a
   currency in it, and the foot of the riyal */
var OFF=1.95;
var PIC={w:1080,h:480,g:130,b:200};
var geo=null,target=0,lit=LIT[0].slice(),from=lit.slice(),mixK=1,glow=0,glow0=0,flow=0,flow0=0,arch=0,arch0=0,shown=0,clock=2.4,pclock=7,stillGain=0;
function rng(s){return function(){s=(s*48271)%2147483647;return s/2147483647}}
var smooth=function(t){return t<=0?0:t>=1?1:t*t*(3-2*t)};

/* ---- sizes ---- */
function measure(){var W=stage.clientWidth,H=stage.clientHeight;if(!W||!H)return false;
 var wide=innerWidth>=1000,sr=stage.getBoundingClientRect(),cr=root.getBoundingClientRect(),th=0;tabs.forEach(function(t){th=Math.max(th,t.offsetHeight)});
 var left=Math.max(0,Math.round(sr.left-cr.left)),top=wide?12:0,vis=wide?$('.x-brain-tool').getBoundingClientRect().left-cr.left:cr.width;
 var cw=Math.round(wide?Math.min(cr.width,vis+170):cr.width),ch=Math.round(H+top+(wide?56:0)),cx=left+W/2,cell,b,low=0;
 /* a currency is a square of side cell; all three must be whole, with a little air before the page edge and the desk */
 var half=Math.max(0,Math.min(cx,vis-cx)-12),byWidth=half/(OFF+.47);
 if(wide){
  /* between the two rows of tabs; on a low wide screen the lower row is in view as soon as the chapter is */
  var seen=innerHeight-($('.x-brain-head').getBoundingClientRect().bottom-cr.top)-8,vh=Math.min(H,Math.max(390,seen)),first=10+th+4,last=vh-th-4;
  cell=Math.max(48,Math.min(byWidth,(last-first)/2.2,132));
  b=first+cell*1.3+Math.max(0,(last-first-cell*2.5)*.36);
  low=Math.round(Math.min(last,b+cell*2.15));b+=top}
 else{cell=Math.max(48,Math.min(byWidth,H/3.2,132));b=cell*1.3+Math.max(0,(H-cell*3)*.4)}
 var h=cell*3,off=cell*OFF,side=b+cell*.32;
 geo={wide:wide,cw:cw,ch:ch,left:left,top:top,vis:vis,cx:cx,g:cell,h:h,k:h/330,slim:wide?S.clamp(W/440,.68,1):1,b:b,hz:b+cell*.47,cb:b+cell*.18,
  cells:[[cx,b,cell],[cx-off,side,cell],[cx+off,side,cell]],dpr:Math.min(devicePixelRatio||1,2),pitch:S.clamp(cell/36,2.3,3.2)};
 tabs.forEach(function(t,i){if(i<2)return;t.style.top=wide?low+'px':'';t.style.bottom=wide?'auto':''});
 [pcv,cv].forEach(function(c){c.style.left=-left+'px';c.style.top=-top+'px';c.style.width=cw+'px';c.style.height=ch+'px'});
 var w=Math.round(cw*geo.dpr),hh=Math.round(ch*geo.dpr);if(cv.width!==w||cv.height!==hh){cv.width=w;cv.height=hh}
 return true}
/* where print.js puts the three currencies and the horizon */
function place(){var q=geo,c=q.cells;return{sar:c[0],gbp:c[1],aed:c[2],y:q.hz,pitch:q.pitch,span:q.g*4,gain:1.1*(1+.14*stillGain)}}
/* without WebGL a still picture of the same print stands in its place */
function fallback(){if(!pcv.classList.contains('no-print'))return;var s=geo.g/PIC.g;pcv.style.backgroundSize=PIC.w*s+'px '+PIC.h*s+'px';pcv.style.backgroundPosition=(geo.cx-PIC.w*s/2)+'px '+(geo.b-PIC.b*s)+'px'}
function mount(){if(print||!geo)return;
 if(window.PRINT)try{print=window.PRINT.mount(pcv,{place:place,time:pclock,onready:function(){setTimeout(function(){if(S.still)still()},0)}})}catch(e){print=null}
 if(!print){pcv.classList.add('no-print');fallback()}else print.lit=lit}

/* ---- the characters: made once, then only moved ---- */
var R0=rng(9),CORD=[],ROWS=[],FAN=[],RUN=[],any=function(){return R0()*CHARS.length|0};
(function(){var i,j,n;
 for(j=0;j<5;j++)for(i=0;i<34;i++)CORD.push({u:(i+R0()*.6)/34,j:j,c:any(),a:.52+R0()*.42,v:R0()});
 for(i=0;i<12;i++)for(j=-3;j<=3;j++)ROWS.push({row:i,k:j/3,c:any(),a:.34+R0()*.36,v:R0()});
 for(j=-1;j<2;j+=2)for(i=0;i<3;i++)for(n=0;n<12;n++)FAN.push({sd:j,lane:i,u:(n+R0()*.6)/12,c:any(),a:.45+R0()*.5,hue:(n+i*2)%5});
 for(j=-1;j<2;j+=2)for(i=0;i<3;i++)for(n=0;n<26;n++)RUN.push({sd:j,lane:i,u:(n+R0()*.8)/26,c:any(),a:.55+R0()*.45,v:R0()})})();
var sprites={};
/* how much of a mark may show at a point: nothing on a currency, then back in full a few pixels away from it */
function clear(x,y){var i,c,dx,dy,d,m=1;for(i=0;i<3;i++){c=geo.cells[i];dx=Math.max(0,Math.abs(x-c[0])-c[2]*.47);dy=Math.max(0,c[1]-c[2]-y,y-c[1]);d=dx*dx+dy*dy;if(d<144)m=Math.min(m,smooth((Math.sqrt(d)-3)/9))}return m}
function put(c,col,size,x,y,a){if(a<.03)return;a*=clear(x,y);if(a<.03)return;var key=c+col+size,im=sprites[key],d=geo.dpr;
 if(!im){im=sprites[key]=document.createElement('canvas');var s=Math.ceil((size+4)*d);im.width=im.height=s;var q=im.getContext('2d');q.font='600 '+size*d+'px '+MONO;q.fillStyle=col;q.textAlign='center';q.textBaseline='middle';q.fillText(CHARS.charAt(c),s/2,s/2)}
 var w=im.width/d;g.globalAlpha=a>1?1:a;g.drawImage(im,x-w/2,y-w/2,w,w)}

/* ---- where things run ---- */
/* the swell of the open lines, the same as in print.js, so that signals ride the lines */
function ride(x){var T=pclock,open=Math.abs(x-geo.cx)/Math.max(geo.cx,geo.cw-geo.cx);return-(Math.sin(x*.0058+T*.16)*9+Math.sin(x*.0127-T*.11+1.3)*4.5+Math.sin(x*.0023+T*.07)*14)*(.35+.65*open)}
function cordX(y){var d=y-geo.cb;return geo.cx+6*geo.k*Math.sin(d/58)*smooth(d/80)}
function cordW(y){return S.lerp(23,13,S.clamp((y-geo.cb)/(geo.ch-geo.cb)))*Math.max(.8,geo.k)*geo.slim}
/* out of the cord's head and along the horizon to (ex,ey): u from 0 to 1; calm holds the swell off a signal that ends under a currency */
var PT=[0,0];
function out_(ex,ey,u,calm){var y0=geo.cb+geo.g*.3,x0=cordX(y0),x=x0+(ex-x0)*Math.pow(u,1.55);PT[0]=x;PT[1]=y0-(y0-ey)*Math.sin(Math.min(1,u*1.6)*Math.PI/2)+(calm?0:ride(x)*smooth(u*1.7-.2));return PT}
function room(sd){return sd<0?geo.cx-6:geo.vis-geo.cx+26}
/* the arches of the bridge, as print.js hangs them: the height of the cable over x, or null beyond its ends */
function bridgeY(x){var c=geo.cells,s=geo.g,tc=c[0][1]-s*.98,ts=c[1][1]-s*.98,l=c[1][0],m=c[0][0],r=c[2][0],e=s*2.4,
  hang=function(x0,y0,x1,y1,sag){var u=(x-x0)/(x1-x0);return y0+(y1-y0)*u-sag*s*4*u*(1-u)};
 return x<l-e||x>r+e?null:x<l?hang(l-e,geo.hz,l,ts,.16):x<m?hang(l,ts,m,tc,.27):x<r?hang(m,tc,r,ts,.27):hang(r,ts,r+e,geo.hz,.16)}

/* ---- signals in the five workflow colours: up the cord, into the globe, out along the horizon ---- */
var br=rng(77),beads=[],rings=[];
function launch(b){var q=geo;
 if(target===1){/* to the foot of each currency in turn */var w=b.n++%3,c=q.cells[w];b.ex=c[0];b.ey=c[1]+(w?13:Math.max(11,q.g*.13));b.sd=w===1?-1:1;b.scene=true}
 else{b.sd=b.n++%2?1:-1;b.ex=q.cx+b.sd*room(b.sd)*(target===2?.9+.1*br():.55+.45*br());b.ey=q.hz+(br()-.5)*q.g*.3;b.scene=false}
 b.climb=q.ch-(q.cb+q.g*.3);b.across=Math.abs(b.ex-q.cx)+Math.abs(q.cb+q.g*.3-b.ey);b.L=b.climb+b.across}
function seed(){br=rng(77);beads=[];rings=[];for(var i=0;i<5;i++)for(var j=0;j<3;j++){var b={i:i,n:i+j,v:46+i*4};launch(b);b.d=b.L*((i*.2+j/3+.17)%1);beads.push(b)}}
function step(dt){beads.forEach(function(b){b.d+=b.v*(1+.5*glow)*dt*Math.max(.8,geo.k);if(b.d>=b.L){if(b.scene)rings.push({x:b.ex,y:b.ey,i:b.i,a:0});launch(b);b.d=0}});
 for(var i=rings.length-1;i>=0;i--){rings[i].a+=dt/.9;if(rings[i].a>=1)rings.splice(i,1)}}
function beadAt(b,d){var q=geo;if(d<b.climb){var y=q.ch-d;PT[0]=cordX(y)+(b.i-2)*3.6*q.k*(1-smooth((d/b.climb-.4)/.5));PT[1]=y;return PT}return out_(b.ex,b.ey,Math.min(1,(d-b.climb)/b.across),b.scene)}
function disc(x,y,r){g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}

/* ---- one picture of the cord and the signals ---- */
function helix(t,front){var q=geo,ph,y,on=false;g.strokeStyle='#fff';g.lineWidth=front?1.15:.9;g.lineCap='round';
 for(ph=0;ph<2;ph++){var px,py,pa=0;for(y=q.ch;y>q.cb-6;y-=4){var th=y*TAU/156+t*.55+ph*Math.PI,R=(cordW(y)+15*Math.max(.8,q.k)*q.slim)*(.16+.84*smooth((y-q.cb+8)/(q.g*1.02))),x=cordX(y)+R*Math.sin(th),c=Math.cos(th),
     a=(front?.3+.55*Math.max(0,c):.22)*S.clamp((q.ch-y)/50)*S.clamp((y-q.cb+8)/22);
   if(on&&(c>=0)===front&&a>.02){g.globalAlpha=a;g.beginPath();g.moveTo(px,py);g.lineTo(x,y);g.stroke()}px=x;py=y;on=true}on=false}}
function paint(t){if(!geo)return;var q=geo,s=q.g,k=q.k,i,j,m,fs=Math.round(9.6*S.clamp(k,.88,1.12)*2)/2,small=fs-1.5,W=q.cw;
 g.setTransform(q.dpr,0,0,q.dpr,0,0);g.clearRect(0,0,W,q.ch);
 var up=smooth(shown*1.25),wider=smooth(shown*1.6-.5);
 /* a soft light where the cord enters the globe */
 var gr=g.createRadialGradient(q.cx,q.cb+s*.12,0,q.cx,q.cb+s*.12,s);gr.addColorStop(0,'rgba(176,222,204,'+(.11+.05*glow)+')');gr.addColorStop(1,'rgba(176,222,204,0)');g.globalAlpha=up;g.fillStyle=gr;g.fillRect(q.cx-s,q.cb-s*.88,s*2,s*2);
 helix(t,false);
 /* the cord: five braided strands of characters, rising */
 var top=q.cb-s*.08,len=q.ch-top,strand=['#c4e8e0','#aadece','#eef8f5','#c8c2e8','#ecd6a0'];
 for(i=0;i<CORD.length;i++){var c=CORD[i],p=c.u*len,y=q.ch-(p+t*(12+c.v*3))%len,x=cordX(y)+cordW(y)*Math.sin(p*.031+c.j*TAU/5+t*.34)+2*Math.sin(c.v*40),
   a=c.a*S.clamp((q.ch-y)/54)*(y<q.cb?.75*smooth((y-top)/(q.cb-top)):1)*up;
  put(c.c,strand[c.j],fs,x,y,a)}
 /* short bundles across it, one for each close of the year */
 for(i=0;i<ROWS.length;i++){var r=ROWS[i],ry=q.cb+s*.42+r.row*27*Math.max(.85,k);if(ry>q.ch-22)continue;var hw=cordW(ry)+12;
  put(r.c,'#dff1ec',small,cordX(ry)+r.k*hw,ry-5*(1-r.k*r.k)+1.2*Math.sin(t*.8+r.v*9),r.a*S.clamp((q.ch-ry)/70)*(1-.45*Math.abs(r.k))*up)}
 /* the head of the cord: characters spreading into the globe */
 for(i=0;i<FAN.length;i++){var f=FAN[i],u=(f.u+t*.045)%1,v=1-u,ax=q.cx+f.sd*3,ay=q.cb+s*.48,bx=q.cx+f.sd*s*.15,by=q.cb-s*.06,ex=q.cx+f.sd*s*(.6+.24*f.lane),ey=q.cb+s*(-.02+.2*f.lane);
  put(f.c,HUES[f.hue],small,v*v*ax+2*v*u*bx+u*u*ex,v*v*ay+2*v*u*by+u*u*ey,f.a*Math.sin(Math.PI*u)*.9*wider)}
 /* and on along the horizon to both sides, until only the lines are left */
 for(i=0;i<RUN.length;i++){var n=RUN[i],u2=(n.u+t*.022)%1,reach=Math.min(room(n.sd),s*3.4),z=out_(q.cx+n.sd*reach,q.hz+s*(.02+.24*n.lane),u2);
  /* they loosen and thin out as they go, until only the lines are left */
  put(n.c,u2<.2?'#c4e8e0':n.sd<0?'#dcd5f4':'#f5e3b6',u2<.45?small:small-1.5,z[0],z[1]+(n.v-.5)*s*.2*u2+2.5*Math.sin(t*.9+n.v*20),1.25*n.a*smooth(u2*7)*Math.pow(1-u2,1.2)*wider*(n.lane===2?.7:1))}
 helix(t,true);
 /* money running through the open lines */
 if(flow>.01){var lanes=[-.18,-.07,.04,.17,.31,.46,.63],span=q.vis+140;g.lineCap='round';
  for(i=0;i<lanes.length;i++)for(j=0;j<3;j++){var o=lanes[i]*s,head=(((j/3+i*.381)+t*(62+(i*37%50))/span)%1)*span-40,env=flow*(1-Math.abs(lanes[i])*.8)*wider,col=(i+j)%2?'#f0d9a4':'#b9dccc';
   var ly=function(x){return q.hz+o+ride(x)};
   g.strokeStyle=g.fillStyle=col;
   for(m=0;m<6;m++){var x0=head-56+m*9.4,x1=x0+9.4;if(x1<4||x0>q.vis+20)continue;g.globalAlpha=env*Math.pow((m+1)/6,1.6)*clear(x1,ly(x1))*S.clamp(x1/60);g.lineWidth=1+m*.28;g.beginPath();g.moveTo(x0,ly(x0));g.lineTo(x1,ly(x1));g.stroke()}
   if(head>4&&head<q.vis+20){g.globalAlpha=env*clear(head,ly(head))*S.clamp(head/60);disc(head,ly(head),2.3);g.globalAlpha*=.16;disc(head,ly(head),6.5)}}}
 /* light crossing the bridge, from one currency to the next */
 if(arch>.01){var c3=q.cells,xl=c3[1][0]-s*2.4,wd=c3[2][0]+s*2.4-xl;g.lineCap='round';
  for(j=0;j<7;j++){var hx=xl+wd*((j/7+t*.055)%1);
   for(m=0;m<9;m++){var a0=hx-(9-m)*s*.06,a1=a0+s*.06,y0=bridgeY(a0),y1=bridgeY(a1);if(y0===null||y1===null)continue;
    var tone=a1<q.cx-s*.9?'#dcd5f4':a1>q.cx+s*.9?'#f8e6b8':'#d8f2e6',ea=arch*up*clear(a1,y1)*S.clamp((a1-xl)/s)*S.clamp((xl+wd-a1)/s);
    g.globalAlpha=ea*Math.pow((m+1)/9,1.5);g.strokeStyle=tone;g.lineWidth=1+m*.25;g.beginPath();g.moveTo(a0,y0);g.lineTo(a1,y1);g.stroke();
    if(m===8){g.fillStyle='#fff';g.globalAlpha=ea;disc(a1,y1,2.4);g.globalAlpha=ea*.2;g.fillStyle=tone;disc(a1,y1,7.5)}}}}
 /* the signals: a dot and its two followers */
 for(i=0;i<beads.length;i++){var b=beads[i];for(m=0;m<3;m++){var d=b.d-m*7.5;if(d<0)continue;var pt=beadAt(b,d),near=(pt[1]-q.cb)/(s*.24),al=Math.min(1,d/16,(b.L-d)/Math.max(14,b.across*.28))*(1-.5*Math.exp(-near*near))*[1,.45,.22][m]*up*clear(pt[0],pt[1]);if(al<.02)continue;
   g.fillStyle=HUES[b.i];g.globalAlpha=al;disc(pt[0],pt[1],(2.8-m*.7)*S.clamp(k,.8,1.1));if(!m){g.globalAlpha=al*(.13+.09*glow);disc(pt[0],pt[1],7.5*S.clamp(k,.8,1.1))}}}
 g.lineWidth=1.2;rings.forEach(function(e){g.strokeStyle=HUES[e.i];g.globalAlpha=(1-e.a)*.9;g.beginPath();g.ellipse(e.x,e.y,3+24*e.a,1.5+7*e.a,0,0,TAU);g.stroke()});
 g.globalAlpha=1}

/* ---- moving and resting ---- */
/* one complete picture, for the pause button and reduced motion */
function still(){if(!geo)return;lit=LIT[target].slice();mixK=1;glow=GLOW[target];flow=FLOW[target];arch=ARCH[target];shown=1;stillGain=glow;rings=[];seed();
 if(print){print.lit=lit;if(print.ready){print.stop();print.resize()}}paint(2.4)}
function layout(){if(!measure())return false;seed();fallback();return true}
pic={choose:function(i){if(i===target)return;from=lit.slice();glow0=glow;flow0=flow;arch0=arch;target=i;mixK=0;if(S.still)still()}};
S.scene(stage,{
 init:function(){if(layout()){mount();paint(clock)}if(document.fonts&&document.fonts.load)document.fonts.load('600 12px "Martian Mono"').then(function(){sprites={};if(S.still)still();else paint(clock)}).catch(function(){})},
 resize:function(){if(!layout())return;mount();if(print)print.resize();if(S.still)still();else paint(clock)},
 tick:function(t,dt){if(!geo)return;clock=t;pclock+=dt;
  if(stillGain){stillGain=0;if(print)print.resize()}
  if(shown<1)shown=Math.min(1,shown+dt/1.6);
  if(mixK<1){mixK=Math.min(1,mixK+dt/.5);var e=S.io(mixK);lit=lit.map(function(_,j){return S.lerp(from[j],LIT[target][j],e)});glow=S.lerp(glow0,GLOW[target],e);flow=S.lerp(flow0,FLOW[target],e);arch=S.lerp(arch0,ARCH[target],e)}
  if(print){print.lit=lit;if(print.ready)print.frame(dt,shown,glow)}
  step(dt);paint(t)},
 draw:function(){if(S.still){if(geo||layout())still()}else paint(clock)}});
addEventListener('resize',function(){if(geo&&layout()){if(print)print.resize();if(S.still)still();else paint(clock)}});
})();
