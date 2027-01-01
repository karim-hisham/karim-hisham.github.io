/* The deck: one slide at a time on wide screens, with buttons, keys, swipe and full screen */
(function(){
'use strict';
var d=document,s=[].slice.call(d.querySelectorAll('.slide')),deck=d.getElementById('deck'),stage=d.querySelector('.stage'),
 no=d.getElementById('no'),pv=d.getElementById('pv'),nx=d.getElementById('nx'),fs=d.getElementById('fs'),
 i=Math.max(0,Math.min(s.length-1,(parseInt(location.hash.slice(1),10)||1)-1));
var narrow=function(){return matchMedia('(max-width:820px), (max-height:420px)').matches};
function fit(){var w=deck.clientWidth,h=deck.clientHeight,m=d.fullscreenElement?0:24,k=Math.min((w-m)/1280,(h-m*.66)/720),x=(w-1280*k)/2,y=(h-720*k)/2,n=narrow();
 s.forEach(function(e){e.style.transform=n?'':'translate('+x+'px,'+y+'px) scale('+k+')'})}
function go(n){var had=d.activeElement;i=Math.max(0,Math.min(s.length-1,n));s.forEach(function(e,k){e.classList.toggle('on',k===i)});no.textContent=(i+1)+' of '+s.length;pv.disabled=i===0;nx.disabled=i===s.length-1;
 if(had===pv&&pv.disabled)nx.focus();if(had===nx&&nx.disabled)pv.focus();
 if(!narrow())try{history.replaceState(null,'','#'+(i+1))}catch(e){}}
pv.addEventListener('click',function(){go(i-1)});nx.addEventListener('click',function(){go(i+1)});
fs.addEventListener('click',function(){if(d.fullscreenElement)d.exitFullscreen();else if(d.documentElement.requestFullscreen){scrollTo(0,0);d.documentElement.requestFullscreen()}});
addEventListener('keydown',function(e){if(narrow()||e.ctrlKey||e.metaKey||e.altKey||scrollY>stage.offsetHeight*.4)return;var k=e.key;
 if(k===' '&&/^(BUTTON|A)$/.test(e.target.tagName))return;
 if(k==='ArrowRight'||k==='PageDown'||k===' '){e.preventDefault();go(i+1)}else if(k==='ArrowLeft'||k==='PageUp'){e.preventDefault();go(i-1)}
 else if(k==='Home'){e.preventDefault();go(0)}else if(k==='End'){e.preventDefault();go(s.length-1)}else if(k==='f')fs.click()});
var tx=null;
stage.addEventListener('touchstart',function(e){tx=e.touches[0].clientX},{passive:true});
stage.addEventListener('touchend',function(e){if(narrow()||tx===null)return;var dx=e.changedTouches[0].clientX-tx;tx=null;if(Math.abs(dx)>60)go(i+(dx<0?1:-1))});
addEventListener('resize',fit);d.addEventListener('fullscreenchange',function(){fit();setTimeout(fit,200)});
addEventListener('hashchange',function(){var n=parseInt(location.hash.slice(1),10);if(n)go(n-1)});
fit();go(i);
})();
