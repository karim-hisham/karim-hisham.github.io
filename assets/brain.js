/* Chapter 6: strategy, expansion and IPO.
   First the calculations, as pure functions (exported for node). Then the brain and the four tools.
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
var tabs=$$('[role=tab]'),KEYS=tabs.map(function(t){return t.dataset.k}),panels=$$('[role=tabpanel]'),timer=0,brain=null;
function drawOnce(){[chPlan,chMarket].forEach(function(c){var e=c.el;e.classList.remove('drawing');void e.offsetWidth;e.classList.add('drawing')});clearTimeout(timer);timer=setTimeout(function(){chPlan.el.classList.remove('drawing');chMarket.el.classList.remove('drawing')},800)}
function select(k){if(k===st.tab)return;st.tab=k;S.tip();chPlan.i=chMarket.i=-1;
 tabs.forEach(function(t){var on=t.dataset.k===k;t.setAttribute('aria-selected',on);t.tabIndex=on?0:-1});
 panels.forEach(function(p){var on=p.id==='x-brain-'+k;p.classList.toggle('on',on);p.classList.toggle('fade',on)});
 drawOnce();render();if(brain)brain.choose(KEYS.indexOf(k))}
tabs.forEach(function(t,i){t.addEventListener('click',function(){select(t.dataset.k)});
 t.addEventListener('keydown',function(e){var j={ArrowRight:i+1,ArrowDown:i+1,ArrowLeft:i-1,ArrowUp:i-1,Home:0,End:tabs.length-1}[e.key];if(j===undefined)return;e.preventDefault();j=(j+tabs.length)%tabs.length;tabs[j].focus();select(tabs[j].dataset.k)})});
$('#x-brain-tofund').addEventListener('click',function(){var gap=outside();st.from=gap;st.amount=S.clamp(Math.round(gap*10)/10,200,4000);select('fund');
 var h=$('#x-brain-fund h3');h.tabIndex=-1;h.focus({preventScroll:true});var r=$('.x-brain-tool').getBoundingClientRect();if(r.top<0||r.top>innerHeight*.5)scrollTo({top:scrollY+r.top-(S.small()?70:88),behavior:S.still?'auto':'smooth'})});

/* the market case is worked out once at the start, so that the funding link knows its amount */
mkt=M.market(st.country,st.n,st.first,st.sales);
render();
new IntersectionObserver(function(e,o){if(e[e.length-1].isIntersecting){o.disconnect();drawOnce();render()}},{threshold:.25}).observe($('.x-brain-tool'));
if(document.fonts)document.fonts.ready.then(function(){render()});

/* ======== the brain ======== */
var stage=$('.x-brain-stage'),cv=$('.x-brain-cv'),g=cv.getContext('2d');
var TAU=Math.PI*2,CHARS='DrCr0123456789=+−%DrCr·',MONO='"Martian Mono",ui-monospace,monospace';
var HEMI=[[5,30],[14,12],[36,2],[66,0],[98,7],[126,22],[145,46],[157,76],[158,104],[150,126],[134,143],[112,150],[102,163],[80,171],[56,166],[42,150],[22,146],[8,136],[4,112],[5,70]];
var BX=3,BY=92,BS=1.09;
function rng(s){return function(){s=(s*48271)%2147483647;return s/2147483647}}
function spline(p,per){var o=[],n=p.length,i,j;for(i=0;i<n;i++){var a=p[(i-1+n)%n],b=p[i],c=p[(i+1)%n],e=p[(i+2)%n];for(j=0;j<per;j++){var t=j/per,t2=t*t,t3=t2*t;o.push([0,1].map(function(k){return .5*(2*b[k]+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-e[k])*t2+(-a[k]+3*b[k]-3*c[k]+e[k])*t3)}))}}o.push(o[0].slice());return o}
function inside(p,x,y){var c=false,i,j;for(i=0,j=p.length-1;i<p.length;j=i++){var a=p[i],b=p[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
function edgeDist(p,x,y){var m=1e9,i;for(i=1;i<p.length;i++){var ax=p[i-1][0],ay=p[i-1][1],dx=p[i][0]-ax,dy=p[i][1]-ay,t=S.clamp(((x-ax)*dx+(y-ay)*dy)/((dx*dx+dy*dy)||1)),h=Math.hypot(x-ax-dx*t,y-ay-dy*t);if(h<m)m=h}return m}
/* band-pass filtered noise settles into winding ridges, like the folds of a cortex */
function labyrinth(w,h,rnd){var u=new Float32Array(w*h),tmp=new Float32Array(w*h),i,it;for(i=0;i<w*h;i++)u[i]=rnd()-.5;
 function blur(src,r){var o=new Float32Array(w*h),x,y,k,s,n;for(y=0;y<h;y++)for(x=0;x<w;x++){s=0;n=0;for(k=-r;k<=r;k++){var xx=x+k;if(xx>=0&&xx<w){s+=src[y*w+xx];n++}}tmp[y*w+x]=s/n}for(y=0;y<h;y++)for(x=0;x<w;x++){s=0;n=0;for(k=-r;k<=r;k++){var yy=y+k;if(yy>=0&&yy<h){s+=tmp[yy*w+x];n++}}o[y*w+x]=s/n}return o}
 for(it=0;it<22;it++){var a=blur(blur(u,1),1),b=blur(blur(u,4),4);for(i=0;i<w*h;i++){var v=(a[i]-b[i])*5;u[i]=v<-1?-1:v>1?1:v}}return u}
function contours(u,w,h,level,ok){var ends={},list=[],x,y;
 var key=function(x,y,e){return e===0?'h'+x+','+y:e===1?'v'+(x+1)+','+y:e===2?'h'+x+','+(y+1):'v'+x+','+y};
 var pt=function(x,y,e){var a,b,f;if(e===0||e===2){var yy=e===0?y:y+1;a=u[yy*w+x];b=u[yy*w+x+1];f=(level-a)/((b-a)||1e-6);return[x+f,yy]}var xx=e===1?x+1:x;a=u[y*w+xx];b=u[(y+1)*w+xx];f=(level-a)/((b-a)||1e-6);return[xx,y+f]};
 var Q={1:[[3,0]],2:[[0,1]],3:[[3,1]],4:[[1,2]],5:[[3,0],[1,2]],6:[[0,2]],7:[[3,2]],8:[[2,3]],9:[[2,0]],10:[[0,1],[2,3]],11:[[2,1]],12:[[1,3]],13:[[1,0]],14:[[0,3]]};
 for(y=0;y<h-1;y++)for(x=0;x<w-1;x++){var c=(u[y*w+x]>level?1:0)|(u[y*w+x+1]>level?2:0)|(u[(y+1)*w+x+1]>level?4:0)|(u[(y+1)*w+x]>level?8:0);if(!Q[c])continue;
  Q[c].forEach(function(s){var a=key(x,y,s[0]),b=key(x,y,s[1]),q={a:a,b:b,pa:pt(x,y,s[0]),pb:pt(x,y,s[1]),used:false};if(!ok(q.pa[0],q.pa[1])||!ok(q.pb[0],q.pb[1]))return;(ends[a]=ends[a]||[]).push(q);(ends[b]=ends[b]||[]).push(q);list.push(q)})}
 var res=[];function walk(q,from){var l=[from===q.a?q.pa:q.pb];while(q&&!q.used){q.used=true;var to=from===q.a?q.b:q.a;l.push(from===q.a?q.pb:q.pa);var nx=(ends[to]||[]).filter(function(z){return!z.used})[0];q=nx;from=to}res.push(l)}
 list.forEach(function(q){if(!q.used&&ends[q.a].length===1)walk(q,q.a);else if(!q.used&&ends[q.b].length===1)walk(q,q.b)});list.forEach(function(q){if(!q.used)walk(q,q.a)});return res}
/* the deep groove that parts the upper areas from the lower ones, the same on both sides */
var groove=function(x){return 99-.15*x+9*Math.sin(x/23)},GAP=7.2;
/* keep the points of a line that fulfil ok, as separate runs */
function runs(l,ok){var o=[],r=[];l.forEach(function(p){if(ok(p))r.push(p);else{if(r.length>1)o.push(r);r=[]}});if(r.length>1)o.push(r);return o}
function fine(l,d){var o=[l[0]],i,j;for(i=1;i<l.length;i++){var a=l[i-1],b=l[i],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/d));for(j=1;j<=n;j++)o.push([a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n])}return o}
var SHAPE=null;
function shape(){if(SHAPE)return SHAPE;var rnd=rng(20270101),base=spline(HEMI,8),areas=[],hulls=[],i;
 /* 0 upper left, 1 upper right, 2 lower left, 3 lower right */
 [0,1,2,3].forEach(function(){areas.push({rim:[],folds:[],extra:[],dust:[],outline:null,side:0,up:0,c:[0,0]})});
 [-1,1].forEach(function(side){var o=[],arc=0,i;
  for(i=0;i<base.length;i++){var a=base[Math.max(0,i-1)],b=base[Math.min(base.length-1,i+1)],p=base[i];if(i)arc+=Math.hypot(p[0]-a[0],p[1]-a[1]);var nx=b[1]-a[1],ny=-(b[0]-a[0]),m=Math.hypot(nx,ny)||1,inner=p[0]<12?.25:1,bump=(Math.pow(Math.abs(Math.sin(arc*Math.PI/(side<0?34:31)+side)),.55)-.6)*7*inner;o.push([p[0]+nx/m*bump,p[1]+ny/m*bump])}
  var world=function(l){return l.map(function(p){return[side*(BX+p[0]*BS*.98),BY+p[1]*BS*(side<0?1:.985)]})};
  var C=3.15,gw=Math.round(164/C),gh=Math.round(176/C),u=labyrinth(gw,gh,rnd);
  var folds=function(level){return contours(u,gw,gh,level,function(x,y){var X=x*C,Y=y*C;return inside(o,X,Y)&&edgeDist(o,X,Y)>10}).map(function(l){l=l.map(function(p){return[p[0]*C,p[1]*C]});for(var k=0;k<2;k++)for(var i=1;i<l.length-1;i++)l[i]=[(l[i-1][0]+2*l[i][0]+l[i+1][0])/4,(l[i-1][1]+2*l[i][1]+l[i+1][1])/4];return l})};
  var main=folds(.2),more=folds(-.34);
  [1,0].forEach(function(up){var A=areas[(up?0:2)+(side>0?1:0)],d=up?-1:1;A.side=side;A.up=up;
   var is=function(p){return(p[1]-groove(p[0]))*d>GAP};
   var edge=[],x;for(x=0;x<=166;x+=3)edge.push([x,groove(x)+d*GAP]);
   runs(o,is).concat(runs(edge,function(p){return inside(o,p[0],p[1])})).forEach(function(l){A.rim.push(world(fine(l,3)))});
   [[main,A.folds],[more,A.extra]].forEach(function(s){s[0].forEach(function(l){runs(l,function(p){return is(p)&&edgeDist([[0,0]].concat(edge),p[0],p[1])>3}).forEach(function(r){var L=0,i;for(i=1;i<r.length;i++)L+=Math.hypot(r[i][0]-r[i-1][0],r[i][1]-r[i-1][1]);if(L>13)s[1].push(world(r))})})});
   var sx=0,sy=0,n=0,j=0;while(n<230&&j++<4000){var px=rnd()*160,py=rnd()*172;if(!is([px,py])||!inside(o,px,py))continue;sx+=px;sy+=py;n++;if(n<=150)A.dust.push(world([[px,py]])[0])}
   A.c=world([[sx/n,sy/n]])[0];
   if(up)hulls.push(world(o));
   A.fill={o:world(o),edge:world([[-20,groove(-20)+d*GAP]].concat(edge).concat([[190,groove(190)+d*GAP],[190,d<0?-40:220],[-20,d<0?-40:220]]))}})});
 var low=[],r,side;for(r=0;r<6;r++){var t=r/5,y=262+t*42,half=S.lerp(92,40,t*t);for(side=-1;side<=1;side+=2){var p=[[side*22,y+7],[side*half*.42,y+11],[side*half*.75,y+7],[side*half,y-6-t*5]],l=[];for(i=0;i<=16;i++){var k=i/16,v=1-k,a=v*v*v,b=3*v*v*k,c=3*v*k*k,e=k*k*k;l.push([a*p[0][0]+b*p[1][0]+c*p[2][0]+e*p[3][0],a*p[0][1]+b*p[1][1]+c*p[2][1]+e*p[3][1]])}
  low.push({row:r,l:runs(fine(l,3),function(q){return!hulls.some(function(h){return inside(h,q[0],q[1]-4)})})})}}
 var stem=[-9,-3,3,9].map(function(x){return[[x*.6,176],[x*.8,215],[x,262],[x*1.5,318]]});
 return SHAPE={areas:areas,low:low,stem:stem}}

/* ---- sprites: each area twice, resting and lit ---- */
var BOX={x:-188,y:76,w:376,h:250};
var geo={W:0,H:0,k:1,cx:0,top:0,wide:true,portX:0,bl:[]},spr=null,mix=[1,0,0,0],target=0,burst=0,clock=0,flows=[];
var PX=function(x){return geo.cx+x*geo.k},PY=function(y){return geo.top+(y-88)*geo.k};
function along(x,l,step,size,color,alpha,rnd){var i,acc=step/2;x.fillStyle=color;x.font='600 '+size+'px '+MONO;
 for(i=1;i<l.length;i++){var a=l[i-1],b=l[i],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);if(!len)continue;while(acc<=len){var k=acc/len;x.save();x.translate(a[0]+dx*k,a[1]+dy*k);x.rotate(Math.atan2(dy,dx));x.globalAlpha=alpha*(.65+.35*rnd());x.fillText(CHARS.charAt(Math.floor(rnd()*CHARS.length)),0,0);x.restore();acc+=step}acc-=len}}
function sheet(draw){var c=document.createElement('canvas'),s=geo.k*geo.dpr;c.width=Math.ceil(BOX.w*s);c.height=Math.ceil(BOX.h*s);var x=c.getContext('2d');x.setTransform(s,0,0,s,-BOX.x*s,-BOX.y*s);x.textAlign='center';x.textBaseline='middle';draw(x);return c}
function build(){var sh=shape();spr={rest:[],lit:[],low:null};
 sh.areas.forEach(function(A,i){
  spr.rest.push(sheet(function(x){var rnd=rng(31+i);A.rim.forEach(function(l){along(x,l,5.6,8.2,'#e8f4f3',1,rnd)});A.folds.forEach(function(l){along(x,l,5.4,7.2,'#cfe6e6',.92,rnd)})}));
  spr.lit.push(sheet(function(x){var rnd=rng(71+i);
   x.save();var path=function(p){x.beginPath();p.forEach(function(q,j){x[j?'lineTo':'moveTo'](q[0],q[1])});x.closePath()};path(A.fill.o);x.clip();path(A.fill.edge);x.clip();
   x.fillStyle='#e8bcc6';x.globalAlpha=.17;x.fillRect(BOX.x,BOX.y,BOX.w,BOX.h);x.restore();
   A.extra.forEach(function(l){along(x,l,5,5.8,'#e8bcc6',.62,rnd)});
   x.fillStyle='#e8bcc6';A.dust.forEach(function(p){x.globalAlpha=.25+rnd()*.4;x.beginPath();x.arc(p[0],p[1],.5+rnd()*.9,0,TAU);x.fill()});
   A.folds.forEach(function(l){along(x,l,4.8,7.6,rnd()<.25?'#ffffff':'#f3d3db',1,rnd)});
   A.rim.forEach(function(l){along(x,l,5.2,8.5,'#ffffff',.96,rnd);along(x,l,8,6,'#e8bcc6',.7,rnd)})}))});
 spr.low=sheet(function(x){var rnd=rng(5);sh.low.forEach(function(o){o.l.forEach(function(l){along(x,l,5.6,6.8,'#cfe6e6',1-o.row*.07,rnd)})});sh.stem.forEach(function(l){along(x,l,6.4,7.4,'#dff1ec',.85,rnd)})})}
/* glyphs of the cord, drawn once and then moved */
var glyphs={};
function glyph(ch){var k=ch+geo.k.toFixed(2);if(glyphs[k])return glyphs[k];var c=document.createElement('canvas'),s=Math.ceil(16*geo.dpr*Math.max(1,geo.k));c.width=c.height=s;var x=c.getContext('2d');x.font='600 '+(8.4*geo.k*geo.dpr)+'px '+MONO;x.fillStyle='#c4e8e0';x.textAlign='center';x.textBaseline='middle';x.fillText(ch,s/2,s/2);return glyphs[k]=c}
var cordRnd=rng(9),CORD=[];(function(){for(var i=0;i<120;i++)CORD.push({u:i/120,v:i%3,ch:CHARS.charAt(Math.floor(cordRnd()*CHARS.length)),a:.4+cordRnd()*.55})})();
var HUES=['#c8c2e8','#aadece','#e8b8a0','#ecd6a0','#a0c8e8'];

function measure(){var W=stage.clientWidth,H=stage.clientHeight,wide=innerWidth>=1000,bt=tabs[0].offsetHeight||58;if(!W||!H)return false;
 geo.wide=wide;geo.W=W;geo.H=H;geo.dpr=Math.min(devicePixelRatio||1,2);
 if(wide){geo.k=Math.min(W/354,(H-2*bt-128)/224,1.34);geo.top=Math.max(bt+40,(H-224*geo.k)*.36);
  var tool=$('.x-brain-tool').getBoundingClientRect(),sr=stage.getBoundingClientRect();geo.portX=tool.left-sr.left;geo.full=Math.max(W,geo.portX)}
 else{geo.k=Math.min(W/352,(H-34)/224,1.34);geo.top=4;geo.full=W;geo.portX=0}
 geo.cx=W/2;
 tabs.forEach(function(t,i){if(i<2)return;t.style.top=wide?Math.round(Math.min(H-bt-70,PY(308)))+'px':'';t.style.bottom=wide?'auto':''});
 cv.width=Math.round(geo.full*geo.dpr);cv.height=Math.round(H*geo.dpr);cv.style.width=geo.full+'px';cv.style.height=H+'px';
 /* where each label's leader starts */
 var s=stage.getBoundingClientRect();geo.bl=tabs.map(function(t,i){var r=t.getBoundingClientRect(),right=i%2===1;return[right?r.right-s.left-44:r.left-s.left+44,i<2?r.bottom-s.top+3:r.top-s.top-3]});
 return true}

var areaC=function(i){return shape().areas[i].c};
/* one line from each area to the desk: it runs in the groove between the upper and lower areas and ends at one port */
var routes=[];
function bez(c,t){var u=1-t,a=u*u*u,b=3*u*u*t,d=3*u*t*t,e=t*t*t;return[a*c[0][0]+b*c[1][0]+d*c[2][0]+e*c[3][0],a*c[0][1]+b*c[1][1]+d*c[2][1]+e*c[3][1]]}
function makeRoutes(){var gw=function(x){return[BX+x*BS*.98,BY+groove(x)*BS*.985]};
 routes=[0,1,2,3].map(function(i){var a=areaC(i),w=[],n,x,end=gw(152),to=i%2?end:[0,gw(0)[1]],c=i%2?[a,[a[0]+34,a[1]],[to[0]-30,to[1]],to]:[a,[a[0]*.45,a[1]],[-18,to[1]],to];
  for(n=0;n<=20;n++)w.push(bez(c,n/20));if(!(i%2)){for(x=4;x<152;x+=6)w.push(gw(x));w.push(end)}
  var p=w.map(function(q){return[PX(q[0]),PY(q[1])]});p.push([geo.portX-2,PY(end[1])]);var L=[0];for(n=1;n<p.length;n++)L.push(L[n-1]+Math.hypot(p[n][0]-p[n-1][0],p[n][1]-p[n-1][1]));return{p:p,L:L}})}
function at(r,t){var s=S.clamp(t)*r.L[r.L.length-1],i=1;while(i<r.L.length-1&&r.L[i]<s)i++;var f=(s-r.L[i-1])/((r.L[i]-r.L[i-1])||1);return[S.lerp(r.p[i-1][0],r.p[i][0],f),S.lerp(r.p[i-1][1],r.p[i][1],f)]}
function disc(x,y,r){g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}
function frame(t){if(!spr)return;var k=geo.k,i,j;g.setTransform(geo.dpr,0,0,geo.dpr,0,0);g.clearRect(0,0,geo.full,geo.H);
 var breathe=S.still?1:1+.007*Math.sin(t*.75),bx=PX(0),by=PY(190);
 var put=function(c,a){if(a<.004)return;g.globalAlpha=a;g.drawImage(c,bx+(PX(BOX.x)-bx)*breathe,by+(PY(BOX.y)-by)*breathe,BOX.w*k*breathe,BOX.h*k*breathe)};
 /* cord: three braided strands of characters rising into the stem */
 var y0=PY(292),y1=geo.H+8,len=y1-y0,s=Math.max(.72,Math.min(1,k));
 var cordx=function(y){return geo.cx+4*s*Math.sin((y-y0)/58)};
 if(len>10){for(i=0;i<CORD.length;i++){var c=CORD[i],u=(c.u-t*10/len)%1;if(u<0)u+=1;var y=y0+u*len;if(len<120&&i%3)continue;var x=cordx(y)+(6+5*u)*k*Math.sin(y*.052+c.v*2.094+t*.34),im=glyph(c.ch),w=im.width/geo.dpr;
    g.globalAlpha=c.a*Math.min(1,(y-y0)/30,(geo.H-y)/46)*(1-.35*u);if(g.globalAlpha<=0)continue;g.drawImage(im,x-w/2,y-w/2,w,w)}
  /* signals in the five workflow colours */
  for(i=0;i<5;i++)for(j=0;j<3;j++){var q=((t*(46+i*3)/Math.max(200,len)+j/3+i*.137)%1+1)%1,yy=y1-q*(y1-PY(214)),xx=cordx(Math.max(y0,yy))+(i-2)*4.4*k*(1-S.clamp((q-.55)/.45));
    g.fillStyle=HUES[i];g.globalAlpha=Math.min(1,q*8,(1-q)*3.5);disc(xx,yy,2.7*s);g.globalAlpha*=.4;disc(xx,yy+6*s,1.8*s);g.globalAlpha*=.6;disc(xx,yy+11*s,1.2*s)}
  /* the AI strand: two fine white waves beside the cord */
  g.strokeStyle='#fff';g.lineWidth=1.15;g.lineCap='round';var off=(geo.wide?34:28)*s;
  [0,Math.PI].forEach(function(ph){for(var y=y1;y>PY(288);y-=4){var x=cordx(Math.max(y0,y))+off-S.clamp((y0+36-y)/70)*off*.75+5*s*Math.sin(y*.17+t*2.2+ph),a=.8*S.clamp((y-PY(288))/26)*S.clamp((geo.H-y)/46);
     if(y!==y1){g.globalAlpha=a;g.beginPath();g.moveTo(px,py);g.lineTo(x,y);g.stroke()}var px=x,py=y}})}
 /* leaders from the labels */
 if(geo.wide)for(i=0;i<4;i++){var A=areaC(i),on=i===target,L=geo.bl[i];g.strokeStyle=on?'#e8bcc6':'#fff';g.globalAlpha=on?.85:.22;g.lineWidth=1;g.beginPath();g.moveTo(L[0],L[1]);g.lineTo(L[0],L[1]+(i<2?14:-14));g.lineTo(PX(A[0]),PY(A[1]));g.stroke()}
 /* the brain */
 put(spr.low,.55);
 for(i=0;i<4;i++){var m=S.io(mix[i]);put(spr.rest[i],.45*(1-m));put(spr.lit[i],m)}
 /* quiet signals along the folds of the lit area */
 var F=flows[target];
 if(F&&F.length){g.fillStyle='#fff';for(i=0;i<F.length;i++){var f=F[i],d=(((t*f.sp+f.ph)%1+1)%1)*(f.l.length-1),n=Math.floor(d),a0=f.l[n],a1=f.l[Math.min(n+1,f.l.length-1)],fr=d-n;
   g.globalAlpha=mix[target]*.9*Math.sin(Math.PI*d/(f.l.length-1));var wx=S.lerp(a0[0],a1[0],fr),wy=S.lerp(a0[1],a1[1],fr);disc(bx+(PX(wx)-bx)*breathe,by+(PY(wy)-by)*breathe,1.9*s)}}
 /* the line to the desk, with atoms running along it */
 if(geo.wide&&routes[target]){var P=routes[target],a2=P.p[0],e2=P.p[P.p.length-1];g.strokeStyle='#e8bcc6';g.globalAlpha=.65*mix[target];g.lineWidth=1.3;g.lineJoin='round';g.beginPath();g.moveTo(a2[0],a2[1]);for(i=1;i<P.p.length;i++)g.lineTo(P.p[i][0],P.p[i][1]);g.stroke();
  g.globalAlpha=1;g.fillStyle='#e8bcc6';g.fillRect(geo.portX-5,e2[1]-16,5,32);disc(a2[0],a2[1],4.5);g.globalAlpha=.3;disc(a2[0],a2[1],10);
  for(i=0;i<8;i++){var v=((t*.17+i/8)%1+1)%1,z=at(P,v);g.fillStyle=i%3?'#e8bcc6':'#fff';g.globalAlpha=Math.min(1,v*8,(1-v)*12);disc(z[0],z[1],i%3?2.5:3.1)}
  if(burst>0){var run=1-burst;for(i=0;i<14;i++){var w2=run*1.6-i*.043;if(w2<0||w2>1)continue;var b=at(P,S.io(w2));g.fillStyle=i%4?'#e8bcc6':'#fff';g.globalAlpha=Math.min(1,(1-w2)*8);disc(b[0],b[1],3.8-i*.12)}}}
 g.globalAlpha=1}
function makeFlows(){var rnd=rng(44);flows=shape().areas.map(function(A){var ls=A.folds.filter(function(l){return l.length>6}).sort(function(a,b){return b.length-a.length}).slice(0,14);return ls.map(function(l){return{l:l,ph:rnd(),sp:.12+rnd()*.14}})})}
var built='';
function layout(){if(!measure())return;var sig=geo.k.toFixed(3)+'/'+geo.dpr;if(sig!==built){built=sig;glyphs={};build()}if(!flows.length)makeFlows();makeRoutes()}

brain={choose:function(i){target=i;burst=1;if(S.still){mix=[0,0,0,0];mix[i]=1;burst=0;frame(2.4)}}};
var scene=S.scene(stage,{
 init:function(){layout();if(document.fonts&&document.fonts.load)document.fonts.load('600 12px "Martian Mono"').then(function(){built='';layout();if(S.still)frame(2.4)}).catch(function(){})},
 resize:function(){layout();if(S.still)frame(2.4);else frame(clock)},
 tick:function(t,dt){clock=t;for(var i=0;i<4;i++){var to=i===target?1:0;if(mix[i]!==to)mix[i]=S.clamp(mix[i]+(to?1:-1)*dt/.5)}if(burst>0)burst=Math.max(0,burst-dt/.95);frame(t)},
 draw:function(){mix=[0,0,0,0];mix[target]=1;burst=0;layout();frame(2.4)}});
addEventListener('resize',function(){if(built){layout();frame(S.still?2.4:clock)}});
})();
