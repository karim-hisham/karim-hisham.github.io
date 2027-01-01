/* Report kit: window.RK. Plain SVG and HTML, no libraries. Load order: base.js, data.js, report-kit.js, report-ar.js, report-plan.js (last).
Styles: report.css, then report-plan.css for anything of your own (scope it under .x-reports; kit classes start rk-).
Amounts are raw DATA units; the kit prints thousands with one decimal (RK.k). Every visual redraws on resize, animates
from old to new values (600 ms first view, 350 ms after; none when SITE.still) and is safe to call again on each render.

REPORTS
 RK.page({id, title?, rail:[], clear:'Clear filters', render:function(ctx){}})
   id is one of board, plan, departments, aging, movement, payables, capital, cash, close, in tab order (tabs and names already exist; unregistered ones say "In preparation").
   render(ctx) runs on first view and after every change; an error in one report is logged and does not stop the others. Build with ctx.slot, then call visuals on the slots.
 Rail items (a value is kept in RK.state[key] and shared by reports that use the same key):
   {key,title,type:'checks', options:[[value,name]]}                 ctx.get(key) is an array, [] means all
   {key,title,type:'select', options:[[v,name]] or fn(state), value:default, fix:fn(state,changedKey)}
   {key,title,type:'toggle', options:[[v,name]], value:default}
   {key,title,type:'range',  min,max,step, value:default, fmt:fn(v)}  redraws while the slider moves
 ctx.get(key)  ctx.set(key,v)  ctx.local (object kept per report, e.g. for a view toggle)  ctx.redraw()  ctx.el (body)
 RK.page also takes onClear:fn(local), called by the clear button.
 ctx.filter()  {seg,mkt,status} from this report's checks, ready for DATA.open / aging / move / pl
 ctx.pick(key,value,label)  cross-filter chip, same value again removes it;  ctx.picked(key) -> value or undefined
 ctx.slot(name, className, parentSlot)  a div that stays between renders; created in call order. Classes: 'rk-row'
   (grid; add 'rk-62' for 62/38 or 'rk-half'), 'rk-cell' (one column of a row), 'rk-top'.
 ctx.find(text or fn)  the finding sentence     (also RK.find)     ctx.asAt(day)  header date
 ctx.lead(function(el){})  fill the box at the right of the finding line (a view toggle); it wraps below when narrow
 ctx.ties([{left:'Aging total', a:number, right:'ledger balance', b:number, fmt?, expr:true (left is a sum, do not
   print a)}])  (also RK.ties) says Agrees or not
 ctx.insight({text,step,why,label})  the AI insight under the finding: text = one or two sentences on what changed and why, step = the
   suggested decision, why = fn()->drill spec or the id of a report, label = text of its button ('Show the entries'). Call it on every render;
   ctx.insight(null) hides it. All figures in the text come from the data and follow the filters.
 ctx.drill(spec) = RK.drill(spec)     RK.go(id)  open another report     RK.link(id,text)  its <a>
 RK.empty(slot, isEmpty)  swaps a slot's content for "Nothing matches these filters"

VISUALS  RK.name(slot, o). Common o: title, sub, h (drawing height), hSmall (below 520px wide), label (aria),
 table: fn -> {head:[..], rows:[[..]], foot:[[..]]} (each visual builds one itself; give table only to override),
 tools:false (no Table/Focus buttons), control:fn(el) (fill a box in the visual header, e.g. RK.toggle(el,{..})).
 focus:true is set on the copy drawn in the Focus dialog.
 series = [{name, color, values:[]}]. A legend appears with two or more series; clicking a name isolates it.
 RK.columns  {cats:[..], series (positive values stack up, negative stack down), totals:true, labels:true,
              lines:[{name,color,values,dash,step,ghost,dots}]  (same axis; ghost = pale earlier position),
              ref:{value,label}, flags:{catIndex:'Below'}, selected:catIndex|null, onCat:fn(i), tip:fn(i,s)->html,
              count:fn(i,s)->number of invoices, drill:fn(i,s)->drill spec, drillTotal:fn(i)->drill spec (totals open it)}
 RK.waterfall {steps:[{name, sub, value, total:true|false, tone:'good'|'bad'|'neutral', drill:fn()->spec}],
              floor:'auto' (axis may start above zero; broken bars and a note say so)}  turns sideways when narrow
 RK.ribbon   {cats, series, marks:[catIndex] (dates picked out), onSeries:fn(s), selected:s|null}  rank = order
              Totals are labelled at the first, highest, lowest and last two dates; the rest is in tooltip and table.
 RK.line     {cats, series [{name,color,values,dash,step,ghost}], ref, labels:'ends'|'all'|'none', zero:true, fmt}
 RK.multiples{cats, items:[{name,color,values,marks:[plan values]}], markName:'Budget', barName:'Actual', min:220}
 RK.ranked   {rows:[{id,name,sub (small second line),badge (status, takes the second line),note (tooltip),
              parts:[v,..],share:text,drill:fn()}], parts:[{name,color}],
              head:['Customer','Balance','Running share'], selected:id, onPick:fn(id)}
 RK.diverging{rows:[{name,note,value,drill}], net:{name,value}, good:1 (1: positive is favourable, -1: adverse),
              fmt, names:['Adds','Takes away']}
 RK.matrix   {rowHead, cols:[{key,name,fmt:'k'|'pct'|'n'|fn, heat:true, bar:'share'|'diverge', good:1|-1, hi:true,
              w:px, blank:false (print zeros), dash:true (dash for zero), plain:true (no red for brackets)}], rows:[node], total:node|[node], open:[ids] first time, maxH}
              node = {id,name,sub,subLead (shown before sub, hidden on phones),badge,v:{colKey:number|null},children:[node],kind:'strong'|'ratio',fmt,good,
                      drill:fn(colKey)->spec|null}. Sticky header (under the site header; the
              table scrolls in its own box, with a sticky total row, only when wider than its column) and first column, sort by column, + and -,
              Expand all / Collapse all, arrow keys move between cells, Enter opens what is behind a figure.
 RK.figures  (slot, [{label,value:text,size:'xl'|'l'|'m',tone:'late',sub,drill:fn(),mark:true}])  big numbers
 RK.capsules (slot, [{label,value:text,sub,below:true,drill}])   rounded cells; below turns clay with "Below"
 RK.spark    (el, {values, names, fmt, color, h, w})  small line, no frame
 RK.toggle   ({label, options:[[v,name]], value, onChange}) -> element; RK.toggle(slot, o) also works
 RK.drill    ({title, figure:number, rows, cols?, total?, fmt?}) side panel "Behind this figure"; total is summed
              from rows and checked against figure. RK.invRows(list from RK.openList) gives the default rows
              {no, customer, due, late, amt}.  cols = [{key,name,num:true,fmt:fn}]  unit:'bill', units:'bills' (default invoice, invoices)
CALCULATION (also works in node)
 RK.openList(day, {seg,mkt,status,c,age:'over'|'under',b:bucket}) open invoices   RK.ledger(day,f) balance rolled
 from invoices, receipts and credit notes   RK.dsoOf(day,f)   RK.sum(list,key)
 RK.k(x) thousands  RK.sk(x) with + sign  RK.pct(x)  RK.day(d) '31 Dec'  RK.date(d)  RK.longDay(d) '31 December'
 RK.SEG_COL  RK.C (colours)  RK.tip(html,x,y)  */
(function(root){
'use strict';
var D=root.DATA,F=D.F,RK=root.RK={},doc=typeof document!=='undefined'?document:null,S=root.SITE||{still:true};
var SEG_COL=['#2f5f94','#c98f2b','#2a9d84','#c8644c','#8d7fcb'];
var C={ink:'#13253f',muted:'#5a6470',grid:'#e7eaec',good:'#2f7d66',bad:'#b8523a',neutral:'#8fa3b8',clay:'#a55a3f',heat0:'#fbf1ec',heat1:'#d98a70',ghost:'#bcc5cf',band:'#f4f6f7',tag:'#eef1f3'};
RK.SEG_COL=SEG_COL;RK.C=C;

/* ================= calculation ================= */
var sum=RK.sum=function(a,k){var s=0,i;for(i=0;i<a.length;i++)s+=(k===undefined?a[i]:a[i][k])||0;return s};
var base=function(f){f=f||{};var o={};['seg','mkt','status'].forEach(function(k){if(f[k]&&f[k].length)o[k]=f[k]});return o};
var passes=function(v,f,t){if(f.seg&&f.seg.length&&f.seg.indexOf(v.seg)<0)return false;if(f.mkt&&f.mkt.length&&f.mkt.indexOf(v.mkt)<0)return false;if(f.status&&f.status.length&&f.status.indexOf(v.status)<0)return false;if(f.c!==undefined&&f.c!==null&&v.c!==f.c)return false;
 if(f.age||(f.b!==undefined&&f.b!==null)){var l=t-v.due,b=l<=0?0:l<=30?1:l<=60?2:l<=90?3:l<=180?4:5;if(f.age==='over'&&b<4)return false;if(f.age==='under'&&b>=4)return false;if(f.b!==undefined&&f.b!==null&&b!==f.b)return false}return true};
RK.passes=passes;
RK.openList=function(t,f){f=f||{};return D.open(t,base(f)).filter(function(o){return passes(o.inv,f,t)})};
/* the ledger side of a tie: everything invoiced, less receipts, less credit notes, up to day t */
RK.ledger=function(t,f){f=f||{};var inv=0,rec=0,cn=0;D.INV.forEach(function(v){if(v.date>t||!passes(v,f,t))return;inv+=v.amt;var paid=v.paid!==null&&v.paid<=t;
 if(paid)rec+=v.amt-(v.cn&&v.cnDate<v.paid?v.cn:0);if(v.cn&&v.cnDate<=t&&(v.paid===null||v.paid>v.cnDate))cn+=v.cn});return inv-rec-cn};
/* days to collect: balance against the sales of the last 90 days (same rule as DATA.dso, with a customer filter too) */
RK.dsoOf=function(t,f){f=f||{};var r=0,g={seg:f.seg,mkt:f.mkt,status:f.status,c:f.c};D.INV.forEach(function(v){if(!passes(v,g,t))return;if(v.date>t-90&&v.date<=t)r+=v.amt;if(v.cn&&v.cnDate>t-90&&v.cnDate<=t)r-=v.cn});return r>0?sum(RK.openList(t,g),'bal')/r*90:null};

/* ================= text ================= */
var MONTHS='January February March April May June July August September October November December'.split(' ');
var k=RK.k=function(x,p){return F.k(Math.abs(x)<.5?0:x,p)};
RK.sk=function(x,p){return(x>=50?'+':'')+k(x,p)};
RK.pct=function(x,p){if(x===null||x===undefined||!isFinite(x))return'';var s=(Math.abs(x)*100).toFixed(p===undefined?1:p)+'%';return x<0&&parseFloat(s)!==0?'('+s+')':s};
RK.day=F.day;RK.date=F.date;RK.longDay=function(t){var x=D.date(t);return x.d+' '+MONTHS[x.m]};
RK.WORDS=['no','one','two','three','four','five','six','seven','eight','nine','ten'];
var FMT={k:function(v){return k(v)},sk:function(v){return RK.sk(v)},pct:function(v){return RK.pct(v)},n:function(v){return F.n(Math.round(v))}};
var fmtOf=function(f){return typeof f==='function'?f:FMT[f||'k']};
var esc=function(s){return String(s===null||s===undefined?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')};
RK.esc=esc;
RK.invRows=function(list){return list.slice().sort(function(a,b){return a.due-b.due||a.no.localeCompare(b.no)}).map(function(o){return{no:o.no,customer:'Customer '+o.c,due:o.due,late:o.late,amt:o.bal}})};

/* ================= pages (registry works without a page, for tests) ================= */
var ORDER=[['board','Board page'],['plan','Plan against actual'],['departments','Departments'],['aging','Receivables aging'],['movement','Weekly movement'],['payables','Payables aging'],['capital','Working capital'],['cash','Cash, 13 weeks'],['close','Closing calendar']];
var pages=RK.pages={};
ORDER.forEach(function(x,i){pages[x[0]]={id:x[0],n:i+1,name:x[1],title:x[1],local:{},picks:{}}});
RK.state={};
RK.page=function(def){var p=def&&pages[def.id];if(!p){if(root.console)console.error('RK.page: unknown report id');return null}Object.keys(def).forEach(function(key){if(key!=='n')p[key]=def[key]});if(def.name&&!def.title)p.title=def.name;p.ready=true;
 (def.rail||[]).forEach(function(r){if(!(r.key in RK.state))RK.state[r.key]=r.type==='checks'?(r.value||[]).slice():r.value});return p};
if(typeof module!=='undefined')module.exports=RK;
if(!doc)return;

/* ================= DOM helpers ================= */
var NS='http://www.w3.org/2000/svg';
var h=RK.h=function(tag,cls,html){var e=doc.createElement(tag);if(cls)e.className=cls;if(html!==undefined)e.innerHTML=html;return e};
var at=function(e,a){for(var key in a){var v=a[key];if(v===null||v===undefined)e.removeAttribute(key);else if(e.getAttribute(key)!==String(v))e.setAttribute(key,v)}return e};
var clamp=function(x,a,b){return Math.max(a,Math.min(b,x))};
var ICON={check:'<svg class="rk-ic" aria-hidden="true" viewBox="0 0 16 16"><path d="M2.5 8.500l3.500 3.500 7.500-8" fill="none" stroke="currentColor" stroke-width="2.200"/></svg>',
 warn:'<svg class="rk-ic" aria-hidden="true" viewBox="0 0 16 16"><path d="M8 1.500 15.500 14.500H.5z" fill="currentColor"/><path d="M8 6v4M8 11.500v1.500" stroke="#fff" stroke-width="1.700"/></svg>',
 table:'<svg class="rk-ic" aria-hidden="true" viewBox="0 0 16 16"><path d="M1.500 2.500h13v11h-13zM1.500 6h13M1.500 9.800h13M6 6v7.500" fill="none" stroke="currentColor" stroke-width="1.300"/></svg>',
 focus:'<svg class="rk-ic" aria-hidden="true" viewBox="0 0 16 16"><path d="M1.700 6V1.700H6M10 1.700h4.300V6M14.300 10v4.300H10M6 14.300H1.700V10" fill="none" stroke="currentColor" stroke-width="1.500"/></svg>',
 x:'<svg class="rk-ic" aria-hidden="true" viewBox="0 0 16 16"><path d="M3.500 3.500l9 9M12.500 3.500l-9 9" stroke="currentColor" stroke-width="1.700"/></svg>'};
RK.ICON=ICON;

/* ---- tooltip: the site's look, but able to sit inside an open dialog ---- */
var tipEl;
RK.tip=function(html,x,y){if(!tipEl){tipEl=h('div','tip rk-tip');tipEl.setAttribute('role','status')}
 if(!html){tipEl.classList.remove('on');return}var dl=doc.querySelectorAll('dialog[open]'),host=dl.length?dl[dl.length-1]:doc.body;if(tipEl.parentNode!==host)host.appendChild(tipEl);
 if(tipEl._h!==html){tipEl._h=html;tipEl.innerHTML=html}var w=tipEl.offsetWidth,ht=tipEl.offsetHeight;tipEl.style.transform='translate('+Math.round(clamp(x-w/2,8,innerWidth-w-8))+'px,'+Math.round(y-ht-14<8?y+18:y-ht-14)+'px)';tipEl.classList.add('on')};
addEventListener('scroll',function(){RK.tip()},{passive:true,capture:true});

/* ---- text width in the drawing font ---- */
var mc=doc.createElement('canvas').getContext('2d'),tw={};
var textW=function(s,size,wt){var key=s+'|'+size+'|'+wt;if(tw[key]===undefined){mc.font=(wt||400)+' '+(size||14)+'px Archivo,"Helvetica Neue",Arial,sans-serif';tw[key]=mc.measureText(s).width*1.02}return tw[key]};
var wrap=function(s,maxW,size){var words=String(s).split(' '),lines=[],cur='';words.forEach(function(w){var t=cur?cur+' '+w:w;if(textW(t,size)<=maxW||!cur)cur=t;else{lines.push(cur);cur=w}});if(cur)lines.push(cur);return lines};
var lum=function(hex){var n=parseInt(hex.slice(1),16);return[16,8,0].map(function(s){var c=(n>>s&255)/255;return c<=.03928?c/12.92:Math.pow((c+.055)/1.055,2.4)}).reduce(function(a,c,i){return a+c*[.2126,.7152,.0722][i]},0)};
var onColor=function(hex){return 1.05/(lum(hex)+.05)>=4.5?'#fff':'#0b1626'};
RK.onColor=onColor;
var nice=function(lo,hi,n){if(hi<=lo)hi=lo+1000;var raw=(hi-lo)/(n||5),m=Math.pow(10,Math.floor(Math.log10(raw))),r=raw/m,step=(r<=1?1:r<=2?2:r<=2.5?2.5:r<=5?5:10)*m,a=Math.floor(lo/step+1e-9)*step,b=Math.ceil(hi/step-1e-9)*step,t=[];for(var v=a;v<=b+step/2;v+=step)t.push(Math.round(v));return{lo:a,hi:b,step:step,ticks:t}};
var tickFmt=function(v,step){return k(v,step%1000===0?0:1)};

/* ---- retained SVG: elements are kept by key so focus and hover survive a redraw ---- */
function Pen(svg){var map={},used={},layers={};
 return{layer:function(n){if(!layers[n]){layers[n]=doc.createElementNS(NS,'g');layers[n].setAttribute('class','l-'+n);svg.appendChild(layers[n])}return layers[n]},
  begin:function(){used={}},el:function(layer,key,tag,a,text){var e=map[key];if(!e){e=map[key]=doc.createElementNS(NS,tag);this.layer(layer).appendChild(e)}at(e,a||{});if(text!==undefined&&e._t!==text){e._t=text;e.textContent=text}used[key]=1;return e},
  end:function(){for(var key in map)if(!used[key]){map[key].remove();delete map[key]}}}}
var text=function(pen,layer,key,x,y,s,a){var o={x:x.toFixed(1),y:y.toFixed(1)};for(var p in a)o[p]=a[p];return pen.el(layer,key,'text',o,s)};
/* rectangle with rounded top (r>0) or rounded bottom (r<0) */
var barPath=function(x,y,w,ht,r){ht=Math.max(0,ht);var a=Math.min(Math.abs(r),ht,w/2);if(!a)return'M'+x+' '+y+'h'+w+'v'+ht+'h'+(-w)+'z';
 return r>0?'M'+x+' '+(y+ht)+'V'+(y+a)+'q0 '+(-a)+' '+a+' '+(-a)+'H'+(x+w-a)+'q'+a+' 0 '+a+' '+a+'V'+(y+ht)+'z':'M'+x+' '+y+'H'+(x+w)+'V'+(y+ht-a)+'q0 '+a+' '+(-a)+' '+a+'H'+(x+a)+'q'+(-a)+' 0 '+(-a)+' '+(-a)+'z'};

/* ---- marks: tooltip, click, hover and one tab stop with arrow keys ---- */
function mark(e,o){e._m=o;at(e,{'data-nav':o.nav===false?null:'','data-x':o.x,'data-y':o.y,role:o.click?'button':'img','aria-label':o.label,class:'rk-mark'+(o.cls?' '+o.cls:'')});return e}
function wireMarks(v,svg){var host=v.host;
 var find=function(t){while(t&&t!==host){if(t._m)return t;t=t.parentNode}return null};
 var on=null;var lift=function(e,x,y){if(on&&on!==e)on.classList.remove('on');on=e;if(!e){host.classList.remove('rk-hover');RK.tip();if(v.onHover)v.onHover(null);return}e.classList.add('on');host.classList.add('rk-hover');if(v.onHover)v.onHover(e._m);if(e._m.tip){if(x===undefined){var r=e.getBoundingClientRect();x=r.left+r.width/2;y=r.top}RK.tip(typeof e._m.tip==='function'?e._m.tip():e._m.tip,x,y)}else RK.tip()};
 host.addEventListener('pointermove',function(ev){if(ev.pointerType==='touch')return;var e=find(ev.target);if(e)lift(e,ev.clientX,ev.clientY);else if(on)lift(null)});
 host.addEventListener('pointerleave',function(){lift(null)});
 host.addEventListener('focusin',function(ev){var e=find(ev.target);if(e&&e.matches(':focus-visible'))lift(e)});
 host.addEventListener('focusout',function(){lift(null)});
 host.addEventListener('click',function(ev){var e=find(ev.target);if(e&&e._m.click){RK.tip();e._m.click(ev)}else if(e&&ev.pointerType==='touch')lift(e)});
 host.addEventListener('keydown',function(ev){var e=find(ev.target);if(!e)return;
  if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();if(e._m.click){RK.tip();e._m.click(ev)}return}
  if(ev.key==='Escape'){lift(null);return}
  var d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[ev.key];if(!d)return;ev.preventDefault();
  var all=navs(svg),x=+e.getAttribute('data-x'),y=+e.getAttribute('data-y'),best=null,score=1e9;
  all.forEach(function(n){if(n===e)return;var nx=+n.getAttribute('data-x'),ny=+n.getAttribute('data-y'),main=d[0]?(nx-x)*d[0]:(ny-y)*d[1],side=d[0]?Math.abs(ny-y):Math.abs(nx-x);if(main>0&&main*(d[0]?100:1)+side*(d[0]?1:100)<score){score=main*(d[0]?100:1)+side*(d[0]?1:100);best=n}});
  if(best){at(e,{tabindex:-1});at(best,{tabindex:0});best.focus();lift(best)}})}
function navs(svg){return[].slice.call(svg.querySelectorAll('[data-nav]'))}
function rove(svg){var all=navs(svg),has=all.some(function(e){return e.getAttribute('tabindex')==='0'});all.forEach(function(e,i){if(!e.hasAttribute('tabindex')||!has)e.setAttribute('tabindex',!has&&i===0?'0':'-1')})}

/* ================= the frame every visual sits in ================= */
var uid=0,visuals=[];
function frame(el,o,kind){var v=el._rk;
 if(!v||v.kind!==kind){el.innerHTML='';v=el._rk={el:el,kind:kind,mode:'chart',iso:null,cur:null,id:'rkv'+(++uid)};el.classList.add('rk-visual','rk-'+kind);
  v.top=h('div','rk-vhead');v.titles=h('div','rk-titles');v.tools=h('div','rk-tools');v.top.append(v.titles,v.tools);
  v.legend=h('div','rk-legend');v.host=h('div','rk-host');v.tbl=h('div','rk-tablewrap');v.tbl.hidden=true;v.tbl.tabIndex=0;v.headBox=h('div','rk-headbox');v.bar=h('div','rk-mbar');el.append(v.top,v.headBox,v.bar,v.legend,v.host,v.tbl);visuals.push(v)}
 v.o=o;
 var t='<h3 id="'+v.id+'">'+esc(o.title||'')+'</h3>'+(o.sub?'<p>'+esc(o.sub)+'</p>':'');if(v.titles._h!==t){v.titles._h=t;v.titles.innerHTML=t}
 v.titles.hidden=!o.title;
 if(o.tools!==false&&!v.btns){v.btns=true;
  if(kind!=='matrix'&&kind!=='figures'){var tb=h('button','rk-tool',ICON.table+'<span>Table</span>');tb.type='button';tb.setAttribute('aria-pressed','false');tb.onclick=function(){v.mode=v.mode==='table'?'chart':'table';tb.setAttribute('aria-pressed',v.mode==='table');v.host.hidden=v.mode==='table';v.legend.classList.toggle('off',v.mode==='table');v.tbl.hidden=v.mode!=='table';v.tbl.style.maxHeight=(o.h?Math.max(o.h,260):320)+60+'px';if(v.mode==='table')paintTable(v);else v.draw(false)};v.tools.append(tb)}
  if(!o.focus){var fb=h('button','rk-tool',ICON.focus+'<span>Focus</span>');fb.type='button';fb.setAttribute('aria-haspopup','dialog');fb.onclick=function(){openFocus(v)};v.tools.append(fb)}}
 if(o.control)o.control(v.headBox);
 return v}
function legend(v,series,extra){var list=(series||[]).length>1||extra?series:[];var html=(list||[]).map(function(s,i){return'<button type="button" class="rk-key'+(v.iso!==null&&v.iso!==i?' dim':'')+'" aria-pressed="'+(v.iso===i)+'" data-i="'+i+'"><i style="background:'+s.color+'"></i>'+esc(s.name)+'</button>'}).join('')+(extra||'');
 if(v.legend._h!==html){v.legend._h=html;var f=doc.activeElement&&v.legend.contains(doc.activeElement)?doc.activeElement.getAttribute('data-i'):null;v.legend.innerHTML=html;if(f!==null){var b=v.legend.querySelector('[data-i="'+f+'"]');if(b)b.focus()}}
 if(!v.legend._w){v.legend._w=true;v.legend.addEventListener('click',function(e){var b=e.target.closest('.rk-key');if(!b)return;var i=+b.getAttribute('data-i');v.iso=v.iso===i?null:i;v.update()})}}
function paintTable(v){var t=(v.o.table||v.table).call(v,v.o);var row=function(r,tag){return'<tr>'+r.map(function(c,i){var neg=typeof c==='string'&&c.charAt(0)==='(';return i===0&&tag==='td'?'<th scope="row">'+esc(c)+'</th>':'<'+tag+(i?' class="num'+(neg?' neg':'')+'"':'')+(tag==='th'?' scope="col"':'')+'>'+esc(c)+'</'+tag+'>'}).join('')+'</tr>'};
 v.tbl.innerHTML='<table class="rk-plain"><caption class="vh">'+esc(v.o.title||v.o.label||'Figures')+'</caption><thead>'+row(t.head,'th')+'</thead><tbody>'+t.rows.map(function(r){return row(r,'td')}).join('')+'</tbody>'+(t.foot?'<tfoot>'+t.foot.map(function(r){return row(r,'td')}).join('')+'</tfoot>':'')+'</table>';
 v.tbl.setAttribute('aria-label',(v.o.title||'Figures')+', table');v.tbl.setAttribute('role','region')}

/* ---- tween a flat object of numbers; keys that start with _ are not grown from nothing ---- */
function tween(v,to,dur,paint){cancelAnimationFrame(v.raf);var from={},key,first=!v.cur;for(key in to)from[key]=v.cur&&key in v.cur?v.cur[key]:(key.charAt(0)==='_'?to[key]:0);
 if(!dur||S.still||doc.hidden){v.cur=to;paint(to,1);return}
 var t0=performance.now();var step=function(now){var p=clamp((now-t0)/dur,0,1),e=1-Math.pow(1-p,3),c={},q;for(q in to)c[q]=from[q]+(to[q]-from[q])*e;v.cur=c;paint(c,p);if(p<1)v.raf=requestAnimationFrame(step)};paint(from,0);v.cur=from;v.raf=requestAnimationFrame(step)}

/* ---- SVG visuals share this: size, resize, first view, animation ---- */
function svgVisual(el,o,kind,impl){var v=frame(el,o,kind);
 if(!v.svg){v.svg=doc.createElementNS(NS,'svg');v.svg.setAttribute('role','group');v.svg.setAttribute('class','rk-svg');v.host.appendChild(v.svg);v.pen=Pen(v.svg);wireMarks(v,v.svg);
  var lw=0;new ResizeObserver(function(){var w=v.host.clientWidth;if(w&&w!==lw){lw=w;if(v.mode==='chart')v.draw(false)}}).observe(v.host);
  if(!o.focus&&!S.still){new IntersectionObserver(function(e,ob){if(e[e.length-1].isIntersecting&&v.host.clientWidth){ob.disconnect();v.cur=null;v.draw(true)}},{threshold:.15}).observe(v.host)}
  else v.seen=true}
 v.draw=function(anim){var w=v.host.clientWidth;if(!w||v.mode!=='chart')return;var o=v.o,ht=o.focus?o.h:(w<520&&o.hSmall)||o.h||300;
  var plan=impl.plan(v,o,w,ht);ht=plan.height||ht;at(v.svg,{width:w,height:ht,viewBox:'0 0 '+w+' '+ht,'aria-label':o.label||o.title});v.host.style.minHeight=ht+'px';
  var dur=anim?(v.cur?350:600):0;tween(v,plan.num,dur,function(c,p){v.pen.begin();plan.paint(c,p);v.pen.end();rove(v.svg)})};
 v.table=impl.table;
 v.update=function(){var names=(v.o.series||[]).map(function(s){return s.name}).join('|');if(v._names!==names){v._names=names;v.iso=null}legend(v,impl.legend?v.o.series:[],impl.extra&&impl.extra(v.o));var w=v.host.clientWidth;
  if(v.mode==='table'){v.cur=null;paintTable(v)}else if(w)v.draw(true);
  if(v.fhost&&v.fhost.isConnected)impl.again(v.fhost,focusOpts(v.o))};
 v.again=impl.again;v.update();return v}

/* ================= focus dialog ================= */
var fdlg;
function dialog(cls,label){var d=h('dialog','x-reports rk-dlg '+cls);d.setAttribute('aria-label',label);d.addEventListener('click',function(e){if(e.target===d)d.close()});d.addEventListener('close',function(){RK.tip()});doc.body.appendChild(d);return d}
function focusOpts(o){var p={};for(var key in o)p[key]=o[key];p.focus=true;p.h=Math.round(clamp(innerHeight*.62,300,660));p.hSmall=0;p.maxH=Math.round(innerHeight*.66);return p}
function openFocus(v){if(!fdlg){fdlg=dialog('rk-focus','Visual in focus')}
 RK.tip();fdlg.innerHTML='';var x=h('button','rk-x',ICON.x+'<span class="vh">Close</span>');x.type='button';x.onclick=function(){fdlg.close()};var host=h('div','rk-fhost');fdlg.append(x,host);v.fhost=host;fdlg.showModal();v.again(host,focusOpts(v.o));fdlg.onclose=function(){v.fhost=null;RK.tip()};x.focus()}

/* ================= stacked columns ================= */
var colImpl={legend:true,again:function(e,o){RK.columns(e,o)},
 extra:function(o){var s='';(o.lines||[]).forEach(function(l){s+='<span class="rk-key line'+(l.dash?' dash':'')+'"><i style="border-color:'+(l.ghost?C.ghost:l.color||C.ink)+'"></i>'+esc(l.name)+'</span>'});return s},
 table:function(o){var ser=o.series,lines=o.lines||[],head=[o.catHead||'Group'].concat(ser.map(function(s){return s.name}));if(o.totals!==false&&ser.length>1)head.push('Total');head=head.concat(lines.map(function(l){return l.name}));
  var f=fmtOf(o.fmt),rows=o.cats.map(function(c,i){var r=[c].concat(ser.map(function(s){return f(s.values[i]||0)}));if(o.totals!==false&&ser.length>1)r.push(f(sum(ser.map(function(s){return s.values[i]||0}))));return r.concat(lines.map(function(l){return f(l.values[i])}))});
  var foot=null;if(o.sumRow!==false){var r=['Total'].concat(ser.map(function(s){return f(sum(s.values))}));if(o.totals!==false&&ser.length>1)r.push(f(sum(ser.map(function(s){return sum(s.values)}))));foot=[r.concat(lines.map(function(){return''}))]}return{head:head,rows:rows,foot:foot}},
 plan:function(v,o,W,H){var ser=o.series,n=o.cats.length,lines=o.lines||[],num={},f=fmtOf(o.fmt),iso=v.iso!==null&&v.iso<ser.length?v.iso:null;
  var hi=0,lo=0,i,neg=false;for(i=0;i<n;i++){var p=0,m=0;ser.forEach(function(s,j){var x=iso===null||iso===j?s.values[i]||0:0;num['v:'+s.name+i]=x;if(x>0)p+=x;else m+=x});if(m<0)neg=true;hi=Math.max(hi,p);lo=Math.min(lo,m)}
  lines.forEach(function(l,q){l.values.forEach(function(x,i){if(x===null||x===undefined)return;num['l'+q+'_'+i]=x;hi=Math.max(hi,x);lo=Math.min(lo,x)})});
  if(o.ref){hi=Math.max(hi,o.ref.value);lo=Math.min(lo,o.ref.value)}
  var totals=o.totals!==false&&!neg;
  var sc=nice(lo,hi*1.04,W<520?4:5),ml=Math.ceil(Math.max.apply(0,sc.ticks.map(function(t){return textW(tickFmt(t,sc.step),14)})))+10,mr=4,band=(W-ml-mr)/n;
  var tagW=function(x){return textW(f(x),14,600)+10};
  var labs=o.cats.map(function(c){return wrap(c,band-6,14)}),nl=Math.min(3,Math.max.apply(0,labs.map(function(l){return l.length}))),thin=labs.some(function(l){return l.some(function(s){return textW(s,14)>band-2})})?Math.ceil(Math.max.apply(0,o.cats.map(function(c){return textW(c,14)+8}))/band):1;
  if(thin>1){labs=o.cats.map(function(c){return[c]});nl=1}
  var hasFlags=o.flags&&Object.keys(o.flags).length,mt=totals?30:12,mb=10+nl*17+(o.flags?19:0),ph=H-mt-mb;
  num._hi=sc.hi;num._lo=sc.lo;
  return{num:num,paint:function(c){var pen=v.pen,y=function(x){return mt+(c._hi-x)/((c._hi-c._lo)||1)*ph},cw=Math.max(4,Math.min(46,Math.round(band*.62))),y0=y(0);
   sc.ticks.forEach(function(t){var yy=Math.round(y(t))+.5;if(yy<mt-2||yy>mt+ph+2)return;pen.el('grid','g'+t,'line',{x1:ml,x2:W-mr,y1:yy,y2:yy,stroke:t===0&&neg?'#9aa4af':C.grid});text(pen,'grid','t'+t,ml-8,yy+5,tickFmt(t,sc.step),{'text-anchor':'end',class:'axis'})});
   o.cats.forEach(function(cat,i){var x0=ml+band*i,x=Math.round(x0+(band-cw)/2),cx=x+cw/2,off=o.selected!==null&&o.selected!==undefined&&o.selected!==i;
    if(o.flags&&o.flags[i]){pen.el('under','f'+i,'rect',{x:x0+1,y:mt,width:band-2,height:ph,fill:C.heat0});var fy=H-14;var fw=textW(o.flags[i],14,600);if(fw+16<=band)pen.el('labels','fi'+i,'path',{d:'M'+(cx-fw/2-9)+' '+(fy-10)+'l6 11h-12z',fill:C.bad});text(pen,'labels','fl'+i,cx+(fw+16<=band?5:0),fy,o.flags[i],{'text-anchor':'middle',class:'flag'})}
    if(o.onCat){var hit=pen.el('under','h'+i,'rect',{x:x0,y:0,width:band,height:mt+ph,fill:'transparent',class:'rk-hit'});hit._m={click:function(){o.onCat(i)}}}
    var up=0,dn=0,tp=-1,bt=-1;ser.forEach(function(s,j){var t=num['v:'+s.name+i];if(t>0)tp=j;else if(t<0)bt=j});
    var cnt=0;ser.forEach(function(s,j){var val=c['v:'+s.name+i]||0,real=num['v:'+s.name+i];if(!real&&Math.abs(val)<1)return;var a,b;if(val>=0){a=y(up+val);b=y(up);up+=val}else{a=y(dn);b=y(dn+val);dn+=val}var ht=b-a,gap=ht>4?2:0;
     var ry=val>=0?a:a+gap,rh=Math.max(.6,ht-gap);var e=pen.el('marks','m:'+s.name+i,'path',{d:barPath(x,+ry.toFixed(1),cw,+rh.toFixed(1),val>=0?(j===tp?3:0):(j===bt?-3:0)),fill:s.color});
     if(off)e.style.opacity=.3;else e.style.opacity='';
     if(real){var whole=sum(ser.map(function(q){return Math.abs(num['v:'+q.name+i])})),nInv=o.count?o.count(i,j):null;
      mark(e,{x:i,y:val>=0?j:-j-1,label:s.name+', '+cat+', '+f(real)+(nInv!==null?', '+nInv+(nInv===1?' invoice':' invoices'):''),
       tip:o.tip?function(){return o.tip(i,j)}:'<b>'+f(real)+'</b>'+esc(s.name)+', '+esc(cat)+'<br>'+RK.pct(Math.abs(real)/whole)+' of the column'+(nInv!==null?' · '+nInv+(nInv===1?' invoice':' invoices'):''),
       click:o.onCat?function(){o.onCat(i)}:o.drill?function(){RK.drill(o.drill(i,j))}:null,cls:off?'off':''});cnt++}
     var lab=f(val);if(o.labels!==false&&rh>=18&&textW(f(real),14,500)<=cw-2&&Math.abs(val-real)<Math.abs(real)*.08)text(pen,'labels','s:'+s.name+i,cx,ry+rh/2+5,f(real),{'text-anchor':'middle',class:'in',style:'fill:'+onColor(s.color),opacity:off?.35:1})});
    if(totals){var tot=0,rt=0;ser.forEach(function(s){tot+=c['v:'+s.name+i]||0;rt+=num['v:'+s.name+i]});var wT=tagW(rt),yy=y(tot)-24;
     if(rt&&wT<=band+2){var tg=pen.el('labels','tg'+i,'rect',{x:cx-wT/2,y:yy,width:wT,height:20,rx:3,fill:C.tag,opacity:off?.5:1});var tl=text(pen,'labels','tt'+i,cx,yy+15,f(rt),{'text-anchor':'middle',class:'total',opacity:off?.5:1});
      if(o.drillTotal){tl.style.pointerEvents='none';mark(tg,{x:i,y:99,label:f(rt)+', total for '+cat+'. Behind this figure',tip:'<b>'+f(rt)+'</b>Total, '+esc(cat)+'<br>Select to see the invoices',click:(function(i){return function(){RK.drill(o.drillTotal(i))}})(i),cls:'tag'})}}}
    if(i%thin===0)labs[i].slice(0,3).forEach(function(l,z){text(pen,'labels','x'+i+'_'+z,cx,mt+ph+20+z*17,l,{'text-anchor':'middle',class:'cat'+(o.selected===i?' sel':'')})})});
   if(!neg)pen.el('over','base','line',{x1:ml,x2:W-mr,y1:Math.round(y0)+.5,y2:Math.round(y0)+.5,stroke:'#9aa4af'});
   if(o.ref){var ry=y(o.ref.value);pen.el('over','ref','line',{x1:ml,x2:W-mr,y1:ry,y2:ry,stroke:C.clay,'stroke-width':1.5,'stroke-dasharray':'6 4'});var lb=o.ref.label+' '+f(o.ref.value),lw=textW(lb,14,600)+10;pen.el('over','refbg','rect',{x:W-mr-lw,y:ry-21,width:lw,height:18,rx:2,fill:'#fff',opacity:.92});text(pen,'over','reft',W-mr-5,ry-7,lb,{'text-anchor':'end',class:'ref'})}
   lines.forEach(function(l,q){var d='',pts=[];l.values.forEach(function(val,i){if(val===null||val===undefined)return;var cx=ml+band*i+band/2,yy=y(c['l'+q+'_'+i]);pts.push([cx,yy,i,val]);
       if(l.step)d+=(d?'L':'M')+(ml+band*i+2).toFixed(1)+' '+yy.toFixed(1)+'H'+(ml+band*(i+1)-2).toFixed(1);else d+=(d?'L':'M')+cx.toFixed(1)+' '+yy.toFixed(1)});
     var col=l.ghost?C.ghost:l.color||C.ink;pen.el(l.ghost?'ghost':'over','ln'+q,'path',{d:d,fill:'none',stroke:col,'stroke-width':l.ghost?2:2.25,'stroke-linejoin':'round','stroke-dasharray':l.dash?'5 4':null,class:'rk-line'});
     if(l.dots!==false&&!l.step)pts.forEach(function(p){var e=pen.el(l.ghost?'ghost':'over','pt'+q+'_'+p[2],'circle',{cx:p[0],cy:p[1],r:l.ghost?2.5:4,fill:l.ghost?col:'#fff',stroke:col,'stroke-width':l.ghost?0:2});
       if(!l.ghost)mark(e,{x:p[2],y:100+q,label:l.name+', '+o.cats[p[2]]+', '+f(p[3]),tip:'<b>'+f(p[3])+'</b>'+esc(l.name)+', '+esc(o.cats[p[2]])})})})}}}};
RK.columns=function(el,o){return svgVisual(el,o,'columns',colImpl)};

/* ================= waterfall ================= */
var wfImpl={again:function(e,o){RK.waterfall(e,o)},
 table:function(o){var run=0,f=fmtOf(o.fmt);return{head:['Step','Change','Balance after'],rows:o.steps.map(function(s){run=s.total?s.value:run+s.value;return[s.name+(s.sub?', '+s.sub:''),s.total?'':(s.value>=50?'+':'')+f(s.value),f(run)]})}},
 plan:function(v,o,W,H){var st=o.steps,n=st.length,f=fmtOf(o.fmt),run=0,num={},lv=[];
  st.forEach(function(s,i){var a=s.total?0:run,b=s.total?s.value:run+s.value;run=b;lv.push([a,b]);num['a'+i]=a;num['b'+i]=b});
  var vals=[].concat.apply([],lv.map(function(p,i){return st[i].total?[p[1]]:p})),mx=Math.max.apply(0,vals.concat(0)),mn=Math.min.apply(0,vals.concat(0)),floor=0;
  if(o.floor==='auto'&&mn>=0){var low=Math.min.apply(0,vals.filter(function(x){return x>0}).concat(mx));if(low>mx*.55){var step=nice(0,mx-low||mx*.1,3).step;floor=Math.max(0,Math.floor((low-(mx-low)*.9)/step)*step)}}
  var text_=function(s,i){return s.total?f(s.value):(s.value>=50?'+':'')+f(s.value)};
  var colr=function(s){return s.total?C.ink:s.tone==='good'?C.good:s.tone==='bad'?C.bad:C.neutral};
  var tipOf=function(s,i){return'<b>'+text_(s,i)+'</b>'+esc(s.name)+(s.sub?', '+esc(s.sub):'')+(s.total?'':'<br>Balance after: '+f(lv[i][1]))+(s.drill?'<br>Select to see what is behind it':'')};
  var markOf=function(e,s,i){return mark(e,{x:i,y:0,label:s.name+(s.sub?' '+s.sub:'')+', '+text_(s,i),tip:tipOf(s,i),click:s.drill?function(){RK.drill(s.drill())}:null})};
  var sideways=o.sideways||W/n<78;
  var sc=nice(floor,mx+(mx-floor)*.08,sideways?3:5);if(floor)sc.lo=Math.max(sc.lo,0);
  num._hi=sc.hi;num._lo=sc.lo;var broken=sc.lo>0;
  if(sideways){var lw=Math.min(W*.36,Math.ceil(Math.max.apply(0,st.map(function(s){return textW(s.name,14,s.total?600:400)})))+8),vw=Math.ceil(Math.max.apply(0,st.map(function(s,i){return textW(text_(s,i),14,600)})))+10,rh=st.some(function(s){return s.sub})?44:34,top=6,HH=top+n*rh+(broken?26:8);
   return{num:num,height:HH,paint:function(c){var pen=v.pen,x=function(val){return lw+(val-c._lo)/((c._hi-c._lo)||1)*(W-lw-vw)};
    st.forEach(function(s,i){var y=top+i*rh,a=s.total?c._lo:c['a'+i],b=c['b'+i],x0=x(Math.min(a,b)),x1=x(Math.max(a,b)),bh=rh>34?22:20,by=y+(rh-bh)/2;
     if(s.total)pen.el('under','bg'+i,'rect',{x:0,y:y,width:W,height:rh,fill:C.band});
     text(pen,'labels','n'+i,2,y+(s.sub?18:rh/2+5),s.name,{class:s.total?'total':'cat'});if(s.sub)text(pen,'labels','d'+i,2,y+35,s.sub,{class:'axis'});
     var e=pen.el('marks','b'+i,'rect',{x:x0.toFixed(1),y:by,width:Math.max(1.5,x1-x0).toFixed(1),height:bh,rx:2,fill:colr(s)});markOf(e,s,i);
     if(s.total&&broken){var bx=x0+12;pen.el('over','br'+i,'path',{d:'M'+(bx+4)+' '+(by-2)+'l-6 '+(bh+4)+'h5l6 '+(-bh-4)+'z',fill:C.band})}
     text(pen,'labels','v'+i,W-2,y+rh/2+5,text_(s,i),{'text-anchor':'end',class:'total'});
     if(i<n-1&&!st[i+1].total){var xx=x(c['b'+i]);pen.el('grid','c'+i,'line',{x1:xx,x2:xx,y1:by+bh,y2:by+rh,stroke:'#9aa4af','stroke-dasharray':'2 2'})}});
    if(broken)text(pen,'labels','note',lw,HH-6,'Bars start at '+f(sc.lo),{class:'axis'})}}}
  var ml=Math.ceil(Math.max.apply(0,sc.ticks.map(function(t){return textW(tickFmt(t,sc.step),14)})))+12,band=(W-ml-4)/n,mt=24,labs=st.map(function(s){return wrap(s.name,band-6,14)}),nl=Math.max.apply(0,labs.map(function(l){return l.length})),hasSub=st.some(function(s){return s.sub}),mb=10+(nl+(hasSub?1:0))*17+(broken?20:0),ph=H-mt-mb;
  return{num:num,paint:function(c){var pen=v.pen,y=function(val){return mt+(c._hi-val)/((c._hi-c._lo)||1)*ph},cw=Math.min(46,band*.55),yb=y(c._lo);
    sc.ticks.forEach(function(t){if(t<sc.lo)return;var yy=Math.round(y(t))+.5;pen.el('grid','g'+t,'line',{x1:ml,x2:W-4,y1:yy,y2:yy,stroke:C.grid});text(pen,'grid','t'+t,ml-10,yy+5,tickFmt(t,sc.step),{'text-anchor':'end',class:'axis'})});
    st.forEach(function(s,i){var cx=ml+band*i+band/2,x=Math.round(cx-cw/2),a=s.total?c._lo:c['a'+i],b=c['b'+i],top=y(Math.max(a,b)),bot=y(Math.min(a,b)),ht=Math.max(1.5,bot-top);
     var e=pen.el('marks','b'+i,'path',{d:barPath(x,+top.toFixed(1),cw,+ht.toFixed(1),s.total||s.value>=0?3:-3),fill:colr(s)});markOf(e,s,i);
     if(s.total&&broken){var by=yb-14;pen.el('over','br'+i,'path',{d:'M'+(x-3)+' '+(by+4)+'l'+(cw+6)+' -8v6l'+(-cw-6)+' 8z',fill:'#fff'})}
     var down=!s.total&&s.value<=-50;text(pen,'labels','v'+i,cx,down?bot+21:top-7,text_(s,i),{'text-anchor':'middle',class:'total'});
     if(i<n-1){var yy=Math.round(y(c['b'+i]))+.5,nx=Math.round(ml+band*(i+1)+band/2-cw/2);pen.el('over','c'+i,'line',{x1:x+cw,x2:nx,y1:yy,y2:yy,stroke:'#8b95a0','stroke-dasharray':'3 3'})}
     labs[i].forEach(function(l,z){text(pen,'labels','x'+i+'_'+z,cx,mt+ph+22+z*17,l,{'text-anchor':'middle',class:s.total?'total':'cat'})});if(s.sub)text(pen,'labels','xs'+i,cx,mt+ph+22+nl*17,s.sub,{'text-anchor':'middle',class:'axis'})});
    pen.el('over','base','line',{x1:ml,x2:W-4,y1:Math.round(yb)+.5,y2:Math.round(yb)+.5,stroke:'#9aa4af'});
    if(broken){var by=yb-14;pen.el('over','abr','path',{d:'M'+(ml-9)+' '+(by+3)+'l10 -4M'+(ml-9)+' '+(by+9)+'l10 -4',stroke:C.muted,'stroke-width':1.4,fill:'none'});text(pen,'labels','note',ml,H-4,'Axis starts at '+f(sc.lo)+', so the movements can be read',{class:'axis'})}}}}};
RK.waterfall=function(el,o){return svgVisual(el,o,'waterfall',wfImpl)};

/* ================= ribbon ================= */
var ribImpl={legend:true,again:function(e,o){RK.ribbon(e,o)},
 table:function(o){var f=fmtOf(o.fmt);return{head:['Date'].concat(o.series.map(function(s){return s.name}),['Total']),rows:o.cats.map(function(c,i){return[c].concat(o.series.map(function(s){return f(s.values[i])}),[f(sum(o.series.map(function(s){return s.values[i]})))])})}},
 plan:function(v,o,W,H){var ser=o.series,n=o.cats.length,f=fmtOf(o.fmt),num={},iso=v.iso!==null&&v.iso<ser.length?v.iso:null;
  var shown=ser.map(function(s,j){return j}).filter(function(j){return iso===null||iso===j});
  var rank=[],tot=[],mx=1,i;for(i=0;i<n;i++){var ord=shown.slice().sort(function(a,b){return ser[a].values[i]-ser[b].values[i]||b-a});var t=sum(ord.map(function(j){return ser[j].values[i]}));tot[i]=t;mx=Math.max(mx,t);rank[i]={};var live=ord.filter(function(j){return ser[j].values[i]>0});live.forEach(function(j,q){rank[i][j]=[live.length-q,live.length]});
   var cum=0,gaps=0;ord.forEach(function(j){var val=ser[j].values[i];num['y'+j+'_'+i]=cum;num['h'+j+'_'+i]=val;num['g'+j+'_'+i]=gaps;cum+=val;if(val>0)gaps++})}
  num._mx=mx;
  var right=W>=760?Math.ceil(Math.max.apply(0,ser.map(function(s){return textW(s.name+'  '+f(s.values[n-1]),14,600)})))+22:0;
  var bw=W<560?8:16,tagW=Math.max.apply(0,tot.map(function(t){return textW(f(t),14,600)})),ml=Math.max(2,Math.ceil(tagW/2+4-bw/2)),mt=30,mb=30,ph=H-mt-mb,inner=W-ml-(right?right+6:ml),step=(inner-bw)/(n-1),gap=3;
  var dEvery=Math.max(1,Math.ceil((textW('31 Dec',14)+8)/step));
  var X=function(i){return ml+step*i};
  return{num:num,paint:function(c){var pen=v.pen,sc=(ph-gap*(ser.length-1))/c._mx,base=mt+ph;
    var box=function(j,i){var bot=base-c['y'+j+'_'+i]*sc-c['g'+j+'_'+i]*gap,ht=c['h'+j+'_'+i]*sc;return[bot-ht,bot]};
    (o.marks||[]).forEach(function(i,q){pen.el('under','mk'+i,'rect',{x:X(i)-6,y:mt-4,width:bw+12,height:ph+4,fill:C.band})});
    pen.el('grid','base','line',{x1:ml,x2:ml+inner,y1:base+.5,y2:base+.5,stroke:'#9aa4af'});
    shown.forEach(function(j){var s=ser[j],sel=o.selected!==null&&o.selected!==undefined&&o.selected!==j;
     for(var i=0;i<n;i++){var a=box(j,i);
      if(i<n-1){var b=box(j,i+1),x0=X(i)+bw,x1=X(i+1),mx_=(x0+x1)/2;var d='M'+x0+' '+a[0].toFixed(1)+'C'+mx_+' '+a[0].toFixed(1)+' '+mx_+' '+b[0].toFixed(1)+' '+x1+' '+b[0].toFixed(1)+'V'+b[1].toFixed(1)+'C'+mx_+' '+b[1].toFixed(1)+' '+mx_+' '+a[1].toFixed(1)+' '+x0+' '+a[1].toFixed(1)+'z';
       if(s.values[i]>0||s.values[i+1]>0){var band=pen.el('under','r'+j+'_'+i,'path',{d:d,fill:s.color,class:'rk-band s'+j+(sel?' off':'')});(function(j,i){band._m={nav:false,s:j,click:o.onSeries?function(){o.onSeries(j)}:null,tip:function(){return tipFor(j,nearest(band))}}})(j,i)}}
      if(s.values[i]>0){var e=pen.el('marks','m'+j+'_'+i,'rect',{x:X(i),y:a[0].toFixed(1),width:bw,height:Math.max(1,a[1]-a[0]).toFixed(1),fill:s.color});(function(j,i){var rk=rank[i][j];mark(e,{x:i,y:-rank[i][j][0],label:ser[j].name+', '+o.cats[i]+', '+f(ser[j].values[i])+', rank '+rk[0]+' of '+rk[1],tip:function(){return tipFor(j,i)},click:o.onSeries?function(){o.onSeries(j)}:null,cls:'s'+j+(sel?' off':'')});e._m.s=j})(j,i)}}});
    var hiI=0,loI=0;tot.forEach(function(t,i){if(t>tot[hiI])hiI=i;if(t<tot[loI])loI=i});var placed=[];
    [n-1,0,hiI,loI,n-2].forEach(function(i){if(!tot[i]||placed.some(function(p){return p.i===i}))return;var top=mt+ph;shown.forEach(function(j){if(ser[j].values[i]>0)top=Math.min(top,box(j,i)[0])});
     var w=textW(f(tot[i]),14,600)+8,x0=clamp(X(i)+bw/2,w/2,W-w/2),y0=top-23,free=function(s){return s[0]>=w/2&&s[0]<=W-w/2&&s[1]>=0&&!placed.some(function(p){return Math.abs(p.x-s[0])<(p.w+w)/2+6&&Math.abs(p.y-s[1])<22})};
     var spot=[[x0,y0],[x0-w*.35,y0],[x0+w*.35,y0],[x0,y0-22]].filter(free)[0];if(!spot)return;placed.push({i:i,x:spot[0],y:spot[1],w:w});
     pen.el('labels','tg'+i,'rect',{x:spot[0]-w/2,y:spot[1],width:w,height:19,rx:3,fill:(o.marks||[]).indexOf(i)>-1?'#dfe4e9':C.tag});text(pen,'labels','tt'+i,spot[0],spot[1]+14,f(tot[i]),{'text-anchor':'middle',class:'total'})});
    for(var i=0;i<n;i++){var on=(o.marks||[]).indexOf(i)>-1;
     if((n-1-i)%dEvery===0){var lw=textW(o.cats[i],14,on?600:400),cx2=clamp(X(i)+bw/2,lw/2,W-lw/2);text(pen,'labels','x'+i,cx2,base+21,o.cats[i],{'text-anchor':'middle',class:'cat'+(on?' sel':'')})}}
    if(right){var lab=shown.filter(function(j){return ser[j].values[n-1]>0}).map(function(j){var a=box(j,n-1);return{j:j,y:(a[0]+a[1])/2,to:(a[0]+a[1])/2}}).sort(function(a,b){return a.y-b.y});
     for(var q=1;q<lab.length;q++)if(lab[q].y-lab[q-1].y<19)lab[q].y=lab[q-1].y+19;
     for(q=lab.length-1;q>=0;q--){var lim=q===lab.length-1?base-6:lab[q+1].y-19;if(lab[q].y>lim)lab[q].y=lim}
     lab.forEach(function(l){var s=ser[l.j],x=ml+inner+4;pen.el('over','ll'+l.j,'path',{d:'M'+(ml+inner-2)+' '+l.to.toFixed(1)+'L'+(x+3)+' '+l.y.toFixed(1)+'h6',stroke:s.color,'stroke-width':2,fill:'none'});var e=text(pen,'over','lt'+l.j,x+13,l.y+5,'',{class:'end'});var key=s.name+f(s.values[n-1]);if(e._k!==key){e._k=key;e.innerHTML=esc(s.name)+'<tspan dx="7" class="b">'+f(s.values[n-1])+'</tspan>'}})}
    function nearest(el){var r=v.svg.getBoundingClientRect(),i=Math.round((lastX-r.left-ml-bw/2)/step);return clamp(i,0,n-1)}
    function tipFor(j,i){var s=ser[j],rk=rank[i][j];return'<b>'+f(s.values[i])+'</b>'+esc(s.name)+', '+esc(o.cats[i])+'<br>'+(rk?'Rank '+rk[0]+' of '+rk[1]+' · '+RK.pct(s.values[i]/tot[i])+' of the total':'No balance')}}}}};
var lastX=0;addEventListener('pointermove',function(e){lastX=e.clientX},{passive:true,capture:true});
RK.ribbon=function(el,o){var v=svgVisual(el,o,'ribbon',ribImpl);v.onHover=function(m){var s=m?m.s:null;[].forEach.call(v.svg.querySelectorAll('.rk-mark,.rk-band'),function(e){var q=e._m?e._m.s:null;e.classList.toggle('lift',s!==null&&q===s);e.classList.toggle('sink',s!==null&&q!==s)})};return v};

/* ================= line ================= */
var lineImpl={legend:false,again:function(e,o){RK.line(e,o)},
 extra:function(o){return o.series.length>1?o.series.map(function(s){return'<span class="rk-key line'+(s.dash?' dash':'')+'"><i style="border-color:'+(s.ghost?C.ghost:s.color||C.ink)+'"></i>'+esc(s.name)+'</span>'}).join(''):''},
 table:function(o){var f=fmtOf(o.fmt);return{head:[o.catHead||'Period'].concat(o.series.map(function(s){return s.name})),rows:o.cats.map(function(c,i){return[c].concat(o.series.map(function(s){return s.values[i]===null||s.values[i]===undefined?'':f(s.values[i])}))})}},
 plan:function(v,o,W,H){var ser=o.series,n=o.cats.length,f=fmtOf(o.fmt),num={},hi=-1e15,lo=1e15;
  ser.forEach(function(s,j){s.values.forEach(function(x,i){if(x===null||x===undefined)return;num['v'+j+'_'+i]=x;hi=Math.max(hi,x);lo=Math.min(lo,x)})});if(o.ref){hi=Math.max(hi,o.ref.value);lo=Math.min(lo,o.ref.value)}
  if(o.zero!==false)lo=Math.min(lo,0);var sc=nice(lo,hi+(hi-lo)*.08,4),tf=o.tickFmt||(o.fmt?f:function(t){return tickFmt(t,sc.step)});
  var ml=Math.ceil(Math.max.apply(0,sc.ticks.map(function(t){return textW(tf(t),14)})))+12,mt=24,mb=30,ph=H-mt-mb,lab=o.labels||'ends',mr=14,band=(W-ml-mr)/n,every=Math.max(1,Math.ceil(Math.max.apply(0,o.cats.map(function(c){return textW(c,14)+6}))/band));
  num._hi=sc.hi;num._lo=sc.lo;
  return{num:num,paint:function(c,p){var pen=v.pen,y=function(x){return mt+(c._hi-x)/((c._hi-c._lo)||1)*ph},X=function(i){return ml+band*i+band/2};
    sc.ticks.forEach(function(t){var yy=Math.round(y(t))+.5;pen.el('grid','g'+t,'line',{x1:ml,x2:W-mr,y1:yy,y2:yy,stroke:C.grid});text(pen,'grid','t'+t,ml-10,yy+5,tf(t),{'text-anchor':'end',class:'axis'})});
    o.cats.forEach(function(cat,i){if((n-1-i)%every===0)text(pen,'labels','x'+i,X(i),H-8,cat,{'text-anchor':'middle',class:'cat'})});
    if(o.ref){var ry=y(o.ref.value);pen.el('over','ref','line',{x1:ml,x2:W-mr,y1:ry,y2:ry,stroke:C.clay,'stroke-width':1.5,'stroke-dasharray':'6 4'});text(pen,'over','reft',W-mr,ry-7,o.ref.label+' '+f(o.ref.value),{'text-anchor':'end',class:'ref'})}
    ser.forEach(function(s,j){var d='',pts=[];s.values.forEach(function(val,i){if(val===null||val===undefined)return;var yy=y(c['v'+j+'_'+i]);pts.push([X(i),yy,i,val]);if(s.step)d+=(d?'L':'M')+(ml+band*i+2)+' '+yy.toFixed(1)+'H'+(ml+band*(i+1)-2);else d+=(d?'L':'M')+X(i).toFixed(1)+' '+yy.toFixed(1)});
      var col=s.ghost?C.ghost:s.color||C.ink;pen.el(s.ghost?'ghost':'marks','ln'+j,'path',{d:d,fill:'none',stroke:col,'stroke-width':2.25,'stroke-linejoin':'round','stroke-dasharray':s.dash?'5 4':null});
      if(!s.ghost)pts.forEach(function(q,z){var ends=z===0||z===pts.length-1,e=pen.el('over','p'+j+'_'+q[2],'circle',{cx:q[0],cy:q[1],r:ends?4.5:3.5,fill:ends?col:'#fff',stroke:col,'stroke-width':2});
        mark(e,{x:q[2],y:j,label:s.name+', '+o.cats[q[2]]+', '+f(q[3]),tip:'<b>'+f(q[3])+'</b>'+esc(s.name)+', '+esc(o.cats[q[2]])});
        if(j===0&&(lab==='all'||(lab==='ends'&&ends)))text(pen,'labels','v'+j+'_'+q[2],clamp(q[0],ml+textW(f(q[3]),14,600)/2,W-textW(f(q[3]),14,600)/2),q[1]-12,f(q[3]),{'text-anchor':'middle',class:'total'})})})}}}};
RK.line=function(el,o){return svgVisual(el,o,'line',lineImpl)};

/* ================= sparkline ================= */
RK.spark=function(el,o){if(!el._spark){el._spark=1;el.classList.add('rk-spark');new ResizeObserver(function(){if(el.clientWidth!==el._w)draw()}).observe(el)}
 el._o=o;function draw(){var o=el._o,W=o.w||el.clientWidth||160,H=o.h||44,vals=o.values,lo=Math.min.apply(0,vals),hi=Math.max.apply(0,vals),f=fmtOf(o.fmt),n=vals.length;el._w=el.clientWidth;
  var x=function(i){return 4+i*(W-8)/Math.max(1,n-1)},y=function(v){return H-5-(v-lo)/((hi-lo)||1)*(H-10)};var pts=vals.map(function(v,i){return x(i).toFixed(1)+' '+y(v).toFixed(1)}).join('L');
  el.innerHTML='<svg width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc((o.label||'Trend')+': from '+f(vals[0])+' to '+f(vals[n-1]))+'"><path d="M'+pts+'" fill="none" stroke="'+(o.color||C.neutral)+'" stroke-width="2" stroke-linejoin="round"/><circle cx="'+x(n-1)+'" cy="'+y(vals[n-1])+'" r="3.500" fill="'+C.ink+'"/></svg>'}
 el.onpointermove=function(e){var o=el._o,r=el.getBoundingClientRect(),i=clamp(Math.round((e.clientX-r.left-4)/((r.width-8)/(o.values.length-1))),0,o.values.length-1);RK.tip('<b>'+fmtOf(o.fmt)(o.values[i])+'</b>'+esc(o.names?o.names[i]:''),e.clientX,r.top)};el.onpointerleave=function(){RK.tip()};draw();return el};

/* ================= small multiples ================= */
RK.multiples=function(el,o){var v=frame(el,o,'multiples');v.again=function(e,p){RK.multiples(e,p)};
 v.table=function(o){var f=fmtOf(o.fmt),head=['Segment','Measure'].concat(o.cats,['Total']);var rows=[];o.items.forEach(function(it){rows.push([it.name,o.barName||'Actual'].concat(it.values.map(f),[f(sum(it.values))]));if(it.marks)rows.push([it.name,o.markName||'Plan'].concat(it.marks.map(f),[f(sum(it.marks))]))});return{head:head,rows:rows}};
 var grid=v.grid||(v.grid=h('div','rk-mult'));if(!grid.parentNode)v.host.appendChild(grid);grid.style.setProperty('--min',(o.min||220)+'px');
 legend(v,[],'<span class="rk-key"><i style="background:'+C.neutral+'"></i>'+esc(o.barName||'Actual')+'</span>'+(o.items.some(function(i){return i.marks})?'<span class="rk-key line"><i style="border-color:'+C.ink+'"></i>'+esc(o.markName||'Plan')+'</span>':''));
 var mx=0;o.items.forEach(function(it){mx=Math.max(mx,Math.max.apply(0,it.values.concat(it.marks||[0])))});
 v.panels=v.panels||[];while(v.panels.length>o.items.length)v.panels.pop().box.remove();
 var draw=function(p,anim){var it=p.it,W=p.box.clientWidth,H=o.panelH||(o.focus?200:150),o_=v.o,n=o_.cats.length,f=fmtOf(o_.fmt);if(!W)return;var sc=nice(0,p.mx*1.02,3),ml=Math.ceil(textW(tickFmt(sc.hi,sc.step),14))+8,band=(W-ml)/n,mt=8,ph=H-mt-22,num={_hi:sc.hi};it.values.forEach(function(x,i){num['v'+i]=x;if(it.marks)num['m'+i]=it.marks[i]});
  at(p.svg,{width:W,height:H,viewBox:'0 0 '+W+' '+H,role:'group','aria-label':it.name});
  tween(p,num,anim?(p.cur?350:600):0,function(c){var pen=p.pen,y=function(x){return mt+ph-x/c._hi*ph};pen.begin();
   sc.ticks.forEach(function(t){var yy=Math.round(y(t))+.5;pen.el('grid','g'+t,'line',{x1:ml,x2:W,y1:yy,y2:yy,stroke:t===0?'#9aa4af':C.grid});text(pen,'grid','t'+t,ml-6,yy+5,tickFmt(t,sc.step),{'text-anchor':'end',class:'axis'})});
   o_.cats.forEach(function(cat,i){var x=ml+band*i,bw=Math.max(3,Math.min(30,band*.6)),e=pen.el('marks','b'+i,'path',{d:barPath(+(x+(band-bw)/2).toFixed(1),+y(c['v'+i]).toFixed(1),+bw.toFixed(1),+(ph+mt-y(c['v'+i])).toFixed(1),2),fill:it.color||C.neutral});
    var d=it.marks?it.values[i]-it.marks[i]:null;mark(e,{x:i,y:0,label:it.name+', '+cat+', '+f(it.values[i]),tip:'<b>'+f(it.values[i])+'</b>'+esc(it.name)+', '+esc(cat)+(it.marks?'<br>'+esc(o_.markName||'Plan')+' '+f(it.marks[i])+' · '+(d>=0?'+':'')+f(d):'')});
    if(it.marks){var yy=y(c['m'+i]);pen.el('over','k'+i,'line',{x1:x+Math.max(1,band*.1),x2:x+band-Math.max(1,band*.1),y1:yy,y2:yy,stroke:C.ink,'stroke-width':2})}
    if(band>=13)text(pen,'labels','x'+i,x+band/2,H-5,band>=textW(cat,14)+4?cat:cat.charAt(0),{'text-anchor':'middle',class:'axis'})});
   pen.end();rove(p.svg)})};
 o.items.forEach(function(it,i){var p=v.panels[i];if(!p){p=v.panels[i]={box:h('div','rk-panel')};p.title=h('h4');p.svg=doc.createElementNS(NS,'svg');p.svg.setAttribute('class','rk-svg');p.host=h('div','rk-host');p.host.appendChild(p.svg);p.box.append(p.title,p.host);grid.appendChild(p.box);p.pen=Pen(p.svg);wireMarks(p,p.svg);var lw=0;(function(p){new ResizeObserver(function(){var w=p.box.clientWidth;if(w&&w!==lw){lw=w;draw(p,false)}}).observe(p.box)})(p)}
  p.it=it;p.mx=mx;p.title.innerHTML=esc(it.name)+' <span>'+fmtOf(o.fmt)(sum(it.values))+'</span>';draw(p,true)});
 v.draw=function(anim){v.panels.forEach(function(p){draw(p,anim)})};v.update=function(){};if(v.mode==='table')paintTable(v);if(v.fhost&&v.fhost.isConnected)RK.multiples(v.fhost,focusOpts(o));return v};

/* ================= ranked bars (HTML) ================= */
RK.ranked=function(el,o){var v=frame(el,o,'ranked');v.again=function(e,p){RK.ranked(e,p)};var f=fmtOf(o.fmt);
 v.table=function(o){var multi=o.parts&&o.parts.length>1;return{head:[o.head?o.head[0]:'Name'].concat(multi?o.parts.map(function(p){return p.name}):[],[o.head?o.head[1]:'Value'],o.rows.some(function(r){return r.share})?[o.head?o.head[2]:'Share']:[]),
  rows:o.rows.map(function(r){return[r.name].concat(multi?r.parts.map(f):[],[f(sum(r.parts))],r.share?[r.share]:[])})}};
 legend(v,[],(o.parts||[]).length>1?o.parts.map(function(p){return'<span class="rk-key"><i style="background:'+p.color+'"></i>'+esc(p.name)+'</span>'}).join(''):'');
 if(!v.list){v.headRow=h('div','rk-rank rk-rankhead');v.list=h('ol','rk-ranklist');v.host.append(v.headRow,v.list);v.map={}}
 var share=o.rows.some(function(r){return r.share});el.classList.toggle('noshare',!share);
 v.headRow.innerHTML=o.head?'<span>'+esc(o.head[0])+'</span><span></span><span>'+esc(o.head[1])+'</span>'+(share?'<span>'+esc(o.head[2])+'</span>':''):'';v.headRow.setAttribute('aria-hidden','true');
 var mx=Math.max.apply(0,o.rows.map(function(r){return sum(r.parts)}).concat(1)),seen={};var any=o.selected!==undefined&&o.selected!==null;
 o.rows.forEach(function(r,idx){var li=v.map[r.id],fresh=!li;if(!li){li=v.map[r.id]=h('li','rk-rank');li.innerHTML='<button type="button" class="rk-pick"><span class="rk-name"></span><span class="rk-track">'+r.parts.map(function(){return'<i style="width:0"></i>'}).join('')+'</span></button><button type="button" class="rk-val"></button><span class="rk-share"></span>';
    li.pick=li.firstChild;li.val=li.children[1];li.share=li.children[2];
    li.pick.onclick=function(){if(li._o.onPick){RK.tip();li._o.onPick(li._r.id)}else if(li._r.drill)RK.drill(li._r.drill())};li.val.onclick=function(){if(li._r.drill){RK.tip();RK.drill(li._r.drill())}};
    var show=function(e){var r=li._r,o=li._o,box=li.pick.getBoundingClientRect(),t=sum(r.parts);RK.tip('<b>'+fmtOf(o.fmt)(t)+'</b>'+esc(r.name)+(r.note?', '+esc(r.note):'')+((o.parts||[]).length>1?'<br>'+o.parts.map(function(p,i){return esc(p.name)+': '+fmtOf(o.fmt)(r.parts[i])}).join('<br>'):'')+(r.count?'<br>'+r.count+(r.count===1?' invoice':' invoices')+(r.of?' · '+RK.pct(t/r.of)+' of the total':''):''),e&&e.clientX?e.clientX:box.left+box.width/2,box.top)};
    li.pick.onpointermove=function(e){if(e.pointerType!=='touch')show(e)};li.pick.onfocus=function(){if(li.pick.matches(':focus-visible'))show()};li.pick.onpointerleave=li.pick.onblur=function(){RK.tip()}}
  li._r=r;li._o=o;seen[r.id]=1;
  li.pick.firstChild.innerHTML=esc(r.name)+(r.badge?'<em class="rk-badge">'+esc(r.badge)+'</em>':r.sub?'<small>'+esc(r.sub)+'</small>':'');
  li.pick.setAttribute('aria-label',r.name+(r.note?', '+r.note:'')+', '+f(sum(r.parts))+(r.badge?', '+r.badge:'')+(o.onPick?'. Filter the report to this one':''));
  if(o.onPick)li.pick.setAttribute('aria-pressed',o.selected===r.id);
  li.val.textContent=f(sum(r.parts));li.val.setAttribute('aria-label',f(sum(r.parts))+', behind this figure for '+r.name);li.val.disabled=!r.drill;li.share.textContent=r.share||'';
  li.classList.toggle('off',any&&o.selected!==r.id);
  var bars=li.pick.children[1].children;var set=function(){r.parts.forEach(function(x,i){var b=bars[i];if(!b)return;b.style.width=(x/mx*100).toFixed(2)+'%';b.style.background=o.parts?o.parts[i].color:C.neutral;b.style.display=x>0?'':'none'})};
  if(v.list.children[idx]!==li)v.list.insertBefore(li,v.list.children[idx]||null);if(fresh&&!S.still){li.offsetWidth;requestAnimationFrame(set);setTimeout(set,60)}else set()});
 Object.keys(v.map).forEach(function(id){if(!seen[id]){v.map[id].remove();delete v.map[id]}});
 v.update=function(){};if(v.mode==='table')paintTable(v);if(v.fhost&&v.fhost.isConnected)RK.ranked(v.fhost,focusOpts(o));return v};

/* ================= diverging bars (HTML) ================= */
RK.diverging=function(el,o){var v=frame(el,o,'diverging');v.again=function(e,p){RK.diverging(e,p)};var f=fmtOf(o.fmt),good=o.good||1;
 v.table=function(o){return{head:[o.head||'Item','Note','Effect'],rows:o.rows.map(function(r){return[r.name,r.note||'',(r.value>=50?'+':'')+f(r.value)]}),foot:o.net?[[o.net.name,'',(o.net.value>=50?'+':'')+f(o.net.value)]]:null}};
 var names=o.names||['Favourable','Adverse'];
 legend(v,[],'<span class="rk-key"><i style="background:'+C.good+'"></i>'+esc(names[0])+'</span><span class="rk-key"><i style="background:'+C.bad+'"></i>'+esc(names[1])+'</span>');
 var all=o.rows.concat(o.net?[o.net]:[]),mx=Math.max.apply(0,all.map(function(r){return Math.abs(r.value)}).concat(1));
 if(!v.list){v.list=h('ul','rk-divlist');v.host.appendChild(v.list);v.items=[]}
 while(v.items.length>all.length)v.items.pop().remove();
 all.forEach(function(r,i){var li=v.items[i];if(!li){li=v.items[i]=h('li','rk-div');li.innerHTML='<span class="rk-dname"></span><span class="rk-dtrack"><i></i></span><button type="button" class="rk-val"></button>';v.list.appendChild(li);li.lastChild.onclick=function(){if(li._r.drill)RK.drill(li._r.drill())}}
  li._r=r;var isNet=o.net&&i===all.length-1,ok=r.value*good>=0;li.classList.toggle('net',!!isNet);
  li.firstChild.innerHTML=esc(r.name)+(r.note?'<small>'+esc(r.note)+'</small>':'');
  var bar=li.children[1].firstChild,w=(Math.abs(r.value)/mx*50).toFixed(2)+'%';bar.style.background=ok?C.good:C.bad;bar.style.left=r.value<0?'calc(50% - '+w+')':'50%';bar.style.width=w;
  var val=(r.value>=50?'+':'')+f(r.value);li.lastChild.textContent=val;li.lastChild.disabled=!r.drill;li.lastChild.setAttribute('aria-label',r.name+', '+val+', '+(ok?names[0]:names[1]))});
 v.update=function(){};if(v.mode==='table')paintTable(v);if(v.fhost&&v.fhost.isConnected)RK.diverging(v.fhost,focusOpts(o));return v};

/* ================= matrix ================= */
var mix=function(t){var a=[251,241,236],b=[217,138,112];return'rgb('+a.map(function(c,i){return Math.round(c+(b[i]-c)*t)}).join(',')+')'};
RK.matrix=function(el,o){var v=frame(el,o,'matrix');v.again=function(e,p){p.open=Object.keys(v.open).filter(function(i){return v.open[i]});RK.matrix(e,p)};
 if(!v.open){v.open={};(o.open||[]).forEach(function(i){v.open[i]=true});v.sort=null;
  v.wrap=h('div','rk-grid');v.host.appendChild(v.wrap);
  var ex=h('button','rk-tool','<span>Expand all</span>'),cl=h('button','rk-tool','<span>Collapse all</span>');ex.type=cl.type='button';
  var all=function(val){(function walk(list){list.forEach(function(n){if(n.children&&n.children.length){v.open[n.id]=val;walk(n.children)}})})(v.o.rows);paint()};
  ex.onclick=function(){all(true)};cl.onclick=function(){all(false)};if(o.expander!==false&&o.rows.some(function(n){return n.children})){v.bar.append(ex,cl)}
  v.wrap.addEventListener('click',function(e){var b=e.target.closest('[data-act]');if(!b)return;var act=b.getAttribute('data-act'),id=b.getAttribute('data-id'),key=b.getAttribute('data-key');
   if(act==='toggle'){v.open[id]=!v.open[id];paint()}
   else if(act==='sort'){var s=v.sort;v.sort=!s||s.key!==key?{key:key,dir:key==='_name'?1:-1}:s.dir===(key==='_name'?1:-1)?{key:key,dir:-s.dir}:null;paint()}
   else if(act==='drill'){var n=v.byId[id],spec=n&&n.drill&&n.drill(key);if(spec){v.last={id:id,key:key};RK.drill(spec)}}});
  v.wrap.addEventListener('focusin',function(e){var t=e.target;if(!t.hasAttribute('data-g'))return;[].forEach.call(v.wrap.querySelectorAll('[data-g][tabindex="0"]'),function(x){x.tabIndex=-1});t.tabIndex=0;v.last={id:t.getAttribute('data-id'),key:t.getAttribute('data-key')}});
  v.wrap.addEventListener('keydown',function(e){var t=e.target;if(!t.hasAttribute('data-g'))return;var tr=t.closest('tr'),trs=[].slice.call(v.wrap.querySelectorAll('tr')),ri=trs.indexOf(tr),ci=+t.getAttribute('data-c'),row=function(r){return[].slice.call(r.querySelectorAll('[data-g]'))},go=null;
   var id=t.getAttribute('data-id'),n=v.byId[id],isName=t.getAttribute('data-key')==='_name';
   if(e.key==='ArrowRight'){if(isName&&n&&n.children&&!v.open[id]){v.open[id]=true;paint();e.preventDefault();return}go=row(tr).filter(function(x){return+x.getAttribute('data-c')>ci})[0]}
   else if(e.key==='ArrowLeft'){if(isName&&n&&n.children&&v.open[id]){v.open[id]=false;paint();e.preventDefault();return}var l=row(tr).filter(function(x){return+x.getAttribute('data-c')<ci});go=l[l.length-1];if(!go&&n&&n.parent)go=v.wrap.querySelector('[data-g][data-id="'+n.parent+'"][data-key="_name"]')}
   else if(e.key==='ArrowDown'||e.key==='ArrowUp'){var d=e.key==='ArrowDown'?1:-1;for(var i=ri+d;i>=0&&i<trs.length&&!go;i+=d){var c=row(trs[i]);go=c.filter(function(x){return+x.getAttribute('data-c')===ci})[0]||c.sort(function(a,b){return Math.abs(a.getAttribute('data-c')-ci)-Math.abs(b.getAttribute('data-c')-ci)})[0]}}
   else if(e.key==='Home')go=row(tr)[0];else if(e.key==='End'){var a=row(tr);go=a[a.length-1]}else return;
   e.preventDefault();if(go){go.focus({preventScroll:true});go.scrollIntoView({block:'nearest',inline:'nearest'})}})}
 function paint(){var o=v.o,cols=o.cols,top=v.wrap.scrollTop,left=v.wrap.scrollLeft,had=v.wrap.contains(doc.activeElement)&&doc.activeElement.getAttribute?{id:doc.activeElement.getAttribute('data-id'),key:doc.activeElement.getAttribute('data-key'),act:doc.activeElement.getAttribute('data-act')}:null;
  v.byId={};var levels=[];(function walk(list,lv,par){list.forEach(function(n){n.level=lv;n.parent=par;v.byId[n.id]=n;(levels[lv]=levels[lv]||[]).push(n);if(n.children)walk(n.children,lv+1,n.id)})})(o.rows,0,null);
  var totals=[].concat(o.total||[]);totals.forEach(function(n){v.byId[n.id]=n;n.level=0});
  /* scales per level, so subtotals are shaded against subtotals */
  var heatMax=levels.map(function(l){var m=0;l.forEach(function(n){cols.forEach(function(c){if(c.heat&&n.kind!=='ratio')m=Math.max(m,n.v[c.key]||0)})});return m||1});
  var barMax={};cols.forEach(function(c){if(!c.bar)return;barMax[c.key]=levels.map(function(l){var m=0;l.forEach(function(n){if(n.kind!=='ratio')m=Math.max(m,Math.abs(n.v[c.key]||0))});return m||1})});
  var sorted=function(list){if(!v.sort)return list;var s=v.sort;return list.slice().sort(function(a,b){var x=s.key==='_name'?a.name:a.v[s.key]||0,y=s.key==='_name'?b.name:b.v[s.key]||0;return(x<y?-1:x>y?1:0)*s.dir})};
  var sortable=o.sortable!==false;
  var th=function(c,i){var s=v.sort&&v.sort.key===c.key?v.sort.dir:0;var inner=sortable?'<button type="button" data-g data-act="sort" data-key="'+c.key+'" data-c="'+i+'" tabindex="-1">'+esc(c.name)+'<i aria-hidden="true">'+(s>0?'▲':s<0?'▼':'')+'</i></button>':'<span>'+esc(c.name)+'</span>';
   return'<th scope="col" role="columnheader" class="'+(i?'num':'name')+(c.hi?' hi':'')+(c.bar?' bar-'+c.bar:'')+'"'+(s?' aria-sort="'+(s>0?'ascending':'descending')+'"':'')+(c.w?' style="width:'+c.w+'px;min-width:'+c.w+'px"':'')+'>'+inner+'</th>'};
  var rowHTML=function(n,isTotal){var open=!!v.open[n.id],kids=n.children&&n.children.length;var cls='l'+n.level+(isTotal?' total':'')+(n.kind?' '+n.kind:'')+(kids?' group':'')+(n.sub?' two':'');
   var name=kids?'<button type="button" class="rk-exp" data-g data-act="toggle" data-id="'+n.id+'" data-key="_name" data-c="0" tabindex="-1" aria-expanded="'+open+'"><b aria-hidden="true">'+(open?'−':'+')+'</b><span>'+esc(n.name)+'</span>'+(n.badge?'<em class="rk-badge">'+esc(n.badge)+'</em>':'')+'</button>'
     :'<span class="rk-leaf" data-g data-id="'+n.id+'" data-key="_name" data-c="0" tabindex="-1"><span class="rk-nm">'+esc(n.name)+'</span>'+(n.badge?'<em class="rk-badge">'+esc(n.badge)+'</em>':'')+(n.sub?'<small>'+(n.subLead?'<i>'+esc(n.subLead)+'</i>':'')+esc(n.sub)+'</small>':'')+'</span>';
   var tds=cols.map(function(c,i){var val=n.v[c.key],f=fmtOf(n.fmt||c.fmt),blank=val===null||val===undefined||(c.blank!==false&&Math.abs(val)<.0001);var s=blank?(c.dash?'–':''):f(val,c,n);
     var cl='num'+(c.hi?' hi':''),style='',bar='';if(!blank&&val<0&&!c.plain&&!c.bar)cl+=' neg';
     if(c.heat&&!blank&&!isTotal&&n.kind!=='ratio'&&val>0){var t=val/heatMax[n.level];style=' style="background:'+mix(t)+'"';cl+=' heat'}
     if(c.bar==='share'&&!blank&&!isTotal){bar='<i class="rk-share" aria-hidden="true"><i style="width:'+(Math.abs(val)/barMax[c.key][n.level]*100).toFixed(1)+'%"></i></i>';cl+=' hasbar'}
     if(c.bar==='diverge'){cl+=' hasbar';if(!blank&&n.kind!=='ratio'&&!isTotal){var g=(n.good||c.good||1),w=(Math.abs(val)/barMax[c.key][n.level]*50).toFixed(1);bar='<i class="rk-vary" aria-hidden="true"><i style="width:'+w+'%;'+(val<0?'right:50%':'left:50%')+';background:'+(val*g>=0?C.good:C.bad)+'"></i></i>'}else bar='<i class="rk-vary none" aria-hidden="true"></i>';if(!blank&&val>0)s='+'+s;
        if(!blank){var g2=(n.good||c.good||1);cl+=val*g2>=0?' fav':' adv'}}
     var can=!blank&&n.drill&&n.drill(c.key);
     var body=can?'<button type="button" class="rk-fig" data-g data-act="drill" data-id="'+n.id+'" data-key="'+c.key+'" data-c="'+(i+1)+'" tabindex="-1" aria-haspopup="dialog" aria-label="'+esc(s+', '+c.name+', '+n.name+'. Behind this figure')+'">'+s+'</button>':'<span>'+s+'</span>';
     var stop=can?'':' data-g data-id="'+n.id+'" data-key="'+c.key+'" data-c="'+(i+1)+'" tabindex="-1"';
     return'<td role="gridcell" class="'+cl+'"'+style+stop+'>'+(bar?'<div class="rk-in">'+bar+body+'</div>':body)+'</td>'}).join('');
   return'<tr role="row" class="'+cls+'"'+(!isTotal?' aria-level="'+(n.level+1)+'"'+(kids?' aria-expanded="'+open+'"':''):'')+'><th scope="row" role="rowheader" class="name">'+name+'</th>'+tds+'</tr>'};
  var body='';(function walk(list){sorted(list).forEach(function(n){body+=rowHTML(n);if(n.children&&v.open[n.id])walk(n.children)})})(o.rows);
  v.wrap.innerHTML='<table class="rk-matrix" role="treegrid" aria-label="'+esc(o.title||o.label)+'"><thead><tr role="row">'+th({key:'_name',name:o.rowHead||'',w:o.nameW},0)+cols.map(function(c,i){return th(c,i+1)}).join('')+'</tr></thead><tbody>'+body+'</tbody>'+(totals.length?'<tfoot>'+totals.map(function(n){return rowHTML(n,true)}).join('')+'</tfoot>':'')+'</table>';
  fit();v.wrap.scrollTop=top;v.wrap.scrollLeft=left;
  var pick=function(x){return x&&x.id!==null?v.wrap.querySelector('[data-g][data-id="'+x.id+'"][data-key="'+x.key+'"]'):x&&x.key?v.wrap.querySelector('[data-g][data-act="sort"][data-key="'+x.key+'"]'):null};
  var tab=pick(v.last)||v.wrap.querySelector('tbody [data-g]')||v.wrap.querySelector('[data-g]');if(tab)tab.tabIndex=0;
  if(had){var back=pick(had);if(back)back.focus({preventScroll:true})}}
 function fit(){var o=v.o,w=v.wrap,t=w.firstChild;if(!t||!w.clientWidth)return;var top=w.scrollTop,left=w.scrollLeft;w.classList.remove('scroll');w.style.maxHeight='';var box=!!o.focus||t.offsetWidth>w.clientWidth+1;w.classList.toggle('scroll',box);
  if(box){var bar=parseFloat(getComputedStyle(doc.documentElement).getPropertyValue('--bar'))||76;var room=Math.max(240,Math.min(o.maxH||640,innerHeight-bar-70));w.style.maxHeight=!o.focus&&t.offsetHeight<room*1.35?'none':room+'px';w.scrollTop=top;w.scrollLeft=left}}
 if(!v.fits){v.fits=true;var lw=0;new ResizeObserver(function(){var w=v.wrap.clientWidth;if(w&&w!==lw){lw=w;fit()}}).observe(v.wrap)}
 paint();v.paint=paint;v.update=function(){};
 if(v.fhost&&v.fhost.isConnected){var p=focusOpts(o);p.open=Object.keys(v.open).filter(function(i){return v.open[i]});RK.matrix(v.fhost,p)}return v};

/* ================= figures and capsules ================= */
function figs(el,list,cls){if(el._n!==list.length||!el.classList.contains(cls)){el.innerHTML='';el.classList.add(cls);el._n=list.length;list.forEach(function(){el.appendChild(h('div','rk-figure'))})}
 list.forEach(function(x,i){var d=el.children[i];d.className='rk-figure'+(x.size?' '+x.size:'')+(x.tone?' '+x.tone:'')+(x.below?' below':'')+(x.mark?' mark':'');
  var html='<span class="rk-flabel">'+esc(x.label)+(x.below?' <span class="rk-flag">'+ICON.warn+'Below</span>':'')+'</span>'+(x.drill?'<button type="button" class="rk-big" aria-haspopup="dialog" aria-label="'+esc(x.label+' '+x.value+'. Behind this figure')+'">'+esc(x.value)+'</button>':'<span class="rk-big">'+esc(x.value)+'</span>')+(x.sub?'<span class="rk-fsub">'+esc(x.sub)+'</span>':'');
  if(d._h!==html){var f=d.contains(doc.activeElement);d._h=html;d.innerHTML=html;if(f){var b=d.querySelector('button');if(b)b.focus({preventScroll:true})}}
  var btn=d.querySelector('button');if(btn)btn.onclick=function(){RK.drill(x.drill())}});return el}
RK.figures=function(el,list){return figs(el,list,'rk-figures')};
RK.capsules=function(el,list){return figs(el,list,'rk-capsules')};

/* ================= inline toggle ================= */
RK.toggle=function(a,b){var el=a instanceof Element?a:null,o=el?b:a;var g=el&&el._tg;if(!g){g=h('div','rk-toggle');g.setAttribute('role','group');if(el){el._tg=g;el.appendChild(g)}}
 g.setAttribute('aria-label',o.label||'Show');var key=o.options.map(function(x){return x[0]+':'+x[1]}).join('|');
 if(g._k!==key){g._k=key;g.innerHTML='';o.options.forEach(function(x){var btn=h('button','',esc(x[1]));btn.type='button';btn._v=x[0];btn.onclick=function(){g._o.onChange(x[0])};g.appendChild(btn)})}
 g._o=o;[].forEach.call(g.children,function(btn){btn.setAttribute('aria-pressed',btn._v===o.value)});return g};

/* ================= drill panel ================= */
var ddlg;
RK.drill=function(spec){if(!spec)return;if(!ddlg)ddlg=dialog('rk-drill','Behind this figure');
 var fmt=fmtOf(spec.fmt),cols=spec.cols||[{key:'no',name:'Number'},{key:'customer',name:'Customer'},{key:'due',name:'Due',fmt:function(t){return F.date(t)}},{key:'late',name:'Days late',num:true,fmt:function(x){return x>0?F.n(x):'–'}},{key:'amt',name:'Amount',num:true,fmt:fmt}];
 var rows=spec.rows,key=spec.sumKey||'amt',total=spec.total!==undefined?spec.total:sum(rows,key),figure=spec.figure===undefined?total:spec.figure,agree=Math.abs(total-figure)<.5;
 ddlg.innerHTML='<header><h2>Behind this figure</h2><button type="button" class="rk-x">'+ICON.x+'<span class="vh">Close</span></button></header>'
  +'<p class="rk-dfig">'+esc(fmt(figure))+'</p><p class="rk-dwhat">'+esc(spec.title||'')+'</p><p class="rk-dcount">'+rows.length+' '+(rows.length===1?(spec.unit||'invoice'):(spec.units||'invoices'))+', in thousands</p>'
  +'<div class="rk-dscroll" tabindex="0" role="region" aria-label="The list behind the figure"><table><thead><tr>'+cols.map(function(c){return'<th scope="col"'+(c.num?' class="num"':'')+'>'+esc(c.name)+'</th>'}).join('')+'</tr></thead><tbody>'
  +rows.map(function(r){return'<tr>'+cols.map(function(c){var s=c.fmt?c.fmt(r[c.key],r):r[c.key];return'<td class="'+(c.num?'num':'')+(c.num&&r[c.key]<0?' neg':'')+' k-'+c.key+'">'+esc(s)+'</td>'}).join('')+'</tr>'}).join('')+'</tbody></table></div>'
  +'<footer><p class="rk-dtotal"><span>Total</span><b>'+esc(fmt(total))+'</b></p><p class="rk-agree'+(agree?'':' no')+'">'+(agree?ICON.check+'Agrees with the report':ICON.warn+'Does not agree with the report: difference '+esc(fmt(total-figure)))+'</p></footer>';
 RK.tip();var x=ddlg.querySelector('.rk-x');x.onclick=function(){ddlg.close()};if(!ddlg.open)ddlg.showModal();x.focus();ddlg.querySelector('.rk-dscroll').scrollTop=0};

/* ================= page shell: tabs, header, rail, finding, ties ================= */
var canvas,tabs,cur=null,els={};
var AIM=RK.AIM='<svg class="aim" viewBox="0 0 24 12" aria-hidden="true"><path d="M1 2c4.500 0 6 8 11 8s6.500-8 11-8M1 10c4.500 0 6-8 11-8s6.500 8 11 8"/></svg>';
var tabRow=function(){return doc.querySelector('.rk-tabs')};
/* the visitor's own brand on top of every report (brand.js) */
function brandLine(){var B=root.BRAND;if(!B)return;var e=h('div','rk-brand');canvas.insertBefore(e,canvas.firstChild);B.on(function(b){var name=b.name||'Your company',set=!!(b.name||b.color||b.logo);e.innerHTML=(b.logo?'<img alt="" src="'+esc(b.logo)+'">':'<i aria-hidden="true">'+esc(name.charAt(0).toUpperCase())+'</i>')+'<b>'+esc(name)+'</b><span>Management reports, December 2026</span><a href="index.html#brand">'+(set?'Change the brand':'Try it in your brand')+'</a>'})}
RK.link=function(id,label){return'<a href="#'+id+'">'+esc(label)+'</a>'};
var HASH={dept:'departments',ap:'payables',wc:'capital',calendar:'close',r1:'board',r2:'aging',r3:'movement',r4:'plan',r5:'cash',r6:'close','r-pl':'plan','r-cash':'cash','r-st':'close','r-bs':'close'};
var fromHash=function(){var x=location.hash.slice(1);x=HASH[x]||x;return pages[x]?x:null};

function buildPage(p){if(p.dom)return p.dom;var panel=doc.getElementById('rp-'+p.id);panel.innerHTML='';
 var d={panel:panel};d.head=h('header','rk-head');d.head.innerHTML='<h2>'+esc(p.title)+'</h2><p class="rk-asat"></p>';d.asat=d.head.lastChild;
 panel.appendChild(d.head);
 if(!p.ready){panel.appendChild(h('p','rk-waiting','In preparation'));d.head.lastChild.textContent='As at '+F.date(D.AS_AT);return p.dom=d}
 d.find=h('p','rk-finding');d.find.setAttribute('aria-live','polite');d.lead=h('div','rk-lead');d.leadBox=h('div','rk-leadbox');d.lead.append(d.find,d.leadBox);d.ins=h('section','rk-insight');d.ins.setAttribute('aria-label','AI insight');d.ins.hidden=true;d.chips=h('div','rk-chips');d.openf=h('button','rk-openf','Filters');d.openf.type='button';d.openf.setAttribute('aria-haspopup','dialog');
 var cols=h('div','rk-cols'),main=h('div','rk-main');d.body=h('div','rk-body');d.side=h('div','rk-side');d.rail=h('aside','rk-rail');d.rail.setAttribute('aria-label','Filters for '+p.title);
 d.ties=h('div','rk-ties');d.ties.setAttribute('role','group');d.ties.setAttribute('aria-label','Tie-out');
 main.append(d.lead,d.ins,d.chips,d.body);d.side.appendChild(d.rail);cols.append(main,d.side);panel.append(d.openf,cols,d.ties);
 d.slots={};p.dom=d;buildRail(p,d);
 d.openf.onclick=function(){openSheet(p)};return d}

function buildRail(p,d){d.controls={};(p.rail||[]).forEach(function(r){var g=h('div','rk-slicer rk-s-'+r.type);var hid=p.id+'-'+r.key;g.innerHTML='<h3 id="'+hid+'">'+esc(r.title)+'</h3>';var box=h('div','rk-ctl');g.appendChild(box);d.rail.appendChild(g);var c=d.controls[r.key]={r:r};
  if(r.type==='checks'){box.setAttribute('role','group');box.setAttribute('aria-labelledby',hid);r.options.forEach(function(op){var l=h('label','rk-check');var i=h('input');i.type='checkbox';i.value=op[0];i.onchange=function(){var a=RK.state[r.key].filter(function(x){return x!==op[0]});if(i.checked)a.push(op[0]);a.sort();RK.state[r.key]=a;render()};l.append(i,h('span','',esc(op[1])));box.appendChild(l)});
    c.sync=function(){[].forEach.call(box.querySelectorAll('input'),function(i,n){i.checked=RK.state[r.key].indexOf(r.options[n][0])>-1})}}
  else if(r.type==='select'){var s=h('select');s.setAttribute('aria-labelledby',hid);box.appendChild(s);s.onchange=function(){var ops=typeof r.options==='function'?r.options(RK.state):r.options;RK.state[r.key]=ops[s.selectedIndex][0];if(r.fix)r.fix(RK.state,r.key);render()};
    c.sync=function(){var ops=typeof r.options==='function'?r.options(RK.state):r.options;var html=ops.map(function(x){return'<option>'+esc(x[1])+'</option>'}).join('');if(s._h!==html){s._h=html;s.innerHTML=html}s.selectedIndex=ops.map(function(x){return x[0]}).indexOf(RK.state[r.key])}}
  else if(r.type==='toggle'){var tg=h('div');box.appendChild(tg);c.sync=function(){RK.toggle(tg,{label:r.title,options:r.options,value:RK.state[r.key],onChange:function(v){RK.state[r.key]=v;render()}})}}
  else if(r.type==='range'){var out=h('output'),i=h('input');i.type='range';i.min=r.min;i.max=r.max;i.step=r.step||1;i.setAttribute('aria-labelledby',hid);box.append(out,i);var raf=0;i.oninput=function(){RK.state[r.key]=+i.value;out.textContent=(r.fmt||String)(+i.value);cancelAnimationFrame(raf);raf=requestAnimationFrame(render)};
    c.sync=function(){i.value=RK.state[r.key];var s=(r.fmt||String)(RK.state[r.key]);out.textContent=s;i.setAttribute('aria-valuetext',s)}}});
 if((p.rail||[]).length){var b=h('button','rk-clear',esc(p.clear||'Clear filters'));b.type='button';b.onclick=function(){(p.rail||[]).forEach(function(r){RK.state[r.key]=r.type==='checks'?[]:r.value;if(r.fix)r.fix(RK.state,r.key)});p.picks={};if(p.onClear)p.onClear(p.local);render()};d.rail.appendChild(b)}}

var sheet;
function openSheet(p){if(!sheet){sheet=dialog('rk-sheet','Filters');sheet.addEventListener('close',function(){var d=sheet._p.dom;d.side.appendChild(d.rail);d.openf.focus()})}
 sheet._p=p;sheet.innerHTML='<header><h2>Filters</h2><button type="button" class="rk-x">'+ICON.x+'<span class="vh">Close</span></button></header>';sheet.appendChild(p.dom.rail);var done=h('button','rk-done','Show the report');done.type='button';sheet.appendChild(done);
 done.onclick=sheet.querySelector('.rk-x').onclick=function(){sheet.close()};sheet.showModal()}

function countFilters(p){var n=0;(p.rail||[]).forEach(function(r){if(r.type==='checks')n+=RK.state[r.key].length;else if(RK.state[r.key]!==r.value)n++});return n}

function context(p){var d=p.dom,seen=[];
 var ctx={id:p.id,el:d.body,local:p.local,state:RK.state,
  get:function(key){return RK.state[key]},set:function(key,v){RK.state[key]=v;render()},
  filter:function(){var f={};(p.rail||[]).forEach(function(r){if(r.type==='checks'&&['seg','mkt','status'].indexOf(r.key)>-1&&RK.state[r.key].length)f[r.key]=RK.state[r.key].slice()});return f},
  picked:function(key){return p.picks[key]?p.picks[key].v:undefined},
  pick:function(key,val,label){if(p.picks[key]&&p.picks[key].v===val||val===undefined||val===null)delete p.picks[key];else p.picks[key]={v:val,label:label};render()},
  redraw:function(){render()},
  slot:function(name,cls,parent){var e=d.slots[name];if(!e){e=d.slots[name]=h('div',cls||'');e.setAttribute('data-slot',name);(parent||d.body).appendChild(e)}return e},
  find:function(x){var s=typeof x==='function'?x():x;if(d.find.textContent!==s)d.find.textContent=s},
  asAt:function(t){d.asat.textContent='As at '+F.date(t)},
  lead:function(fn){fn(d.leadBox)},
  ties:function(list){var html=list.map(function(t){var f=fmtOf(t.fmt),ok=Math.abs(t.a-t.b)<.5;return'<div class="rk-tie'+(ok?'':' no')+'"><p><span>'+esc(t.left)+'</span>'+(t.expr?'':' <b>'+esc(f(t.a))+'</b>')+' = <span>'+esc(t.right)+'</span> <b>'+esc(f(t.b))+'</b></p><p class="rk-verdict">'+(ok?ICON.check+'Agrees':ICON.warn+'Does not agree: difference '+esc(f(t.a-t.b)))+'</p></div>'}).join('');if(d.ties._h!==html){d.ties._h=html;d.ties.innerHTML=html}},
  insight:function(o){var e=d.ins;if(!o||!o.text){e.hidden=true;return}e.hidden=false;e._why=o.why;
   var html='<div><p class="rk-ins-h">'+AIM+'AI insight<span>prepared for your review</span></p><p class="rk-ins-t">'+esc(o.text)+'</p></div><div><p class="rk-ins-h">Suggested decision</p><p class="rk-ins-t">'+esc(o.step)+'</p>'+(o.why?'<button type="button" class="rk-ins-w">'+esc(o.label||'Show the entries')+'</button>':'')+'</div>';
   if(e._h!==html){e._h=html;e.innerHTML=html;var b=e.querySelector('button');if(b)b.onclick=function(){var w=e._why;if(typeof w==='string')RK.go(w);else if(w)RK.drill(w())}}},
  drill:RK.drill};
 return ctx}
var rendering=null;
RK.find=function(x){if(rendering)rendering.find(x)};RK.ties=function(x){if(rendering)rendering.ties(x)};
RK.empty=function(slot,is){var e=slot._empty;if(is){if(!e){e=slot._empty=h('p','rk-empty','Nothing matches these filters');slot.appendChild(e)}}slot.classList.toggle('is-empty',!!is)};

function render(){var p=pages[cur];if(!p||!p.ready)return;var d=p.dom;RK.tip();
 Object.keys(d.controls).forEach(function(key){var c=d.controls[key];if(c.r.fix)c.r.fix(RK.state,null)});
 Object.keys(d.controls).forEach(function(key){d.controls[key].sync()});
 var chips=Object.keys(p.picks).map(function(key){return'<button type="button" class="rk-chip" data-k="'+key+'" aria-label="Remove filter: '+esc(p.picks[key].label)+'">'+esc(p.picks[key].label)+ICON.x+'</button>'}).join('');
 var html=chips?'<span>Filtered by</span>'+chips:'';if(d.chips._h!==html){d.chips._h=html;var had=d.chips.contains(doc.activeElement);d.chips.innerHTML=html;if(had){var first=d.chips.querySelector('button')||d.head;first.focus&&first.focus({preventScroll:true})}}
 if(!d.chips._w){d.chips._w=1;d.chips.addEventListener('click',function(e){var b=e.target.closest('.rk-chip');if(b){delete p.picks[b.getAttribute('data-k')];render()}})}
 var n=countFilters(p);d.openf.textContent=n?'Filters ('+n+')':'Filters';
 d.asat.textContent='As at '+F.date(D.AS_AT);
 try{rendering=context(p);p.render(rendering);if(d.err){d.err.remove();d.err=null}}catch(e){fail(p,e)}}
function fail(p,e){console.error(e);var d=p.dom;if(!d||d.err)return;d.err=h('p','rk-waiting rk-error','This report could not be drawn');d.err.setAttribute('role','alert');d.panel.insertBefore(d.err,d.panel.children[1]||null)}
RK.render=render;

function show(id,o){o=o||{};var p=pages[id];cur=id;
 tabs.forEach(function(t){var on=t.getAttribute('data-id')===id;t.setAttribute('aria-selected',on);t.tabIndex=on?0:-1});
 [].forEach.call(canvas.querySelectorAll('.rk-panel-page'),function(x){x.hidden=x.id!=='rp-'+id});
 try{buildPage(p);render()}catch(e){fail(p,e)}
 var row=tabRow(),t=tabs[p.n-1];if(row.scrollWidth>row.clientWidth+1){var x=t.offsetLeft-(row.clientWidth-t.offsetWidth)/2;row.scrollTo({left:x,behavior:S.still||!o.user?'auto':'smooth'})}
 if(o.hash)history.replaceState(null,'','#'+id)}
RK.go=function(id){show(id,{hash:true,user:true});var y=tabRow().getBoundingClientRect().top+scrollY-(innerWidth<=900?76:88);if(Math.abs(scrollY-y)>8)scrollTo({top:y,behavior:S.still?'auto':'smooth'});tabs[pages[id].n-1].focus({preventScroll:true})};

function boot(){canvas=doc.getElementById('rk-canvas');if(!canvas)return;tabs=[].slice.call(doc.querySelectorAll('.rk-tabs [role=tab]'));
 doc.documentElement.classList.add('rk-on');
 tabs.forEach(function(t,i){t.addEventListener('click',function(){show(t.getAttribute('data-id'),{hash:true,user:true})});
  t.addEventListener('keydown',function(e){var j=e.key==='ArrowRight'?(i+1)%tabs.length:e.key==='ArrowLeft'?(i+tabs.length-1)%tabs.length:e.key==='Home'?0:e.key==='End'?tabs.length-1:-1;if(j<0)return;e.preventDefault();show(tabs[j].getAttribute('data-id'),{hash:true,user:true});tabs[j].focus({preventScroll:true})})});
 addEventListener('hashchange',function(){var id=fromHash();if(id)RK.go(id)});
 brandLine();
 var first=fromHash();show(first||'board',{});
 if(first)setTimeout(function(){var y=tabRow().getBoundingClientRect().top+scrollY-(innerWidth<=900?76:88);scrollTo({top:y,behavior:'auto'})},60);
 var redraw=function(){visuals.forEach(function(v){try{if(v.el.isConnected&&v.draw&&v.host.clientWidth&&v.mode==='chart')v.draw(false)}catch(e){console.error(e)}})};
 if(doc.fonts&&doc.fonts.ready)doc.fonts.ready.then(function(){tw={};redraw()});
 if(S.onStill)S.onStill(function(){if(S.still)redraw()})}
if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',boot);else setTimeout(boot,0);
})(typeof window!=='undefined'?window:globalThis);
