/* Chapter 2: the closing calendar. Everything shown comes from window.CLOSE.
   One number, T, drives the picture: the time in days (or weeks) since the close began. At a whole number d
   the states are exactly CLOSE.at(plan, d): day d is in review, earlier days are done, later days wait. */
(function(){
'use strict';
var S=window.SITE,C=window.CLOSE,root=document.querySelector('.x-cal');if(!S||!C||!root)return;
var $=function(s){return root.querySelector(s)},wrap=$('.x-cal-wrap'),board=$('.x-cal-board'),over=$('.x-cal-over'),panel=$('.x-cal-panel'),
 play=$('.x-cal-play'),dayrow=$('.x-cal-dayrow'),daylabel=$('.x-cal-daylabel'),say=$('.x-cal-say'),sentence=$('.x-cal-sentence'),folder=$('.x-cal-folder'),docs=$('.x-cal-docs'),names=$('.x-cal-names');
/* the six tracks: tint, tone */
var TR=[['#ead7a6','#86631c'],['#afcdbd','#37725f'],['#e6bfa8','#a55a3f'],['#e3e7ea','#5f6b7a'],['#e4c2c9','#98506a'],['#adc7e0','#335e8b']];
var vars=function(t){return'--tint:'+TR[t][0]+';--tone:'+TR[t][1]+';--edge:'+TR[t][1]+'73;--wash:'+TR[t][0]+'59;--rim:'+TR[t][1]+'2e'};
var REST={month:4,quarter:6,year:5},DUR={month:6,quarter:9,year:10},HEAD=44;
var AIM='<svg class="aim" viewBox="0 0 24 12" aria-hidden="true"><path d="M1 2c4.500 0 6 8 11 8s6.500-8 11-8M1 10c4.500 0 6-8 11-8s6.500 8 11 8"/></svg>';
var IC={done:'<svg class="x-cal-ic is-done" viewBox="0 0 14 14" aria-hidden="true"><circle class="f" cx="7" cy="7" r="7"/><path class="w" d="M3.700 7.300l2.200 2.200 4.400-4.700"/></svg>',
 review:'<svg class="x-cal-ic is-review" viewBox="0 0 14 14" aria-hidden="true"><circle class="s" cx="7" cy="7" r="6.100"/><path class="f" d="M7 .9a6.100 6.100 0 0 0 0 12.200z"/></svg>',
 wait:'<svg class="x-cal-ic is-wait" viewBox="0 0 14 14" aria-hidden="true"><circle class="s d" cx="7" cy="7" r="6.100"/></svg>'};
var WORD={done:'Done',review:'In review',wait:'Waiting'};
var esc=function(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')};
var nar=matchMedia('(max-width:1099.98px)'),tiny=matchMedia('(max-width:519px)');
var plan='month',T=S.still?REST.month:0,anim=null,sel=null,started=S.still,states=[],key='',D=1,closed=false,geo=null,els=null,pending={},flights=[],shownDocs=null,fly=null,tall=0;
var settle=function(){tall=0;panel.style.minHeight=''};

var P=function(){return C.plans[plan]},unit=function(){return P().unit.toLowerCase()};
var when=function(s){return s.end>s.day?unit()+'s '+s.day+' to '+s.end:unit()+' '+s.day};
var stateOf=function(s,t){var o=.08+s.track*.025;return t<=s.day-1+o?'wait':t>s.end+o?'done':'review'};
var order=function(a,b){return a.end-b.end||a.track-b.track||a.i-b.i};

/* ---------- where the blocks go (wide screens) ---------- */
var probe=document.createElement('span');probe.className='x-cal-probe';probe.setAttribute('aria-hidden','true');board.appendChild(probe);
var cache={};
function measure(name,st,dense){var k=st+name+dense;if(cache[k])return cache[k];probe.style.fontStretch=st+'%';probe.style.letterSpacing=dense?'-.016em':'';probe.textContent=name;var full=probe.getBoundingClientRect().width,word=0;
 name.split(' ').forEach(function(w){probe.textContent=w;word=Math.max(word,probe.getBoundingClientRect().width)});return cache[k]={full:full,word:word}}
/* every name and every word of the plans is measured in one go: the browser lays the page out once in place of several hundred times */
var stOf=function(cw){return cw>=108?100:cw>=90?87.5:cw>=74?75:68};
function prime(plans,GW){var jobs=[],seen={},box=document.createElement('div');box.className='x-cal-probes';box.setAttribute('aria-hidden','true');
 plans.forEach(function(p){var dense=p.n>6,st=stOf(GW/p.n);p.steps.forEach(function(s){[st,68,65,62].forEach(function(v){var k=v+s.short+dense;if(v>st||cache[k]||seen[k])return;seen[k]=1;
  jobs.push({k:k,at:[s.short].concat(s.short.split(' ')).map(function(w){var e=document.createElement('span');e.className='x-cal-probe';e.style.fontStretch=v+'%';e.style.letterSpacing=dense?'-.016em':'';e.textContent=w;box.appendChild(e);return e})})})})});
 if(!jobs.length)return;board.appendChild(box);jobs.forEach(function(j){var w=j.at.map(function(e){return e.getBoundingClientRect().width});cache[j.k]={full:w[0],word:Math.max.apply(null,w.slice(1))}});box.remove()}
function calc(p,GW){var n=p.n,cw=GW/n,dense=n>6,st=stOf(cw),pad=dense?8.5:19,blocks=[],rows=[];
 C.tracks.forEach(function(_,tr){var lanes=[];
  p.steps.filter(function(s){return s.track===tr}).sort(function(a,b){return a.day-b.day||a.i-b.i}).forEach(function(s){
   var base=(s.end-s.day+1)*cw-4,own=[st,68,65,62].filter(function(v){return v<=st&&measure(s.short,v,dense).word+pad<=base})[0]||st,m=measure(s.short,own,dense),w=Math.max(base,Math.ceil(m.word+pad)),x=Math.min((s.day-1)*cw+2,GW-2-w),k=0;
   while(k<lanes.length&&lanes[k].end+1>x)k++;if(!lanes[k])lanes[k]={end:0,h:0};
   var lines=s.short.indexOf(' ')<0||w-pad>=m.full-.5?1:2;lanes[k].end=x+w;lanes[k].h=Math.max(lanes[k].h,lines*16+33);blocks.push({s:s,x:x,w:w,lane:k,st:own})});
  var off=0;lanes.forEach(function(l){l.y=off;off+=l.h+4});rows.push({lanes:lanes,h:off-4+12})});
 return{n:n,cw:cw,st:st,blocks:blocks,rows:rows,h:rows.reduce(function(a,r){return a+r.h},0)}}

/* ---------- build the board of the chosen plan ---------- */
function build(rise){
 var p=P();geo=null;els=null;states=[];key='';
 var old=board.querySelector('.x-cal-grid'),focus=old&&old.contains(document.activeElement)?document.activeElement.dataset.i:null;if(old)old.remove();
 if(dayrow.dataset.plan!==plan){dayrow.dataset.plan=plan;dayrow.innerHTML=Array.apply(null,Array(p.n)).map(function(_,k){return'<button type="button" data-day="'+(k+1)+'" aria-label="'+p.unit+' '+(k+1)+'">'+(k+1)+'</button>'}).join('')}
 if(nar.matches)return;
 var bw=board.clientWidth;if(!bw)return;
 var LW=bw>=840?118:112,GW=bw-2-LW,all={},H=0;
 prime([C.plans.month,C.plans.quarter,C.plans.year],GW);['month','quarter','year'].forEach(function(k){all[k]=calc(C.plans[k],GW);H=Math.max(H,all[k].h)});H=Math.max(H,500);
 var g=all[plan],extra=(H-g.h)/6,top=0,rowTop=[];
 var grid=document.createElement('div');grid.className='x-cal-grid'+(p.n>6?' is-dense':'')+(rise&&!S.still?' is-rise':'');grid.style.height=(HEAD+H+2)+'px';
 var html='<span class="x-cal-unit" aria-hidden="true"'+(p.n===12?'':' style="left:14px"')+'>'+p.unit+'</span><div class="x-cal-cols" aria-hidden="true" style="left:'+LW+'px">';
 for(var k=1;k<=p.n;k++)html+='<span>'+k+'</span>';
 html+='</div><div class="x-cal-rows" aria-hidden="true">';
 g.rows.forEach(function(r,t){var h=r.h+extra;rowTop[t]=top+6+extra/2;html+='<div class="x-cal-track" style="top:'+top+'px;height:'+h+'px;'+vars(t)+'"><p style="width:'+(LW-14)+'px"><i></i>'+C.tracks[t]+'</p></div>';top+=h});
 html+='</div><i class="x-cal-band" aria-hidden="true" style="left:'+LW+'px;width:'+g.cw+'px"></i><i class="x-cal-now" aria-hidden="true" style="left:'+LW+'px"></i><span class="x-cal-flag" aria-hidden="true" style="left:'+LW+'px"><span></span></span><div class="x-cal-blocks" role="group" aria-label="'+p.name+' steps" style="left:'+LW+'px">';
 var n=0;g.blocks.forEach(function(b){var s=b.s,l=g.rows[s.track].lanes[b.lane];b.y=rowTop[s.track]+l.y;b.h=l.h;
  html+='<button type="button" class="x-cal-b" data-i="'+s.i+'" aria-pressed="false" style="left:'+b.x.toFixed(1)+'px;top:'+b.y.toFixed(1)+'px;width:'+b.w.toFixed(1)+'px;height:'+b.h+'px;animation-delay:'+Math.min(180,(s.day-1)*22+s.track*6)+'ms;'+vars(s.track)+'">'
  +'<span class="x-cal-name" style="font-stretch:'+b.st+'%">'+s.short.split(' ').map(function(w){return'<span>'+esc(w)+'</span>'}).join(' ')+'</span><span class="x-cal-meta">'+IC.done+IC.review+IC.wait+(s.ai?AIM:'')+'</span></button>'});
 grid.innerHTML=html+'</div>';board.appendChild(grid);
 var byI={},box={};[].forEach.call(grid.querySelectorAll('.x-cal-b'),function(e){byI[e.dataset.i]=e});g.blocks.forEach(function(b){box[b.s.i]=b});
 geo={cw:g.cw,LW:LW,n:p.n,box:box};
 els={grid:grid,blocks:byI,cols:grid.querySelectorAll('.x-cal-cols span'),band:grid.querySelector('.x-cal-band'),now:grid.querySelector('.x-cal-now'),flag:grid.querySelector('.x-cal-flag'),ft:grid.querySelector('.x-cal-flag span')};
 if(rise)setTimeout(function(){grid.classList.remove('is-rise')},520);
 if(focus!==null&&byI[focus])byI[focus].focus({preventScroll:true})}

/* ---------- show time T ---------- */
function apply(){
 var p=P(),n=p.n,t=T,changed=false;
 D=Math.max(1,Math.min(n,Math.floor(t-.14)+1));closed=t>n+.3;
 p.steps.forEach(function(s,i){var st=stateOf(s,t),was=states[i];if(st===was)return;states[i]=st;changed=true;
  var e=els&&els.blocks[i];if(e){e.dataset.s=st;e.setAttribute('aria-label',s.full+', '+C.tracks[s.track]+', '+when(s)+', '+WORD[st].toLowerCase()+(s.ai?', AI prepares it':''))}
  if(st==='done'&&was&&anim&&anim.fly&&els)launch(s)});
 if(els){var x=Math.max(0,Math.min(n,t))*geo.cw,txt=(p.unit==='Week'?'Week ':'Day ')+D,shift='translate3d('+x.toFixed(2)+'px,0,0)';
  els.now.style.transform=shift;els.flag.style.transform=shift;if(els.ft.textContent!==txt)els.ft.textContent=txt;
  var fw=txt.length*8.3+18,flip=x<fw;els.flag.classList.toggle('is-flip',flip);
  /* a column number under the flag steps out of the way */
  for(var c=0;c<n;c++){var mid=(c+.5)*geo.cw,under=t>0&&(flip?mid<x+fw+6:mid>x-fw-14&&mid<x+6),el=els.cols[c],cls=(under?'is-under':'')+(c+1===D?' is-day':'');if(el.className!==cls)el.className=cls}
  els.band.style.transform='translate3d('+((D-1)*geo.cw).toFixed(2)+'px,0,0)';els.band.style.opacity=t>0?1:0}
 var k=plan+D+closed+(t>0)+(sel===null?'':sel)+nar.matches;
 if(changed||k!==key){key=k;render()}}

function chosen(list){var a=list.filter(function(s){return s.ai})[0];return sel!==null?sel:(a||list[0]||{}).i}
function render(){
 var p=P(),stats={done:0,review:0,wait:0,ai:0};
 p.steps.forEach(function(s,i){stats[states[i]]++;if(states[i]==='done'&&s.ai)stats.ai++});
 /* days */
 var lab=p.unit+' '+D+' of '+p.n;if(daylabel.textContent!==lab)daylabel.textContent=lab;
 [].forEach.call(dayrow.children,function(b,k){var on=k+1===D&&T>0;b.setAttribute('aria-pressed',on);b.classList.toggle('is-past',k+1<D)});
 if(nar.matches){var cur=dayrow.children[D-1];if(cur){var l=cur.offsetLeft-dayrow.offsetLeft;if(l<dayrow.scrollLeft||l+44>dayrow.scrollLeft+dayrow.clientWidth)dayrow.scrollLeft=l-dayrow.clientWidth/2+22}}
 /* counts */
 ['done','review','wait','ai'].forEach(function(k){var e=root.querySelector('.x-cal-counts [data-k='+k+'] dd');if(e.textContent!==String(stats[k]))e.textContent=stats[k]});
 var d=stats.done,a=stats.ai,line=!d?'No task is finished yet.':d===1?(a?'The 1 finished task was prepared by AI and approved by a person.':'The 1 finished task was done by people only.'):!a?'None of the '+d+' finished tasks was prepared by AI.':a===d?'All '+d+' finished tasks were prepared by AI and approved by a person.':a+' of the '+d+' finished tasks '+(a===1?'was':'were')+' prepared by AI and approved by a person.';
 if(sentence.textContent!==line)sentence.textContent=line;
 drawPanel(stats);if(nar.matches)drawOver(stats);drawFolder();
 if(els){var list=today(),c=chosen(list);p.steps.forEach(function(s,i){els.blocks[i].setAttribute('aria-pressed',i===c)})}
 button()}
function today(){return P().steps.filter(function(s){return s.day<=D&&D<=s.end}).sort(function(a,b){return a.track-b.track||a.i-b.i})}
function title(){var y=P().unit==='Week';return closed?'All steps are done':'In review '+(y?'in week ':'on day ')+D}
function drawPanel(){
 var list=today(),h='<h3 class="x-cal-ph">'+title()+'</h3>';
 if(nar.matches){h+='<div class="x-cal-groups">';
  C.tracks.forEach(function(tr,t){var g=list.filter(function(s){return s.track===t});if(!g.length)return;
   h+='<div class="x-cal-group" style="'+vars(t)+'"><h4><i></i>'+tr+'</h4>'+g.map(function(s){var st=states[s.i];return'<div class="x-cal-card" data-s="'+st+'"><h5>'+esc(s.full)+'</h5><p class="x-cal-cs">'+IC[st]+WORD[st]+'</p><p>Owner: '+esc(s.who)+'</p><p>'+(s.ai?AIM+'<span>AI prepares: '+esc(s.ai)+'</span>':'Done by people only')+'</p></div>'}).join('')+'</div>'});
  panel.innerHTML=h+'</div>';
  /* while it plays the cards may only grow, so the page below them does not jump up and down */
  if(anim&&(anim.play||anim.auto)){var hh=panel.offsetHeight;if(hh>tall){tall=hh;panel.style.minHeight=hh+'px'}}return}
 var c=chosen(list),inList=list.some(function(s){return s.i===c}),had=panel.contains(document.activeElement)?document.activeElement.dataset.i:null;
 var item=function(s,out){var st=states[s.i],open=s.i===c;return'<li class="'+(open?'is-open':'')+(out?' is-out':'')+'" style="'+vars(s.track)+'"><button type="button" class="x-cal-row" data-i="'+s.i+'" aria-expanded="'+open+'">'+IC[st]+'<span>'+esc(s.short)+'<span class="vh">, '+C.tracks[s.track]+', '+WORD[st].toLowerCase()+'</span></span>'+(s.ai?AIM:'')+'</button>'
  +(open?'<div class="x-cal-more"><h4>'+esc(s.full)+'</h4>'+(out?'<p class="x-cal-state">'+WORD[st]+', '+when(s)+'</p>':'')+'<dl><div><dt>Owner</dt><dd>'+esc(s.who)+'</dd></div><div><dt>AI prepares</dt><dd>'+(s.ai?AIM+esc(s.ai):'Done by people only')+'</dd></div><div><dt>Leaves behind</dt><dd>'+esc(s.paper)+'</dd></div></dl></div>':'')+'</li>'};
 h+='<ul class="x-cal-list">'+(!inList&&c!==undefined?item(P().steps[c],true):'')+list.map(function(s){return item(s)}).join('')+'</ul>';
 panel.innerHTML=h;
 if(had!==null&&had!==undefined){var b=panel.querySelector('[data-i="'+had+'"]');if(b)b.focus({preventScroll:true})}}
function drawOver(st){
 var p=P(),cols='grid-template-columns:repeat('+p.n+',minmax(0,1fr))';
 var h='<div class="x-cal-or is-head"><p>'+p.unit+'</p><div class="x-cal-cells" style="'+cols+'">'+Array.apply(null,Array(p.n)).map(function(_,k){/* on a phone twelve numbers do not fit: every other one shows, always including the chosen week */
  return'<b'+(k+1===D&&T>0?' class="is-today"':p.n>10&&tiny.matches&&(k+1-D)%2?' class="is-skip"':'')+'>'+(k+1)+'</b>'}).join('')+'</div></div>';
 C.tracks.forEach(function(tr,t){h+='<div class="x-cal-or" style="'+vars(t)+'"><p><i></i>'+tr+'</p><div class="x-cal-cells" style="'+cols+'">'+p.steps.filter(function(s){return s.track===t}).map(function(s){return'<i data-s="'+states[s.i]+'" style="grid-column:'+s.day+'/'+(s.end+1)+'"></i>'}).join('')+'</div></div>'});
 over.innerHTML=h;over.setAttribute('aria-label','The whole plan: '+st.done+' done, '+st.review+' in review, '+st.wait+' waiting')}
function drawFolder(){
 var p=P(),done=p.steps.filter(function(s){return states[s.i]==='done'&&!pending[s.i]}).sort(order),n=done.length,k=plan+n;
 if(k===shownDocs)return;shownDocs=k;
 docs.innerHTML='<b>'+n+'</b> <span>'+(n===1?'document':'documents')+'</span>';
 names.innerHTML=n?done.slice(-3).reverse().map(function(s){return'<li>'+esc(s.paper)+'</li>'}).join(''):'<li>No documents yet</li>';
 folder.dataset.pages=n?Math.ceil(n/p.steps.length*5):0}

/* ---------- a finished step sends its document to the audit file ---------- */
function where(){if(!els)return;var w=wrap.getBoundingClientRect(),g=els.grid.getBoundingClientRect(),f=folder.querySelector('.x-cal-front').getBoundingClientRect();
 fly={x:g.left-w.left+1+geo.LW,y:g.top-w.top+1+HEAD,fx:f.left-w.left+f.width*.62,fy:f.top-w.top+12}}
function launch(s){
 if(S.still||nar.matches||!fly||!wrap.animate){bump();return}
 var b=geo.box[s.i],x0=fly.x+b.x+Math.min(b.w,geo.cw)/2,y0=fly.y+b.y+b.h/2,x2=fly.fx+(s.track-2.5)*10,y2=fly.fy,x1=x0+(x2-x0)*.55,y1=Math.min(y0,y2)-70,k=[];
 for(var j=0;j<=14;j++){var u=j/14,v=1-u;k.push({transform:'translate3d('+(v*v*x0+2*v*u*x1+u*u*x2).toFixed(1)+'px,'+(v*v*y0+2*v*u*y1+u*u*y2).toFixed(1)+'px,0) rotate('+(u*14-4).toFixed(1)+'deg) scale('+(1.15-u*.3).toFixed(2)+')',opacity:j===0?0:1,offset:u})}
 var e=document.createElement('i');e.className='x-cal-fly';e.setAttribute('aria-hidden','true');e.innerHTML='<svg viewBox="0 0 15 19"><path d="M1 1h8.500L14 5.500V18H1z"/><path d="M9.500 1v4.500H14M4 10h7M4 13.500h5"/></svg>';wrap.appendChild(e);
 pending[s.i]=true;var a=e.animate(k,{duration:820,delay:s.track*30,easing:'cubic-bezier(.5,0,.4,1)',fill:'both'}),f={a:a,e:e};flights.push(f);
 a.onfinish=function(){e.remove();flights.splice(flights.indexOf(f),1);delete pending[s.i];drawFolder();bump()}}
function bump(){if(!S.still&&folder.animate)folder.querySelector('.x-cal-front').animate([{transform:'none'},{transform:'translateY(3px)'},{transform:'none'}],{duration:240,easing:'ease-out'})}
function ground(){flights.forEach(function(f){f.a.onfinish=null;f.a.cancel();f.e.remove()});flights=[];pending={};shownDocs=null}

/* ---------- movement ---------- */
function button(){var on=!!(anim&&anim.play),t=on?'Pause':closed?'Play again':'Play the close',s=play.querySelector('span');play.dataset.state=on?'pause':'play';if(s.textContent!==t)s.textContent=t}
function go(to,dur,o){anim={from:T,to:to,e:0,dur:dur,fly:to>T,play:o==='play',auto:o==='auto'};if(anim.fly&&!nar.matches)where();button()}
function jump(to){anim=null;ground();settle();T=to;key='';apply()}
function tick(t,dt){if(!anim)return;anim.e+=dt;var u=Math.min(1,anim.e/anim.dur),q=anim.play||anim.auto?u*.35+u*u*(3-2*u)*.65:S.io(u);
 T=anim.from+(anim.to-anim.from)*q;if(u>=1){T=anim.to;apply();anim=null;button()}else apply()}
S.scene(root,{tick:tick,draw:function(){apply()}});

/* the first time the calendar is in view, the month plays up to working day 4 */
function first(){if(started)return;started=true;if(S.still)return jump(REST[plan]);go(REST[plan],5,'auto')}
var seen=new IntersectionObserver(function(e){if(e.some(function(x){return x.isIntersecting&&x.intersectionRatio>=.5})){seen.disconnect();first()}},{threshold:[.5,.75]});
seen.observe(board);seen.observe(over);

/* ---------- what the visitor does ---------- */
function announce(d){var a=C.at(plan,d);say.textContent=P().unit+' '+d+' of '+P().n+'. '+a.done+' done, '+a.review+' in review, '+a.wait+' waiting.'}
root.addEventListener('change',function(e){if(e.target.name!=='x-cal-plan')return;plan=e.target.value;started=true;anim=null;ground();settle();sel=null;T=REST[plan];build(true);apply();announce(D)});
dayrow.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var d=+b.dataset.day;started=true;sel=null;settle();
 if(S.still||Math.abs(d-T)<.01)jump(d);else{if(anim&&anim.fly&&d<T)ground();go(d,Math.min(1.2,.45+Math.abs(d-T)*.14))}
 announce(d)});
play.addEventListener('click',function(){started=true;
 if(anim&&anim.play){anim=null;button();return}
 var n=P().n,end=n+.45;if(closed)jump(0);sel=null;
 go(end,Math.max(1.6,DUR[plan]*Math.min(1,(end-T)/(end-REST[plan]))),'play')});
var pick=function(e){var b=e.target.closest('[data-i]');if(!b)return;started=true;if(anim&&anim.auto)jump(REST[plan]);else anim=null;sel=+b.dataset.i;key='';apply()};
board.addEventListener('click',pick);panel.addEventListener('click',pick);

S.onStill(function(v){if(!v)return;var to=!started?REST[plan]:anim?(anim.play?D:anim.to):T;started=true;jump(to)});

/* ---------- size ---------- */
var width=0,wasNar=null;
function size(force){var w=wrap.clientWidth;if(!force&&w===width&&wasNar===nar.matches)return;width=w;wasNar=nar.matches;ground();settle();build(false);apply();if(anim&&anim.fly)where()}
size();
var rt;new ResizeObserver(function(){clearTimeout(rt);rt=setTimeout(size,80)}).observe(wrap);
if(document.fonts){var refit=function(){cache={};size(true)};document.fonts.load('600 14px Archivo').then(function(){return document.fonts.ready}).then(refit,function(){})}
})();
