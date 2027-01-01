/* One invented company. Every report on the site reads from this file, so every total ties to the same invoices.
   Amounts are whole units, always a multiple of 100, so thousands with one decimal are exact. No real customer, company or currency. */
(function(root){
'use strict';
var DAY=864e5,d=function(y,m,n){return Date.UTC(y,m-1,n)/DAY},AS_AT=d(2026,12,31),START=d(2025,6,1);
var SEG=['Enterprise','Mid-market','Public sector','Retail','Partners'],MKT=['UAE','KSA','UK'],MON='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
var BUCKET=['Not yet due','1 to 30','31 to 60','61 to 90','91 to 180','Over 180'],STATUS=['Active','On hold','In dispute'];
var seed=20261231,rnd=function(){seed=(seed*48271)%2147483647;return seed/2147483647},gauss=function(){return(rnd()+rnd()+rnd()+rnd()-2)*1.73},h=function(n){return Math.round(n/100)*100};
var date=function(n){var x=new Date(n*DAY);return{y:x.getUTCFullYear(),m:x.getUTCMonth(),d:x.getUTCDate(),w:x.getUTCDay()}},work=function(n){var w=date(n).w;return w===6?n+2:w===0?n+1:n};
/* id, segment, market, terms, usual days late, spread, days between invoices, usual amount */
var CUST=[[201,0,0,45,9,8,17,78000],[202,0,2,45,14,9,21,84000],[203,0,1,60,17,11,20,69000],[204,0,0,30,6,7,25,56000],[207,0,1,30,24,9,22,21000],
 [211,1,0,30,7,7,15,28000],[212,1,1,30,12,9,17,23000],[213,1,2,30,5,6,15,31000],[214,1,1,45,15,10,21,37000],[215,1,2,30,9,8,18,21000],[216,1,0,30,20,12,20,27000],
 [221,2,1,60,46,22,31,97000],[222,2,0,60,33,18,30,84000],[223,2,1,60,58,24,38,76000],[224,2,2,45,18,10,28,66000],
 [231,3,0,30,2,5,9,12600],[232,3,1,30,4,6,10,14200],[233,3,2,30,1,4,8,11400],[234,3,2,30,6,7,12,15800],[235,3,1,30,9,9,11,13200],
 [241,4,0,45,16,10,19,41000],[242,4,1,45,25,13,23,45000],[243,4,2,45,11,8,19,36000],[244,4,0,60,21,12,27,49000]]
 .map(function(c){return{id:c[0],seg:c[1],mkt:c[2],terms:c[3],late:c[4],sd:c[5],gap:c[6],size:c[7],status:0}});
var byId={};CUST.forEach(function(c){byId[c.id]=c});byId[223].status=2;byId[216].status=1;
/* invoices, receipts and credit notes, June 2025 to December 2026 */
var INV=[],n=1107;
CUST.forEach(function(c){for(var t=START+Math.floor(rnd()*c.gap);t<=AS_AT-2;t+=Math.max(6,Math.round(c.gap*(1+.18*gauss())))){
 var s=work(t),g=1+.10*((s-START)/578),amt=h(c.size*g*(1+.22*gauss()));INV.push({c:c.id,date:s,due:s+c.terms,amt:Math.max(2400,amt),paid:work(s+c.terms+Math.max(-4,Math.round(c.late+c.sd*gauss()))+(rnd()<.13?Math.round(22+70*rnd()):0)),cn:0,cnDate:0})}});
INV.forEach(function(v){if(rnd()<.035){v.cn=h(v.amt*(.08+.12*rnd()));v.cnDate=work(v.date+12+Math.floor(rnd()*14))}});
/* disputed and stuck invoices stay open */
[[223,2],[221,1],[216,2],[242,1],[203,1]].forEach(function(x){INV.filter(function(v){return v.c===x[0]&&v.due<AS_AT-95&&v.due>AS_AT-330}).slice(-4).filter(function(v,i){return i%2===0}).slice(0,x[1]).forEach(function(v){v.paid=null;v.cn=0;v.cnDate=0})});
/* the invoice the story follows */
var H207=INV.filter(function(v){return v.c===207&&v.due>=AS_AT-60});INV=INV.filter(function(v){return!(v.c===207&&v.date>=d(2026,10,1))});
[[d(2026,10,20),18400,d(2027,1,4)],[d(2026,11,16),22600,d(2027,1,18)],[d(2026,12,2),15900,d(2027,1,27)],[d(2026,12,21),18000,d(2027,2,11)]].forEach(function(x){INV.push({c:207,date:x[0],due:x[0]+30,amt:x[1],paid:x[2],cn:0,cnDate:0})});
INV.sort(function(a,b){return a.date-b.date||a.c-b.c});INV.forEach(function(v,i){v.no='INV-'+(n+i);var c=byId[v.c];v.seg=c.seg;v.mkt=c.mkt;v.status=c.status});
var HERO=INV.filter(function(v){return v.c===207&&v.date===d(2026,10,20)})[0];
/* ---- receivables ---- */
var bal=function(v,t){if(v.date>t||(v.paid!==null&&v.paid<=t))return 0;return v.amt-(v.cn&&v.cnDate<=t?v.cn:0)};
var bucketOf=function(v,t){var l=t-v.due;return l<=0?0:l<=30?1:l<=60?2:l<=90?3:l<=180?4:5};
var pass=function(v,f){f=f||{};return(!f.seg||f.seg.indexOf(v.seg)>-1)&&(!f.mkt||f.mkt.indexOf(v.mkt)>-1)&&(!f.status||f.status.indexOf(v.status)>-1)};
function open(t,f){t=t===undefined?AS_AT:t;return INV.filter(function(v){return bal(v,t)>0&&pass(v,f)}).map(function(v){var b=bucketOf(v,t);return{inv:v,no:v.no,c:v.c,seg:v.seg,mkt:v.mkt,status:v.status,bal:bal(v,t),b:b,late:Math.max(0,t-v.due),date:v.date,due:v.due}}).filter(function(o){return!f||!f.age||(f.age==='over'?o.b>=4:o.b<4)})}
var sum=function(a,k){return a.reduce(function(s,x){return s+(k?x[k]:x)},0)};
function aging(t,f){var o=open(t,f),m=SEG.map(function(){return BUCKET.map(function(){return 0})});o.forEach(function(x){m[x.seg][x.b]+=x.bal});
 var b=BUCKET.map(function(_,i){return sum(m.map(function(r){return r[i]}))}),tot=sum(b);return{open:o,grid:m,bucket:b,seg:m.map(function(r){return sum(r)}),total:tot,over90:b[4]+b[5],overdue:tot-b[0]}}
/* opening + invoiced - collected - credited = closing, for any two dates */
function move(a,z,f){var r=SEG.map(function(_,i){return{seg:i,open:0,inv:0,rec:0,cn:0,close:0}});INV.forEach(function(v){if(!pass(v,f))return;var x=r[v.seg],o=bal(v,a),c=bal(v,z);x.open+=o;x.close+=c;if(v.date>a&&v.date<=z)x.inv+=v.amt;
  if(v.cn&&v.cnDate>a&&v.cnDate<=z&&(v.paid===null||v.paid>v.cnDate))x.cn+=v.cn;if(v.paid!==null&&v.paid>a&&v.paid<=z)x.rec+=v.amt-(v.cn&&v.cnDate<v.paid?v.cn:0)});return r}
var WEEKS=[];for(var w=12;w>=0;w--)WEEKS.push(AS_AT-7*w);
/* ---- profit and loss: months 0-11 of 2026 ---- */
var month=function(t){var x=date(t);return x.y===2026?x.m:-1};
var REV=SEG.map(function(){return MON.map(function(){return 0})});INV.forEach(function(v){var m=month(v.date);if(m>=0)REV[v.seg][m]+=v.amt;if(v.cn){m=month(v.cnDate);if(m>=0&&(v.paid===null||v.paid>v.cnDate))REV[v.seg][m]-=v.cn}});
var COST=['Direct costs','People','Premises and systems','Marketing and travel','Depreciation'],cRate=[.49,0,0,.035,0],cFix=[0,448000,92000,14000,26000];
var season=[.94,.95,1.02,.99,1.01,.98,.93,.92,1.03,1.07,1.09,1.07],revOf=function(m){return sum(REV.map(function(r){return r[m]}))};
var act=COST.map(function(_,i){return MON.map(function(_,m){return h(cRate[i]*revOf(m)*(1+.03*gauss())+cFix[i]*(1+(i===1?.006*m:0))*(1+(i===4?0:.02*gauss())))})});
var segYear=REV.map(function(r){return sum(r)}),bump=[1.035,1.01,1.11,.985,1.04],budR=SEG.map(function(_,i){return MON.map(function(_,m){return h(segYear[i]*bump[i]/12*season[m])})});
var budC=COST.map(function(_,i){return MON.map(function(_,m){var r=sum(budR.map(function(x){return x[m]}));return h([.478,0,0,.036,0][i]*r+[0,441000,90000,14500,26000][i]*(1+(i===1?.005*m:0)))})});
var fc=function(cut,k,kc){return{rev:SEG.map(function(_,i){return MON.map(function(_,m){return m<cut?REV[i][m]:h(budR[i][m]*k[i])})}),cost:COST.map(function(_,i){return MON.map(function(_,m){return m<cut?act[i][m]:h(budC[i][m]*kc[i])})})}};
var SCEN={budget:{name:'Budget',rev:budR,cost:budC},f1:Object.assign({name:'Forecast 3+9'},fc(3,[.985,1,.95,1.01,.975],[1,1.01,1.01,.98,1])),f2:Object.assign({name:'Forecast 9+3'},fc(9,[.97,.995,.91,1.015,.965],[1.005,1.015,1.02,.97,1])),actual:{name:'Actual',rev:REV,cost:act}};
var LY={rev:SEG.map(function(_,i){return MON.map(function(_,m){return h(segYear[i]*[.9,.93,.88,.97,.86][i]/12*season[m])})})};LY.cost=COST.map(function(_,i){return MON.map(function(_,m){var r=sum(LY.rev.map(function(x){return x[m]}));return h([.5,0,0,.036,0][i]*r+[0,402000,86000,13500,25000][i])})});SCEN.last={name:'Last year',rev:LY.rev,cost:LY.cost};
/* range of months a..z, optional list of segments (revenue only) */
function pl(s,a,z){var S=SCEN[s],r=function(x){return sum(x.slice(a,z+1))},rev=S.rev.map(r),cost=S.cost.map(r),R=sum(rev),C=sum(cost);return{rev:rev,cost:cost,revenue:R,gross:R-cost[0],opex:C-cost[0],result:R-C,margin:(R-cost[0])/R}}
/* ---- cash: 13 weeks from 1 January 2027 ---- */
var CASH0=940200,FLOOR=700000,CW=[];for(w=1;w<=13;w++)CW.push(AS_AT+7*w);
var PLAN=[];CUST.forEach(function(c){for(var t=AS_AT+5+(c.id%9);t<=AS_AT+80;t+=c.gap)PLAN.push({amt:h(c.size*1.08),pay:work(t+c.terms+c.late)})});
var OUT=[{name:'Suppliers',move:true,f:function(w){return w%2===0?[0,394000,0,402000,0,388000,0,431000,0,396000,0,408000,0][w-1]:0}},{name:'People',f:function(w){return{4:362000,8:364000,13:366000}[w]||0}},{name:'Taxes',f:function(w){return{4:118400,11:96800}[w]||0}},{name:'Premises and systems',f:function(w){return{1:148000,5:22000,9:22000,13:24000}[w]||0}},{name:'Loan and leases',f:function(w){return{3:41500,7:41500,12:41500}[w]||0}}];
function cash(o){o=o||{};var late=o.late||0,hold=o.hold||0,inn=CW.map(function(){return 0}),nw=CW.map(function(){return 0}),put=function(a,t,x){var k=Math.ceil((t-AS_AT)/7)-1;if(k<0)k=0;if(k<13)a[k]+=x};
 INV.forEach(function(v){var b=bal(v,AS_AT);if(b&&v.paid!==null&&v!==o.paid)put(inn,v.paid+late,b)});PLAN.forEach(function(x){put(nw,x.pay+late,x.amt)});
 var out=OUT.map(function(x){return{name:x.name,v:CW.map(function(){return 0})}});OUT.forEach(function(x,i){for(var w=1;w<=13;w++){var a=x.f(w);if(!a)continue;var k=x.move?w-1+Math.round(hold/7):w-1;if(k<13)out[i].v[k]-=a}});
 var bal0=CASH0+(o.paid?bal(o.paid,AS_AT):0),open0=bal0,close=[],net=[];for(var i=0;i<13;i++){net[i]=inn[i]+nw[i]+sum(out.map(function(x){return x.v[i]}));bal0+=net[i];close[i]=bal0}var lo=Math.min.apply(0,close);return{weeks:CW,open:open0,collected:inn,fresh:nw,out:out,net:net,close:close,low:lo,lowWeek:close.indexOf(lo)+1,floor:FLOOR}}
var dso=function(t,f){t=t||AS_AT;var r=0;INV.forEach(function(v){if(pass(v,f)){if(v.date>t-90&&v.date<=t)r+=v.amt;if(v.cn&&v.cnDate>t-90&&v.cnDate<=t)r-=v.cn}});return aging(t,f).total/r*90};
/* what one receipt changes on the way up: every value is [before, after] */
function story(){var a=aging(),x=bal(HERO,AS_AT),b=bucketOf(HERO,AS_AT),c=sum(a.open.filter(function(o){return o.c===HERO.c}),'bal'),q=dso();return{inv:HERO,amt:x,late:AS_AT-HERO.due,bucketNo:b,owed:[c,c-x],bucket:[a.bucket[b],a.bucket[b]-x],total:[a.total,a.total-x],cash:[CASH0,CASH0+x],dso:[q,q*(a.total-x)/a.total],overdue:[a.overdue/a.total,(a.overdue-x)/(a.total-x)]}}
/* ---- text ---- */
var nf=function(x,p){return Math.abs(x).toLocaleString('en-US',{minimumFractionDigits:p,maximumFractionDigits:p})};
var F={k:function(x,p){p=p===undefined?1:p;var s=nf(x/1000,p);return x<0&&+s.replace(/,/g,'')!==0?'('+s+')':s},n:function(x){return x<0?'('+nf(x,0)+')':nf(x,0)},m:function(x){return nf(x/1e6,2)+'M'},p:function(x,q){return(x*100).toFixed(q===undefined?1:q)+'%'},date:function(t){var x=date(t);return x.d+' '+MON[x.m]+' '+x.y},day:function(t){var x=date(t);return x.d+' '+MON[x.m]}};
var D={SEG:SEG,MKT:MKT,MON:MON,BUCKET:BUCKET,STATUS:STATUS,CUST:CUST,INV:INV,AS_AT:AS_AT,WEEKS:WEEKS,HERO:HERO,COST:COST,SCEN:SCEN,cust:function(i){return byId[i]},open:open,aging:aging,move:move,pl:pl,cash:cash,dso:dso,story:story,bal:bal,CASH0:CASH0,FLOOR:FLOOR,F:F,sum:sum,date:date,
 CLOSEDAYS:[14,13,12,12,10,10,9,8,8,7,6,6],
 RISK:[['Two renewals land early',60,240000],['Public sector backlog is released',40,310000],['Supplier rates hold for the year',70,90000],['A large customer leaves',25,-420000],['Hiring runs ahead of plan',40,-150000],['Late payers stay late',50,-180000]]};
if(typeof module!=='undefined')module.exports=D;root.DATA=D;
})(typeof window!=='undefined'?window:globalThis);
