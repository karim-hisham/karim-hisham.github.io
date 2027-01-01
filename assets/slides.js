/* Web slides. Two halves:
   1. R: the pictures, as pure functions that read the data files and return markup. The page is generated with the same
      functions (so every figure is already text in the HTML) and the browser writes them again at run time.
      env = {D, C (CLOSE), K (SKILLS), RU (RULES), M (MAPS), flow: true on a phone, and on a tablet held upright}
   2. The deck: stage scaling, navigation, movement between slides, overview, build and loops, print.
   Scenes of single slides are in assets/scenes/*.js: {R:{name:function(env)}, loops:{name:function(slide,api)}} */
(function(){
'use strict';
var R={};
var NS='http://www.w3.org/2000/svg';
var AIM='<svg class="aim" viewBox="0 0 24 12" aria-hidden="true"><path d="M1 2c4.500 0 6 8 11 8s6.500-8 11-8M1 10c4.500 0 6-8 11-8s6.500 8 11 8"/></svg>';
var SEGC=['#2f5f94','#c98f2b','#2a9d84','#c8644c','#8d7fcb'],GOOD='#2f7d66',BAD='#b8523a',NEU='#8fa3b8',INK='#13253f',ACC='var(--brand,#2f5f94)';
var r1=function(x){return Math.round(x*10)/10};
var days=function(x){return x.toFixed(1)};
var delay=function(s){return' style="--d:'+s.toFixed(2)+'s"'};
var esc=function(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;')};
var sum=function(a){return a.reduce(function(s,x){return s+x},0)};

/* ---------- 3: five workflows, one ledger, four reports, decisions ---------- */
var WF=[['Order to cash','--g2',0],['Purchase to pay','--g1',1],['Cash and treasury','--g5',2],['Record to report','--g3',3],['Plan to perform','--g4',4]];
var bars=function(v,w,h,color,gap){var m=Math.max.apply(0,v.map(Math.abs))||1,bw=(w-gap*(v.length-1))/v.length;return v.map(function(x,i){var bh=Math.max(2,Math.abs(x)/m*h);return'<rect x="'+r1(i*(bw+gap))+'" y="'+r1(h-bh)+'" width="'+r1(bw)+'" height="'+r1(bh)+'" fill="'+color+'"/>'}).join('')};
var monthly=function(D){return D.MON.map(function(_,m){return D.pl('actual',m,m).result})};
R.flowmap=function(e){var D=e.D,o='',i;
 var ys=[292,392,492,592,692],colY=[400,444,488,532,576],cardY=[306,422,538,654];
 /* lines */
 o+='<svg class="wires flows" viewBox="0 0 1600 900" aria-hidden="true">';
 for(i=0;i<5;i++)o+='<path class="dr" pathLength="1" style="--d:'+(.08*i)+'s;stroke:var('+WF[i][1]+')" d="M336 '+ys[i]+' C 480 '+ys[i]+' 500 '+colY[i]+' 624 '+colY[i]+'" data-atoms="3" data-both="1" data-c="var('+WF[i][1]+')"/>';
 for(i=0;i<4;i++){o+='<path class="dr w" pathLength="1" style="--d:'+(.55+.06*i)+'s" d="M724 '+(434+i*40)+' C 790 '+(434+i*40)+' 790 '+cardY[i]+' 858 '+cardY[i]+'" data-atoms="2" data-both="1"/>';
  o+='<path class="dr w" pathLength="1" style="--d:'+(.85+.06*i)+'s" d="M1128 '+cardY[i]+' C 1200 '+cardY[i]+' 1196 480 1254 480" data-atoms="2" data-both="1"/>'}
 o+='<path class="strand a" d="'+strand(96,1504,806,13,1)+'" data-atoms="5" data-c="#fff"/><path class="strand" d="'+strand(96,1504,806,13,-1)+'" data-atoms="5" data-back="1" data-c="#fff"/></svg>';
 /* the five workflows */
 o+='<ul class="wf">';WF.forEach(function(w,k){o+='<li class="b" style="--y:'+ys[k]+';--c:var('+w[1]+');--d:'+(.06*k)+'s">'+w[0]+'</li>'});o+='</ul>';
 /* the ledger: real invoice lines drawn as texture */
 var inv=D.INV.slice(-64),rows='';inv.forEach(function(v,k){rows+='<span>'+(k%3===0?'1200':k%3===1?'4010':'1010')+' '+(k%2?'Cr':'Dr')+' '+D.F.k(v.amt)+'</span>'});
 o+='<div class="ledger b" style="--d:.3s"><div class="tex" aria-hidden="true">'+rows+'</div><b>General ledger</b></div>';
 /* four reports */
 var a=D.aging(),w=D.wc(),dp=D.dept('actual').map(function(r){return sum(r)});
 var cards=[['Board page',bars(monthly(D),86,46,'#335e8b',3)],
  ['Cash','<polyline fill="none" stroke="#335e8b" stroke-width="3" stroke-linejoin="round" points="'+D.cash().close.map(function(v,k){return r1(k*7.1)+','+r1(46-v/2e6*46)}).join(' ')+'"/><path d="M0 '+r1(46-D.FLOOR/2e6*46)+'H86" stroke="#b8523a" stroke-width="1.5" stroke-dasharray="4 3"/>'],
  ['Working capital',[[w.dso,0,'#335e8b'],[w.dio,16,'#86631c'],[w.dpo,32,'#37725f']].map(function(q){return'<rect x="0" y="'+q[1]+'" width="'+r1(q[0]/80*86)+'" height="11" fill="'+q[2]+'"/>'}).join('')],
  ['Departments',dp.map(function(v,k){return'<rect x="0" y="'+(k*8)+'" width="'+r1(v/Math.max.apply(0,dp)*86)+'" height="5" fill="#335e8b"/>'}).join('')]];
 o+='<ul class="rc">';cards.forEach(function(c,k){o+='<li class="b" style="--y:'+cardY[k]+';--d:'+(.75+.08*k)+'s"><b>'+c[0]+'</b><svg viewBox="0 0 86 46" aria-hidden="true">'+c[1]+'</svg></li>'});o+='</ul>';
 o+='<div class="dec b" style="--d:1.15s"><b>Decisions<span class="vh">:</span></b><span>strategy, expansion, funding</span></div>';
 o+='<p class="strandlab b" style="--d:1.3s">'+AIM+'AI prepares the work, your people approve it</p>';
 return o};
function strand(x0,x1,y,amp,sg){var o='M'+x0+' '+y,w=88,x=x0,s=sg;for(;x<x1-1;x+=w){o+=' C '+r1(x+w*.36)+' '+(y-amp*1.33*s)+' '+r1(x+w*.64)+' '+(y-amp*1.33*s)+' '+r1(x+w)+' '+y;s=-s}return o}

/* ---------- 4: owed, next run, on hold ---------- */
R.apfigs=function(e){var D=e.D,a=D.apAging(),run=D.RUNS[0];
 return[['Owed to suppliers',a.total],['Next payment run',run.total],['On hold',a.hold]].map(function(x,i){return'<div class="b" style="--d:'+(.8+.1*i)+'s"><dt>'+x[0]+'</dt><dd>'+D.F.k(x[1])+'</dd></div>'}).join('')};

/* ---------- 5: month end at working day 4 ---------- */
var ST={done:['Done','<path d="M3 8.500l3.500 3.500L13 5"/>'],review:['In review','<path d="M1.500 8S4 3.500 8 3.500 14.500 8 14.500 8 12 12.500 8 12.500 1.500 8 1.500 8z"/><circle cx="8" cy="8" r="1.800"/>'],wait:['Waiting','<circle cx="8" cy="8" r="6"/><path d="M8 4.500V8l2.500 1.500"/>']};
var icon=function(k){return'<svg class="ic" viewBox="0 0 16 16" aria-hidden="true">'+ST[k][1]+'</svg>'};
R.calendar=function(e){var C=e.C,m=C.at('month',4),o='',rows=[],y=264;
 C.tracks.forEach(function(_,t){var n=1;for(var d=1;d<=6;d++)n=Math.max(n,m.steps.filter(function(s){return s.track===t&&s.day===d}).length);rows[t]={y:y,h:n*54+14,n:n};y+=n*54+14});
 var X=function(d){return 318+(d-1)*150};
 o+='<div class="today" style="--x:'+X(4)+';--h:'+(y-226)+'" aria-hidden="true"></div><ol class="days" aria-hidden="true">';
 for(var d=1;d<=6;d++)o+='<li style="--x:'+X(d)+'"'+(d===4?' class="on"':'')+'>'+(d===4?'Day 4, today':'Day '+d)+'</li>';o+='</ol>';
 C.tracks.forEach(function(name,t){var st=m.steps.filter(function(s){return s.track===t}).sort(function(a,b){return a.day-b.day}),used={};
  o+='<section class="trk" style="--y:'+rows[t].y+';--h:'+rows[t].h+'"><h3>'+name+'</h3><ul>';
  st.forEach(function(s){var k=used[s.day]||0;used[s.day]=k+1;o+='<li class="st '+s.state+' b" style="--x:'+X(s.day)+';--k:'+k+';--d:'+(.07*s.day+.03*t).toFixed(2)+'s"><b>'+s.short+'</b><span>'+icon(s.state)+'<span>'+ST[s.state][0]+'<em>, day '+s.day+'</em></span></span>'+(s.state==='done'&&s.ai?'<i title="Prepared by AI">'+AIM+'<span class="vh">prepared by AI</span></i>':'')+'</li>'});
  o+='</ul></section>'});
 return o};
R.calcount=function(e){var m=e.C.at('month',4);return[['done',m.done,'done'],['review',m.review,'in review'],['wait',m.wait,'waiting'],['ai',m.ai,'prepared by AI']].map(function(x,i){return'<li class="'+x[0]+' b" style="--d:'+(.5+.12*i)+'s"><strong>'+x[1]+'</strong><span>'+(x[0]==='ai'?AIM:icon(x[0]))+x[2]+'</span></li>'}).join('')};

/* ---------- 6: one receipt on the way up ---------- */
R.story=function(e){var D=e.D,s=D.story(),k=D.F.k;
 var it=[['Cash',k(s.cash[0]),k(s.cash[1]),'up'],['Receivables',k(s.total[0]),k(s.total[1]),'down'],['Days to collect',days(s.dso[0]),days(s.dso[1]),'down']];
 return'<p class="cap">What one receipt of '+k(s.amt)+' changes</p><dl>'+it.map(function(x){return'<div><dt>'+x[0]+'</dt><dd><span class="from">'+x[1]+'<i> to </i></span><span class="roll">'+(typeof window==='undefined'?'<b>'+x[2]+'</b>':'<span><b aria-hidden="true">'+x[1]+'</b><b>'+x[2]+'</b></span>')+'</span><svg class="dir" viewBox="0 0 16 16" aria-hidden="true"><path d="'+(x[3]==='up'?'M8 13V3M3.500 7.500 8 3l4.500 4.500':'M8 3v10M3.500 8.500 8 13l4.500-4.500')+'"/></svg></dd></div>'}).join('')+'</dl>'};

/* ---------- 7: nine reports ---------- */
var W=264,H=104;
var svg=function(b){return'<svg viewBox="0 0 '+W+' '+H+'" aria-hidden="true">'+b+'</svg>'};
var rect=function(x,y,w,h,f,extra){return'<rect x="'+r1(x)+'" y="'+r1(y)+'" width="'+r1(w)+'" height="'+r1(Math.max(0,h))+'" style="fill:'+f+'"'+(extra||'')+'/>'};
R.wall=function(e){var D=e.D,k=D.F.k,cards=[],o='';
 var pa=D.pl('actual',0,11),pb=D.pl('budget',0,11),mo=monthly(D);
 /* board page */
 var mm=Math.max.apply(0,mo.map(Math.abs)),zero=mo.some(function(v){return v<0})?H*.72:H-2,b='';mo.forEach(function(v,i){var h=Math.abs(v)/mm*(zero-8);b+=rect(i*22+2,v>=0?zero-h:zero,16,h,v>=0?ACC:BAD)});b+='<path d="M0 '+zero+'H'+W+'" stroke="#13253f" stroke-width="1"/>';
 cards.push(['Board page',k(pa.result),'result for 2026',svg(b)]);
 /* plan against actual: budget result, what moved it, actual result */
 var steps=[[pb.result,0],[pa.revenue-pb.revenue,1]];pa.cost.forEach(function(c,i){steps.push([pb.cost[i]-c,1])});steps.push([pa.result,0]);
 var run=0,top=0,low=0,seq=steps.map(function(s){var a,z;if(!s[1]){a=0;z=s[0];run=s[0]}else{a=run;z=run+s[0];run=z}top=Math.max(top,a,z);low=Math.min(low,a,z);return[a,z,s[1],s[0]]});
 var Y=function(v){return 4+(top-v)/(top-low)*(H-8)},bw=W/seq.length;b='';seq.forEach(function(s,i){b+=rect(i*bw+3,Math.min(Y(s[0]),Y(s[1])),bw-6,Math.max(2,Math.abs(Y(s[0])-Y(s[1]))),s[2]?(s[3]>=0?GOOD:BAD):(i?ACC:NEU))});
 var gap=pa.result-pb.result;cards.push(['Plan against actual',(gap<0?'▼ ':'▲ ')+k(Math.abs(gap)),(gap<0?'below':'above')+' budget',svg(b),gap<0?'bad':'good']);
 /* departments: a matrix of cost lines with bars */
 var dm=D.dept('actual'),mx=0;dm.forEach(function(r){r.forEach(function(v){mx=Math.max(mx,v/Math.max.apply(0,r))})});b='';
 dm.forEach(function(r,j){var big=Math.max.apply(0,r);r.forEach(function(v,i){b+=rect(i*53,j*17.4+1,48,13,'#eef0f3');b+=rect(i*53,j*17.4+1,48*v/big,13,ACC)})});
 cards.push(['Departments',k(sum(dm.map(sum))),'cost for 2026',svg(b)]);
 /* receivables aging by segment */
 var a=D.aging(),mb=Math.max.apply(0,a.bucket);b='';a.bucket.forEach(function(t,i){var yy=H;a.grid.forEach(function(row,s){var h=row[i]/mb*(H-6);yy-=h;b+=rect(i*44+6,yy,32,h,SEGC[s])})});
 cards.push(['Receivables aging',k(a.total),'owed',svg(b)]);
 /* weekly movement: invoiced up, collected down */
 var mv=D.WEEKS.slice(0,-1).map(function(t,i){var r=D.move(t,D.WEEKS[i+1]),s=function(q){return sum(r.map(function(x){return x[q]}))};return[s('inv'),s('rec')+s('cn')]}),mw=Math.max.apply(0,mv.map(function(x){return Math.max(x[0],x[1])}));
 b='';mv.forEach(function(x,i){var px=i*22+3;b+=rect(px,52-x[0]/mw*48,15,x[0]/mw*48,ACC);b+=rect(px,53,15,x[1]/mw*48,NEU)});b+='<path d="M0 52.500H'+W+'" stroke="#13253f"/>';
 var last=mv[mv.length-1],net=last[0]-last[1];cards.push(['Weekly movement',(net<0?'▼ ':'▲ ')+k(Math.abs(net)),'this week',svg(b),net<0?'good':'bad']);
 /* payables: aging and the next runs */
 var ap=D.apAging(),mp=Math.max.apply(0,ap.bucket);b='';ap.bucket.forEach(function(t,i){var h=Math.max(2,t/mp*(H-6));b+=rect(i*23,H-h,18,h,i?BAD:ACC)});
 var mr=Math.max.apply(0,D.RUNS.map(function(r){return r.total}));D.RUNS.forEach(function(r,i){var h=r.total/mr*(H-6);b+=rect(160+i*27,H-h,21,h,r.held?'#ead7a6':NEU)});b+='<path d="M147 4V'+H+'" stroke="#d6dbdf" stroke-width="2"/>';
 cards.push(['Payables',k(ap.total),'owed to suppliers',svg(b)]);
 /* working capital in days */
 var w=D.wc();b='';[[w.dso,'Collect',ACC],[w.dio,'Stock','#c98f2b'],[w.dpo,'Pay',NEU]].forEach(function(q,i){var y=i*36+2;b+=rect(0,y,q[0]/80*194,26,q[2]);b+='<text x="'+r1(q[0]/80*194+10)+'" y="'+(y+20)+'">'+days(q[0])+'</text>'});
 cards.push(['Working capital',days(w.ccc),'days to fund',svg(b)]);
 /* cash */
 var c=D.cash(),cy=function(v){return H-v/2e6*H};b='<path d="M0 '+cy(c.floor)+'H'+W+'" stroke="#b8523a" stroke-width="2" stroke-dasharray="7 5"/><polyline fill="none" style="stroke:'+ACC+'" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" points="'+[c.open].concat(c.close).map(function(v,i){return r1(3+i*(W-6)/13)+','+r1(cy(v))}).join(' ')+'"/><circle cx="'+r1(3+c.lowWeek*(W-6)/13)+'" cy="'+r1(cy(c.low))+'" r="6" style="fill:'+ACC+'"/>';
 cards.push(['Cash, 13 weeks',k(c.low),'lowest, week '+c.lowWeek,svg(b)]);
 /* closing calendar */
 var m=e.C.at('month',4);b='';var used={};m.steps.forEach(function(s){var key=s.track+'-'+s.day,n=used[key]||0;used[key]=n+1;var x=(s.day-1)*44+n*21;b+=rect(x,s.track*17.4+1,m.steps.filter(function(q){return q.track===s.track&&q.day===s.day}).length>1?19:40,13,s.state==='done'?ACC:s.state==='review'?'#ead7a6':'#dfe3e7')});
 cards.push(['Closing calendar',m.done+' of '+m.total,'done by day 4',svg(b)]);
 var order=[0,1,2,3,4,5,6,7,8];
 order.forEach(function(i){var x=cards[i];o+='<li class="b" style="--col:'+(i%3)+';--row:'+Math.floor(i/3)+';--d:'+(.08*(i%3)+.12*Math.floor(i/3)).toFixed(2)+'s"><h3>'+x[0]+'</h3><p><strong class="'+(x[4]||'')+'">'+x[1]+'</strong> <span>'+x[2]+'</span></p>'+x[3]+'</li>'});
 return o};

/* ---------- 8: the cash cycle in days ---------- */
R.cycle=function(e){var D=e.D,w=D.wc(),k=D.F.k,t=w.dso+w.dio,p=function(x){return(x/t*100).toFixed(2)+'%'},gap=w.ccc;
 var bar=function(cls,a,len,d,big,unit,label,amt){return'<div class="row '+cls+'"><p class="b" style="--d:'+d+'s;--l:'+p(a)+'">'+label+'</p><div class="track"><i class="gx" style="left:'+p(a)+';width:'+p(len)+';--d:'+d+'s"></i><span class="val b" style="left:'+p(a)+';width:'+p(len)+';--d:'+(d+.2)+'s"><b>'+big+'</b> '+unit+'</span></div><p class="amt b" style="--d:'+(d+.3)+'s;--l:'+p(a)+'">'+amt+'</p></div>'};
 return'<div class="axis" aria-hidden="true">'+[[0,'Stock arrives'],[w.dio,'Sale'],[w.dpo,'Supplier paid'],[t,'Customer pays']].map(function(q,i){return'<span style="left:'+p(q[0])+'" class="m'+i+'">'+q[1]+'</span><u style="left:'+p(q[0])+'" class="m'+i+'"></u>'}).join('')+'</div>'
 +bar('stock',0,w.dio,.1,days(w.dio),'days','Stock stays','Stock '+k(w.stock))
 +bar('collect',w.dio,w.dso,.3,days(w.dso),'days','Customers pay after','Customers owe '+k(w.ar))
 +bar('pay',0,w.dpo,.5,days(w.dpo),'days','Suppliers are paid after','You owe suppliers '+k(w.ap))
 +bar('gap',w.dpo,gap,.75,days(gap),'days','The gap is the cash you fund','Cash in between '+k(w.net))
 +'<p class="sumline b" style="--d:1.1s">'+days(w.dso)+' + '+days(w.dio)+' − '+days(w.dpo)+' = <b>'+days(gap)+' days</b></p>'};
R.whatif=function(e){var D=e.D,k=D.F.k,w=D.wc(11),x=D.wcCase({dso:w.dso-10,dpo:w.dpo+2});
 return'<p class="lead">Collect 10 days earlier and pay suppliers 2 days later:</p><p class="big"><strong>'+k(x.released)+'</strong><span>of cash released</span></p><div class="split" aria-hidden="true"><i class="gx" style="flex:'+x.fromAr+';--d:.9s"></i><i class="gx" style="flex:'+x.fromAp+';--d:1.1s"></i></div><dl><div><dt>From collecting sooner</dt><dd>'+k(x.fromAr)+'</dd></div><div><dt>From paying suppliers later</dt><dd>'+k(x.fromAp)+'</dd></div></dl>'};

/* ---------- 9: thirteen weeks of cash ---------- */
var WORDS=['no','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen'];
R.cashtext=function(e){var L=e.D.cash({late:14}),under=L.close.filter(function(v){return v<L.floor}).length;
 return'If customers pay 14 days late, cash falls below the minimum in '+WORDS[under]+(under===1?' week':' weeks')+'. The lowest is week '+L.lowWeek+'. Moving the supplier payments by one week keeps cash above it.'};
R.floor=function(e){return e.D.F.k(e.D.cash().floor)};
R.holdlow=function(e){return e.D.F.k(e.D.cash({late:14,hold:7}).low)};
R.cashchart=function(e){var D=e.D,k=D.F.k,fl=e.flow,P=D.cash(),L=D.cash({late:14}),M=D.cash({late:14,hold:7});
 var w=fl?350:1090,h=fl?380:610,ml=fl?50:82,mr=fl?12:26,mt=fl?16:34,mb=fl?44:58,max=2e6,fs=fl?16:20;
 var X=function(i){return r1(ml+i*(w-ml-mr)/13)},Y=function(v){return r1(mt+(max-v)/max*(h-mt-mb))};
 var line=function(c){return'M'+[c.open].concat(c.close).map(function(v,i){return X(i)+' '+Y(v)}).join('L')};
 var o='<svg class="chart" viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" role="img" aria-label="Cash at the end of each of 13 weeks. Plan lowest '+k(P.low)+'. Customers 14 days late lowest '+k(L.low)+' in week '+L.lowWeek+', below the minimum of '+k(P.floor)+'. Supplier payments moved one week, lowest '+k(M.low)+'.">';
 o+='<rect x="'+ml+'" y="'+Y(P.floor)+'" width="'+(w-ml-mr)+'" height="'+r1(Y(0)-Y(P.floor))+'" fill="#b8523a" opacity=".08"/>';
 [0,500000,1000000,1500000,2000000].forEach(function(v){o+='<path class="gl" d="M'+ml+' '+Y(v)+'H'+(w-mr)+'"/><text class="ax" x="'+(ml-8)+'" y="'+(Y(v)+fs*.35)+'" text-anchor="end">'+D.F.k(v,0)+'</text>'});
 for(var i=0;i<=13;i++)if(!fl||i===0||(i%2===1&&i>1))o+='<text class="ax" x="'+X(i)+'" y="'+(h-mb+fs+10)+'" text-anchor="middle">'+(i===0?'Now':i)+'</text>';
 o+='<text class="ax" x="'+(w-mr)+'" y="'+(h-2)+'" text-anchor="end">Week</text>';
 o+='<path class="floor" d="M'+ml+' '+Y(P.floor)+'H'+(w-mr)+'"/>'+(fl?'':'<text class="fl" x="'+(w-mr)+'" y="'+(Y(P.floor)+fs+8)+'" text-anchor="end">Minimum '+k(P.floor)+'</text>');
 o+='<path class="ln plan dr" pathLength="1" style="--d:.1s" d="'+line(P)+'"/><path class="ln late dr" pathLength="1" style="--d:.5s" d="'+line(L)+'"/><path class="ln hold fd" style="--d:1.1s" d="'+line(M)+'"/>';
 var pt=function(c,v,cls,d){return'<circle class="pt '+cls+' fd" style="--d:'+d+'s" cx="'+X(c.lowWeek)+'" cy="'+Y(v)+'" r="'+(fl?5:8)+'"/>'};
 o+=pt(L,L.low,'late',1)+pt(M,M.low,'hold',1.3)+pt(P,P.low,'plan',.8);
 if(!fl){var tx=function(cls,x,y,t,an,d){return'<text class="dl '+cls+' fd" style="--d:'+d+'s" x="'+x+'" y="'+y+'" text-anchor="'+(an||'middle')+'">'+t+'</text>'};
  o+=tx('late big',X(L.lowWeek),Y(L.low)+38,k(L.low)+' in week '+L.lowWeek,'middle',1);
  o+='<path class="lead fd" style="--d:1.3s" d="M'+(+X(M.lowWeek)+4)+' '+(+Y(M.low)-10)+'L'+(+X(M.lowWeek)+14)+' '+r1(+Y(900000)+6)+'"/>'+tx('hold',+X(M.lowWeek)+9,Y(910000),k(M.low),'start',1.3);
  o+=tx('hold',X(13),r1(+Y(M.close[11])-42),'Supplier payments','end',1.4)+tx('hold',X(13),r1(+Y(M.close[11])-18),'moved one week','end',1.4);
  o+=tx('plan',X(13),Y(P.close[12])-18,'Plan','end',.9);
  o+=tx('late',X(8),Y(L.close[7])+36,'Customers 14 days late','middle',1.1);}
 else{o+='<text class="dl late fd" style="--d:1s" x="'+(+X(L.lowWeek)+10)+'" y="'+(Y(L.low)+20)+'">'+k(L.low)+' in week '+L.lowWeek+'</text>'}
 return o+'</svg>'};

/* ---------- 10: the skill catalogue as a table ---------- */
var CT={route:'--t1',day:'--t2',close:'--t3',cash:'--t5',fpa:'--t4',review:'--t6',house:'--mist'};
R.skills=function(e){return e.K.list.map(function(s,i){return'<li class="b" style="--c:var('+CT[s.cat]+');--d:'+(.035*(i%6+Math.floor(i/6))).toFixed(3)+'s"><b aria-hidden="true">'+s.sym+'</b><span>'+esc(s.name)+'</span></li>'}).join('')};
R.cats=function(e){return e.K.cats.map(function(c){return'<li><i style="--c:var('+CT[c.id]+')"></i>'+esc(c.name)+' <b>'+c.n+'</b></li>'}).join('')+'<li class="shown">'+e.K.list.length+' of the '+e.K.total+' are shown</li>'};
R.skilltotal=function(e){return String(e.K.total)};

/* ---------- 12: three markets ---------- */
var TOP=['vat','vatret','tax','einv','acc'],MKC={uae:'--g5',ksa:'--g2',uk:'--g3'};
R.markets=function(e){var M=e.M,RU=e.RU,o='',hubs=[],cols='';
 ['uae','ksa','uk'].forEach(function(k,i){var step=k==='uk'?8.6:10,dots=M.dots(k,440,250,step,4),r=k==='uk'?2.9:3.1,mx=0,my=0;
  dots.forEach(function(p){mx+=p[0];my+=p[1]});mx/=dots.length;my/=dots.length;
  /* the dot nearest the middle carries the line */
  var hub=dots.reduce(function(a,p){return Math.hypot(p[0]-mx,p[1]-my)<Math.hypot(a[0]-mx,a[1]-my)?p:a},dots[0]);hubs.push([r1(100+i*480+hub[0]),r1(188+hub[1])]);
  cols+='<section class="mk" style="--x:'+(96+i*480)+';--c:var('+MKC[k]+')"><svg class="map b" style="--d:'+(.12*i)+'s" viewBox="0 0 440 250" aria-hidden="true"><path d="'+dots.map(function(p){return'M'+p[0]+' '+p[1]+'h.01'}).join('')+'" stroke-width="'+(r*2)+'"/></svg><h3>'+M.name[k]+'</h3><dl>';
  TOP.forEach(function(id,j){var t=RU.topic(id);var val=t[k].main+(id==='tax'&&k==='ksa'?', or zakat at '+RU.topic('zakat').ksa.main:'');cols+='<div class="b" style="--d:'+(.35+.08*j+.05*i).toFixed(2)+'s"><dt>'+t.name+'</dt><dd>'+esc(val)+'</dd></div>'});
  cols+='</dl></section>'});
 o+='<svg class="links flows" viewBox="0 0 1600 900" aria-hidden="true">'+[0,1].map(function(i){var p=hubs[i],q=hubs[i+1],top=Math.min(p[1],q[1])-128;return'<path class="dr" pathLength="1" style="--d:'+(.5+.2*i)+'s" d="M'+p[0]+' '+p[1]+'C'+(p[0]+110)+' '+top+' '+(q[0]-110)+' '+top+' '+q[0]+' '+q[1]+'" data-atoms="3" data-both="1" data-c="#fff"/>'}).join('')+hubs.map(function(p){return'<circle class="hub fd" style="--d:.5s" cx="'+p[0]+'" cy="'+p[1]+'" r="9"/>'}).join('')+'</svg>';
 return cols+o};

/* ---------- 13: three cases to 2029 ---------- */
function plan(D){var p=D.pl('actual',0,11),m=p.margin,mk=function(g,dm,c){var o=[p.result];for(var n=1;n<=3;n++)o.push(p.revenue*Math.pow(1+g,n)*(m+dm)-p.opex*Math.pow(1+c,n));return o};
 return{base:mk(.08,0,.05),best:mk(.14,.015,.06),worst:mk(-.03,-.015,.03)}}
R.cases=function(e){var D=e.D,k=D.F.k,q=plan(D),fl=e.flow,yr=[2026,2027,2028,2029];
 var w=fl?350:1040,h=fl?360:484,ml=fl?44:70,mr=fl?52:110,mt=fl?20:24,mb=fl?34:44,max=6e6,pad=fl?38:68;
 var X=function(i){return r1(ml+pad+i*(w-ml-mr-pad)/3)},Y=function(v){return r1(mt+(max-v)/max*(h-mt-mb))};
 var line=function(a){return'M'+a.map(function(v,i){return X(i)+' '+Y(v)}).join('L')};
 var o='<svg class="chart" viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" role="img" aria-label="Operating result '+k(q.base[0])+' in 2026. In 2029: best '+k(q.best[3])+', base '+k(q.base[3])+', worst '+k(q.worst[3])+'.">';
 [0,2e6,4e6,6e6].forEach(function(v){o+='<path class="gl" d="M'+ml+' '+Y(v)+'H'+(w-mr)+'"/><text class="ax" x="'+(ml-8)+'" y="'+(Y(v)+6)+'" text-anchor="end">'+D.F.k(v,0)+'</text>'});
 o+='<path class="band fd" style="--d:.9s" d="'+line(q.best)+'L'+q.worst.map(function(v,i){return[X(i),Y(v)]}).reverse().map(function(a){return a.join(' ')}).join('L')+'Z"/>';
 var bw=fl?30:76;o+='<rect class="actual gy" style="--d:0s" x="'+r1(+X(0)-bw/2)+'" y="'+Y(q.base[0])+'" width="'+bw+'" height="'+r1(Y(0)-Y(q.base[0]))+'"/>';
 yr.forEach(function(t,i){o+='<text class="ax yr" x="'+X(i)+'" y="'+(h-8)+'" text-anchor="middle">'+t+'</text>'});
 [['worst',.5],['base',.35],['best',.2]].forEach(function(c){var a=q[c[0]];o+='<path class="ln '+c[0]+' dr" pathLength="1" style="--d:'+c[1]+'s" d="'+line(a)+'"/>';
  a.forEach(function(v,i){if(!i)return;o+='<circle class="pt '+c[0]+' fd" style="--d:'+(c[1]+.25*i)+'s" cx="'+X(i)+'" cy="'+Y(v)+'" r="'+(fl?4:7)+'"/>';
   if(!fl||i===3){var dy=c[0]==='worst'?34:-16,dx=0,an='middle';if(fl){an='start';dx=6;dy=6}else if(i===3){an='start';dx=16;dy=7}
    o+='<text class="dl '+c[0]+' fd" style="--d:'+(c[1]+.25*i+.1)+'s" x="'+r1(+X(i)+dx)+'" y="'+r1(+Y(v)+dy)+'" text-anchor="'+an+'">'+k(v)+'</text>'}})});
 o+='<text class="dl big fd" style="--d:.5s" x="'+X(0)+'" y="'+r1(Y(q.base[0])-(fl?26:34))+'" text-anchor="middle">'+k(q.base[0])+'</text>';
 return o+'</svg>'};
R.assume=function(e){var q=plan(e.D),k=e.D.F.k;return[['best','Best','Revenue +14% a year, margin up 1.5 points, other costs +6%',q.best[3]],['base','Base','Revenue +8% a year, margin as today, other costs +5%',q.base[3]],['worst','Worst','Revenue −3% a year, margin down 1.5 points, other costs +3%',q.worst[3]]].map(function(x){return'<li class="'+x[0]+'"><b>'+x[1]+'</b><span>'+x[2]+'</span><em class="vh"> '+k(x[3])+' in 2029</em></li>'}).join('')};

/* ---------- 15: miniature pages of this site ---------- */
R.mini=function(e){var D=e.D,k=D.F.k,c=D.cash(),a=D.aging(),mo=monthly(D),mm=Math.max.apply(0,mo.map(Math.abs));
 var nav='<div class="mnav"><b>Your company</b><i></i><i></i><i></i><u></u></div>';
 var net='<img class="mnet" src="assets/slides/net.webp" alt="" width="2400" height="1350">';
 var p0='<div class="mp mp0">'+nav+net+'<div class="mhero"><p>Finance transformation, from daily entries to board decisions</p><i></i><i></i><u></u></div></div>';
 var p1='<div class="mp mp1">'+nav+'<div class="mgrid">'+[1,2,3,4,5,6].map(function(n){return'<div><b>'+n+'</b><i></i><i></i></div>'}).join('')+'</div></div>';
 var p2='<div class="mp mp2">'+nav+'<h4>Board page</h4><div class="mkpi"><div><span>Result</span><b>'+k(D.pl('actual',0,11).result)+'</b></div><div><span>Cash</span><b>'+k(D.CASH0)+'</b></div><div><span>Receivables</span><b>'+k(a.total)+'</b></div></div><div class="mbars">'+mo.map(function(v){return'<i style="height:'+Math.max(6,Math.round(Math.abs(v)/mm*100))+'%"></i>'}).join('')+'</div></div>';
 return p0+p1+p2};

/* ---------- the same module builds the page in node ---------- */
if(typeof module!=='undefined'&&module.exports){module.exports=R;return}

/* =================== the deck =================== */
var SCN={};(window.SCENES||[]).forEach(function(x){Object.keys(x.R||{}).forEach(function(k){R[k]=x.R[k]});Object.keys(x.loops||{}).forEach(function(k){SCN[k]=x.loops[k]})});
var S=window.SITE,root=document.documentElement,d=document,$=S.$,$$=S.$$;
var deck=$('.deck'),frame=$('.frame'),slides=$$('.slide'),N=slides.length,cur=0,flow=root.classList.contains('flow');
var env={D:window.DATA,C:window.CLOSE,K:window.SKILLS,RU:window.RULES,M:window.MAPS,T:window.THINGS,flow:flow};
var phone=matchMedia('(max-width:1024px) and (orientation:portrait),(max-height:519px) and (orientation:landscape)'),printing=false;
function fill(scope){env.flow=root.classList.contains('flow');$$('[data-r]',scope).forEach(function(el){var f=R[el.getAttribute('data-r')];if(f)el.innerHTML=f(env)})}

/* ---- loops: atoms on lines, the cover network, the story figures, the brand frames ---- */
var loops=slides.map(function(){return null});
function samplePath(p){var L=p.getTotalLength(),n=Math.max(2,Math.ceil(L/6)),a=new Float32Array(n*2+2);for(var i=0;i<=n;i++){var q=p.getPointAtLength(L*i/n);a[i*2]=q.x;a[i*2+1]=q.y}return{a:a,n:n,L:L}}
function atomsFor(slide){var list=[];
 $$('svg.flows path[data-atoms]',slide).forEach(function(p,pi){var host=p.ownerSVGElement,old=p._atoms;if(old)old.forEach(function(o){o.remove()});
  if(!p.getTotalLength())return;var s=samplePath(p),n=+p.dataset.atoms,els=[];
  for(var i=0;i<n;i++){var c=d.createElementNS(NS,'circle');c.setAttribute('class','atom');c.setAttribute('r',p.dataset.r||(i%2?4:5));c.style.fill=p.dataset.c||'#fff';host.appendChild(c);els.push(c);
   var back=p.dataset.back?true:(p.dataset.both&&i%2===1);
   list.push({el:c,s:s,at:(i+.5)/n*s.L+pi*23,v:(70+14*(i%3))*(back?-1:1)})}
  p._atoms=els});
 return list}
function placeAtoms(list,t){for(var i=0;i<list.length;i++){var o=list[i],s=o.s,x=((o.at+o.v*t)%s.L+s.L)%s.L,u=x/s.L*s.n,j=u|0,f=u-j,a=s.a;o.el.setAttribute('cx',(a[j*2]+(a[j*2+2]-a[j*2])*f).toFixed(1));o.el.setAttribute('cy',(a[j*2+1]+(a[j*2+3]-a[j*2+1])*f).toFixed(1))}}
var COVER=['200,194,232','170,222,206','232,184,160','236,214,160','160,200,232'];
function coverLoop(slide){var cv=$('canvas',slide),routes=window.SLIDE_ROUTES;if(!cv||!routes||!cv.getContext)return null;
 var x=cv.getContext('2d'),sp={};COVER.forEach(function(c,i){var s=d.createElement('canvas');s.width=s.height=48;var g=s.getContext('2d'),gr=g.createRadialGradient(24,24,0,24,24,24);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.16,'rgba('+c+',1)');gr.addColorStop(.3,'rgba('+c+',.35)');gr.addColorStop(1,'rgba('+c+',0)');g.fillStyle=gr;g.fillRect(0,0,48,48);sp[i]=s});
 var at=[];routes.forEach(function(r,i){var p=r.p,acc=[0],L=0;for(var k=2;k<p.length;k+=2){L+=Math.hypot(p[k]-p[k-2],p[k+1]-p[k-1]);acc.push(L)}
  for(var n=0;n<3;n++)at.push({p:p,acc:acc,L:L,c:r.c,at:((i*.618+n/3)%1)*L,v:(52+((i*7+n*13)%40))*((i+n)%3===0?-1:1),r:n?20:30})});
 return function(t){var w=cv.clientWidth,h=cv.clientHeight;if(!w)return;var dpr=Math.min(1.5,(window.devicePixelRatio||1)),scale=flow?1:deckK,pw=Math.round(w*dpr*scale),ph=Math.round(h*dpr*scale);
  if(cv.width!==pw||cv.height!==ph){cv.width=pw;cv.height=ph}
  x.setTransform(pw/1600,0,0,ph/900,0,0);x.clearRect(0,0,1600,900);
  for(var i=0;i<at.length;i++){var a=at[i],s=((a.at+a.v*t)%a.L+a.L)%a.L,lo=0,hi=a.acc.length-1;while(hi-lo>1){var m=(lo+hi)>>1;if(a.acc[m]<=s)lo=m;else hi=m}
   var f=(s-a.acc[lo])/((a.acc[hi]-a.acc[lo])||1),px=a.p[lo*2]+(a.p[hi*2]-a.p[lo*2])*f,py=a.p[lo*2+1]+(a.p[hi*2+1]-a.p[lo*2+1])*f,al=Math.min(1,s/70,(a.L-s)/70);
   x.globalAlpha=Math.max(0,al);x.drawImage(sp[a.c],px-a.r/2,py-a.r/2,a.r,a.r)}
  x.globalAlpha=1}}
var PAGES=3,COLS=null;
function brandStep(slide,i){var pre=(window.BRAND&&BRAND.presets)||[['Navy','#1f4e79']],set=COLS||pre,mine=window.BRAND&&BRAND.get().color;
 var col=function(k){return mine&&k%(set.length+1)===0?mine:set[k%set.length][1]};
 $$('.screen',slide).forEach(function(sc,j){sc.style.setProperty('--mb',col(i+j*2));$$('.mp',sc).forEach(function(p,k){p.classList.toggle('on',k===(i+j*2)%PAGES)})});
 $$('.swatches i',slide).forEach(function(s,k){s.classList.toggle('on',!mine&&k===i%set.length)})}
/* the currency globe: data-p holds the places as parts of the width and the height of the canvas, see print.js; data-p.flow holds what differs on a phone */
function printOf(c){if(c._print!==undefined)return c._print;var p=null,base=JSON.parse(c.dataset.p||'{}');
 if(window.PRINT)try{p=PRINT.mount(c,{ink:c.hasAttribute('data-ink'),keep:1,dpr:function(){return Math.min(2,(window.devicePixelRatio||1)*(flow?1:deckK))},place:function(w,h){var o=flow&&base.flow?Object.assign({},base,base.flow):base,q={y:(o.y||.6)*h,pitch:(flow?.86:1)*(o.pitch||3.6),face:o.face,gain:o.gain,span:o.span?o.span*h:0};['gbp','sar','aed','globe','mark'].forEach(function(k){var v=o[k];if(v)q[k]=[v[0]*w,v[1]*h,v[2]*h]});return q}})}catch(e){c.classList.add('no-print')}
 return c._print=p}
function makeLoop(i){var sl=slides[i],fns=[],kind=sl.dataset.loop||'';
 if(kind==='cover'){var c=coverLoop(sl);if(c)fns.push(c)}
 var at=atomsFor(sl);if(at.length)fns.push(function(t){placeAtoms(at,t)});
 if(kind==='story'&&!flow){var path=$('path.loop',sl),dot=$('.runner',sl);if(path&&dot){var s=samplePath(path);
   var reportsAt=0,best=1e9;for(var j=0;j<=s.n;j++){var dx=Math.abs(s.a[j*2]-800)+Math.abs(s.a[j*2+1]-+dot.dataset.top);if(dx<best){best=dx;reportsAt=s.L*j/s.n}}
   fns.push(function(t){var x=(t*230+reportsAt-330)%s.L,u=x/s.L*s.n,k=u|0,f=u-k,a=s.a;dot.setAttribute('transform','translate('+(a[k*2]+(a[k*2+2]-a[k*2])*f).toFixed(1)+' '+(a[k*2+1]+(a[k*2+3]-a[k*2+1])*f).toFixed(1)+')');
     if(t*230>=330)sl.classList.remove('pre')})}}
 if(SCN[kind]){var sc=SCN[kind](sl,{still:function(){return S.still||printing},flow:function(){return flow},scale:function(){return flow?1:deckK},step:function(){return+sl.dataset.step||1},S:S});if(sc){if(sc.frame)fns.push(sc.frame);fns.scene=sc}}
 if(kind==='brand'){var step=-1;fns.push(function(t){var n=Math.floor(t/3.4);if(n!==step){step=n;brandStep(sl,n)}})}
 $$('canvas.pr',sl).forEach(function(c){var p=printOf(c),l=0;if(p)fns.push(function(t){p.frame(Math.max(0,Math.min(.1,t-l)),t>1.3||t===0&&l>1.3?1:Math.max(.001,t/1.3));l=t})});
 return fns.length||fns.scene?fns:null}
var raf=0,last=0,visible={};
function active(){return flow?Object.keys(visible).filter(function(k){return visible[k]}).map(Number):[cur]}
var clock=slides.map(function(){return 0});
function tick(now){raf=0;var dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now;var any=false;
 active().forEach(function(i){var l=loops[i];if(l&&l.length){any=true;clock[i]+=dt;for(var k=0;k<l.length;k++)l[k](clock[i])}});
 if(any&&!S.still&&!printing&&!d.hidden&&ovEl.hidden)raf=requestAnimationFrame(tick)}
function wake(){if(!raf&&!S.still&&!printing&&!d.hidden){last=performance.now();raf=requestAnimationFrame(tick)}}
/* a finished, still picture */
function rest(i){var sl=slides[i];if(!loops[i])loops[i]=makeLoop(i);sl.classList.remove('pre');
 if(loops[i]&&loops[i].scene){if(loops[i].scene.rest)loops[i].scene.rest();else if(loops[i].scene.frame)loops[i].scene.frame(1e3)}
 if(sl.dataset.loop==='brand')brandStep(sl,0);
 (loops[i]||[]).forEach(function(f){if(sl.dataset.loop==='brand'||sl.dataset.loop==='story'||(loops[i].scene&&f===loops[i].scene.frame))return;f(2.4)});
 if(sl.dataset.loop==='story'){var at=atomsFor(sl);placeAtoms(at,2.4);var dot=$('.runner',sl);if(dot)dot.setAttribute('transform','translate(1180 '+dot.dataset.top+')')}}
function start(i){var sl=slides[i];if(!loops[i])loops[i]=makeLoop(i);clock[i]=0;
 if(sl.dataset.loop==='story')sl.classList.toggle('pre',!S.still&&!flow);
 if(S.still||printing){rest(i);return}
 if(loops[i])loops[i].forEach(function(f){f(0)});wake()}

/* ---- stage scaling ---- */
var deckK=1;
function fit(){if(root.classList.contains('flow')){frame.style.transform='';fitDev();return}
 var vw=d.documentElement.clientWidth,vh=window.innerHeight,low=vh<520&&vw>vh,bw=low?64:0,bh=low?0:56;
 var k=Math.min((vw-bw*2)/1600,(vh-bh)/900);deckK=k;var x=(vw-1600*k)/2,y=Math.max(0,(vh-bh-900*k)/2);
 frame.style.transform='translate('+x.toFixed(2)+'px,'+y.toFixed(2)+'px) scale('+k.toFixed(5)+')';root.style.setProperty('--stage-w',(1600*k)+'px');fitDev()}
/* the laptop and the phone are drawn at a fixed size and scaled into their box */
function fitDev(){var b=$('.devices');if(!b)return;var i=b.firstElementChild;if(root.classList.contains('flow')){var k=b.clientWidth/880;i.style.transform='scale('+k+')';b.style.height=(560*k)+'px'}else{i.style.transform='';b.style.height=''}}

/* ---- navigation ---- */
var count=$$('.count'),ticks=$$('.ticks button'),prevB=$$('.prev'),nextB=$$('.next'),live=$('.live'),idx=$$('.idx6 a');
function mark(i){count.forEach(function(c){c.textContent=(i+1)+' / '+N});ticks.forEach(function(t,k){if(k===i)t.setAttribute('aria-current','step');else t.removeAttribute('aria-current')});
 prevB.forEach(function(b){b.disabled=i===0});
 idx.forEach(function(a){if(a.dataset.ch===slides[i].dataset.ch)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')});frame.classList.toggle('no-idx',i===0||i===N-1);nextB.forEach(function(b){b.disabled=i===N-1&&(+slides[i].dataset.step||1)>=(+slides[i].dataset.steps||1)});
 if(live)live.textContent='Slide '+(i+1)+' of '+N+': '+slides[i].dataset.title;
 try{history.replaceState(null,'',i===0&&!location.hash?location.pathname+location.search:'#'+(i+1))}catch(e){}
 root.dataset.tone=slides[i].classList.contains('dark')?'dark':'light'}
/* ---- movement between slides: the same movements as the website ----
   Each one is written for going forward, under = the slide that leaves, over = the slide that arrives; going back plays it in reverse.
   data-tr on the arriving slide: rise (a panel slides up over the page), pan (the picture moves on to the side), panels (coloured columns),
   number (the chapter number grows until you are inside it), through (a dive into a point, data-at="x,y"), out (back out to the whole picture) */
var anims=[],extras=[],IO='cubic-bezier(.66,0,.2,1)',OUTE='cubic-bezier(.16,1,.3,1)';
var TR={
 rise:{ms:850,on:330,run:function(u,v,o){o(v,[{transform:'translateY(100%)'},{transform:'none'}]);o(u,[{transform:'none',filter:'brightness(1)'},{transform:'translateY(-10%) scale(.95)',filter:'brightness(.5)'}])}},
 pan:{ms:900,on:330,run:function(u,v,o){o(v,[{transform:'translateX(100%)'},{transform:'none'}]);o(u,[{transform:'none'},{transform:'translateX(-100%)'}])}},
 through:{ms:1100,on:620,top:'under',run:function(u,v,o,at){u.style.transformOrigin=at;o(u,[{transform:'none',opacity:1},{transform:'scale(3.4)',opacity:1,offset:.5},{transform:'scale(7)',opacity:0}]);o(v,[{transform:'scale(.62)'},{transform:'none'}])}},
 out:{ms:1000,on:480,run:function(u,v,o,at){u.style.transformOrigin=at;o(u,[{transform:'none'},{transform:'scale(.3)'}]);o(v,[{transform:'scale(2.1)',opacity:0},{transform:'scale(1.5)',opacity:1,offset:.42},{transform:'none',opacity:1}])}},
 panels:{ms:1150,on:640,run:function(u,v,o){var w=box('wipe'),i;for(i=1;i<=6;i++){var c=d.createElement('i');c.style.cssText='left:'+((i-1)*100/6)+'%;background:var(--t'+i+')';w.appendChild(c);var t=(i-1)*.045;
   o(c,[{transform:'translateY(100%)',offset:0},{transform:'translateY(100%)',offset:t+.001},{transform:'none',offset:t+.38},{transform:'none',offset:t+.44},{transform:'translateY(-100%)',offset:Math.min(1,t+.77)},{transform:'translateY(-100%)',offset:1}])}
   o(v,[{opacity:0},{opacity:0,offset:.5},{opacity:1,offset:.501},{opacity:1}],'linear')}},
 number:{ms:1400,on:1150,run:function(u,v,o){var n=+v.dataset.n||1,w=box('zoomn'),P={1:[59,60],2:[30,88],3:[74,66],4:[67,60],5:[32,34],6:[24,60]}[n],b=d.createElement('b');w.style.setProperty('--c','var(--t'+n+')');b.textContent=n;b.style.transformOrigin=P[0]+'% '+P[1]+'%';b.style.color=v.dataset.tint;w.appendChild(b);
   o(w,[{clipPath:'inset(100% 0 0 0)',easing:OUTE},{clipPath:'inset(0 0 0 0)',offset:.34},{clipPath:'inset(0 0 0 0)'}],'linear');
   o(b,[{transform:'translate(-50%,-30%) scale(.92)',easing:OUTE},{transform:'translate(-50%,-50%) scale(1)',offset:.44,easing:'cubic-bezier(.7,0,.75,.4)'},{transform:'translate(-50%,-50%) scale(46)',offset:.93},{transform:'translate(-50%,-50%) scale(46)'}],'linear');
   o(v,[{opacity:0},{opacity:0,offset:.9},{opacity:1}],'linear');v.classList.add('top')}}
};
function box(cls){var e=d.createElement('div');e.className='trx '+cls;e.setAttribute('aria-hidden','true');frame.appendChild(e);extras.push(e);return e}
function finish(){anims.forEach(function(a){a.cancel()});anims=[];extras.forEach(function(e){e.remove()});extras=[];$$('.trav.away',frame).forEach(function(c){c.classList.remove('away')});
 slides.forEach(function(s,k){s.classList.remove('prev','over','top');s.style.transformOrigin='';if(k!==cur)s.classList.remove('cur','on')})}
/* the receipt goes with you: it leaves its place on one slide and arrives at its place on the next. kind: receipt (it lies there) or point (it goes into the picture there) */
function travOf(s){var e=$('.trav',s);return e?{el:e,x:+e.dataset.x,y:+e.dataset.y,r:+e.dataset.rad,point:e.classList.contains('point')}:null}
function fly(from,to,ms,fwd){var a=travOf(from),b=travOf(to);if((!a&&!b)||!window.THINGS)return;var side=fwd?1:-1;
 if(a)a.el.classList.add('away');if(b)b.el.classList.add('away');
 var A=a||{x:fwd?-b.r*2:1600+b.r*2,y:b.y-60,r:b.r},B=b||{x:A.x+side*120,y:900+A.r*2.4,r:A.r};
 var f=box('trav flyer');f.innerHTML=THINGS.paper();
 var at=function(x,y,r,z,t){return'translate('+(x-72).toFixed(1)+'px,'+(y-100).toFixed(1)+'px) scale('+(r/100).toFixed(4)+') rotate('+z+'deg) rotateX('+t+'deg)'},up=Math.min(A.y,B.y)-(a&&b?90+Math.abs(A.x-B.x)*.08:0),ra=A.point?A.r*.4:A.r,rb=B.point?B.r*.4:B.r;
 var fr=a&&b?[{transform:at(A.x,A.y,ra,0,0),opacity:A.point?0:1,easing:'cubic-bezier(.3,0,.6,1)'},{opacity:1,offset:.14},{transform:at((A.x+B.x)/2,up,Math.max(46,(A.r+B.r)/2),side*13,38),easing:'cubic-bezier(.35,0,.25,1)',offset:.48},{opacity:1,offset:.84},{transform:at(B.x,B.y,rb,0,0),opacity:B.point?0:1}]:[{transform:at(A.x,A.y,A.r,0,0)},{transform:at(B.x,B.y,B.r,side*10,0)}];
 anims.push(f.animate(fr,{duration:ms,easing:a&&b?'linear':IO,fill:'both'}))}
/* steps inside a slide: data-steps="2" gives data-step="1", then "2"; print, overview and the phone show the last one */
function setStep(i,k){var sl=slides[i],m=+sl.dataset.steps||1;sl.dataset.step=S.clamp(k,1,m);mark(i);if(loops[i]&&loops[i].scene&&loops[i].scene.step)loops[i].scene.step(+sl.dataset.step);if(S.still)rest(i)}
function go(i,how){i=S.clamp(i,0,N-1);
 if(flow){var el=slides[i];el.classList.add('on');scrollTo({top:el.offsetTop,behavior:S.still||how==='jump'?'auto':'smooth'});cur=i;mark(i);return}
 if(i===cur&&slides[i].classList.contains('cur'))return;
 finish();var was=cur,from=slides[cur],to=slides[i],fwd=i>cur,changed=i!==cur;
 if(to.dataset.steps)to.dataset.step=fwd||how==='jump'||!changed?1:to.dataset.steps;
 if(changed){from.classList.remove('cur');from.classList.add('prev')}
 to.classList.add('cur');cur=i;mark(i);
 var still=S.still||how==='jump'||!changed||!to.animate;
 to.classList.remove('on');void to.offsetWidth;
 if(still){finish();to.classList.add('on');start(i);return}
 /* the way between neighbours belongs to the later of the two; a longer jump rises */
 var late=fwd?to:from,early=fwd?from:to,name=Math.abs(i-was)===1?late.dataset.tr:'rise',T=TR[name]||TR.rise,ms=T.ms,main=null;
 (T.top==='under'?early:late).classList.add('over');
 var o=function(e,fr,ease){var a=e.animate(fr,{duration:ms,easing:ease||IO,fill:'both',direction:fwd?'normal':'reverse'});anims.push(a);if(!main)main=a;return a};
 var pt=(late.dataset.at||'800,450').split(',');
 T.run(early,late,o,pt[0]+'px '+pt[1]+'px');
 fly(from,to,ms,fwd);
 main.onfinish=function(){if(cur===i)finish()};
 setTimeout(function(){if(slides[cur]===to&&!to.classList.contains('on')){to.classList.add('on');start(i)}},fwd?T.on:Math.round(ms*.45))}
var step=function(n){if(!flow){var sl=slides[cur],m=+sl.dataset.steps||1,k=+sl.dataset.step||1;if(m>1&&(n>0?k<m:k>1)){setStep(cur,k+(n>0?1:-1));return}}go(cur+n)};
prevB.forEach(function(b){b.onclick=function(){step(-1)}});nextB.forEach(function(b){b.onclick=function(){step(1)}});
ticks.forEach(function(b,k){b.onclick=function(){go(k)}});
idx.forEach(function(a){a.onclick=function(e){e.preventDefault();go(parseInt(a.getAttribute('href').slice(1),10)-1)}});

/* ---- overview ---- */
var ovEl=$('.ov'),ovList=$('.ov ol'),ovBuilt='',ovFrom=null;
function buildOverview(){var mode=flow?'cards':'thumbs';if(ovBuilt===mode)return;ovBuilt=mode;ovList.innerHTML='';
 slides.forEach(function(s,i){var li=d.createElement('li'),b=d.createElement('button');b.type='button';b.setAttribute('aria-label','Slide '+(i+1)+': '+s.dataset.title);
  var t=d.createElement('span');t.className='thumb';t.setAttribute('aria-hidden','true');t.style.background=s.dataset.tint;
  if(mode==='thumbs'){var c=s.cloneNode(true);c.removeAttribute('id');$$('[id]',c).forEach(function(x){x.removeAttribute('id')});if(c.dataset.steps)c.dataset.step=c.dataset.steps;c.classList.remove('cur','prev','over','pre','top');c.classList.add('on','copy');var src=$$('canvas.pr',s);$$('canvas.pr',c).forEach(function(x,k){var q=printOf(src[k]),n=0;if(!q)return;(function copy(){if(!q.ready){if(n++<50)setTimeout(copy,120);return}q.frame(.1,1);x.width=src[k].width;x.height=src[k].height;x.getContext('2d').drawImage(src[k],0,0);x.classList.add('ready')})()});$$('a,button',c).forEach(function(x){x.tabIndex=-1});c.setAttribute('inert','');t.appendChild(c)}
  var lab=d.createElement('span');lab.className='lab';lab.innerHTML='<b>'+(i<9?'0':'')+(i+1)+'</b> '+esc(s.dataset.title);
  b.appendChild(t);b.appendChild(lab);li.appendChild(b);ovList.appendChild(li);b.onclick=function(){shutOv();go(i,'jump')}})}
function sizeThumbs(){var t=$('.ov .thumb');if(t&&t.clientWidth)ovList.style.setProperty('--tk',(t.clientWidth/1600).toFixed(5))}
var behind=[deck,$('.ctl'),$('.mob')];
function openOv(){if(!ovEl.hidden){shutOv();return}buildOverview();ovFrom=d.activeElement;ovEl.hidden=false;behind.forEach(function(e){if(e)e.setAttribute('inert','')});sizeThumbs();
 var b=$$('button',ovList);b.forEach(function(x,k){if(k===cur)x.setAttribute('aria-current','step');else x.removeAttribute('aria-current')});if(b[cur]){b[cur].focus({preventScroll:true});b[cur].scrollIntoView({block:'center'})}$$('.ovb').forEach(function(x){x.setAttribute('aria-expanded','true')})}
function shutOv(){if(ovEl.hidden)return;ovEl.hidden=true;behind.forEach(function(e){if(e)e.removeAttribute('inert')});$$('.ovb').forEach(function(x){x.setAttribute('aria-expanded','false')});if(ovFrom&&ovFrom.focus)ovFrom.focus({preventScroll:true});wake()}
$$('.ovb').forEach(function(b){b.onclick=openOv});$('.ov .shut').onclick=shutOv;

/* ---- full screen and pause ---- */
var fsB=$('.fsb');if(!d.documentElement.requestFullscreen){if(fsB)fsB.hidden=true}
function full(){if(!d.documentElement.requestFullscreen)return;var p=d.fullscreenElement?d.exitFullscreen():d.documentElement.requestFullscreen();if(p&&p.catch)p.catch(function(){})}
if(fsB)fsB.onclick=full;
d.addEventListener('fullscreenchange',function(){if(fsB){fsB.setAttribute('aria-pressed',!!d.fullscreenElement);fsB.querySelector('span').textContent=d.fullscreenElement?'Leave full screen':'Full screen'}});
var pauseB=$('.pauseb');
function pauseLabel(){if(!pauseB)return;pauseB.setAttribute('aria-pressed',S.still);pauseB.classList.toggle('is-still',S.still);pauseB.querySelector('span').textContent=S.still?'Play movement':'Pause movement'}
if(pauseB)pauseB.onclick=function(){S.setStill(!S.still)};
S.onStill(function(v){pauseLabel();finish();if(v){slides.forEach(function(s){s.classList.remove('pre')});active().forEach(function(i){rest(i)})}else{slides[cur].classList.add('cur');active().forEach(function(i){start(i)})}});

/* ---- keys, edges, swipe, idle ---- */
d.addEventListener('keydown',function(e){if(e.ctrlKey||e.metaKey||e.altKey)return;var k=e.key,t=e.target,onCtl=t&&t.closest&&t.closest('a,button');wakeBar();
 if(!ovEl.hidden){if(k==='Escape'||k==='o'||k==='O'){e.preventDefault();shutOv()}return}
 if(k==='o'||k==='O'){e.preventDefault();openOv();return}
 if(k==='f'||k==='F'){e.preventDefault();full();return}
 if(k==='p'||k==='P'){e.preventDefault();S.setStill(!S.still);return}
 if(flow)return;
 if(k===' '&&onCtl)return;
 if(k==='ArrowRight'||k==='ArrowDown'||k==='PageDown'||(k===' '&&!e.shiftKey)){e.preventDefault();step(1)}
 else if(k==='ArrowLeft'||k==='ArrowUp'||k==='PageUp'||(k===' '&&e.shiftKey)){e.preventDefault();step(-1)}
 else if(k==='Home'){e.preventDefault();go(0)}
 else if(k==='End'){e.preventDefault();go(N-1)}});
var zone=function(e){if(flow||e.target.closest('a,button,.ctl,.ov'))return 0;var w=d.documentElement.clientWidth;return e.clientX<w*.08?-1:e.clientX>w*.92?1:0};
deck.addEventListener('click',function(e){var z=zone(e);if(z)step(z)});
deck.addEventListener('mousemove',function(e){var z=zone(e);deck.classList.toggle('at-prev',z<0&&cur>0);deck.classList.toggle('at-next',z>0&&cur<N-1)});
var tx=0,ty=0,tn=0;
deck.addEventListener('touchstart',function(e){tn=e.touches.length;if(tn===1){tx=e.touches[0].clientX;ty=e.touches[0].clientY}},{passive:true});
deck.addEventListener('touchend',function(e){if(flow||tn!==1)return;var c=e.changedTouches[0],dx=c.clientX-tx,dy=c.clientY-ty;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.4){step(dx<0?1:-1);wakeBar()}},{passive:true});
var ctl=$('.ctl'),idleT=0;
function wakeBar(){if(!ctl)return;ctl.classList.remove('idle');clearTimeout(idleT);idleT=setTimeout(function(){ctl.classList.add('idle')},2600)}
['pointermove','pointerdown','touchstart'].forEach(function(n){addEventListener(n,wakeBar,{passive:true})});

/* ---- phone: slides scroll, the counter follows ---- */
var io=null,cardIo=null;
/* the receipt card: old figures are set while it is still below the fold, and roll on once it can be read */
function watchCard(){var card=$('.story');if(!card)return;var sl=card.closest('.slide'),timer=0,done=false;
 var roll=function(ms){clearTimeout(timer);timer=setTimeout(function(){sl.classList.remove('pre');done=true},ms)};
 cardIo=new IntersectionObserver(function(es){var en=es[es.length-1];
   if(!en.isIntersecting||S.still){clearTimeout(timer);sl.classList.remove('pre');done=false;return}
   if(done)return;
   if(en.intersectionRatio<.4){if(!sl.classList.contains('pre')){sl.classList.add('pre');roll(1800)}}
   else{sl.classList.add('pre');roll(600)}},{threshold:[0,.4]});
 cardIo.observe(card)}
function watch(){if(io){io.disconnect();io=null}if(cardIo){cardIo.disconnect();cardIo=null}visible={};if(!flow)return;watchCard();
 io=new IntersectionObserver(function(es){es.forEach(function(en){var i=slides.indexOf(en.target);visible[i]=en.isIntersecting;
   /* a slide reached by its address or from the overview is already on, but its movement and its globe still have to start */
   if(en.isIntersecting&&(!en.target.classList.contains('on')||!loops[i])){en.target.classList.add('on');start(i)}});wake()},{rootMargin:'0px 0px -12% 0px',threshold:0});
 slides.forEach(function(s){io.observe(s)})}
var sq=false;addEventListener('scroll',function(){if(!flow||sq||!ovEl.hidden)return;sq=true;requestAnimationFrame(function(){sq=false;var mid=innerHeight*.45,i=0;slides.forEach(function(s,k){if(s.getBoundingClientRect().top<=mid)i=k});if(i!==cur){cur=i;mark(i)}})},{passive:true});

/* ---- brand of the visitor: accent on slides 7, 8, 9 and 15, logo or name on slide 7 ---- */
if(window.BRAND)BRAND.on(function(b){$$('.brandmark').forEach(function(el){el.innerHTML='';if(b.logo){var im=new Image();im.src=b.logo;im.alt=b.name||'Your logo';el.appendChild(im)}else if(b.name)el.textContent=b.name;el.hidden=!(b.logo||b.name)})});

/* ---- start, resize, print ---- */
function hashSlide(){var n=parseInt(location.hash.slice(1),10);return n>=1&&n<=N?n-1:null}
function layout(first){flow=root.classList.contains('flow');loops=slides.map(function(){return null});finish();slides.forEach(function(s,i){s.classList.remove('cur','on','pre');if(s.dataset.steps)s.dataset.step=flow||i!==cur?s.dataset.steps:1});
 fill();fit();ovBuilt='';
 if(flow){watch();mark(cur);if(cur||!first){slides[cur].classList.add('on');setTimeout(function(){scrollTo({top:slides[cur].offsetTop,behavior:'auto'})},30)}if(S.still)slides.forEach(function(s,i){s.classList.add('on');rest(i)})}
 else{watch();scrollTo(0,0);slides[cur].classList.add('cur');mark(cur);
  requestAnimationFrame(function(){slides[cur].classList.add('on');start(cur)})}}
var h=hashSlide();if(h!==null)cur=h;
$$('.nojs').forEach(function(e){e.remove()});
pauseLabel();layout(true);wakeBar();
var picsW=d.documentElement.clientWidth;
phone.addEventListener('change',function(){if(printing)return;root.classList.toggle('flow',phone.matches);root.classList.toggle('stage',!phone.matches);shutOv();layout(false)});
addEventListener('resize',function(){fit();if(!ovEl.hidden)sizeThumbs()});
addEventListener('hashchange',function(){var n=hashSlide();if(n!==null&&n!==cur){shutOv();go(n,'jump')}});
d.addEventListener('visibilitychange',function(){if(!d.hidden)wake()});
if(d.fonts&&d.fonts.ready)d.fonts.ready.then(function(){if(!flow){loops[cur]=null;start(cur)}});
var wasFlow=false;
function beforePrint(){if(printing)return;printing=true;wasFlow=root.classList.contains('flow');finish();root.classList.remove('flow');root.classList.add('stage','printing');frame.style.transform='';flow=false;loops=slides.map(function(){return null});fill();fitDev();
 slides.forEach(function(s,i){if(s.dataset.steps)s.dataset.step=s.dataset.steps;s.classList.add('cur','on');rest(i)})}
function afterPrint(){if(!printing)return;printing=false;root.classList.remove('printing');if(wasFlow){root.classList.add('flow');root.classList.remove('stage')}layout(false)}
addEventListener('beforeprint',beforePrint);addEventListener('afterprint',afterPrint);
window.DECK={go:go,overview:openOv,beforePrint:beforePrint,afterPrint:afterPrint,slide:function(){return cur+1}};
})();
