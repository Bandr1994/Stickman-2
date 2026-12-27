// ===== PROCEDURAL VISUAL EFFECTS: deterministic, seek-safe 2D effects =====
// FILM.effects(t) may return [{type,start,duration,x,y,scale,seed,intensity}]
// Supported types: explosion, smoke, fire, sparks, dust, impact, debris.
const FX_W=1920,FX_H=1080;
function fxRand(seed){let s=(seed>>>0)||1;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
function fxEase(v){v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)}
function fxCircle(x,px,py,r,color,alpha){if(r<=0||alpha<=0)return;x.globalAlpha=Math.max(0,Math.min(1,alpha));x.fillStyle=color;x.beginPath();x.arc(px,py,r,0,Math.PI*2);x.fill()}
function fxGlow(x,px,py,r,color,alpha){if(r<=1||alpha<=0)return;const g=x.createRadialGradient(px,py,1,px,py,r);g.addColorStop(0,color);g.addColorStop(1,'rgba(0,0,0,0)');x.save();x.globalCompositeOperation='screen';x.globalAlpha=alpha;x.fillStyle=g;x.fillRect(px-r,py-r,r*2,r*2);x.restore()}
function fxBurst(x,e,u,kind){
 const s=e.scale??1,intensity=e.intensity??1,seed=(e.seed??31)+(kind.length*97),rnd=fxRand(seed),age=u*(e.duration??1),fade=1-fxEase(u),count=kind==='explosion'?78:kind==='sparks'?54:kind==='debris'?24:kind==='dust'?34:42;
 const parts=[];
 for(let i=0;i<count;i++){const a=rnd()*Math.PI*2,speed=(kind==='explosion'?90+rnd()*440:kind==='sparks'?180+rnd()*560:kind==='debris'?90+rnd()*250:25+rnd()*150);parts.push({a,v:speed,delay:rnd()*.12,size:(kind==='debris'?3+rnd()*9:1.5+rnd()*4.5),life:.58+rnd()*.42,spin:(rnd()-.5)*9})}
 x.save();x.translate(e.x??FX_W/2,e.y??FX_H/2);x.scale(s,s);
 if(kind==='explosion'){
  fxGlow(x,0,0,250*fade,'rgba(255,125,35,.8)',.85*fade*intensity);
  fxCircle(x,0,0,(24+170*fxEase(Math.min(1,u*4)))*fade,'#F56B27',.8*fade);
  fxCircle(x,-12,-10,(14+100*fxEase(Math.min(1,u*3)))*fade,'#FFD36A',.92*fade);
 }
 if(kind==='fire'||kind==='explosion'){
  const flames=kind==='fire'?22:13;
  for(let i=0;i<flames;i++){const a=(i/flames)*Math.PI*2+age*1.2,rr=(kind==='fire'?35:65)*fade*(.5+.5*Math.sin(i*7.1));const px=Math.cos(a)*rr,py=Math.sin(a)*rr-age*42;fxCircle(x,px,py,(8+rnd()*19)*fade,'#FFB43D',.65*fade*intensity);fxCircle(x,px,py-5,(3+rnd()*9)*fade,'#FFF0A6',.7*fade)}
 }
 if(kind==='smoke'||kind==='explosion'||kind==='fire'||kind==='impact'){
  const n=kind==='smoke'?26:kind==='impact'?10:18;
  for(let i=0;i<n;i++){const a=i*2.399,delay=(i%6)*.035,tt=Math.max(0,age-delay),r=(9+(i%7)*4+tt*38)*s;const px=Math.cos(a)*(i%5*12+tt*17),py=Math.sin(a)*(i%4*9)-tt*(kind==='smoke'?95:62);fxCircle(x,px,py,r/s,'#4B4652',fade*(kind==='smoke'?.16:.12)*intensity)}
 }
 if(['explosion','sparks','dust','impact','debris'].includes(kind)){
  x.save();x.globalCompositeOperation='lighter';
  for(const p of parts){const tt=Math.max(0,age-.05),life=Math.max(0,1-tt/((e.duration??1)*p.life));if(!life)continue;const d=p.v*tt,px=Math.cos(p.a)*d,py=Math.sin(p.a)*d+tt*tt*(kind==='debris'?170:kind==='sparks'?220:110);x.save();x.translate(px,py);x.rotate(p.spin*tt);x.globalAlpha=life*fade*intensity;
   if(kind==='debris'){x.fillStyle=iColor(p);x.fillRect(-p.size/2,-p.size/2,p.size,p.size)}
   else{x.strokeStyle=kind==='dust'?'#C9BBA8':kind==='impact'?'#F6E5C8':'#FFD47A';x.lineWidth=p.size;x.beginPath();x.moveTo(0,0);x.lineTo(-p.size*2,-p.size*4);x.stroke()}
   x.restore()}
  x.restore();
 }
 x.restore();
}
function iColor(p){return p.size>7?'#6A5960':'#A58A72'}
function drawVisualEffects(x,t,list=[]){
 if(!Array.isArray(list))return;
 x.save();x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.globalCompositeOperation='source-over';x.filter='none';
 for(const e of list){if(!e||!Number.isFinite(e.start))continue;const duration=Math.max(.05,e.duration??.8),u=(t-e.start)/duration;if(u<0||u>1)continue;
  const types=e.type==='explosion'?['explosion']:e.type==='fire'?['fire']:e.type==='smoke'?['smoke']:e.type==='sparks'?['sparks']:e.type==='dust'?['dust']:e.type==='impact'?['impact']:e.type==='debris'?['debris']:[];
  for(const type of types)fxBurst(x,e,u,type);
 }
 x.restore();
}
