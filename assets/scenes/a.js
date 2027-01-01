/* Scenes of part a: the room (the live office of the website, before and after), the panels' links, the pages on the
   laptop and the phone, and the code to open the website. Used by node (build.js) and by the browser (slides.js). */
(function(){
'use strict';
var X={R:{},loops:{}};

/* ---------- the code for https://karim-hisham.github.io (29 x 29, level M), made once with libqrencode and read back with quirc ---------- */
var QR=['11111110001101001111001111111','10000010111010111101101000001','10111010000101101001001011101','10111010011001110011001011101','10111010110000100001001011101','10000010011001000111001000001','11111110101010101010101111111','00000000001111101100100000000','10101010011100110101100010010','01111100000110110000011001001','01001111100011000010010110111','00101101001010010101100110010','01010010011110001101101001011','10000000010111011110111001001','10101010000100111000010001011','01110101010101101111000101010','00101110100010110100111101011','00011000000100110100111001101','10110010000111000110100110011','01110101011010010101010101010','10100110101000001111111110000','00000000101111011001100010111','11111110010000111101101011011','10000010010101101100100011011','10111010100010111100111110010','10111010001100110000100110100','10111010100100000010100111001','10000010001100001110111010010','11111110101001111101111000011'];
X.R.qr=function(){var n=QR.length,o='',y,x,w;
 for(y=0;y<n;y++)for(x=0;x<n;x+=w||1){w=0;while(QR[y][x+w]==='1')w++;if(w)o+='M'+x+' '+y+'h'+w+'v1h'+(-w)+'z'}
 return'<svg viewBox="-4 -4 '+(n+8)+' '+(n+8)+'" shape-rendering="crispEdges" aria-hidden="true"><path fill="#fff" d="M-4-4h'+(n+8)+'v'+(n+8)+'h'+(-n-8)+'z"/><path fill="#0e1c31" d="'+o+'"/></svg>'};

if(typeof module!=='undefined'&&module.exports){module.exports=X;return}
(window.SCENES=window.SCENES||[]).push(X);
var d=document;

/* ---------- a panel of slide 3 leads to its chapter, by way of the chapter strip ---------- */
d.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('.x-slides [data-go]');if(!a||e.metaKey||e.ctrlKey||e.shiftKey)return;
 var to=d.querySelector('.idx6 a[data-ch="'+a.getAttribute('data-go')+'"]');if(to){e.preventDefault();to.click()}});

/* ---------- the room ----------
   assets/before.js draws the office of the website into an element with the id "before" and hands its clock to SITE.scene.
   It is run twice, once for each state, and both clocks are kept here, so that the slide decides which one moves. */
var rooms=[],ready=false,onReady=[];
var WHO=['accountant','analyst','treasurer','controller','auditor','manager'];
function shell(after){return'<div class="x-before-sec" id="before"><div class="x-before-stage"><div class="x-before-room"></div><div class="x-before-hits"></div><div class="x-before-chips"></div></div>'+
 '<div hidden><div class="x-before-bubble" hidden><b></b><p></p></div><p class="x-before-live"></p>'+(after?'<div class="x-before-switch"><input type="radio" value="1" checked tabindex="-1"></div>':'')+
 '<p class="x-before-tally"><b></b></p><p class="x-before-done"></p><p class="x-before-linked"></p><ul>'+WHO.map(function(w){return'<li data-id="'+w+'"><b>'+w+'</b></li>'}).join('')+'</ul></div></div>'}
function load(i){
 var host=d.querySelector('.deck .room .rbox[data-room="'+i+'"]'),S=window.SITE;if(!host)return;
 if(i>1)return;
 host.innerHTML=shell(i===1);
 var sec=host.firstChild,own=S.scene,got=null,s=d.createElement('script');
 S.scene=function(el,o){if(el===sec){got=o;return null}return own.apply(this,arguments)};
 s.src='assets/before.js';
 s.onload=function(){S.scene=own;sec.removeAttribute('id');if(!got)return;got.init();
  var hits=sec.querySelector('.x-before-hits');if(hits)hits.remove();
  var st=sec.querySelector('.x-before-stage'),w=st.clientWidth;
  /* the drawing is laid out again when its box changes: a turned phone, printing */
  if(window.ResizeObserver)new ResizeObserver(function(){if(st.clientWidth&&st.clientWidth!==w){w=st.clientWidth;got.resize();if(S.still)got.draw()}}).observe(st);
  rooms[i]={o:got,t:0};
  if(S.still)got.draw();
  if(i<1)load(i+1);else{ready=true;onReady.splice(0).forEach(function(f){f()})}};
 s.onerror=function(){S.scene=own};
 d.body.appendChild(s)}
if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',function(){load(0)});else setTimeout(function(){load(0)},0);

/* the layers were painted at the size the stage had then: after a change of window size (full screen) paint them again */
var redraw=0;addEventListener('resize',function(){clearTimeout(redraw);redraw=setTimeout(function(){var s=d.querySelector('.deck .room');if(!s)return;s.classList.add('redraw');requestAnimationFrame(function(){requestAnimationFrame(function(){s.classList.remove('redraw')})})},250)});

X.loops.room=function(slide,api){var last=0,flip=0;
 var tick=function(i,dt){var r=rooms[i];r.t+=dt;r.o.tick(r.t,dt)};
 var finished=function(){if(!ready){if(onReady.indexOf(finished)<0)onReady.push(finished);return}rooms.forEach(function(r){r.o.resize();r.o.draw(r.t)})};
 return{
  frame:function(t){var dt=Math.max(0,Math.min(.05,t-last));last=t;if(!ready||!dt)return;
   if(api.flow()){flip^=1;tick(flip,Math.min(.05,dt*2))}else tick(api.step()>1?1:0,dt)},
  rest:finished}};

/* ---------- the pages of the website on the laptop and the phone, one after another; the frame takes a colour ---------- */
X.loops.today=function(slide,api){
 var lap=[].slice.call(slide.querySelectorAll('.lap img')),ph=[].slice.call(slide.querySelectorAll('.ph img')),sw=[].slice.call(slide.querySelectorAll('.sw button')),
  devs=slide.querySelector('.devs'),shown=-1,picked=-1,colour=-1;
 function tint(k){if(k===colour||!sw[k])return;colour=k;devs.style.setProperty('--frame',sw[k].style.getPropertyValue('--c'));sw.forEach(function(b,i){b.setAttribute('aria-pressed',i===k)})}
 function page(k){if(k===shown)return;shown=k;lap.forEach(function(e,i){e.classList.toggle('on',i===k%lap.length)});ph.forEach(function(e,i){e.classList.toggle('on',i===(k+1)%ph.length)})}
 sw.forEach(function(b,i){b.onclick=function(){picked=i;tint(i)}});
 return{frame:function(t){var k=Math.floor(t/3.8);page(k);if(picked<0)tint(Math.floor((t+1.9)/3.8)%sw.length)},
  rest:function(){page(0);tint(picked<0?0:picked)}}};
})();
