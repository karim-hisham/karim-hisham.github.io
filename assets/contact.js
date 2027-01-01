/* Contact: preselection from anywhere on the site, the signal that runs from the topic to the button, and the checker.
   The form itself needs no script. */
(function(){
'use strict';
var S=window.SITE,root=document.querySelector('.x-contact');if(!S||!root)return;
var form=S.$('form',root),wire=S.$('.x-contact-wire',form),line=S.$('path',wire),atom=S.$('circle',wire),send=S.$('.x-contact-send .btn',form),head=S.$('h2',root);

/* ---- the signal: a thin line from the chosen topic to the button, by the gap under the pill and the left margin ---- */
var raf=0,seen=false,waiting=false;
function path(){
 var pick=S.$('input[name=topic]:checked',form);if(!pick)return false;
 var pill=pick.nextElementSibling,w=wire.getBoundingClientRect(),p=pill.getBoundingClientRect(),b=send.getBoundingClientRect();
 var x0=p.left-w.left+Math.min(24,p.width/2),y0=p.bottom-w.top,ym=y0+6,xl=(S.small()?10:14),yb=b.top-w.top+b.height/2,xb=b.left-w.left,r=Math.min(6,(x0-xl)/2);
 line.setAttribute('d','M'+x0+' '+y0+'Q'+x0+' '+ym+' '+(x0-r)+' '+ym+'H'+(xl+r)+'Q'+xl+' '+ym+' '+xl+' '+(ym+r)+'V'+(yb-r)+'Q'+xl+' '+yb+' '+(xl+r)+' '+yb+'H'+xb);
 return true}
function place(at){var len=line.getTotalLength(),pt=line.getPointAtLength(len*at);atom.setAttribute('cx',pt.x);atom.setAttribute('cy',pt.y)}
function signal(){
 cancelAnimationFrame(raf);if(!path())return;wire.classList.add('on');
 if(S.still){line.style.strokeDasharray='';place(1);return}
 var len=line.getTotalLength(),t0=0,T=1100;line.style.strokeDasharray=len+' '+len;line.style.strokeDashoffset=len;place(0);
 raf=requestAnimationFrame(function step(now){t0=t0||now;var k=S.clamp((now-t0)/T),e=S.io(k);line.style.strokeDashoffset=len*(1-e);place(e);if(k<1)raf=requestAnimationFrame(step);else{line.style.strokeDasharray='';line.style.strokeDashoffset=''}})}
function redraw(){if(path()){cancelAnimationFrame(raf);line.style.strokeDasharray='';line.style.strokeDashoffset='';place(1)}}
form.addEventListener('change',function(e){if(e.target.name==='topic')signal();else redraw()});
new ResizeObserver(redraw).observe(form);
S.onStill(redraw);
new IntersectionObserver(function(e){seen=e[e.length-1].isIntersecting;if(seen&&waiting){waiting=false;signal()}},{threshold:.5}).observe(S.$('.x-contact-topic',form));

/* ---- preselection ---- window.ASK(topic, market, note). The note goes into the message when the field is empty or still holds the last note put there; a request without a note clears that old note, and never what the visitor wrote */
var message=S.$('textarea',form),auto='';
function write(note){if(message.value===''||message.value===auto){message.value=note||'';auto=message.value}}
var alias={uae:'UAE',ksa:'Saudi Arabia',uk:'United Kingdom'};
function choose(name,v){if(!v)return false;v=String(v).trim().toLowerCase();if(name==='market'&&alias[v])v=alias[v].toLowerCase();
 var hit=S.$$('input[name='+name+']',form).filter(function(i){return i.value.toLowerCase()===v})[0];if(hit)hit.checked=true;return!!hit}
window.ASK=function(topic,market,note){var t=choose('topic',topic);choose('market',market);write(note);
 if(t){wire.classList.remove('on');if(seen)signal();else waiting=true}else redraw()};
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[data-topic],a[data-market],a[data-note],button[data-topic],button[data-market],button[data-note]');if(!a)return;
 window.ASK(a.getAttribute('data-topic'),a.getAttribute('data-market'),a.getAttribute('data-note'));
 /* keyboard and screen readers follow the jump */
 if(e.detail===0)head.focus({preventScroll:true})});
/* another page may leave a request behind: {"topic":..,"market":..,"note":..} or "topic|market|note" */
try{var k=sessionStorage.getItem('k-ask');if(k){sessionStorage.removeItem('k-ask');var o;try{o=JSON.parse(k)}catch(x){o=null}
 if(!o||typeof o!=='object'){var s=k.split('|');o={topic:s[0],market:s[1],note:s.slice(2).join('|')}}window.ASK(o.topic,o.market,o.note)}}catch(x){}

/* ---- the checker: a few squares swap tints as the pointer passes ---- */
var tints=['--t1','--t2','--t3','--t4','--t5'],n=0;
S.$$('.x-contact-checker i',root).forEach(function(c){var back;c.addEventListener('pointerenter',function(e){if(e.pointerType!=='mouse')return;clearTimeout(back);c.classList.add('swap');c.style.backgroundColor='var('+tints[n++%tints.length]+')';back=setTimeout(function(){c.classList.remove('swap');c.style.backgroundColor=''},1400)})});
})();
