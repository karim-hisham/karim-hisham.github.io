/* Chapter 3 opener. One event arrives, is stored once, changes the reports, is explained by AI, is decided by a person and changes the forecast.
   The first half of the file turns the data into what the screen says (no DOM, so it can be tested in node). The second half draws it. */
(function(){
'use strict';
var MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
var WORDS=['no','one','two','three','four','five','six','seven','eight','nine','ten'];
var KEYS=['cash','ar','ap','result','next','low'];
var JOINERS=2,RUN=3;
var TABLES=[['accounts','customers','calendar'],['accounts','suppliers','departments','calendar'],['accounts','customers','calendar'],['accounts','suppliers','calendar'],['accounts','departments','calendar'],['customers','calendar']];

function model(D){
 var L=D.live(),E=L.events,H=D.HERO,k=function(x){return D.F.k(x)};
 var on=function(t){var x=D.date(t);return x.d+' '+MONTHS[x.m]},full=function(t){return on(t)+' '+D.date(t).y};
 var week1=D.cash().weeks[0],expected=D.cash({paid:H}).collected[0];
 var mine=D.open().filter(function(o){return o.c===H.c}),owed=D.sum(mine,'bal'),late=D.AS_AT-H.due;
 var sumDept=function(s){return D.HEADS[s].map(function(r){return r[11]})};
 var actual=sumDept('actual'),budget=sumDept('budget'),heads=D.sum(actual)+JOINERS,plan=D.sum(budget),risk=D.RISK[0];
 /* the figures after the first n events. The payment run only counts once somebody pays it today */
 function stateAfter(n,dec){L.reset();for(var j=0;j<n;j++)if(j!==RUN||dec[RUN]==='paytoday')L.post(j);return L.state()}
 function posted(i,dec){var c=0;for(var j=0;j<=i;j++)if(E[j].dr&&(j!==RUN||dec[RUN]==='paytoday'))c++;return c}
 function judge(key,x){if(!x)return'none';if(key==='ar')return x<0?'good':'flat';if(key==='ap')return x>0?'bad':'flat';return x>0?'good':'bad'}
 function view(i,dec){
  var e=E[i],before=stateAfter(i,dec),now=stateAfter(i+1,dec),paid=dec[RUN]==='paytoday';
  var v={i:i,what:e.what,src:e.src,tables:TABLES[i],now:now,before:before,posted:posted(i,dec),wait:false,yes:'Approve',no:'Put on hold'};
  v.rows=e.dr?[['Dr '+e.dr,k(e.amt)],['Cr '+e.cr,k(e.amt)]]:[['Forecast',k(e.amt)],['Renewal signed','']];
  v.tag=e.dr?'Posted':'Forecast line, no posting';v.postedBefore=i?posted(i-1,dec):0;
  v.tiles=KEYS.map(function(key){var x=now[key]-before[key];return{key:key,value:now[key],text:k(now[key]),delta:x,tone:judge(key,x),change:x?(x>0?'+':'\u2212')+k(Math.abs(x)):'No change',warn:key==='cash'&&now.cash<D.FLOOR}});
  if(i===0){
   v.insight=['The receipt matches invoice '+H.no+' of customer '+H.c+', which was '+late+' days late.','The customer still owes '+k(owed-e.amt)+' on '+WORDS[mine.length-1]+' invoices.'];
   v.step='Post the match and send the customer a statement.';
   v.why={rows:[['Bank line, receipt',k(e.amt)],['Invoice '+H.no+', due '+full(H.due),k(H.amt)],['Customer '+H.c+' balance before',k(owed)],['Customer '+H.c+' balance after',k(owed-e.amt)]]};
  }else if(i===1){
   v.insight=['The bill agrees with the order and the goods received.','Payables rise to '+k(now.ap)+' and the lowest cash week falls to '+k(now.low)+'.'];
   v.step='Approve the bill for the payment run of '+on(D.RUNS[1].date)+'.';
   v.why={rows:[['Order',k(e.amt)],['Goods received note',k(e.amt)],['Supplier bill',k(e.amt)],['Cost line',e.dr]]};
  }else if(i===2){
   v.insight=['The invoice follows the delivery record.','Receivables rise to '+k(now.ar)+' and the result for the year to '+k(now.result)+'.'];
   v.step='Send the invoice and set the first reminder date.';
   v.why={rows:[['Delivery record','Delivered'],['Price list, agreed price',k(e.amt)],['Customer invoice',k(e.amt)]]};
  }else if(i===RUN){
   var today=before.cash-e.amt;v.yes='Pay on '+on(D.RUNS[0].date);v.no='Pay today';
   if(paid){v.insight=['Cash is now '+k(D.FLOOR-now.cash)+' below the minimum.','It returns above it when the receipts of '+on(week1)+' arrive.'];v.step=''}
   else{v.insight=['Paying the run today would take cash to '+k(today)+', which is below the minimum of '+k(D.FLOOR)+'.','Customers are expected to pay '+k(expected)+' by '+on(week1)+'.'];v.step='Pay the run on '+on(D.RUNS[0].date)+', as planned.';v.wait=true;v.tag=dec[RUN]==='planned'?'Planned for '+on(D.RUNS[0].date):'Not posted';
    if(dec[RUN]==='planned')v.tiles.forEach(function(t){if(t.key==='cash'||t.key==='ap'){t.change='Run planned '+D.F.day(D.RUNS[0].date);t.tone='plan'}})}
   v.why={rows:[['Cash on hand before the run',k(before.cash)],['Payment run, '+D.RUNS[0].bills.length+' bills',k(e.amt)],['Cash if paid today',k(today)],['Minimum cash',k(D.FLOOR)],['Receipts expected by '+on(week1),k(expected)]]};
  }else if(i===4){
   v.insight=['Two joiners add '+k(e.amt)+' a month, or '+k(-e.d.next)+' over next year.','Headcount is '+heads+' against a budget of '+plan+'.'];
   v.step='Approve the payroll and review the hiring plan with the department.';
   v.why={tight:true,head:['Headcount','Actual','Budget'],rows:D.DEPT.map(function(n,j){return[n,actual[j],budget[j]]}).concat([['New joiners',JOINERS,''],['Total',heads,plan,'sum']])};
  }else{
   v.insight=['The renewal adds '+k(e.amt)+' to next year\u2019s result.','The forecast listed it as an opportunity with a likelihood of '+risk[1]+'%.'];
   v.step='Move it from the opportunities to the forecast.';
   v.why={rows:[['Risks and opportunities: '+risk[0].toLowerCase()+', '+risk[1]+'% likely',k(risk[2])],['Result next year before',k(before.next)],['Result next year after',k(now.next)]]};
  }
  return v}
 /* the lowest and highest value each tile can take on either path, so that the small lines never jump */
 var range={};KEYS.forEach(function(key){range[key]=[Infinity,-Infinity]});
 [{},{3:'paytoday'}].forEach(function(dec){for(var n=0;n<=E.length;n++){var s=stateAfter(n,dec);KEYS.forEach(function(key){range[key][0]=Math.min(range[key][0],s[key]);range[key][1]=Math.max(range[key][1],s[key])})}});
 range.cash[0]=Math.min(range.cash[0],D.FLOOR);
 return{n:E.length,view:view,stateAfter:stateAfter,range:range,floor:D.FLOOR,k:k,lowWeek:L.base.lowWeek}
}
if(typeof document==='undefined'){module.exports=model;return}

/* ================================ the screen ================================ */
var S=window.SITE,D=window.DATA,d=document;if(!S||!D)return;
var sec=d.querySelector('#reports.x-live');
if(sec)screen_(sec);
var brandSec=d.getElementById('brand');
if(brandSec&&window.BRAND)brand_(brandSec);

function screen_(el){
var $=function(s){return el.querySelector(s)},$$=function(s){return[].slice.call(el.querySelectorAll(s))};
var M=model(D),SVG='http://www.w3.org/2000/svg';
var board=$('.x-live-board'),wires=$('.x-live-wires'),cv=$('.x-live-atoms'),g=cv.getContext('2d'),loopText=$('.x-live-loop');
var src=$$('.x-live-src li'),star=$('.x-live-star'),joins=$('.x-live-joins'),dims=$$('.x-live-dim'),entries=$('.x-live-entries'),rows=$$('.x-live-rows p'),tag=$('.x-live-entries small'),postedEl=$('.x-live-posted b');
var tiles=$$('.x-live-tiles li'),tilesBox=$('.x-live-tiles'),card=$('.x-live-card'),front=$('.x-live-front'),back=$('.x-live-back'),support=$('.x-live-support'),text=$('.x-live-text'),stepBox=$('.x-live-step'),stepText=$('.x-live-step p'),wait=$('.x-live-wait');
var decide=$('.x-live-decide'),yes=$('.x-live-yes'),why=$('.x-live-why'),no=$('.x-live-no'),status=$('.x-live-status'),statusText=$('.x-live-status span'),held=$('.x-live-held');
var countEl=$('.x-live-count b'),whatEl=$('.x-live-what'),steps=$$('.x-live-steps button'),playBtn=$('.x-live-play'),nextBtn=$('.x-live-next'),out=$('.x-live-say-out'),ret=$('.x-live-return');

var cur=0,dec={},playing=true,started=false,view=null,whyOpen=false,ready=false;
/* ---- timers on the shared clock: they stand still while the screen is away or movement is paused ---- */
var clock=0,timers=[];
var later=function(sec,fn,group){timers.push({at:clock+sec,fn:fn,g:group})};
var drop=function(group){timers=timers.filter(function(t){return group&&t.g!==group})};
var finish=function(group){var due=timers.filter(function(t){return t.g===group}).sort(function(a,b){return a.at-b.at});timers=timers.filter(function(t){return t.g!==group});due.forEach(function(t){t.fn()})};

/* ---- figures that roll digit by digit ---- */
function odo(box,value){
 var old=box.getAttribute('data-v');if(old===value)return;box.setAttribute('data-v',value);
 var shape=value.replace(/\d/g,'0'),wrap=box.firstElementChild;
 if(!wrap||box.getAttribute('data-shape')!==shape){box.setAttribute('data-shape',shape);box.textContent='';
  wrap=d.createElement('span');wrap.className='x-live-odo';wrap.setAttribute('aria-hidden','true');
  var from=(old||value);while(from.length<value.length)from=' '+from;from=from.slice(-value.length);
  value.split('').forEach(function(c,i){var x=d.createElement('i');if(/\d/.test(c)){x.className='d';var s=d.createElement('span');for(var n=0;n<10;n++){var b=d.createElement('b');b.textContent=n;s.appendChild(b)}s.style.transform='translateY('+(-(/\d/.test(from[i])?+from[i]:0)*1.1)+'em)';x.appendChild(s)}else x.textContent=c;wrap.appendChild(x)});
  box.appendChild(wrap);var sr=d.createElement('span');sr.className='vh';box.appendChild(sr);void wrap.offsetWidth}
 var cells=wrap.children;value.split('').forEach(function(c,i){if(/\d/.test(c))cells[i].firstChild.style.transform='translateY('+(-c*1.1)+'em)'});
 box.lastElementChild.textContent=value}

/* ---- small lines: one step for each event since the start ---- */
function spark(li,key,i){
 var svg=li.querySelector('svg'),r=M.range[key],span=r[1]-r[0]||1,X=function(n){return 3+n*24},Y=function(v){return 36-(v-r[0])/span*32};
 var vals=[];for(var n=0;n<=i+1;n++)vals.push(M.stateAfter(n,dec)[key]);
 var p='M'+X(0)+' '+Y(vals[0]).toFixed(1);for(n=1;n<vals.length;n++)p+='H'+X(n)+'V'+Y(vals[n]).toFixed(1);
 var end=vals.length-1,ticks='';for(n=0;n<=M.n;n++)ticks+='M'+X(n)+' 39v-3';
 var h='<path class="area" d="'+p+'V39H3Z"/><path class="base" d="M3 39H147'+ticks+'"/>'+(key==='cash'?'<path class="min" d="M3 '+Y(M.floor).toFixed(1)+'H147"/>':'')+'<path class="line" d="'+p+'"/><path class="dot" d="M'+X(end)+' '+Y(vals[end]).toFixed(1)+'h.01"/>';
 svg.innerHTML=h}

function setTiles(v,quiet){
 v.tiles.forEach(function(t,j){var li=tiles[j];odo(li.querySelector('.x-live-fig'),t.text);
  var c=li.querySelector('.x-live-chg');c.className='x-live-chg '+t.tone+(t.delta&&t.tone!=='plan'?(t.delta>0?' up':' down'):'');c.textContent=t.change;
  spark(li,t.key,v.i);
  if(t.key==='cash'){li.classList.toggle('warn',t.warn);li.querySelector('.x-live-foot span').textContent=t.warn?'Below the minimum':'Minimum '+M.k(M.floor)}
  if(t.key==='low')li.querySelector('.x-live-foot span').textContent='Week '+M.lowWeek+' of 13';
  if(!quiet&&t.delta)pulse(li)})}
/* before an event lands: yesterday's figures, no change marked */
function calmTiles(v){v.tiles.forEach(function(t,j){var li=tiles[j];odo(li.querySelector('.x-live-fig'),M.k(v.before[t.key]));var c=li.querySelector('.x-live-chg');c.className='x-live-chg none';c.textContent='No change';spark(li,t.key,v.i-1);
 if(t.key==='cash'){var w=v.before.cash<M.floor;li.classList.toggle('warn',w);li.querySelector('.x-live-foot span').textContent=w?'Below the minimum':'Minimum '+M.k(M.floor)}})}
function pulse(li){if(S.still)return;li.classList.remove('pulse');void li.offsetWidth;li.classList.add('pulse')}

function setSource(v){src.forEach(function(li,j){li.classList.toggle('on',j===v.src)});hot(v.src)}
function setModel(v,typed){
 dims.forEach(function(x){x.classList.toggle('on',v.tables.indexOf(x.getAttribute('data-t'))>-1)});
 Array.prototype.forEach.call(joins.querySelectorAll('g'),function(x){var onIt=v.tables.indexOf(x.getAttribute('data-t'))>-1;x.setAttribute('class',onIt?'on':'');if(onIt)joins.appendChild(x)});
 entries.classList.toggle('wait',v.wait);tag.textContent=v.tag;postedEl.textContent=v.posted;
 if(!typed)writeRows(v,1)}
function writeRows(v,share){
 var total=v.rows.reduce(function(s,r){return s+r[0].length+r[1].length},0),left=Math.ceil(total*share);
 v.rows.forEach(function(r,j){var a=rows[j].children[0],b=rows[j].children[1],n=Math.max(0,Math.min(r[0].length,left));a.textContent=r[0].slice(0,n);left-=r[0].length;var m=Math.max(0,Math.min(r[1].length,left));b.textContent=r[1].slice(0,m);left-=r[1].length})}
function clearModel(){dims.forEach(function(x){x.classList.remove('on')});Array.prototype.forEach.call(joins.querySelectorAll('g'),function(x){x.setAttribute('class','')});rows.forEach(function(p){p.children[0].textContent='';p.children[1].textContent=''});tag.textContent='New entry';entries.classList.add('wait')}
function countBefore(v){postedEl.textContent=v.postedBefore}

function setInsight(v,animate){
 closeWhy(true);wait.hidden=true;text.textContent='';
 v.insight.forEach(function(s,j){var x=d.createElement('span');s.split(/(INV-\d+)/).forEach(function(part,n){if(!part)return;if(n%2){var nw=d.createElement('em');nw.textContent=part;x.appendChild(nw)}else x.appendChild(d.createTextNode(part))});if(animate)x.className='off';text.appendChild(x);if(j<v.insight.length-1)text.appendChild(d.createTextNode(' '))});
 stepText.textContent=v.step;stepBox.hidden=!v.step;stepBox.classList.toggle('off',!!animate);
 fillSupport(v.why);
 if(animate){var spans=text.querySelectorAll('span');Array.prototype.forEach.call(spans,function(x,j){later(.05+j*.5,function(){x.classList.remove('off')},'show')});later(.15+spans.length*.5,function(){stepBox.classList.remove('off')},'show')}}
function thinking(){closeWhy(true);text.textContent='';stepBox.hidden=true;wait.hidden=false}
function fillSupport(w){
 var t=d.createElement('table');if(w.tight)t.className='tight';
 var cap=t.createCaption();cap.textContent='Behind this insight';
 if(w.head){var tr=t.createTHead().insertRow();w.head.forEach(function(h,j){var c=d.createElement('th');c.scope='col';c.textContent=h;tr.appendChild(c)})}
 var body=t.createTBody();w.rows.forEach(function(r){var tr=body.insertRow(),sum=r[r.length-1]==='sum';if(sum)tr.className='sum';(sum?r.slice(0,-1):r).forEach(function(x,j){var c=d.createElement(j?'td':'th');if(!j)c.scope='row';c.textContent=x;tr.appendChild(c)})});
 support.textContent='';support.appendChild(t)}

function swapWhy(open){whyOpen=open;front.hidden=open;front.style.display=open?'none':'';back.hidden=!open;why.setAttribute('aria-expanded',open)}
function openWhy(){if(whyOpen)return;whyOpen=true;why.setAttribute('aria-expanded','true');
 var go=function(){swapWhy(true);card.classList.remove('turn');ret.focus({preventScroll:true})};
 if(S.still)go();else{card.classList.add('turn');setTimeout(go,230)}}
function closeWhy(now){if(!whyOpen)return;whyOpen=false;
 var go=function(){swapWhy(false);card.classList.remove('turn')};
 if(now||S.still)go();else{card.classList.add('turn');setTimeout(function(){go();why.focus({preventScroll:true})},230)}}

function setStatus(msg,done){statusText.textContent=msg;status.classList.remove('done');if(done){void status.offsetWidth;status.classList.add('done')}}
function statusFor(x){
 if(x==='planned')return'Planned for '+view.yes.replace('Pay on ','')+'. Approved by the finance manager';
 if(x==='paytoday')return'Paid today. Approved by the finance manager';
 if(x==='approve')return'Approved by the finance manager';
 if(x==='hold')return'Added to the list on hold';
 return'Waiting for your decision'}
function setDecision(){
 var x=dec[cur];yes.textContent=view.yes;no.textContent=view.no;
 yes.setAttribute('aria-disabled',!!x);no.setAttribute('aria-disabled',!!x);why.setAttribute('aria-expanded',whyOpen);
 setStatus(statusFor(x),x&&x!=='hold')}
function setHeld(){var list=[];for(var j=0;j<M.n;j++)if(dec[j]==='hold')list.push(M.view(j,dec).what);
 held.hidden=!list.length;if(list.length){held.querySelector('b').textContent=list.length;held.setAttribute('data-tip',list.join('<br>'));held.setAttribute('aria-label','On hold '+list.length+': '+list.join(', '))}}
function setBar(v){countEl.textContent=v.i+1;whatEl.textContent=v.what;steps.forEach(function(b,j){if(j===v.i)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');b.classList.toggle('done',j<v.i);b.setAttribute('aria-label','Event '+(j+1)+': '+M.view(j,{}).what)})}
function setPlay(){playBtn.classList.toggle('paused',!playing);playBtn.querySelector('span').textContent=playing?'Pause':'Play';playBtn.hidden=S.still}

/* the whole event at once: paused movement, and any press that should not wait */
function show(){view=M.view(cur,dec);setBar(view);setSource(view);setModel(view);setTiles(view,true);setInsight(view,false);setDecision();setHeld()}
/* the event as it happens */
function arrive(i){
 cur=i;drop();atoms.length=0;
 if(S.still){show();return}
 view=M.view(cur,dec);var v=view;
 setBar(v);setHeld();calmTiles(v);clearModel();countBefore(v);thinking();setDecision();setSource(v);
 yes.setAttribute('aria-disabled','true');no.setAttribute('aria-disabled','true');setStatus('The entry is arriving',false);
 send('src'+v.src,.6);
 later(.6,function(){setModel(v,true);var n=0,N=16;var type=function(){n++;writeRows(v,n/N);if(n<N)later(.045,type,'show')};type()},'show');
 later(1.75,function(){send('out0',.5);send('out1',.5);send('out2',.5)},'show');
 later(2.15,function(){writeRows(v,1);setTiles(v,true);v.tiles.forEach(function(t,j){if(t.delta)pulse(tiles[j])})},'show');
 later(2.8,function(){send('ai',.5)},'show');
 later(3.2,function(){setInsight(v,true)},'show');
 later(4.4,function(){setDecision();if(playing)later(4,function(){approve(true)},'auto')},'show')}
function settle(){finish('show');writeRows(view,1);Array.prototype.forEach.call(text.querySelectorAll('.off'),function(x){x.classList.remove('off')});stepBox.classList.remove('off');drop('show')}

function say(){out.textContent='Event '+(cur+1)+' of '+M.n+'. '+view.what+'. '+view.insight.join(' ')+(view.step?' Suggested step: '+view.step:'')}
function next(){var i=(cur+1)%M.n;if(!i)dec={};arrive(i)}
/* the decision goes back to the model, then the forecast tiles answer */
function feedback(){
 var done=function(){pulse(tiles[4]);pulse(tiles[5]);if(playing)later(1.3,next,'auto')};
 if(S.still)return;
 send('ai2',.25);later(.15,function(){send('loop',1.2,done)},'back')}
function approve(auto){
 if(!auto){stop();settle()}
 if(dec[cur])return;
 closeWhy(true);dec[cur]=cur===RUN?'planned':'approve';
 view=M.view(cur,dec);setModel(view);if(cur===RUN)setTiles(view,true);setDecision();
 if(!auto)out.textContent=statusFor(dec[cur])+'.';
 feedback()}
function payToday(){
 stop();settle();if(dec[cur])return;
 closeWhy(true);dec[cur]='paytoday';view=M.view(cur,dec);
 setModel(view);setTiles(view,false);setInsight(view,!S.still);setDecision();say();feedback()}
function hold(){
 stop();settle();if(dec[cur])return;
 closeWhy(true);dec[cur]='hold';setDecision();setHeld();out.textContent=view.what+'. Added to the list on hold.';
 if(S.still){next();say()}else later(1.4,function(){next()},'auto')}
function stop(){playing=false;drop('auto');setPlay();if(!started){started=true;show()}}
/* before the screen has been seen: yesterday's figures, waiting for the first entry */
function prime(){view=M.view(0,dec);setBar(view);calmTiles(view);clearModel();countBefore(view);thinking();setDecision();
 yes.setAttribute('aria-disabled','true');no.setAttribute('aria-disabled','true');setStatus('The entry is arriving',false);src.forEach(function(li){li.classList.remove('on')});hot(-1)}

yes.addEventListener('click',function(){approve(false)});
no.addEventListener('click',function(){if(cur===RUN)payToday();else hold()});
why.addEventListener('click',function(){stop();settle();setDecision();openWhy()});
ret.addEventListener('click',function(){closeWhy(false)});
playBtn.addEventListener('click',function(){
 if(playing){stop();return}
 playing=true;started=true;setPlay();
 if(dec[cur]){next()}else if(!timers.some(function(t){return t.g==='show'})){closeWhy(true);later(.8,function(){approve(true)},'auto')}});
nextBtn.addEventListener('click',function(){stop();started=true;next();say()});
steps.forEach(function(b,j){b.addEventListener('click',function(){stop();started=true;for(var k in dec)if(+k>=j)delete dec[k];arrive(j);say()})});

/* ---------------- lines and atoms ---------------- */
var paths={},atoms=[],W=0,H=0,hotSrc=0;
function path(){var pts=[],d_='',x=0,y=0;var o={
  M:function(a,b){d_+='M'+f(a)+' '+f(b);x=a;y=b;pts.push([a,b]);return o},
  L:function(a,b){d_+='L'+f(a)+' '+f(b);var n=Math.max(1,Math.ceil(Math.hypot(a-x,b-y)/8));for(var i=1;i<=n;i++)pts.push([x+(a-x)*i/n,y+(b-y)*i/n]);x=a;y=b;return o},
  C:function(a,b,c,e,u,v){d_+='C'+[a,b,c,e,u,v].map(f).join(' ');for(var i=1;i<=24;i++){var t=i/24,m=1-t;pts.push([m*m*m*x+3*m*m*t*a+3*m*t*t*c+t*t*t*u,m*m*m*y+3*m*m*t*b+3*m*t*t*e+t*t*t*v])}x=u;y=v;return o},
  Q:function(a,b,u,v){d_+='Q'+[a,b,u,v].map(f).join(' ');for(var i=1;i<=8;i++){var t=i/8,m=1-t;pts.push([m*m*x+2*m*t*a+t*t*u,m*m*y+2*m*t*b+t*t*v])}x=u;y=v;return o},
  done:function(extra){var len=[0];for(var i=1;i<pts.length;i++)len[i]=len[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);var p={d:d_,pts:pts,len:len,total:len[len.length-1]||1};for(var k in extra)p[k]=extra[k];return p}};return o}
var f=function(n){return Math.round(n*10)/10};
function at(p,s){var l=p.len,lo=0,hi=l.length-1;while(hi-lo>1){var m=(lo+hi)>>1;if(l[m]<s)lo=m;else hi=m}var t=(s-l[lo])/((l[hi]-l[lo])||1),a=p.pts[lo],b=p.pts[hi];return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]}
/* positions inside the board, free of any transform */
function box(e){var x=0,y=0,n=e;while(n&&n!==board){x+=n.offsetLeft;y+=n.offsetTop;n=n.offsetParent}return{l:x,t:y,w:e.offsetWidth,h:e.offsetHeight,r:x+e.offsetWidth,b:y+e.offsetHeight,cx:x+e.offsetWidth/2,cy:y+e.offsetHeight/2}}
var bend=function(a,b,c,e){var m=(c-a)*.55;return path().M(a,b).C(a+m,b,c-m,e,c,e)};

function drawJoins(){
 var w=star.offsetWidth,h=star.offsetHeight;joins.setAttribute('viewBox','0 0 '+w+' '+h);
 var en={l:entries.offsetLeft,t:entries.offsetTop,w:entries.offsetWidth,h:entries.offsetHeight};
 joins.textContent='';
 dims.forEach(function(e){var cx=Math.max(en.l+20,Math.min(en.l+en.w-20,e.offsetLeft+e.offsetWidth/2)),top=e.offsetTop<en.t;
  var a=top?e.offsetTop+e.offsetHeight:e.offsetTop,b=top?en.t:en.t+en.h,s=top?1:-1;
  var gr=d.createElementNS(SVG,'g');gr.setAttribute('data-t',e.getAttribute('data-t'));
  var p=d.createElementNS(SVG,'path');
  /* one at the table, many at the entries */
  p.setAttribute('d','M'+f(cx)+' '+a+'V'+b+'M'+f(cx-6)+' '+(a+6*s)+'h12M'+f(cx-7)+' '+b+'L'+f(cx)+' '+(b-11*s)+'L'+f(cx+7)+' '+b);
  gr.appendChild(p);joins.appendChild(gr)});
 /* joins of the tables that are lit stay lit after a redraw */
 dims.forEach(function(m){if(!m.classList.contains('on'))return;var x=joins.querySelector('g[data-t="'+m.getAttribute('data-t')+'"]');x.setAttribute('class','on');joins.appendChild(x)})}

function layout(){
 W=board.offsetWidth;H=board.offsetHeight;if(!W||!H)return;
 var dpr=Math.min(1.5,window.devicePixelRatio||1);cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);g.setTransform(dpr,0,0,dpr,0,0);
 wires.setAttribute('viewBox','0 0 '+W+' '+H);
 drawJoins();
 var one=matchMedia('(max-width:700px)').matches,two=!one&&matchMedia('(max-width:1180px)').matches;
 var en=box(entries),panel=box($('.x-live-panel')),tl=box(tilesBox),aic=box(card),de=box(decide),ey=en.cy;
 var srcB=src.map(box),tb=tiles.map(box);
 paths={};
 if(one){
  /* one line down the left edge; each step hangs from it */
  var heads=$$('.x-live-board h3 i').slice(0,4).map(box),x=heads[0].cx,y1=heads[0].cy,y2=heads[1].cy,y3=heads[2].cy,y4=heads[3].cy,y5=box($('.x-live-decide h3')).cy;
  var seg=function(a,b){return path().M(x,a).L(x,b)};
  for(var i=0;i<5;i++)paths['src'+i]=seg(y1,y2).done({hide:i>0});
  paths.out0=seg(y2,y3).done();paths.ai=seg(y3,y4).done();
  paths.ai2=path().M(x,y4).L(x,y5-14).Q(x,y5,x+14,y5).L(de.l,y5).done();
  paths.loop=path().M(de.l,y5).L(x+14,y5).Q(x,y5,x,y5-14).L(x,y2).done({ghost:true});
  loopText.style.cssText='';
 }else if(two){
  src.forEach(function(_,i){var s=srcB[i];paths['src'+i]=bend(s.r,s.cy,panel.l,ey).L(en.l,ey).done({in:1})});
  var x2=tl.l+tl.w*.76,y0=panel.b,y9=tl.t;
  paths.out0=path().M(x2,y0).L(x2,y9).done();
  paths.ai=bend(tl.r,tb[3].cy,aic.l,tb[3].cy).done();
  paths.ai2=path().M(aic.cx,aic.b).L(aic.cx,de.t).done();
  var rx=de.r+13;
  paths.loop=path().M(de.r,de.cy).L(rx-8,de.cy).Q(rx,de.cy,rx,de.cy-8).L(rx,ey+8).Q(rx,ey,rx-8,ey).L(panel.r,ey).done({ret:true});
  el.style.setProperty('--loop-y',(panel.b+15)+'px');
 }else{
  src.forEach(function(_,i){var s=srcB[i];paths['src'+i]=bend(s.r,s.cy,panel.l,ey).L(en.l,ey).done()});
  var rowsY=[tb[0].cy,tb[2].cy,tb[4].cy];
  rowsY.forEach(function(y,j){paths['out'+j]=path().M(en.r,ey).L(panel.r,ey).C(panel.r+(tl.l-panel.r)*.55,ey,tl.l-(tl.l-panel.r)*.55,y,tl.l,y).done()});
  var ay=aic.cy;
  rowsY.forEach(function(y,j){var p=bend(tl.r,y,aic.l,ay).done();paths[j?'ai_'+j:'ai']=p});
  paths.ai2=path().M(aic.cx,aic.b).L(aic.cx,de.t).done();
  var ly=H-10,mx=panel.cx;
  paths.loop=path().M(de.cx,de.b).L(de.cx,ly-14).Q(de.cx,ly,de.cx-14,ly).L(mx+14,ly).Q(mx,ly,mx,ly-14).L(mx,panel.b).done({ret:true});
  loopText.style.left=((mx+de.cx)/2)+'px';loopText.style.top=(ly-10)+'px';loopText.style.bottom='auto';
 }
 wires.textContent='';
 Object.keys(paths).forEach(function(key){var p=paths[key];if(p.hide||p.ghost)return;var e=d.createElementNS(SVG,'path');e.setAttribute('d',p.d);if(p.ret)e.setAttribute('class','ret');p.el=e;wires.appendChild(e)});
 hot(hotSrc);
 if(S.still||!ticking)paint(clock)}
function hot(i){hotSrc=i;for(var j=0;j<5;j++){var p=paths['src'+j];if(p&&p.el){p.el.setAttribute('class',j===i?'hot':'');if(j===i)wires.appendChild(p.el)}}}
function send(key,dur,then){if(!paths[key]){if(then)then();return}atoms.push({key:key,t0:clock,dur:dur,then:then})}
/* quiet traffic on every line, both ways, and the atom of the event on top */
function paint(t){
 g.clearRect(0,0,W,H);
 var i=0;for(var key in paths){var p=paths[key];i++;if(p.hide||p.ghost)continue;
  var back=p.ret?false:key==='src4'||key==='src1'||key==='out1',n=Math.max(1,Math.round(p.total/170)),gap=(p.total+40)/n;
  g.fillStyle=p.ret?'rgba(19,37,63,.75)':'rgba(51,94,139,.55)';
  for(var j=0;j<n;j++){var s=(t*26+j*gap+i*47)%(p.total+40)-20;if(s<0||s>p.total)continue;if(back)s=p.total-s;var q=at(p,s);g.beginPath();g.arc(q[0],q[1],2.6,0,6.2832);g.fill()}
  if(key==='src0'||key==='ai'){var s2=p.total-((t*19+i*31)%(p.total+60));if(s2>0){var q2=at(p,s2);g.fillStyle='rgba(143,163,184,.9)';g.beginPath();g.arc(q2[0],q2[1],2,0,6.2832);g.fill()}}}
 for(var a=atoms.length-1;a>=0;a--){var x=atoms[a],k=(t-x.t0)/x.dur,pp=paths[x.key];if(!pp||k>=1){atoms.splice(a,1);if(x.then)x.then();continue}
  var e=S.io(Math.max(0,k));for(var m=3;m>=0;m--){var ee=Math.max(0,e-m*.045),pt=at(pp,ee*pp.total);g.fillStyle=m?'rgba(19,37,63,'+(.22-m*.055)+')':'#13253f';g.beginPath();g.arc(pt[0],pt[1],m?5.5-m:6,0,6.2832);g.fill();if(!m){g.strokeStyle='#fff';g.lineWidth=2;g.stroke()}}}}

/* ---------------- start ---------------- */
var ticking=false;
function init(){if(ready)return;ready=true;view=M.view(cur,dec);tiles.forEach(function(li){var f_=li.querySelector('.x-live-fig');f_.setAttribute('data-v',f_.textContent.trim())});if(S.still)show();else prime();setPlay()}
var startIt=function(){if(started||S.still)return;started=true;if(playing){later(.5,function(){arrive(0)},'auto')}};
S.scene(el,{
 init:function(){init();layout()},
 resize:function(){init();layout()},
 tick:function(t,dt){ticking=true;clock+=dt;
  for(var i=0;i<timers.length;i++){if(timers[i].at<=clock){var x=timers.splice(i,1)[0];i=-1;x.fn()}}
  paint(clock)},
 draw:function(){init();paint(clock)}
});
new IntersectionObserver(function(e){if(e[e.length-1].intersectionRatio>=.3||e[e.length-1].intersectionRect.height>innerHeight*.45){init();startIt()}},{threshold:[0,.1,.2,.3,.4,.6,.8,1]}).observe(board);
S.onStill(function(v){if(!ready)return;if(v){drop();atoms.length=0;card.classList.remove('turn');show();setPlay();requestAnimationFrame(layout)}else{setPlay();if(!started){startIt()}else if(playing){if(dec[cur])later(1,next,'auto');else later(2.5,function(){approve(true)},'auto')}}});
init();
if(d.fonts)d.fonts.ready.then(function(){layout()});
addEventListener('load',function(){layout()});
var rt;addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(layout,90)});
}

/* ================================ your brand on the reports ================================ */
function brand_(el){
var B=window.BRAND,$=function(s){return el.querySelector(s)},$$=function(s){return[].slice.call(el.querySelectorAll(s))};
var docs=$('.x-live-docs'),name=$('#x-live-name'),sw=$$('.x-live-swatches button'),own=$('.x-live-own input'),ownBox=$('.x-live-own'),file=$('.x-live-logo input[type=file]'),pick=$('.x-live-pick'),err=$('.x-live-err');
var c=D.cash(),w=D.wc(11),k=function(x){return D.F.k(x)},figs={cash:k(D.CASH0),ar:k(w.ar),low:k(c.low),floor:k(c.floor)};
$$('[data-b]').forEach(function(x){x.textContent=figs[x.getAttribute('data-b')]});
sw.forEach(function(b,i){var p=B.presets[i];if(!p)return;b.style.setProperty('--sw',p[1]);b.lastChild.textContent=p[0]});
var shown=null;
function colours(o){var col=o.color||'#13253f',st=getComputedStyle(d.documentElement);
 return{bc:col,bo:o.color?st.getPropertyValue('--brand-on').trim()||'#fff':'#fff',bt:o.color?st.getPropertyValue('--brand-text').trim()||col:'#13253f'}}
function chart(box){
 var mini=box.classList.contains('x-live-mini'),W=box.clientWidth,H=box.clientHeight;if(!W||!H)return;
 var vals=c.close,max=Math.ceil(Math.max.apply(0,vals)/5e5)*5e5,left=mini?0:40,top=6,bot=mini?2:22,ih=H-top-bot,iw=W-left,step=iw/vals.length,bw=Math.max(3,step*(mini?.68:.64));
 var Y=function(v){return top+ih-v/max*ih},h='<svg width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" aria-hidden="true">';
 if(!mini)for(var v=0;v<=max;v+=5e5)h+='<path class="grid" d="M'+left+' '+Y(v).toFixed(1)+'H'+W+'"/><text x="'+(left-6)+'" y="'+(Y(v)+5).toFixed(1)+'" text-anchor="end">'+D.F.k(v,0)+'</text>';
 vals.forEach(function(v,i){h+='<rect class="bar-w" x="'+(left+i*step+(step-bw)/2).toFixed(1)+'" y="'+Y(v).toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+(ih+top-Y(v)).toFixed(1)+'"/>';
  if(!mini&&(i===0||i===6||i===12))h+='<text x="'+(left+i*step+step/2).toFixed(1)+'" y="'+(H-3)+'" text-anchor="'+(i===12?'end':i?'middle':'start')+'">'+D.F.day(c.weeks[i])+'</text>'});
 h+='<path class="floor" d="M'+left+' '+Y(c.floor).toFixed(1)+'H'+W+'"/>';
 box.innerHTML=h+'</svg>'}
var charts=function(){$$('.x-live-docs>div:not(.x-live-wipe) .x-live-chart').forEach(chart)};
function apply(o){
 var x=colours(o),wipe=shown!==null&&shown!==x.bc&&!S.still;
 if(wipe){Array.prototype.forEach.call(docs.querySelectorAll('.x-live-wipe'),function(e){e.remove()});
  var over=d.createElement('div');over.className='x-live-wipe';over.setAttribute('aria-hidden','true');
  ['--bc','--bo','--bt'].forEach(function(p){over.style.setProperty(p,docs.style.getPropertyValue(p)||getComputedStyle(docs).getPropertyValue(p))});
  Array.prototype.forEach.call(docs.children,function(e){over.appendChild(e.cloneNode(true))});
  docs.appendChild(over);over.addEventListener('animationend',function(){over.remove()});setTimeout(function(){over.remove()},800)}
 shown=x.bc;docs.style.setProperty('--bc',x.bc);docs.style.setProperty('--bo',x.bo);docs.style.setProperty('--bt',x.bt);
 $$('.x-live-docs>div:not(.x-live-wipe) .x-live-mark').forEach(function(m){var im=m.querySelector('img'),sp=m.querySelector('span');
  if(o.logo){if(im.getAttribute('src')!==o.logo)im.src=o.logo;im.hidden=false;im.alt=''}else{im.hidden=true;im.removeAttribute('src')}
  sp.textContent=o.name.trim()||'Your company';sp.hidden=!!o.logo&&!o.name.trim()});
 if(d.activeElement!==name&&name.value!==o.name)name.value=o.name;
 var hit=false;sw.forEach(function(b,i){var on=!!o.color&&B.presets[i]&&B.presets[i][1].toLowerCase()===o.color.toLowerCase();hit=hit||on;b.setAttribute('aria-pressed',on)});
 ownBox.classList.toggle('on',!!o.color&&!hit);own.value=o.color||'#13253f'}
name.addEventListener('input',function(){B.set({name:name.value})});
sw.forEach(function(b,i){b.addEventListener('click',function(){B.set({color:B.presets[i][1]})})});
own.addEventListener('input',function(){B.set({color:own.value})});
pick.addEventListener('click',function(){err.textContent='';file.click()});
file.addEventListener('change',function(){var f_=file.files[0];if(!f_)return;B.file(f_,function(m){err.textContent=m||'';file.value=''})});
$('.x-live-reset').addEventListener('click',function(){err.textContent='';name.value='';B.reset()});
B.on(apply);
var ro=new ResizeObserver(function(){charts()});$$('.x-live-docs .x-live-chart').forEach(function(x){ro.observe(x)});
if(d.fonts)d.fonts.ready.then(charts);
}
})();
