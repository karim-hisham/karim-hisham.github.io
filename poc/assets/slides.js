(function(){
const s=[...document.querySelectorAll('.slide')],no=document.getElementById('no'),pv=document.getElementById('pv'),nx=document.getElementById('nx'),fs=document.getElementById('fs');
document.body.classList.add('js');let i=Math.max(0,Math.min(s.length-1,(parseInt(location.hash.slice(1),10)||1)-1));
const narrow=()=>innerWidth<=820;
function fit(){const bar=document.fullscreenElement?0:56,k=Math.min(innerWidth/1280,(innerHeight-bar)/720),x=(innerWidth-1280*k)/2,y=(innerHeight-bar-720*k)/2;s.forEach(e=>e.style.transform='translate('+x+'px,'+y+'px) scale('+k+')');document.body.style.overflow=narrow()?'':'hidden'}
function go(n){i=Math.max(0,Math.min(s.length-1,n));s.forEach((e,k)=>e.classList.toggle('on',k===i));no.textContent=(i+1)+' of '+s.length;pv.disabled=i===0;nx.disabled=i===s.length-1;if(!narrow())try{history.replaceState(null,'','#'+(i+1))}catch(e){}}
pv.onclick=()=>go(i-1);nx.onclick=()=>go(i+1);
fs.onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen();
addEventListener('keydown',e=>{if(narrow()||e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key;if(k===' '&&/^(BUTTON|A)$/.test(e.target.tagName))return;
 if(['ArrowRight','PageDown',' '].includes(k)){e.preventDefault();go(i+1)}else if(['ArrowLeft','PageUp'].includes(k)){e.preventDefault();go(i-1)}else if(k==='Home')go(0);else if(k==='End')go(s.length-1);else if(k==='f')fs.click()});
let tx=0;addEventListener('touchstart',e=>tx=e.touches[0].clientX,{passive:true});addEventListener('touchend',e=>{if(narrow())return;const d=e.changedTouches[0].clientX-tx;if(Math.abs(d)>60)go(i+(d<0?1:-1))});
addEventListener('resize',fit);addEventListener('hashchange',()=>{const n=parseInt(location.hash.slice(1),10);if(n)go(n-1)});document.addEventListener('fullscreenchange',fit);
fit();go(i);
})();
