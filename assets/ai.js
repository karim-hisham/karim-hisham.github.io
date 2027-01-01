/* Chapter 4, AI integration: the drifting objects, the hanging cards and the scripted question sheet */
(function(){
'use strict';
var S=window.SITE,D=window.DATA,root=document.getElementById('ai');
if(!S||!D||!root)return;
var $=S.$,$$=S.$$,F=D.F,clamp=S.clamp,lerp=S.lerp,smooth=S.smooth;

/* ================= A. type wall ================= */
var wall=$('.x-ai-wall',root),stage=$('.x-ai-stage',root),type=$('.x-ai-type',stage),lines=$$('.x-ai-line',type),verbs=$$('.x-ai-verbs li',stage),room=$('.x-ai-room path',stage),shades=$$('.x-ai-shade',stage);
var W=0,H=0,floorY=0,p=0,time=0,phone=false,form='wide',keep=[],barH=76,DRIFT=[.045,-.03,.024,-.055];
var texts=['.x-ai-head','.x-ai-verbs','.x-ai-lede'].map(function(q){return $(q,stage)});
/* each object: size, content radius and turn; then for wide screens, phones and upright tablets:
   centre at the start of the scroll, centre at the end, size, and the place it rests when movement is paused (shares of the stage) */
var OBJ={
 knot:{max:360,rad:.44,r:[-8,16],f:0,
   wide:[[.885,.45],[.66,.58],.25,[.885,.44]],phone:[[.76,.35],[.68,.50],.50,[.76,.345]],upright:[[.74,.30],[.60,.56],.40,[.75,.31]]},
 coin:{max:320,rad:.45,r:[0,10],f:0,
   wide:[[.53,.222],[.36,.62],.15,[.56,.22]],phone:[[.60,.74],[.30,.62],.24,[.72,.70]],upright:[[.66,.755],[.34,.62],.20,[.66,.76]]},
 hammer:{max:470,rad:.43,r:[37,-4],f:0,
   wide:[[.185,.535],[.43,.28],.255,[.19,.535]],phone:[[.73,.565],[.57,.29],.48,[.75,.575]],upright:[[.30,.255],[.64,.38],.36,[.32,.26]]},
 clip:{max:280,rad:.40,r:[-6,-34],f:0,
   wide:[[.91,.71],[.81,.40],.15,[.915,.69]],phone:[[.14,.76],[.36,.66],.24,[.16,.74]],upright:[[.13,.73],[.38,.64],.19,[.14,.73]]},
 check:{max:240,rad:.41,r:[-10,14],f:0,
   wide:[[.275,.80],[.50,.86],.13,[.37,.20]],phone:[[.24,.805],[.62,.805],.27,[.26,.805]],upright:[[.30,.80],[.64,.80],.20,[.34,.80]]}
};
var objs=$$('.x-ai-obj',stage).map(function(el,i){
 var name=el.className.match(/x-ai-o-(\w+)/)[1],o=OBJ[name];
 return{el:el,name:name,o:o,i:i,cv:$('canvas',el),img:null,key:'',size:0,shown:true,shade:shades[i]};
});

function drawSprite(x,frame){
 if(!x.img||!x.img.complete||!x.img.naturalWidth)return;
 var f=((frame%24)+24)%24,a=Math.floor(f),m=Math.round(smooth(clamp((f-a-.3)/.4))*6)/6,key=a+':'+m;
 if(key===x.key)return;x.key=key;x.el.classList.add('live');
 var g=x.cv.getContext('2d'),b=(a+1)%24,s=320;
 g.globalCompositeOperation='source-over';g.clearRect(0,0,s,s);
 g.globalAlpha=1-m;g.drawImage(x.img,(a%6)*s,Math.floor(a/6)*s,s,s,0,0,s,s);
 if(m>0){g.globalCompositeOperation='lighter';g.globalAlpha=m;g.drawImage(x.img,(b%6)*s,Math.floor(b/6)*s,s,s,0,0,s,s)}
 g.globalAlpha=1;
}
/* the turn sheets are the heavy pictures: fetched only when the chapter is close and movement is allowed */
var near=false;
function loadSheets(){if(S.still||!near)return;objs.forEach(function(x){
 if(!x.cv||x.img||!x.shown)return;
 var im=new Image();im.decoding='async';im.onload=function(){x.key='';place()};im.src=x.el.getAttribute('data-sheet');x.img=im;
})}

function place(){
 if(!W)return;
 var still=S.still,q=still?0:p;
 /* the left lines move right and the right lines move left, at two speeds */
 var dw=phone?.6:1;
 for(var i=0;i<lines.length;i++)lines[i].style.transform='translate3d('+(q*DRIFT[i]*W*dw).toFixed(1)+'px,0,0)';
 for(i=0;i<verbs.length;i++){var on=still||p>=.035+i*.135;if(on!==verbs[i].classList.contains('on'))verbs[i].classList.toggle('on',on)}
 for(i=0;i<objs.length;i++){
  var x=objs[i];if(!x.shown)continue;
  var o=x.o,g=o[form],A=g[0],B=g[1],cx,cy,rot,t=still?0:time,k=x.i*1.7;
  if(still){cx=g[3][0]*W;cy=g[3][1]*H;rot=o.r[0]*.9}
  else{cx=lerp(A[0],B[0],p)*W+Math.sin(t*.23+k)*W*.006;cy=lerp(A[1],B[1],p)*H+Math.sin(t*.37+k*2.1)*H*.012;rot=lerp(o.r[0],o.r[1],p)+Math.sin(t*.29+k)*3.5}
  /* no object may cross the title, the verbs, the lines at the bottom left or the header */
  var rr=x.size*o.rad+18;
  for(var j=0;j<keep.length;j++){var z=keep[j],dx=cx-clamp(cx,z.l,z.r),dy=cy-clamp(cy,z.t,z.b),dd=Math.sqrt(dx*dx+dy*dy);
   if(dd>=rr)continue;if(dd>.5){cx+=dx/dd*(rr-dd);cy+=dy/dd*(rr-dd)}else cy=z.t<H/2?z.b+rr:z.t-rr}
  cy=Math.max(cy,barH+x.size*o.rad*.9);
  x.el.style.transform='translate3d('+(cx-x.size/2).toFixed(1)+'px,'+(cy-x.size/2).toFixed(1)+'px,0) rotate('+rot.toFixed(2)+'deg)';
  if(x.cv){if(still){if(x.key!=='still'){x.key='still';x.el.classList.remove('live')}}else drawSprite(x,o.f+(x.name==='coin'?t*3.4+p*22:t*4.2+p*16))}
  /* a contact shadow only when the object comes near the floor */
  var low=clamp(1-(floorY-(cy+x.size*.3))/(H*.08));
  x.shade.style.opacity=(low*.9).toFixed(3);
  if(low>0)x.shade.style.transform='translate3d('+cx.toFixed(1)+'px,'+Math.max(cy+x.size*.43,floorY+H*.035).toFixed(1)+'px,0) scale('+(x.size/210*(0.8+low*.2)).toFixed(3)+',1)';
 }
}

/* the white tiled room: one vanishing point, back wall, floor and two side walls */
function drawRoom(){
 var cx=W/2,hz=H*.52,yb=H*.80,xl=W*.07,xr=W*.93,t=Math.max(64,(xr-xl)/(phone?5:12)),n=Math.max(1,Math.round((xr-xl)/t)),d='',i,k,y,x;
 t=(xr-xl)/n;floorY=yb;
 var line=function(a,b,c,e){d+='M'+a.toFixed(1)+' '+b.toFixed(1)+'L'+c.toFixed(1)+' '+e.toFixed(1)};
 for(i=0;i<=n;i++){x=xl+i*t;line(x,0,x,yb);var m=(H-hz)/(yb-hz);line(x,yb,cx+(x-cx)*m,H)}
 for(y=yb;y>0;y-=t)line(xl,y,xr,y);
 var depth=8.5,prev=1;
 for(k=1;k<8;k++){var s=depth/(depth-k);y=hz+(yb-hz)*s;var a=cx+(xl-cx)*s,b=cx+(xr-cx)*s;
  if(y<H+2||a>0){line(Math.max(0,a),y,Math.min(W,b),y)}
  if(a>0){line(a,0,a,y);line(b,0,b,y)}
  prev=s}
 for(y=yb;y>-H;y-=t){var sx=(cx-0)/(cx-xl),yy=hz+(y-hz)*sx;line(xl,y,0,yy);line(xr,y,W,yy)}
 line(xl,yb,xr,yb);
 room.setAttribute('d',d);
 room.ownerSVGElement.setAttribute('viewBox','0 0 '+W+' '+H);
}
/* the widest line must fit between the margins, with room for its drift */
function fitType(){
 type.style.fontSize='';
 var avail=type.clientWidth,size=parseFloat(getComputedStyle(type).fontSize),scale=1;
 lines.forEach(function(l,i){var parts=$$('span',l),w=phone&&parts.length>1?Math.max(parts[0].offsetWidth,parts[1].offsetWidth):l.offsetWidth;
  /* the line must still be inside the frame at the far end of its drift */
  var room=avail-Math.abs(DRIFT[i])*W*(phone?.25:1);scale=Math.min(scale,room/w)});
 if(scale<1)type.style.fontSize=(size*scale).toFixed(2)+'px';
}
function layout(){
 W=stage.clientWidth;H=stage.clientHeight;phone=innerWidth<=600;form=phone?'phone':H>W*1.05?'upright':'wide';
 fitType();drawRoom();
 var sr=stage.getBoundingClientRect();barH=phone?64:76;
 keep=texts.map(function(el){var r=el.getBoundingClientRect();return{l:r.left-sr.left,r:r.right-sr.left,t:r.top-sr.top,b:r.bottom-sr.top}});
 var unit=form==='wide'?Math.min(W,H*1.6):W;
 objs.forEach(function(x){
  x.shown=!(phone&&(x.name==='coin'||x.name==='clip'));
  x.el.style.display=x.shown?'':'none';x.shade.style.display=x.shown?'':'none';
  x.size=Math.round(Math.min(x.o.max,x.o[form][2]*unit));
  x.el.style.width=x.el.style.height=x.size+'px';
 });
 place();
}
S.scene(stage,{init:function(){near=true;layout();loadSheets();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(layout)},
 resize:function(){layout();loadSheets()},tick:function(t){time=t;place()},draw:function(){place()}});
S.progress(wall,function(v){p=v;
 /* once the stage lets go it scrolls under the header, which then needs a solid ground */
 if(v>=.999){wall.setAttribute('data-tone','light');wall.setAttribute('data-bar','#fafafa')}else{wall.removeAttribute('data-tone');wall.removeAttribute('data-bar')}
 if(W)place();
});
S.onStill(function(){objs.forEach(function(x){x.key=''});requestAnimationFrame(function(){layout();loadSheets();S.mark()})});

/* ================= B. cards ================= */
var cards=$$('.x-ai-card',root);
/* the two sentences of the fifth card come from the data, then type one letter at a time */
var wk=D.move(D.WEEKS[11],D.WEEKS[12]),tot=function(k){return D.sum(wk,k)};
var W1={open:tot('open'),inv:tot('inv'),rec:tot('rec'),cn:tot('cn'),close:tot('close')};W1.change=W1.close-W1.open;
(function(){
 var say=$$('.x-ai-d5 [data-say]',root);if(say.length<2)return;
 var s=['Receivables '+(W1.change<=0?'fell ':'rose ')+F.k(Math.abs(W1.change))+'.',W1.rec>=W1.inv?'Collections led.':'New invoices led.'],n=0;
 say.forEach(function(el,j){el.textContent='';s[j].split(' ').forEach(function(word,w){
  if(w)el.appendChild(document.createTextNode(' '));
  var nw=document.createElement('span');nw.style.whiteSpace='nowrap';
  word.split('').forEach(function(c){var i=document.createElement('i');i.textContent=c;i.style.setProperty('--i',n++);nw.appendChild(i)});el.appendChild(nw)})});
})();
if('IntersectionObserver' in window){
 var seen=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');seen.unobserve(e.target)}})},{rootMargin:'0px 0px -8% 0px'});
 var live=new IntersectionObserver(function(es){es.forEach(function(e){e.target.classList.toggle('on',e.isIntersecting)})});
 /* observe the list item's place, not the sliding card */
 cards.forEach(function(c){seen.observe(c);live.observe(c)});
 var pend=$('.x-ai-pendant',root);
}else cards.forEach(function(c){c.classList.add('in')});
/* keyboard or a jump straight to a later part must never leave a card hidden */
S.progress($('.x-ai-cards',root),function(){cards.forEach(function(c){if(!c.classList.contains('in')&&c.getBoundingClientRect().top<innerHeight*.9)c.classList.add('in')})});

/* ================= C. ask ================= */
var sheet=$('.x-ai-sheet',root),asked=$('.x-ai-asked',sheet),ans=$('.x-ai-answer',sheet),said=$('.x-ai-live',sheet),proof=$('.x-ai-proof',sheet),used=$('.x-ai-used ul',sheet),usedHead=$('.x-ai-used h5',sheet),buttons=$$('.x-ai-qs button',root),report=$('.x-ai-report',sheet);
var k=F.k,names=D.SEG,sumOf=function(a,f){return a.reduce(function(s,x){return s+f(x)},0)};
var chip=function(no,tip){return'<li><span tabindex="0" data-tip="'+tip+'">'+no+'</span></li>'};
var rect=function(x,y,w,h,c){return'<rect x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" width="'+w.toFixed(1)+'" height="'+Math.max(1,h).toFixed(1)+'" fill="'+c+'"/>'};
var text=function(x,y,s,a,cls,wt){return'<text x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'"'+(a?' text-anchor="'+a+'"':'')+(cls?' class="'+cls+'"':'')+(wt?' font-weight="'+wt+'"':'')+'>'+s+'</text>'};

function q1(){
 var a=D.WEEKS[11],z=D.WEEKS[12];
 var top=D.INV.filter(function(v){return v.paid!==null&&v.paid>a&&v.paid<=z}).map(function(v){return{v:v,got:v.amt-(v.cn&&v.cnDate<v.paid?v.cn:0)}}).sort(function(x,y){return y.got-x.got}).slice(0,3);
 var seg=wk.slice().sort(function(x,y){return y.rec-x.rec}).slice(0,2);
 var t='Receivables went '+(W1.change<=0?'down':'up')+' by '+k(Math.abs(W1.change))+', from '+k(W1.open)+' to '+k(W1.close)+'. In the week to '+F.day(z)+', '+k(W1.inv)+' was invoiced, '+k(W1.rec)+' was collected and '+(W1.cn?k(W1.cn)+' was credited':'nothing was credited')+'. '+names[seg[0].seg]+' paid the most, '+k(seg[0].rec)+', followed by '+names[seg[1].seg]+' with '+k(seg[1].rec)+'.';
 return{t:t,
  proof:function(w){
   var steps=[['Opening',0,W1.open,1],['Invoiced',W1.open,W1.open+W1.inv,0,'+'+k(W1.inv),'var(--d3)'],['Collected',W1.open+W1.inv,W1.open+W1.inv-W1.rec,0,k(-W1.rec),'var(--d2)']];
   if(W1.cn)steps.push(['Credited',W1.close+W1.cn,W1.close,0,k(-W1.cn),'var(--d1)']);
   steps.push(['Closing',0,W1.close,1]);
   var h=176,base=h-24,top0=22,hi=W1.open+W1.inv,lo=Math.min(W1.open,W1.close,W1.open+W1.inv-W1.rec),floor=lo-(hi-lo)*.9,y=function(v){return base-(v-floor)/(hi-floor)*(base-top0)};
   var cw=w/steps.length,bw=Math.min(66,cw*.62),g='';
   steps.forEach(function(s,i){var cx=cw*i+cw/2,x=cx-bw/2;
    if(s[3]){var yy=y(s[2]);g+=rect(x,yy,bw,base-yy,'var(--ink)');
     /* the totals are cut: the scale does not start at nought */
     g+='<path d="M'+(x-3)+' '+(base-11)+'l'+(bw+6)+' -6" stroke="#fff" stroke-width="4" fill="none"/>';
     g+=text(cx,yy-7,k(s[2]),'middle','',700)}
    else{var y1=y(Math.max(s[1],s[2])),y2=y(Math.min(s[1],s[2]));g+=rect(x,y1,bw,y2-y1,s[5]);g+=text(cx,y1-7,s[4],'middle','',600)}
    if(i<steps.length-1){var ly=y(s[2]);g+='<path d="M'+(x+bw)+' '+ly.toFixed(1)+'H'+(cx+cw-bw/2).toFixed(1)+'" stroke="#8b96a1" stroke-dasharray="2 3"/>'}
    g+=text(cx,h-2,s[0],'middle','soft')});
   g+='<path d="M0 '+base+'H'+w+'" stroke="var(--line)"/>';
   return'<svg viewBox="0 0 '+w+' '+h+'" height="'+h+'" role="img" aria-label="Opening '+k(W1.open)+', invoiced '+k(W1.inv)+', collected '+k(W1.rec)+', closing '+k(W1.close)+'">'+g+'</svg>'+
    '<table><caption>Largest receipts of the week</caption><thead><tr><th scope="col">Invoice</th><th scope="col">Customer</th><th scope="col" class="wide">Segment</th><th scope="col" class="r">Received</th></tr></thead><tbody>'+
    top.map(function(x){return'<tr><td>'+x.v.no+'</td><td>Customer '+x.v.c+'</td><td class="wide">'+names[x.v.seg]+'</td><td class="r">'+k(x.got)+'</td></tr>'}).join('')+'</tbody></table>'},
  used:top.map(function(x){return chip(x.v.no,'Customer '+x.v.c+', received '+k(x.got)+' on '+F.date(x.v.paid))}).join('')};
}
function q2(){
 var late=D.open().filter(function(o){return o.status===0&&o.late>0});
 var top=late.slice().sort(function(a,b){return b.late*b.bal-a.late*a.bal}).slice(0,5);
 var s5=sumOf(top,function(o){return o.bal}),all=sumOf(late,function(o){return o.bal}),mx=Math.max.apply(0,top.map(function(o){return o.late}));
 return{roomy:true,t:'Start with these five, ordered by days late times amount. Together they come to '+k(s5)+' of the '+k(all)+' that active customers have overdue. Customers on hold or in dispute are left out.',
  proof:function(){return'<table class="roomy" style="margin-top:0"><caption>Five to chase first</caption><thead><tr><th scope="col">Invoice</th><th scope="col">Customer</th><th scope="col" class="r">Days late</th><th scope="col" class="r">Amount</th></tr></thead><tbody>'+
   top.map(function(o){return'<tr><td>'+o.no+'</td><td>Customer '+o.c+'</td><td class="r"><i class="late" style="width:'+Math.round(o.late/mx*64)+'px"></i>'+o.late+'</td><td class="r">'+k(o.bal)+'</td></tr>'}).join('')+
   '</tbody><tfoot><tr><td colspan="3">Together</td><td class="r">'+k(s5)+'</td></tr></tfoot></table>'},
  used:top.map(function(o){return chip(o.no,'Customer '+o.c+', due '+F.date(o.due)+', '+o.late+' days late')}).join('')};
}
function q3(){
 var a=D.cash(),b=D.cash({late:14}),min=a.floor,week=function(c){return'week '+c.lowWeek};
 var gap=function(v){return v>=min?k(v-min)+' above':k(min-v)+' below'};
 var t=(a.low>=min?'Yes, on the current pattern. ':'No. ')+'The lowest point is '+week(a)+', ending '+F.day(a.weeks[a.lowWeek-1])+', at '+k(a.low)+', which is '+gap(a.low)+' the minimum of '+k(min)+'. If customers pay 14 days later, the low is '+k(b.low)+' in '+week(b)+', '+gap(b.low)+' the minimum.';
 var big=D.open().filter(function(o){return o.inv.paid!==null&&o.inv.paid<=a.weeks[12]}).sort(function(x,y){return y.bal-x.bal}).slice(0,4);
 return{t:t,
  proof:function(w){
   var h=290,l=46,r=8,top0=14,base=h-28,hi=Math.ceil(Math.max.apply(0,a.close.concat(b.close))/5e5)*5e5,lo=0;
   var X=function(i){return l+(w-l-r)*i/12},Y=function(v){return base-(v-lo)/(hi-lo)*(base-top0)},g='';
   for(var v=lo;v<=hi;v+=5e5){g+='<path d="M'+l+' '+Y(v).toFixed(1)+'H'+(w-r)+'" stroke="var(--mist)"/>'+text(l-8,Y(v)+5,F.n(v/1000),'end','soft')}
   [0,4,8,12].forEach(function(i){g+=text(X(i),h-4,F.day(a.weeks[i]),i===0?'start':i===12?'end':'middle','soft')});
   g+='<path d="M'+l+' '+Y(min).toFixed(1)+'H'+(w-r)+'" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="6 5"/>';
   var path=function(c,col){return'<path d="M'+c.close.map(function(v,i){return X(i).toFixed(1)+' '+Y(v).toFixed(1)}).join('L')+'" fill="none" stroke="'+col+'" stroke-width="2.5" stroke-linejoin="round"/>'};
   g+=path(a,'var(--ink)')+path(b,'var(--d1)');
   [[a,'var(--ink)',24],[b,'var(--d1)',22]].forEach(function(s){var i=s[0].lowWeek-1;g+='<circle cx="'+X(i).toFixed(1)+'" cy="'+Y(s[0].low).toFixed(1)+'" r="5" fill="'+s[1]+'" stroke="#fff" stroke-width="2"/>'+text(X(i),Y(s[0].low)+s[2],k(s[0].low),'middle','',700)});
   return'<p class="x-ai-key"><span style="--c:var(--ink)"><i></i>Current pattern</span><span style="--c:var(--d1)"><i></i>Paid 14 days later</span><span style="--c:var(--ink)"><i class="dash"></i>Minimum '+k(min)+'</span></p>'+
    '<svg viewBox="0 0 '+w+' '+h+'" height="'+h+'" role="img" aria-label="Closing cash over 13 weeks. Lowest '+k(a.low)+' on the current pattern and '+k(b.low)+' if paid 14 days later. Minimum '+k(min)+'">'+g+'</svg>'},
  used:big.map(function(o){return chip(o.no,'Customer '+o.c+', '+k(o.bal)+', expected '+F.date(o.inv.paid))}).join('')};
}

var answers=[q1(),q2(),q3()],current=0,typed=0,typing=false,shownText='',started=false,widthWas=0;
var done=document.createElement('span'),rest=document.createElement('span');rest.className='to';ans.textContent='';ans.appendChild(done);ans.appendChild(rest);
function type_(n){done.textContent=shownText.slice(0,n);rest.textContent=shownText.slice(n)}
function finish(){typing=false;type_(shownText.length);sheet.classList.remove('typing')}
function chart(){
 widthWas=proof.clientWidth;var w=Math.max(260,Math.round(widthWas)),tallest=0;
 /* the sheet keeps one height for all three answers, so nothing below it jumps */
 proof.style.minHeight='';answers.forEach(function(a){proof.innerHTML=a.proof(w);tallest=Math.max(tallest,proof.offsetHeight)});
 proof.innerHTML=answers[current].proof(w);proof.style.minHeight=tallest+'px';
}
function show(i,animate){
 current=i;var a=answers[i];shownText=a.t;started=true;
 asked.textContent=buttons[i].textContent;said.textContent=animate?a.t:'';
 report.href='reports.html#'+['movement','aging','cash'][i];
 usedHead.textContent=i===2?'Largest open invoices in the forecast':'Invoices used';
 used.innerHTML=a.used;chart();
 if(animate&&!S.still){typed=0;typing=true;sheet.classList.add('typing');type_(0)}else finish();
}
buttons.forEach(function(b,i){b.addEventListener('click',function(){
 buttons.forEach(function(x,j){x.setAttribute('aria-pressed',j===i?'true':'false')});show(i,true);
 /* on narrow screens the sheet sits below the buttons: bring it into view */
 if(innerWidth<=1000){var r=sheet.getBoundingClientRect();if(r.top>innerHeight*.6)scrollTo({top:scrollY+r.top-innerHeight*.24,behavior:S.still?'auto':'smooth'})}
})});
/* the first answer is there from the start, and types once when the sheet first comes into view */
show(0,false);ans.setAttribute('aria-hidden','true');said.textContent=answers[0].t;
var played=false;
if('IntersectionObserver' in window){
 var first=new IntersectionObserver(function(e){if(!e[0].isIntersecting)return;first.disconnect();if(!played&&!S.still&&current===0){played=true;show(0,true);said.textContent=answers[0].t}},{rootMargin:'0px 0px -35% 0px'});
 first.observe(asked);
}
S.scene(sheet,{margin:400,
 resize:function(){if(Math.abs(proof.clientWidth-widthWas)>2)chart()},
 tick:function(t,dt){if(!typing)return;typed+=dt*170;if(typed>=shownText.length)finish();else type_(Math.floor(typed))},
 draw:function(){finish();if(Math.abs(proof.clientWidth-widthWas)>2)chart()},
 leave:function(){if(typing)finish()}});
S.onStill(function(v){if(v)finish()});
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(chart);
})();
