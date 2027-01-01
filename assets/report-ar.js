/* Reports 2 and 3: Receivables aging and Weekly movement. The models are plain functions so they can be checked in node;
   the drawing at the bottom of each uses report-kit.js. */
(function(root){
'use strict';
var D=root.DATA,RK=root.RK,F=D.F,sum=RK.sum,k=RK.k;
var SEG=D.SEG,BK=D.BUCKET,AS_AT=D.AS_AT,PREV=D.WEEKS[D.WEEKS.length-2];
var AR=root.AR={};
var ext=function(a,b){var o={},x;for(x in a)o[x]=a[x];for(x in b)if(b[x]!==undefined&&b[x]!==null)o[x]=b[x];return o};
var by=function(list,key){var m={};list.forEach(function(x){(m[x[key]]=m[x[key]]||[]).push(x)});return m};
var total=function(list){return sum(list,'bal')};
var buckets=function(list){var b=BK.map(function(){return 0});list.forEach(function(x){b[x.b]+=x.bal});return b};
var nCust=function(list){return Object.keys(by(list,'c')).length};
var word=function(n){return n<=10?RK.WORDS[n]:String(n)};
var cap=function(s){return s.charAt(0).toUpperCase()+s.slice(1)};
var plural=function(n,one,many){return n+' '+(n===1?one:many||one+'s')};
var ageWords=['not yet due','1 to 30 days late','31 to 60 days late','61 to 90 days late','91 to 180 days late','more than 180 days late'];

/* ================= receivables aging ================= */
/* picks: {c: customer, b: age group}; view: 'all' | 'over' | 'under' */
AR.aging=function(f,picks,view){picks=picks||{};var age=view&&view!=='all'?view:undefined;
 var headF=ext(f,{c:picks.c}),chartF=ext(f,{c:picks.c,age:age}),rankF=ext(f,{age:age,b:picks.b}),tableF=ext(f,{c:picks.c,age:age,b:picks.b});
 var m={f:f,picks:picks,view:view||'all',headF:headF,head:RK.openList(AS_AT,headF),prev:RK.openList(PREV,headF),chart:RK.openList(AS_AT,chartF),rank:RK.openList(AS_AT,rankF),list:RK.openList(AS_AT,tableF),dso:RK.dsoOf(AS_AT,headF),dsoPrev:RK.dsoOf(PREV,headF)};
 /* rows of the matrix: segment, customer, invoice */
 var vals=function(list){var v={total:total(list),oldest:Math.max.apply(0,list.map(function(x){return x.late}).concat(0))};buckets(list).forEach(function(x,i){v['b'+i]=x});return v};
 var bySeg=by(m.list,'seg');
 m.segs=SEG.map(function(name,s){var list=bySeg[s]||[];if(!list.length)return null;var cu=by(list,'c');
   var kids=Object.keys(cu).map(function(c){var l=cu[c].slice().sort(function(a,b){return a.due-b.due||a.no.localeCompare(b.no)});return{c:+c,list:l,v:vals(l),status:l[0].status}}).sort(function(a,b){return b.v.total-a.v.total||a.c-b.c});
   return{seg:s,name:name,list:list,v:vals(list),kids:kids}}).filter(Boolean);
 m.totals=vals(m.list);
 var all=m.totals.total;m.segs.concat([{v:m.totals,kids:[]}]).forEach(function(s){s.v.share=all?s.v.total/all:0;(s.kids||[]).forEach(function(c){c.v.share=all?c.v.total/all:0})});
 m.ties=[{left:'Aging total',a:m.totals.total,right:'ledger balance',b:RK.ledger(AS_AT,tableF)},
  {left:'Segments',a:sum(m.segs.map(function(s){return s.v.total})),right:'total',b:m.totals.total},
  {left:'Age groups',a:sum(BK.map(function(_,i){return m.totals['b'+i]})),right:'total',b:m.totals.total}];
 return m};

var topCust=function(list){var g=by(list,'c');return Object.keys(g).map(function(c){return{c:+c,v:total(g[c])}}).sort(function(a,b){return b.v-a.v||a.c-b.c})};
AR.agingFinding=function(m){
 if(!m.list.length)return'Nothing matches these filters';
 var over=m.list.filter(function(x){return x.b>=4}),o=total(over),t=total(m.list),due=sum(m.list.filter(function(x){return x.b>0}),'bal');
 if(m.picks.b!==undefined){var top=topCust(m.list),n=top.length,b=m.picks.b;return k(t)+' is '+ageWords[b]+', from '+(n===1?'customer '+top[0].c+' alone':word(n)+' customers; customer '+top[0].c+' holds the most')}
 if(m.picks.c!==undefined){var s='Customer '+m.picks.c+' owes '+k(t);if(m.view==='over')return s+' that is more than 90 days late';if(m.view==='under')return s+' that is no more than 90 days late, and '+(due?k(due)+' of it is past due':'none of it is past due');
   return s+', and '+(o?(o===t?'all':k(o))+' of it is more than 90 days late':due?'none of it is more than 90 days late':'none of it is past due')}
 if(m.view==='under')return k(t)+' is no more than 90 days late, and '+(due?k(due)+' of it is already past due':'none of it is past due');
 if(!o)return'Nothing is more than 90 days late; '+(due?k(due)+' of '+k(t)+' is past its due date':'nothing is past its due date');
 var h=topCust(over),n2=h.length,lead=k(o)+' is more than 90 days late, and ';
 if(n2===1)return lead+'customer '+h[0].c+' holds all of it';
 if(n2<=5)return lead+word(n2)+' customers hold all of it';
 var five=sum(h.slice(0,5),'v');return lead+(five/o>.5?'five customers hold most of it':'it is spread across '+word(n2)+' customers')};

/* the AI insight: who holds the oldest money, and what to do about the largest of them */
AR.agingInsight=function(m){if(!m.list.length)return null;
 var over=m.list.filter(function(x){return x.b>=4});
 if(over.length){var top=topCust(over),A=top[0].c,B=top[1]?top[1].c:null,list=over.filter(function(x){return x.c===A||x.c===B}),X=total(list),O=total(over),st=D.cust(A).status;
  var text=(B===null?'Customer '+A+' holds all of the ':'Customers '+A+' and '+B+' hold '+(X===O?'all of the ':k(X)+' of the '))+k(O)+' that is more than 90 days late. '
   +(st===2?'Customer '+A+' is in dispute, so a reminder will not settle it.':st===1?'Customer '+A+' is already on hold.':'The oldest invoice of customer '+A+' is '+Math.max.apply(0,list.filter(function(x){return x.c===A}).map(function(x){return x.late}))+' days late.');
  var step=st===2?'Settle the dispute with customer '+A+' first'+(B===null?'.':', then agree a payment date with customer '+B+'.'):st===1?'Keep new orders of customer '+A+' on hold until a payment date is agreed.':'Call customer '+A+' this week and agree a payment date.';
  return{text:text,step:step,list:list,title:B===null?'Over 90 days, customer '+A:'Over 90 days, customers '+A+' and '+B}}
 var due=m.list.filter(function(x){return x.b>0});
 if(!due.length)return{text:'Nothing in this selection is past its due date.',step:'No reminder is needed for this selection.',list:[]};
 var n=nCust(due);
 return{text:'No invoice in this selection is more than 90 days late. '+k(total(due))+' is past its due date, from '+(n===1?'one customer.':word(n)+' customers.'),step:'Send reminders for the invoices that are past due.',list:due,title:'Past due'}};

/* ================= weekly movement ================= */
var MOVES=['open','inv','col','cr','close'];
AR.movement=function(a,z,f,seg){var fm=ext(f,{});var items=[];
 D.INV.forEach(function(v){if(!RK.passes(v,fm,z))return;if(seg!==undefined&&v.seg!==seg)return;
  var o=D.bal(v,a),c=D.bal(v,z),inv=v.date>a&&v.date<=z?v.amt:0,paid=v.paid!==null&&v.paid>a&&v.paid<=z,col=paid?-(v.amt-(v.cn&&v.cnDate<v.paid?v.cn:0)):0,
   cr=v.cn&&v.cnDate>a&&v.cnDate<=z&&(v.paid===null||v.paid>v.cnDate)?-v.cn:0;
  if(o||c||inv||col||cr)items.push({v:v,c:v.c,seg:v.seg,open:o,inv:inv,col:col,cr:cr,close:c})});
 var vals=function(list){var v={};MOVES.forEach(function(key){v[key]=sum(list,key)});v.chg=v.close-v.open;v.pct=v.open?v.chg/v.open:null;return v};
 var bySeg=by(items,'seg');
 var m={a:a,z:z,items:items,totals:vals(items),segs:SEG.map(function(name,s){var list=bySeg[s]||[];if(!list.length)return null;var cu=by(list,'c');
   return{seg:s,name:name,list:list,v:vals(list),kids:Object.keys(cu).map(function(c){return{c:+c,list:cu[c],v:vals(cu[c])}}).sort(function(x,y){return y.v.close-x.v.close||x.c-y.c})}}).filter(Boolean)};
 var t=m.totals,ag=sum(D.aging(z,fm).open.filter(function(x){return seg===undefined||x.seg===seg}),'bal');
 m.aging=ag;
 m.ties=[{left:'Opening '+k(t.open)+' + invoiced '+k(t.inv)+' − collected '+k(-t.col)+' − credited '+k(-t.cr),a:t.open+t.inv+t.col+t.cr,right:'closing',b:t.close,expr:true},
  {left:'Closing',a:t.close,right:'aging total at '+F.day(z),b:ag}];
 return m};
AR.movementFinding=function(m,seg){var t=m.totals;if(!m.items.length)return'Nothing matches these filters';
 var when=m.z-m.a===7?'in the week to '+RK.longDay(m.z):'between '+RK.longDay(m.a)+' and '+RK.longDay(m.z),who=seg===undefined?'Receivables':SEG[seg]+' receivables',d=t.chg,paid=-t.col,less=-(t.col+t.cr);
 if(Math.abs(d)<50)return who+' did not change '+when+(t.inv?': payments matched new invoices':': nothing was invoiced or collected');
 if(d<0)return who+' fell by '+k(-d)+' '+when+': '+(!t.inv?'customers paid and nothing new was invoiced':paid>t.inv?'customers paid more than was invoiced':'payments and credit notes were larger than new invoices');
 return who+' rose by '+k(d)+' '+when+': '+(!less?'new invoices were raised and nothing was paid':t.inv>paid?'more was invoiced than customers paid':'new invoices were larger than payments and credit notes')};

/* the AI insight: money in against money billed, and the invoices that became late between the two dates
   (due on or after the first date, before the second, and still open: the aging report's own rule for late) */
AR.movementInsight=function(m){if(!m.items.length)return null;
 var t=m.totals,paid=-t.col,when=m.z-m.a===7?'in the week':'between '+RK.longDay(m.a)+' and '+RK.longDay(m.z);
 var late=m.items.filter(function(x){return x.close>0&&x.v.due>=m.a&&x.v.due<m.z}),n=late.length,sumLate=sum(late,'close');
 var text='Customers paid '+(paid?k(paid):'nothing')+' '+when+' and '+(t.inv?k(t.inv)+' was invoiced':'nothing was invoiced')+'. '
  +(!n?'No invoice passed its due date in this period.':n===1?'One invoice of '+k(sumLate)+' passed its due date.':(n>10?'In all, '+n:cap(word(n)))+' invoices with a total of '+k(sumLate)+' passed their due date.');
 var step=!n?'No first reminder is needed for this period.':n===1?'Send the first reminder for this invoice this week.':'Send the first reminder for these '+word(n)+' invoices this week.';
 return{text:text,step:step,total:sumLate,list:late.map(function(x){return{no:x.v.no,c:x.c,due:x.v.due,late:m.z-x.v.due,bal:x.close}}),title:'Passed the due date, '+F.day(m.a)+' to '+F.day(m.z)}};

if(typeof module!=='undefined')module.exports=AR;
if(typeof document==='undefined')return;

/* ====================================================================== the pages */
var opts=function(a){return a.map(function(n,i){return[i,n]})};
var segSeries=function(f){return SEG.map(function(n,i){return{name:n,color:RK.SEG_COL[i],seg:i}}).filter(function(s){return!f.seg||f.seg.indexOf(s.seg)>-1})};
var delta=function(now,was,day){var d=now-was;if(Math.abs(d)<50)return'no change since '+F.day(day);return(d>0?'up ':'down ')+k(Math.abs(d))+' since '+F.day(day)};
var drillOpen=function(title,list,figure){return{title:title,figure:figure===undefined?total(list):figure,rows:RK.invRows(list)}};
var sd=function(t){return D.date(t).y===2026?F.day(t):F.date(t)};
var statusBadge=function(s){return s===1?'On hold':s===2?'In dispute':''};

RK.page({id:'aging',name:'Receivables aging',
 rail:[{key:'mkt',title:'Market',type:'checks',options:opts(D.MKT)},{key:'seg',title:'Segment',type:'checks',options:opts(SEG)},{key:'status',title:'Status',type:'checks',options:opts(D.STATUS)}],
 onClear:function(local){local.view='all'},
 render:function(ctx){
  var view=ctx.local.view||'all',picks={};if(ctx.picked('c')!==undefined)picks.c=ctx.picked('c');if(ctx.picked('b')!==undefined)picks.b=ctx.picked('b');
  var f=ctx.filter(),m=AR.aging(f,picks,view),series=segSeries(f);
  ctx.find(AR.agingFinding(m));
  var ins=AR.agingInsight(m);
  ctx.insight(ins&&{text:ins.text,step:ins.step,label:'Show the invoices',why:ins.list.length?function(){return drillOpen(ins.title,ins.list)}:null});

  /* view buttons and the four headline figures */
  var top=ctx.slot('top','rk-top');
  ctx.lead(function(el){RK.toggle(el,{label:'Balances shown',options:[['all','All'],['over','Over 90 days'],['under','Up to 90 days']],value:view,onChange:function(v){ctx.local.view=v;ctx.redraw()}})});
  var H=m.head,T=total(H),overL=H.filter(function(x){return x.b>=4}),O=total(overL),late=H.filter(function(x){return x.b>0}),P=m.prev,who=picks.c!==undefined?', customer '+picks.c:'';
  var po=sum(P.filter(function(x){return x.b>=4}),'bal');
  RK.figures(ctx.slot('figs','',top),[
   {label:'Total owed',value:k(T),size:'xl',sub:delta(T,total(P),PREV),drill:H.length?function(){return drillOpen('Total owed'+who,H)}:null},
   {label:'Over 90 days',value:k(O),size:'xl',tone:'late',mark:view==='over',sub:T?RK.pct(O/T)+' of total · '+delta(O,po,PREV):'',drill:overL.length?function(){return drillOpen('Over 90 days'+who,overL)}:null},
   {label:'Days to collect',value:m.dso===null?'–':String(Math.round(m.dso)),size:'l',sub:m.dso===null||m.dsoPrev===null?'on the last 90 days of sales':'was '+Math.round(m.dsoPrev)+' on '+F.day(PREV)},
   {label:'Overdue share',value:T?RK.pct(total(late)/T):'–',size:'l',sub:T?k(total(late))+' past its due date':'',drill:late.length?function(){return drillOpen('Past due'+who,late)}:null}]);

  /* columns by age group and the ranked list */
  var row=ctx.slot('row','rk-row rk-62'),left=ctx.slot('age','rk-cell',row),right=ctx.slot('who','rk-cell',row);
  var shown=m.chart,cell=function(i,seg){return shown.filter(function(x){return x.b===i&&x.seg===seg})};
  var viewNote=view==='over'?'Showing balances over 90 days. ':view==='under'?'Showing balances up to 90 days. ':'';
  var cSlot=ctx.slot('cols','',left);
  RK.columns(cSlot,{title:'Owed by age group',sub:viewNote+'By segment, in thousands. Select a column to filter the list and the table.',h:414,hSmall:320,catHead:'Age group',
   cats:BK,series:series.map(function(s){return{name:s.name,color:s.color,values:BK.map(function(_,i){return total(cell(i,s.seg))})}}),
   selected:picks.b===undefined?null:picks.b,onCat:function(i){ctx.pick('b',i,'Age group: '+BK[i])},
   count:function(i,j){return cell(i,series[j].seg).length},
   tip:function(i,j){var l=cell(i,series[j].seg),col=total(shown.filter(function(x){return x.b===i&&series.some(function(s){return s.seg===x.seg})}));return'<b>'+k(total(l))+'</b>'+series[j].name+', '+BK[i]+'<br>'+RK.pct(total(l)/col)+' of this age group · '+plural(l.length,'invoice')},
   drillTotal:function(i){return drillOpen(BK[i]+who,shown.filter(function(x){return x.b===i}))}});
  RK.empty(cSlot,!shown.length);

  var ranked=topCust(m.rank).slice(0,10),rt=total(m.rank),run=0,g=by(m.rank,'c');
  var rSlot=ctx.slot('rank','',right);
  RK.ranked(rSlot,{title:'Who owes most',sub:(picks.b!==undefined?BK[picks.b]+' only. ':'')+'Largest balances, with the running share of the total.',
   head:['Customer','Owed','Running'],parts:[{name:'Up to 90 days',color:RK.C.neutral},{name:'Over 90 days',color:RK.C.clay}],
   selected:picks.c===undefined?null:picks.c,onPick:function(id){ctx.pick('c',id,'Customer '+id)},
   rows:ranked.map(function(x){var l=g[x.c],ov=sum(l.filter(function(y){return y.b>=4}),'bal'),c=D.cust(x.c);run+=x.v;
     return{id:x.c,name:'Customer '+x.c,sub:SEG[c.seg],note:SEG[c.seg]+', '+D.MKT[c.mkt],badge:statusBadge(c.status),parts:[x.v-ov,ov],share:RK.pct(run/rt,0),count:l.length,of:rt,drill:function(){return drillOpen('Customer '+x.c+(picks.b!==undefined?', '+BK[picks.b]:''),l)}}})});
  RK.empty(rSlot,!ranked.length);

  /* the matrix */
  var only=(picks.b!==undefined?', '+BK[picks.b].toLowerCase()+' only':'')+(view==='over'?', over 90 days only':view==='under'?', up to 90 days only':'');
  var drillFor=function(list,label){return function(key){if(key==='total')return drillOpen(label+only,list);if(key.charAt(0)==='b'){var i=+key.slice(1),l=list.filter(function(x){return x.b===i});return drillOpen(label+', '+BK[i].toLowerCase(),l)}return null}};
  var node=function(v){var o={};for(var key in v)o[key]=v[key];return o};
  var rows=m.segs.map(function(s){return{id:'s'+s.seg,name:s.name,v:node(s.v),drill:drillFor(s.list,s.name),children:s.kids.map(function(c){return{id:'c'+c.c,name:'Customer '+c.c,badge:statusBadge(c.status),v:node(c.v),drill:drillFor(c.list,'Customer '+c.c),
     children:c.list.map(function(x){var v={total:x.bal,oldest:x.late,share:m.totals.total?x.bal/m.totals.total:0};v['b'+x.b]=x.bal;
       return{id:x.no,name:x.no,badge:statusBadge(x.status),subLead:'Issued '+sd(x.date)+' · ',sub:'due '+sd(x.due),v:v,drill:drillFor([x],x.no+', customer '+x.c)}})}})}});
  var mSlot=ctx.slot('matrix','rk-cell');
  RK.matrix(mSlot,{title:'Aging by segment, customer and invoice',sub:'In thousands. Darker cells hold more. Select any figure to see the invoices behind it.',rowHead:'Segment, customer, invoice',nameW:236,open:['s0','c207'],maxH:660,
   cols:[{key:'total',name:'Total',hi:true}].concat(BK.map(function(b,i){return{key:'b'+i,name:b,heat:true,w:i===0?66:i===4?62:i===5?58:56}}),[{key:'oldest',name:'Oldest, days',fmt:'n',dash:true,w:62},{key:'share',name:'Share',fmt:'pct',bar:'share',w:108}]),
   rows:rows,total:{id:'total',name:'Total',v:node(m.totals),drill:drillFor(m.list,picks.c!==undefined?'Customer '+picks.c:'All customers in view')}});
  RK.empty(mSlot,!m.list.length);
  ctx.ties(m.ties);
 }});

/* ---------------- weekly movement ---------------- */
var W=D.WEEKS,wName=function(t){return F.date(t)};
RK.page({id:'movement',name:'Weekly movement',
 rail:[{key:'from',title:'From',type:'select',options:function(){return W.slice(0,-1).map(function(t){return[t,wName(t)]})},value:W[W.length-2],
   fix:function(s,changed){if(s.from>=s.to){if(changed==='from')s.to=W[W.indexOf(s.from)+1];else s.from=W[W.indexOf(s.to)-1]}}},
  {key:'to',title:'To',type:'select',options:function(){return W.slice(1).map(function(t){return[t,wName(t)]})},value:W[W.length-1]},
  {key:'mkt',title:'Market',type:'checks',options:opts(D.MKT)},{key:'seg',title:'Segment',type:'checks',options:opts(SEG)}],
 onClear:function(local){local.view='all'},
 render:function(ctx){
  var a=ctx.get('from'),z=ctx.get('to'),f=ctx.filter(),seg=ctx.picked('seg'),m=AR.movement(a,z,f,seg),t=m.totals,who=seg===undefined?'':', '+SEG[seg];
  ctx.asAt(z);ctx.find(AR.movementFinding(m,seg));
  var ins=AR.movementInsight(m);
  ctx.insight(ins&&{text:ins.text,step:ins.step,label:'Show the invoices',why:ins.list.length?function(){return drillOpen(ins.title,ins.list)}:null});

  /* drills shared by the waterfall and the table */
  var base=[{key:'no',name:'Number'},{key:'customer',name:'Customer'}],money={key:'amt',name:'Amount',num:true,fmt:function(x){return k(x)}},dd=function(x){return F.date(x)};
  var drill=function(list,key,label){
   if(key==='open'||key==='close'){var day=key==='open'?a:z,l=list.filter(function(x){return x[key]});return{title:(key==='open'?'Opening balance ':'Closing balance ')+F.date(day)+', '+label,figure:sum(l,key),rows:l.map(function(x){return{no:x.v.no,customer:'Customer '+x.c,due:x.v.due,late:Math.max(0,day-x.v.due),amt:x[key]}}).sort(function(p,q){return p.due-q.due})}}
   var names={inv:'Invoiced',col:'Collected',cr:'Credited',chg:'Change'},dayOf={inv:function(v){return v.date},col:function(v){return v.paid},cr:function(v){return v.cnDate}},rows=[];
   (key==='chg'?['inv','col','cr']:[key]).forEach(function(q){list.forEach(function(x){if(x[q])rows.push({no:x.v.no,customer:'Customer '+x.c,what:names[q],day:dayOf[q](x.v),due:x.v.due,amt:x[q]})})});
   rows.sort(function(p,q){return p.day-q.day||p.no.localeCompare(q.no)});
   var cols=base.concat(key==='chg'?[{key:'what',name:'Movement'},{key:'day',name:'Date',fmt:dd},money]:[{key:'day',name:key==='inv'?'Issued':key==='col'?'Paid':'Credit note',fmt:dd},{key:'due',name:'Due',fmt:dd},money]);
   return{title:names[key]+' '+F.day(a)+' to '+F.day(z)+', '+label,figure:key==='chg'?sum(list,'close')-sum(list,'open'):sum(list,key),cols:cols,rows:rows,unit:key==='chg'?'movement':key==='col'?'receipt':key==='cr'?'credit note':'invoice',units:key==='chg'?'movements':key==='col'?'receipts':key==='cr'?'credit notes':'invoices'}};

  var wf=ctx.slot('wf','rk-cell');
  var st=function(name,key,extra){var o={name:name,value:t[key],drill:m.items.some(function(x){return x[key]})?function(){return drill(m.items,key,seg===undefined?'all segments':SEG[seg])}:null};for(var q in extra)o[q]=extra[q];return o};
  var row=ctx.slot('row','rk-row rk-62',wf),l=ctx.slot('wfl','rk-cell',row),r=ctx.slot('wfr','rk-cell',row);
  var wSlot=ctx.slot('water','',l);
  RK.waterfall(wSlot,{title:'From opening to closing',sub:'In thousands'+who+'. Select a bar to see what is behind it.',h:334,hSmall:320,floor:'auto',
   steps:[st('Opening','open',{total:true,sub:F.day(a)}),st('Invoiced','inv',{tone:'neutral'}),st('Collected','col',{tone:'good'}),st('Credited','cr',{tone:'bad'}),st('Closing','close',{total:true,sub:F.day(z)})]});
  RK.empty(wSlot,!m.items.length);

  /* largest movements, so the change has names */
  var movers=[];m.segs.forEach(function(s){s.kids.forEach(function(c){if(Math.abs(c.v.chg)>=50)movers.push(c)})});movers.sort(function(p,q){return Math.abs(q.v.chg)-Math.abs(p.v.chg)||p.c-q.c});
  var rest=movers.slice(6),list=movers.slice(0,6);
  var dSlot=ctx.slot('movers','',r);
  RK.diverging(dSlot,{title:'Who moved the balance',sub:'Largest changes by customer'+who+'.',good:-1,names:['Balance fell','Balance rose'],head:'Customer',
   rows:list.map(function(c){return{name:'Customer '+c.c,note:SEG[D.cust(c.c).seg],value:c.v.chg,drill:function(){return drill(c.list,'chg','customer '+c.c)}}}).concat(rest.length?[{name:'All others',note:plural(rest.length,'customer'),value:sum(rest.map(function(c){return c.v.chg}))}]:[]),
   net:{name:'Net change',value:t.chg}});
  RK.empty(dSlot,!movers.length);

  /* table by segment */
  var nodeOf=function(id,name,x,label,kids){var v={};for(var q in x.v)v[q]=x.v[q];return{id:id,name:name,v:v,children:kids,drill:function(key){if(key==='pct')return null;if(key!=='chg'&&!x.list.some(function(y){return y[key]}))return null;return drill(x.list,key,label)}}};
  var tSlot=ctx.slot('table','rk-cell');
  var tot=nodeOf('total','Total',{v:t,list:m.items},'all segments');
  RK.matrix(tSlot,{title:'Movement by segment',sub:F.date(a)+' to '+F.date(z)+', in thousands. Open a segment to see its customers.',rowHead:'Segment, customer',nameW:220,maxH:620,
   cols:[{key:'open',name:'Opening'},{key:'inv',name:'Invoiced',dash:true},{key:'col',name:'Collected',plain:true,dash:true},{key:'cr',name:'Credited',plain:true,dash:true},{key:'close',name:'Closing',hi:true},{key:'chg',name:'Change',bar:'diverge',good:-1,w:200,fmt:'k'},{key:'pct',name:'Change %',fmt:'pct',plain:true}],
   rows:m.segs.map(function(s){return nodeOf('m'+s.seg,s.name,s,s.name,s.kids.map(function(c){return nodeOf('mc'+c.c,'Customer '+c.c,c,'customer '+c.c)}))}),total:tot});
  RK.empty(tSlot,!m.items.length);

  /* ribbon over the thirteen snapshots */
  var view=ctx.local.view||'all',age=view==='all'?undefined:view;
  var series=segSeries(f);var snaps=W.map(function(d){return RK.openList(d,ext(f,{age:age}))});
  var rb=ctx.slot('ribbon','rk-cell');
  var control=function(el){RK.toggle(el,{label:'Balances shown',options:[['all','All'],['over','Over 90 days'],['under','Up to 90 days']],value:ctx.local.view||'all',onChange:function(v){ctx.local.view=v;ctx.redraw()}})};
  RK.ribbon(rb,{title:'Balance by segment over thirteen weeks',sub:'Weekly snapshots, in thousands. The largest segment sits on top.'+(view==='over'?' Balances over 90 days only.':view==='under'?' Balances up to 90 days only.':''),h:360,hSmall:320,
   control:control,cats:W.map(function(d){return F.day(d)}),series:series.map(function(s){return{name:s.name,color:s.color,values:snaps.map(function(l){return sum(l.filter(function(x){return x.seg===s.seg}),'bal')})}}),
   marks:[W.indexOf(a),W.indexOf(z)],selected:seg===undefined?null:series.map(function(s){return s.seg}).indexOf(seg),
   onSeries:function(j){var s=series[j];ctx.pick('seg',s.seg,'Segment: '+s.name)}});
  RK.empty(rb,!snaps.some(function(l){return l.length}));
  ctx.ties(m.ties);
 }});
})(typeof window!=='undefined'?window:globalThis);
