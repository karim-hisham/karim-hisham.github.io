/* Six numbered panels: they come together on scroll, reflow when one opens, then travel to the chapter strip. Plus the film tiles and the player. */
(function(){
'use strict';
var S=window.SITE,sec=S&&document.querySelector('.x-grid');if(!sec)return;
var $=S.$,$$=S.$$,clamp=S.clamp,lerp=S.lerp,d=document,root=d.documentElement,FILMS=window.FILMS||[];
var stage=$('.x-grid-stage',sec),area=$('.x-grid-area',sec),cells=$('.x-grid-cells',sec),atomCv=$('.x-grid-atoms',sec),cover=$('.x-grid-cover',sec),opening=sec.closest('.opening'),panels=$$('.x-grid-p',sec),strip=$('.strip');
var heads=panels.map(function(p){return $('.x-grid-h button',p)}),bodies=panels.map(function(p){return $('.x-grid-body',p)}),nums=panels.map(function(p){return $('.x-grid-num',p)});
var chrome=panels.map(function(p){return[$('.x-grid-h',p),$('.corner',p),$('.x-grid-arr',p)]});
var mids=panels.map(function(p){return parseFloat(p.style.getPropertyValue('--mid'))});
var titles=panels.map(function(p){return $('.x-grid-h .blocky',p)});
/* panel 5: a dot map of each country, and the three rows printed from the rules file */
(function(){
 var M=window.MAPS,RL=window.RULES,NS='http://www.w3.org/2000/svg';
 var topic=function(id){var t=null;if(RL)RL.topics.forEach(function(x){if(x.id===id)t=x});return t};
 var LABEL={vat:function(m,v){return'VAT '+v},tax:function(m,v){return(m==='uk'?'Corporation tax ':'Corporate tax ')+v},zakat:function(m,v){return'Zakat '+v},
  einv:function(m,v){return m==='ksa'?'E-invoicing: next wave '+v:'E-invoicing from '+(m==='uk'?v.replace(/^1 /,''):v)}};
 $$('.x-grid-mkts>li',sec).forEach(function(li){var m=li.dataset.m;
  $$('[data-r]',li).forEach(function(tag){var t=topic(tag.dataset.r);if(t&&t[m])tag.textContent=LABEL[tag.dataset.r](m,t[m].main)});
  var svg=$('.x-grid-map',li);if(!svg||!M)return;
  M.dots(m,100,76,m==='uk'?4.6:5,1).forEach(function(p){var c=document.createElementNS(NS,'circle');c.setAttribute('cx',p[0].toFixed(1));c.setAttribute('cy',p[1].toFixed(1));c.setAttribute('r',m==='uk'?1.6:1.75);svg.appendChild(c)});
 });
})();
var tiles=$$('.x-grid-tile',sec),tileCv=tiles.map(function(b){return $('canvas',b)});
var open=-1,mode='wide',cols=3,rows=2,W=0,H=0,vh=0,R=[],adv=[.68,.76,.76,.77,.76,.77],cellRects=null;
var top=0,c=1,depth=0,leave=0,flat=false,moved=false,player=null,playerOpen=false;
var o3=function(t){return 1-Math.pow(1-t,3)};
var SPLIT={wide:[.66,.8],tall:[.78,.72],phone:[1,.64]};

/* ---------------- layout ---------------- */
function measure(){
 W=area.clientWidth;H=area.clientHeight;vh=stage.clientHeight;if(!W||!H)return;
 mode=W>H*1.05?'wide':W>=600?'tall':'phone';cols=mode==='wide'?3:mode==='tall'?2:1;rows=6/cols;
 sec.dataset.mode=mode;
 var cw=(W-12-(cols-1)*6)/cols,ch=(H-12-(rows-1)*6)/rows,i;
 for(i=0;i<6;i++)R[i]={x:6+(i%cols)*(cw+6),y:6+Math.floor(i/cols)*(ch+6),w:cw,h:ch};
 /* on a short phone the closed rows stay tall enough to press */
 if(mode==='phone')SPLIT.phone[1]=clamp(1-5*46/(H-42),.5,.64);
 if(mode==='wide'){SPLIT.wide[0]=W<1120?.72:.66;SPLIT.wide[1]=H<700?.84:.8}
 var sp=SPLIT[mode],ow=(W-12-(cols-1)*6)*sp[0],oh=(H-12-(rows-1)*6)*sp[1],bx,bw,pt,pb,say,tw,tw4;
 if(mode==='wide'){bx=ow*.3;bw=Math.min(ow-bx-38,900);if(ow-bx-38>900)bx+=(ow-bx-38-900)/2;pt=Math.max(54,oh*.095);pb=Math.max(26,oh*.052);
  say=clamp(Math.min(bw*.066,oh*.062),23,54);tw=clamp(Math.min(bw*.5,(oh*.39-52)*16/9),200,500);tw4=clamp(Math.min(bw*.6,bw-232),180,440)}
 else if(mode==='tall'){bx=ow*.285;bw=ow-bx-30;pt=Math.max(70,oh*.1);pb=34;say=clamp(bw*.082,28,46);tw=Math.min(bw,Math.max(260,(oh-pt-pb-say*4.6-250)*16/9));tw4=bw}
 else{bx=46;bw=ow-bx-14;pt=84;pb=20;say=25;tw=bw;tw4=bw}
 /* a long title reaches over the content: that panel starts its content under the title */
 var tfs=mode==='phone'?22:mode==='tall'?clamp(.043*ow,23,40):clamp(.043*ow,23,50);
 sec.classList.add('x-grid-measure');
 titles.forEach(function(t,k){var size=parseFloat(getComputedStyle(t).fontSize)||20,rng=document.createRange();rng.selectNodeContents(t);var tr=panels[k].getBoundingClientRect(),sc=tr.width/(panels[k].offsetWidth||1)||1,natural=rng.getBoundingClientRect().width/sc/size;
  var right=(mode==='phone'?14:18)+natural*tfs,bottom=16+14+13+2*tfs*(mode==='phone'?1.02:.96);
  bodies[k].style.setProperty('--tt',right>bx-14?(bottom+(mode==='phone'?10:18)).toFixed(0)+'px':'0px')});
 sec.classList.remove('x-grid-measure');
 var v={'--bx':bx,'--bw':bw,'--bh':oh,'--ow':ow,'--cap':43+.12*Math.min(52,ow*.05),'--pt':pt,'--pb':pb,'--say-size':say,'--tw':tw,'--tw4':tw4};
 for(var k in v)sec.style.setProperty(k,v[k].toFixed(1)+'px');
 for(i=0;i<6;i++){var fs=parseFloat(getComputedStyle(nums[i]).fontSize);if(fs>4)adv[i]=nums[i].offsetWidth/fs}
 tracks();cellRects=null;fitBodies();sizeTiles();sizeAtoms();
}
/* every open panel must hold its content: the film gives way first, then the spacing. A small phone may scroll instead */
function fitBodies(){
 bodies.forEach(function(b){
  var fig=$('.x-grid-fig',b),over=function(){return b.scrollHeight-b.clientHeight};if(!fig)return;
  fig.style.width='';b.classList.remove('x-grid-tight','x-grid-nofig');if(over()<=0)return;
  var least=mode==='phone'?Math.max(230,fig.offsetWidth*.74):176;
  var shrink=function(){for(var k=0;k<5&&over()>0;k++){var w=fig.offsetWidth;if(w<=least)break;fig.style.width=Math.max(least,w-over()*16/9-2).toFixed(0)+'px'}};
  shrink();
  if(over()>0){b.classList.add('x-grid-tight');fig.style.width='';shrink()}
  if(over()>0&&mode==='phone'){fig.style.width='';b.classList.remove('x-grid-tight')}
  else if(over()>0){fig.style.width='';b.classList.remove('x-grid-tight');b.classList.add('x-grid-nofig');if(over()>0)b.classList.add('x-grid-tight')}
 });
 bodies.forEach(more);
}
function more(b){b.classList.toggle('x-grid-more',b.scrollHeight-b.clientHeight-b.scrollTop>4&&!b.contains(d.activeElement))}
bodies.forEach(function(b){['scroll','focusin','focusout'].forEach(function(n){b.addEventListener(n,function(){more(b)},{passive:true})})});
function tracks(){
 if(open<0){cells.style.gridTemplateColumns=cells.style.gridTemplateRows='';return}
 var sp=SPLIT[mode],col=open%cols,row=Math.floor(open/cols);
 var list=function(n,at,f){var a=[];for(var k=0;k<n;k++)a.push((n===1?100:k===at?f*100:(1-f)*100/(n-1)).toFixed(3)+'fr');return a.join(' ')};
 cells.style.gridTemplateColumns=list(cols,col,sp[0]);cells.style.gridTemplateRows=list(rows,row,sp[1]);
}
function set(i){
 if(i===open)return;var was=open;open=i;
 panels.forEach(function(p,k){var on=k===i;p.classList.toggle('is-open',on);heads[k].setAttribute('aria-expanded',on);bodies[k].inert=!on});
 tracks();
 if(i>=0){bodies[i].scrollTop=0;fitBodies();sizeTiles();tileT=FILMS[i]?FILMS[i].poster:0;tileWait=1.6;drawTile(i,tileT)}
 if(was>=0&&FILMS[was])drawTile(was,FILMS[was].poster);
}
bodies.forEach(function(b){b.inert=true});
heads.forEach(function(h,i){
 h.addEventListener('click',function(){set(open===i?-1:i)});
 h.addEventListener('keydown',function(e){var k={ArrowRight:1,ArrowLeft:-1,ArrowDown:cols,ArrowUp:-cols}[e.key];if(!k)return;e.preventDefault();var j=i+k;if(j>=0&&j<6)heads[j].focus()});
});
$$('.x-grid-x',sec).forEach(function(b,i){b.addEventListener('click',function(){set(-1);heads[i].focus({preventScroll:true})})});
d.addEventListener('keydown',function(e){if(e.key!=='Escape'||open<0||playerOpen)return;var i=open,inside=sec.contains(d.activeElement);var r=sec.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return;set(-1);if(inside)heads[i].focus({preventScroll:true})});
/* keyboard focus that lands in the grid while it is still arriving or already leaving brings it into place */
sec.addEventListener('focusin',function(e){if(playerOpen||flat||!e.target.matches(':focus-visible')||e.target.closest('dialog'))return;update();if(c<.999||depth>1.35){scrollTo({top:scrollY+sec.getBoundingClientRect().top+1,behavior:'instant'});update()}});

/* ---------------- scroll: come together, dwell, leave ---------------- */
var FROM=[[-1,0],[0,-1],[1,0],[-1,1],[0,1],[1,1]];
function stripCells(){
 if(!strip)return null;var s=strip.getBoundingClientRect(),a0=stage.getBoundingClientRect().top+area.offsetTop,out=[],i,horiz=s.width>s.height;
 if(horiz){var first=$('a',strip),hh=first?first.offsetHeight:46,cw=(s.width-42-18)/6;for(i=0;i<6;i++)out.push({x:s.left+i*(cw+3),y:s.top-a0,w:cw,h:hh,f:46})}
 else{var ch=(s.height-42-24)/6;for(i=0;i<6;i++)out.push({x:s.left,y:s.top+i*(ch+4)-a0,w:s.width,h:ch,f:58})}
 return out;
}
function numBox(i,w,h){var f=Math.max(Math.min(1.32*w,1.52*h),Math.min(1.9*w,1.15*h)),cx=mode==='phone'?.72*w:Math.min(.77*w,Math.max(.5*w,1.5*w-2*h)),nw=adv[i]*f,nh=.72*f;return{f:f,x:cx-mids[i]*f+nw/2,y:h+.035*f-nh/2}}
function fly(){
 var i,lock=S.smooth(clamp((c-.9)/.095));
 for(i=0;i<6;i++){var r=R[i],v=FROM[i],e=o3(clamp((c-i*.062)/.6));
  var ox=v[0]<0?-(r.x+r.w+30):v[0]>0?W-r.x+30:0,oy=v[1]<0?-(r.y+r.h+30):v[1]>0?(v[0]?(H-r.y)*.62:H-r.y+30):0;
  var gx=(r.x+r.w/2-W/2)*.034,gy=(r.y+r.h/2-H/2)*.034;
  panels[i].style.transform='translate3d('+(ox*(1-e)+gx*(1-lock)).toFixed(1)+'px,'+(oy*(1-e)+gy*(1-lock)).toFixed(1)+'px,0)';
 }
}
function travel(){
 if(!cellRects)cellRects=stripCells();if(!cellRects)return;
 var fade=1-clamp((leave-.05)/.2),i,k;
 /* the column nearest the strip leaves first, so the others pass into empty room */
 for(i=0;i<6;i++){var r=R[i],turn=(cols-1-i%cols)*2+Math.floor(i/cols)*.6,t=S.io(clamp((leave-.12-turn*(cols===3?.05:cols===2?.08:.04))/.62)),p=panels[i];p.style.zIndex=1+Math.round(turn*5);
  for(k=0;k<3;k++)chrome[i][k].style.opacity=fade<1?fade:'';
  if(t<=0){p.style.transform=nums[i].style.transform='';continue}
  /* on a phone the full width rows shrink first and then travel, so they never pile on each other */
  var T=cellRects[i],u=cols===1?o3(clamp(t/.5)):t,w=lerp(r.w,T.w,u),h=lerp(r.h,T.h,u),x=lerp(r.x+r.w/2,T.x+T.w/2,t)-w/2,y=lerp(r.y+r.h/2,T.y+T.h/2,t)-h/2,sx=w/r.w,sy=h/r.h;
  p.style.transform='translate3d('+(x-r.x).toFixed(2)+'px,'+(y-r.y).toFixed(2)+'px,0) scale('+sx.toFixed(5)+','+sy.toFixed(5)+')';
  var n=numBox(i,r.w,r.h),px=x+w*lerp(n.x/r.w,.5,u),py=y+h*lerp(n.y/r.h,.5,u),s=Math.exp(Math.log(T.f/n.f)*u);
  nums[i].style.transform='translate('+((px-x)/sx-n.x).toFixed(2)+'px,'+((py-y)/sy-n.y).toFixed(2)+'px) scale('+(s/sx).toFixed(5)+','+(s/sy).toFixed(5)+')';
 }
}
function rest(){panels.forEach(function(p,i){p.style.transform=nums[i].style.transform=p.style.zIndex='';chrome[i].forEach(function(e){e.style.opacity=''})})}
function forceStrip(on,near){if(!strip)return;if(near)strip.classList.add('x-grid-now');var want=on?true:undefined;if(S.strip!==want){S.strip=want;S.mark()}if(!near)strip.classList.remove('x-grid-now')}
var queued=false;function ask(){if(!queued){queued=true;requestAnimationFrame(update)}}
function update(){
 queued=false;if(!W)return;
 var r=sec.getBoundingClientRect();top=r.top;
 if(S.still){c=1;depth=0;leave=0}
 else{c=clamp(1-top/innerHeight);depth=Math.max(0,-top/vh);leave=clamp((depth-1.3)/.9)}
 area.style.transform=cover.style.transform=c<1&&!S.still?'translate3d(0,'+(-Math.max(0,top)).toFixed(1)+'px,0)':'';
 /* a solid night behind the landed panels, so that only the atoms show in the gaps. The wrapper says when nothing behind can be seen */
 cover.style.opacity=(S.still?1:clamp((c-.7)/.3)*(1-clamp(leave/.2))).toFixed(3);
 if(opening)opening.classList.toggle('is-covered',S.still?top<=1&&top>-2:c>=1&&depth<1.27);
 var flying=c<.985,leaving=leave>0,handed=leave>=1;
 sec.classList.toggle('is-flying',flying);sec.classList.toggle('is-leaving',leave>.05);sec.classList.toggle('is-handed',handed);
 /* far above the section nothing shows; keep the panels out of sight without giving up keyboard reach */
 area.style.opacity=c<=0&&!S.still?'0':'';
 if(open>=0&&(leave>.015||c<.9)&&!d.activeElement.matches('.x-grid-body :focus-visible'))set(-1);
 if(c<1){fly();moved=true;cellRects=null}
 else if(leaving){travel();moved=true}
 else if(moved){rest();moved=false;cellRects=null}
 var forced=handed&&depth<3.3;
 forceStrip(forced,!S.still&&depth>2&&depth<3.3);
 atomCv.style.opacity=c>.985&&leave<.02?'1':'0';
}
addEventListener('scroll',ask,{passive:true});
var rt;function remeasure(){clearTimeout(rt);rt=setTimeout(function(){measure();rest();moved=false;update();drawStill()},80)}
new ResizeObserver(remeasure).observe(area);addEventListener('resize',remeasure);
function flatten(first){var r=sec.getBoundingClientRect();if(S.still){if(first||r.bottom>0&&r.top>=-2)flat=true}else flat=false;sec.style.height=flat?'100svh':'';}
S.onStill(function(){flatten();rest();update();drawStill();if(S.still&&player)player.stop()});

/* ---------------- atoms running along the gaps ---------------- */
var size=panels.map(function(){return{w:0,h:0}}),ax=atomCv.getContext('2d'),atoms=[],seed=71,dpr=1;
var rnd=function(){seed=(seed*48271)%2147483647;return seed/2147483647};
var COL=['--g1','--g2','--g3','--g4','--g5','--g6'].map(function(n){return getComputedStyle(root).getPropertyValue(n).trim()||'#dff1ec'});
var sizer=new ResizeObserver(function(list){list.forEach(function(e){var i=panels.indexOf(e.target),b=e.borderBoxSize&&e.borderBoxSize[0];size[i]=b?{w:b.inlineSize,h:b.blockSize}:{w:e.target.offsetWidth,h:e.target.offsetHeight}});if(S.still)drawAtoms()});
panels.forEach(function(p){sizer.observe(p)});
var running=false;
function lines(){var xs=[3],ys=[3],a=6,i;for(i=0;i<cols;i++){a+=size[i].w;xs.push(a+3);a+=6}a=6;for(i=0;i<rows;i++){a+=size[i*cols].h;ys.push(a+3);a+=6}return[xs,ys]}
function neighbours(n){var out=[];if(n[0]>0)out.push([n[0]-1,n[1]]);if(n[0]<cols)out.push([n[0]+1,n[1]]);if(n[1]>0)out.push([n[0],n[1]-1]);if(n[1]<rows)out.push([n[0],n[1]+1]);return out}
function step(a){var back=a.a;a.a=a.b;var o=neighbours(a.a).filter(function(n){return n[0]!==back[0]||n[1]!==back[1]});a.b=o[Math.floor(rnd()*o.length)]||back}
function sizeAtoms(){
 dpr=Math.min(devicePixelRatio||1,1.5);atomCv.width=Math.round(W*dpr);atomCv.height=Math.round(H*dpr);seed=71;atoms=[];
 for(var i=0;i<16;i++){var n=[Math.floor(rnd()*(cols+1)),Math.floor(rnd()*(rows+1))],o=neighbours(n),a={a:n,b:o[Math.floor(rnd()*o.length)],u:rnd(),v:55+rnd()*75,c:COL[i%6]};atoms.push(a)}
}
function drawAtoms(dt){
 if(!ax||!size[0].w)return;ax.setTransform(dpr,0,0,dpr,0,0);ax.clearRect(0,0,W,H);
 var L=lines(),xs=L[0],ys=L[1];
 atoms.forEach(function(a){
  if(a.a[0]>cols||a.a[1]>rows||a.b[0]>cols||a.b[1]>rows)return;
  var x0=xs[a.a[0]],y0=ys[a.a[1]],x1=xs[a.b[0]],y1=ys[a.b[1]],len=Math.abs(x1-x0)+Math.abs(y1-y0)||1;
  if(dt){a.u+=a.v*dt/len;if(a.u>=1){a.u=0;step(a);x0=xs[a.a[0]];y0=ys[a.a[1]];x1=xs[a.b[0]];y1=ys[a.b[1]];len=Math.abs(x1-x0)+Math.abs(y1-y0)||1}}
  ax.fillStyle=a.c;
  for(var k=4;k>=0;k--){var u=a.u-k*7/len;if(u<0)continue;ax.globalAlpha=k?.5-k*.1:1;ax.beginPath();ax.arc(lerp(x0,x1,u),lerp(y0,y1,u),k?2.4-k*.3:3,0,7);ax.fill()}
 });ax.globalAlpha=1;
}

/* ---------------- film tiles: a still frame, and a small loop while the panel is open ---------------- */
var tileT=0,tileSkip=0,tileWait=0;
function sizeTiles(){var q=Math.min(devicePixelRatio||1,1.5);tiles.forEach(function(b,i){var cv=tileCv[i],w=cv.offsetWidth;if(!w)return;var pw=Math.round(w*q),ph=Math.round(w*9/16*q);if(cv.width!==pw||cv.height!==ph){cv.width=pw;cv.height=ph}drawTile(i,i===open?tileT:FILMS[i]&&FILMS[i].poster)})}
function drawTile(i,t){var cv=tileCv[i];if(!cv||!FILMS[i]||!cv.width)return;FILMS[i].draw(cv.getContext('2d'),t,cv.width,cv.height,{cap:false,zoom:FILMS[i].zoom})}
function drawStill(){drawAtoms();for(var i=0;i<6;i++)if(FILMS[i])drawTile(i,FILMS[i].poster)}
S.scene(stage,{
 init:function(){},
 tick:function(t,dt){
  running=true;if(playerOpen)return;
  if(c>.985&&leave<.02)drawAtoms(dt);
  if(open>=0){if(tileWait>0)tileWait-=dt;else{tileT+=dt*.6;if((tileSkip^=1))drawTile(open,tileT)}}
 },
 draw:function(){drawStill()},
 leave:function(){running=false}
});

/* ---------------- the player ---------------- */
var dlg=$('.x-grid-player',sec);
if(dlg&&dlg.showModal&&FILMS.length)(function(){
 var scr=$('.x-grid-screen',dlg),g=scr.getContext('2d'),ttl=$('h2',dlg),count=$('.x-grid-count',dlg),chn=$('.x-grid-chname',dlg),info=$('.x-grid-info',dlg),nav=$('.x-grid-pnav',dlg);
 var pp=$('.x-grid-pp',dlg),label=$('.x-grid-plabel',dlg),scrub=$('.x-grid-scrub',dlg),line=$('#x-grid-pline'),opener=null,n=0,t=0,playing=false,raf=0,last=0,opt={},q=1,shown=-1;
 function fit(){q=Math.min(devicePixelRatio||1,1.5);var w=dlg.clientWidth,h=dlg.clientHeight;scr.width=Math.round(w*q);scr.height=Math.round(h*q);
  var pad=parseFloat(getComputedStyle(info).paddingTop)||0,tp=h<520?52:72,bt=info.offsetHeight-pad+10,ah=Math.max(40,h-tp-bt),fh=900*Math.min(w/1600,ah/900),under=tp+(ah+fh)/2+44,shade=h-info.offsetHeight+Math.min(pad*.62,54);
  /* the caption sits under the film where a tall screen leaves room, otherwise just above where the shade behind the title starts */
  opt={top:tp*q,bottom:bt*q,capPx:16*q,capBottom:Math.min(under,shade)*q}}
 function render(){FILMS[n].draw(g,t,scr.width,scr.height,opt);scrub.value=t;scrub.style.setProperty('--at',(t/12*100).toFixed(2)+'%');var s=Math.floor(t);if(s!==shown){shown=s;scrub.setAttribute('aria-valuetext',s+' of 12 seconds')}}
 function frame(now){raf=0;if(!playing||!playerOpen)return;var dt=Math.min(.05,(now-last)/1000);last=now;t=(t+Math.max(0,dt))%12;render();raf=requestAnimationFrame(frame)}
 function play(v){playing=v;pp.classList.toggle('is-playing',v);label.textContent=v?'Pause':'Play';cancelAnimationFrame(raf);raf=0;if(v){last=performance.now();raf=requestAnimationFrame(frame)}}
 function load(i){n=(i+6)%6;var f=FILMS[n];ttl.textContent=f.title;count.textContent='0'+(n+1)+' / 06';chn.textContent=panels[n].dataset.name;line.textContent=f.line;t=S.still?f.poster:0;shown=-1;fit();render();play(!S.still)}
 tiles.forEach(function(b,i){b.addEventListener('click',function(){opener=b;playerOpen=true;dlg.showModal();load(i);pp.focus()})});
 function shut(){dlg.close()}
 dlg.addEventListener('close',function(){playerOpen=false;play(false);if(opener&&!opener.closest('[inert]'))opener.focus({preventScroll:true})});
 $('.x-grid-close',dlg).addEventListener('click',shut);
 $('.x-grid-prev',dlg).addEventListener('click',function(){load(n-1)});
 $('.x-grid-next',dlg).addEventListener('click',function(){load(n+1)});
 pp.addEventListener('click',function(){play(!playing)});
 scr.addEventListener('click',function(){play(!playing)});
 scrub.addEventListener('input',function(){t=Math.min(11.99,+scrub.value);render();if(playing)last=performance.now()});
 scrub.addEventListener('pointerdown',function(){if(playing){play(false);var up=function(){removeEventListener('pointerup',up);if(playerOpen)play(true)};addEventListener('pointerup',up)}});
 dlg.addEventListener('keydown',function(e){
  if((e.key===' '||e.key==='k')&&e.target.tagName!=='BUTTON'){e.preventDefault();play(!playing)}
  else if((e.key==='ArrowLeft'||e.key==='ArrowRight')&&e.target!==scrub){e.preventDefault();load(n+(e.key==='ArrowLeft'?-1:1))}
  else if(e.key==='Escape'){e.preventDefault();shut()}
 });
 dlg.addEventListener('wheel',function(e){e.preventDefault()},{passive:false});
 addEventListener('resize',function(){if(playerOpen){fit();render()}});
 player={stop:function(){if(playerOpen)play(false)}};
})();

measure();flatten(true);update();drawStill();
/* a late font can make a panel taller: fit the panels again */
if(d.fonts&&d.fonts.addEventListener)d.fonts.addEventListener('loadingdone',function(){fitBodies();sizeTiles()});
if(d.fonts&&d.fonts.load)Promise.all(['expanded 900 100px Archivo','semi-expanded 800 40px Archivo','600 40px Archivo','600 20px "Martian Mono"'].map(function(f){return d.fonts.load(f).catch(function(){})})).then(function(){measure();rest();moved=false;update();drawStill()});
addEventListener('load',function(){ask()});
})();
