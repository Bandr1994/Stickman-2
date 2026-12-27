// ===== STICKMAN ENGINE: core. Canvas helpers, layers, camera, finish, and the renderAt wrapper. =====
// A film sets FILM = {dur, cuts, cam(shot,u,t), draw(t,c)} and the wrapper does the rest.
const W=1920,H=1080,FPS=30;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const ease=t=>{t=clamp(t);return t*t*(3-2*t)};
const easeIO=t=>{t=clamp(t);return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2};
const seg=(t,a,b)=>clamp((t-a)/(b-a));
// keyframes: kf(t,[[t0,v0],[t1,v1]...]) smooth between keys. Every pose value goes through this.
function kf(t,k){if(t<=k[0][0])return k[0][1];for(let i=1;i<k.length;i++)if(t<k[i][0])return lerp(k[i-1][1],k[i][1],ease((t-k[i-1][0])/(k[i][0]-k[i-1][0])));return k[k.length-1][1]}
// seeded random. Always consume r() whatever the branch, or props change at a cut.
function rng(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
function mk(w=W,h=H){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
const main=document.getElementById('c2d')||document.getElementById('c');const ctx=main.getContext('2d');
// Layers are created on first use: layer('bg') etc.
const L={tmp:mk(),tmp2:mk()};
function resetCanvasContext(x){
 // A render may be requested in any timestamp order. Reset the complete 2D state,
 // not only the transform/alpha fields, so one frame cannot contaminate the next.
 if(typeof x.reset==='function')x.reset();
 else{
  x.setTransform(1,0,0,1,0,0);
  x.globalAlpha=1;x.globalCompositeOperation='source-over';x.filter='none';
  x.shadowColor='rgba(0,0,0,0)';x.shadowBlur=0;x.shadowOffsetX=0;x.shadowOffsetY=0;
  x.setLineDash([]);x.lineDashOffset=0;x.lineCap='butt';x.lineJoin='miter';
 }
 x.clearRect(0,0,W,H);
 return x;
}
function clr(c){const x=c.getContext('2d');resetCanvasContext(x);return x}
function camT(x,c,pf=1){const z=1+(c.z-1)*pf,cx=W/2+(c.x-W/2)*pf,cy=H/2+(c.y-H/2)*pf,roll=(c.roll||0)*pf;x.setTransform(1,0,0,1,W/2-cx,H/2-cy);x.translate(cx,cy);x.rotate(roll);x.scale(z,z);x.translate(-cx,-cy)}
// layer(name,cam,parallax): clears the layer, applies the camera, returns the context.
function layer(name,cam,pf=1){if(!L[name])L[name]=mk();const x=clr(L[name]);if(cam)camT(x,cam,pf);return x}
function blit(dst,src,blur=0,alpha=1,mode='source-over'){dst.save();dst.globalAlpha=alpha;dst.globalCompositeOperation=mode;dst.filter=blur>.4?`blur(${blur}px)`:'none';dst.drawImage(src,0,0);dst.restore()}
// comp([['bg',blur,alpha],...]): draw layers bottom to top onto the screen.
function comp(list){ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.filter='none';ctx.globalCompositeOperation='source-over';ctx.fillStyle='#120a1c';ctx.fillRect(0,0,W,H);for(const [n,b=0,a=1,m] of list)if(L[n])blit(ctx,L[n],b,a,m)}
// wet floor reflection of a layer about a world line y. Long soft smear, never discs.
function reflect(name,wy,cam,a=.24,bl=5){const y=H/2+(wy-cam.y)*cam.z;ctx.save();ctx.beginPath();ctx.rect(0,y,W,H-y);ctx.clip();ctx.globalAlpha=a;ctx.filter=`blur(${bl}px)`;ctx.translate(0,2*y);ctx.scale(1,-1);ctx.drawImage(L[name],0,0);ctx.restore()}
function limb(x,p0,p1,w0,w1,col){const dx=p1[0]-p0[0],dy=p1[1]-p0[1],l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;
 x.fillStyle=col;x.beginPath();x.moveTo(p0[0]+nx*w0/2,p0[1]+ny*w0/2);x.lineTo(p1[0]+nx*w1/2,p1[1]+ny*w1/2);
 x.arc(p1[0],p1[1],w1/2,Math.atan2(ny,nx),Math.atan2(ny,nx)+Math.PI,true);x.lineTo(p0[0]-nx*w0/2,p0[1]-ny*w0/2);
 x.arc(p0[0],p0[1],w0/2,Math.atan2(-ny,-nx),Math.atan2(-ny,-nx)+Math.PI,true);x.closePath();x.fill()}
// two-bone IK. over = how far the target was out of reach (audited).
function ik(s,t,a,b,dir){let dx=t[0]-s[0],dy=t[1]-s[1],d=Math.hypot(dx,dy);const reach=a+b-.5;let tt=t;
 if(d>reach){dx*=reach/d;dy*=reach/d;d=reach;tt=[s[0]+dx,s[1]+dy]}
 d=Math.max(d,Math.abs(a-b)+1);const ca=clamp((a*a+d*d-b*b)/(2*a*d),-1,1),ang=Math.atan2(dy,dx)+dir*Math.acos(ca);
 return {e:[s[0]+Math.cos(ang)*a,s[1]+Math.sin(ang)*a],h:tt,over:Math.max(0,Math.hypot(t[0]-s[0],t[1]-s[1])-reach)}}
const grainTile=(()=>{const c=mk(256,256),x=c.getContext('2d'),id=x.createImageData(256,256),r=rng(7);for(let i=0;i<id.data.length;i+=4){const v=r()*255;id.data[i]=id.data[i+1]=id.data[i+2]=v;id.data[i+3]=255}x.putImageData(id,0,0);return c})();
// vignette, warm grade, moving grain. warm 0..1 lifts the grade for golden moments.
function finish(x,t,warm=0){const g=x.createRadialGradient(W/2,H/2,H*.45,W/2,H/2,H*1.05);g.addColorStop(0,'rgba(20,8,30,0)');g.addColorStop(1,'rgba(20,8,34,.6)');x.fillStyle=g;x.fillRect(0,0,W,H);
 x.save();x.globalCompositeOperation='soft-light';x.globalAlpha=.5;x.fillStyle=`rgb(255,${180+warm*30},${150+warm*10})`;x.fillRect(0,0,W,H);x.restore();
 x.save();x.globalAlpha=.05;x.globalCompositeOperation='overlay';const fi=Math.floor(t*FPS);x.translate(-((fi*97)%256),-((fi*57)%256));x.fillStyle=x.createPattern(grainTile,'repeat');x.fillRect(0,0,W+256,H+256);x.restore()}
function fadeTo(x,a){if(a>0){x.setTransform(1,0,0,1,0,0);x.fillStyle=`rgba(10,5,18,${a})`;x.fillRect(0,0,W,H)}}

 // ===== CINEMATIC LIGHTING & SHADOW SYSTEM =====
function lightingPass(x,t,o={}){
 const ambient=clamp(o.ambient??0,0,1),tint=o.tint??'255,224,190';
 if(ambient>0){x.save();x.globalCompositeOperation='soft-light';x.fillStyle='rgba('+tint+','+(ambient*.24)+')';x.fillRect(0,0,W,H);x.restore()}
 if(o.glow){for(const g of o.glow){const px=g.x??W*.5,py=g.y??H*.35,r=g.radius??320,a=clamp(g.alpha??.12,0,.55),c=g.color??'255,196,132';const grad=x.createRadialGradient(px,py,1,px,py,r);grad.addColorStop(0,'rgba('+c+','+a+')');grad.addColorStop(1,'rgba('+c+',0)');x.save();x.globalCompositeOperation='screen';x.fillStyle=grad;x.fillRect(px-r,py-r,r*2,r*2);x.restore()}}
 if(o.beam){for(const b of o.beam){const px=b.x??W*.7,py=b.y??0,w=b.width??180,h=b.height??H,a=clamp(b.alpha??.06,0,.2),c=b.color??'255,224,180';x.save();x.globalCompositeOperation='screen';x.globalAlpha=a;const grad=x.createLinearGradient(px,py,px+w,py+h);grad.addColorStop(0,'rgba('+c+',.45)');grad.addColorStop(1,'rgba('+c+',0)');x.fillStyle=grad;x.beginPath();x.moveTo(px-20,py);x.lineTo(px+w,py+h);x.lineTo(px+w+100,py+h);x.lineTo(px+45,py);x.closePath();x.fill();x.restore()}}
 if(o.vignette!==false){const v=clamp(o.vignette??.22,0,.65),g=x.createRadialGradient(W/2,H/2,H*.38,W/2,H/2,H*.85);g.addColorStop(0,'rgba(5,5,12,0)');g.addColorStop(1,'rgba(5,5,12,'+v+')');x.save();x.fillStyle=g;x.fillRect(0,0,W,H);x.restore()}
}
// Soft elliptical ground shadow under a character or prop, drawn in world coordinates.
function drawGroundShadow(x,cx,floorY,scale=1,o={}){const rx=(o.width??118)*scale,ry=(o.depth??19)*scale,dx=(o.offsetX??10)*scale,dy=(o.offsetY??3)*scale;x.save();x.globalCompositeOperation='multiply';x.globalAlpha=clamp(o.alpha??.24,0,.65);x.filter='blur('+(o.blur??9)*scale+'px)';x.fillStyle=o.color??'#171322';x.beginPath();x.ellipse(cx+dx,floorY+dy,rx,ry,o.angle??0,0,Math.PI*2);x.fill();x.restore()}
function drawCastShadow(x,x1,y1,x2,y2,width=18,o={}){x.save();x.globalCompositeOperation='multiply';x.globalAlpha=clamp(o.alpha??.2,0,.6);x.strokeStyle=o.color??'#171322';x.lineWidth=width;x.lineCap='round';x.filter='blur('+(o.blur??5)+'px)';x.beginPath();x.moveTo(x1,y1);x.lineTo(x2,y2);x.stroke();x.restore()}

// ---- timeline + reports -----
const EVENTS=[];const say=(t,k,o={})=>EVENTS.push(Object.assign({t,k},o));
let REPORT=null; // filled per frame for audit.py
function report(id,p,extra={}){if(!REPORT)return;REPORT.people[id]=Object.assign({x:p.x,y:p.y,s:p.s,face:p.face||1,walk:!!p.walk,settle:!!p.settle,hand:p._h,over:p._over,elbow:p._e,tuck:p.tuck||{},world:p._w||null},extra)}
// contact(name,a,b): two world points that must stay together (hand on prop). Audited to 3 px.
function contact(name,a,b){if(REPORT)REPORT.contacts.push([name,a,b])}
// ----- cinematic camera rig: deterministic, seek-safe camera movement -----
// Camera coordinates describe the world point at screen center; zoom is c.z.
function cameraEase(v){v=clamp(v);return v*v*(3-2*v)}
function cameraKeyframes(t,keys){
 if(!keys||!keys.length)return {};
 if(t<=keys[0].t)return Object.assign({},keys[0]);
 for(let i=1;i<keys.length;i++)if(t<keys[i].t){
  const a=keys[i-1],b=keys[i],u=cameraEase((t-a.t)/(b.t-a.t)),o={};
  for(const k of ['x','y','z','roll'])o[k]=lerp(a[k]??({x:W/2,y:H/2,z:1,roll:0}[k]),b[k]??({x:W/2,y:H/2,z:1,roll:0}[k]),u);
  return o;
 }
 return Object.assign({},keys[keys.length-1]);
}
function cameraMotion(base,t,opts={}){
 const c=Object.assign({x:W/2,y:H/2,z:1,roll:0},base||{}),strength=opts.strength??1;
 if(opts.keys){const k=cameraKeyframes(t,opts.keys);for(const key of ['x','y','z','roll'])if(Number.isFinite(k[key]))c[key]=k[key]}
 if(opts.target){const tx=opts.target.x??c.x,ty=opts.target.y??c.y,follow=clamp(opts.follow??1);c.x=lerp(c.x,tx,follow);c.y=lerp(c.y,ty,follow)}
 c.x+=(opts.x||0)*strength;c.y+=(opts.y||0)*strength;c.z*=opts.zoom??1;c.roll+=(opts.roll||0)*strength;
 const shake=opts.shake||0,rate=opts.shakeRate||17,fade=opts.shakeFade===undefined?1:clamp(opts.shakeFade);
 if(shake){const envelope=fade*(.65+.35*Math.sin(t*1.7));c.x+=Math.sin(t*rate*1.13+1.2)*shake*strength*envelope;c.y+=Math.sin(t*rate*1.71)*shake*.62*strength*envelope;c.roll+=Math.sin(t*rate*.83)*shake*.00022*strength*envelope}
 if(opts.mode==='push'){const p= cameraEase(opts.progress??0);c.z*=1+(opts.amount??.12)*p}
 if(opts.mode==='pull'){const p=cameraEase(opts.progress??0);c.z*=1-(opts.amount??.12)*p}
 if(opts.mode==='pan'){const p=cameraEase(opts.progress??0);c.x=lerp(opts.fromX??c.x,opts.toX??c.x,p)}
 if(opts.mode==='crane'){const p=cameraEase(opts.progress??0);c.y=lerp(opts.fromY??c.y,opts.toY??c.y,p)}
 c.z=clamp(c.z,.35,3.5);c.roll=clamp(c.roll,-.16,.16);
 return c;
}
function shotAt(f){const c=FILM.cuts;let s=0;for(let i=0;i<c.length-1;i++)if(f>=c[i])s=i;return s}
window.renderAt=function(t){const dur=FILM.dur;t=clamp(t,0,dur-1/60);const f=Math.round(t*FPS),s=shotAt(f),c=FILM.cuts,u=(f-c[s])/(c[s+1]-c[s]);
 resetCanvasContext(ctx);REPORT={t,f,sh:s,people:{},contacts:[],sym:0};const baseCam=FILM.cam(s,u,t),cam=cameraMotion(baseCam,t,FILM.camera?FILM.camera(s,u,t):{});FILM.draw(t,cam,s,u);
 if(typeof drawVisualEffects==='function')drawVisualEffects(ctx,t,FILM.effects?FILM.effects(t):[]);
 if(typeof environmentPass==='function')environmentPass(ctx,t,FILM.environment?FILM.environment(t):{});
 if(typeof lightingPass==='function')lightingPass(ctx,t,FILM.lighting?FILM.lighting(t):{});
 finish(ctx,t,FILM.warm?FILM.warm(t):0);const fi=FILM.fadeIn??.5,fo=FILM.fadeOut??.6;fadeTo(ctx,Math.max(fi>0?1-seg(t,0,fi):0,fo>0?seg(t,dur-fo,dur-.03):0));
 return REPORT};
window.bootFilm=()=>{window.CUTF=FILM.cuts;window.DUR=FILM.dur;window.EVENTS=EVENTS;window.PLANTS=FILM.plants?FILM.plants():{};window.READY=true};

// ===== ENVIRONMENT SYSTEM: atmospheric depth, weather, and reusable background helpers. =====
function envRand(seed){let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}
const ENV_PARTICLES=(()=>{const r=envRand(431),a=[];for(let i=0;i<110;i++)a.push({x:r()*W,y:r()*H,z:.25+r()*.75,phase:r()*Math.PI*2,size:.7+r()*2.2,speed:5+r()*18});return a})();
function drawAtmosphere(x,t,opts={}){
 const haze=clamp(opts.haze??.035,0,.22),warm=clamp(opts.warmth??0,-1,1),dust=clamp(opts.dust??.18,0,1);
 if(haze>0){const y=H*(opts.horizon??.62),g=x.createLinearGradient(0,y-H*.18,0,y+H*.32);g.addColorStop(0,'rgba(190,174,210,0)');g.addColorStop(.48,'rgba('+(warm>0?235:150)+','+(warm>0?190:170)+','+(warm>0?160:210)+','+haze+')');g.addColorStop(1,'rgba(100,115,155,0)');x.save();x.globalCompositeOperation='screen';x.fillStyle=g;x.fillRect(0,y-H*.18,W,H*.5);x.restore()}
 if(dust>0){x.save();x.globalCompositeOperation='screen';for(const p of ENV_PARTICLES){const px=(p.x+Math.sin(t*.18+p.phase)*18*p.z+W*2)%W,py=(p.y-t*p.speed*p.z+H*20)%H;x.globalAlpha=dust*.13*p.z;x.fillStyle=warm>=0?'#FFE5B5':'#D9E6FF';x.beginPath();x.arc(px,py,p.size*p.z,0,Math.PI*2);x.fill()}x.restore()}
 if(opts.light){const lx=opts.light.x??W*.72,ly=opts.light.y??H*.2,spread=opts.light.spread??.32,alpha=clamp(opts.light.alpha??.08,0,.25);x.save();x.globalCompositeOperation='screen';x.globalAlpha=alpha;const g=x.createRadialGradient(lx,ly,4,lx,ly,H*spread*2.2);g.addColorStop(0,'rgba(255,230,180,.7)');g.addColorStop(1,'rgba(255,220,170,0)');x.fillStyle=g;x.fillRect(0,0,W,H);x.restore()}
 if(opts.weather==='rain'||opts.weather==='snow'){const rain=opts.weather==='rain',count=Math.min(260,Math.max(0,opts.density??90)),r=envRand(opts.seed??17);x.save();x.lineCap='round';for(let i=0;i<count;i++){const bx=r()*W,by=(r()*H+t*(rain?520:38)*(0.55+r()))%(H+30)-15;x.globalAlpha=rain?.12+r()*.18:.35;x.strokeStyle=rain?'#DCE8FF':'#FFFFFF';x.fillStyle='#FFFFFF';if(rain){x.lineWidth=.8+r()*1.1;x.beginPath();x.moveTo(bx,by);x.lineTo(bx-7,by+24);x.stroke()}else{x.beginPath();x.arc(bx,by,1+r()*2,0,Math.PI*2);x.fill()}}x.restore()}
}
function drawDistantSilhouette(x,base,seed=1,opts={}){const r=envRand(seed),min=opts.minWidth??55,max=opts.maxWidth??135,minH=opts.minHeight??70,maxH=opts.maxHeight??240;x.save();x.fillStyle=opts.color??'rgba(35,31,65,.42)';let px=opts.start??-80;while(px<W+100){const w=min+r()*(max-min),h=minH+r()*(maxH-minH);x.fillRect(px,base-h,w,h+40);if(opts.windows){x.fillStyle=opts.windowColor??'rgba(255,210,145,.22)';for(let wy=base-h+18;wy<base-18;wy+=34)for(let wx=px+12;wx<px+w-8;wx+=25)if(r()>.45)x.fillRect(wx,wy,7,12);x.fillStyle=opts.color??'rgba(35,31,65,.42)'}px+=w+8+r()*24}x.restore()}
function drawEnvironmentGlow(x,cx,cy,radius,color='255,205,145',alpha=.22){const g=x.createRadialGradient(cx,cy,1,cx,cy,radius);g.addColorStop(0,'rgba('+color+','+alpha+')');g.addColorStop(1,'rgba('+color+',0)');x.save();x.globalCompositeOperation='screen';x.fillStyle=g;x.fillRect(cx-radius,cy-radius,radius*2,radius*2);x.restore()}
function environmentPass(x,t,opts={}){drawAtmosphere(x,t,opts)}
