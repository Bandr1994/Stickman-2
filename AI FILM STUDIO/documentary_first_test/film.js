// 10-second documentary proof-of-pipeline: an early community well.
const BUILDER=Object.assign({},HERO,{costume:'ancient_builder'});
const smooth=t=>ease(clamp(t));
function builderPose(t){
 // Fast, readable digging cadence: a quick lift, forceful drive, brief recovery.
 const active=smooth(seg(t,2.65,2.95))*(1-smooth(seg(t,6.75,7.05)));
 const phase=(t-2.65)*Math.PI*2*1.7;
 const drive=(Math.sin(phase)+1)*.5;
 const recoil=Math.sin(phase+Math.PI*.5);
 const reveal=smooth(seg(t,7.0,8.0));
 const effort=active*(.5+.5*drive);
 return {
  x:850+active*Math.sin(phase)*3.5,
  y:432+active*(1-drive)*3.2,
  s:.9,face:1,breath:t*3.8,time:t,
  costume:'ancient_builder',
  bend:active*(.10+.055*recoil),
  look:lerp(.25,.75,reveal),lookY:lerp(.1,.55,reveal),
  brow:lerp(.05,.65,reveal),mouth:lerp(.05,.5,reveal),open:reveal*.18,
  tilt:lerp(active*.018*recoil,-.08,reveal),
  blink:blinkAt(t,[1.2,4.8,8.8]),
  // Both hands stay comfortably inside the two-bone rig reach.
  hands:{
   l:[-25+active*8*recoil,150+active*(drive*13-5)],
   r:[75-active*7*recoil,148+active*(drive*16-6)]
  },
  showH:{l:true,r:true},tuck:{l:false,r:false}
 };
}
function drawWell(x,t){
 const y=835,cx=1080;
 x.save();
 // excavated earth mound and layered soil walls
 x.fillStyle='#68432F';x.beginPath();x.ellipse(cx,y+20,160,48,0,0,Math.PI*2);x.fill();
 x.fillStyle='#A8754B';x.beginPath();x.ellipse(cx,y-8,132,42,0,0,Math.PI*2);x.fill();
 x.fillStyle='#4B3328';x.beginPath();x.ellipse(cx,y-13,104,30,0,0,Math.PI*2);x.fill();
 x.fillStyle='#30271F';x.beginPath();x.ellipse(cx,y-15,82,22,0,0,Math.PI*2);x.fill();
 // timber tripod and crossbar
 x.strokeStyle='#563A29';x.lineWidth=22;x.lineCap='round';
 x.beginPath();x.moveTo(cx-145,560);x.lineTo(cx-80,825);x.moveTo(cx+145,560);x.lineTo(cx+80,825);x.moveTo(cx-145,560);x.lineTo(cx+145,560);x.stroke();
 x.strokeStyle='#B58A5E';x.lineWidth=5;x.beginPath();x.moveTo(cx-140,555);x.lineTo(cx+140,555);x.stroke();
 // rope and bucket descend as the discovery approaches
 const r=smooth(seg(t,7.0,8.4));
 x.strokeStyle='#B99A70';x.lineWidth=7;x.beginPath();x.moveTo(cx,570);x.lineTo(cx,700+r*90);x.stroke();
 x.fillStyle='#815638';x.beginPath();x.moveTo(cx-31,700+r*90);x.lineTo(cx+31,700+r*90);x.lineTo(cx+24,750+r*90);x.lineTo(cx-24,750+r*90);x.closePath();x.fill();
 if(t>7.1){
  const a=smooth(seg(t,7.1,8.0));
  const glow=x.createRadialGradient(cx,y-16,2,cx,y-16,100);glow.addColorStop(0,'rgba(115,213,229,'+(.75*a)+')');glow.addColorStop(1,'rgba(35,129,157,0)');x.fillStyle=glow;x.fillRect(cx-110,y-120,220,180);
  x.fillStyle='rgba(65,171,195,'+(.8*a)+')';x.beginPath();x.ellipse(cx,y-16,78,19,0,0,Math.PI*2);x.fill();
  x.strokeStyle='rgba(220,248,250,'+(.75*a)+')';x.lineWidth=4;x.beginPath();x.ellipse(cx-14,y-20,34,7,-.1,0,Math.PI*2);x.stroke();
 }
 x.restore();
}
function shovel(x,t){
 const active=smooth(seg(t,2.65,2.95))*(1-smooth(seg(t,6.75,7.05)));
 const phase=(t-2.65)*Math.PI*2*1.7;
 const drive=Math.sin(phase);
 x.save();
 // A larger, quicker digging stroke instead of the barely visible idle wobble.
 x.translate(940,600);
 x.rotate(active*(.075+.105*drive));
 x.translate(-940,-600);
 const comic=FILM.styleId==='expressive_comic';
 x.lineCap='round';x.strokeStyle=comic?'#211B27':'#704A2F';x.lineWidth=comic?23:17;
 x.beginPath();x.moveTo(940,600);x.lineTo(1032,830);x.stroke();
 x.strokeStyle=comic?'#F4C542':'#704A2F';x.lineWidth=comic?13:17;
 x.beginPath();x.moveTo(940,600);x.lineTo(1032,830);x.stroke();
 x.fillStyle=comic?'#F4C542':'#9AA3A4';x.strokeStyle=comic?'#211B27':'#4C5558';x.lineWidth=comic?8:5;
 x.beginPath();x.moveTo(1002,816);x.lineTo(1061,820);x.lineTo(1044,878);
 x.quadraticCurveTo(1022,892,1007,866);x.closePath();x.fill();x.stroke();
 x.restore();
}
FILM={
 dur:10,
 topic:'How Did Humans Dig the First Wells?',
 title:'The First Well',
 visualStyle:'technical_discovery',
 cuts:[0,75,204,300],
 fadeIn:.35,fadeOut:.55,
 cam(s,u,t){
  const shots=[
   {x:960,y:540,z:1.02,roll:0},
   {x:980,y:545,z:1.16,roll:0},
   {x:960,y:535,z:1.10,roll:0}
  ];
  // Deterministic, restrained documentary camera float keeps the quiet
  // establishing/reveal beats visually alive without moving the actor rig.
  const driftX=Math.sin(t*2.15)*7.5;
  const driftY=Math.sin(t*1.55+0.8)*3.5;
  const breathing=1+Math.sin(t*1.25+0.35)*0.002;
  const shot=shots[s]||shots[0];
  return Object.assign({},shot,{
   x:shot.x+driftX,
   y:shot.y+driftY,
   z:shot.z*breathing
  });
 },
 camera(s,u,t){
  if(s===0)return {mode:'push',progress:u,amount:.035,shake:0};
  if(s===1)return {mode:'push',progress:u,amount:.075,shake:.12,shakeRate:8,shakeFade:1-u};
  return {mode:'pull',progress:u,amount:.035,shake:0};
 },
 draw(t,cam,s,u){
  let bg=layer('doc_bg',cam,.28);
  StickmanHistoricalArt.drawEnvironment(bg,'desert',t,{horizon:740});
  // distant settlement silhouettes and warm sun
  bg.fillStyle='rgba(106,67,43,.65)';
  for(let i=0;i<5;i++){const bx=520+i*205;bg.fillRect(bx,620-(i%2)*35,100,120);bg.fillStyle='#D4A36E';bg.fillRect(bx+15,640-(i%2)*35,24,28);bg.fillStyle='rgba(106,67,43,.65)'}
  const sun=bg.createRadialGradient(1220,230,12,1220,230,260);sun.addColorStop(0,'rgba(255,226,164,.7)');sun.addColorStop(1,'rgba(255,226,164,0)');bg.fillStyle=sun;bg.fillRect(900,0,640,520);
  drawWell(bg,t);
  const dirt=layer('well_dust',cam,.8);
  if(t>2.7&&t<7){for(let i=0;i<16;i++){const px=1010+((i*43+Math.floor(t*48))%120),py=760+((i*29+Math.floor(t*31))%100);dirt.globalAlpha=.12;dirt.fillStyle='#E7C18D';dirt.beginPath();dirt.arc(px,py,3+(i%4),0,Math.PI*2);dirt.fill()}dirt.globalAlpha=1}
  shovel(dirt,t);
  const ch=layer('builder',cam);
  const p=actor(ch,'ancient_builder',BUILDER,builderPose(t),cam,'rgba(255,198,133,1)',1);
  const fg=layer('doc_fg',cam);
  // cinematic foreground stones frame the action without hiding the actor
  fg.fillStyle='#6D4933';for(let i=0;i<7;i++){const px=650+i*92;fg.beginPath();fg.ellipse(px,1015-(i%3)*8,42,18,0,0,Math.PI*2);fg.fill()}
  comp([['doc_bg',0],['well_dust',0],['builder',0],['doc_fg',0]]);
  // restrained documentary title, kept inside the center-safe portrait crop
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.textAlign='center';ctx.direction='ltr';
  ctx.shadowColor='rgba(0,0,0,.65)';ctx.shadowBlur=12;ctx.fillStyle='#FFF0D5';ctx.font='bold 38px sans-serif';
  if(t<2.5)ctx.fillText('HOW HUMANS BUILT THE FIRST WELLS',960,160);
  else if(t<7)ctx.fillText('DIGGING THROUGH THE EARTH',960,160);
  else ctx.fillText('UNTIL THEY FOUND WATER',960,160);
  ctx.restore();
 },
 plants(){return {}}
};
