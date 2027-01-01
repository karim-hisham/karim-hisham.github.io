/* Reports 1, 4, 5 and 6: Board page, Plan against actual, Cash 13 weeks, Close and checks.
   The models are plain functions so every tie-out can be recomputed in node; the drawing follows them.
   Most visuals come from report-kit.js. The cash chart, revenue chart, plan bridge, close calendar and the
   small board tables are drawn here, in the same frame and with the same classes. */
(function(root){
'use strict';
var D=root.DATA,RK=root.RK,F=D.F,sum=RK.sum,k=RK.k;
var SEG=D.SEG,MKT=D.MKT,MON=D.MON,AS_AT=D.AS_AT;
var MONTH=['January','February','March','April','May','June','July','August','September','October','November','December'];
var PL=root.PL={};
var range=function(n){var a=[],i;for(i=0;i<n;i++)a.push(i);return a};
var signed=function(x,f){f=f||k;return(Math.abs(x)<50?'':x>0?'+':'−')+f(Math.abs(x))};
var word=function(n){return n<=10?RK.WORDS[n]:String(n)};
var cap=function(s){return s.charAt(0).toUpperCase()+s.slice(1)};
var list=function(a){return a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1]};
var monthOf=function(t){var x=D.date(t);return x.y===2026?x.m:-1};
var monthEnd=function(m,y){return Date.UTC(y||2026,m+1,0)/864e5};
var ties=function(a){return a};

/* ---------------- revenue from the invoices: issued less credit notes ---------------- */
PL.revRows=function(a,z,seg,mkt){var rows=[];D.INV.forEach(function(v){if(seg!==undefined&&seg!==null&&v.seg!==seg)return;if(mkt!==undefined&&mkt!==null&&v.mkt!==mkt)return;
  var m=monthOf(v.date);if(m>=a&&m<=z)rows.push({no:v.no,customer:'Customer '+v.c,day:v.date,what:'Invoice',amt:v.amt,seg:v.seg,mkt:v.mkt,m:m});
  if(v.cn&&(v.paid===null||v.paid>v.cnDate)){m=monthOf(v.cnDate);if(m>=a&&m<=z)rows.push({no:v.no,customer:'Customer '+v.c,day:v.cnDate,what:'Credit note',amt:-v.cn,seg:v.seg,mkt:v.mkt,m:m})}});
 return rows.sort(function(p,q){return p.day-q.day||p.no.localeCompare(q.no)})};

/* shares to one decimal that add up to 100.0: the largest remainders take the last tenths */
PL.shares=function(values){var t=sum(values);if(!t)return values.map(function(){return 0});var raw=values.map(function(x){return x/t*1000}),out=raw.map(Math.floor),left=1000-sum(out);
 raw.map(function(x,i){return{i:i,r:x-out[i]}}).sort(function(a,b){return b.r-a.r||a.i-b.i}).slice(0,left).forEach(function(x){out[x.i]++});return out.map(function(x){return x/10})};

/* ====================================================================== 1. board page */
/* pick: {seg, mkt} chosen by selecting a row in one of the two small tables */
PL.board=function(pick){pick=pick||{};var seg=pick.seg,mkt=pick.mkt,hasS=seg!==undefined,hasM=mkt!==undefined;
 var act=D.pl('actual',0,11),bud=D.pl('budget',0,11),mon=range(12).map(function(m){return D.pl('actual',m,m)});
 var ag=D.aging(AS_AT),cash=D.cash(),agPrev=D.aging(monthEnd(11,2025));
 var share=mon.map(function(_,m){var a=D.aging(monthEnd(m));return a.total?a.overdue/a.total:0});
 var m={pick:pick,act:act,bud:bud,ag:ag,cash:cash};
 m.measures=[
  {id:'rev',name:'Revenue',to:'plan',value:k(act.revenue),dir:act.revenue<bud.revenue?-1:1,words:k(Math.abs(act.revenue-bud.revenue))+(act.revenue<bud.revenue?' below budget':' above budget'),good:act.revenue>=bud.revenue,
    base:'Budget '+k(bud.revenue),spark:mon.map(function(x){return x.revenue}),span:'Month by month, 2026'},
  {id:'gm',name:'Gross margin',to:'plan',value:RK.pct(act.margin),dir:act.margin<bud.margin?-1:1,words:Math.abs((act.margin-bud.margin)*100).toFixed(1)+' points '+(act.margin<bud.margin?'below budget':'above budget'),good:act.margin>=bud.margin,
    base:'Budget '+RK.pct(bud.margin),spark:mon.map(function(x){return x.margin}),sparkFmt:'pct',span:'Month by month, 2026'},
  {id:'res',name:'Operating result',to:'plan',value:k(act.result),dir:act.result<bud.result?-1:1,words:k(Math.abs(act.result-bud.result))+(act.result<bud.result?' below budget':' above budget'),good:act.result>=bud.result,
    base:'Budget '+k(bud.result),spark:mon.map(function(x){return x.result}),span:'Month by month, 2026'},
  {id:'cash',name:'Cash on hand',to:'cash',value:k(cash.open),dir:cash.open<D.FLOOR?-1:1,words:k(Math.abs(cash.open-D.FLOOR))+(cash.open<D.FLOOR?' below the minimum':' above the minimum'),good:cash.open>=D.FLOOR,
    base:'Minimum '+k(D.FLOOR),spark:[cash.open].concat(cash.close),span:'Next 13 weeks'},
  {id:'ovd',name:'Overdue share',to:'aging',value:RK.pct(ag.overdue/ag.total),dir:ag.overdue/ag.total>agPrev.overdue/agPrev.total?1:-1,words:Math.abs((ag.overdue/ag.total-agPrev.overdue/agPrev.total)*100).toFixed(1)+' points '+(ag.overdue/ag.total>agPrev.overdue/agPrev.total?'higher':'lower')+' in a year',good:ag.overdue/ag.total<=agPrev.overdue/agPrev.total,
    base:'31 Dec 2025: '+RK.pct(agPrev.overdue/agPrev.total),spark:share,sparkFmt:'pct',span:'Month ends, 2026'},
  {id:'close',name:'Days to close',to:'close',value:String(D.CLOSEDAYS[11]),good:D.CLOSEDAYS[11]<=D.CLOSEDAYS[0],
    base:'January: '+D.CLOSEDAYS[0],spark:D.CLOSEDAYS,sparkFmt:'n',span:'Month by month, 2026'}];
 var dc=D.CLOSEDAYS[11]-D.CLOSEDAYS[0];m.measures[5].dir=dc<0?-1:dc>0?1:0;m.measures[5].words=dc<0?-dc+' days faster than January':dc>0?dc+' days slower than January':'No change since January';

 /* bridge: budgeted result to actual result, one step per line of the profit and loss */
 var steps=[{name:'Budget result',value:bud.result,total:true},{name:'Revenue',value:act.revenue-bud.revenue}];
 D.COST.forEach(function(n,i){var e=bud.cost[i]-act.cost[i];if(Math.abs(e)>=50)steps.push({name:n,value:e})});
 steps.push({name:'Actual result',value:act.result,total:true});
 steps.forEach(function(s){if(!s.total)s.tone=s.value>=0?'good':'bad'});
 m.steps=steps;

 /* the three decisions */
 var over=ag.open.filter(function(x){return x.b>=4}),oc={};over.forEach(function(x){oc[x.c]=(oc[x.c]||0)+x.bal});
 var owners=Object.keys(oc).map(function(c){return{c:+c,v:oc[c]}}).sort(function(a,b){return b.v-a.v}),oldest=Math.max.apply(0,over.map(function(x){return x.late}).concat(0));
 var top2=owners.slice(0,2);
 var gap=SEG.map(function(n,i){return{i:i,d:act.rev[i]-bud.rev[i]}}).sort(function(a,b){return a.d-b.d})[0];
 var lw=cash.lowWeek-1,outs=cash.out.filter(function(o){return o.v[lw]<0}).sort(function(a,b){return a.v[lw]-b.v[lw]}).map(function(o){return{People:'salaries',Suppliers:'supplier payments',Taxes:'taxes','Premises and systems':'premises','Loan and leases':'loan and lease payments'}[o.name]});
 m.over=over;
 m.decisions=[
  {id:'old',title:'Oldest receivables',figure:k(ag.over90),unit:'more than 90 days late',to:'aging',link:'Receivables aging',
   text:'Customers '+list(top2.map(function(x){return String(x.c)}))+' hold '+k(sum(top2,'v'))+' of it between them, and the oldest invoice is '+oldest+' days past its due date.'},
  {id:'seg',title:SEG[gap.i]+(gap.d<0?' below budget':' against budget'),figure:k(Math.abs(gap.d)),unit:(gap.d<0?'less':'more')+' revenue than budgeted, 2026',to:'plan',link:'Plan against actual',seg:gap.i,
   text:SEG[gap.i]+' billed '+k(act.rev[gap.i])+' against a budget of '+k(bud.rev[gap.i])+', the widest gap of the five segments at '+RK.pct(Math.abs(gap.d)/bud.rev[gap.i])+'.'},
  {id:'cash',title:'Lowest cash week',figure:k(cash.low),unit:'in the week to '+RK.longDay(cash.weeks[lw]),to:'cash',link:'Cash, 13 weeks',week:lw,
   text:cap(list(outs))+' leave together in week '+cash.lowWeek+', which leaves '+(cash.low>=D.FLOOR?k(cash.low-D.FLOOR)+' above':k(D.FLOOR-cash.low)+' below')+' the minimum of '+k(D.FLOOR)+'.'}];

 /* revenue by month, by segment, against budget */
 var rows=PL.revRows(0,11);
 var match=function(r,s,mk){return(s===undefined||r.seg===s)&&(mk===undefined||r.mkt===mk)};
 var segs=hasS?[seg]:range(5);
 m.monthly=segs.map(function(s){var v=range(12).map(function(){return 0});rows.forEach(function(r){if(match(r,s,mkt))v[r.m]+=r.amt});return{seg:s,name:SEG[s],color:RK.SEG_COL[s],values:v}});
 m.budgetLine=hasM?null:range(12).map(function(i){var b=D.pl('budget',i,i);return hasS?b.rev[seg]:b.revenue});

 /* by market: revenue, owed, over 90, share of owed, days to collect */
 var byM=function(mk){var f={};if(mk!==undefined)f.mkt=[mk];if(hasS)f.seg=[seg];var a=D.aging(AS_AT,f),r=0;rows.forEach(function(x){if(match(x,seg,mk))r+=x.amt});return{rev:r,owed:a.total,over:a.over90,dso:RK.dsoOf(AS_AT,f),n:a.open.length,open:a.open}};
 m.markets=MKT.map(function(n,i){var x=byM(i);x.mkt=i;x.name=n;return x});
 m.marketTotal=byM(undefined);
 PL.shares(m.markets.map(function(x){return x.owed})).forEach(function(v,i){m.markets[i].share=v});
 m.segRows=SEG.map(function(n,i){return{seg:i,name:n,a:act.rev[i],b:bud.rev[i],d:act.rev[i]-bud.rev[i]}});

 var tot=m.monthly.reduce(function(s,x){return s+sum(x.values)},0),f={};if(hasS)f.seg=[seg];if(hasM)f.mkt=[mkt];
 var ledgerRev=0;D.INV.forEach(function(v){if(!match(v,seg,mkt))return;if(monthOf(v.date)>=0)ledgerRev+=v.amt;if(v.cn&&monthOf(v.cnDate)>=0&&(v.paid===null||v.paid>v.cnDate))ledgerRev-=v.cn});
 m.ties=ties([{left:'Revenue by month',a:tot,right:'invoices issued less credit notes',b:ledgerRev},
  {left:'Segments',a:sum(m.segRows,'a'),right:'revenue in the P&L',b:act.revenue},
  {left:'Budget result and the steps of the bridge',a:sum(steps.slice(0,-1),'value'),right:'actual result',b:act.result,expr:false},
  {left:'Markets owed',a:sum(m.markets,'owed'),right:'ledger balance',b:RK.ledger(AS_AT,hasS?{seg:[seg]}:{})}]);
 return m};
PL.boardFinding=function(m){var a=m.act,b=m.bud,d=a.result-b.result,rd=a.revenue-b.revenue;
 return'The 2026 operating result of '+k(a.result)+' is '+k(Math.abs(d))+(d<0?' below':' above')+' budget; revenue '+(rd<0?'fell short by ':'was ahead by ')+k(Math.abs(rd))};

/* ====================================================================== cash, 13 weeks */
PL.cash=function(late,hold){var c=D.cash({late:late,hold:hold}),base=D.cash();
 var byWeek=range(13).map(function(){return[]}),later=[],never=[];
 D.INV.forEach(function(v){var b=D.bal(v,AS_AT);if(!b)return;var o={no:v.no,customer:'Customer '+v.c,due:v.due,late:Math.max(0,AS_AT-v.due),amt:b,pay:v.paid===null?null:v.paid+late};
  if(v.paid===null){never.push(o);return}var w=Math.max(0,Math.ceil((v.paid+late-AS_AT)/7)-1);if(w<13)byWeek[w].push(o);else later.push(o)});
 var opening=[c.open].concat(c.close.slice(0,12));
 var ins=[{name:'Open invoices',color:'#2a9d84',v:c.collected},{name:'New invoices',color:'#8fc9ba',v:c.fresh}];
 var OC=['#33496a','#4f6684','#7286a1','#94a5bc','#b9c5d3'];
 var outs=c.out.map(function(o,i){return{name:o.name,color:OC[i],v:o.v}});
 var inT=range(13).map(function(i){return c.collected[i]+c.fresh[i]}),outT=range(13).map(function(i){return sum(outs.map(function(o){return o.v[i]}))});
 var under=range(13).filter(function(i){return c.close[i]<c.floor});
 var m={late:late,hold:hold,c:c,base:base,weeks:c.weeks,opening:opening,ins:ins,outs:outs,inT:inT,outT:outT,net:c.net,close:c.close,floor:c.floor,low:c.low,lowWeek:c.lowWeek,under:under,byWeek:byWeek,later:later,never:never};
 var expected=sum(byWeek.map(function(l){return sum(l,'amt')}));
 m.ties=ties([
  {left:'Opening '+k(c.open)+' + money in '+k(sum(inT))+' − money out '+k(-sum(outT)),a:c.open+sum(inT)+sum(outT),right:'closing cash',b:c.close[12],expr:true},
  {left:'Collections from open invoices',a:sum(c.collected),right:'open invoices expected in the period',b:expected},
  {left:'Expected '+k(expected)+' + later '+k(sum(later,'amt'))+' + no date '+k(sum(never,'amt')),a:expected+sum(later,'amt')+sum(never,'amt'),right:'aging total',b:D.aging(AS_AT).total,expr:true}]);
 return m};
PL.cashFinding=function(m){var cond=[];if(m.late)cond.push('customers pay '+m.late+(m.late===1?' day':' days')+' later');if(m.hold)cond.push('supplier payments are held '+m.hold+' days');
 var lead=cond.length?'If '+cond.join(' and ')+', ':'';
 if(!m.under.length)return cap(lead+(lead?'cash':'Cash')+' stays above the minimum in all 13 weeks; the lowest point is '+k(m.low)+' in week '+m.lowWeek);
 return cap(lead+'cash falls below the minimum in week '+(m.under[0]+1)+(m.under.length>1?' and is under it in '+word(m.under.length)+' of the 13 weeks':''))};

/* ====================================================================== plan against actual */
var CMP={budget:'Budget',f1:'Forecast 3+9',f2:'Forecast 9+3',last:'Last year'};PL.CMP=CMP;
PL.plan=function(period,month,cmp){var a=period==='month'?month:0,z=period==='year'?11:month;
 var P={};['last','budget','f1','f2','actual'].forEach(function(s){P[s]=D.pl(s,a,z)});
 var KEYS=['last','budget','f1','f2','actual'];
 var row=function(id,name,get,opt){opt=opt||{};var v={};KEYS.forEach(function(s){v[s]=get(P[s])});var diff=opt.ratio?v.actual-v[cmp]:opt.cost?v[cmp]-v.actual:v.actual-v[cmp];
  v['var']=diff;v.pct=opt.ratio||!v[cmp]?null:diff/Math.abs(v[cmp]);var o={id:id,name:name,v:v};for(var q in opt)o[q]=opt[q];return o};
 var rows=SEG.map(function(n,i){return row('s'+i,n,function(p){return p.rev[i]},{seg:i,rev:true})});
 rows.push(row('revenue','Revenue',function(p){return p.revenue},{strong:true,rev:true}));
 rows.push(row('c0',D.COST[0],function(p){return p.cost[0]},{cost:true}));
 rows.push(row('gross','Gross profit',function(p){return p.gross},{strong:true}));
 rows.push(row('margin','Gross margin',function(p){return p.margin},{ratio:true}));
 [1,2,3,4].forEach(function(i){rows.push(row('c'+i,D.COST[i],function(p){return p.cost[i]},{cost:true}))});
 rows.push(row('result','Operating result',function(p){return p.result},{strong:true}));
 rows.push(row('ros','Result as share of revenue',function(p){return p.revenue?p.result/p.revenue:0},{ratio:true}));
 var A=P.actual,C=P[cmp];
 var steps=[{name:CMP[cmp]+' result',value:C.result,total:true}];
 SEG.forEach(function(n,i){steps.push({name:n,value:A.rev[i]-C.rev[i],kind:'Revenue',seg:i})});
 D.COST.forEach(function(n,i){steps.push({name:n,value:C.cost[i]-A.cost[i],kind:'Costs'})});
 steps.push({name:'Actual result',value:A.result,total:true});
 var risk=D.RISK.map(function(r,i){return{i:i,name:r[0],lik:r[1],full:r[2],w:r[1]/100*r[2]}}).sort(function(p,q){return q.w-p.w});
 var months=range(12).map(function(i){return{a:D.pl('actual',i,i),c:D.pl(cmp,i,i)}});
 var revRows=PL.revRows(a,z);
 var m={period:period,month:month,cmp:cmp,a:a,z:z,P:P,rows:rows,steps:steps,risk:risk,net:sum(risk,'w'),months:months,revRows:revRows};
 var segSum=sum(rows.slice(0,5).map(function(r){return r.v.actual}));
 m.ties=ties([{left:'Segments',a:segSum,right:'revenue',b:A.revenue},
  {left:'Revenue '+k(A.revenue)+' − costs '+k(sum(A.cost)),a:A.revenue-sum(A.cost),right:'operating result',b:A.result,expr:true},
  {left:'Bridge ends at',a:sum(steps.slice(0,-1),'value'),right:'actual result',b:A.result},
  {left:'Revenue',a:A.revenue,right:'invoices issued less credit notes',b:sum(revRows,'amt')}]);
 return m};
PL.span=function(m){return m.a===m.z?MONTH[m.a]+' 2026':m.a===0&&m.z===11?'2026':'January to '+MONTH[m.z]+' 2026'};
PL.planFinding=function(m){var A=m.P.actual,C=m.P[m.cmp],d=A.result-C.result,name=CMP[m.cmp].toLowerCase().replace('forecast','forecast'),span=PL.span(m);
 var than=m.cmp==='last'?'last year':'the '+name;
 if(Math.abs(d)<50&&Math.abs(A.revenue-C.revenue)<50)return'For '+span+' the actual result equals '+than+', because those months are already actual in it';
 var eff=m.steps.slice(1,-1).slice().sort(function(p,q){return d<0?p.value-q.value:q.value-p.value})[0];
 return'Operating result for '+span+' is '+k(Math.abs(d))+(d<0?' below ':' above ')+than+'; the largest part is '+eff.name+(eff.kind==='Revenue'?' revenue':'')+' at '+signed(eff.value)};

/* ====================================================================== close and checks */
var TRACKS=['Cash and bank','Receivables','Payables','Assets and leases','Payroll and taxes','Review and report'];
var STEPS=[ /* track, working day, short name, full name */
 [0,1,'Statements','Import the bank statements'],[0,1,'Matching','Match receipts and payments'],[0,2,'Reconcile','Reconcile every bank account'],[0,3,'Sign off','Sign off the cash balance'],
 [1,1,'Cut-off','Cut off sales invoices'],[1,2,'Receipts','Apply receipts to invoices'],[1,3,'Aging review','Review the aging and the disputes'],[1,4,'Control a/c','Agree the ledger to the control account'],
 [2,1,'Invoices','Post supplier invoices'],[2,2,'Cut-off','Check for invoices after cut-off'],[2,3,'Statements','Match supplier statements'],[2,4,'Accruals','Post and review accruals'],
 [3,2,'Additions','Post additions and disposals'],[3,3,'Depreciation','Run depreciation'],[3,4,'Leases','Update the lease schedule'],
 [4,1,'Payroll','Post the payroll'],[4,2,'Control a/c','Reconcile the payroll control account'],[4,4,'Taxes','Reconcile the tax accounts'],[4,5,'Tax review','Review the tax return'],
 [5,4,'Balances','Review the balance sheet'],[5,5,'P&L review','Review the profit and loss'],[5,5,'Cash plan','Update the 13-week cash forecast'],[5,6,'Board page','Prepare the board page'],[5,6,'Lock period','Sign off and lock the period']];
PL.TRACKS=TRACKS;
PL.close=function(day){var steps=STEPS.map(function(s,i){return{i:i,track:s[0],day:s[1],short:s[2],full:s[3],state:s[1]<day?'done':s[1]===day?'review':'wait'}});
 var n={done:0,review:0,wait:0};steps.forEach(function(s){n[s.state]++});
 var cash=D.cash(),ag=D.aging(AS_AT);
 /* balances in units: cash and receivables come from the data, the other six are invented for this sample */
 var bal=[
  {id:'cash',name:'Cash and bank',ledger:D.CASH0,support:cash.open,from:'Bank statements'},
  {id:'ar',name:'Receivables',ledger:RK.ledger(AS_AT),support:ag.total,from:'Open invoice list'},
  {id:'pre',name:'Prepayments',ledger:214600,support:214600,from:'Prepayment schedule'},
  {id:'fa',name:'Fixed assets',ledger:1186400,support:1186400,from:'Asset register'},
  {id:'ap',name:'Payables',ledger:1312700,support:1307300,from:'Supplier listing',reason:'One invoice received after cut-off'},
  {id:'acc',name:'Accruals',ledger:486900,support:486900,from:'Accrual schedule'},
  {id:'tax',name:'Taxes',ledger:215200,support:215200,from:'Tax returns'},
  {id:'lease',name:'Leases',ledger:655300,support:655300,from:'Lease schedule'}];
 bal.forEach(function(b){b.diff=b.ledger-b.support;b.ok=Math.abs(b.diff)<50});
 var open=bal.filter(function(b){return!b.ok}).length;
 var m={day:day,steps:steps,n:n,bal:bal,open:open,days:D.CLOSEDAYS};
 var ap=bal[4];
 m.ties=ties([{left:'Cash in the ledger',a:D.CASH0,right:'opening cash of the forecast',b:cash.open},
  {left:'Receivables in the ledger',a:bal[1].ledger,right:'aging total',b:ag.total},
  {left:'Payables '+k(ap.ledger)+' − listing '+k(ap.support),a:ap.ledger-ap.support,right:'difference on the open point',b:ap.diff,expr:true},
  {left:'Done '+n.done+' + in review '+n.review+' + waiting '+n.wait,a:(n.done+n.review+n.wait)*1000,right:'steps in the calendar',b:steps.length*1000,expr:true,fmt:function(x){return String(x/1000)}}]);
 return m};
PL.closeFinding=function(m){var d=D.CLOSEDAYS[0]-D.CLOSEDAYS[11];
 return'December closed in '+D.CLOSEDAYS[11]+' working days, '+d+' fewer than January; '+(m.open?word(m.open)+' of the '+word(m.bal.length)+' balances still '+(m.open===1?'has':'have')+' a point open':'all '+word(m.bal.length)+' balances are supported')};

if(typeof module!=='undefined')module.exports=PL;
if(typeof document==='undefined')return;

/* ====================================================================== drawing */
var doc=document,S=root.SITE||{still:true},h=RK.h,ICON=RK.ICON,C=RK.C,esc=RK.esc;
if(!doc.querySelector('link[href$="report-plan.css"]')){var ln=doc.createElement('link');ln.rel='stylesheet';ln.href='assets/report-plan.css';doc.head.appendChild(ln)}
var clamp=function(x,a,b){return Math.max(a,Math.min(b,x))};
var mc=doc.createElement('canvas').getContext('2d');
var tw=function(s,size,wt){mc.font=(wt||400)+' '+(size||14)+'px Archivo,"Helvetica Neue",Arial,sans-serif';return mc.measureText(s).width*1.02};
var nice=function(lo,hi,n){if(hi<=lo)hi=lo+1000;var raw=(hi-lo)/(n||5),m=Math.pow(10,Math.floor(Math.log10(raw))),r=raw/m,step=(r<=1?1:r<=2?2:r<=2.5?2.5:r<=5?5:10)*m,a=Math.floor(lo/step+1e-9)*step,b=Math.ceil(hi/step-1e-9)*step,t=[];for(var v=a;v<=b+step/2;v+=step)t.push(Math.round(v));return{lo:a,hi:b,ticks:t,step:step}};
var tickK=function(v,step){return(v<0?'(':'')+k(Math.abs(v),step%1000===0?0:1)+(v<0?')':'')};
var isStill=function(){return S.still||doc.hidden};

/* draw again when a column that a chart lines up with changes height */
function follow(el){if(el._follow||!window.ResizeObserver)return;el._follow=1;var seen=el.offsetHeight;new ResizeObserver(function(){var h_=el.offsetHeight;if(h_&&Math.abs(h_-seen)>2&&el.offsetParent){seen=h_;requestAnimationFrame(RK.render)}else if(h_)seen=h_}).observe(el)}

/* ---- the same frame as a kit visual: title, Table and Focus, legend, drawing ---- */
var fdlg,uid=0;
function frame(slot,o){var v=slot._pv;
 if(!v){v=slot._pv={slot:slot,mode:'chart',iso:null,id:'plv'+(++uid)};slot.innerHTML='';slot.classList.add('rk-visual');
  v.top=h('div','rk-vhead');v.titles=h('div','rk-titles');v.tools=h('div','rk-tools');v.top.append(v.titles,v.tools);
  v.legend=h('div','rk-legend');v.host=h('div','rk-host');v.tbl=h('div','rk-tablewrap');v.tbl.hidden=true;v.tbl.tabIndex=0;slot.append(v.top,v.legend,v.host,v.tbl);
  if(o.control){v.box=h('div','rk-headbox');slot.insertBefore(v.box,v.legend)}
  if(o.table){v.tb=h('button','rk-tool',ICON.table+'<span>Table</span>');v.tb.type='button';v.tb.setAttribute('aria-pressed','false');v.tools.appendChild(v.tb);
   v.tb.onclick=function(){v.mode=v.mode==='table'?'chart':'table';var t=v.mode==='table';v.tb.setAttribute('aria-pressed',t);v.tbl.style.maxHeight=t?Math.max(v.host.offsetHeight+v.legend.offsetHeight,260)+'px':'';v.host.hidden=t;v.legend.classList.toggle('off',t);v.tbl.hidden=!t;paint(v)}}
  if(o.focus!==false){v.fb=h('button','rk-tool',ICON.focus+'<span>Focus</span>');v.fb.type='button';v.fb.setAttribute('aria-haspopup','dialog');v.tools.appendChild(v.fb);v.fb.onclick=function(){focusOpen(v)}}
  v.legend.addEventListener('click',function(e){var b=e.target.closest('button.rk-key');if(!b)return;var i=b.getAttribute('data-i');v.iso=v.iso===i?null:i;paint(v)});
  var lw=0;new ResizeObserver(function(){var w=v.host.clientWidth;if(w&&w!==lw){lw=w;if(v.mode==='chart')v.o.draw(v.host,{v:v,w:w,anim:false})}}).observe(v.host)}
 v.o=o;paint(v);return v}
function legendHTML(v,items){return items.map(function(s){var ic=s.line?'<i style="border-color:'+s.color+'"></i>':'<i style="background:'+s.color+'"></i>';
  return s.line?'<span class="rk-key line'+(s.dash?' dash':'')+'">'+ic+esc(s.name)+'</span>':'<button type="button" class="rk-key'+(v.iso!==null&&v.iso!==s.name?' dim':'')+'" data-i="'+esc(s.name)+'" aria-pressed="'+(v.iso===s.name)+'">'+ic+esc(s.name)+'</button>'}).join('')}
function plain(t,label){var row=function(r,tag){return'<tr>'+r.map(function(c,i){var neg=typeof c==='string'&&c.charAt(0)==='(';return i===0&&tag==='td'?'<th scope="row">'+esc(c)+'</th>':'<'+tag+(i?' class="num'+(neg?' neg':'')+'"':'')+(tag==='th'?' scope="col"':'')+'>'+esc(c)+'</'+tag+'>'}).join('')+'</tr>'};
 return'<table class="rk-plain"><caption class="vh">'+esc(label)+'</caption><thead>'+row(t.head,'th')+'</thead><tbody>'+t.rows.map(function(r){return row(r,'td')}).join('')+'</tbody>'+(t.foot?'<tfoot>'+t.foot.map(function(r){return row(r,'td')}).join('')+'</tfoot>':'')+'</table>'}
function paint(v){var o=v.o;var t='<h3 id="'+v.id+'">'+esc(o.title)+'</h3>'+(o.sub?'<p>'+esc(o.sub)+'</p>':'');if(v.titles._h!==t){v.titles._h=t;v.titles.innerHTML=t}
 if(v.box&&o.control)o.control(v.box);
 var lg=o.legend?legendHTML(v,o.legend):'';if(v.legend._h!==lg){v.legend._h=lg;var f=v.legend.contains(doc.activeElement)&&doc.activeElement.getAttribute('data-i');v.legend.innerHTML=lg;if(f){var b=v.legend.querySelector('[data-i="'+f+'"]');if(b)b.focus()}}
 if(v.mode==='table'){v.tbl.innerHTML=plain(o.table(),o.title);v.tbl.setAttribute('role','region');v.tbl.setAttribute('aria-label',o.title+', table')}
 else if(v.host.clientWidth)o.draw(v.host,{v:v,w:v.host.clientWidth,anim:true});
 if(v.fhost&&v.fhost.isConnected)o.draw(v.fhost,{v:v,w:v.fhost.clientWidth,anim:false,focus:true})}
function focusOpen(v){if(!fdlg){fdlg=h('dialog','x-reports rk-dlg rk-focus pl-focus');fdlg.setAttribute('aria-label','Visual in focus');fdlg.addEventListener('click',function(e){if(e.target===fdlg)fdlg.close()});doc.body.appendChild(fdlg)}
 fdlg.innerHTML='';var x=h('button','rk-x',ICON.x+'<span class="vh">Close</span>');x.type='button';x.onclick=function(){fdlg.close()};
 var head=h('div','rk-titles','<h3>'+esc(v.o.title)+'</h3>'+(v.o.sub?'<p>'+esc(v.o.sub)+'</p>':'')),leg=h('div','rk-legend',v.o.legend?legendHTML(v,v.o.legend):''),host=h('div','rk-fhost rk-host');
 fdlg.append(x,head,leg,host);v.fhost=host;fdlg.onclose=function(){v.fhost=null;RK.tip()};fdlg.showModal();v.o.draw(host,{v:v,w:host.clientWidth,anim:false,focus:true});x.focus()}

/* ---- tween a flat object of numbers ---- */
function tween(st,to,dur,fn){cancelAnimationFrame(st.raf);var from=st.cur;if(!dur||isStill()){st.cur=to;fn(to);return}
 var first=!from,f={},q;for(q in to)f[q]=from&&q in from?from[q]:(q.charAt(0)==='_'?to[q]:0);var t0=performance.now();
 var step=function(now){var p=clamp((now-t0)/dur,0,1),e=1-Math.pow(1-p,3),c={};for(q in to)c[q]=f[q]+(to[q]-f[q])*e;st.cur=c;fn(c);if(p<1)st.raf=requestAnimationFrame(step)};st.cur=f;fn(f);st.raf=requestAnimationFrame(step)}

var bar=function(x,y,w,ht,r){ht=Math.max(0,ht);var a=Math.min(Math.abs(r),ht,w/2);x=+x.toFixed(1);y=+y.toFixed(1);ht=+ht.toFixed(1);if(!a)return'M'+x+' '+y+'h'+w+'v'+ht+'h'+(-w)+'z';
 return r>0?'M'+x+' '+(y+ht)+'V'+(y+a)+'q0 '+(-a)+' '+a+' '+(-a)+'H'+(x+w-a)+'q'+a+' 0 '+a+' '+a+'V'+(y+ht)+'z':'M'+x+' '+y+'H'+(x+w)+'V'+(y+ht-a)+'q0 '+a+' '+(-a)+' '+a+'H'+(x+a)+'q'+(-a)+' 0 '+(-a)+' '+(-a)+'z'};
var T=function(x,y,s,cls,anchor,extra){return'<text x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'"'+(cls?' class="'+cls+'"':'')+(anchor?' text-anchor="'+anchor+'"':'')+(extra||'')+'>'+esc(s)+'</text>'};
var L=function(x1,y1,x2,y2,stroke,extra){return'<line x1="'+x1.toFixed(1)+'" y1="'+y1.toFixed(1)+'" x2="'+x2.toFixed(1)+'" y2="'+y2.toFixed(1)+'" stroke="'+stroke+'"'+(extra||'')+'/>'};

/* ---- stacked columns with money in above and money out below, lines on the same axis, and one hit area per period ----
   o: {cats:[[top,bottom]], up:[series], down:[series], line:{values,labels}, step:{values}, ghost:{values}, ref:{value,label},
       flags:[bool], foot:{title,values:[{s,good}]}, totals:bool, tip(i), click(i), label(i), upClick(i)} */
function stack(host,env,o){var v=env.v,key=env.focus?'f':'n',st=host._st;
 if(!st){st=host._st={};host.innerHTML='';var svg=doc.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('class','rk-svg pl-svg');svg.setAttribute('role','group');host.appendChild(svg);
  svg.innerHTML='<g class="pl-paint" aria-hidden="true"></g><g class="pl-hits"></g>';st.svg=svg;st.paint=svg.firstChild;st.hits=svg.lastChild;
  var find=function(t){return t&&t.getAttribute&&t.getAttribute('data-i')!==null?+t.getAttribute('data-i'):null};
  var over=function(i){st.on=i;st.draw&&st.draw(st.cur)};
  svg.addEventListener('pointermove',function(e){if(e.pointerType==='touch')return;var i=find(e.target);if(i===null){RK.tip();if(st.on!==null)over(null);return}RK.tip(st.o.tip(i),e.clientX,e.clientY);if(st.on!==i)over(i)});
  svg.addEventListener('pointerleave',function(){RK.tip();over(null)});
  svg.addEventListener('click',function(e){var i=find(e.target);if(i===null)return;RK.tip();if(e.target.getAttribute('data-up')!==null&&st.o.upClick)st.o.upClick(i);else if(st.o.click)st.o.click(i)});
  svg.addEventListener('focusin',function(e){var i=find(e.target);if(i===null||!e.target.matches(':focus-visible'))return;var r=e.target.getBoundingClientRect();over(i);RK.tip(st.o.tip(i),r.left+r.width/2,r.top+30)});
  svg.addEventListener('focusout',function(){RK.tip();over(null)});
  svg.addEventListener('keydown',function(e){var i=find(e.target);if(i===null)return;var n=st.o.cats.length,j=e.key==='ArrowRight'?Math.min(n-1,i+1):e.key==='ArrowLeft'?Math.max(0,i-1):e.key==='Home'?0:e.key==='End'?n-1:null;
   if(e.key==='Enter'||e.key===' '){e.preventDefault();RK.tip();if(st.o.click)st.o.click(i);return}if(e.key==='Escape'){RK.tip();return}if(j===null)return;e.preventDefault();var all=st.hits.querySelectorAll('[tabindex]');all[i].setAttribute('tabindex','-1');all[j].setAttribute('tabindex','0');all[j].focus()});
  st.on=null}
 st.o=o;var W=env.w,small=W<620,H=env.focus?Math.round(clamp(innerHeight*.62,320,620)):small?o.hSmall||o.h:o.h,n=o.cats.length;if(!W)return;
 var up=o.up,down=o.down||[],iso=v.iso;
 var num={};var hi=0,lo=0,i;
 up.forEach(function(s,j){s.v.forEach(function(x,i){num['u'+j+'_'+i]=x})});down.forEach(function(s,j){s.v.forEach(function(x,i){num['d'+j+'_'+i]=x})});
 for(i=0;i<n;i++){var p=sum(up.map(function(s){return s.v[i]})),q=sum(down.map(function(s){return s.v[i]}));hi=Math.max(hi,p);lo=Math.min(lo,q)}
 ['line','step','ghost'].forEach(function(key){var l=o[key];if(!l)return;l.values.forEach(function(x,i){num[key+i]=x;hi=Math.max(hi,x);lo=Math.min(lo,x)})});
 if(o.ref){hi=Math.max(hi,o.ref.value);lo=Math.min(lo,o.ref.value)}
 var sc=nice(lo,hi+(hi-lo)*(o.head||.06),small?4:o.ticks||6);num._hi=sc.hi;num._lo=sc.lo;
 var ml=Math.ceil(Math.max.apply(0,sc.ticks.map(function(t){return tw(tickK(t,sc.step),14)})))+10;
 var mr=o.ref&&!small?Math.ceil(Math.max(tw(o.ref.label,14,600),tw(k(o.ref.value),14,600),o.line?tw(k(o.line.values[n-1]),14,700):0))+14:4;
 var mt=o.mt||22,band=(W-ml-mr)/n,two=o.cats[0].length>1,every=Math.max(1,Math.ceil((Math.max.apply(0,o.cats.map(function(c){return tw(c[c.length-1],14)}))+6)/band));
 var footH=o.foot?48:0,flagH=o.flags?18:0,mb=(two&&every===1?40:24)+footH+flagH,ph=H-mt-mb;
 st.svg.setAttribute('width',W);st.svg.setAttribute('height',H);st.svg.setAttribute('viewBox','0 0 '+W+' '+H);st.svg.setAttribute('aria-label',o.label);
 var cw=Math.max(6,Math.min(46,Math.round(band*.6)));
 /* one tab stop, arrow keys between periods */
 var rects=st.hits.querySelectorAll('[tabindex]');
 if(rects.length!==n){var html='';for(i=0;i<n;i++)html+='<rect class="pl-hit" data-i="'+i+'" tabindex="'+(i?-1:0)+'" role="button" fill="transparent"/>';for(i=0;i<n;i++)if(o.upClick)html+='<rect class="pl-uphit" data-i="'+i+'" data-up="1" fill="transparent" aria-hidden="true"/>';st.hits.innerHTML=html;rects=st.hits.querySelectorAll('[tabindex]')}
 var ups=st.hits.querySelectorAll('[data-up]'),y=function(c,x){return mt+(c._hi-x)/((c._hi-c._lo)||1)*ph};
 for(i=0;i<n;i++){var x0=ml+band*i,r=rects[i];r.setAttribute('x',x0.toFixed(1));r.setAttribute('y',0);r.setAttribute('width',band.toFixed(1));r.setAttribute('height',H);r.setAttribute('aria-label',o.aria(i));
  if(ups[i]){var top=y(num,up[0].v[i]);ups[i].setAttribute('x',(x0+(band-cw)/2).toFixed(1));ups[i].setAttribute('y',top.toFixed(1));ups[i].setAttribute('width',cw);ups[i].setAttribute('height',Math.max(0,y(num,0)-top).toFixed(1))}}
 st.draw=function(c){if(!c)return;var s='',Y=function(x){return y(c,x)},cx=function(i){return ml+band*i+band/2},i;
  /* backgrounds, grid */
  for(i=0;i<n;i++){if(o.flags&&o.flags[i])s+='<rect x="'+(ml+band*i+1).toFixed(1)+'" y="'+mt+'" width="'+(band-2).toFixed(1)+'" height="'+ph+'" fill="'+C.heat0+'"/>';if(st.on===i)s+='<rect x="'+(ml+band*i+1).toFixed(1)+'" y="'+mt+'" width="'+(band-2).toFixed(1)+'" height="'+ph+'" fill="#13253f" opacity=".06"/>'}
  sc.ticks.forEach(function(t){var yy=Math.round(Y(t))+.5;if(yy<mt-3||yy>mt+ph+3)return;s+=L(ml,yy,W-mr,yy,t===0?'#8b95a0':C.grid);s+=T(ml-8,yy+5,tickK(t,sc.step),'axis','end')});
  for(i=0;i<n;i++){var x=Math.round(cx(i)-cw/2),a=0,b=0,topj=-1,botj=-1;up.forEach(function(q,j){if(num['u'+j+'_'+i]>0)topj=j});down.forEach(function(q,j){if(num['d'+j+'_'+i]<0)botj=j});
   up.forEach(function(q,j){var val=c['u'+j+'_'+i];if(val<1)return;var y1=Y(a+val),y0=Y(a);a+=val;var ht=y0-y1,g=ht>4?2:0;s+='<path d="'+bar(x,y1,cw,Math.max(.6,ht-g),j===topj?3:0)+'" fill="'+q.color+'"'+(iso!==null&&iso!==q.name?' opacity=".18"':'')+'/>'});
   down.forEach(function(q,j){var val=c['d'+j+'_'+i];if(val>-1)return;var y0=Y(b),y1=Y(b+val);b+=val;var ht=y1-y0,g=ht>4?2:0;s+='<path d="'+bar(x,y0+g,cw,Math.max(.6,ht-g),j===botj?-3:0)+'" fill="'+q.color+'"'+(iso!==null&&iso!==q.name?' opacity=".18"':'')+'/>'})}
  s+=L(ml,Math.round(Y(0))+.5,W-mr,Math.round(Y(0))+.5,'#8b95a0');
  if(o.ref){var ry=Y(o.ref.value);s+=L(ml,ry,W-mr,ry,C.clay,' stroke-width="1.5" stroke-dasharray="6 4"')}
  var path=function(key,vals){return'M'+vals.map(function(_,i){return cx(i).toFixed(1)+' '+Y(c[key+i]).toFixed(1)}).join('L')};
  if(o.ghost){s+='<path d="'+path('ghost',o.ghost.values)+'" fill="none" stroke="#a9b4c0" stroke-width="2" stroke-dasharray="3 4"/>';o.ghost.values.forEach(function(_,i){s+='<circle cx="'+cx(i).toFixed(1)+'" cy="'+Y(c['ghost'+i]).toFixed(1)+'" r="2.5" fill="#a9b4c0"/>'})}
  if(o.step){var d='';o.step.values.forEach(function(_,i){var yy=Y(c['step'+i]).toFixed(1);d+=(i?'L':'M')+(ml+band*i+2).toFixed(1)+' '+yy+'H'+(ml+band*(i+1)-2).toFixed(1)});s+='<path d="'+d+'" fill="none" stroke="#fff" stroke-width="5"/><path d="'+d+'" fill="none" stroke="'+C.ink+'" stroke-width="2.25"/>'}
  if(o.line){var vals=o.line.values;s+='<path d="'+path('line',vals)+'" fill="none" stroke="#fff" stroke-width="5.5" stroke-linejoin="round"/><path d="'+path('line',vals)+'" fill="none" stroke="'+C.ink+'" stroke-width="2.5" stroke-linejoin="round"/>';
   vals.forEach(function(val,i){var low=o.flags&&o.flags[i];s+='<circle cx="'+cx(i).toFixed(1)+'" cy="'+Y(c['line'+i]).toFixed(1)+'" r="'+(st.on===i?6:low?5:4)+'" fill="'+(low?C.bad:'#fff')+'" stroke="'+(low?C.bad:C.ink)+'" stroke-width="2"/>'});
   /* values: all of them when they fit, otherwise first, last, highest and lowest */
   var wide=band>=tw('(0,000.0)',14,600)-4,mx=Math.max.apply(0,vals),mn=Math.min.apply(0,vals),taken=[];
   var order=range(n).sort(function(a,b){var pr=function(i){return vals[i]===mn?0:i===0?1:i===n-1?2:vals[i]===mx?3:4};return pr(a)-pr(b)});
   order.forEach(function(i){var must=vals[i]===mn||i===0||i===n-1||vals[i]===mx;if(!wide&&!must)return;if(i===n-1&&mr>30)return;
    var s_=k(c['line'+i]),w=tw(k(vals[i]),14,700),px=clamp(cx(i),ml+w/2,W-mr-w/2),py=Y(c['line'+i])-10;
    var prev=i?vals[i-1]:vals[i],next=i<n-1?vals[i+1]:vals[i];if(vals[i]<prev&&vals[i]<=next&&Y(c['line'+i])+22<mt+ph)py=Y(c['line'+i])+21;
    var box=[px-w/2-2,py-13,px+w/2+2,py+3];if(taken.some(function(t){return box[0]<t[2]&&box[2]>t[0]&&box[1]<t[3]&&box[3]>t[1]}))return;taken.push(box);
    var colTop=sum(up.map(function(q,j){return c['u'+j+'_'+i]}));if(colTop>0&&py>Y(colTop)-1&&py-13<Y(0))s+='<rect x="'+(px-w/2-4).toFixed(1)+'" y="'+(py-14).toFixed(1)+'" width="'+(w+8).toFixed(1)+'" height="19" rx="3" fill="#fff" stroke="'+(o.flags&&o.flags[i]?C.bad:'#c3cad1')+'"/>';
    s+=T(px,py,s_,'pl-val'+(o.flags&&o.flags[i]?' low':''),'middle')})}
  /* right margin: last closing value and the minimum, kept apart */
  if(o.ref&&mr>30){var ry2=Y(o.ref.value),ly=o.line?Y(c['line'+(n-1)])+5:null,ty=ry2-4;
   if(ly!==null){if(Math.abs(ly-ry2)<36){if(ly<=ry2+5){ly=Math.min(ly,ry2-22);ty=ry2+15}else{ly=Math.max(ly,ry2+24);ty=ry2-20}}s+=T(W-mr+8,ly,k(c['line'+(n-1)]),'pl-val end'+(o.line.values[n-1]<o.ref.value?' low':''),'start')}
   s+=T(W-mr+8,ty,o.ref.label,'ref','start')+T(W-mr+8,ty+16,k(o.ref.value),'ref','start')}
  else if(o.ref){var lb=o.ref.label+' '+k(o.ref.value);s+=T(ml+2,Y(o.ref.value)-6,lb,'ref pl-halo','start')}
  /* totals above the columns, lifted over the budget line so they never collide */
  if(o.totals){var tot=range(n).map(function(i){return sum(up.map(function(q){return num['u0_0']===undefined?0:q.v[i]}))}),mxT=Math.max.apply(0,tot),mnT=Math.min.apply(0,tot),fits=band>=tw(k(mxT),14,600)*.8+2;
   for(i=0;i<n;i++){if(!fits&&!(i===0||i===n-1||tot[i]===mxT||tot[i]===mnT))continue;var ct=sum(up.map(function(q,j){return c['u'+j+'_'+i]})),top=Y(ct);if(o.step)top=Math.min(top,Y(c['step'+i]));var w2=tw(k(tot[i]),14,600);s+=T(clamp(cx(i),ml+w2*.4,W-w2*.4),top-8,k(ct),'total pl-halo'+(band<w2+4?' pl-narrow':''),'middle')}}
  /* period labels */
  var base=mt+ph+19;for(i=0;i<n;i++){if((n-1-i)%every)continue;var cat=o.cats[i];if(two&&every===1){s+=T(cx(i),base,cat[0],'axis','middle')+T(cx(i),base+17,cat[1],'cat'+(st.on===i?' sel':''),'middle')}else s+=T(clamp(cx(i),tw(cat[cat.length-1],14)/2,W-tw(cat[cat.length-1],14)/2),base,cat[cat.length-1],'cat'+(st.on===i?' sel':''),'middle')}
  if(o.flags)for(i=0;i<n;i++)if(o.flags[i]){var fy=base+(two&&every===1?35:18);if(band>=tw('Below',14,600)+2)s+=T(cx(i),fy,'Below','flag','middle');else s+='<path d="M'+(cx(i)-5)+' '+(fy-10)+'h10l-5 9z" fill="'+C.bad+'"/>'}
  if(o.foot){var fy2=H-6,fits2=band>=tw('(000.0)',14,600)*.8+1,tight=band<tw('(000.0)',14,600)+3;s+=L(ml,H-45,W-mr,H-45,C.grid);s+=T(ml,H-30,o.foot.title,'axis','start');
   o.foot.values.forEach(function(f,i){if(!fits2&&!(i===0||i===n-1))return;s+=T(cx(i),fy2,f.s,'total'+(f.good?' pl-good':' neg')+(tight?' pl-narrow':''),'middle')})}
  st.paint.innerHTML=s};
 tween(st,num,env.anim?(st.cur?300:600):0,st.draw)}

/* small html helpers */
var link=function(id,text,cls){return'<a class="'+(cls||'pl-link')+'" href="#'+id+'" data-go="'+id+'">'+esc(text)+'</a>'};
function goLinks(el){if(el._go)return;el._go=1;el.addEventListener('click',function(e){var a=e.target.closest('[data-go]');if(a){e.preventDefault();RK.go(a.getAttribute('data-go'))}})}
var html=function(el,s){if(el._h!==s){var a=doc.activeElement,key=a&&el.contains(a)?a.getAttribute('data-k'):null;el._h=s;el.innerHTML=s;if(key){var b=el.querySelector('[data-k="'+key+'"]');if(b)b.focus({preventScroll:true})}return true}return false};
var dayFmt=function(t){return F.date(t)};
var AMT={key:'amt',name:'Amount',num:true,fmt:function(x){return k(x)}};
var revDrill=function(title,rows){return{title:title,rows:rows,cols:[{key:'no',name:'Number'},{key:'customer',name:'Customer'},{key:'what',name:'Document'},{key:'day',name:'Date',fmt:dayFmt},AMT],unit:'document',units:'invoices and credit notes'}};
var lineDrill=function(title,rows,figure){return{title:title,figure:figure,rows:rows,cols:[{key:'name',name:'Line'},AMT],unit:'line',units:'lines'}};
var invDrill=function(title,rows){return{title:title,rows:rows,cols:[{key:'no',name:'Number'},{key:'customer',name:'Customer'},{key:'due',name:'Due',fmt:dayFmt},{key:'pay',name:'Expected',fmt:dayFmt},AMT]}};

/* ====================================================================== page 1: board */
RK.page({id:'board',name:'Board page',rail:[],render:function(ctx){
 var pick={};if(ctx.picked('seg')!==undefined)pick.seg=ctx.picked('seg');if(ctx.picked('mkt')!==undefined)pick.mkt=ctx.picked('mkt');
 var m=PL.board(pick);ctx.find(PL.boardFinding(m));

 var ms=ctx.slot('measures','pl-measures');goLinks(ms);
 if(!ms._built){ms._built=1;ms.innerHTML=m.measures.map(function(x){return'<div class="pl-m"><h3>'+link(x.to,x.name,'pl-mname')+'</h3><div class="pl-fig"></div><p class="pl-mcmp"></p><p class="pl-mbase"></p><div class="pl-spark"></div><p class="pl-mspan"></p></div>'}).join('')}
 m.measures.forEach(function(x,i){var el=ms.children[i],fig=el.children[1];
  var drill=x.id==='rev'?function(){return revDrill('Revenue, 2026',PL.revRows(0,11))}:x.id==='ovd'?function(){return{title:'Past its due date at 31 Dec 2026',rows:RK.invRows(RK.openList(AS_AT).filter(function(o){return o.b>0}))}}:null;
  if(html(fig,drill?'<button type="button" class="rk-big" aria-haspopup="dialog" aria-label="'+esc(x.name+' '+x.value+'. Behind this figure')+'">'+x.value+'</button>':'<span class="rk-big">'+x.value+'</span>')&&drill)fig.firstChild.onclick=function(){RK.drill(drill())};
  html(el.children[2],(x.dir?'<svg class="pl-tri" aria-hidden="true" viewBox="0 0 10 8"><path d="'+(x.dir>0?'M5 0l5 8H0z':'M0 0h10L5 8z')+'"/></svg>':'')+'<span>'+esc(x.words)+'</span>');el.children[2].className='pl-mcmp '+(x.good?'good':'bad');el.children[3].textContent=x.base;el.children[5].textContent=x.span;
  var names=x.id==='cash'?['31 Dec'].concat(m.cash.weeks.map(F.day)):x.id==='close'||x.id==='rev'||x.id==='gm'||x.id==='res'||x.id==='ovd'?MON:null;
  RK.spark(el.children[4],{values:x.spark,names:names,fmt:x.sparkFmt||'k',h:40,label:x.name+', '+x.span,color:'#6f86a3'})});

 /* bridge and decisions */
 var row=ctx.slot('row1','rk-row rk-62 pl-row'),left=ctx.slot('bridge','rk-cell',row),right=ctx.slot('dec','rk-cell pl-dec',row);
 var wf=ctx.slot('wf','',left);
 var wfo={title:'From the budgeted to the actual result',sub:'Operating result for 2026, in thousands. Favourable effects add, adverse effects take away.',floor:'auto',h:wf._h||456,hSmall:330,
  steps:m.steps.map(function(s){var o={name:s.name,value:s.value,total:s.total,tone:s.tone};if(s.name==='Revenue')o.drill=function(){var r=m.segRows.map(function(x){return{name:x.name+' against budget',amt:x.d}});return lineDrill('Revenue against budget, 2026',r,sum(r,'amt'))};return o})};
 RK.waterfall(wf,wfo);
 goLinks(right);
 if(html(right,'<h3 class="pl-h">Three decisions for this meeting</h3><ol class="pl-decisions">'+m.decisions.map(function(d,i){return'<li><span class="pl-no" aria-hidden="true">'+(i+1)+'</span><div class="pl-dfig"><button type="button" class="rk-big" data-k="d'+i+'" data-d="'+i+'" aria-haspopup="dialog" aria-label="'+esc(d.title+' '+d.figure+' '+d.unit+'. Behind this figure')+'">'+esc(d.figure)+'</button><span>'+esc(d.unit)+'</span></div><h4>'+esc(d.title)+'</h4><p>'+esc(d.text)+'</p>'+link(d.to,'Open '+d.link)+'</li>'}).join('')+'</ol>')){
  [].forEach.call(right.querySelectorAll('[data-d]'),function(b){b.onclick=function(){var d=m.decisions[+b.getAttribute('data-d')];
   if(d.id==='old')RK.drill({title:'More than 90 days late at 31 Dec 2026',rows:RK.invRows(m.over)});
   else if(d.id==='seg'){var r=[{name:d.title.replace(/ (below|against) budget/,'')+' revenue, actual',amt:m.segRows[d.seg].a},{name:'Less the budget',amt:-m.segRows[d.seg].b}];RK.drill(lineDrill('Revenue against budget, '+SEG[d.seg],r,sum(r,'amt')))}
   else{var i=d.week,c=m.cash,rr=[{name:'Cash at the start of week '+(i+1),amt:i?c.close[i-1]:c.open},{name:'Money in from open invoices',amt:c.collected[i]},{name:'Money in from new invoices',amt:c.fresh[i]}].concat(c.out.map(function(o){return{name:o.name,amt:o.v[i]}})).filter(function(x){return x.amt});RK.drill(lineDrill('Cash at the end of week '+(i+1)+', '+F.day(c.weeks[i]),rr,c.close[i]))}}})}

 /* revenue by month and the two small tables */
 var row2=ctx.slot('row2','rk-row rk-62 pl-row'),l2=ctx.slot('revcell','rk-cell',row2),r2=ctx.slot('tables','rk-cell pl-tables',row2);
 var who=(pick.seg!==undefined?SEG[pick.seg]:'')+(pick.seg!==undefined&&pick.mkt!==undefined?', ':'')+(pick.mkt!==undefined?MKT[pick.mkt]:'');
 /* by market */
 var mk=ctx.slot('bymkt','pl-block',r2),mt=m.marketTotal;
 var cellB=function(x,label,which){return'<button type="button" class="rk-fig" data-k="'+label+which+'" data-m="'+label+'" data-w="'+which+'" aria-haspopup="dialog">'+k(x)+'</button>'};
 var mrow=function(x,i){var on=pick.mkt===i;return'<tr'+(on?' class="on"':'')+'><th scope="row"><button type="button" class="pl-pick" data-k="m'+i+'" data-pick="'+i+'" aria-pressed="'+on+'">'+esc(x.name)+'</button></th><td class="num">'+k(x.rev)+'</td><td class="num">'+cellB(x.owed,i,'owed')+'</td><td class="num">'+cellB(x.over,i,'over')+'</td><td class="num pl-sh"><i aria-hidden="true"><i style="width:'+x.share.toFixed(1)+'%"></i></i><span>'+x.share.toFixed(1)+'%</span></td><td class="num">'+(x.dso===null?'–':Math.round(x.dso))+'</td></tr>'};
 if(html(mk,'<div class="rk-titles"><h3>By market'+(pick.seg!==undefined?', '+SEG[pick.seg]:'')+'</h3><p>Revenue for 2026 and what is owed at 31 Dec. Select a market to filter the chart.</p></div><div class="pl-scroll"><table class="rk-plain pl-mini"><thead><tr><th scope="col">Market</th><th scope="col" class="num">Revenue</th><th scope="col" class="num">Owed</th><th scope="col" class="num">Over 90</th><th scope="col" class="num">Share of owed</th><th scope="col" class="num">Days to collect</th></tr></thead><tbody>'+m.markets.map(mrow).join('')+'</tbody><tfoot><tr><th scope="row">Total</th><td class="num">'+k(mt.rev)+'</td><td class="num">'+k(mt.owed)+'</td><td class="num">'+k(mt.over)+'</td><td class="num pl-sh"><i></i><span>'+sum(m.markets,'share').toFixed(1)+'%</span></td><td class="num">'+(mt.dso===null?'–':Math.round(mt.dso))+'</td></tr></tfoot></table></div>')){
  [].forEach.call(mk.querySelectorAll('[data-pick]'),function(b){b.onclick=function(){var i=+b.getAttribute('data-pick');ctx.pick('mkt',i,'Market: '+MKT[i])}});
  [].forEach.call(mk.querySelectorAll('[data-m]'),function(b){b.onclick=function(){var i=+b.getAttribute('data-m'),over=b.getAttribute('data-w')==='over',l=m.markets[i].open.filter(function(o){return!over||o.b>=4});RK.drill({title:(over?'More than 90 days late, ':'Owed, ')+MKT[i]+(pick.seg!==undefined?', '+SEG[pick.seg]:''),rows:RK.invRows(l)})}})}

 /* by segment */
 var sg=ctx.slot('byseg','pl-block',r2),mxd=Math.max.apply(0,m.segRows.map(function(x){return Math.abs(x.d)}).concat(1));
 var A=sum(m.segRows,'a'),B=sum(m.segRows,'b'),dd=function(d){return d>=0?'+'+k(d):'('+k(-d)+')'},pc=function(d,b){return d>=0?'+'+RK.pct(d/b):'('+RK.pct(-d/b)+')'};
 if(html(sg,'<div class="rk-titles"><h3>Revenue by segment against budget</h3><p>2026. Adverse in brackets. Select a segment to filter the chart and the markets.</p></div><div class="pl-scroll"><table class="rk-plain pl-mini"><thead><tr><th scope="col">Segment</th><th scope="col" class="num">Actual</th><th scope="col" class="num">Budget</th><th class="pl-vbar" aria-hidden="true"></th><th scope="col" class="num">Variance</th><th scope="col" class="num">%</th></tr></thead><tbody>'
  +m.segRows.map(function(x){var on=pick.seg===x.seg,w=(Math.abs(x.d)/mxd*50).toFixed(1);return'<tr'+(on?' class="on"':'')+'><th scope="row"><button type="button" class="pl-pick" data-k="s'+x.seg+'" data-pick="'+x.seg+'" aria-pressed="'+on+'"><i class="pl-sw" style="background:'+RK.SEG_COL[x.seg]+'" aria-hidden="true"></i>'+esc(x.name)+'</button></th><td class="num"><button type="button" class="rk-fig" data-k="a'+x.seg+'" data-a="'+x.seg+'" aria-haspopup="dialog">'+k(x.a)+'</button></td><td class="num">'+k(x.b)+'</td><td class="pl-vbar"><i aria-hidden="true"><i style="width:'+w+'%;'+(x.d<0?'right:50%':'left:50%')+';background:'+(x.d>=0?C.good:C.bad)+'"></i></i></td><td class="num'+(x.d<0?' neg':'')+'">'+dd(x.d)+'</td><td class="num'+(x.d<0?' neg':'')+'">'+pc(x.d,x.b)+'</td></tr>'}).join('')
  +'</tbody><tfoot><tr><th scope="row">Total</th><td class="num">'+k(A)+'</td><td class="num">'+k(B)+'</td><td class="pl-vbar"></td><td class="num'+(A<B?' neg':'')+'">'+dd(A-B)+'</td><td class="num'+(A<B?' neg':'')+'">'+pc(A-B,B)+'</td></tr></tfoot></table></div>')){
  [].forEach.call(sg.querySelectorAll('[data-pick]'),function(b){b.onclick=function(){var i=+b.getAttribute('data-pick');ctx.pick('seg',i,'Segment: '+SEG[i])}});
  [].forEach.call(sg.querySelectorAll('[data-a]'),function(b){b.onclick=function(){var i=+b.getAttribute('data-a');RK.drill(revDrill('Revenue, '+SEG[i]+', 2026',PL.revRows(0,11,i)))}})}
 var fill=function(host){var a=l2.getBoundingClientRect(),b=r2.getBoundingClientRect();if(Math.abs(a.left-b.left)<40)return 380;return Math.round(clamp(mk.offsetHeight+sg.offsetHeight+24-(host.getBoundingClientRect().top-a.top),340,560))};
 var rev=ctx.slot('rev','',l2),tot=range(12).map(function(i){return sum(m.monthly.map(function(s){return s.values[i]}))});
 frame(rev,{title:'Revenue by month against budget'+(who?', '+who:''),sub:'By segment, in thousands.'+(m.budgetLine?' The stepped line is the budget.':' The budget is not split by market.'),
  legend:m.monthly.map(function(s){return{name:s.name,color:s.color}}).concat(m.budgetLine?[{name:'Budget',color:C.ink,line:true}]:[]),
  table:function(){return{head:['Month'].concat(m.monthly.map(function(s){return s.name}),['Total'],m.budgetLine?['Budget','Against budget']:[]),rows:MON.map(function(n,i){return[n].concat(m.monthly.map(function(s){return k(s.values[i])}),[k(tot[i])],m.budgetLine?[k(m.budgetLine[i]),signed(tot[i]-m.budgetLine[i])]:[])}),
    foot:[['Total'].concat(m.monthly.map(function(s){return k(sum(s.values))}),[k(sum(tot))],m.budgetLine?[k(sum(m.budgetLine)),signed(sum(tot)-sum(m.budgetLine))]:[])]}},
  draw:function(host,env){stack(host,env,{h:fill(host),hSmall:env.w<420?340:fill(host),label:'Revenue by month by segment against budget',cats:MON.map(function(n){return[n]}),
    up:m.monthly.map(function(s){return{name:s.name,color:s.color,v:s.values}}),step:m.budgetLine?{values:m.budgetLine}:null,totals:true,head:.07,ticks:8,
    foot:m.budgetLine?{title:'Against budget',values:tot.map(function(t,i){var d=t-m.budgetLine[i];return{s:d>=0?'+'+k(d):'('+k(-d)+')',good:d>=0}})}:null,
    aria:function(i){return MONTH[i]+', revenue '+k(tot[i])+(m.budgetLine?', budget '+k(m.budgetLine[i]):'')+'. Behind this figure'},
    tip:function(i){return'<b>'+k(tot[i])+'</b>'+MONTH[i]+' 2026'+(m.monthly.length>1?'<br>'+m.monthly.map(function(s){return esc(s.name)+': '+k(s.values[i])}).join('<br>'):'')+(m.budgetLine?'<br>Budget '+k(m.budgetLine[i])+', '+signed(tot[i]-m.budgetLine[i]):'')},
    click:function(i){RK.drill(revDrill('Revenue, '+MONTH[i]+' 2026'+(who?', '+who:''),PL.revRows(i,i,pick.seg,pick.mkt)))}})}});

 var a=left.getBoundingClientRect(),b=right.getBoundingClientRect(),off=b.bottom-wf.getBoundingClientRect().bottom;
 if(Math.abs(a.top-b.top)<4&&Math.abs(off)>3){var wh=Math.round(clamp(wfo.h+off,400,560));if(wh!==wfo.h){wf._h=wfo.h=wh;RK.waterfall(wf,wfo)}}
 follow(right);follow(r2);

 ctx.ties(m.ties)}});

/* ====================================================================== page: cash */
RK.page({id:'cash',name:'Cash, 13 weeks',clear:'Reset',
 rail:[{key:'late',title:'Customers pay later by',type:'range',min:0,max:21,step:1,value:0,fmt:function(v){return v+(v===1?' day':' days')}},
  {key:'hold',title:'Hold supplier payments by',type:'range',min:0,max:14,step:7,value:0,fmt:function(v){return v+' days'}}],
 render:function(ctx){
  var late=ctx.get('late'),hold=ctx.get('hold'),m=PL.cash(late,hold),moved=!!(late||hold),wk=function(i){return F.day(m.weeks[i])};
  ctx.find(PL.cashFinding(m));
  var rail=RK.pages.cash.dom.rail;if(!rail._note){rail._note=h('p','pl-railnote','New invoices are planned from each customer\u2019s usual pattern. Payments moved past week 13 leave the window.');rail.appendChild(rail._note)}

  var weekDrill=function(i){var rr=[{name:'Cash at the start of week '+(i+1),amt:m.opening[i]}].concat(m.ins.map(function(s){return{name:'Money in, '+s.name.toLowerCase(),amt:s.v[i]}}),m.outs.map(function(s){return{name:s.name,amt:s.v[i]}})).filter(function(x){return x.amt});return lineDrill('Cash at the end of week '+(i+1)+', '+wk(i),rr,m.close[i])};
  var openDrill=function(i){return invDrill('Expected in week '+(i+1)+', to '+wk(i),m.byWeek[i])};
  var lw=m.lowWeek-1,room=m.low-m.floor;
  var caps=ctx.slot('caps','pl-caps');
  RK.capsules(caps,[
   {label:'Opening cash',value:k(m.c.open),sub:'at 31 Dec 2026'},
   {label:'Lowest week',value:k(m.low),sub:'Week '+m.lowWeek+', to '+wk(lw)+(moved?' · was '+k(m.base.low):''),below:m.low<m.floor,drill:function(){return weekDrill(lw)}},
   {label:'Closing cash',value:k(m.close[12]),sub:'at '+wk(12)+(moved?' · was '+k(m.base.close[12]):''),below:m.close[12]<m.floor,drill:function(){return weekDrill(12)}},
   {label:'Room above the minimum',value:room<0?'('+k(-room)+')':k(room),sub:'against a minimum of '+k(m.floor),below:room<0}]);

  var ch=ctx.slot('chart','rk-cell');
  var ser=m.ins.concat(m.outs);
  frame(ch,{title:'Money in, money out and closing cash by week',sub:'In thousands, on one axis. In above zero, out below.'+(moved?' The dotted line is closing cash before your changes.':'')+(m.close.some(function(x){return x<m.floor})?' The word Below, or a triangle where space is short, marks a week under the minimum.':''),
   legend:ser.map(function(s){return{name:s.name,color:s.color}}).concat([{name:'Closing cash',color:C.ink,line:true}],moved?[{name:'Before the change',color:'#a9b4c0',line:true,dash:true}]:[],[{name:'Minimum',color:C.clay,line:true,dash:true}]),
   table:function(){return{head:['Week to'].concat(ser.map(function(s){return s.name}),['Net','Closing cash'],moved?['Before the change']:[]),rows:m.weeks.map(function(_,i){return[wk(i)].concat(ser.map(function(s){return k(s.v[i])}),[k(m.net[i]),k(m.close[i])],moved?[k(m.base.close[i])]:[])}),
     foot:[['Total'].concat(ser.map(function(s){return k(sum(s.v))}),[k(sum(m.net)),k(m.close[12])],moved?[k(m.base.close[12])]:[])]}},
   draw:function(host,env){stack(host,env,{h:430,hSmall:380,mt:24,head:.04,label:'Weekly money in and out with closing cash against the minimum',
     cats:m.weeks.map(function(_,i){return['Wk '+(i+1),wk(i)]}),up:m.ins,down:m.outs,line:{values:m.close},ghost:moved?{values:m.base.close}:null,ref:{value:m.floor,label:'Minimum'},
     flags:range(13).map(function(i){return m.close[i]<m.floor}),
     aria:function(i){return'Week '+(i+1)+', to '+wk(i)+', closing cash '+k(m.close[i])+(m.close[i]<m.floor?', below the minimum':'')+'. Behind this figure'},
     tip:function(i){var out=m.outs.filter(function(s){return s.v[i]}).map(function(s){return esc(s.name)+' '+k(s.v[i])});return'<b>'+k(m.close[i])+'</b>Closing cash, week '+(i+1)+' to '+wk(i)+(m.close[i]<m.floor?'<br>Below the minimum by '+k(m.floor-m.close[i]):'')+'<br>Money in '+k(m.inT[i])+' · out '+k(m.outT[i])+(out.length?'<br>'+out.join(' · '):'')+(moved?'<br>Before the change '+k(m.base.close[i]):'')},
     click:function(i){RK.drill(weekDrill(i))},upClick:function(i){if(m.byWeek[i].length)RK.drill(openDrill(i));else RK.drill(weekDrill(i))}})}});

  /* the matrix: lines by week */
  var mSlot=ctx.slot('matrix','rk-cell pl-cashmx');
  var vals=function(a,total){var v={};a.forEach(function(x,i){v['w'+i]=x});v.tot=total===undefined?sum(a):total;return v};
  var node=function(id,name,a,extra,total){var o={id:id,name:name,v:vals(a,total)};for(var q in extra)o[q]=extra[q];return o};
  var inDrill=function(key){if(key==='tot')return invDrill('Expected from open invoices in the 13 weeks',[].concat.apply([],m.byWeek));var i=+key.slice(1);return m.byWeek[i].length?openDrill(i):null};
  var rows=[node('open','Opening cash',m.opening,{kind:'strong'},m.c.open),
   node('in','Money in',m.inT,{children:[node('in0','From open invoices',m.ins[0].v,{drill:inDrill}),node('in1','From new invoices',m.ins[1].v,{})]}),
   node('out','Money out',m.outT,{children:m.outs.map(function(s,i){return node('out'+i,s.name,s.v,{})})}),
   node('net','Net movement',m.net,{kind:'strong'}),
   node('room','Room above minimum',m.close.map(function(x){return x-m.floor}),{fmt:function(x){return x<0?'('+k(-x)+')':k(x)}},m.low-m.floor)];
  var cols=range(13).map(function(i){return{key:'w'+i,name:wk(i).replace(' ','\u00a0')+(m.close[i]<m.floor?' Below':''),w:54,plain:false,fmt:'k',dash:true}}).concat([{key:'tot',name:'13 weeks',hi:true,w:64}]);
  var tot=node('close','Closing cash',m.close,{drill:function(key){return weekDrill(key==='tot'?12:+key.slice(1))}},m.close[12]);
  RK.matrix(mSlot,{title:'Cash by line and week',sub:'In thousands. Money out in brackets. The last column is the total of the 13 weeks; for the balances it is the start, the end and the lowest room.',rowHead:'Line',nameW:170,sortable:false,maxH:640,open:['in','out'],rows:rows,total:tot,cols:cols});
  ctx.ties(m.ties)}});

/* ====================================================================== page: plan against actual */
/* the bridge, sideways, able to pass below zero */
function bridge(host,env,m){var v=env.v,W=env.w;if(!W)return;var st=host._st;
 if(!st){st=host._st={};host.innerHTML='<div class="pl-bridge"></div>';st.el=host.firstChild;
  st.el.addEventListener('pointermove',function(e){var r=e.target.closest('[data-i]');if(r&&e.pointerType!=='touch')RK.tip(st.tips[+r.getAttribute('data-i')],e.clientX,e.clientY);else RK.tip()});
  st.el.addEventListener('pointerleave',function(){RK.tip()});
  st.el.addEventListener('focusin',function(e){var r=e.target.closest('[data-i]');if(r&&r.matches(':focus-visible')){var b=r.getBoundingClientRect();RK.tip(st.tips[+r.getAttribute('data-i')],b.left+b.width/2,b.top)}});
  st.el.addEventListener('focusout',function(){RK.tip()});
  st.el.addEventListener('click',function(e){var r=e.target.closest('button[data-i]');if(r&&st.click){RK.tip();st.click(+r.getAttribute('data-i'))}})}
 var run=0,lo=0,hi=0,seg=m.steps.map(function(s){var a=s.total?0:run,b=s.total?s.value:run+s.value;run=b;lo=Math.min(lo,a,b);hi=Math.max(hi,a,b);return[a,b]});
 var pos=function(x){return(x-lo)/((hi-lo)||1)*100};
 st.tips=m.steps.map(function(s,i){return'<b>'+(s.total?k(s.value):signed(s.value))+'</b>'+esc(s.name)+(s.kind?', '+(s.kind==='Revenue'?'revenue':'cost'):'')+(s.total?'':'<br>'+(s.value>=0?'Favourable':'Adverse')+' · result after it '+k(seg[i][1]))+(s.seg!==undefined?'<br>Select to see the invoices':'')});
 st.click=function(i){var s=m.steps[i];if(s.seg!==undefined)RK.drill(revDrill('Actual revenue, '+SEG[s.seg]+', '+PL.span(m),m.revRows.filter(function(r){return r.seg===s.seg})))};
 var rows=m.steps.map(function(s,i){var a=seg[i][0],b=seg[i][1],l=pos(Math.min(a,b)),w=Math.max(.35,pos(Math.max(a,b))-l),cls=s.total?'total':Math.abs(s.value)<50?'zero':s.value>0?'good':'bad';
  var tag=s.seg!==undefined?'button':'div';
  var head=!s.total&&(i===1||m.steps[i-1].kind!==s.kind)?'<p class="pl-bg">'+(s.kind==='Revenue'?'Revenue by segment':'Costs')+'</p>':'';
  return head+'<'+tag+(tag==='button'?' type="button" aria-haspopup="dialog"':' tabindex="0" role="img"')+' class="pl-br '+cls+'" data-i="'+i+'" data-k="b'+i+'" aria-label="'+esc(s.name+', '+(s.total?k(s.value):signed(s.value)+(Math.abs(s.value)<50?'no effect':s.value>0?', favourable':', adverse')))+'"><span class="pl-n">'+esc(s.name)+'</span><span class="pl-t">'+(lo<0?'<u style="left:'+pos(0)+'%"></u>':'')+'<i style="left:'+l.toFixed(2)+'%;width:'+w.toFixed(2)+'%"></i></span><span class="pl-v">'+(s.total?k(s.value):Math.abs(s.value)<50?'0.0':s.value>0?'+'+k(s.value):'('+k(-s.value)+')')+'</span></'+tag+'>'}).join('');
 if(!st.el.children.length||st.el.children.length!==m.steps.length+2){html(st.el,rows);return}
 /* keep the rows so the bars move from their old places */
 var tmp=h('div','',rows);[].forEach.call(tmp.children,function(n,i){var old=st.el.children[i];if(old.tagName!==n.tagName){old.replaceWith(n.cloneNode(true));return}old.className=n.className;[].forEach.call(n.attributes,function(at){old.setAttribute(at.name,at.value)});
   if(n.classList.contains('pl-br')){old.querySelector('.pl-n').textContent=n.querySelector('.pl-n').textContent;old.querySelector('.pl-v').textContent=n.querySelector('.pl-v').textContent;var a=n.querySelector('i'),b=old.querySelector('i');b.style.left=a.style.left;b.style.width=a.style.width;var u=old.querySelector('u'),nu=n.querySelector('u');if(u&&!nu)u.remove();else if(nu){if(!u){u=doc.createElement('u');old.querySelector('.pl-t').prepend(u)}u.style.left=nu.style.left}}
   else old.textContent=n.textContent});st.el._h=null}

var pct1=function(x){return x===null?'':(x<0?'(':x>0?'+':'')+(Math.abs(x)*100).toFixed(1)+'%'+(x<0?')':'')};
RK.page({id:'plan',name:'Plan against actual',clear:'Reset',
 rail:[{key:'period',title:'Period',type:'toggle',options:[['month','Month'],['ytd','Year to date'],['year','Full year']],value:'ytd'},
  {key:'month',title:'Month',type:'select',options:MONTH.map(function(n,i){return[i,n+' 2026']}),value:11},
  {key:'cmp',title:'Compare with',type:'select',options:[['budget','Budget'],['f1','Forecast 3+9'],['f2','Forecast 9+3'],['last','Last year']],value:'budget'}],
 render:function(ctx){
  var m=PL.plan(ctx.get('period'),ctx.get('month'),ctx.get('cmp')),cn=CMP[m.cmp],span=PL.span(m);
  var rail=RK.pages.plan.dom.rail;rail.classList.add('pl-rail-plan');var sel=rail.querySelector('select');if(sel){sel.disabled=m.period==='year'}
  ctx.find(PL.planFinding(m));

  var mSlot=ctx.slot('matrix','rk-cell pl-planmx pl-first');
  var ratio=function(val,c){return c.key==='var'?(val<0?'('+Math.abs(val*100).toFixed(1)+' pts)':(val*100).toFixed(1)+' pts'):RK.pct(val)};
  var node=function(r){var v={};for(var q in r.v)v[q]=r.v[q];var o={id:r.id,name:r.name,v:v,kind:r.ratio?'ratio':r.strong?'strong':undefined};
   if(r.ratio)o.fmt=ratio;
   if(r.rev)o.drill=function(key){if(key!=='actual')return null;var l=r.seg===undefined?m.revRows:m.revRows.filter(function(x){return x.seg===r.seg});return revDrill('Actual revenue'+(r.seg===undefined?'':', '+r.name)+', '+span,l)};
   return o};
  var narrow=window.matchMedia&&matchMedia('(max-width:560px)').matches;
  var col=function(key,name){return{key:key,name:name,hi:m.cmp===key,w:narrow?66:key==='actual'?84:80,blank:false}};
  var phone=window.matchMedia&&matchMedia('(max-width:560px)');if(phone&&!PL._phone){PL._phone=1;if(phone.addEventListener)phone.addEventListener('change',function(){RK.render()})}
  RK.matrix(mSlot,{title:'Profit and loss, '+span,sub:'In thousands. Shaded: the column compared. Variance is actual against '+cn.toLowerCase()+': favourable is positive, adverse is in brackets.',rowHead:'Line',nameW:212,sortable:false,maxH:760,
   cols:[col('last','Last year'),col('budget','Budget'),col('f1','Forecast 3+9'),col('f2','Forecast 9+3'),col('actual','Actual'),phone&&phone.matches?{key:'var',name:'Variance',fmt:function(x){return Math.abs(x)<50?'0.0':x<0?'('+k(-x)+')':'+'+k(x)},w:66,plain:false,blank:false}:{key:'var',name:'Variance',bar:'diverge',w:184,blank:false},{key:'pct',name:'%',fmt:pct1,w:68,plain:false,blank:false}].filter(function(c){return!(phone&&phone.matches)||c.key===m.cmp||c.key==='actual'||c.key==='var'}),
   rows:m.rows.map(node)});

  var row=ctx.slot('row','rk-row rk-half pl-row'),l=ctx.slot('brcell','rk-cell',row),r=ctx.slot('mult','rk-cell',row);
  var br=ctx.slot('bridge','',l);
  frame(br,{title:'From '+cn.toLowerCase()+' to actual',sub:'Operating result, '+span+', line by line. Green adds to the result, red takes from it.',
   table:function(){var run=0;return{head:['Step','Effect','Result after'],rows:m.steps.map(function(s){run=s.total?s.value:run+s.value;return[s.name,s.total?'':signed(s.value),k(run)]})}},
   draw:function(host,env){bridge(host,env,m)}});

  var ms=ctx.slot('multiples','',r);
  RK.multiples(ms,{title:'Revenue by month and segment',sub:'2026, in thousands, one scale for all five. Columns are actual, the dark mark is '+cn.toLowerCase()+'.',cats:MON,barName:'Actual',markName:cn,min:170,panelH:124,
   items:SEG.map(function(n,i){return{name:n,color:RK.SEG_COL[i],values:m.months.map(function(x){return x.a.rev[i]}),marks:m.months.map(function(x){return x.c.rev[i]})}})});
  var grid=ms.querySelector('.rk-mult');
  if(grid){var ex=ms._extra||(ms._extra=h('div','rk-panel pl-months'));if(ex.parentNode!==grid||grid.lastChild!==ex)grid.appendChild(ex);
   html(ex,'<h4>Months ahead of '+esc(m.cmp==='last'?'last year':'plan')+'</h4><table class="rk-plain"><thead><tr><th scope="col">Segment</th><th scope="col" class="num">Months</th><th scope="col" class="num">Year</th></tr></thead><tbody>'+SEG.map(function(n,i){var ahead=m.months.filter(function(x){return x.a.rev[i]>x.c.rev[i]}).length,d=sum(m.months.map(function(x){return x.a.rev[i]-x.c.rev[i]}));return'<tr><th scope="row">'+esc(n)+'</th><td class="num">'+ahead+' of 12</td><td class="num'+(d<=-50?' neg':'')+'">'+(d>=50?'+'+k(d):d<=-50?'('+k(-d)+')':'0.0')+'</td></tr>'}).join('')+'</tbody></table>')}

  var rk=ctx.slot('risk','rk-cell pl-risk');
  var rnode=function(x){return{id:'r'+x.i,name:x.name,v:{lik:x.lik/100,full:x.full,w:x.w}}};
  var signedB=function(x){return x<0?'('+k(-x)+')':'+'+k(x)};
  RK.matrix(rk,{title:'Risks and opportunities for next year',sub:'In thousands. Weighted effect is the effect multiplied by its likelihood. Opportunities are positive, risks are in brackets.',rowHead:'Item',nameW:300,
   cols:phone&&phone.matches?[{key:'lik',name:'Likeli\u00adhood',fmt:function(x){return Math.round(x*100)+'%'},w:76},{key:'w',name:'Weighted effect',fmt:signedB,w:80,plain:false}]
    :[{key:'lik',name:'Likelihood',fmt:function(x){return Math.round(x*100)+'%'},w:96},{key:'full',name:'Effect if it happens',fmt:signedB,w:130},{key:'w',name:'Weighted effect',bar:'diverge',w:320}],
   rows:m.risk.map(rnode),total:{id:'rnet',name:'Net of all six',v:{lik:null,full:sum(m.risk,'full'),w:m.net}}});
  ctx.ties(m.ties)}});

/* ====================================================================== page: close and checks */
var SICON={done:'<svg class="rk-ic" aria-hidden="true" viewBox="0 0 16 16"><path d="M2.500 8.500l3.500 3.500 7.500-8" fill="none" stroke="currentColor" stroke-width="2.400"/></svg>',
 review:'<svg class="rk-ic" aria-hidden="true" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.800"/><path d="M8 2a6 6 0 0 1 0 12z" fill="currentColor"/></svg>',
 wait:'<svg class="rk-ic" aria-hidden="true" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.600"/><path d="M8 4.500V8l2.500 1.500" fill="none" stroke="currentColor" stroke-width="1.600"/></svg>'};
var SNAME={done:'Done',review:'In review',wait:'Waiting'};
function calendar(host,env,m){var st=host._st;
 if(!st){st=host._st={};host.innerHTML='<div class="pl-cal"></div>';st.el=host.firstChild;
  var get=function(t){return t.closest&&t.closest('.pl-step')};
  var tip=function(b,x,y){var s=st.m.steps[+b.getAttribute('data-s')];RK.tip('<b>'+esc(s.full)+'</b>'+esc(TRACKS[s.track])+', working day '+s.day+'<br>'+SNAME[s.state],x,y)};
  st.el.addEventListener('pointermove',function(e){var b=get(e.target);if(b&&e.pointerType!=='touch')tip(b,e.clientX,e.clientY);else RK.tip()});
  st.el.addEventListener('pointerleave',function(){RK.tip()});
  st.el.addEventListener('focusin',function(e){var b=get(e.target);if(b&&b.matches(':focus-visible')){var r=b.getBoundingClientRect();tip(b,r.left+r.width/2,r.top)}});
  st.el.addEventListener('focusout',function(){RK.tip()});
  st.el.addEventListener('click',function(e){var b=get(e.target);if(b){var r=b.getBoundingClientRect();tip(b,r.left+r.width/2,r.top)}});
  st.el.addEventListener('keydown',function(e){var b=get(e.target);if(!b)return;var d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!d)return;e.preventDefault();
   var all=[].slice.call(st.el.querySelectorAll('.pl-step')),me=st.m.steps[+b.getAttribute('data-s')],to=null;
   var cand=all.map(function(x){return{x:x,s:st.m.steps[+x.getAttribute('data-s')]}});
   if(d[0]){var line=cand.filter(function(c){return c.s.track===me.track}),i=line.map(function(c){return c.x}).indexOf(b);to=line[i+d[0]]}
   else{for(var t=me.track+d[1];t>=0&&t<6&&!to;t+=d[1]){to=cand.filter(function(c){return c.s.track===t}).sort(function(p,q){return Math.abs(p.s.day-me.day)-Math.abs(q.s.day-me.day)})[0]}}
   if(to){all.forEach(function(x){x.tabIndex=-1});to.x.tabIndex=0;to.x.focus()}})}
 st.m=m;
 var head='<div class="pl-calhead" aria-hidden="true"><span>Track</span>'+range(6).map(function(d){return'<span'+(d+1===m.day?' class="now"':'')+'>Day '+(d+1)+'</span>'}).join('')+'</div>';
 var body=TRACKS.map(function(t,ti){var mine=m.steps.filter(function(s){return s.track===ti}),done=mine.filter(function(s){return s.state==='done'}).length;
  return'<div class="pl-track" role="group" aria-label="'+esc(t)+'"><h4>'+esc(t)+'<span>'+done+' of '+mine.length+' done</span></h4>'+range(6).map(function(d){var l=mine.filter(function(s){return s.day===d+1});return'<div class="pl-day'+(d+1===m.day?' now':'')+(l.length?'':' none')+'">'+(l.length?'<span class="pl-dlabel">Day '+(d+1)+'</span>':'')+l.map(function(s){return'<button type="button" class="pl-step '+s.state+'" data-s="'+s.i+'" data-k="st'+s.i+'" tabindex="'+(s.i===0?0:-1)+'" aria-label="'+esc(s.full+', working day '+s.day+', '+SNAME[s.state])+'"><b>'+esc(s.short)+'</b><span>'+SICON[s.state]+SNAME[s.state]+'</span></button>'}).join('')+'</div>'}).join('')+'</div>'}).join('');
 html(st.el,head+body)}

RK.page({id:'close',name:'Close and checks',rail:[],render:function(ctx){
 var day=ctx.local.day||4,m=PL.close(day);
 ctx.find(PL.closeFinding(m));
 var row=ctx.slot('row','rk-row pl-closerow'),l=ctx.slot('calcell','rk-cell',row),r=ctx.slot('linecell','rk-cell pl-side',row);
 var cal=ctx.slot('cal','',l);
 frame(cal,{title:'Close calendar, December 2026',sub:'Position during working day '+day+': '+m.n.done+' steps done, '+m.n.review+' in review, '+m.n.wait+' waiting. Choose a day to replay the close.',
  control:function(box){if(!box._lab){box._lab=h('span','pl-ctl-label','Working day');box.appendChild(box._lab)}RK.toggle(box,{label:'Working day',options:range(6).map(function(i){return[i+1,String(i+1)]}),value:day,onChange:function(v){ctx.local.day=v;ctx.redraw()}})},
  table:function(){return{head:['Step','Track','Working day','State'],rows:m.steps.map(function(s){return[s.full,TRACKS[s.track],String(s.day),SNAME[s.state]]})}},
  draw:function(host,env){calendar(host,env,m)}});

 var ln=ctx.slot('days','',r),q=ctx.slot('quarters','pl-block',r),qa=[0,1,2,3].map(function(i){return sum(D.CLOSEDAYS.slice(i*3,i*3+3))/3});
 html(q,'<table class="rk-plain pl-mini"><caption class="vh">Average days to close by quarter</caption><thead><tr><th scope="col">Quarter of 2026</th><th scope="col" class="num">Q1</th><th scope="col" class="num">Q2</th><th scope="col" class="num">Q3</th><th scope="col" class="num">Q4</th></tr></thead><tbody><tr><th scope="row">Average days</th>'+qa.map(function(x){return'<td class="num">'+x.toFixed(1)+'</td>'}).join('')+'</tr></tbody></table>');

 var side=Math.abs(l.getBoundingClientRect().left-r.getBoundingClientRect().left)>40,head=ln.querySelector('.rk-vhead'),lh=side?Math.round(clamp(cal.offsetHeight-q.offsetHeight-18-(head?head.offsetHeight+10:76),260,720)):300;
 follow(cal);
 RK.line(ln,{title:'Days to close',sub:'Working days by month, 2026.',h:lh,hSmall:side?lh:260,catHead:'Month',cats:MON,labels:'ends',fmt:function(x){return String(Math.round(x))},tickFmt:function(x){return String(Math.round(x))},series:[{name:'Working days to close',color:C.ink,values:D.CLOSEDAYS}]});
 var bs=ctx.slot('review','rk-cell pl-review');
 var okN=m.bal.length-m.open;
 var rows=m.bal.map(function(b){var drill=b.id==='ar';return'<tr'+(b.ok?'':' class="open"')+'><th scope="row">'+esc(b.name)+'</th><td class="num" data-l="Ledger">'+(drill?'<button type="button" class="rk-fig" data-k="ar" data-ar="1" aria-haspopup="dialog" aria-label="'+k(b.ledger)+', receivables in the ledger. Behind this figure">'+k(b.ledger)+'</button>':k(b.ledger))+'</td><td class="num" data-l="Support">'+k(b.support)+'</td><td class="pl-from" data-l="Supported by">'+esc(b.from)+'</td><td class="num'+(b.ok?'':' neg')+'" data-l="Difference">'+k(b.diff)+'</td><td class="pl-verdict '+(b.ok?'ok':'no')+'"><span>'+(b.ok?ICON.check+'Supported':ICON.warn+'Point open')+'</span>'+(b.ok?'':'<em>'+esc(b.reason)+'</em>')+'</td></tr>'}).join('');
 if(html(bs,'<div class="rk-titles"><h3>Balance review at 31 Dec 2026</h3><p>In thousands. Each balance in the ledger is set against its support. '+okN+' supported, '+m.open+(m.open===1?' point':' points')+' open.</p></div><div class="pl-scroll"><table class="rk-plain pl-rev"><thead><tr><th scope="col">Balance</th><th scope="col" class="num">Ledger</th><th scope="col" class="num">Support</th><th scope="col" class="pl-from">Supported by</th><th scope="col" class="num">Difference</th><th scope="col">Verdict</th></tr></thead><tbody>'+rows+'</tbody></table></div>')){
  var b=bs.querySelector('[data-ar]');if(b)b.onclick=function(){RK.drill({title:'Receivables in the ledger at 31 Dec 2026',figure:m.bal[1].ledger,rows:RK.invRows(RK.openList(AS_AT))})}}
 ctx.ties(m.ties)}});
})(typeof window!=='undefined'?window:globalThis);
