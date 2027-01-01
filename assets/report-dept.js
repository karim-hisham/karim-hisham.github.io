/* Reports 3 and 9: Departments and the Closing calendar.
   The models are plain functions (DP, and PL.close) so that every total can be recomputed in node; the drawing follows them.
   Needs data.js, data-more.js, close.js, rules.js and report-kit.js; load after report-plan.js. Styles: report-dept.css. */
(function(root){
'use strict';
if(typeof module!=='undefined'&&typeof require!=='undefined'){if(!root.DATA)require('./data.js');if(!root.DATA.dept)require('./data-more.js');if(!root.CLOSE)require('./close.js');if(!root.RULES)require('./rules.js');if(!root.RK)require('./report-kit.js')}
var D=root.DATA,RK=root.RK,CLOSE=root.CLOSE,RULES=root.RULES,F=D.F,sum=RK.sum,k=RK.k,AS_AT=D.AS_AT;
var PL=root.PL=root.PL||{},DP=root.DP={};
var MONTH=['January','February','March','April','May','June','July','August','September','October','November','December'],MON=D.MON;
var range=function(n){var a=[],i;for(i=0;i<n;i++)a.push(i);return a};
var word=function(n){return n<=10?RK.WORDS[n]:String(n)};
var cap=function(s){return s.charAt(0).toUpperCase()+s.slice(1)};
var list=function(a){return a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1]};
var flat=function(x){return Math.abs(x)<50};
/* over (under): the spend convention, actual less budget */
var ou=DP.ou=function(x){return flat(x)?'0.0':x>0?'+'+k(x):'('+k(-x)+')'};
var pc=function(x){if(x===null||!isFinite(x))return'';var s=(Math.abs(x)*100).toFixed(1)+'%';return parseFloat(s)===0?s:x>0?'+'+s:'('+s+')'};

/* ====================================================================== departments */
DP.COL=['#2f5f94','#c98f2b','#2a9d84','#c8644c','#8d7fcb','#7a8f2e'];
DP.CMP={budget:'Budget',f2:'Forecast 9+3'};
/* cost by department and line. The 9+3 forecast is nine months of actual and three months of forecast, department by department */
DP.split=function(s,a,z){if(s!=='f2')return D.dept(s,a,z);
 var x=a<=8?D.dept('actual',a,Math.min(z,8)):null,y=z>=9?D.dept('f2',Math.max(a,9),z):null;
 return D.DEPT.map(function(_,d){return D.LINES.map(function(_,i){return(x?x[d][i]:0)+(y?y[d][i]:0)})})};
var costs=function(s,a,z){return sum(D.pl(s,a,z).cost)};
DP.model=function(o){o=o||{};var period=o.period||'ytd',month=o.month===undefined?11:o.month,cmp=o.cmp||'budget',sel=o.dept===undefined||o.dept==='all'?null:+o.dept;
 var a=period==='month'?month:0,z=period==='year'?11:month;
 var A=DP.split('actual',a,z),C=DP.split(cmp,a,z),B=DP.split('budget',a,z),toDate=DP.split('actual',0,z),full=DP.split('budget',0,11);
 var mA=range(12).map(function(m){return DP.split('actual',m,m)}),mC=range(12).map(function(m){return DP.split(cmp,m,m)});
 var depts=D.DEPT.map(function(name,d){
  var lines=D.LINES.map(function(n,i){return{i:i,name:n,act:A[d][i],cmp:C[d][i],bud:B[d][i],gap:A[d][i]-C[d][i]}});
  var act=sum(lines,'act'),c=sum(lines,'cmp'),gap=act-c,dir=gap<0?-1:1;
  var same=lines.filter(function(l){return l.gap*dir>=50}).sort(function(p,q){return(q.gap-p.gap)*dir});
  var opp=lines.filter(function(l){return l.gap*dir<=-50}).sort(function(p,q){return(p.gap-q.gap)*dir});
  var hm=sum(D.HEADS.actual[d].slice(a,z+1)),hb=sum(D.HEADS.budget[d].slice(a,z+1));
  return{d:d,name:name,color:DP.COL[d],act:act,cmp:c,bud:sum(B[d]),gap:gap,pct:c?gap/c:null,lines:lines,main:same[0]||null,other:opp[0]||null,
   months:range(12).map(function(m){return sum(mA[m][d])}),marks:range(12).map(function(m){return sum(mC[m][d])}),
   heads:D.HEADS.actual[d][z],headsBud:D.HEADS.budget[d][z],used:sum(toDate[d])/sum(full[d]),usedAmt:sum(toDate[d]),year:sum(full[d]),
   cpp:A[d][1]/hm,cppBud:C[d][1]/hb}});
 var pick=sel===null?depts:[depts[sel]];
 var over=depts.filter(function(x){return x.gap>=50}).sort(function(p,q){return q.gap-p.gap})[0]||null;
 var under=depts.filter(function(x){return x.gap<=-50}).sort(function(p,q){return p.gap-q.gap})[0]||null;
 var m={period:period,month:month,cmp:cmp,sel:sel,a:a,z:z,depts:depts,pick:pick,over:over,under:under,flat:depts.every(function(x){return flat(x.gap)}),
  act:sum(depts,'act'),cmpTot:sum(depts,'cmp'),budTot:sum(depts,'bud'),notes:z===11&&cmp==='budget'};
 m.gap=m.act-m.cmpTot;
 var revAct=D.pl('actual',0,z).revenue,revYear=D.pl('budget',0,11).revenue;
 m.caps={gone:(z+1)/12,used:sum(pick,'usedAmt')/sum(pick,'year'),usedAmt:sum(pick,'usedAmt'),year:sum(pick,'year'),rev:revAct/revYear,revAct:revAct,revYear:revYear,heads:sum(pick,'heads'),headsBud:sum(pick,'headsBud')};
 m.caps.on=m.caps.used<=m.caps.gone+.01+1e-9;
 var lineTot=sum(D.LINES.map(function(_,i){return sum(A.map(function(r){return r[i]}))}));
 var heads=D.DEPT.map(function(_,d){return D.HEADS.actual[d][z]}),headTot=sum(D.HEADS.actual.map(function(h){return h[z]}));
 m.ties=[{left:'Departments in total',a:m.act,right:'costs in the profit and loss',b:costs('actual',a,z)},
  {left:'Cost lines in total',a:lineTot,right:'costs in the profit and loss',b:costs('actual',a,z)},
  {left:'Budget of the departments',a:m.budTot,right:'budget in the profit and loss',b:costs('budget',a,z)}];
 if(cmp==='f2')m.ties.push({left:'Forecast of the departments',a:m.cmpTot,right:'forecast in the profit and loss',b:costs('f2',a,z)});
 m.ties.push({left:'Headcount '+heads.join(' + '),a:sum(heads),right:'people in total',b:headTot,expr:true,fmt:function(x){return String(x)}});
 return m};
DP.span=function(m){return m.a===m.z?MONTH[m.a]+' 2026':m.z===11?'2026':'January to '+MONTH[m.z]+' 2026'};
var cmpWord=function(m){return m.cmp==='budget'?'budget':'forecast'};
var lead=function(m){return m.period==='month'?'In '+MONTH[m.z]+', ':m.z<11?'From January to '+MONTH[m.z]+', ':''};
/* a line moving against the gap is worth naming when it is at least a quarter of the gap */
var against=function(x){return x.other&&Math.abs(x.other.gap)>=.25*Math.abs(x.gap)?x.other:null};
var side=function(v){return v>0?' above':' below'};
DP.finding=function(m){var w=cmpWord(m),pre=lead(m),x;
 if(m.sel===null){
  if(m.flat)return'For '+DP.span(m)+' the actual cost of every department equals its '+w+(m.cmp==='f2'?', because those months are already actual in it':'');
  if(m.over&&m.under)return pre+m.over.name+' spent '+k(m.over.gap)+' more than its '+w+'; '+m.under.name+' stayed '+k(-m.under.gap)+' below';
  if(m.over)return pre+m.over.name+' spent '+k(m.over.gap)+' more than its '+w+'; no department stayed below it';
  return pre+(pre?'no':'No')+' department spent more than its '+w+'; '+m.under.name+' stayed '+k(-m.under.gap)+' below'}
 x=m.depts[m.sel];var s=pre+x.name+' cost '+k(x.act)+', which is ';
 if(flat(x.gap))return s+'in line with the '+w;
 s+=k(Math.abs(x.gap))+side(x.gap)+' the '+w;var o=against(x);
 if(o)return s+', although '+o.name+' is '+k(Math.abs(o.gap))+side(o.gap)+' it';
 return x.main?s+', mainly from '+x.main.name:s};
DP.insight=function(m){var w=cmpWord(m),x=m.sel!==null?m.depts[m.sel]:m.over||m.under,none='No decision is needed for this period.';
 if(m.sel===null&&m.flat)return{text:'The actual cost of every department equals its '+w+(m.cmp==='f2'?', because these months are already actual in it.':'.'),step:none,d:null};
 if(m.sel===null&&!m.over){return{text:'No department is above its '+w+'. '+x.name+' is furthest below it, '+k(-x.gap)+(x.main?', mainly in '+x.main.name:'')+'.',step:none,d:x.d}}
 var o=against(x),text,step;
 if(flat(x.gap))text=x.name+' is in line with its '+w+' for '+DP.span(m)+'.';
 else text=x.name+' is '+k(Math.abs(x.gap))+side(x.gap)+' its '+w+(x.main?', mainly in '+x.main.name:'')+(o?', although '+o.name+' is '+k(Math.abs(o.gap))+side(o.gap)+' it':'')+'.';
 if(m.notes){var r=D.REASON[x.d];text+=' The budget owner’s note'+(r[2]==='No decision needed.'||x.main&&x.main.name===r[0]?'':' on '+r[0])+': '+r[1];step=r[2]}
 else step=flat(x.gap)?none:'Ask the budget owner for a note on this gap.';
 return{text:text,step:step,d:x.d}};
/* notes and decisions, the widest overspend first */
DP.notes=function(m){return m.pick.slice().sort(function(p,q){return q.gap-p.gap}).map(function(x){var r=D.REASON[x.d],from=[];
 if(x.main)from.push(x.main.name+' '+ou(x.main.gap));var o=against(x);if(o)from.push(o.name+' '+ou(o.gap));
 return{d:x.d,name:x.name,color:x.color,gap:x.gap,from:from.length?from.join(', '):'No line differs',note:m.notes?r[1]:'No note yet',ask:m.notes?r[2]:flat(x.gap)?'No decision needed.':'Ask the budget owner for a note on this gap.',owner:'Head of department'}})};

/* ====================================================================== closing calendar */
DP.START={month:4,quarter:6,year:5};
var FROM=[[/VAT/,'Payables and receivables'],[/Wages|Pension|Social insurance|PAYE/,'Payroll'],[/Withholding/,'Payables'],[/E-invoicing/,'Receivables'],[/./,'Full close']];
var COUNTRY={uae:'UAE',ksa:'Saudi Arabia',uk:'United Kingdom'};
DP.filings=function(n){return RULES.dates(null,null).slice(0,n||6).map(function(x){return{date:x.day+' '+MON[x.month-1]+' 2027',country:COUNTRY[x.m],what:x.what,from:FROM.filter(function(f){return f[0].test(x.what)})[0][1]}})};
/* the eight balances behind the month-end review; cash, receivables and payables come from the data, the rest are invented for this sample */
var balances=function(){var cash=D.cash(),ag=D.aging(AS_AT);
 var bal=[
  {id:'cash',name:'Cash and bank',ledger:D.CASH0,support:cash.open,from:'Bank statements'},
  {id:'ar',name:'Receivables',ledger:RK.ledger(AS_AT),support:ag.total,from:'Open invoice list'},
  {id:'pre',name:'Prepayments',ledger:214600,support:214600,from:'Prepayment schedule'},
  {id:'fa',name:'Fixed assets',ledger:1186400,support:1186400,from:'Asset register'},
  {id:'ap',name:'Payables',ledger:D.AP_LEDGER,support:D.AP_LISTING,from:'Supplier listing',reason:'One invoice received after cut-off'},
  {id:'acc',name:'Accruals',ledger:486900,support:486900,from:'Accrual schedule'},
  {id:'tax',name:'Taxes',ledger:215200,support:215200,from:'Tax returns'},
  {id:'lease',name:'Leases',ledger:655300,support:655300,from:'Lease schedule'}];
 bal.forEach(function(b){b.diff=b.ledger-b.support;b.ok=Math.abs(b.diff)<50});return bal};
DP.cal=function(plan,day){var P=CLOSE.plans[plan],at=CLOSE.at(plan,day),bal=balances(),cash=D.cash(),ag=D.aging(AS_AT),ap=bal[4];
 var n={done:at.done,review:at.review,wait:at.wait};
 var owners=[];at.steps.forEach(function(s){if(owners.indexOf(s.who)<0)owners.push(s.who)});owners.sort();
 var m={plan:plan,day:day,P:P,n:n,ai:at.ai,total:at.total,steps:at.steps,owners:owners,bal:bal,open:bal.filter(function(b){return!b.ok}).length,days:D.CLOSEDAYS};
 var count=function(x){return String(x/1000)};
 m.ties=[{left:'Done '+n.done+' + in review '+n.review+' + waiting '+n.wait,a:(n.done+n.review+n.wait)*1000,right:'tasks in the calendar',b:at.total*1000,expr:true,fmt:count},
  {left:'Cash in the ledger',a:D.CASH0,right:'opening cash of the forecast',b:cash.open},
  {left:'Receivables in the ledger',a:bal[1].ledger,right:'aging total',b:ag.total},
  {left:'Payables '+k(ap.ledger)+' − listing '+k(ap.support),a:ap.ledger-ap.support,right:'difference on the open point',b:ap.diff,expr:true}];
 /* finished tasks by day: done stops at the chosen day, the plan runs to the end */
 m.planned=range(P.n).map(function(i){return P.steps.filter(function(s){return s.end<=i+1}).length});
 m.doneLine=range(P.n).map(function(i){return i+1<day?m.planned[i]:i+1===day?n.done:null});
 m.load=owners.map(function(o){return{who:o,days:range(P.n).map(function(i){return at.steps.filter(function(s){return s.who===o&&s.day===i+1})})}});
 return m};
var dayName=function(m,day){return(m.P.unit==='Week'?'week ':'working day ')+(day===undefined?m.day:day)};
DP.calFinding=function(m){var n=m.n,is=function(x){return x===1?' is':' are'};
 return(m.P.unit==='Week'?'In ':'On ')+dayName(m)+', '+(n.done?n.done+' of '+m.total+' tasks'+is(n.done)+' done':'none of the '+m.total+' tasks is done yet')+', '+(n.review?n.review+is(n.review):'none is')+' in review and '+(n.wait?n.wait+is(n.wait):'none is')+' waiting'};
var role=function(who){return who==='Operations'?who:who==='CFO'||who==='FP&A manager'?'the '+who:'the '+who.charAt(0).toLowerCase()+who.slice(1)};
DP.calInsight=function(m){
 var ap=m.bal[4];
 if(m.plan==='month'){
  var text=(m.n.done?'AI prepared '+m.ai+' of the '+m.n.done+' finished tasks.':'No task is finished yet.')+' '+cap(word(m.open))+' balance is still open: the supplier listing is '+k(ap.diff)+' below the ledger.';
  return{text:text,step:'Post the supplier invoice that arrived after cut-off, and review payables again '+(m.day<m.P.n?'on day '+(m.day+1):'before the period is locked')+'.',why:'payables',label:'Show the balance'}}
 var rev=m.steps.filter(function(s){return s.state==='review'}),by={};
 if(!rev.length)return{text:'Nothing is in review in '+dayName(m)+'; '+m.n.wait+(m.n.wait===1?' task is':' tasks are')+' waiting.',step:'Confirm the owners of the next tasks before they start.',why:null};
 rev.forEach(function(s){by[s.who]=(by[s.who]||0)+1});
 var top=Math.max.apply(0,Object.keys(by).map(function(w){return by[w]})),lead_=Object.keys(by).filter(function(w){return by[w]===top});
 var t=cap(word(rev.length))+(rev.length===1?' task is':' tasks are')+' in review';
 if(rev.length===1)t+='; '+role(rev[0].who)+' owns it.';
 else if(lead_.length===1)t+='; '+role(lead_[0])+' owns '+word(top)+' of them.';
 else if(top===1)t+=', each with a different owner.';
 else t+='; '+list(lead_.map(role))+' own '+word(top)+' each.';
 /* the task in review that most later tasks wait for: the next ones on the same track */
 var pick=rev.map(function(s){var later=m.steps.filter(function(q){return q.track===s.track&&q.day>s.end&&q.state==='wait'}),next=later.length?Math.min.apply(0,later.map(function(q){return q.day})):0;
   return{s:s,n:later.filter(function(q){return q.day===next}).length,own:by[s.who]}}).sort(function(a,b){return b.n-a.n||b.own-a.own||a.s.i-b.s.i})[0];
 var s=pick.s,full=s.full.charAt(0).toLowerCase()+s.full.slice(1),when=m.P.unit==='Week'?'this week':'today';
 var step='Ask '+role(s.who)+' to finish “'+full+'” '+when+(pick.n?', because '+word(pick.n)+(pick.n===1?' task waits':' tasks wait')+' for it.':', so that the '+(m.plan==='year'?'year':'quarter')+' can be locked.');
 return{text:t,step:step,why:'review',label:'Show the tasks in review'}};
/* kept for the tie test and the board page: the month-end close by working day */
PL.close=function(day){var m=DP.cal('month',day);return{day:day,steps:m.steps,n:m.n,bal:m.bal,open:m.open,days:m.days,ties:m.ties}};
PL.closeFinding=function(m){return DP.calFinding(DP.cal('month',m.day))};

if(typeof module!=='undefined')module.exports=DP;
if(typeof document==='undefined')return;

/* ====================================================================== drawing */
var doc=document,S=root.SITE||{still:true},h=RK.h,ICON=RK.ICON,C=RK.C,esc=RK.esc,AIM=RK.AIM;
if(!doc.querySelector('link[href$="report-dept.css"]')){var ln=doc.createElement('link');ln.rel='stylesheet';ln.href='assets/report-dept.css';doc.head.appendChild(ln)}
var mc=doc.createElement('canvas').getContext('2d');
var tw=function(s,size,wt){mc.font=(wt||400)+' '+(size||14)+'px Archivo,"Helvetica Neue",Arial,sans-serif';return mc.measureText(s).width*1.02};
var narrow=window.matchMedia?matchMedia('(max-width:560px)'):{matches:false};
if(narrow.addEventListener)narrow.addEventListener('change',function(){RK.render()});
var html=function(el,s){if(el._h===s)return false;var a=doc.activeElement,key=a&&el.contains(a)?a.getAttribute('data-k'):null;el._h=s;el.innerHTML=s;if(key){var b=el.querySelector('[data-k="'+key+'"]');if(b)b.focus({preventScroll:true})}return true};
/* the drill panel of the kit counts money ("in thousands"); a spec with its own count line says what is counted instead */
var baseDrill=RK.drill;RK.drill=function(spec){baseDrill(spec);if(spec&&spec.count){var p=doc.querySelector('.rk-drill[open] .rk-dcount');if(p)p.textContent=spec.count}};

/* a visual of our own in the kit's frame: title, Table and Focus, legend, drawing */
var fdlg;
function panel(slot,o){var v=slot._dv;
 if(!v){v=slot._dv={mode:'chart'};slot.classList.add('rk-visual');
  v.top=h('div','rk-vhead');v.titles=h('div','rk-titles');v.tools=h('div','rk-tools');v.top.append(v.titles,v.tools);
  v.box=h('div','rk-headbox');v.legend=h('div','rk-legend');v.host=h('div','rk-host');v.tbl=h('div','rk-tablewrap');v.tbl.hidden=true;v.tbl.tabIndex=0;slot.append(v.top,v.box,v.legend,v.host,v.tbl);
  if(o.table){var tb=h('button','rk-tool',ICON.table+'<span>Table</span>');tb.type='button';tb.setAttribute('aria-pressed','false');v.tools.appendChild(tb);
   tb.onclick=function(){v.mode=v.mode==='table'?'chart':'table';var t=v.mode==='table';tb.setAttribute('aria-pressed',t);v.host.hidden=t;v.legend.classList.toggle('off',t);v.tbl.hidden=!t;paint(v)}}
  if(o.focus){var fb=h('button','rk-tool',ICON.focus+'<span>Focus</span>');fb.type='button';fb.setAttribute('aria-haspopup','dialog');v.tools.appendChild(fb);fb.onclick=function(){focusOpen(v)}}
  var lw=0;new ResizeObserver(function(){var w=v.host.clientWidth;if(w&&w!==lw){lw=w;if(v.mode==='chart')v.o.draw(v.host,w)}}).observe(v.host)}
 v.o=o;paint(v);return v}
function plain(t,label){var row=function(r,tag){return'<tr>'+r.map(function(c,i){return i===0&&tag==='td'?'<th scope="row">'+esc(c)+'</th>':'<'+tag+(i?' class="num"':'')+(tag==='th'?' scope="col"':'')+'>'+esc(c)+'</'+tag+'>'}).join('')+'</tr>'};
 return'<table class="rk-plain"><caption class="vh">'+esc(label)+'</caption><thead>'+row(t.head,'th')+'</thead><tbody>'+t.rows.map(function(r){return row(r,'td')}).join('')+'</tbody>'+(t.foot?'<tfoot>'+t.foot.map(function(r){return row(r,'td')}).join('')+'</tfoot>':'')+'</table>'}
function paint(v){var o=v.o,t='<h3>'+esc(o.title)+'</h3>'+(o.sub?'<p>'+esc(o.sub)+'</p>':'');if(v.titles._h!==t){v.titles._h=t;v.titles.innerHTML=t}
 if(o.control)o.control(v.box);
 html(v.legend,o.legend||'');
 if(v.mode==='table'){v.tbl.innerHTML=plain(o.table(),o.title);v.tbl.setAttribute('role','region');v.tbl.setAttribute('aria-label',o.title+', table')}
 else if(v.host.clientWidth)o.draw(v.host,v.host.clientWidth);
 if(v.fhost&&v.fhost.isConnected)o.draw(v.fhost,v.fhost.clientWidth,true)}
function focusOpen(v){if(!fdlg){fdlg=h('dialog','x-reports rk-dlg rk-focus dp-focus');fdlg.setAttribute('aria-label','Visual in focus');fdlg.addEventListener('click',function(e){if(e.target===fdlg)fdlg.close()});doc.body.appendChild(fdlg)}
 fdlg.innerHTML='';var x=h('button','rk-x',ICON.x+'<span class="vh">Close</span>');x.type='button';x.onclick=function(){fdlg.close()};
 var head=h('div','rk-titles','<h3>'+esc(v.o.title)+'</h3>'+(v.o.sub?'<p>'+esc(v.o.sub)+'</p>':'')),leg=h('div','rk-legend',v.o.legend||''),host=h('div','rk-fhost rk-host');
 fdlg.append(x,head,leg,host);v.fhost=host;fdlg.onclose=function(){v.fhost=null;RK.tip()};fdlg.showModal();v.o.draw(host,host.clientWidth,true);x.focus()}
var keyBox=function(color,name){return'<span class="rk-key"><i style="background:'+color+'"></i>'+esc(name)+'</span>'};
var keyLine=function(color,name,dash){return'<span class="rk-key line'+(dash?' dash':'')+'"><i style="border-color:'+color+'"></i>'+esc(name)+'</span>'};

/* ---------------- score cards: one panel per department ---------------- */
function cards(host,W,m,ctx){var st=host._st;
 if(!st){st=host._st={};host.innerHTML='<div class="dp-cards" role="group" aria-label="One panel per department"></div>';st.el=host.firstChild;
  st.el.innerHTML=m.depts.map(function(x){return'<button type="button" class="dp-card" data-d="'+x.d+'"><span class="dp-cname"><i style="background:'+x.color+'"></i><b>'+esc(x.name)+'</b><em></em></span><span class="dp-cfig"><strong></strong><span class="dp-tag">Widest overspend</span></span><span class="dp-cgap"></span><svg class="dp-gapbar" aria-hidden="true" height="16"><rect class="track" x="0" y="3" height="10" width="100%"/><rect class="val" y="1" height="14" rx="2"/><rect class="zero" y="0" height="16" width="2"/></svg><svg class="dp-months" aria-hidden="true"></svg><span class="dp-cnote"></span></button>'}).join('');
  st.el.addEventListener('click',function(e){var b=e.target.closest('.dp-card');if(!b)return;RK.tip();var d=+b.getAttribute('data-d');st.ctx.set('dept',st.ctx.get('dept')===d?'all':d)});
  st.el.addEventListener('pointermove',function(e){var t=e.target.closest('[data-m]');if(!t||e.pointerType==='touch'){RK.tip();return}var x=st.m.depts[+t.closest('.dp-card').getAttribute('data-d')],i=+t.getAttribute('data-m');
   RK.tip('<b>'+k(x.months[i])+'</b>'+esc(x.name)+', '+MONTH[i]+' 2026<br>'+DP.CMP[st.m.cmp]+' '+k(x.marks[i])+' · '+ou(x.months[i]-x.marks[i]),e.clientX,e.clientY)});
  st.el.addEventListener('pointerleave',function(){RK.tip()})}
 st.m=m;st.ctx=ctx;
 var mx=Math.max.apply(0,m.depts.map(function(x){return Math.abs(x.gap)}).concat(1));
 var NS='http://www.w3.org/2000/svg';
 m.depts.forEach(function(x,i){var b=st.el.children[i],on=m.sel===x.d,worst=m.over&&m.over.d===x.d;
  b.classList.toggle('on',on);b.classList.toggle('off',m.sel!==null&&!on);b.classList.toggle('worst',!!worst);b.setAttribute('aria-pressed',on);
  var word_=flat(x.gap)?'In line with '+cmpWord(m):k(Math.abs(x.gap))+side(x.gap)+' '+cmpWord(m);
  var note=m.notes?D.REASON[x.d][1]:'No note yet for this period.';
  b.setAttribute('aria-label',x.name+', cost '+k(x.act)+', '+word_+(worst?', the widest overspend':'')+', headcount '+x.heads+' of '+x.headsBud+'. '+(m.notes?'Owner’s note: '+note+' ':'')+(on?'Show all departments':'Show only this department'));
  var q=function(s){return b.querySelector(s)};
  q('.dp-cname em').innerHTML='Headcount <b'+(x.heads>x.headsBud?' class="hi"':'')+'>'+x.heads+'</b> of '+x.headsBud;
  q('.dp-cfig strong').textContent=k(x.act);
  var g=q('.dp-cgap');g.className='dp-cgap '+(flat(x.gap)?'':x.gap>0?'bad':'good');
  g.innerHTML=(flat(x.gap)?'':'<svg viewBox="0 0 10 8" aria-hidden="true"><path d="'+(x.gap>0?'M5 0l5 8H0z':'M0 0h10L5 8z')+'"/></svg>')+'<span>'+esc(word_)+'</span>'+(flat(x.gap)?'':'<span class="dp-pc">'+pc(x.pct)+'</span>');
  /* the gap, on one scale for all six */
  var inner=b.clientWidth-28;if(inner<60)inner=Math.max(60,(W-24)/3-28);
  var bar=q('.dp-gapbar'),mid=inner/2,len=Math.abs(x.gap)/mx*(mid-1);
  bar.setAttribute('width',inner);
  var r=bar.querySelector('.val');r.setAttribute('x',(x.gap<0?mid-len:mid).toFixed(1));r.setAttribute('width',flat(x.gap)?0:Math.max(2,len).toFixed(1));r.setAttribute('fill',x.gap>0?C.bad:C.good);
  bar.querySelector('.zero').setAttribute('x',mid-1);
  /* twelve months, each department on its own scale from zero */
  var svg=q('.dp-months'),H=100,base=H-18,top=26,band=inner/12,cw=Math.max(6,Math.round(band*.6)),hi=Math.max.apply(0,x.months.concat(x.marks));
  var y=function(v){return base-v/hi*(base-top)};
  svg.setAttribute('width',inner);svg.setAttribute('height',H);svg.setAttribute('viewBox','0 0 '+inner+' '+H);
  if(svg._n!==12){svg._n=12;var s='';for(var j=0;j<12;j++)s+='<rect class="col"/><rect class="mark" height="2"/><text class="mn"></text><rect class="hit" data-m="'+j+'" fill="transparent"/>';s+='<line class="base"/><text class="peak"></text>';svg.innerHTML=s}
  var cols=svg.querySelectorAll('.col'),marks=svg.querySelectorAll('.mark'),names=svg.querySelectorAll('.mn'),hits=svg.querySelectorAll('.hit'),peak=0;
  x.months.forEach(function(v,j){var out=j<m.a||j>m.z,x0=band*j+(band-cw)/2;
   if(!out&&(peak<m.a||peak>m.z||v>x.months[peak]))peak=j;
   cols[j].setAttribute('x',x0.toFixed(1));cols[j].setAttribute('y',y(v).toFixed(1));cols[j].setAttribute('width',cw);cols[j].setAttribute('height',(base-y(v)).toFixed(1));cols[j].setAttribute('fill',x.color);cols[j].style.opacity=out?.28:1;
   marks[j].setAttribute('x',(band*j+1).toFixed(1));marks[j].setAttribute('width',(band-2).toFixed(1));marks[j].setAttribute('y',(y(x.marks[j])-1).toFixed(1));marks[j].style.opacity=out?.3:1;
   names[j].setAttribute('x',(band*j+band/2).toFixed(1));names[j].setAttribute('y',H-3);names[j].textContent=MON[j].charAt(0);names[j].classList.toggle('in',!out);
   hits[j].setAttribute('x',(band*j).toFixed(1));hits[j].setAttribute('y',0);hits[j].setAttribute('width',band.toFixed(1));hits[j].setAttribute('height',H)});
  var bl=svg.querySelector('.base');bl.setAttribute('x1',0);bl.setAttribute('x2',inner);bl.setAttribute('y1',base+.5);bl.setAttribute('y2',base+.5);
  var pt=svg.querySelector('.peak'),lab=(m.a===m.z?'':'Highest ')+k(x.months[peak]),w=tw(lab,14,600);
  pt.textContent=lab;pt.setAttribute('x',Math.max(0,Math.min(inner-w,band*peak+band/2-w/2)).toFixed(1));pt.setAttribute('y',13);
  q('.dp-cnote').innerHTML=m.notes?'<span>Owner’s note</span>'+esc(note):'<span>Owner’s note</span>None yet for this period.'})}

/* ---------------- cost per person: actual and budget as two dots ---------------- */
function dots(host,W,m,full){var sm=W<430,nameW=sm?0:Math.ceil(tw('People and technology',14))+12,vw=sm?54:58,gw=sm?46:64,rows=m.depts,rh=sm?54:46,top=24;
 var H=top+rows.length*rh+4,x0=nameW+8,x1=W-2*vw-gw-14;
 var all=[];rows.forEach(function(x){all.push(x.cpp,x.cppBud)});
 var lo=Math.min.apply(0,all),hi=Math.max.apply(0,all),step=(hi-lo)>8000?4000:(hi-lo)>4000?2000:1000,a=Math.floor((lo-300)/step)*step,b=Math.ceil((hi+300)/step)*step;
 var X=function(v){return x0+(v-a)/(b-a)*(x1-x0)};
 var s='<svg class="rk-svg dp-dots" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" role="group" aria-label="Cost per person and month by department, actual against '+cmpWord(m)+'">';
 for(var v=a;v<=b+1;v+=step){var gx=Math.round(X(v))+.5;s+='<line x1="'+gx+'" x2="'+gx+'" y1="'+(top-2)+'" y2="'+(H-2)+'" stroke="'+C.grid+'"/><text class="axis" x="'+gx+'" y="14" text-anchor="middle">'+k(v,0)+'</text>'}
 var head=function(x,t){return'<text class="dp-h" x="'+x+'" y="14" text-anchor="end">'+t+'</text>'};
 s+=head(W-gw-vw,'Actual')+head(W-gw,m.cmp==='budget'?'Budget':'9+3')+head(W,sm?'Gap':'Gap');
 rows.forEach(function(r,i){var y=top+i*rh,cy=sm?y+34:y+rh/2,d=r.cpp-r.cppBud,off=m.sel!==null&&m.sel!==r.d;
  s+='<g class="dp-row'+(off?' off':'')+'" data-d="'+r.d+'" tabindex="0" role="img" aria-label="'+esc(r.name+', '+k(r.cpp)+' a person a month against '+k(r.cppBud))+'">';
  s+='<rect x="0" y="'+y+'" width="'+W+'" height="'+rh+'" fill="'+(i%2?C.band:'transparent')+'"/>';
  s+=sm?'<text x="2" y="'+(y+18)+'">'+esc(r.name)+'</text>':'<text x="2" y="'+(cy+5)+'">'+esc(r.name)+'</text>';
  var pa=X(r.cpp),pb=X(r.cppBud);
  s+='<line x1="'+pb.toFixed(1)+'" x2="'+pa.toFixed(1)+'" y1="'+cy+'" y2="'+cy+'" stroke="'+(d>=50?C.bad:d<=-50?C.good:'#9aa4af')+'" stroke-width="4"/>';
  s+='<circle cx="'+pb.toFixed(1)+'" cy="'+cy+'" r="6.500" fill="#fff" stroke="#13253f" stroke-width="2"/><circle cx="'+pa.toFixed(1)+'" cy="'+cy+'" r="5" fill="'+r.color+'"/>';
  s+='<text class="total" x="'+(W-gw-vw)+'" y="'+(cy+5)+'" text-anchor="end">'+k(r.cpp)+'</text><text x="'+(W-gw)+'" y="'+(cy+5)+'" text-anchor="end">'+k(r.cppBud)+'</text>';
  s+='<text class="'+(d>=50?'total neg':d<=-50?'total dp-good':'total')+'" x="'+W+'" y="'+(cy+5)+'" text-anchor="end">'+ou(d)+'</text></g>'});
 s+='</svg>';
 if(host._s!==s){host._s=s;host.innerHTML=s;
  var tip=function(g,x,y){var r=m.depts[+g.getAttribute('data-d')];RK.tip('<b>'+k(r.cpp)+'</b>'+esc(r.name)+', a person a month<br>'+DP.CMP[m.cmp]+' '+k(r.cppBud)+' · '+ou(r.cpp-r.cppBud),x,y)};
  var svg=host.firstChild;
  svg.addEventListener('pointermove',function(e){var g=e.target.closest('.dp-row');if(g&&e.pointerType!=='touch')tip(g,e.clientX,e.clientY);else RK.tip()});
  svg.addEventListener('pointerleave',function(){RK.tip()});
  svg.addEventListener('focusin',function(e){var g=e.target.closest('.dp-row');if(g&&g.matches(':focus-visible')){var r=g.getBoundingClientRect();tip(g,r.left+r.width/2,r.top)}});
  svg.addEventListener('focusout',function(){RK.tip()})}}

/* ---------------- departments page ---------------- */
var lineCols=function(m){return[{key:'name',name:'Line'},{key:'act',name:'Actual',num:true,fmt:function(x){return k(x)}},{key:'cmp',name:DP.CMP[m.cmp],num:true,fmt:function(x){return k(x)}},{key:'gap',name:'Over (under)',num:true}]};
/* the gap goes in as text, so the panel does not colour brackets (under budget) as bad */
var gapDrill=function(m,title,rows){var r=rows.filter(function(x){return x.act||x.cmp}).map(function(x){return{name:x.name,act:x.act,cmp:x.cmp,amt:x.act-x.cmp,gap:ou(x.act-x.cmp)}});return{title:title,rows:r,cols:lineCols(m),fmt:ou,unit:'line',units:'lines'}};
var amtDrill=function(title,rows,head,unit){return{title:title,rows:rows,cols:[{key:'name',name:head},{key:'amt',name:'Amount',num:true,fmt:function(x){return k(x)}}],unit:unit,units:unit+'s'}};

function costMatrix(ctx,m,slot){var mode=ctx.local.mode||'dept',sm=narrow.matches,cw=m.cmp==='budget'?'Budget':'Forecast 9+3';
 var tot=m.sel===null?m.act:m.depts[m.sel].act,totC=m.sel===null?m.cmpTot:m.depts[m.sel].cmp;
 var vals=function(act,c){return{act:act,cmp:c,gap:act-c,pct:c?(act-c)/c:null,share:tot?act/tot:0}};
 var monthsOf=function(d,i){return range(m.z-m.a+1).map(function(j){var mm=m.a+j;return{name:MONTH[mm]+' 2026',act:DP.split('actual',mm,mm)[d][i],cmp:DP.split(m.cmp,mm,mm)[d][i]}})};
 var span=DP.span(m);
 /* one line of one department: its months are behind the figure */
 var leaf=function(id,name,x,i){var l=x.lines[i];return{id:id,name:name,v:vals(l.act,l.cmp),drill:function(key){var t=x.name+', '+D.LINES[i]+', '+span,ms=monthsOf(x.d,i);
   if(key==='act'||key==='cmp')return amtDrill((key==='cmp'?cw+', ':'')+t,ms.map(function(r){return{name:r.name,amt:r[key]}}),'Month','month');
   if(key==='gap'){var s=gapDrill(m,t,ms);s.cols[0].name='Month';s.unit='month';s.units='months';return s}return null}}};
 var group=function(id,name,lines,kids,title){var act=sum(lines,'act'),c=sum(lines,'cmp');return{id:id,name:name,v:vals(act,c),children:kids,drill:function(key){
   if(key==='act'||key==='cmp')return amtDrill((key==='cmp'?cw+', ':'')+title+', '+span,lines.filter(function(l){return l[key]}).map(function(l){return{name:l.name,amt:l[key]}}),mode==='dept'?'Line':'Department',mode==='dept'?'line':'department');
   if(key==='gap'){var s=gapDrill(m,title+', '+span,lines);if(mode==='line'){s.cols[0].name='Department';s.unit='department';s.units='departments'}return s}return null}}};
 /* with one department chosen its lines are the rows, and there is nothing to turn around */
 if(m.sel!==null)mode='line';
 var rows=m.sel!==null
  ?m.depts[m.sel].lines.filter(function(l){return l.act||l.cmp}).map(function(l){return leaf('s'+l.i,l.name,m.depts[m.sel],l.i)})
  :mode==='dept'
  ?m.depts.map(function(x){return group('d'+x.d,x.name,x.lines,x.lines.filter(function(l){return l.act||l.cmp}).map(function(l){return leaf('d'+x.d+'l'+l.i,l.name,x,l.i)}),x.name)})
  :D.LINES.map(function(n,i){var ls=m.depts.map(function(x){var l=x.lines[i];return{name:x.name,d:x.d,act:l.act,cmp:l.cmp}}).filter(function(l){return l.act||l.cmp});
    return group('l'+i,n,ls,ls.map(function(l){return leaf('l'+i+'d'+l.d,l.name,m.depts[l.d],i)}),n)});
 var totalLines=mode==='dept'?m.depts.map(function(x){return{name:x.name,act:x.act,cmp:x.cmp}}):D.LINES.map(function(n,i){return{name:n,act:sum(m.pick.map(function(x){return x.lines[i].act})),cmp:sum(m.pick.map(function(x){return x.lines[i].cmp}))}});
 var total={id:'tot',name:'Total',v:vals(tot,totC),drill:function(key){
   var t=(m.sel===null?'All departments':m.depts[m.sel].name)+', '+span,head=mode==='dept'?'Department':'Line';
   if(key==='act'||key==='cmp')return amtDrill((key==='cmp'?cw+', ':'')+t,totalLines.map(function(l){return{name:l.name,amt:l[key]}}),head,head.toLowerCase());
   if(key==='gap'){var s=gapDrill(m,t,totalLines);s.cols[0].name=head;s.unit=head.toLowerCase();s.units=s.unit+'s';return s}return null}};
 var gapCol={key:'gap',name:'Over (under)',bar:'diverge',good:-1,w:250,blank:false};
 var cols=[{key:'act',name:'Actual',w:sm?62:104,blank:false},{key:'cmp',name:cw,w:sm?62:104,blank:false},sm?{key:'gap',name:'Over (under)',fmt:ou,w:62,plain:true,blank:false}:gapCol,{key:'pct',name:'In %',fmt:pc,w:sm?58:104,plain:true,blank:false},{key:'share',name:'Share of total',fmt:'pct',bar:'share',w:170,blank:false}];
 if(sm)cols=cols.filter(function(c){return c.key==='act'||c.key==='gap'||c.key==='pct'});
 var one=m.sel===null?null:m.depts[m.sel].name;
 RK.matrix(slot,{title:(one?'Cost by line, '+one:'Cost by department and line')+', '+span,sub:'In thousands. Over (under) is actual less '+cmpWord(m)+': red is above it, green is below it. Select a figure to see what is behind it.',rowHead:one?'Cost line':mode==='dept'?'Department and line':'Line and department',nameW:230,maxH:720,rows:rows,total:total,cols:cols,expander:!one,
  control:function(box){box.hidden=!!one;RK.toggle(box,{label:'Rows of the table',options:[['dept','By department'],['line','By cost line']],value:mode,onChange:function(v){ctx.local.mode=v;ctx.redraw()}})}});
 var bar=slot.querySelector('.rk-mbar');if(bar)bar.hidden=!!one}

var DOPT=[['all','All departments']].concat(D.DEPT.map(function(n,i){return[i,n]}));
RK.page({id:'departments',name:'Departments',clear:'Reset',
 rail:[{key:'dept',title:'Department',type:'select',options:DOPT,value:'all'},
  {key:'period',title:'Period',type:'toggle',options:[['month','Month'],['ytd','Year to date'],['year','Full year']],value:'ytd'},
  {key:'month',title:'Month',type:'select',options:MONTH.map(function(n,i){return[i,n+' 2026']}),value:11},
  {key:'dcmp',title:'Compare with',type:'select',options:[['budget','Budget'],['f2','Forecast 9+3']],value:'budget'}],
 render:function(ctx){
  var m=DP.model({dept:ctx.get('dept'),period:ctx.get('period'),month:ctx.get('month'),cmp:ctx.get('dcmp')}),span=DP.span(m),cw=cmpWord(m);
  var rail=RK.pages.departments.dom.rail;rail.classList.add('dp-rail');var sels=rail.querySelectorAll('select');if(sels[1])sels[1].disabled=m.period==='year';
  ctx.find(DP.finding(m));
  var ins=DP.insight(m);
  ctx.insight({text:ins.text,step:ins.step,label:'Show the lines',why:ins.d===null?null:function(){var x=m.depts[ins.d];return gapDrill(m,x.name+' against '+cw+', '+span,x.lines)}});

  /* progress */
  var c=m.caps,all=m.sel===null,p1=function(x){return Math.round(x*100)+'%'},d1=function(x){return(x*100).toFixed(1)+'%'},end=m.z===11?'31 Dec':F.day(D.monthEnd(m.z));
  var capl=[{label:'Time gone',value:p1(c.gone),sub:(m.z+1)+' of 12 months',p:c.gone},
   {label:'Budget used',value:d1(c.used),sub:k(c.usedAmt)+' of '+k(c.year),p:c.used,t:c.gone}];
  if(all)capl.push({label:'Revenue reached',value:d1(c.rev),sub:k(c.revAct)+' of '+k(c.revYear),p:c.rev,t:c.gone});
  capl.push({label:'Headcount',value:c.heads+' of '+c.headsBud,sub:'against budget at '+end},
   {label:'Status',value:c.on?'On track':'Above plan',sub:c.on?'Budget used is within 1 point of time gone':'Budget used is '+((c.used-c.gone)*100).toFixed(1)+' points ahead of time gone',word:true});
  var caps=ctx.slot('caps','dp-caps');RK.capsules(caps,capl);caps.style.setProperty('--n',capl.length);
  capl.forEach(function(x,i){var el=caps.children[i];el.classList.toggle('dp-prog',x.p!==undefined);el.classList.toggle('dp-status',!!x.word);el.classList.toggle('dp-warn',!!x.word&&!c.on);
   if(x.p!==undefined){el.style.setProperty('--p',(Math.min(1,x.p)*100).toFixed(1)+'%');el.style.setProperty('--t',x.t===undefined?'-10px':(x.t*100).toFixed(1)+'%')}});

  /* the score cards */
  panel(ctx.slot('score','rk-cell dp-score'),{title:'Departments against '+cw+', '+span,
   sub:'Cost in thousands. The bar under each figure is the gap, on one scale for all six. Monthly columns have each department’s own scale, from zero. Select a panel to filter the report.',
   legend:keyBox(C.bad,'Above '+cw)+keyBox(C.good,'Below '+cw)+keyLine('#13253f',DP.CMP[m.cmp]+' mark by month'),
   table:function(){return{head:['Department','Actual',DP.CMP[m.cmp],'Over (under)','Headcount','Budget heads'].concat(MON),rows:m.depts.map(function(x){return[x.name,k(x.act),k(x.cmp),ou(x.gap),String(x.heads),String(x.headsBud)].concat(x.months.map(function(v){return k(v)}))}),
     foot:[['Total',k(m.act),k(m.cmpTot),ou(m.gap),String(sum(m.depts,'heads')),String(sum(m.depts,'headsBud'))].concat(range(12).map(function(i){return k(sum(m.depts.map(function(x){return x.months[i]})))}))]}},
   draw:function(host,W){cards(host,W,m,ctx)}});

  costMatrix(ctx,m,ctx.slot('costs','rk-cell dp-mx'));

  /* headcount and cost per person */
  var row=ctx.slot('row','rk-row rk-half'),l=ctx.slot('hccell','rk-cell',row),r=ctx.slot('cppcell','rk-cell',row);
  var heads=function(x){return String(Math.round(x/1000))};
  var monthDrill=function(i){var rows=m.pick.map(function(x){return{name:x.name,act:D.HEADS.actual[x.d][i],bud:D.HEADS.budget[x.d][i],amt:D.HEADS.actual[x.d][i]}});
   return{title:'Headcount at the end of '+MONTH[i]+' 2026',rows:rows,fmt:function(x){return String(x)},cols:[{key:'name',name:'Department'},{key:'bud',name:'Budget',num:true,fmt:String},{key:'amt',name:'Actual',num:true,fmt:String}],unit:'department',units:'departments',count:rows.length+(rows.length===1?' department':' departments')+', number of people'}};
  var bud=range(12).map(function(i){return sum(m.pick.map(function(x){return D.HEADS.budget[x.d][i]}))*1000});
  RK.columns(ctx.slot('hc','dp-hc',l),{title:'Headcount by month'+(all?'':', '+m.depts[m.sel].name),sub:'People at the end of each month. The dashed line is the budget.',h:300,hSmall:290,fmt:heads,catHead:'Month',cats:MON,totals:true,sumRow:false,
   labels:all,series:m.pick.map(function(x){return{name:x.name,color:x.color,values:D.HEADS.actual[x.d].map(function(v){return v*1000})}}),
   lines:[{name:'Budget',color:'#13253f',values:bud,dash:true,step:true}],selected:m.period==='month'?m.z:null,
   tip:function(i,j){var x=m.pick[j];return'<b>'+D.HEADS.actual[x.d][i]+'</b>'+esc(x.name)+', '+MONTH[i]+'<br>Budget '+D.HEADS.budget[x.d][i]},
   drill:window.matchMedia('(max-width:900px)').matches?null:monthDrill});
  panel(ctx.slot('cpp','',r),{title:'Cost per person and month',sub:'People cost divided by headcount, '+span+', in thousands.'+(m.cmp==='f2'?' The forecast has no headcount of its own: the budget headcount is used.':''),focus:true,
   legend:'<span class="rk-key"><i class="dp-dot" style="background:#6f86a3"></i>Actual, department colour</span><span class="rk-key"><i class="dp-ring"></i>'+esc(DP.CMP[m.cmp])+'</span>',
   table:function(){return{head:['Department','Actual',DP.CMP[m.cmp],'Gap'],rows:m.depts.map(function(x){return[x.name,k(x.cpp),k(x.cppBud),ou(x.cpp-x.cppBud)]})}},
   draw:function(host,W,full){dots(host,W,m,full)}});

  /* headcount table */
  var hv=function(x){return String(x)},signedN=function(x){return x<0?'('+(-x)+')':String(x)};
  var hnode=function(id,name,act,budD){var v={};act.forEach(function(x,i){v['m'+i]=x});v.avg=sum(act)/12;v.bud=budD;v.gap=act[11]-budD;return{id:id,name:name,v:v}};
  var hcols=range(12).map(function(i){return{key:'m'+i,name:MON[i],fmt:hv,w:36,blank:false}}).concat([{key:'avg',name:'Average',fmt:function(x){return x.toFixed(1)},hi:true,w:66,blank:false},{key:'bud',name:'Budget Dec',fmt:hv,w:60,blank:false},{key:'gap',name:'Dec over (under)',fmt:signedN,bar:'diverge',good:-1,w:116,blank:false}]);
  var htot=hnode('htot','Total',range(12).map(function(i){return sum(m.pick.map(function(x){return D.HEADS.actual[x.d][i]}))}),sum(m.pick.map(function(x){return D.HEADS.budget[x.d][11]})));
  RK.matrix(ctx.slot('heads','rk-cell dp-heads'),{title:'Headcount, month by month',sub:'People at the end of each month of 2026, with the average for the year and December against the budget.',rowHead:'Department',nameW:190,sortable:false,
   rows:m.pick.map(function(x){return hnode('h'+x.d,x.name,D.HEADS.actual[x.d],D.HEADS.budget[x.d][11])}),total:all?htot:null,cols:hcols,expander:false});

  /* notes and decisions */
  var nt=ctx.slot('notes','rk-cell dp-notes'),rows=DP.notes(m);
  html(nt,'<div class="rk-titles"><h3>Notes and decisions, '+esc(span)+'</h3><p>'+(m.notes?'The widest overspend first. Each note is the budget owner’s; each decision is for the meeting to take.':'The budget owners’ notes are written against the budget for periods that end in December.')+'</p></div>'
   +'<table class="rk-plain"><thead><tr><th scope="col">Department</th><th scope="col" class="num">Over (under)</th><th scope="col">Where it comes from</th><th scope="col">Note</th><th scope="col">Decision asked for</th><th scope="col">Owner</th></tr></thead><tbody>'
   +rows.map(function(x){return'<tr><th scope="row"><i style="background:'+x.color+'" aria-hidden="true"></i>'+esc(x.name)+'</th><td class="num'+(x.gap>=50?' neg':'')+'" data-l="Over (under)">'+ou(x.gap)+'</td><td data-l="Where it comes from">'+esc(x.from)+'</td><td data-l="Note">'+esc(x.note)+'</td><td data-l="Decision asked for">'+esc(x.ask)+'</td><td class="dp-own" data-l="Owner">'+esc(x.owner)+'</td></tr>'}).join('')
   +'</tbody></table>');
  ctx.ties(m.ties)}});

/* ====================================================================== closing calendar page */
var SICON={done:'<svg class="rk-ic" aria-hidden="true" viewBox="0 0 16 16"><path d="M2.500 8.500l3.500 3.500 7.500-8" fill="none" stroke="currentColor" stroke-width="2.400"/></svg>',
 review:'<svg class="rk-ic" aria-hidden="true" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.800"/><path d="M8 2a6 6 0 0 1 0 12z" fill="currentColor"/></svg>',
 wait:'<svg class="rk-ic" aria-hidden="true" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.600"/><path d="M8 4.500V8l2.500 1.500" fill="none" stroke="currentColor" stroke-width="1.600"/></svg>'};
var SNAME={done:'Done',review:'In review',wait:'Waiting'};
/* soft hyphens for long words in narrow day columns */
var soft=function(s){return esc(s).replace('Confirmations','Confirma\u00adtions').replace('Depreciation','Deprec\u00adiation').replace('Adjustments','Adjust\u00adments').replace('Impairment','Impair\u00adment').replace('Departments','Depart\u00adments').replace('Statements','State\u00adments').replace('Allowance','Allow\u00adance')};
var when=function(m,s){var u=m.P.unit;return s.end>s.day?u+'s '+s.day+' to '+s.end:u+' '+s.day};
var isNow=function(m,s){return s.day<=m.day&&s.end>=m.day};

function calendar(host,m,local,ctx){var st=host._st;
 if(!st){st=host._st={};host.innerHTML='<div class="dp-cal"></div>';st.el=host.firstChild;
  var get=function(t){return t.closest&&t.closest('.dp-step')};
  var tip=function(b,x,y){var s=st.m.steps[+b.getAttribute('data-s')];RK.tip('<b>'+esc(s.full)+'</b>'+esc(s.who)+', '+when(st.m,s).toLowerCase()+'<br>'+SNAME[s.state]+(s.ai?' · AI prepares it':''),x,y)};
  st.el.addEventListener('pointermove',function(e){var b=get(e.target);if(b&&e.pointerType!=='touch')tip(b,e.clientX,e.clientY);else RK.tip()});
  st.el.addEventListener('pointerleave',function(){RK.tip()});
  st.el.addEventListener('focusin',function(e){var b=get(e.target);if(b&&b.matches(':focus-visible')){var r=b.getBoundingClientRect();tip(b,r.left+r.width/2,r.top)}});
  st.el.addEventListener('focusout',function(){RK.tip()});
  var close=function(){var i=st.local.task;st.local.task=null;st.ctx.redraw();var b=st.el.querySelector('.dp-step[data-s="'+i+'"]');if(b)b.focus()};
  st.el.addEventListener('click',function(e){if(e.target.closest('.dp-close')){close();return}var b=get(e.target);if(!b)return;RK.tip();var i=+b.getAttribute('data-s');st.local.task=st.local.task===i?null:i;st.ctx.redraw();
   var d=st.el.querySelector('.dp-detail');if(d){var r=d.getBoundingClientRect();if(r.bottom>innerHeight-8)scrollBy({top:Math.min(r.bottom-innerHeight+16,r.top-160),behavior:S.still?'auto':'smooth'})}});
  st.el.addEventListener('keydown',function(e){
   if(e.key==='Escape'&&st.local.task!==null&&st.local.task!==undefined){e.preventDefault();close();return}
   var b=get(e.target);if(!b)return;var d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!d)return;e.preventDefault();
   var all=[].slice.call(st.el.querySelectorAll('.dp-step')),me=st.m.steps[+b.getAttribute('data-s')],to=null;
   var cand=all.map(function(x){return{x:x,s:st.m.steps[+x.getAttribute('data-s')]}});
   if(d[0]){var line=cand.filter(function(c){return c.s.track===me.track}).sort(function(p,q){return p.s.day-q.s.day||p.s.i-q.s.i}),i=line.map(function(c){return c.x}).indexOf(b),n=line[i+d[0]];to=n&&n.x}
   else for(var t=me.track+d[1];t>=0&&t<6&&!to;t+=d[1]){var c=cand.filter(function(c){return c.s.track===t}).sort(function(p,q){return Math.abs(p.s.day-me.day)-Math.abs(q.s.day-me.day)})[0];if(c)to=c.x}
   if(to){all.forEach(function(x){x.tabIndex=-1});to.tabIndex=0;to.focus()}})}
 st.m=m;st.local=local;st.ctx=ctx;
 var n=m.P.n,u=m.P.unit,owner=local.owner||'all',shown=function(s){return owner==='all'||s.who===owner};
 var head='<div class="dp-calhead" aria-hidden="true"><span>Track</span>'+range(n).map(function(d){return'<span class="'+(d+1===m.day?'now':'')+'">'+(n>6?'':u==='Week'?'Week ':'Day ')+(n>6?(u==='Week'?'Wk ':'Day ')+(d+1):d+1)+'</span>'}).join('')+'</div>';
 var sel=local.task,first=null;
 var body=CLOSE.tracks.map(function(t,ti){var mine=m.steps.filter(function(s){return s.track===ti}),vis=mine.filter(shown),done=vis.filter(function(s){return s.state==='done'}).length;
  var lanes=[],place=mine.slice().sort(function(a,b){return a.day-b.day||a.i-b.i}).map(function(s){var l=0;while(lanes[l]!==undefined&&lanes[l]>=s.day)l++;lanes[l]=s.end;return{s:s,l:l}}),L=Math.max(1,lanes.length);
  var bg=range(n).map(function(d){return'<i class="dp-bg'+(d+1===m.day?' now':'')+'" style="grid-column:'+(d+2)+';grid-row:1/span '+L+'" aria-hidden="true"></i>'}).join('');
  var blocks=place.map(function(p){var s=p.s,at='grid-column:'+(s.day+1)+'/span '+(s.end-s.day+1)+';grid-row:'+(p.l+1);
   if(!shown(s))return'<span class="dp-ghost" style="'+at+'" aria-hidden="true"></span>';
   if(first===null)first=s.i;
   return'<button type="button" class="dp-step '+s.state+(isNow(m,s)?' today':'')+(sel===s.i?' sel':'')+'" style="'+at+'" data-s="'+s.i+'" data-k="st'+s.i+'" tabindex="-1" aria-expanded="'+(sel===s.i)+'" aria-label="'+esc(s.full+', '+when(m,s).toLowerCase()+', '+s.who+', '+SNAME[s.state]+(s.ai?', AI prepares this task':''))+'">'
    +'<em class="dp-when">'+when(m,s)+'</em><b>'+(s.ai?'<span class="dp-ai">'+AIM+'</span>':'')+soft(s.short)+'</b><span class="dp-st">'+SICON[s.state]+SNAME[s.state]+'</span></button>'}).join('');
  var detail='';var s=sel===null||sel===undefined?null:m.steps[sel];
  if(s&&s.track===ti&&shown(s)){var f=function(a,b,c){return'<div'+(c?' class="'+c+'"':'')+'><dt>'+a+'</dt><dd>'+b+'</dd></div>'};
   detail='<div class="dp-detail" role="region" aria-label="'+esc(s.full)+'"><div class="dp-dhead"><h4>'+esc(s.full)+'</h4><span class="dp-state '+s.state+'">'+SICON[s.state]+SNAME[s.state]+'</span><button type="button" class="dp-close rk-x" data-k="dpx">'+ICON.x+'<span class="vh">Close</span></button></div><dl>'
    +f('Owner',esc(s.who))+f(u==='Week'?'Week':'Working day',s.end>s.day?s.day+' to '+s.end:String(s.day))+f(s.ai?AIM+'AI prepares':'AI prepares',s.ai?esc(s.ai)+'. '+esc(s.who)+' checks and approves it.':'Nothing. People do this task themselves.','wide')+f('Document it leaves',esc(s.paper))+f('Track',esc(t))+'</dl></div>'}
  return'<div class="dp-track" role="group" aria-label="'+esc(t)+'"><h4 style="grid-row:1/span '+L+'">'+esc(t)+'<span>'+done+' of '+vis.length+' done</span></h4>'+bg+blocks+'</div>'+detail}).join('');
 st.el.className='dp-cal dp-n'+n;st.el.style.setProperty('--n',n);
 var had=st.el.contains(doc.activeElement)&&doc.activeElement.getAttribute('data-k');
 html(st.el,head+body);
 var tab=had&&st.el.querySelector('.dp-step[data-k="'+had+'"]')||st.el.querySelector('.dp-step[data-s="'+(sel===null||sel===undefined?first:sel)+'"]')||st.el.querySelector('.dp-step');
 [].forEach.call(st.el.querySelectorAll('.dp-step'),function(b){b.tabIndex=b===tab?0:-1})}

var COLS=[['full','Task'],['track','Track'],['day','Day'],['who','Owner'],['ai','Prepared by'],['paper','Document it leaves'],['state','State']];
var ORD={done:0,review:1,wait:2};
function taskList(host,m,local,ctx){var st=host._st;
 if(!st){st=host._st={};host.innerHTML='<div class="dp-list"></div>';st.el=host.firstChild;
  st.el.addEventListener('click',function(e){var b=e.target.closest('[data-sort]');if(!b)return;var key=b.getAttribute('data-sort'),s=st.local.sort;st.local.sort=s&&s.key===key?{key:key,dir:-s.dir}:{key:key,dir:1};st.ctx.redraw()})}
 st.local=local;st.ctx=ctx;
 var owner=local.owner||'all',sort=local.sort||{key:'day',dir:1},u=m.P.unit;
 var val=function(s,key){return key==='full'?s.full:key==='track'?s.track:key==='day'?s.day:key==='who'?s.who:key==='ai'?(s.ai?0:1):key==='paper'?s.paper:ORD[s.state]};
 var rows=m.steps.filter(function(s){return owner==='all'||s.who===owner}).slice().sort(function(a,b){var x=val(a,sort.key),y=val(b,sort.key);return(x<y?-1:x>y?1:0)*sort.dir||a.day-b.day||a.track-b.track||a.i-b.i});
 var name=function(c){return c[0]==='day'?(u==='Week'?'Week':'Day'):c[1]};
 html(st.el,'<table class="rk-plain dp-tasks"><caption class="vh">Tasks of the close</caption><thead><tr>'+COLS.map(function(c){var on=sort.key===c[0];return'<th scope="col"'+(on?' aria-sort="'+(sort.dir>0?'ascending':'descending')+'"':'')+(c[0]==='day'?' class="num"':'')+'><button type="button" data-sort="'+c[0]+'" data-k="so'+c[0]+'">'+name(c)+'<i aria-hidden="true">'+(on?(sort.dir>0?'▲':'▼'):'')+'</i></button></th>'}).join('')+'</tr></thead><tbody>'
  +rows.map(function(s){return'<tr><th scope="row">'+esc(s.full)+'</th><td data-l="Track">'+esc(CLOSE.tracks[s.track])+'</td><td class="num" data-l="'+u+'">'+(s.end>s.day?s.day+' to '+s.end:s.day)+'</td><td data-l="Owner">'+esc(s.who)+'</td><td data-l="Prepared by"'+(s.ai?' title="'+esc(s.ai)+'"':'')+'>'+(s.ai?'<span class="dp-by">'+AIM+'AI, then person</span>':'Person')+'</td><td data-l="Document">'+esc(s.paper)+'</td><td data-l="State"><span class="dp-state '+s.state+'">'+SICON[s.state]+SNAME[s.state]+'</span></td></tr>'}).join('')+'</tbody></table>')}

var taskDrill=function(m,title,rows){return{title:title,figure:rows.length,fmt:function(x){return String(x)},rows:rows.map(function(s){return{full:s.full,who:s.who,state:SNAME[s.state],amt:1}}),cols:[{key:'full',name:'Task'},{key:'who',name:'Owner'},{key:'state',name:'State'}],unit:'task',units:'tasks',count:rows.length+(rows.length===1?' task':' tasks')+', '+m.P.name.toLowerCase()+', '+dayName(m)}};
var payDrill=function(m){var ap=m.bal[4];return{title:'Payables: ledger less supplier listing at 31 Dec 2026',rows:[{name:'Payables in the ledger',amt:ap.ledger},{name:'Less the supplier listing',amt:-ap.support}],cols:[{key:'name',name:'Line'},{key:'amt',name:'Amount',num:true,fmt:function(x){return k(x)}}],unit:'line',units:'lines'}};

RK.page({id:'close',name:'Closing calendar',rail:[],render:function(ctx){
 var local=ctx.local,plan=local.plan||'month';local.days=local.days||{month:DP.START.month,quarter:DP.START.quarter,year:DP.START.year};
 var day=local.days[plan],m=DP.cal(plan,day),u=m.P.unit,view=local.view||'cal';
 if(local.owner&&local.owner!=='all'&&m.owners.indexOf(local.owner)<0)local.owner='all';
 var owner=local.owner||'all';
 ctx.find(DP.calFinding(m));
 var ins=DP.calInsight(m);
 ctx.insight({text:ins.text,step:ins.step,label:ins.label,why:ins.why==='payables'?function(){return payDrill(m)}:ins.why==='review'?function(){return taskDrill(m,'Tasks in review',m.steps.filter(function(s){return s.state==='review'}))}:null});
 ctx.lead(function(el){RK.toggle(el,{label:'Which close',options:[['month','Month end'],['quarter','Quarter end'],['year','Year end']],value:plan,onChange:function(v){local.plan=v;local.task=null;ctx.redraw()}})});

 var figs=ctx.slot('figs','rk-top dp-figs'),fl=ctx.slot('fl','',figs);
 var pickDrill=function(state,title){return function(){return taskDrill(m,title,m.steps.filter(function(x){return x.state===state}))}};
 RK.figures(fl,[{label:'Done',value:String(m.n.done),sub:'of '+m.total+' tasks',size:'l',drill:m.n.done?pickDrill('done','Tasks done'):null},
  {label:'In review',value:String(m.n.review),sub:'prepared, waiting for approval',size:'l',drill:m.n.review?pickDrill('review','Tasks in review'):null},
  {label:'Waiting',value:String(m.n.wait),sub:'not started',size:'l',drill:m.n.wait?pickDrill('wait','Tasks waiting'):null},
  {label:'Prepared by AI',value:String(m.ai),sub:'of the '+m.n.done+' finished tasks',size:'l'},
  {label:'Days to close a month',value:String(D.CLOSEDAYS[11]),sub:D.CLOSEDAYS[0]+' in January, '+D.CLOSEDAYS[11]+' in December',size:'l'}]);

 /* the calendar */
 var title=plan==='month'?'Month end, December 2026':plan==='quarter'?'Quarter end, October to December 2026':'Year end 2026';
 var vis=m.steps.filter(function(s){return owner==='all'||s.who===owner}),vd=vis.filter(function(s){return s.state==='done'}).length;
 panel(ctx.slot('cal','rk-cell dp-calbox'),{title:title,
  sub:(owner==='all'?'Position '+(u==='Week'?'in ':'on ')+dayName(m)+'. ':'Showing '+role(owner).replace(/^the /,'the ')+': '+vis.length+(vis.length===1?' task, ':' tasks, ')+vd+' done. ')+(view==='cal'?'Select a task to see its owner, what AI prepares and the document it leaves.':'Select a column heading to sort the list.'),
  control:function(box){
   if(!box._b){box._b=1;box.classList.add('dp-controls');
    var d=h('div','dp-ctl dp-ctl-day');box._lab=h('span','dp-lab');box._day=h('div');d.append(box._lab,box._day);
    var o=h('label','dp-ctl');o.append(h('span','dp-lab','Owner'));box._sel=h('select');o.append(box._sel);
    var vw=h('div','dp-ctl dp-ctl-view');box._view=h('div');vw.append(box._view);
    box.append(d,o,vw);
    box._sel.onchange=function(){local.owner=box._sel.value;local.task=null;ctx.redraw()}}
   var lab=u==='Week'?'Week':'Working day';box._lab.textContent=lab;
   RK.toggle(box._day,{label:lab,options:range(m.P.n).map(function(i){return[i+1,String(i+1)]}),value:day,onChange:function(v){local.days[plan]=v;ctx.redraw()}});
   box._day.firstChild.style.setProperty('--n',m.P.n);
   var ops='<option value="all">All owners</option>'+m.owners.map(function(x){return'<option value="'+esc(x)+'">'+esc(x)+'</option>'}).join('');if(box._sel._h!==ops){box._sel._h=ops;box._sel.innerHTML=ops}box._sel.value=local.owner||'all';
   RK.toggle(box._view,{label:'View',options:[['cal','Calendar'],['list','Task list']],value:view,onChange:function(v){local.view=v;ctx.redraw()}})},
  legend:view==='cal'?'<span class="rk-key"><i class="dp-k done"></i>Done</span><span class="rk-key"><i class="dp-k review"></i>In review</span><span class="rk-key"><i class="dp-k wait"></i>Waiting</span><span class="rk-key">'+AIM+'AI prepares this task, a person approves it</span>':'',
  draw:function(host){if(host._view!==view){host._view=view;host._st=null;host._h=null;host.innerHTML=''}if(view==='cal')calendar(host,m,local,ctx);else taskList(host,m,local,ctx)}});

 /* progress and days to close */
 var row=ctx.slot('row1','rk-row rk-62'),l=ctx.slot('prog','rk-cell',row),r=ctx.slot('days','rk-cell',row);
 var int=function(x){return String(Math.round(x))},cats=range(m.P.n).map(function(i){return(u==='Week'?'Wk ':'Day ')+(i+1)});
 RK.line(ctx.slot('progress','',l),{title:'Progress of the close',sub:'Tasks finished, by '+u.toLowerCase()+'. The solid line stops at '+dayName(m)+' with '+m.n.done+' done; the dashed line is the plan to the end.',h:280,hSmall:250,catHead:cap(u),cats:cats,labels:'ends',fmt:int,tickFmt:int,ref:{value:m.total,label:'All tasks'},
  series:[{name:'Finished',color:'#13253f',values:m.doneLine},{name:'Planned, by the end of the '+(u==='Week'?'week':'day'),color:'#8593a3',dash:true,values:m.planned}]});
 RK.line(ctx.slot('dline','',r),{title:'Days to close a month',sub:'Working days by month, 2026. From '+D.CLOSEDAYS[0]+' in January to '+D.CLOSEDAYS[11]+' in December.',h:280,hSmall:240,catHead:'Month',cats:MON,labels:'ends',fmt:int,tickFmt:int,series:[{name:'Working days to close',color:C.ink,values:D.CLOSEDAYS}]});

 /* work by owner */
 var load=m.load.slice().sort(function(a,b){return sum(b.days.map(function(x){return x.length}))-sum(a.days.map(function(x){return x.length}))||a.who.localeCompare(b.who)});
 var lnode=function(id,name,days){var v={};days.forEach(function(x,i){v['d'+i]=x.length});v.tot=sum(days.map(function(x){return x.length}));return{id:id,name:name,v:v,/* on a phone the day columns are too narrow to tap, so only the totals open */
   drill:function(key){if(narrow.matches&&key!=='tot')return null;var rows=key==='tot'?[].concat.apply([],days):days[+key.slice(1)];return rows.length?taskDrill(m,name+(key==='tot'?'':', '+u.toLowerCase()+' '+(+key.slice(1)+1)),rows):null}}};
 var sm=narrow.matches,wcols=range(m.P.n).map(function(i){return{key:'d'+i,name:sm?String(i+1):cats[i],fmt:'n',heat:true,dash:true,w:sm?38:62}}).concat([{key:'tot',name:'Tasks',fmt:'n',hi:true,w:sm?46:72}]);
 var byDay=range(m.P.n).map(function(i){return[].concat.apply([],load.map(function(o){return o.days[i]}))});
 RK.matrix(ctx.slot('load','rk-cell dp-load'),{sortable:false,title:'Work by owner',sub:'Number of tasks by owner and '+u.toLowerCase()+'. Darker is busier.'+(plan==='year'?' A task that runs over several weeks is counted in the week it starts.':''),rowHead:'Owner',nameW:210,
  rows:load.map(function(o,i){return lnode('w'+i,o.who,o.days)}),total:lnode('wtot','Total',byDay),cols:wcols});

 /* balance review, and what the close feeds */
 var row2=ctx.slot('row2','rk-row dp-row2'),bl=ctx.slot('revcell','rk-cell dp-review',row2),fd=ctx.slot('feeds','rk-cell dp-feeds',row2);
 bl.hidden=plan!=='month';row2.classList.toggle('one',plan!=='month');
 if(plan==='month'){var okN=m.bal.length-m.open;
  var rows=m.bal.map(function(b){var dr=b.id==='ar';return'<tr'+(b.ok?'':' class="open"')+'><th scope="row">'+esc(b.name)+'</th><td class="num" data-l="Ledger">'+(dr?'<button type="button" class="rk-fig" data-k="ar" data-ar="1" aria-haspopup="dialog" aria-label="'+k(b.ledger)+', receivables in the ledger. Behind this figure">'+k(b.ledger)+'</button>':k(b.ledger))+'</td><td class="num" data-l="Support">'+k(b.support)+'</td><td class="dp-from" data-l="Supported by">'+esc(b.from)+'</td><td class="num'+(b.ok?'':' neg')+'" data-l="Difference">'+k(b.diff)+'</td><td class="dp-verdict '+(b.ok?'ok':'no')+'"><span>'+(b.ok?ICON.check+'Supported':ICON.warn+'Point open')+'</span>'+(b.ok?'':'<em>'+esc(b.reason)+'</em>')+'</td></tr>'}).join('');
  if(html(bl,'<div class="rk-titles"><h3>Balance review at 31 Dec 2026</h3><p>In thousands. Each balance in the ledger is set against its support. '+okN+' supported, '+m.open+(m.open===1?' point':' points')+' open.</p></div><table class="rk-plain"><thead><tr><th scope="col">Balance</th><th scope="col" class="num">Ledger</th><th scope="col" class="num">Support</th><th scope="col">Supported by</th><th scope="col" class="num">Difference</th><th scope="col">Verdict</th></tr></thead><tbody>'+rows+'</tbody></table>')){
   var b=bl.querySelector('[data-ar]');if(b)b.onclick=function(){RK.drill({title:'Receivables in the ledger at 31 Dec 2026',figure:m.bal[1].ledger,rows:RK.invRows(RK.openList(AS_AT))})}}}
 html(fd,'<div class="rk-titles"><h3>What the close feeds</h3><p>The next six filings in the three markets, and where their figures come from.</p></div><table class="rk-plain"><thead><tr><th scope="col">Date</th><th scope="col">Country</th><th scope="col">Filing</th><th scope="col">Figures come from</th></tr></thead><tbody>'
  +DP.filings(6).map(function(x){return'<tr><th scope="row">'+esc(x.date)+'</th><td data-l="Country">'+esc(x.country)+'</td><td data-l="Filing">'+esc(x.what)+'</td><td data-l="Figures come from">'+esc(x.from)+'</td></tr>'}).join('')+'</tbody></table><p class="dp-small">As at '+esc(RULES.asAt)+', for a private company with a December year end.</p>');
 ctx.ties(m.ties)}});
})(typeof window!=='undefined'?window:globalThis);
