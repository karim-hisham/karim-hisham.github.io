/* Reports 6 and 7: Payables aging and Working capital. The models are plain functions (window.WC, also module.exports in node);
   the drawing below uses report-kit.js. Load after data.js, data-more.js and report-kit.js. */
(function(root){
'use strict';
var D=root.DATA,RK=root.RK,F=D.F,sum=RK.sum,k=RK.k;
var AS_AT=D.AS_AT,CAT=D.CAT,BK=D.BUCKET,COL=['#2f5f94','#c98f2b','#2a9d84','#8d7fcb'];
var WC=root.WC={};
var WORDS=RK.WORDS,word=function(n){return n<=10?WORDS[n]:String(n)},cap=function(s){return s.charAt(0).toUpperCase()+s.slice(1)};
var plural=function(n,one,many){return n+' '+(n===1?one:many||one+'s')};
var longDay=function(t){return RK.longDay(t)};
var ageWords=['not yet due','1 to 30 days late','31 to 60 days late','61 to 90 days late','91 to 180 days late','more than 180 days late'];
var days1=function(x){var s=x.toFixed(1);return s==='-0.0'?'0.0':s.replace('-','−')};
var sortAmt=function(l){return l.slice().sort(function(a,b){return b.bal-a.bal||a.no.localeCompare(b.no)})};
var bal=function(l){return sum(l,'bal')};

/* ================= payables ================= */
var billPass=function(b,f,picks){return(!f.cat||!f.cat.length||f.cat.indexOf(b.cat)>-1)&&(!f.mkt||!f.mkt.length||f.mkt.indexOf(b.mkt)>-1)&&(f.hold===undefined||!!b.hold===f.hold)&&(picks.s===undefined||b.s===picks.s)};
/* days to pay at the end of month m: what is open against the bills of the last three months */
var dpoAt=function(m,f,picks){var t=D.monthEnd(m),from=D.monthEnd(m-3),bought=0,open=0;D.BILL.forEach(function(b){if(!billPass(b,f,picks))return;if(b.date>from&&b.date<=t)bought+=b.amt;if(b.date<=t&&(b.paid===null||b.paid>t))open+=b.amt});return bought?open/(bought/(t-from)):null};
/* picks: {s: supplier, b: age group}; view: 'all' | 'approved' | 'hold' */
WC.payables=function(f,picks,view){picks=picks||{};view=view||'all';f=f||{};
 var base={cat:f.cat||[],mkt:f.mkt||[]};if(view!=='all')base.hold=view==='hold';
 var all=D.apOpen(AS_AT,base),byS=function(x){return picks.s===undefined||x.s===picks.s},byB=function(x){return picks.b===undefined||x.b===picks.b};
 var head=all.filter(byS),list=head.filter(byB),m={f:f,picks:picks,view:view,base:base,head:head,chart:head,rank:all.filter(byB),list:list};
 m.filtered=!!(base.cat.length||base.mkt.length||view!=='all'||picks.s!==undefined||picks.b!==undefined);
 m.total=bal(list);m.overdueList=list.filter(function(x){return x.late>0});m.overdue=bal(m.overdueList);m.heldList=sortAmt(list.filter(function(x){return x.hold}));m.held=bal(m.heldList);
 m.runs=D.RUNS.slice(0,3).map(function(r){var l=sortAmt(list.filter(function(x){return x.run===r.n}));return{n:r.n,date:r.date,bills:l,total:bal(l)}});
 var dayFrom=D.monthEnd(10),mv=CAT.map(function(_,c){return{cat:c,open:[],bill:[],paid:[],close:[]}});
 D.BILL.forEach(function(b){if(!billPass(b,base,picks))return;var r=mv[b.cat];if(b.date<=dayFrom&&(b.paid===null||b.paid>dayFrom))r.open.push(b);if(b.date>dayFrom&&b.date<=AS_AT)r.bill.push(b);if(b.paid!==null&&b.paid>dayFrom&&b.paid<=AS_AT)r.paid.push(b);if(b.date<=AS_AT&&(b.paid===null||b.paid>AS_AT))r.close.push(b)});
 var t={open:0,bill:0,paid:0,close:0};mv.forEach(function(r){r.v={};Object.keys(t).forEach(function(q){r.v[q]=sum(r[q],'amt');t[q]+=r.v[q]})});
 m.move={from:dayFrom,to:AS_AT,rows:mv,total:t};
 /* the ledger side of the tie: every bill received, less every payment made */
 var billed=0,paid=0;D.BILL.forEach(function(b){if(!billPass(b,base,picks)||b.date>AS_AT)return;var late=Math.max(0,AS_AT-b.due),bk=late<=0?0:late<=30?1:late<=60?2:late<=90?3:late<=180?4:5;if(picks.b!==undefined&&bk!==picks.b)return;billed+=b.amt;if(b.paid!==null&&b.paid<=AS_AT)paid+=b.amt});
 m.ledger=m.filtered?billed-paid:D.AP_LEDGER;
 var nv={cat:base.cat,mkt:base.mkt};m.dpo=dpoAt(11,nv,picks);m.dpoPrev=dpoAt(10,nv,picks);
 m.ties=[{left:'Aging total',a:m.total,right:m.filtered?'bills less payments':'payables in the ledger',b:m.ledger},
  {left:'Opening '+k(t.open)+' + bills '+k(t.bill)+' − payments '+k(t.paid),a:t.open+t.bill-t.paid,right:'closing',b:t.close,expr:true},
  {left:'Three payment runs '+k(sum(m.runs.map(function(r){return r.total})))+' + on hold '+k(m.held),a:sum(m.runs.map(function(r){return r.total}))+m.held,right:'total owed',b:m.total,expr:true}];
 return m};

WC.payablesFinding=function(m){
 if(!m.list.length)return'Nothing matches these filters';
 var T=m.total,L=m.overdue,H=m.held,p=m.picks,sup=p.s!==undefined?'supplier '+p.s:'';
 if(p.b!==undefined){var lead=(sup?'Of what we owe '+sup+', ':'')+k(T)+' is '+ageWords[p.b];
  if(m.view==='hold')return lead+', and all of it is on hold';if(m.view==='approved')return lead+', and all of it is approved';
  return lead+', and '+(H?(H===T?'all':k(H))+' of it is on hold':'none of it is on hold')}
 var tail=L?(L===T?'. All of it is past its due date':'. Of this, '+k(L)+' is past its due date'):'. None of it is past its due date';
 if(m.view==='hold')return(sup?cap(sup)+' has '+k(T)+' on hold':'Bills on hold come to '+k(T))+tail;
 if(m.view==='approved')return(sup?'Approved bills of '+sup+' come to '+k(T):'Approved bills come to '+k(T))+tail;
 var lead2=sup?cap(sup)+' is owed '+k(T):(m.base.cat.length||m.base.mkt.length?'We owe these suppliers ':'We owe suppliers ')+k(T);
 if(L&&H)return lead2+'. Of this, '+k(L)+' is past its due date and '+k(H)+' is on hold';
 if(H)return lead2+'. None of it is past its due date, and '+k(H)+' is on hold';
 return lead2+(L?tail+' and nothing is on hold':'. None of it is past its due date or on hold')};

var question=function(x){var s='supplier '+x.s,a=k(x.bal);
 return x.hold==='Possible duplicate'?'ask '+s+' about the possible duplicate of '+a:
  x.hold==='Price differs from the order'?'ask the buyer to confirm the price on the bill of '+a+' from '+s:
  x.hold==='Goods not received'?'ask the warehouse to confirm the delivery behind the bill of '+a+' from '+s:'ask the buyer to add the order number to the bill of '+a+' from '+s};
WC.payablesInsight=function(m){if(!m.list.length)return null;
 var h=m.heldList,n=h.length,run=m.runs[0],c=D.cash(),wk=Math.ceil((run.date-AS_AT)/7)-1,close=c.close[wk],when=longDay(run.date),side=(close>=c.floor?'above':'below')+' the minimum of '+k(c.floor);
 var a=!n?'No bill in this selection is on hold.':n===1?'One bill of '+k(m.held)+' is on hold.':cap(word(n))+' bills with a total of '+k(m.held)+' are on hold.';
 var b;if(!run.total)b=(m.view==='hold'?'Bills on hold are not in any payment run. ':'Nothing in this selection is in the run of '+when+'. ')+'Company cash in the week to '+when+' closes at '+k(close)+', '+side+'.';
 else if(!m.filtered)b='The run of '+when+' costs '+k(run.total)+', and cash in that week closes at '+k(close)+', '+side+'.';
 else b='In the run of '+when+' these bills cost '+k(run.total)+', and company cash in that week closes at '+k(close)+', '+side+'.';
 var step=run.total?'Approve the run of '+when+(n?', and '+question(h[0]):'')+'.':n?cap(question(h[0]))+'.':'No bill of this selection needs approval for '+when+'.';
 return{text:a+' '+b,step:step,list:n?h:run.bills,label:n?(n===1?'Show the bill on hold':'Show the bills on hold'):run.total?'Show the bills of the run':null,title:n?'Bills on hold':'Payment run of '+when}};

/* ================= working capital ================= */
WC.TARGET={ar:-10,st:0,ap:2};
/* d: changes in days, {ar: collect, st: stock, ap: pay suppliers} */
WC.capital=function(d){d=d||{};var w=D.wc(11),o={};if(d.ar)o.dso=w.dso+d.ar;if(d.st)o.dio=w.dio+d.st;if(d.ap)o.dpo=w.dpo+d.ap;var c=D.wcCase(o);
 return{w:w,d:{ar:d.ar||0,st:d.st||0,ap:d.ap||0},moved:!!(d.ar||d.st||d.ap),dso:w.dso+(d.ar||0),dio:w.dio+(d.st||0),dpo:w.dpo+(d.ap||0),c:c}};
var dn=function(n){return Math.abs(n)+(Math.abs(n)===1?' day':' days')};
WC.releaseText=function(x){return x>=50?'releases '+k(x)+' of cash':x<=-50?'ties up '+k(-x)+' more cash':'leaves the cash tied up unchanged'};
WC.capitalFinding=function(m){if(!m.moved)return'Working capital is '+k(m.w.net)+', and cash is tied up for '+days1(m.w.ccc)+' days';
 var d=m.d,p=[];if(d.ar)p.push('collecting '+dn(d.ar)+(d.ar<0?' earlier':' later'));if(d.st)p.push('keeping '+dn(d.st)+(d.st<0?' less':' more')+' stock');if(d.ap)p.push('paying '+dn(d.ap)+(d.ap>0?' later':' earlier'));
 var s=p.length>1?p.slice(0,-1).join(', ')+' and '+p[p.length-1]:p[0];return cap(s)+' '+WC.releaseText(m.c.released)};
var MON=['January','February','March','April','May','June','July','August','September','October','November','December'];
WC.capitalInsight=function(){var a=D.wc(5),b=D.wc(11),t=WC.TARGET,r=WC.capital(t).c.released,ar=b.ar-a.ar,ap=b.ap-a.ap,mv=function(x){return(x>=0?'rose by ':'fell by ')+k(Math.abs(x))};
 return{text:'Cash was tied up for '+days1(a.ccc)+' days in '+MON[5]+' and for '+days1(b.ccc)+' days in '+MON[11]+'. Since '+MON[5]+', receivables '+mv(ar)+' and payables '+mv(ap)+'.',
  step:'Agree a target with the sales team: collect '+dn(t.ar)+' earlier, and pay suppliers '+dn(t.ap)+' later. This '+WC.releaseText(r).replace(' of cash','')+'.'}};
WC.monthly=function(){return D.MON.map(function(_,m){return D.wc(m)})};
WC.overdue=function(){var g={};D.open(AS_AT).forEach(function(x){if(x.late<=0)return;var r=g[x.c]=g[x.c]||{c:x.c,list:[],under:0,over:0};r.list.push(x);if(x.late>90)r.over+=x.bal;else r.under+=x.bal});
 return Object.keys(g).map(function(c){var r=g[c];r.total=r.under+r.over;return r}).sort(function(a,b){return b.total-a.total||a.c-b.c})};
/* the days tied up come from the data, which adds the days as they are shown, to one decimal */
WC.capitalTies=function(){var w=D.wc(11),r=function(x){return Math.round(x*10)};
 return[{left:'Receivables '+k(w.ar)+' + stock '+k(w.stock)+' − payables '+k(w.ap),a:w.ar+w.stock-w.ap,right:'working capital',b:w.net,expr:true},
  {left:'Receivables',a:w.ar,right:'aging total',b:D.aging(AS_AT).total},
  {left:'Payables',a:w.ap,right:'ledger',b:D.AP_LEDGER},
  {left:'Days to collect '+days1(w.dso)+' + days of stock '+days1(w.dio)+' − days to pay '+days1(w.dpo),a:(r(w.dso)+r(w.dio)-r(w.dpo))/10,right:'days tied up',b:w.ccc,expr:true,fmt:days1}]};

if(typeof module!=='undefined')module.exports=WC;
if(typeof document==='undefined')return;

/* ====================================================================== drawing */
var doc=document,S=root.SITE||{still:true},h=RK.h,esc=RK.esc,C=RK.C,NS='http://www.w3.org/2000/svg';
var clamp=function(x,a,b){return Math.max(a,Math.min(b,x))};
var dd=function(t){return D.date(t).y===2026?F.day(t):F.date(t)};
var CLEARS={'No order number':'The buyer adds the order number','Price differs from the order':'The buyer confirms the agreed price','Goods not received':'The warehouse confirms the delivery','Possible duplicate':'We compare it with the first bill'};
var money={key:'amt',name:'Amount',num:true,fmt:function(x){return k(x)}};
var billRows=function(list,day){return list.slice().sort(function(a,b){return a.due-b.due||b.amt-a.amt}).map(function(b){return{no:b.no,supplier:'Supplier '+b.s,due:b.due,late:Math.max(0,(day||AS_AT)-b.due),amt:b.amt,paid:b.paid,date:b.date}})};
var raw=function(list){return list.map(function(x){return x.bill||x})};
var billDrill=function(title,list,day,extra){var l=raw(list),o={title:title,figure:sum(l,'amt'),rows:billRows(l,day),unit:'bill',units:'bills',cols:[{key:'no',name:'Bill'},{key:'supplier',name:'Supplier'},{key:'due',name:'Due',fmt:dd},{key:'late',name:'Days late',num:true,fmt:function(x){return x>0?F.n(x):'–'}},money]};
 if(extra)o.cols=[{key:'no',name:'Bill'},{key:'supplier',name:'Supplier'},{key:extra[0],name:extra[1],fmt:dd},{key:'due',name:'Due',fmt:dd},money];return o};

/* ---- keyed SVG elements, so focus and hover survive a redraw ---- */
function Pen(svg){var map={},used={},layers={};
 return{layer:function(n){if(!layers[n]){layers[n]=doc.createElementNS(NS,'g');svg.appendChild(layers[n])}return layers[n]},begin:function(){used={}},
  el:function(layer,key,tag,a,text){var e=map[key];if(!e){e=map[key]=doc.createElementNS(NS,tag);(typeof layer==='string'?this.layer(layer):layer).appendChild(e)}for(var q in a){var v=a[q];if(v===null||v===undefined)e.removeAttribute(q);else if(e.getAttribute(q)!==String(v))e.setAttribute(q,v)}if(text!==undefined&&e._t!==text){e._t=text;e.textContent=text}used[key]=1;return e},
  end:function(){for(var q in map)if(!used[q]){map[q].remove();delete map[q]}}}}
var mc=doc.createElement('canvas').getContext('2d');
var textW=function(s,size,wt){mc.font=(wt||400)+' '+(size||14)+'px Archivo,"Helvetica Neue",Arial,sans-serif';return mc.measureText(s).width*1.03};

/* ---- the kit's frame for our own drawings: title, Table and Focus, legend, tooltips, keyboard ---- */
var TABLE_ICO=RK.ICON.table,FOCUS_ICO=RK.ICON.focus,fdlg,uid=0;
function frame(el,o){var v=el._wc;
 if(!v){v=el._wc={el:el,mode:'chart',cur:null,id:'wcv'+(++uid)};el.classList.add('rk-visual','wc-visual');
  v.top=h('div','rk-vhead');v.titles=h('div','rk-titles');v.tools=h('div','rk-tools');v.top.append(v.titles,v.tools);v.headBox=h('div','rk-headbox');v.legend=h('div','rk-legend');v.host=h('div','rk-host');v.tbl=h('div','rk-tablewrap');v.tbl.hidden=true;v.tbl.tabIndex=0;el.append(v.top,v.headBox,v.legend,v.host,v.tbl);
  var tb=h('button','rk-tool',TABLE_ICO+'<span>Table</span>');tb.type='button';tb.setAttribute('aria-pressed','false');
  tb.onclick=function(){v.mode=v.mode==='table'?'chart':'table';var t=v.mode==='table';tb.setAttribute('aria-pressed',t);v.host.hidden=t;v.legend.classList.toggle('off',t);v.tbl.hidden=!t;if(t)paintTable(v);else draw(v,false)};v.tools.append(tb);
  if(!o.focus){var fb=h('button','rk-tool',FOCUS_ICO+'<span>Focus</span>');fb.type='button';fb.setAttribute('aria-haspopup','dialog');fb.onclick=function(){openFocus(v)};v.tools.append(fb)}
  v.svg=doc.createElementNS(NS,'svg');v.svg.setAttribute('class','rk-svg');v.svg.setAttribute('role','group');v.host.appendChild(v.svg);v.pen=Pen(v.svg);wire(v);
  var lw=0;new ResizeObserver(function(){var w=v.host.clientWidth;if(w&&w!==lw){lw=w;if(v.mode==='chart')draw(v,false)}}).observe(v.host)}
 v.o=o;var t='<h3 id="'+v.id+'">'+esc(o.title)+'</h3>'+(o.sub?'<p>'+esc(o.sub)+'</p>':'');if(v.titles._h!==t){v.titles._h=t;v.titles.innerHTML=t}
 if(v.legend._h!==o.legend){v.legend._h=o.legend;v.legend.innerHTML=o.legend||''}
 if(o.control)o.control(v.headBox);
 if(v.mode==='table')paintTable(v);else draw(v,true);
 if(v.fhost&&v.fhost.isConnected)frame(v.fhost,focusCopy(v.o));
 return v}
var focusCopy=function(o){var p={},q;for(q in o)p[q]=o[q];p.focus=true;return p};
function openFocus(v){if(!fdlg){fdlg=h('dialog','x-reports rk-dlg rk-focus wc-focus');fdlg.setAttribute('aria-label','Visual in focus');fdlg.addEventListener('click',function(e){if(e.target===fdlg)fdlg.close()});doc.body.appendChild(fdlg)}
 RK.tip();fdlg.innerHTML='';var x=h('button','rk-x',RK.ICON.x+'<span class="vh">Close</span>');x.type='button';x.onclick=function(){fdlg.close()};var host=h('div','rk-fhost');fdlg.append(x,host);v.fhost=host;fdlg.showModal();frame(host,focusCopy(v.o));fdlg.onclose=function(){v.fhost=null;RK.tip()};x.focus()}
function paintTable(v){var t=v.o.table();var row=function(r,tag){return'<tr>'+r.map(function(c,i){return i===0&&tag==='td'?'<th scope="row">'+esc(c)+'</th>':'<'+tag+(i?' class="num"':'')+(tag==='th'?' scope="col"':'')+'>'+esc(c)+'</'+tag+'>'}).join('')+'</tr>'};
 v.tbl.innerHTML='<table class="rk-plain"><caption class="vh">'+esc(v.o.title)+'</caption><thead>'+row(t.head,'th')+'</thead><tbody>'+t.rows.map(function(r){return row(r,'td')}).join('')+'</tbody>'+(t.foot?'<tfoot>'+t.foot.map(function(r){return row(r,'td')}).join('')+'</tfoot>':'')+'</table>';
 v.tbl.setAttribute('role','region');v.tbl.setAttribute('aria-label',v.o.title+', table')}
function draw(v,anim){var W=v.host.clientWidth;if(!W||v.mode!=='chart')return;var o=v.o,plan=o.plan(v,W);v.svg.setAttribute('width',W);v.svg.setAttribute('height',plan.height);v.svg.setAttribute('viewBox','0 0 '+W+' '+plan.height);v.svg.setAttribute('aria-label',o.label||o.title);v.host.style.minHeight=plan.height+'px';
 var to=plan.num,from={},q,first=!v.cur;for(q in to)from[q]=v.cur&&q in v.cur?v.cur[q]:(q.charAt(0)==='_'?to[q]:0);
 cancelAnimationFrame(v.raf);
 var paint=function(c){v.pen.begin();plan.paint(c);v.pen.end();rove(v)};
 if(!anim||S.still||doc.hidden||(first&&plan.noGrow)){v.cur=to;paint(to);return}
 var dur=first?600:350,t0=performance.now(),step=function(now){var p=clamp((now-t0)/dur,0,1),e=1-Math.pow(1-p,3),c={},r;for(r in to)c[r]=p===1?to[r]:from[r]+(to[r]-from[r])*e;v.cur=c;paint(c);if(p<1)v.raf=requestAnimationFrame(step)};paint(from);v.cur=from;v.raf=requestAnimationFrame(step)}
var navs=function(v){return[].slice.call(v.svg.querySelectorAll('[data-nav]')).sort(function(a,b){return a.getAttribute('data-nav')-b.getAttribute('data-nav')})};
function rove(v){var all=navs(v),has=all.some(function(e){return e.getAttribute('tabindex')==='0'});all.forEach(function(e,i){if(!e.hasAttribute('tabindex')||!has)e.setAttribute('tabindex',!has&&i===0?'0':'-1')})}
function wire(v){var host=v.host,on=null;
 var find=function(t){while(t&&t!==host){if(t._m)return t;t=t.parentNode}return null};
 var lift=function(e,x,y){if(on&&on!==e)on.classList.remove('on');on=e;if(!e){host.classList.remove('rk-hover');RK.tip();return}e.classList.add('on');if(e.classList.contains('rk-mark'))host.classList.add('rk-hover');else host.classList.remove('rk-hover');
  if(e._m.tip){if(x===undefined){var r=e.getBoundingClientRect();x=r.left+r.width/2;y=r.top}RK.tip(e._m.tip(),x,y)}else RK.tip()};
 host.addEventListener('pointermove',function(ev){if(ev.pointerType==='touch')return;var e=find(ev.target);if(e)lift(e,ev.clientX,ev.clientY);else if(on)lift(null)});
 host.addEventListener('pointerleave',function(){lift(null)});
 host.addEventListener('focusin',function(ev){var e=find(ev.target);if(e&&e.matches(':focus-visible'))lift(e)});
 host.addEventListener('focusout',function(){lift(null)});
 host.addEventListener('click',function(ev){var e=find(ev.target);if(!e)return;var n=e;while(n&&n!==host&&!(n._m&&n._m.click))n=n.parentNode;if(n&&n!==host){RK.tip();n._m.click()}else if(ev.pointerType==='touch')lift(e)});
 host.addEventListener('keydown',function(ev){var e=find(ev.target);if(!e)return;
  if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();if(e._m.click){RK.tip();e._m.click()}return}
  if(ev.key==='Escape'){lift(null);return}
  var d={ArrowLeft:-1,ArrowRight:1,ArrowUp:-1,ArrowDown:1}[ev.key];if(!d&&ev.key!=='Home'&&ev.key!=='End')return;ev.preventDefault();
  var all=navs(v),i=all.indexOf(e),j=ev.key==='Home'?0:ev.key==='End'?all.length-1:clamp(i+d,0,all.length-1);if(all[j]&&all[j]!==e){e.setAttribute('tabindex','-1');all[j].setAttribute('tabindex','0');all[j].focus();lift(all[j])}})}
var mark=function(e,nav,label,tip,click){e._m={tip:tip,click:click};e.setAttribute('data-nav',nav);e.setAttribute('role',click?'button':'img');e.setAttribute('aria-label',label);e.setAttribute('class','rk-mark'+(click?'':' wc-static'));return e};

/* ---- a small table in the report's style, with figures that open ---- */
function plainTable(el,o){if(!el._t){el._t=true;el.classList.add('rk-visual','wc-tablevis');el.innerHTML='<div class="rk-vhead"><div class="rk-titles"></div></div><div class="rk-host"><div class="wc-scroll"></div></div>'}
 var head=el.querySelector('.rk-titles'),t='<h3>'+esc(o.title)+'</h3>'+(o.sub?'<p>'+esc(o.sub)+'</p>':'');if(head._h!==t){head._h=t;head.innerHTML=t}
 var drills=[],cell=function(c,col,tag){var cls=col.num?' class="num"':'',label=' data-l="'+esc(col.name)+'"';if(c&&typeof c==='object'){var i=drills.push(c.drill)-1;return'<'+tag+cls+label+'><button type="button" class="rk-fig" data-d="'+i+'" aria-haspopup="dialog" aria-label="'+esc(c.text+', '+col.name+'. Behind this figure')+'">'+esc(c.text)+'</button></'+tag+'>'}return'<'+tag+cls+label+(tag==='th'?' scope="row"':'')+'>'+esc(c)+'</'+tag+'>'};
 var tr=function(r){return'<tr>'+r.map(function(c,i){return cell(c,o.cols[i],i===0?'th':'td')}).join('')+'</tr>'};
 var html='<table class="rk-plain '+(o.cls||'')+'"><caption class="vh">'+esc(o.title)+'</caption><thead><tr>'+o.cols.map(function(c){return'<th scope="col"'+(c.num?' class="num"':'')+'>'+esc(c.name)+'</th>'}).join('')+'</tr></thead><tbody>'+o.rows.map(tr).join('')+'</tbody>'+(o.foot?'<tfoot>'+tr(o.foot)+'</tfoot>':'')+'</table>'+(o.none&&!o.rows.length?'<p class="wc-none">'+esc(o.none)+'</p>':'');
 var box=el.querySelector('.wc-scroll');el._d=drills;if(box._h!==html){var act=doc.activeElement&&box.contains(doc.activeElement)?doc.activeElement.getAttribute('data-d'):null;box._h=html;box.innerHTML=html;if(act!==null){var b=box.querySelector('[data-d="'+act+'"]');if(b)b.focus({preventScroll:true})}}
 if(!box._w){box._w=1;box.addEventListener('click',function(e){var b=e.target.closest('[data-d]');if(b)RK.drill(el._d[+b.getAttribute('data-d')]())})}}

/* ====================================================================== payment runs against cash */
var blockHeights=function(amts,px){var n=amts.length,T=sum(amts),gap=2;if(px<n*3)gap=px<n*2?0:1;var avail=Math.max(0,px-gap*(n-1)),min=Math.min(2,avail/n),fixed={},hs=[],i,changed=true;
 while(changed){changed=false;var left=avail,rest=0;for(i=0;i<n;i++){if(fixed[i])left-=min;else rest+=amts[i]}for(i=0;i<n;i++){hs[i]=fixed[i]?min:rest?amts[i]/rest*left:0;if(!fixed[i]&&hs[i]<min){fixed[i]=changed=true}}}
 return{h:hs,gap:gap}};
function runsPlan(m){return function(v,W){var o=v.o,small=W<560,H=o.focus?Math.round(clamp(innerHeight*.66,420,640)):small?440:500,cash=D.cash(),wk=7;
 var ml=44,holdW=small?62:clamp(W*.13,104,150),sep=small?8:30,plotR=W-holdW-sep,mt=8,mb=46,ph=H-mt-mb,band=(plotR-ml)/wk,cw=Math.round(Math.min(76,band*.6));
 var close=cash.close.slice(0,wk),step=small?600000:300000,hi=Math.ceil(Math.max.apply(0,close.concat(m.runs.map(function(r){return r.total})))*1.03/step)*step;
 var num={_hi:hi,held:m.held};m.runs.forEach(function(r,i){num['r'+i]=r.total});
 return{num:num,height:H,paint:function(c){var pen=v.pen,y=function(x){return mt+ph-x/c._hi*ph},base=y(0),xc=function(i){return ml+band*(i+.5)};
  ['grid','floor','cash','bars','labels','dots'].forEach(function(n){pen.layer(n)});
  for(var t=0;t<=hi;t+=step){var yy=Math.round(y(t))+.5;pen.el('grid','g'+t,'line',{x1:ml,x2:W,y1:yy,y2:yy,stroke:t?C.grid:'#9aa4af'});pen.el('grid','t'+t,'text',{x:ml-8,y:yy+5,'text-anchor':'end',class:'axis'},k(t,0))}
  var runWeeks={};m.runs.forEach(function(r){runWeeks[Math.ceil((r.date-AS_AT)/7)-1]=1});
  for(var i=0;i<wk;i++){var isRun=runWeeks[i];
   if(!small||isRun){pen.el('grid','x'+i,'text',{x:xc(i),y:base+20,'text-anchor':'middle',class:isRun?'cat sel':'cat'},F.day(cash.weeks[i]));
    pen.el('grid','w'+i,'text',{x:xc(i),y:base+38,'text-anchor':'middle',class:'axis'},small?'Wk '+(i+1):'Week '+(i+1))}}
  /* minimum cash */
  var fy=Math.round(y(cash.floor))+.5;pen.el('floor','fl','line',{x1:ml,x2:plotR,y1:fy,y2:fy,stroke:C.clay,'stroke-width':1.5,'stroke-dasharray':'6 4'});
  pen.el('floor','flt','text',{x:ml+4,y:fy-8,class:'ref'},'Minimum cash '+k(cash.floor));
  /* closing cash */
  var d='';close.forEach(function(x,i){d+=(i?'L':'M')+xc(i).toFixed(1)+' '+y(x).toFixed(1)});
  pen.el('cash','line','path',{d:d,fill:'none',stroke:C.ink,'stroke-width':2.25,'stroke-linejoin':'round'});
  close.forEach(function(x,i){var lab=!!runWeeks[i],cx=xc(i),cy=y(x),e=pen.el('dots','p'+i,'circle',{cx:cx,cy:cy,r:lab?4.5:3.5,fill:lab?C.ink:'#fff',stroke:C.ink,'stroke-width':2});
   mark(e,100+i,'Closing cash '+k(x)+' in the week to '+longDay(cash.weeks[i]),function(){return'<b>'+k(x)+'</b>Closing cash, week to '+esc(longDay(cash.weeks[i]))+'<br>'+k(x-cash.floor)+' above the minimum'});
   if(lab){var w=textW(k(x),15,700);pen.el('labels','cbg'+i,'rect',{x:cx-w/2-4,y:cy+10,width:w+8,height:20,fill:'#fff',opacity:.9});pen.el('labels','c'+i,'text',{x:cx,y:cy+25,'text-anchor':'middle',class:'total',style:'font-size:15px;font-weight:700'},k(x))}});
  /* the three runs, one block per bill */
  var column=function(key,bills,total,x,cwid,nav,head,click,held,aria){var px=total/c._hi*ph,amts=bills.map(function(b){return b.bal}),bh=blockHeights(amts,px),g=pen.el('bars','g'+key,'g',{});
   mark(g,nav,aria,function(){return'<b>'+k(total)+'</b>'+esc(head.title)+'<br>'+plural(bills.length,'bill')+' · select to see them'},click);
   pen.el(g,'hit'+key,'rect',{x:x-6,y:base-Math.max(px,30)-2,width:cwid+12,height:Math.max(px,30)+2,fill:'transparent'});
   var at=base;bills.forEach(function(b,j){var ht=bh.h[j],yy=at-ht,col=COL[b.cat];
    var e=pen.el(g,'b'+key+b.no,'rect',held?{x:x+.75,y:(yy+.75).toFixed(1),width:cwid-1.5,height:Math.max(1,ht-1.5).toFixed(1),fill:'#fff',stroke:col,'stroke-width':1.5}:{x:x,y:yy.toFixed(1),width:cwid,height:Math.max(0,ht).toFixed(1),fill:col});
    e._m={tip:function(){return'<b>'+k(b.bal)+'</b>'+esc(b.no+', supplier '+b.s)+'<br>'+esc(CAT[b.cat])+', due '+esc(dd(b.due))+(b.hold?'<br>On hold: '+esc(b.hold.toLowerCase()):'')}};
    at=yy-bh.gap});
   var top=base-px,lx=x+cwid/2;
   if(bills.length){pen.el('labels','n'+key,'text',{x:lx,y:top-9,'text-anchor':'middle',class:'axis'},plural(bills.length,'bill'));
    pen.el('labels','v'+key,'text',{x:lx,y:top-28,'text-anchor':'middle',class:'total',style:'font-size:'+(small?15:19)+'px;font-weight:800'},k(total));
    if(head.short)pen.el('labels','d'+key,'text',{x:lx,y:top-50,'text-anchor':'middle',class:'cat'},head.short)}};
  m.runs.forEach(function(r,i){var wi=Math.ceil((r.date-AS_AT)/7)-1;if(!r.bills.length)return;
   column('r'+i,r.bills,c['r'+i],Math.round(xc(wi)-cw/2),cw,wi,{title:'Payment run of '+longDay(r.date),short:small?'':'Run '+F.day(r.date)},function(){RK.drill(billDrill('Payment run of '+longDay(r.date),r.bills))},false,'Payment run of '+longDay(r.date)+', '+k(r.total)+', '+plural(r.bills.length,'bill')+'. Behind this figure')});
  /* on hold, apart from the weeks */
  var sx=Math.round(plotR+sep/2)+.5;pen.el('grid','sep','line',{x1:sx,x2:sx,y1:mt+20,y2:base+40,stroke:'#c3cad1'});
  var hw=Math.min(cw,holdW-16),hx=Math.round(plotR+sep+(holdW-hw)/2);
  pen.el('grid','base2','line',{x1:plotR+sep,x2:W,y1:Math.round(base)+.5,y2:Math.round(base)+.5,stroke:'#9aa4af'});
  pen.el('grid','xh','text',{x:hx+hw/2,y:base+20,'text-anchor':'middle',class:'cat sel'},'On hold');
  pen.el('grid','xh2','text',{x:hx+hw/2,y:base+38,'text-anchor':'middle',class:'axis'},small?'No run':'Not in a run');
  if(m.heldList.length)column('h',m.heldList,c.held,hx,hw,20,{title:'Bills on hold',short:''},function(){RK.drill(billDrill('Bills on hold',m.heldList))},true,'Bills on hold, '+k(m.held)+', '+plural(m.heldList.length,'bill')+'. Behind this figure');
  else pen.el('labels','nh','text',{x:hx+hw/2,y:base-10,'text-anchor':'middle',class:'axis'},'None');
 }}}}
var runsTable=function(m){return function(){var cash=D.cash(),head=['Week ending'].concat(CAT,['Payment run','Bills','Closing cash']),per=function(l){return CAT.map(function(_,c){var s=bal(l.filter(function(x){return x.cat===c}));return s?k(s):'–'})};
 var rows=cash.weeks.slice(0,7).map(function(t,i){var r=m.runs.filter(function(r){return r.date===t})[0],l=r?r.bills:[];return[F.date(t)].concat(per(l),[l.length?k(r.total):'–',l.length?String(l.length):'–',k(cash.close[i])])});
 rows.push(['On hold, not in a run'].concat(per(m.heldList),[k(m.held),String(m.heldList.length),'']));
 var all=[].concat.apply([],m.runs.map(function(r){return r.bills})).concat(m.heldList);
 return{head:head,rows:rows,foot:[['Total owed'].concat(per(all),[k(bal(all)),String(all.length),''])]}}};
var runsLegend=CAT.map(function(n,i){return'<span class="rk-key"><i style="background:'+COL[i]+'"></i>'+esc(n)+'</span>'}).join('')+'<span class="rk-key"><i class="wc-open"></i>On hold</span><span class="rk-key line"><i style="border-color:'+C.ink+'"></i>Closing cash of the week</span><span class="rk-key line dash"><i style="border-color:'+C.clay+'"></i>Minimum cash</span>';

/* ====================================================================== payables page */
var opts=function(a){return a.map(function(n,i){return[i,n]})};
RK.page({id:'payables',name:'Payables aging',
 rail:[{key:'cat',title:'Category',type:'checks',options:opts(CAT)},{key:'mkt',title:'Market',type:'checks',options:opts(D.MKT)}],
 onClear:function(local){local.view='all'},
 render:function(ctx){
  var view=ctx.local.view||'all',picks={};if(ctx.picked('s')!==undefined)picks.s=ctx.picked('s');if(ctx.picked('b')!==undefined)picks.b=ctx.picked('b');
  var f={cat:ctx.state.cat.slice(),mkt:ctx.state.mkt.slice()},m=WC.payables(f,picks,view),who=picks.s!==undefined?', supplier '+picks.s:'';
  ctx.find(WC.payablesFinding(m));
  ctx.lead(function(el){RK.toggle(el,{label:'Bills shown',options:[['all','All'],['approved','Approved'],['hold','On hold']],value:view,onChange:function(x){ctx.local.view=x;ctx.redraw()}})});
  var ins=WC.payablesInsight(m);
  ctx.insight(ins?{text:ins.text,step:ins.step,label:ins.label,why:ins.label?function(){return billDrill(ins.title,ins.list)}:null}:null);

  /* headline figures */
  var top=ctx.slot('top','rk-top'),H=m.head,T=bal(H),late=H.filter(function(x){return x.late>0}),held=H.filter(function(x){return x.hold}),run=D.RUNS[0],inRun=H.filter(function(x){return x.run===run.n});
  RK.figures(ctx.slot('figs','',top),[
   {label:'Owed to suppliers',value:k(T),size:'xl',sub:plural(H.length,'bill'),drill:H.length?function(){return billDrill('Owed to suppliers'+who,H)}:null},
   {label:'Past due',value:k(bal(late)),size:'xl',tone:'late',sub:T?RK.pct(bal(late)/T)+' of what is owed':'',drill:late.length?function(){return billDrill('Past due'+who,late)}:null},
   {label:'On hold',value:k(bal(held)),size:'l',sub:held.length?plural(held.length,'bill'):'no bills',mark:view==='hold',drill:held.length?function(){return billDrill('On hold'+who,held)}:null},
   {label:'Days to pay',value:m.dpo===null||!m.list.length?'–':String(Math.round(m.dpo)),size:'l',sub:!m.list.length?'no bills':m.dpo===null||m.dpoPrev===null?'on three months of bills':'was '+Math.round(m.dpoPrev)+' on '+F.day(D.monthEnd(10))},
   {label:'Next run on '+longDay(run.date),value:k(bal(inRun)),size:'l',sub:inRun.length?plural(inRun.length,'bill'):'no bills',drill:inRun.length?function(){return billDrill('Payment run of '+longDay(run.date)+who,inRun)}:null}]);

  /* by age and by supplier */
  var row=ctx.slot('row','rk-row rk-62'),left=ctx.slot('age','rk-cell',row),right=ctx.slot('who','rk-cell',row);
  var shown=m.chart,cell=function(i,c){return shown.filter(function(x){return x.b===i&&x.cat===c})};
  var series=CAT.map(function(n,i){return{name:n,color:COL[i],cat:i}}).filter(function(s){return!f.cat.length||f.cat.indexOf(s.cat)>-1});
  var cSlot=ctx.slot('cols','',left);
  if(!cSlot._seg){cSlot._seg={j:null};var note=function(e){var t=e.target;if(e.type==='keydown'&&e.key!=='Enter'&&e.key!==' ')return;cSlot._seg.j=t&&t.classList&&t.classList.contains('rk-mark')&&!t.classList.contains('tag')&&+t.getAttribute('data-y')>=0?+t.getAttribute('data-y'):null};cSlot.addEventListener('click',note,true);cSlot.addEventListener('keydown',note,true)}
  cSlot._tot=BK.map(function(_,i){return bal(shown.filter(function(x){return x.b===i}))});
  RK.columns(cSlot,{control:function(el){totalOverlay(el.parentNode,function(){return cSlot._tot})},title:'Payables by age',sub:'By category, in thousands. Select an age group to filter the report, then a category in it to see the bills.',h:424,hSmall:320,catHead:'Age group',
   cats:BK,series:series.map(function(s){return{name:s.name,color:s.color,values:BK.map(function(_,i){return bal(cell(i,s.cat))})}}),
   selected:picks.b===undefined?null:picks.b,
   onCat:function(i){var j=cSlot._seg.j;cSlot._seg.j=null;if(picks.b===i&&j!==null&&series[j]){var l=cell(i,series[j].cat);if(l.length){RK.drill(billDrill(series[j].name+', '+BK[i].toLowerCase()+who,l));return}}ctx.pick('b',i,'Age group: '+BK[i])},
   tip:function(i,j){var l=cell(i,series[j].cat),col=bal(shown.filter(function(x){return x.b===i}));return'<b>'+k(bal(l))+'</b>'+esc(series[j].name)+', '+BK[i]+'<br>'+RK.pct(bal(l)/col)+' of this age group · '+plural(l.length,'bill')+'<br>'+(picks.b===i?'Select to see the bills':'Select to filter the report')},
   drillTotal:function(i){return billDrill(BK[i]+who,shown.filter(function(x){return x.b===i}))}});
  RK.empty(cSlot,!shown.length);

  var g={};m.rank.forEach(function(x){(g[x.s]=g[x.s]||[]).push(x)});
  var sups=Object.keys(g).map(function(s){return{s:+s,l:g[s],v:bal(g[s])}}).sort(function(a,b){return b.v-a.v||a.s-b.s}),rt=bal(m.rank),acc=0;
  var rowOf=function(id,name,sub,l,plain){var on=bal(l.filter(function(x){return x.hold})),v=bal(l);acc+=v;return{id:id,name:name,sub:sub,badge:!plain&&on?'On hold':'',note:sub,parts:[v-on,on],share:RK.pct(acc/rt,0),count:0,drill:function(){return billDrill(name+(picks.b!==undefined?', '+BK[picks.b].toLowerCase():''),l)}}};
  var rows=sups.slice(0,10).map(function(x){return rowOf(x.s,'Supplier '+x.s,CAT[x.l[0].cat],x.l)}),others=sups.slice(10);
  if(others.length){var ol=[].concat.apply([],others.map(function(x){return x.l}));rows.push(rowOf('others','All others',plural(others.length,'supplier'),ol,true))}
  var rSlot=ctx.slot('rank','',right);
  RK.ranked(rSlot,{title:'Largest suppliers',sub:(picks.b!==undefined?BK[picks.b]+' only. ':'')+'What is owed, with the running share of the total.',head:['Supplier','Owed','Running'],
   parts:[{name:'Approved',color:C.neutral},{name:'On hold',color:C.clay}],selected:picks.s===undefined?null:picks.s,
   onPick:function(id){if(id==='others'){RK.drill(rows[rows.length-1].drill())}else ctx.pick('s',id,'Supplier '+id)},rows:rows});
  var ob=rSlot.querySelector('.rk-ranklist');if(ob&&others.length){[].forEach.call(ob.querySelectorAll('.rk-pick'),function(b){var a=b.getAttribute('aria-label');if(a.indexOf('All others')===0){b.removeAttribute('aria-pressed');b.setAttribute('aria-label',a.replace('. Filter the report to this one','. Behind this figure'))}})}
  RK.empty(rSlot,!rows.length);

  /* the runs against cash */
  var pSlot=ctx.slot('runs','rk-cell');
  frame(pSlot,{title:'Payment runs against cash',sub:'Weeks 1 to 7 of 2027, in thousands. Each block is one bill; select a run to see its bills.'+(m.filtered?' Cash is for the whole company.':''),legend:runsLegend,
   label:'Payment runs and closing cash for weeks 1 to 7 of 2027',plan:runsPlan(m),table:runsTable(m)});
  RK.empty(pSlot,!m.list.length);

  /* bills on hold */
  var hl=m.heldList,hSlot=ctx.slot('held','rk-cell wc-held');
  plainTable(hSlot,{title:'Bills on hold',sub:'No bill is paid while a question is open. In thousands.',cls:'wc-hold',none:'No bill in this selection is on hold.',
   cols:[{name:'Bill'},{name:'Supplier'},{name:'Category'},{name:'Amount',num:true},{name:'Due'},{name:'Days late',num:true},{name:'Reason'},{name:'What clears it'}],
   rows:hl.map(function(x){return[x.no,'Supplier '+x.s,CAT[x.cat],{text:k(x.bal),drill:function(){return billDrill(x.no+', supplier '+x.s,[x])}},dd(x.due),String(x.late),x.hold,CLEARS[x.hold]]}),
   foot:hl.length?['Total',plural(hl.length,'bill'),'',{text:k(m.held),drill:function(){return billDrill('Bills on hold',hl)}},'','','','']:null});
  RK.empty(hSlot,!m.list.length);

  /* suppliers by age */
  var vals=function(l){var v={total:bal(l),oldest:Math.max.apply(0,l.map(function(x){return x.late}).concat(0)),share:m.total?bal(l)/m.total:0};BK.forEach(function(_,i){v['b'+i]=bal(l.filter(function(x){return x.b===i}))});return v};
  var drillFor=function(l,label){return function(key){if(key==='total')return billDrill(label,l);if(key.charAt(0)==='b'){var i=+key.slice(1);return billDrill(label+', '+BK[i].toLowerCase(),l.filter(function(x){return x.b===i}))}return null}};
  var tree=CAT.map(function(name,c){var l=m.list.filter(function(x){return x.cat===c});if(!l.length)return null;var bs={};l.forEach(function(x){(bs[x.s]=bs[x.s]||[]).push(x)});
   return{id:'k'+c,name:name,v:vals(l),drill:drillFor(l,name),children:Object.keys(bs).map(function(s){return{s:+s,l:bs[s]}}).sort(function(a,b){return bal(b.l)-bal(a.l)||a.s-b.s}).map(function(x){var sl=x.l.slice().sort(function(a,b){return a.due-b.due||a.no.localeCompare(b.no)});
    return{id:'s'+x.s,name:'Supplier '+x.s,badge:sl.some(function(y){return y.hold})?'On hold':'',v:vals(sl),drill:drillFor(sl,'Supplier '+x.s),
     children:sl.map(function(b){return{id:b.no,name:b.no,badge:b.hold?'On hold':'',subLead:'Received '+dd(b.date)+' · ',sub:'due '+dd(b.due),v:vals([b]),drill:drillFor([b],b.no+', supplier '+b.s)}})}})}}).filter(Boolean);
  var mSlot=ctx.slot('matrix','rk-cell wc-supp');
  RK.matrix(mSlot,{title:'Suppliers by age',sub:'By category, supplier and bill, in thousands. Darker cells hold more. Select any figure to see the bills behind it.',rowHead:'Category, supplier, bill',nameW:236,open:['k0','s306'],maxH:640,
   cols:[{key:'total',name:'Total',hi:true}].concat(BK.map(function(b,i){return{key:'b'+i,name:b,heat:true,w:i===0?66:i===4?62:i===5?58:56}}),[{key:'oldest',name:'Oldest, days',fmt:'n',dash:true,w:62},{key:'share',name:'Share',fmt:'pct',bar:'share',w:108}]),
   rows:tree,total:{id:'total',name:'Total',v:vals(m.list),drill:drillFor(m.list,'All suppliers in view')}});
  RK.empty(mSlot,!m.list.length);

  /* movement in December */
  var mv=m.move,t=mv.total,any=t.open||t.bill||t.paid||t.close,allOf=function(q){return[].concat.apply([],mv.rows.map(function(r){return r[q]}))};
  var QN={open:'Opening balance '+F.day(mv.from),bill:'Bills received in December',paid:'Payments in December',close:'Closing balance '+F.day(mv.to)};
  var mvDrill=function(q,list,label){return function(){return q==='open'?billDrill(QN.open+label,list,mv.from):q==='close'?billDrill(QN.close+label,list):q==='bill'?billDrill(QN.bill+label,list,mv.to,['date','Received']):billDrill(QN.paid+label,list,mv.to,['paid','Paid'])}};
  var mrow=ctx.slot('mrow','rk-row rk-62'),ml_=ctx.slot('mwf','rk-cell',mrow),mr_=ctx.slot('mtb','rk-cell',mrow);
  var wSlot=ctx.slot('water','',ml_);
  var step=function(name,q,val,extra){var o={name:name,value:val,drill:allOf(q).length?mvDrill(q,allOf(q),''):null},z;for(z in extra)o[z]=extra[z];return o};
  /* shorter names where the bars lie sideways on a small phone */
  var short=window.matchMedia('(max-width:380px)').matches;
  RK.waterfall(wSlot,{title:'Movement in December',sub:'From the balance on 30 November to 31 December, in thousands.'+(picks.b!==undefined?' All ages.':''),h:310,hSmall:300,floor:'auto',
   steps:[step(short?'Opening':'Opening balance','open',t.open,{total:true,sub:F.day(mv.from)}),step('Bills received','bill',t.bill,{tone:'neutral'}),step('Payments','paid',-t.paid,{tone:'good'}),step(short?'Closing':'Closing balance','close',t.close,{total:true,sub:F.day(mv.to)})]});
  RK.empty(wSlot,!any);
  var fig=function(q,list,val,label){return list.length?{text:q==='paid'&&val?'('+k(val)+')':k(val),drill:mvDrill(q,list,label)}:'–'};
  var tSlot=ctx.slot('bycat','',mr_);
  plainTable(tSlot,{title:'Movement by category',sub:'The same balances, split.',cls:'wc-cat',
   cols:[{name:'Category'},{name:'Opening',num:true},{name:'Bills',num:true},{name:'Payments',num:true},{name:'Closing',num:true}],
   rows:mv.rows.filter(function(r){return r.open.length||r.bill.length||r.paid.length||r.close.length}).map(function(r){var lb=', '+CAT[r.cat];return[CAT[r.cat]].concat(['open','bill','paid','close'].map(function(q){return fig(q,r[q],r.v[q],lb)}))}),
   foot:['Total'].concat(['open','bill','paid','close'].map(function(q){return fig(q,allOf(q),t[q],'')}))});
  RK.empty(tSlot,!any);
  ctx.ties(m.ties);
 }});

/* ====================================================================== the cash cycle */
var REC='#2f5f94',STK='#c98f2b',PAY='#2a9d84';
var workRows=function(w){return{title:'Working capital at 31 December',figure:w.net,rows:[{no:'Receivables',amt:w.ar},{no:'Stock',amt:w.stock},{no:'Payables',amt:-w.ap}],cols:[{key:'no',name:'Part'},money],unit:'part',units:'parts'}};
var invDrill=function(day){var l=RK.openList(day,{});return{title:'Receivables at '+F.date(day),figure:bal(l),rows:RK.invRows(l)}};
var apDrill=function(day){return billDrill('Payables at '+F.date(day),D.apOpen(day),day)};
function cyclePlan(m){return function(v,W){var o=v.o,small=W<660,w=m.w,c=m.c;
 var endUp=m.dio+m.dso,mx=Math.max(100,Math.ceil((Math.max(endUp,m.dpo,w.dio+w.dso)+4)/10)*10);
 var num={sd:m.dio,cd:m.dso,pd:m.dpo,ccc:c.ccc,rel:c.released,net:c.net,_mx:mx};
 var ML=2,MR=small?2:12,H=small?472:408;
 return{num:num,height:H,noGrow:false,paint:function(a){var pen=v.pen,X=function(d){return ML+d/a._mx*(W-ML-MR)};
  ['defs','grid','ghost','bars','over','labels'].forEach(function(n){pen.layer(n)});
  var pid=v.id+'h',pat=pen.el('defs','pat','pattern',{id:pid,width:9,height:9,patternUnits:'userSpaceOnUse',patternTransform:'rotate(45)'});pen.el(pat,'patl','line',{x1:0,y1:0,x2:0,y2:9,stroke:C.clay,'stroke-width':2.4,opacity:.46});
  var sd=a.sd,cd=a.cd,pd=a.pd,end=sd+cd,gap=end-pd;
  var y1=small?66:44,bh=small?44:62,y2=y1+bh+(small?30:14),ax=y2+bh+(small?8:10);
  /* day lines */
  for(var t=0;t<=a._mx;t+=10){var xx=Math.round(X(t))+.5;pen.el('grid','v'+t,'line',{x1:xx,x2:xx,y1:y1-10,y2:ax,stroke:'#e7eaec'});
   var last=t+10>a._mx,end10=Math.floor(a._mx/10)*10;if(!small||last||(t%20===0&&X(t)+textW(String(t),14)/2<X(end10)-textW(end10+' days',14)-8)){pen.el('grid','t'+t,'text',{x:xx,y:ax+18,'text-anchor':t===0?'start':last?'end':'middle',class:'axis'},last?t+' days':String(t))}}
  pen.el('grid','axis','line',{x1:ML,x2:W-MR,y1:Math.round(ax)+.5,y2:Math.round(ax)+.5,stroke:'#9aa4af'});
  var seg=function(key,x0,x1,y,fill,nav,label,tip,click){var e=pen.el('bars',key,'rect',{x:X(x0).toFixed(1),y:y,width:Math.max(0,X(x1)-X(x0)).toFixed(1),height:bh,fill:fill});mark(e,nav,label,tip,click);return e};
  var tipD=function(name,val,how){return function(){return'<b>'+days1(val)+' days</b>'+esc(name)+'<br>'+esc(how)}};
  seg('stock',0,sd,y1,STK,1,'Stock, '+days1(m.dio)+' days',tipD('Stock',m.dio,'Stock '+k(c.stock)+', with '+k(w.day.stock)+' of direct costs a day'),null);
  seg('wait',sd,end,y1,REC,2,'Waiting for customers, '+days1(m.dso)+' days. Behind this figure',tipD('Waiting for customers',m.dso,'Receivables '+k(c.ar)+', with '+k(w.day.ar)+' of sales a day'),function(){RK.drill(invDrill(AS_AT))});
  seg('credit',0,pd,y2,PAY,3,'Credit from suppliers, '+days1(m.dpo)+' days. Behind this figure',tipD('Credit from suppliers',m.dpo,'Payables '+k(c.ap)+', with '+k(w.day.ap)+' of purchases a day'),function(){RK.drill(apDrill(AS_AT))});
  pen.el('over','split','line',{x1:X(sd),x2:X(sd),y1:y1,y2:y1+bh,stroke:'#fff','stroke-width':2,'pointer-events':'none'});
  /* the gap: what our own money has to carry */
  var spare=gap<0,gx0=spare?end:pd,gx1=spare?pd:end,gy=spare?y1:y2;
  pen.el('bars','gapbg','rect',{x:X(gx0),y:gy,width:Math.max(0,X(gx1)-X(gx0)),height:bh,fill:spare?'#e3f1ec':'#f7e6df'});
  var gr=pen.el('bars','gap','rect',{x:X(gx0),y:gy,width:Math.max(0,X(gx1)-X(gx0)),height:bh,fill:spare?'transparent':'url(#'+pid+')'});
  mark(gr,4,(spare?'Supplier credit left over, ':'Cash is tied up for ')+days1(Math.abs(c.ccc))+' days. Behind this figure',tipD(spare?'Supplier credit left over':'Cash is tied up',Math.abs(c.ccc),'Working capital '+k(c.net)),m.moved?null:function(){RK.drill(workRows(w))});
  /* today, kept in pale outline while a slider is moved */
  if(m.moved){var g={fill:'none',stroke:'#8b95a0','stroke-width':1.2,'stroke-dasharray':'4 3'},r=function(key,x0,x1,y){var o={x:X(x0),y:y-4,width:X(x1)-X(x0),height:bh+8},q;for(q in g)o[q]=g[q];pen.el('ghost',key,'rect',o)};
   r('gu1',0,w.dio,y1);r('gu2',w.dio,w.dio+w.dso,y1);r('gl1',0,w.dpo,y2);r('gl2',w.dpo,w.dio+w.dso,y2);
   /* a mark at today's position; where it would cross the words in a bar only its two ends show */
   [['a',w.dio,y1,sd],['b',w.dio+w.dso,y1,end],['c',w.dpo,y2,pd]].forEach(function(z){var show=Math.abs(z[1]-z[3])>=.05,x=X(z[1]),cut=!small&&z[0]==='a'&&x>X(sd)&&x<X(sd)+160;
    [['u',z[2]-6,cut?z[2]+1:z[2]+bh+6,show],['d',z[2]+bh-1,z[2]+bh+6,show&&cut]].forEach(function(p){if(!p[3])return;var at={x1:x,x2:x,y1:p[1],y2:p[2],'pointer-events':'none'},w1={stroke:'#fff','stroke-width':3.5},w2={stroke:C.ink,'stroke-width':1.5,'stroke-dasharray':'4 3'},q;for(q in at){w1[q]=at[q];w2[q]=at[q]}
     pen.el('over','tk'+p[0]+z[0],'line',w1);pen.el('over','tk2'+p[0]+z[0],'line',w2)})})}
  /* labels on the bars */
  /* the name and the figure each keep 8px free on the right; a narrow segment gets a smaller figure */
  var inside=function(key,x0,x1,y,name,val,col){var wide=X(x1)-X(x0),pad=12,nm=name,txt=val+' days',size=0,room=wide-pad-10;
   [22,18,16,14].forEach(function(z){if(!size&&textW(txt,z,800)<=room)size=z});
   if(!size){pad=8;room=wide-16;[16,14].forEach(function(z){if(!size&&textW(txt,z,800)<=room)size=z})}
   if(!size){txt=val;[18,16,14].forEach(function(z){if(!size&&textW(txt,z,800)<=room)size=z})}
   if(textW(nm,15,600)>room&&name==='Waiting for customers')nm='Waiting';var px=X(x0)+pad;
   if(textW(nm,15,600)>room)nm='';
   if(size){pen.el('labels',key+'n','text',{x:px,y:y+24,style:'fill:'+col+';font-size:15px;font-weight:600;pointer-events:none'},nm);pen.el('labels',key+'v','text',{x:px,y:y+49,style:'fill:'+col+';font-size:'+size+'px;font-weight:800;pointer-events:none'},txt)}};
  if(!small){inside('s',0,sd,y1,'Stock',days1(sd),'#0b1626');inside('w',sd,end,y1,'Waiting for customers',days1(cd),'#fff');inside('c',0,pd,y2,'Credit from suppliers',days1(pd),'#0b1626')}
  else{var lab=function(key,x,y,anchor,name,val,col){var e=pen.el('labels',key,'text',{x:x,y:y,'text-anchor':anchor,style:'font-size:14px;pointer-events:none'});var s=name+'|'+val;if(e._s!==s){e._s=s;e.innerHTML='<tspan>'+esc(name)+'</tspan><tspan dx="5" style="font-weight:800;fill:'+C.ink+'">'+esc(val)+'</tspan>'}};
   lab('ps',0,y1-9,'start','Stock',days1(sd));lab('pw',W,y1-9,'end','Waiting for customers',days1(cd));lab('pc',0,y2-9,'start','Credit from suppliers',days1(pd))}
  /* events along the line */
  var flag=function(key,d,y,anchor,text,from,to){var x=X(d);if(to-from>4)pen.el('over',key+'l','line',{x1:x<1.5?1:x,x2:x<1.5?1:x,y1:from,y2:to,stroke:C.ink,'stroke-width':1.5,'pointer-events':'none'});pen.el('labels',key,'text',{x:anchor==='start'?Math.max(0,x-1):Math.min(W,x+1),y:y,'text-anchor':anchor,style:'font-size:14px;font-weight:600;fill:'+C.ink},text)};
  var top=small?17:18;
  flag('e1',0,top,'start','Stock bought',top+6,y1-(small?26:0));
  var s2x=X(sd),clash=s2x-2<textW('Stock bought',14,600)+14;
  flag('e2',sd,clash?top+19:top,'start','Sold and invoiced',(clash?top+25:top+6),small?y1-26:y1);
  var e3x=X(end),soldEnd=s2x+textW('Sold and invoiced',14,600),cl3=!clash&&e3x-textW('Customer pays',14,600)<soldEnd+12;
  flag('e3',end,small?top+19:cl3?top+19:top,'end','Customer pays',small?top+25:cl3?top+25:top+6,small?y1-26:y1);
  var py=ax+44,anchor=X(pd)+textW('Supplier is paid',14,600)>W?'end':'start';
  pen.el('over','e4l','line',{x1:X(pd),x2:X(pd),y1:y2+bh,y2:py+6,stroke:C.ink,'stroke-width':1.5,'pointer-events':'none'});
  pen.el('labels','e4','text',{x:X(pd)+(anchor==='start'?6:-6),y:py+4,'text-anchor':anchor,style:'font-size:14px;font-weight:600;fill:'+C.ink},'Supplier is paid');
  /* bracket and the large figure */
  var by=ax+62,bx0=X(gx0),bx1=X(gx1);
  pen.el('over','br','path',{d:'M'+bx0.toFixed(1)+' '+(by-9)+'V'+by+'H'+bx1.toFixed(1)+'V'+(by-9),fill:'none',stroke:C.ink,'stroke-width':2});
  var big=small?58:92,numS=days1(Math.abs(a.ccc)),nw=textW(numS,big,800)+8+textW('days',small?20:28,700),mid=clamp((bx0+bx1)/2,nw/2+2,W-nw/2-2);
  var cap1=spare?'Supplier credit left over':'Cash is tied up for';
  var cw1=textW(cap1,18,600)/2,cmid=clamp((bx0+bx1)/2,cw1+2,W-cw1-2);
  pen.el('labels','cap','text',{x:cmid,y:by+27,'text-anchor':'middle',style:'font-size:'+(small?16:18)+'px;font-weight:600;fill:'+C.ink},cap1);
  var bn=pen.el('labels','big','text',{x:mid-nw/2,y:by+(small?84:112),style:'font-size:'+big+'px;font-weight:800;letter-spacing:-.02em;fill:'+(spare?C.good:'#8f4a33')},numS);
  var bw=bn.getComputedTextLength?bn.getComputedTextLength():textW(numS,big,800);
  pen.el('labels','bigu','text',{x:mid-nw/2+bw+10,y:by+(small?84:112),style:'font-size:'+(small?20:28)+'px;font-weight:700;fill:'+(spare?C.good:'#8f4a33')},'days');
  /* the money: today, or what the changes release */
  var mvd=m.moved,rel=a.rel,label=mvd?'Cash released':'Working capital today',val=mvd?(rel>=50?'+':rel<=-50?'−':'')+k(Math.abs(rel)):k(a.net),col=!mvd?C.ink:rel>=50?C.good:rel<=-50?C.bad:C.ink;
  var sub=mvd?'Working capital '+k(a.net)+', today '+k(w.net):'Receivables and stock, less payables';
  var mx0=0,ty=small?by+118:by+27;
  pen.el('labels','ml','text',{x:mx0,y:ty,style:'font-size:'+(small?16:18)+'px;font-weight:600;fill:'+C.ink},label);
  pen.el('labels','mv','text',{x:mx0,y:ty+(small?48:64),style:'font-size:'+(small?44:mvd?64:52)+'px;font-weight:800;letter-spacing:-.02em;fill:'+col},val);
  pen.el('labels','ms','text',{x:mx0,y:ty+(small?72:92),class:'axis'},sub);
 }}}}
var cycleTable=function(m){return function(){var w=m.w,c=m.c,head=['Measure','Today','With your changes'],n=function(l,a,b){return[l,a,b]};
 return{head:head,rows:[n('Days of stock',days1(w.dio),days1(m.dio)),n('Days to collect',days1(w.dso),days1(m.dso)),n('Days to pay',days1(w.dpo),days1(m.dpo)),n('Cash tied up, days',days1(w.ccc),days1(c.ccc)),n('Receivables',k(w.ar),k(c.ar)),n('Stock',k(w.stock),k(c.stock)),n('Payables',k(w.ap),k(c.ap)),n('Working capital',k(w.net),k(c.net)),n('Cash released','0.0',k(c.released))]}}};

/* labels the kit does not draw: read the marks it drew and write next to them */
function overlay(visual,key,build){var tries=0;var go=function(){var svg=visual.querySelector('svg.rk-svg');if(!svg){if(tries++<20)setTimeout(go,30);return}if(svg['_'+key])return;svg['_'+key]=true;
 var g=doc.createElementNS(NS,'g');g.setAttribute('class','wc-over');g.setAttribute('aria-hidden','true');g.style.pointerEvents='none';var pen=Pen(g),sig='';
 var run=function(){var s=build(svg,null);if(s===null)return;if(svg.lastChild!==g)svg.appendChild(g);if(s.sig===sig)return;sig=s.sig;pen.begin();s.paint(pen,g);pen.end()};
 new MutationObserver(run).observe(svg,{subtree:true,childList:true,attributes:true});run()};go()}
var totalOverlay=function(visual,totals){overlay(visual,'tot',function(svg){var line=svg.querySelector('line'),left=line?+line.getAttribute('x1'):0,miss=[];
 totals().forEach(function(v,i){if(!v||svg.querySelector('rect.tag[data-x="'+i+'"]'))return;var top=null,cx=0;[].forEach.call(svg.querySelectorAll('path.rk-mark[data-x="'+i+'"]'),function(p){var b=p.getBBox();if(top===null||b.y<top){top=b.y;cx=b.x+b.width/2}});if(top!==null)miss.push({i:i,x:cx,y:top,v:v})});
 return{sig:miss.map(function(p){return p.i+':'+p.x.toFixed(0)+','+p.y.toFixed(0)+','+p.v}).join(';'),paint:function(pen,g){miss.forEach(function(p){var s=k(p.v),w=textW(s,14,600);pen.el(g,'m'+p.i,'text',{x:Math.max(p.x,left+w/2+1),y:p.y-9,'text-anchor':'middle',class:'total'},s)})}}})};
var netOverlay=function(visual,vals,idx){overlay(visual,'net',function(svg){var line=svg.querySelector('path.rk-line');if(!line)return null;var pts=idx.map(function(i){var c=svg.querySelector('circle.rk-mark[data-x="'+i+'"]');return c?[+c.getAttribute('cx'),+c.getAttribute('cy'),i]:null}).filter(Boolean),d=line.getAttribute('d'),W=+svg.getAttribute('width');
 var grid=svg.querySelector('line'),left=grid?+grid.getAttribute('x1'):0,halo=line.previousSibling;if(!halo||!halo._halo){halo=doc.createElementNS(NS,'path');halo._halo=true;halo.setAttribute('fill','none');halo.setAttribute('stroke','#fff');halo.setAttribute('stroke-width','6');line.parentNode.insertBefore(halo,line)}if(halo.getAttribute('d')!==d)halo.setAttribute('d',d);
 return{sig:d+W,paint:function(pen,g){pts.forEach(function(p){var s=k(vals[p[2]]),w=textW(s,14,700)+10,x=clamp(p[0],left+w/2+1,W-w/2-1),y=p[1]-30;
  pen.el(g,'r'+p[2],'rect',{x:x-w/2,y:y,width:w,height:21,rx:3,fill:C.ink});pen.el(g,'t'+p[2],'text',{x:x,y:y+15,'text-anchor':'middle',style:'fill:#fff;font-weight:700;font-size:14px'},s)})}}})};
var endOverlay=function(visual,series){overlay(visual,'ends',function(svg){var pts=[],n=series[0].values.length,W=+svg.getAttribute('width');
 [0,n-1].forEach(function(i){series.forEach(function(s,j){var c=svg.querySelector('circle.rk-mark[data-x="'+i+'"][data-y="'+j+'"]');if(c)pts.push({x:+c.getAttribute('cx'),y:+c.getAttribute('cy'),i:i,j:j,text:s.values[i].toFixed(1),color:s.color})})});
 if(!pts.length)return null;
 return{sig:pts.map(function(p){return p.x.toFixed(0)+','+p.y.toFixed(1)}).join(';'),paint:function(pen,g){[0,n-1].forEach(function(i){var l=pts.filter(function(p){return p.i===i}).sort(function(a,b){return a.y-b.y});
   /* a label sits above its point, or below it where the line above is close */
   l.forEach(function(p,q){var up=p.y-10,down=p.y+20;p.ly=up;if(q&&up-l[q-1].ly<17){p.ly=down}});
   l.forEach(function(p){var w=textW(p.text,14,700)+4,x=clamp(p.x,w/2+30,W-w/2);if(i===0)x=p.x+w/2-4;
    pen.el(g,'b'+i+p.j,'rect',{x:x-w/2,y:p.ly-13,width:w,height:17,fill:'#fff',opacity:.9});pen.el(g,'l'+i+p.j,'text',{x:x,y:p.ly,'text-anchor':'middle',style:'font-weight:700;font-size:14px;fill:'+(p.color===STK?'#8a5f14':p.color===PAY?'#17705c':p.color)},p.text)})})}}})};

/* ====================================================================== working capital page */
var baseDays=function(key){return D.wc()[key]};
var slideFmt=function(key,less,more){return function(v){v=+v;return(v===0?'No change':dn(v)+' '+(v<0?less:more))+' ('+(baseDays(key)+v).toFixed(1)+')'}};
var CARD=[{key:'ar',name:'Receivables',color:REC,day:'ar'},{key:'stock',name:'Stock',color:STK,day:'stock'},{key:'ap',name:'Payables',color:PAY,day:'ap'}];
RK.page({id:'capital',name:'Working capital',clear:'Reset',
 rail:[{key:'wcAr',title:'Collect from customers',type:'range',min:-30,max:15,step:1,value:0,fmt:slideFmt('dso','earlier','later')},
  {key:'wcSt',title:'Keep stock',type:'range',min:-8,max:8,step:1,value:0,fmt:slideFmt('dio','less','more')},
  {key:'wcAp',title:'Pay suppliers',type:'range',min:-15,max:15,step:1,value:0,fmt:slideFmt('dpo','earlier','later')}],
 render:function(ctx){
  var m=WC.capital({ar:ctx.get('wcAr'),st:ctx.get('wcSt'),ap:ctx.get('wcAp')}),w=m.w,months=WC.monthly(),mons=D.MON;
  ctx.find(WC.capitalFinding(m));
  var ins=WC.capitalInsight();ctx.insight({text:ins.text,step:ins.step,why:'aging',label:'Open the receivables aging'});

  var cyc=ctx.slot('cycle','rk-cell wc-cycle'),t=WC.TARGET,atTarget=m.d.ar===t.ar&&m.d.st===t.st&&m.d.ap===t.ap;
  frame(cyc,{title:'The cash cycle',sub:'From buying stock to the customer’s payment, in days, on the figures of 31 December.',label:'The cash cycle in days',plan:cyclePlan(m),table:cycleTable(m),
   control:function(el){if(!el._b){el._b=h('button','wc-apply','Apply the target');el._b.type='button';el.appendChild(el._b);el._b.onclick=function(){var s=ctx.state,on=el._b.getAttribute('aria-pressed')==='true';s.wcAr=on?0:t.ar;s.wcSt=on?0:t.st;s.wcAp=on?0:t.ap;ctx.redraw()};el._n=h('span','wc-note');el.appendChild(el._n)}
    el._b.setAttribute('aria-pressed',atTarget);var ghost=' The dashed outline shows today.',note=atTarget?'Target applied.'+ghost+' Select again to go back.':m.moved?ghost.trim():'Collect '+dn(t.ar)+' earlier, pay suppliers '+dn(t.ap)+' later.';if(el._n.textContent!==note)el._n.textContent=note}});

  /* the three balances */
  var three=ctx.slot('three','wc-three');
  CARD.forEach(function(c){var box=ctx.slot('card-'+c.key,'wc-card',three);
   if(!box._b){box._b=true;box.style.setProperty('--c',c.color);box.innerHTML='<div class="wc-fig"></div><div class="wc-spark"></div>'}
   var now=m.c[c.key],sub='One day is worth '+k(w.day[c.day]);
   RK.figures(box.firstChild,[{label:c.name,value:k(w[c.key]),size:'m',sub:sub+(m.moved&&Math.abs(now-w[c.key])>=50?' · with your changes '+k(now):''),drill:c.key==='ar'?function(){return invDrill(AS_AT)}:c.key==='ap'?function(){return apDrill(AS_AT)}:null}]);
   RK.spark(box.lastChild,{values:months.map(function(x){return x[c.key]}),names:mons.map(function(n){return n+' 2026'}),color:c.color,h:46,label:c.name+' at month ends of 2026'})});

  var row=ctx.slot('row','rk-row rk-half'),l=ctx.slot('wm','rk-cell wc-month',row),r=ctx.slot('wd','rk-cell wc-days',row);
  var net=months.map(function(x){return x.net}),low=net.indexOf(Math.min.apply(0,net));
  var ser=[{name:'Receivables',color:'#9bb6d3',values:months.map(function(x){return x.ar})},{name:'Stock',color:'#e6c480',values:months.map(function(x){return x.stock})},{name:'Payables',color:'#8fcabb',values:months.map(function(x){return-x.ap})}];
  var mSlot=ctx.slot('monthcols','',l);
  RK.columns(mSlot,{title:'Working capital by month',sub:'Month ends of 2026, in thousands. Payables are shown below zero.',h:350,hSmall:300,catHead:'Month',cats:mons,series:ser,labels:false,
   lines:[{name:'Working capital',color:C.ink,values:net}],
   tip:function(i,j){return'<b>'+k(Math.abs(ser[j].values[i]))+'</b>'+ser[j].name+', '+mons[i]+' 2026<br>Working capital '+k(net[i])},
   drill:function(i,j){return j===0?invDrill(D.monthEnd(i)):j===2?apDrill(D.monthEnd(i)):null},
   control:function(el){netOverlay(el.parentNode,net,[0,low,11])}});
  var dser=[{name:'Days to collect',color:REC,values:months.map(function(x){return x.dso})},{name:'Days of stock',color:STK,values:months.map(function(x){return x.dio})},{name:'Days to pay',color:PAY,values:months.map(function(x){return x.dpo})},{name:'Cash tied up',color:C.clay,values:months.map(function(x){return x.ccc})}];
  var dSlot=ctx.slot('dayline','',r);
  RK.line(dSlot,{title:'Days by month',sub:'Month ends of 2026, in days.',h:350,hSmall:300,catHead:'Month',cats:mons,series:dser,labels:'none',fmt:function(x){return x.toFixed(1)},tickFmt:function(x){return String(x)},
   control:function(el){endOverlay(el.parentNode,dser)}});

  /* where the cash is */
  var od=WC.overdue(),all=sum(od.map(function(x){return x.total})),top8=od.slice(0,8),eight=sum(top8.map(function(x){return x.total})),everyList=[].concat.apply([],od.map(function(x){return x.list}));
  var wSlot=ctx.slot('where','rk-cell wc-where');
  var status=function(c){var s=D.cust(c).status;return s===1?'On hold':s===2?'In dispute':''};
  RK.ranked(wSlot,{title:'Where the cash is',sub:'The eight customers with the most past due hold '+k(eight)+' of the '+k(all)+' past due, in thousands.',head:['Customer','Past due','Share'],
   parts:[{name:'Up to 90 days late',color:C.neutral},{name:'Over 90 days late',color:C.clay}],
   rows:top8.map(function(x){return{id:x.c,name:'Customer '+x.c,sub:D.SEG[D.cust(x.c).seg],badge:status(x.c),note:D.SEG[D.cust(x.c).seg],parts:[x.under,x.over],share:RK.pct(x.total/all,0),count:x.list.length,of:all,drill:function(){return{title:'Past due, customer '+x.c,figure:x.total,rows:RK.invRows(x.list)}}}}),
   control:function(el){if(!el._b){el._b=h('button','rk-tool wc-all','<span>All past due invoices</span>');el._b.type='button';var tools=el.parentNode.querySelector('.rk-tools');tools.insertBefore(el._b,tools.firstChild)}el._b.onclick=function(){RK.drill({title:'All past due',figure:all,rows:RK.invRows(everyList)})}}});

  /* month table */
  var node=function(id,name,key,o){var v={};months.forEach(function(x,i){v['m'+i]=x[key]});var n={id:id,name:name,v:v},q;for(q in o||{})n[q]=o[q];return n};
  var days=function(x){return x.toFixed(1)};
  var drillM=function(fn){return function(key){return fn(+key.slice(1))}};
  var tSlot=ctx.slot('months','rk-cell wc-months');
  RK.matrix(tSlot,{title:'Month by month',sub:'2026 month ends. Balances in thousands, then days. Select a balance to see what is behind it. Days are rounded to one decimal.',rowHead:'Measure',nameW:170,expander:false,sortable:false,
   cols:mons.map(function(n,i){return{key:'m'+i,name:n,hi:i===11,blank:false}}),
   rows:[node('mr','Receivables','ar',{drill:drillM(function(i){return invDrill(D.monthEnd(i))})}),node('ms','Stock','stock'),node('mp','Payables','ap',{drill:drillM(function(i){return apDrill(D.monthEnd(i))})}),
    node('mw','Working capital','net',{kind:'strong',drill:drillM(function(i){var x=months[i],o=workRows(x);o.title='Working capital at '+F.date(D.monthEnd(i));return o})}),
    node('d1','Days to collect','dso',{fmt:days}),node('d2','Days of stock','dio',{fmt:days}),node('d3','Days to pay','dpo',{fmt:days}),node('d4','Cash tied up, days','ccc',{kind:'strong',fmt:days})]});
  var wrap=tSlot.querySelector('.rk-grid');if(wrap&&!tSlot._end){requestAnimationFrame(function(){if(wrap.scrollWidth>wrap.clientWidth+1){wrap.scrollLeft=wrap.scrollWidth;tSlot._end=true}})}
  ctx.ties(WC.capitalTies());
 }});
})(typeof window!=='undefined'?window:globalThis);
