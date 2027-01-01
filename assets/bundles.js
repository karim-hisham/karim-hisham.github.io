/* Service bundles: the stacking of the four folder cards, the count of their marks, the comparison, the bundle builder, and the accent of the website drawing */
(function(){
'use strict';
var S=window.SITE,root=document.querySelector('.x-bundles');if(!S||!root)return;
var d=document;

/* ---- the folder stack ---- */
var stack=S.$('.x-bundles-stack',root),cards=S.$$('.x-bundles-card',stack),px=function(e,p){return parseFloat(getComputedStyle(e)[p])||0};
function fit(){
 stack.style.removeProperty('--h');stack.classList.remove('flat','measure');
 if(S.still||innerHeight<700||innerWidth<=640){stack.classList.add('flat');return}
 var tabh=px(S.$('.x-bundles-tab',stack),'height')||64,top=(S.small()?64:76)+8+3*tabh,room=innerHeight-top-(S.small()?46:0)-2;
 /* one height for all four: at least as tall as the fullest; if that does not fit under the tabs, they follow each other */
 var base=cards[0].offsetHeight;stack.classList.add('measure');var need=Math.max.apply(0,cards.map(function(c){return c.offsetHeight}));stack.classList.remove('measure');
 if(need>room){stack.classList.add('flat');return}
 if(need>base)stack.style.setProperty('--h',Math.ceil(need)+'px')}
/* where the page stands when card i has arrived in its place */
function rest(i){
 if(getComputedStyle(cards[i]).position!=='sticky')return cards[i].getBoundingClientRect().top+scrollY-px(d.documentElement,'scrollPaddingTop')-8;
 var y=stack.getBoundingClientRect().top+scrollY,gap=px(cards[1],'marginTop')+px(cards[0],'marginBottom');
 for(var j=0;j<i;j++)y+=cards[j].offsetHeight+gap;return y-px(cards[i],'top')}
function go(i){scrollTo({top:Math.max(0,rest(i)),behavior:S.still?'instant':'smooth'})}
var lastW=innerWidth,lastH=innerHeight,timer;
function refit(){clearTimeout(timer);timer=setTimeout(fit,120)}
/* a phone's address bar changes the height while scrolling: that is not a reason to measure again */
addEventListener('resize',function(){if(innerWidth===lastW&&(innerWidth<=640||Math.abs(innerHeight-lastH)<2))return;lastW=innerWidth;lastH=innerHeight;refit()});
S.onFlat(fit);fit();if(d.fonts&&d.fonts.ready)d.fonts.ready.then(fit);
/* keyboard: a card under the others is brought to its place when something in it takes focus */
var keyed=false;addEventListener('keydown',function(e){if(e.key==='Tab')keyed=true},true);addEventListener('pointerdown',function(){keyed=false},true);
cards.forEach(function(c,i){c.tabIndex=-1;
 c.addEventListener('focusin',function(e){if(keyed&&e.target!==c&&getComputedStyle(c).position==='sticky')requestAnimationFrame(function(){scrollTo({top:rest(i),behavior:'instant'})})});
 S.$('.x-bundles-tab',c).addEventListener('click',function(){if(getComputedStyle(c).position==='sticky')go(i)})});
/* the small tabs at the head and the names over the table jump to their card */
S.$$('a[href^="#bundle-"]',root).forEach(function(a){a.addEventListener('click',function(e){if(e.metaKey||e.ctrlKey||e.shiftKey)return;
 var h=a.getAttribute('href'),i=cards.map(function(c){return'#'+c.id}).indexOf(h);if(i<0)return;
 e.preventDefault();e.stopPropagation();try{history.pushState(null,'',h)}catch(x){}go(i);if(e.detail===0)cards[i].focus({preventScroll:true})})});
/* the marks are counted in once, when the quantities come into view */
var seen=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting&&e.boundingClientRect.top>0)return;e.target.closest('.x-bundles-card').classList.add('in');seen.unobserve(e.target)})},{rootMargin:'0px 0px -32% 0px'});
cards.forEach(function(c){seen.observe(S.$('.x-bundles-qs',c))});

/* ---- compare: a column lifts under the pointer or the keyboard; on phones one bundle at a time ---- */
var table=S.$('.x-bundles-table',root),lift=function(e){var c=e.target.closest('[data-col]');if(c)table.setAttribute('data-lift',c.getAttribute('data-col'));else table.removeAttribute('data-lift')};
table.addEventListener('pointerover',lift);table.addEventListener('focusin',lift);
['pointerleave','focusout'].forEach(function(n){table.addEventListener(n,function(){table.removeAttribute('data-lift')})});
var sw=S.$$('.x-bundles-switch button',root);
sw.forEach(function(b){b.addEventListener('click',function(){table.setAttribute('data-show',b.getAttribute('data-col'));sw.forEach(function(x){x.setAttribute('aria-pressed',String(x===b))})})});

/* ---- build your own ---- */
var form=S.$('.x-bundles-form',root),list=S.$('.x-bundles-chosen',form),empty=S.$('.x-bundles-empty',form),ask=S.$('.x-bundles-ask',form),hint=S.$('.x-bundles-hint',form),status=S.$('[role=status]',form),when=S.$$('.x-bundles-when div',form);
var boxes=S.$$('input[name=service]',form),request={market:null,note:''};
var picked=function(n){return S.$$('input[name='+n+']:checked',form).map(function(i){return i.value})};
var and=function(a){return a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1]};
var el=function(tag,cls,text){var e=d.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
function entry(b){var li=el('li'),ul=el('ul');li.setAttribute('data-n',b.value);var n=el('b','',b.value);n.style.setProperty('--c','var(--t'+b.value+')');n.setAttribute('aria-hidden','true');
 ul.appendChild(el('li','sq',b.getAttribute('data-g1')));ul.appendChild(el('li','sq',b.getAttribute('data-g2')));
 li.appendChild(n);li.appendChild(el('strong','',b.getAttribute('data-name')));li.appendChild(ul);return li}
function render(){
 var on=boxes.filter(function(b){return b.checked}),often=picked('often')[0]||'',where=picked('where');
 boxes.forEach(function(b){var li=S.$('li[data-n="'+b.value+'"]',list);
  if(!b.checked){if(li)list.removeChild(li);return}
  if(!li){var next=[].slice.call(list.children).filter(function(x){return+x.getAttribute('data-n')>+b.value})[0];list.insertBefore(entry(b),next||null)}});
 empty.hidden=!!on.length;
 [often,and(where)].forEach(function(v,i){when[i].hidden=!v;S.$('dd',when[i]).textContent=v});
 var names=on.map(function(b){return b.getAttribute('data-name')}),places=where.map(function(w){return w==='Saudi Arabia'?w:'the '+w});
 request.market=where.length===1?where[0]:null;
 request.note=on.length?'We are interested in: '+names.join('; ')+'.'+(often?' '+often+'.':'')+(where.length?' Companies in '+and(places)+'.':''):'';
 var set=function(k,v){if(v===null)ask.removeAttribute(k);else ask.setAttribute(k,v)},ok=!!on.length;
 set('href',ok?'#contact':null);set('data-topic',ok?'A service bundle':null);set('data-market',ok?request.market:null);set('data-note',ok?request.note:null);
 set('aria-disabled',ok?null:'true');set('role',ok?null:'link');set('tabindex',ok?null:'0');set('aria-describedby',ok?null:'x-bundles-hint');hint.hidden=ok}
function fly(box){
 var li=S.$('li[data-n="'+box.value+'"]',list);if(!li||S.still||!li.animate)return;
 var a=box.closest('label').getBoundingClientRect(),b=li.getBoundingClientRect(),card=el('span','x-bundles-fly',box.value);card.setAttribute('aria-hidden','true');card.style.setProperty('--c','var(--t'+box.value+')');d.body.appendChild(card);
 var x0=a.left+a.width/2-30,y0=a.top+a.height/2-21,x1=b.left,y1=S.clamp(b.top+4,80,innerHeight-96),cx=(x0+x1)/2,cy=Math.min(y0,y1)-90,frames=[];
 for(var i=0;i<=10;i++){var t=i/10,u=1-t;frames.push({transform:'translate('+(u*u*x0+2*u*t*cx+t*t*x1).toFixed(1)+'px,'+(u*u*y0+2*u*t*cy+t*t*y1).toFixed(1)+'px) scale('+(1-.45*t).toFixed(3)+')',opacity:t>.9?.6:1})}
 li.classList.add('wait');var done=function(){li.classList.remove('wait');if(card.parentNode)card.parentNode.removeChild(card)};
 var an=card.animate(frames,{duration:350,easing:'cubic-bezier(.65,0,.35,1)',fill:'forwards'});an.onfinish=done;an.oncancel=done;setTimeout(done,700)}
form.addEventListener('change',function(e){render();var n=boxes.filter(function(b){return b.checked}).length;status.textContent=n+(n===1?' service':' services')+' in your bundle.';if(e.target.name==='service'&&e.target.checked)fly(e.target)});
form.addEventListener('submit',function(e){e.preventDefault()});
ask.addEventListener('click',function(e){if(ask.getAttribute('aria-disabled')){e.preventDefault();return}if(window.ASK)window.ASK('A service bundle',request.market,request.note)});
render();addEventListener('pageshow',render);

/* ---- the website drawing: its accent moves through the brand presets, one wipe every 3.5 seconds ---- */
var screens=S.$('.x-bundles-screens',root),pic=S.$('.x-bundles-pic',screens),tones=(window.BRAND&&window.BRAND.presets||[]).map(function(p){return p[1]});
var wipe,inner,at=0,run=[];
var paint=function(e,c){e.style.setProperty('--a',c)};
function settle(){run.forEach(function(a){a.onfinish=null;a.cancel()});run=[];if(wipe)wipe.style.visibility='hidden'}
if(tones.length>1&&pic.animate)S.scene(screens,{
 init:function(){wipe=el('div','x-bundles-wipe');inner=pic.cloneNode(true);wipe.appendChild(inner);screens.appendChild(wipe)},
 tick:function(t){var k=Math.floor(t/3.5)%tones.length;if(k===at)return;at=k;settle();var c=tones[k],o={duration:600,easing:'cubic-bezier(.65,0,.35,1)',fill:'both'};
  paint(inner,c);wipe.style.visibility='visible';run=[wipe.animate([{transform:'translateX(-100%)'},{transform:'none'}],o),inner.animate([{transform:'translateX(100%)'},{transform:'none'}],o)];
  run[0].onfinish=function(){paint(pic,c);settle()}},
 draw:function(){if(!S.still)return;settle();at=0;paint(pic,tones[0])}});
})();
