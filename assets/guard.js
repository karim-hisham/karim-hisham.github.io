/* © 2027 Kareem Hesham. All rights reserved.
   This site runs at karim-hisham.github.io. A copy on another address, or inside another site's frame, shows a notice with a link to the original.
   The owner can open a copy with the pass key. Only a check value is stored here. */
(function(w,d){
'use strict';
var HOME='karim-hisham.github.io',SALT='8e08194619e46d98e4c4e78f259a5d1d',CHECK='b37f38a7ef9b93de237a0d63c52998eeab138c3d8b9f515af92dc344d89f66e7',ROUNDS=300000,h=location.hostname.toLowerCase();
var known=location.protocol==='file:'||h===HOME||h==='localhost'||h==='127.0.0.1'||h==='[::1]'||h==='karim--hisham-github-io.translate.goog'||/(^|\.)archive\.org$/.test(h),framed=false,owner=false;
if(w.top!==w.self){try{framed=w.top.location.hostname!==location.hostname}catch(e){framed=true}}
try{owner=w.localStorage.getItem('k-owner')==='1'}catch(e){}
w.KH={ok:(known&&!framed)||owner};
if(w.KH.ok)return;
var page=location.pathname.split('/').pop()||'',url='https://'+HOME+'/'+(/^[\w-]+\.html$/.test(page)?(/\/poc\//.test(location.pathname)?'poc/':'')+page:'');
if(w.stop)w.stop();
d.documentElement.innerHTML='<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>This is a copy | Kareem Hesham</title><style>'
+'html{background:#0e1c31;color:#dfe6ee;font:400 18px/1.5 Archivo,system-ui,sans-serif}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:32px;box-sizing:border-box}main{max-width:620px}'
+'h1{font-size:clamp(38px,7vw,64px);line-height:1.02;letter-spacing:-.03em;margin:0 0 20px;color:#fff}p{margin:0 0 26px}a.o{display:inline-block;background:#fff;color:#13253f;border-radius:99px;padding:15px 28px;font-weight:600;text-decoration:none}'
+'details{margin-top:44px;font-size:16px;color:#a9b8c9}summary{cursor:pointer}form{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}input{font:inherit;padding:10px 14px;border:1px solid #6f8299;border-radius:8px;background:#182b47;color:#fff;min-width:0;flex:1 1 220px}button{font:inherit;padding:10px 20px;border:1px solid #fff;border-radius:99px;background:none;color:#fff;cursor:pointer}output{flex-basis:100%}</style></head>'
+'<body><main><h1>This is a copy</h1><p>This work belongs to Kareem Hesham and may not be republished. The original is at '+HOME+'.</p><a class="o" target="_top" rel="noopener">Open the original</a>'
+'<details><summary>I am the owner</summary><form><input type="password" aria-label="Pass key" placeholder="Pass key" autocomplete="off"><button>Open this copy</button><output role="status"></output></form></details></main></body>';
d.querySelector('a.o').href=url;
var f=d.querySelector('form'),out=d.querySelector('output');
function bytes(x){var a=new Uint8Array(x.length/2);for(var i=0;i<a.length;i++)a[i]=parseInt(x.substr(i*2,2),16);return a}
f.addEventListener('submit',function(e){e.preventDefault();var c=w.crypto&&w.crypto.subtle;if(!c){out.textContent='Please open this page with https to use the pass key.';return}
 out.textContent='Checking';
 c.importKey('raw',new TextEncoder().encode(f.querySelector('input').value.trim()),'PBKDF2',false,['deriveBits']).then(function(k){return c.deriveBits({name:'PBKDF2',salt:bytes(SALT),iterations:ROUNDS,hash:'SHA-256'},k,256)}).then(function(b){
  var v=Array.prototype.map.call(new Uint8Array(b),function(x){return(x<16?'0':'')+x.toString(16)}).join('');
  if(v!==CHECK){out.textContent='This pass key is not correct.';return}
  try{w.localStorage.setItem('k-owner','1')}catch(x){}location.reload()}).catch(function(){out.textContent='The pass key could not be checked. Please try again.'})});
})(window,document);
