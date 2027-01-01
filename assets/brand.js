/* The visitor's own brand on the sample reports: company name, colour and logo. Kept in this browser only, nothing is sent.
   BRAND.get() {name,color,logo}   BRAND.set({name?,color?,logo?})   BRAND.reset()   BRAND.on(fn) called now and after each change
   BRAND.presets [[name,hex]]      BRAND.file(File, done) reads a small logo (PNG, JPEG, WebP, up to 1 MB) and keeps it
   CSS on <html>: --brand (the colour, clay by default), --brand-text (dark enough for text on white), --brand-on (text on the colour), --brand-soft (a pale tint); class "branded" when a brand is set */
(function(){
'use strict';
var KEY='k-brand',root=document.documentElement,none={name:'',color:'',logo:''},fns=[],now;
var hex=function(h){var m=/^#?([0-9a-f]{6})$/i.exec(h||'');return m?[0,2,4].map(function(i){return parseInt(m[1].substr(i,2),16)}):null},str=function(c){return'#'+c.map(function(x){return('0'+Math.round(x).toString(16)).slice(-2)}).join('')};
var lum=function(c){var f=c.map(function(x){x/=255;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4)});return .2126*f[0]+.7152*f[1]+.0722*f[2]},con=function(a,b){var x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
var mix=function(a,b,t){return a.map(function(x,i){return x+(b[i]-x)*t})},W=[255,255,255],INK=[19,37,63];
try{now=Object.assign({},none,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){now=Object.assign({},none)}
if(now.color&&!hex(now.color))now.color='';if(now.logo&&!/^data:image\/(png|jpeg|webp);base64,/.test(now.logo))now.logo='';now.name=String(now.name||'').slice(0,40);
function apply(){var c=hex(now.color),s=root.style;
 if(c){var t=c,k=0;while(con(t,W)<4.6&&k++<30)t=mix(t,INK,.08);s.setProperty('--brand',str(c));s.setProperty('--brand-text',str(t));s.setProperty('--brand-on',con(c,W)>=4.5?'#ffffff':con(c,INK)>=4.5?'#13253f':'#ffffff');s.setProperty('--brand-soft',str(mix(c,W,.88)))}
 else['--brand','--brand-text','--brand-on','--brand-soft'].forEach(function(p){s.removeProperty(p)});
 root.classList.toggle('branded',!!(now.name||now.color||now.logo));fns.forEach(function(f){f(now)})}
var B=window.BRAND={presets:[['Navy','#1f4e79'],['Teal','#1f7a70'],['Forest','#3b6b3a'],['Burgundy','#8a2f45'],['Violet','#5b4b9a'],['Amber','#b7671c']],
 get:function(){return Object.assign({},now)},
 set:function(o){['name','color','logo'].forEach(function(k){if(o[k]!==undefined)now[k]=String(o[k])});now.name=now.name.slice(0,40);if(now.color&&!hex(now.color))now.color='';try{localStorage.setItem(KEY,JSON.stringify(now))}catch(e){}apply()},
 reset:function(){now=Object.assign({},none);try{localStorage.removeItem(KEY)}catch(e){}apply()},
 on:function(f){fns.push(f);f(now)},
 file:function(file,done){done=done||function(){};if(!file||!/^image\/(png|jpeg|webp)$/.test(file.type))return done('Please choose a PNG, JPEG or WebP picture.');if(file.size>1048576)return done('Please choose a picture below 1 MB.');
  var r=new FileReader();r.onload=function(){var im=new Image();im.onload=function(){var k=Math.min(1,240/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*k));c.height=Math.max(1,Math.round(im.height*k));c.getContext('2d').drawImage(im,0,0,c.width,c.height);B.set({logo:c.toDataURL('image/png')});done('')};im.onerror=function(){done('This picture could not be read.')};im.src=r.result};r.onerror=function(){done('This picture could not be read.')};r.readAsDataURL(file)}};
apply();
})();
