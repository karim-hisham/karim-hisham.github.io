/* The currency print: one wide globe of banknote lines that opens into a horizon. Pound, riyal and dirham stand on its curve and the
   cables of a bridge join them. A face shows between the lines as a faint watermark. No frame. One WebGL picture;
   PRINT.mount(canvas, options) draws it, options.place(w,h) says where everything stands.
   Places are in CSS pixels: {gbp:[centre x, bottom y, height], sar:[...], aed:[...], y: horizon, pitch: distance between lines,
   span: height that the open field fills, globe:[x,y,radius] and mark:[centre x, bottom y, height] of the face if they differ from the
   usual places, face: strength of the watermark}. The object it returns has lit:[riyal, pound, dirham, lines and bridge], 1 is full light. */
(function(){
'use strict';
var ART=null,wait=null;
function art(cb){if(ART)return cb(ART);if(wait)return wait.push(cb);wait=[cb];var i=new Image();i.onload=function(){ART=i;wait.forEach(function(f){f(i)});wait=null};i.src=window.PRINT_ART||''}
var VS='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
var FS='#extension GL_OES_standard_derivatives : enable\nprecision highp float;uniform sampler2D A;uniform vec2 R;uniform float D,T,P,Y,ink,rev,gain,glint,span,face;uniform vec4 B[3],lit;uniform vec3 G,F;uniform vec2 cut;uniform vec3 C0,C1,C2;'+
'vec3 plate(vec2 p,vec4 b,float x0){vec2 q=vec2((p.x-b.x)/b.z+.5,(p.y-b.y)/b.z+1.);if(q.x<.004||q.x>.996||q.y<.004||q.y>.996)return vec3(0.);return texture2D(A,vec2((x0+q.x)*.25,q.y)).rgb;}'+
'float line(float ph,float t){float d=abs(fract(ph)-.5)*2.,f=fwidth(ph)*1.5;return smoothstep(-f,f,t-(1.-d))*smoothstep(1.1,.35,f);}'+
/* a cable between two points with a sag; returns its light, and how far down the hangers reach */
'float cable(vec2 p,vec2 a,vec2 b,float sag,out float yy,out float u){u=(p.x-a.x)/(b.x-a.x);if(u<0.||u>1.){yy=9999.;return 0.;}yy=mix(a.y,b.y,u)+sag*4.*u*(1.-u);float s=(b.y-a.y+sag*4.*(1.-2.*u))/(b.x-a.x),k=sqrt(1.+s*s),q=0.;for(int i=0;i<3;i++){float d=abs(p.y-yy-float(i)*P*1.15)/k;q=max(q,smoothstep(1.35,.35,d)*(1.-.24*float(i)));}return q;}'+
'void main(){vec2 p=vec2(gl_FragCoord.x,R.y*D-gl_FragCoord.y)/D;'+
'vec3 m=plate(p,B[0],2.),l=plate(p,B[1],1.),r=plate(p,B[2],3.);float M=max(m.b,max(l.b,r.b)),halo=max(m.g,max(l.g,r.g));'+
'float x=p.x/R.x,dy=p.y-Y,open=abs(p.x-G.x)/max(G.x,R.x-G.x);'+
/* the globe: parallels as banknote lines, meridians over them, the face as a watermark */
'vec2 q=(p-G.xy)/G.z;float d2=dot(q,q),ball=0.,inside=smoothstep(1.003,.997,sqrt(d2)),deep=smoothstep(Y-G.z*.10,Y+G.z*.42,p.y);if(d2<1.){vec3 n=vec3(q.x,-q.y,sqrt(1.-d2));float ti=.52;vec3 e=vec3(n.x,n.y*cos(ti)+n.z*sin(ti),n.z*cos(ti)-n.y*sin(ti));'+
'float la=asin(clamp(e.y,-1.,1.)),lo=atan(e.x,e.z)+T*.05,sh=clamp(dot(n,normalize(vec3(-.35,.72,.6))),0.,1.);float rim=1.-n.z;'+
'vec3 w=plate(p,vec4(F,1.),0.);w.b*=1.-smoothstep(F.y-F.z*.45,F.y-F.z*.12,p.y);float tone=.10+.34*sh+.16*rim*rim;tone+=face*w.b*(w.r-.34);if(ink>.5)tone=.46-.34*sh+.1*rim-face*w.b*(w.r-.45);'+
'ball=line(la*G.z/(P*1.12),clamp(tone,.05,.7))*(.55+.4*sh);'+
'float gm=line(lo*3.8197,clamp(1.5/(G.z*.2618)/cos(la),.0,.5)),gp=line(la*3.8197,1.5/(G.z*.2618));ball=max(ball,max(gm*smoothstep(1.45,1.2,abs(la)),gp)*(.55+.45*sh));'+
'ball=max(ball,smoothstep(2.2/G.z,0.,abs(sqrt(d2)-1.+2./G.z))*.55);}'+
/* the horizon: the parallels open into long lines towards both ends */
'float sw=sin(p.x*.0058+T*.16)*9.+sin(p.x*.0127-T*.11+1.3)*4.5+sin(p.x*.0023+T*.07)*14.;float ph=(p.y+sw*(.35+.65*open))/P;'+
'float env=exp(-pow(abs(dy)/(span*(.16+.20*open)),2.)),ends=smoothstep(0.,.1,x)*smoothstep(1.,.9,x);'+
'float fold=sin(dy*.041+sin(p.x*.0046+T*.12)*2.4+sin(p.x*.0021-T*.05)*2.);float fo=.5+.5*fold;fo*=fo;'+
'float a=line(ph,.07+(.10+.40*fo)*env)*env*ends*(.42+.5*fo);'+
'float w1=(p.y+sin(p.x*.021+T*.13)*P*3.1+sin(p.x*.0058+T*.16)*9.)/(P*6.2),w2=(p.y-sin(p.x*.021+T*.13)*P*3.1+sin(p.x*.0058+T*.16)*9.)/(P*6.2);a=max(a,max(line(w1,.045),line(w2,.045))*env*ends*.55);'+
'a=mix(a,ball,inside*(1.-deep));a*=1.-.9*min(1.,halo*1.25);'+
/* the bridge: an arch from one currency to the next, hung over a deck that follows the curve of the globe */
'float y1,y2,y3,y4,u1,u2,u3,u4,hc=B[0].z;vec2 tl=B[1].xy-vec2(0.,B[1].z*.98),tr=B[2].xy-vec2(0.,B[2].z*.98),tc=B[0].xy-vec2(0.,hc*.98);'+
'float e0=cable(p,tl,tc,-hc*.27,y1,u1),e1=cable(p,tc,tr,-hc*.27,y2,u2),e2=cable(p,vec2(tl.x-hc*2.4,Y),tl,-hc*.16,y3,u3),e3=cable(p,tr,vec2(tr.x+hc*2.4,Y),-hc*.16,y4,u4);'+
'float lf=step(p.x,tc.x),uu=mix(u2,u1,lf),hy=mix(y2,y1,lf),dk=mix(mix(tc.y,tr.y,uu),mix(tl.y,tc.y,uu),lf)+hc*(.62-.30*4.*uu*(1.-uu)),hg=0.;'+
'if(uu>0.&&uu<1.){hg=smoothstep(1.3,.3,abs(p.y-dk))*.9;if(p.y>hy&&p.y<dk)hg=max(hg,line(p.x/(P*4.2),.15)*.62);}'+
'float c=max(max(max(e0,e1),max(e2,e3)*.6),hg)*(1.-smoothstep(.05,.45,halo))*ends;'+
'float run=fract(T*.09),g1=exp(-pow((p.x-mix(tl.x-hc*2.4,tr.x+hc*2.4,run))/(R.y*.10),2.));c*=.62+.9*g1;'+
/* the letters: close, heavy lines over a light ground, so that they stay easy to read */
'float le=M*(.52+.48*line(p.y/max(P*.84,2.1),.76));'+
'float kx=p.x;vec3 col=mix(C1,C0,smoothstep(B[1].x+B[1].z*.5,B[0].x-B[0].z*.5,kx));col=mix(col,C2,smoothstep(B[0].x+B[0].z*.5,B[2].x-B[2].z*.5,kx));'+
'float gs=exp(-pow((p.x-glint+p.y*.5)/(R.y*.34),2.));col=mix(col,vec3(1.),(ink>.5?0.:1.)*(.42*M+.5*gs*(.25+.75*M)));'+
'float lm=(m.b*lit.x+l.b*lit.y+r.b*lit.z)/max(m.b+l.b+r.b,.001);a=max(a*lit.w,c*lit.w);a*=1.+.5*gs;a=max(a,le*lm);'+
'a*=smoothstep(rev+.02,rev-.16,abs(p.x-G.x)/R.x);a*=smoothstep(cut.x,cut.y,p.y);a=clamp(a*gain,0.,1.);gl_FragColor=vec4(col*a,a);}';
var hex=function(h){return[parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255]};
var NIGHT=['#b9dccc','#cfc6ee','#f0d9a4'],DAY=['#2f6f58','#6a5ab2','#a0701c'];
function mount(cv,o){o=o||{};var gl=cv.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:true,preserveDrawingBuffer:!!o.keep});
 if(!gl||!gl.getExtension('OES_standard_derivatives')||!window.PRINT_ART){cv.classList.add('no-print');return null}
 var sh=function(t,s){var x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));return x},pr,U={},ready=false,W=0,H=0,dpr=1,pl=null,raf=0,on=false,t0=0,last=0,acc=0,reveal=0,more=0,clock=o.time||7,born=0,ink=!!o.ink,col=(o.colors||(ink?DAY:NIGHT)).map(hex);
 function init(img){pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);var l=gl.getAttribLocation(pr,'a');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);
  ['A','R','D','T','P','Y','ink','rev','gain','glint','face','G','F','span','lit','cut','C0','C1','C2'].forEach(function(k){U[k]=gl.getUniformLocation(pr,k)});U.B=gl.getUniformLocation(pr,'B[0]');
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);ready=true;size();draw();cv.classList.add('ready');o.onready&&o.onready()}
 function size(){W=cv.clientWidth||o.w||1;H=cv.clientHeight||o.h||1;dpr=typeof o.dpr==='function'?o.dpr():o.dpr||Math.min(2,window.devicePixelRatio||1);var w=Math.round(W*dpr),h=Math.round(H*dpr);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}pl=o.place(W,H)}
 function draw(){if(!ready||!pl)return;gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
  var b=[];var c=pl.sar,l=pl.gbp||[c[0]-c[2]*1.6,c[1],c[2]],r=pl.aed||[c[0]+c[2]*1.6,c[1],c[2]],g=pl.globe,fc=pl.mark;if(!g){var R=(r[0]-l[0])*.72;g=[(l[0]+r[0])/2,c[1]-c[2]*.94+R,R]}fc=fc||[(l[0]+c[0])/2,Math.max(c[1],pl.y)+c[2]*.5,c[2]*1.9];b=[c[0],c[1],c[2],1];[['gbp',-W],['aed',W*2]].forEach(function(k){var v=pl[k[0]];b=b.concat(v?[v[0],v[1],v[2],1]:[k[1],-9999,1,1])});
  var still=o.still||!on&&!born,sweep=still?-9999:((clock*.13)%1.6-.3)*(W+H);
  gl.uniform2f(U.R,W,H);gl.uniform1f(U.D,dpr);gl.uniform1f(U.T,clock);gl.uniform1f(U.P,pl.pitch||3.1);gl.uniform1f(U.Y,pl.y);gl.uniform1f(U.ink,ink?1:0);gl.uniform1f(U.gain,(pl.gain||1)*(1+.14*more));gl.uniform1f(U.face,pl.face===undefined?.32:pl.face);gl.uniform3f(U.G,g[0],g[1],g[2]);gl.uniform3f(U.F,fc[0],fc[1],fc[2]);gl.uniform1f(U.glint,sweep);gl.uniform1f(U.span,pl.span||H);gl.uniform4fv(U.lit,api.lit);gl.uniform2f(U.cut,pl.cut?pl.cut[0]:-2,pl.cut?pl.cut[1]:-1);gl.uniform4fv(U.B,b);gl.uniform3fv(U.C0,col[0]);gl.uniform3fv(U.C1,col[1]);gl.uniform3fv(U.C2,col[2]);
  gl.uniform1f(U.rev,reveal?reveal:born?Math.min(1.4,(performance.now()-born)/1500*1.2):1.4);gl.drawArrays(gl.TRIANGLES,0,3)}
 function loop(n){raf=on?requestAnimationFrame(loop):0;if(n-last<30)return;clock+=Math.min(.1,(n-last)/1000);last=n;draw()}
 var api={lit:[1,1,1,1],frame:function(dt,show,glow){acc+=dt;if(acc<.03&&show>=1)return;clock+=Math.min(.1,acc);acc=0;if(cv.clientWidth!==W||cv.clientHeight!==H||cv.width!==Math.round(W*(typeof o.dpr==='function'?o.dpr():dpr)))size();on=true;reveal=show*1.4;more=glow||0;draw();on=false},start:function(intro){if(on)return;on=true;if(intro&&!born)born=performance.now();last=performance.now();raf=requestAnimationFrame(loop)},stop:function(){on=false;reveal=0;more=0;if(raf)cancelAnimationFrame(raf);raf=0;born=0;draw()},resize:function(){if(ready){size();draw()}},draw:draw,get ready(){return ready},set time(v){clock=v;draw()}};
 cv.addEventListener('webglcontextlost',function(e){e.preventDefault();ready=false;cv.classList.remove('ready')});cv.addEventListener('webglcontextrestored',function(){art(init)});
 art(init);return api}
window.PRINT={mount:mount,NIGHT:NIGHT,DAY:DAY};
})();
