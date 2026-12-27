/* Optional Flork-inspired character renderer.
 * Uses the existing actor anchors and two-bone IK lengths verbatim.
 * Drawing only: no pose edits, no random calls, no rig changes.
 */
(function(g){
 'use strict';
 const INK='#202027', PAPER='#FFFDF8', SHADE='rgba(35,35,42,.10)';
 function strokeJoint(x,a,b,width,color=INK){
  x.save();x.strokeStyle=color;x.lineWidth=width;x.lineCap='round';x.lineJoin='round';
  x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.stroke();x.restore();
 }
 function faceLayer(x,p){
  if(p.noFace)return;
  const look=p.look||0,lookY=p.lookY||0,fx=look*46,fy=lookY*18+6,blink=p.blink||0;
  x.save();x.strokeStyle=INK;x.fillStyle=INK;x.lineCap='round';x.lineJoin='round';
  // Accessories first; expression marks are always the final face layer.
  if(p.glasses){
   x.save();x.translate(0,p.glassY||0);x.rotate(p.glassR||0);x.lineWidth=5;
   for(const side of [-1,1]){x.beginPath();x.roundRect(fx+side*32-26,fy-15,52,31,12);x.stroke()}
   x.beginPath();x.moveTo(fx-8,fy-6);x.lineTo(fx+8,fy-6);x.stroke();x.restore();
  }
  for(let i=0;i<2;i++){
   const ex=(i?30:-30)+fx*(i?1.1:.9),by=fy-30-(p.brow||0)*7,sl=(p.sad||0)*8*(i?-1:1);
   x.lineWidth=7;
   if(p.laugh){x.beginPath();x.arc(ex,fy+7,14,Math.PI*1.1,Math.PI*1.9);x.stroke()}
   else if(blink>.5){x.beginPath();x.moveTo(ex-12,fy);x.lineTo(ex+12,fy);x.stroke()}
   else{x.beginPath();x.ellipse(ex,fy,7,13*(1-blink*1.6)+2+(p.wide||0)*4,0,0,Math.PI*2);x.fill()}
   x.lineWidth=6;x.beginPath();x.moveTo(ex-14,by+sl);x.lineTo(ex+14,by-sl);x.stroke();
  }
  const mx=fx*.95,my=fy+44,mw=p.mouthW||26,mouth=p.mouth||0;
  x.lineWidth=7;x.beginPath();
  if((p.open||0)>.02){x.ellipse(mx,my+6,14+(p.open||0)*7,5+(p.open||0)*17,0,0,Math.PI*2);x.fill()}
  else{x.moveTo(mx-mw,my-mouth*5);x.quadraticCurveTo(mx,my+mouth*22,mx+mw,my-mouth*5);x.stroke()}
  x.restore();
 }
 function drawPerson(x,ch,p){
  x.save();
  const br=Math.sin(p.breath||0)*3,face=p.face||1,feet=p.feet||{l:[-48,STANDY],r:[48,STANDY]};
  // Same anchors, side order, IK calls and segment lengths as the standard renderer.
  if(!p.noLegs)for(const k of (face<0?['r','l']:['l','r'])){
   const hip=[k==='l'?-46:46,TH-14],foot=feet[k],r=ik(hip,foot,THIGH,SHIN,face<0?1:-1);
   strokeJoint(x,hip,r.e,17);strokeJoint(x,r.e,r.h,15);
   x.fillStyle=PAPER;x.strokeStyle=INK;x.lineWidth=7;x.beginPath();
   x.roundRect(r.h[0]-(face<0?58:20),r.h[1]+6,78,28,13);x.fill();x.stroke();
   if(g.StickmanHistoricalArt)g.StickmanHistoricalArt.drawFootwear(x,ch,p,k);
  }
  if(p.bend){x.translate(0,TH-14);x.rotate(p.bend);x.translate(0,-(TH-14))}
  const headY=-HR-20+br+(p.headY||0);
  x.save();x.translate(p.headX||0,0);
  // A single connected pale head-and-torso contour; there is no separate neck.
  x.fillStyle=PAPER;x.strokeStyle=INK;x.lineWidth=14;x.lineJoin='round';x.lineCap='round';
  x.beginPath();x.moveTo(0,headY-HR);
  x.bezierCurveTo(-112,headY-HR,-118,headY+68,-82,headY+HR-7);
  x.quadraticCurveTo(-108,headY+HR+8,-108,58);
  x.lineTo(-94,TH+18);x.quadraticCurveTo(0,TH+40,94,TH+18);
  x.lineTo(108,58);x.quadraticCurveTo(108,headY+HR+8,82,headY+HR-7);
  x.bezierCurveTo(118,headY+68,112,headY-HR,0,headY-HR);x.closePath();
  x.shadowColor='rgba(0,0,0,.13)';x.shadowBlur=7;x.shadowOffsetY=3;x.fill();x.shadowColor='transparent';x.shadowBlur=0;x.shadowOffsetY=0;x.stroke();
  x.save();x.clip();const shade=x.createLinearGradient(35,0,120,0);shade.addColorStop(0,'rgba(80,80,90,0)');shade.addColorStop(1,SHADE);x.fillStyle=shade;x.fillRect(30,headY-HR,100,TH+HR+240);x.restore();
  x.restore();
  // Historical clothing and headwear remain optional, subdued accessory overlays.
  if(g.StickmanHistoricalArt){x.save();x.globalAlpha=.28;g.StickmanHistoricalArt.drawCostume(x,ch,p,br);x.restore()}
  const shoulders={l:[-TW/2+34,34+br],r:[TW/2-34,34+br]},hands=p.hands||{};
  p._h={};p._over={};p._e={};
  for(const k of ['l','r']){
   const start=shoulders[k],target=hands[k]||[start[0]+(k==='l'?-24:24),start[1]+UA+FA-14],side=k==='l'?1:-1;
   const dir=(p.tuck&&p.tuck[k])?-side:(p.walk?(face>0?1:-1):side),r=ik(start,target,UA,FA,dir);
   strokeJoint(x,start,r.e,17);strokeJoint(x,r.e,r.h,15);
   if(p.showH&&p.showH[k]){x.fillStyle=PAPER;x.strokeStyle=INK;x.lineWidth=6;x.beginPath();x.arc(r.h[0]+8,r.h[1],15,0,Math.PI*2);x.fill();x.stroke()}
   p._h[k]=r.h;p._over[k]=r.over;p._e[k]=r.e;
  }
  x.save();x.translate(p.headX||0,headY);x.rotate(p.tilt||0);
  if(ch.hair){x.fillStyle=ch.hair;x.beginPath();x.arc(0,-22,HR*.96,Math.PI,Math.PI*2);x.fill()}
  if(g.StickmanHistoricalArt)g.StickmanHistoricalArt.drawHeadwear(x,ch,p);
  if(p.hat){x.fillStyle='#F4F0E7';x.strokeStyle=INK;x.lineWidth=8;x.beginPath();x.ellipse(0,-68,145,20,0,0,Math.PI*2);x.fill();x.stroke()}
  faceLayer(x,p);
  x.restore();x.restore();return p;
 }
 g.StickmanFlorkAlt=Object.freeze({id:'flork_alt',description:'Pale connected silhouette, fixed dark outlines, simple shading and independent expressions.',drawPerson,isEnabled:film=>!!film&&film.characterRenderLayer==='flork_alt'});
})(window);
