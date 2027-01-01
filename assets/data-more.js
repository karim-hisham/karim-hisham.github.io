/* The other half of the invented company in data.js: suppliers and bills, stock, working capital, departments and headcount,
   and the small ledger behind the live view. Load after data.js. Adds to window.DATA. Nothing here is a real supplier, person or amount.
   SUPPLIERS   DATA.SUPP [{id,cat,terms,mkt}]  DATA.CAT names   DATA.BILL [{no,s,cat,date,due,amt,paid,hold,run}]  hold = reason text or ''
   DATA.apOpen(t,f) open bills   DATA.apAging(t,f) {open,grid[cat][bucket],bucket,cat,total,overdue,hold}   f = {cat:[],mkt:[],hold:true|false}
   DATA.apMove(a,z) opening + billed - paid = closing, by category   DATA.RUNS the next payment runs [{n,date,total,bills}]
   WORKING CAPITAL  DATA.STOCK month ends 2026   DATA.wc(m) month 0-11 {ar,stock,ap,net,dso,dio,dpo,ccc,sales,direct,bought,day:{ar,stock,ap}}
   DATA.wcCase({dso,dio,dpo}) the same at other days, with cash released
   DEPARTMENTS DATA.DEPT names   DATA.LINES names of cost lines   DATA.dept(s,a,z) matrix[dept][line] for 'actual','budget','f2'   DATA.HEADS[s][dept][month]  DATA.REASON[dept]
   LIVE        DATA.live() -> {state(),events,post(i),reset()} */
(function(root){
'use strict';
var D=root.DATA||(typeof require!=='undefined'?require('./data.js'):null);if(!D)return;
var DAY=864e5,d=function(y,m,n){return Date.UTC(y,m-1,n)/DAY},T=D.AS_AT,sum=D.sum,h=function(x){return Math.round(x/100)*100};
var seed=20270114,rnd=function(){seed=(seed*48271)%2147483647;return seed/2147483647};
var wd=function(n){return D.date(n).w},work=function(n){var w=wd(n);return w===6?n+2:w===0?n+1:n};

/* ---- suppliers: category, terms in days, market, weight inside the category ---- */
var CAT=['Delivery partners','Materials','Premises and systems','Marketing and travel'];
var SUPP=[[301,0,45,0,1.5],[302,0,30,1,1.2],[303,0,45,1,1.1],[304,0,30,2,.9],[305,0,60,0,1.3],[306,0,30,2,.7],
 [311,1,30,0,1.2],[312,1,45,1,1],[313,1,30,2,.8],[314,1,30,1,.6],
 [321,2,30,0,1.4],[322,2,30,1,1],[323,2,30,2,.9],[324,2,45,0,.7],
 [331,3,30,0,1],[332,3,30,1,.8],[333,3,30,2,.7]].map(function(s){return{id:s[0],cat:s[1],terms:s[2],mkt:s[3],w:s[4]}});
var sById={};SUPP.forEach(function(s){sById[s.id]=s});

/* ---- bills of 2026: every month, the bills of a category add up to the cost line in the profit and loss ---- */
var act=D.SCEN.actual.cost,BILL=[],no=2204;
var lineOf=function(cat,m){var direct=act[0][m];return cat===0?h(direct*.68):cat===1?direct-h(direct*.68):cat===2?act[2][m]:act[3][m]};
for(var m=0;m<12;m++)for(var c=0;c<4;c++){
 var list=SUPP.filter(function(s){return s.cat===c}),want=lineOf(c,m),n=c===0?9:c===1?6:c===2?5:4,parts=[],W=0,i;
 for(i=0;i<n;i++){var s=list[(i+m)%list.length],w=s.w*(.7+.6*rnd());parts.push([s,w]);W+=w}
 var left=want;parts.forEach(function(p,k){var a=k===parts.length-1?left:h(want*p[1]/W);left-=a;var day=2+Math.floor(rnd()*26),t=work(d(2026,m+1,day));if(D.date(t).m!==m)t=d(2026,m+1,day)-3;
  BILL.push({s:p[0].id,cat:c,mkt:p[0].mkt,date:t,due:t+p[0].terms,amt:a,paid:null,hold:'',run:0})})}
/* paid in runs every second Thursday; a few wait one or two runs longer */
var run0=d(2026,1,15);BILL.forEach(function(b){var late=rnd()<.16?14*(1+Math.floor(rnd()*2)):0,k=Math.ceil((b.due+late-run0)/14),pay=run0+14*Math.max(0,k);b.paid=pay<=T?pay:null});
/* bills on hold: a question is open, so nobody pays yet */
var HOLD=['Price differs from the order','Goods not received','Possible duplicate','No order number'];
var open0=function(){return BILL.filter(function(b){return b.paid===null})};
var late=BILL.filter(function(b){return b.paid!==null&&b.due<T-20&&b.due>T-125&&b.amt>9000&&b.amt<46000}).sort(function(a,b){return a.due-b.due||a.amt-b.amt});
[Math.floor(late.length*.12),Math.floor(late.length*.4),Math.floor(late.length*.68),Math.floor(late.length*.93)].forEach(function(k,j){var b=late[k];if(b){b.paid=null;b.hold=HOLD[[3,0,1,2][j]]}});
/* the next runs, and the totals they must agree with: the ledger and the 13-week cash forecast */
var RUN=[d(2027,1,14),d(2027,1,28),d(2027,2,11),d(2027,2,25)],LEDGER=1312700,PAY=[394000,402000,388000],HELD=LEDGER-sum(PAY);
var place=function(){open0().forEach(function(b){b.run=b.hold?4:b.due<=RUN[0]?1:b.due<=RUN[1]?2:3})};
/* moving an amount between two bills of one month and one category changes neither the month nor the category */
var shift=function(from,to,x){from.amt-=x;to.amt+=x};
var pairs=function(aOk,bOk){var o=[];BILL.forEach(function(a){if(aOk(a))BILL.forEach(function(b){if(b!==a&&bOk(b)&&b.cat===a.cat&&D.date(b.date).m===D.date(a.date).m)o.push([a,b])})});return o};
var tune=function(isIn,target){for(var g=0;g<400;g++){var now=sum(BILL.filter(isIn),'amt'),gap=target-now;if(!gap)return true;
 var up=gap>0,p=pairs(up?function(b){return b.paid!==null&&b.amt>6000}:isIn,up?isIn:function(b){return b.paid!==null}).filter(function(q){return q[0].amt>6000});if(!p.length)return false;
 p.sort(function(a,b){return b[0].amt-a[0].amt||a[0].date-b[0].date||a[0].s-b[0].s||a[1].date-b[1].date||a[1].s-b[1].s});var q=p[0],x=Math.min(Math.abs(gap),h(Math.max(100,(q[0].amt-4200)*.5)));shift(q[0],q[1],x)}return false};
/* between two groups of open bills when no paid bill shares their month */
var swap=function(isA,isB,x){var k=0;while(x>0&&k++<200){var p=pairs(isA,isB).filter(function(q){return q[0].amt>6000}).sort(function(a,b){return b[0].amt-a[0].amt||a[0].date-b[0].date||a[0].s-b[0].s||a[1].date-b[1].date||a[1].s-b[1].s});if(!p.length)return x;var q=p[0],y=Math.min(x,h(Math.max(100,(q[0].amt-4200)*.5)));shift(q[0],q[1],y);x-=y}return x};
place();
var inRun=function(r){return function(b){return b.paid===null&&b.run===r}};
tune(inRun(4),HELD);
for(var g=0;g<6;g++){[1,2,3].forEach(function(r){var gap=PAY[r-1]-sum(BILL.filter(inRun(r)),'amt');if(!gap)return;if(tune(inRun(r),PAY[r-1]))return;
  gap=PAY[r-1]-sum(BILL.filter(inRun(r)),'amt');[1,2,3].filter(function(q){return q!==r}).forEach(function(q){if(gap>0)gap=swap(inRun(q),inRun(r),gap);else if(gap<0)gap=-swap(inRun(r),inRun(q),-gap)})})}
BILL.sort(function(a,b){return a.date-b.date||a.s-b.s||a.amt-b.amt});BILL.forEach(function(b,i){b.no='BILL-'+(no+i)});

var apPass=function(b,f){f=f||{};return(!f.cat||!f.cat.length||f.cat.indexOf(b.cat)>-1)&&(!f.mkt||!f.mkt.length||f.mkt.indexOf(b.mkt)>-1)&&(f.hold===undefined||f.hold===null||!!b.hold===f.hold)};
var buck=function(l){return l<=0?0:l<=30?1:l<=60?2:l<=90?3:l<=180?4:5};
function apOpen(t,f){t=t===undefined?T:t;return BILL.filter(function(b){return b.date<=t&&(b.paid===null||b.paid>t)&&apPass(b,f)}).map(function(b){return{bill:b,no:b.no,s:b.s,cat:b.cat,mkt:b.mkt,bal:b.amt,date:b.date,due:b.due,late:Math.max(0,t-b.due),b:buck(t-b.due),hold:b.hold,run:b.run}})}
function apAging(t,f){var o=apOpen(t,f),g=CAT.map(function(){return D.BUCKET.map(function(){return 0})});o.forEach(function(x){g[x.cat][x.b]+=x.bal});var bk=D.BUCKET.map(function(_,i){return sum(g.map(function(r){return r[i]}))}),tot=sum(bk);
 return{open:o,grid:g,bucket:bk,cat:g.map(function(r){return sum(r)}),total:tot,overdue:tot-bk[0],hold:sum(o.filter(function(x){return x.hold}),'bal')}}
function apMove(a,z,f){return CAT.map(function(_,c){var r={cat:c,open:0,bill:0,paid:0,close:0};BILL.forEach(function(b){if(b.cat!==c||!apPass(b,f))return;if(b.date<=a&&(b.paid===null||b.paid>a))r.open+=b.amt;if(b.date<=z&&(b.paid===null||b.paid>z))r.close+=b.amt;if(b.date>a&&b.date<=z)r.bill+=b.amt;if(b.paid!==null&&b.paid>a&&b.paid<=z)r.paid+=b.amt});return r})}
var RUNS=RUN.map(function(t,i){var b=BILL.filter(inRun(i+1));return{n:i+1,date:t,total:sum(b,'amt'),bills:b,held:i===3}});
/* the supplier listing is one bill short: it arrived after cut-off (the open point in the close report) */
var LISTING=1307300;

/* ---- stock and work in progress, month ends of 2026 ---- */
var STOCK=[455000,462000,448000,441000,437000,452000,470000,458000,446000,431000,420000,412000];
var monthEnd=function(m){return Date.UTC(2026,m+1,0)/DAY};
/* purchases and direct costs of the last three months (fewer at the start of the year, scaled to 90 days) */
/* the days as they are shown, to one decimal, so that the sum on the page always agrees */
function cyc(a,b,c){var r=function(x){return Math.round(x*10)};return(r(a)+r(b)-r(c))/10}
function wc(m){m=m===undefined?11:m;var t=monthEnd(m),a=Math.max(0,m-2),k=m-a+1,days=t-(a?monthEnd(a-1):d(2026,1,1)-1),ar=D.aging(t).total,ap=apAging(t).total,st=STOCK[m],q=function(i){return sum(act[i].slice(a,m+1))/days};
 var direct=q(0),bought=q(0)+q(2)+q(3),dso=D.dso(t),sales=ar/dso;return{m:m,ar:ar,stock:st,ap:ap,net:ar+st-ap,dso:dso,dio:st/direct,dpo:ap/bought,ccc:cyc(dso,st/direct,ap/bought),sales:sales,direct:direct,bought:bought,day:{ar:sales,stock:direct,ap:bought},k:k}}
function wcCase(o){var w=wc(11),x={dso:o.dso===undefined?w.dso:o.dso,dio:o.dio===undefined?w.dio:o.dio,dpo:o.dpo===undefined?w.dpo:o.dpo},ar=h(x.dso*w.sales),st=h(x.dio*w.direct),ap=h(x.dpo*w.bought);if(o.dso===undefined)ar=w.ar;if(o.dio===undefined)st=w.stock;if(o.dpo===undefined)ap=w.ap;
 return{ar:ar,stock:st,ap:ap,net:ar+st-ap,ccc:cyc(x.dso,x.dio,x.dpo),released:w.net-(ar+st-ap),fromAr:w.ar-ar,fromStock:w.stock-st,fromAp:ap-w.ap}}

/* ---- departments: every cost line of every month is shared out, and the shares add back to the line ---- */
var DEPT=['Sales','Delivery','Operations','Marketing','Finance and admin','People and technology'],LINES=D.COST;
var SH={actual:[[.01,.84,.15,0,0,0],[.19,.38,.15,.07,.11,.10],[.10,.22,.24,.05,.14,.25],[.27,.10,.06,.49,.03,.05],[.03,.27,.34,.01,.10,.25]],
 budget:[[.01,.852,.138,0,0,0],[.198,.368,.148,.072,.112,.102],[.10,.226,.236,.05,.143,.245],[.262,.10,.06,.498,.03,.05],[.03,.27,.34,.01,.10,.25]]};SH.f2=SH.budget;
var DM={};['actual','budget','f2'].forEach(function(s){var r2=function(i,m,k){var x=Math.sin((i*13+m*7+k*29+(s==='actual'?3:11))*12.9898)*43758.5453;return x-Math.floor(x)-.5};
 DM[s]=LINES.map(function(_,i){return D.MON.map(function(_,m){var tot=D.SCEN[s].cost[i][m],l=tot,big=SH[s][i].indexOf(Math.max.apply(0,SH[s][i])),o=DEPT.map(function(_,k){if(k===big)return 0;var w=SH[s][i][k]*(s==='actual'&&SH[s][i][k]?1+.10*r2(i,m,k):1),a=h(tot*w);l-=a;return a});o[big]=l;return o})})});
/* matrix[department][line] for months a to z */
function dept(s,a,z){a=a===undefined?0:a;z=z===undefined?11:z;return DEPT.map(function(_,k){return LINES.map(function(_,i){return sum(DM[s][i].slice(a,z+1).map(function(o){return o[k]}))})})}
var HEADS={budget:[[11,11,11,12,12,12,12,12,12,12,12,12],[22,22,23,23,23,24,24,24,24,24,24,24],[9,9,9,9,9,9,9,9,9,9,9,9],[4,4,4,4,4,4,4,4,4,4,4,4],[6,6,6,6,6,6,6,6,6,6,6,6],[5,5,5,5,5,5,6,6,6,6,6,6]],
 actual:[[11,11,11,11,11,11,11,11,11,11,11,11],[22,22,23,24,24,24,25,25,25,26,26,26],[9,9,9,9,10,10,10,10,10,10,10,10],[4,4,4,4,4,4,4,4,3,3,3,3],[6,6,6,6,6,6,6,6,6,6,6,6],[5,5,5,5,5,5,5,5,6,6,6,6]]};
/* the note a budget owner would write next to the widest gap */
var REASON=[['People','One sales role stayed open from April.','Decide whether the role is still needed.'],['People','Two more people joined to clear the public sector backlog.','Agree when the two contracts end.'],['Direct costs','More repair work was sent outside.','Compare the outside rate with one more hire.'],['Marketing and travel','Two events moved into next year.','Move the saving or release it.'],['Premises and systems','Costs are in line with the budget.','No decision needed.'],['Premises and systems','Storage and licences grew with the new reports.','Review unused licences before renewal.']];

/* ---- the live view: a small double-entry ledger that takes one event at a time ---- */
function live(){var w=wc(11),c=D.cash(),p=D.pl('actual',0,11),base={cash:D.CASH0,ar:w.ar,ap:w.ap,stock:w.stock,result:D.pl('actual',0,11).result,next:Math.round(p.gross*1.08-p.opex*1.05),low:c.low,lowWeek:c.lowWeek,posted:0,matched:0,checks:0};
 var s=Object.assign({},base),H=D.HERO,B=RUNS[0].bills.slice().sort(function(a,b){return b.amt-a.amt})[0];
 /* dr and cr name the two sides; d lists what changes; next is the 2027 base case of the business plan (sales +8%, other costs +5%), low the lowest week of the cash forecast */
 var events=[{id:'receipt',src:0,what:'A bank receipt of '+D.F.k(H.amt),from:'Bank',dr:'Bank',cr:'Receivables',amt:H.amt,d:{cash:H.amt,ar:-H.amt,low:H.amt}},
  {id:'bill',src:1,what:'A supplier bill of 42.0',from:'Invoices',dr:'Direct costs',cr:'Payables',amt:42000,d:{ap:42000,result:-42000,low:-42000}},
  {id:'sale',src:2,what:'A new customer invoice of 64.0',from:'Billing',dr:'Receivables',cr:'Revenue',amt:64000,d:{ar:64000,result:64000}},
  {id:'run',src:0,what:'The payment run of '+D.F.k(RUNS[0].total),from:'Bank',dr:'Payables',cr:'Bank',amt:RUNS[0].total,d:{cash:-RUNS[0].total,ap:-RUNS[0].total}},
  {id:'payroll',src:3,what:'Payroll with two new joiners',from:'Payroll',dr:'People',cr:'Accruals',amt:15600,d:{result:-15600,next:-15600*12,low:-15600}},
  {id:'deal',src:2,what:'A signed renewal worth 240.0 a year',from:'Billing',dr:'',cr:'',amt:240000,d:{next:240000,low:20000}}];
 return{base:base,events:events,bill:B,state:function(){return Object.assign({},s,{dso:s.ar/w.sales,dpo:s.ap/w.bought,ccc:cyc(s.ar/w.sales,s.stock/w.direct,s.ap/w.bought)})},post:function(i){var e=events[i];Object.keys(e.d).forEach(function(k){s[k]+=e.d[k]});s.posted++;return this.state()},reset:function(){Object.keys(base).forEach(function(k){s[k]=base[k]});return this.state()}}}

Object.assign(D,{CAT:CAT,SUPP:SUPP,BILL:BILL,supp:function(i){return sById[i]},apOpen:apOpen,apAging:apAging,apMove:apMove,RUNS:RUNS,AP_LEDGER:LEDGER,AP_LISTING:LISTING,STOCK:STOCK,wc:wc,wcCase:wcCase,DEPT:DEPT,LINES:LINES,dept:dept,HEADS:HEADS,REASON:REASON,live:live,monthEnd:monthEnd});
if(typeof module!=='undefined')module.exports=D;
})(typeof window!=='undefined'?window:globalThis);
