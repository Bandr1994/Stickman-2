/* Stickman-2 historical character wardrobe and environment kit.
 * Original procedural vector art; no remote assets or paid APIs.
 */
(function(g){
 'use strict';
 const wardrobes={
  mesopotamian_scribe:{cloth:'#B98A55',trim:'#E7C98A',belt:'#70452E',head:'#6A4935',type:'robe',accessory:'tablet'},
  ancient_builder:{cloth:'#A96B42',trim:'#D7B17A',belt:'#69452F',head:'#76503A',type:'tunic',accessory:'rope'},
  prehistoric_hunter:{cloth:'#806044',trim:'#C19A68',belt:'#4B3528',head:'#5B402D',type:'hide',accessory:'fur'},
  egyptian_worker:{cloth:'#D8C7A0',trim:'#B78A3F',belt:'#8A6335',head:'#5A4030',type:'kilt',accessory:'sash'},
  scholar:{cloth:'#33495B',trim:'#C7A66A',belt:'#202F3B',head:'#26333E',type:'robe',accessory:'scroll'}
 };
 function costume(x,ch,p){
  const id=p.costume||ch.costume;if(!id||!wardrobes[id])return;
  const w=wardrobes[id],s=1,br=Math.sin(p.breath||0)*3;
  x.save();x.lineJoin='round';x.lineCap='round';
  if(w.type==='robe'){
   x.fillStyle=w.cloth;x.beginPath();x.moveTo(-TW/2+8,TH-12);x.lineTo(-TW/2+24,72+br);x.lineTo(-TW/2+58,35+br);x.lineTo(TW/2-58,35+br);x.lineTo(TW/2-24,72+br);x.lineTo(TW/2-8,TH-12);x.quadraticCurveTo(0,TH+12,-TW/2+8,TH-12);x.fill();
   x.strokeStyle=w.trim;x.lineWidth=10;x.beginPath();x.moveTo(-TW/2+20,TH-15);x.lineTo(-TW/2+38,90);x.lineTo(0,TH-25);x.lineTo(TW/2-38,90);x.lineTo(TW/2-20,TH-15);x.stroke();
  }else if(w.type==='kilt'){
   x.fillStyle=w.cloth;x.beginPath();x.moveTo(-82,TH-18);x.lineTo(82,TH-18);x.lineTo(106,TH+180);x.lineTo(-104,TH+180);x.closePath();x.fill();
   x.strokeStyle=w.trim;x.lineWidth=9;x.beginPath();x.moveTo(-82,TH+5);x.lineTo(82,TH+5);x.stroke();
   x.strokeStyle='rgba(255,240,205,.45)';x.lineWidth=4;for(let i=-2;i<=2;i++){x.beginPath();x.moveTo(i*25,TH+18);x.lineTo(i*31,TH+160);x.stroke()}
  }else{
   x.fillStyle=w.cloth;x.beginPath();x.moveTo(-TW/2+8,TH-10);x.lineTo(-TW/2+22,78);x.lineTo(TW/2-22,78);x.lineTo(TW/2-8,TH-10);x.quadraticCurveTo(0,TH+18,-TW/2+8,TH-10);x.fill();
   x.strokeStyle=w.trim;x.lineWidth=12;x.beginPath();x.moveTo(-TW/2+14,TH-24);x.lineTo(TW/2-14,TH-24);x.stroke();
   if(w.type==='hide'){x.strokeStyle='#D0B18A';x.lineWidth=5;for(let i=-2;i<=2;i++){x.beginPath();x.moveTo(i*28,100);x.lineTo(i*33,TH-30);x.stroke()}}
  }
  x.fillStyle=w.belt;x.fillRect(-TW/2+8,TH-45,TW-16,19);
  x.fillStyle=w.trim;x.fillRect(-15,TH-49,30,27);
  if(w.accessory==='sash'){x.strokeStyle=w.trim;x.lineWidth=24;x.beginPath();x.moveTo(-65,80);x.lineTo(55,TH+110);x.stroke()}
  if(w.accessory==='tablet'){x.fillStyle='#B77D4C';x.fillRect(48,TH-5,35,65);x.strokeStyle='#E7C98A';x.lineWidth=3;for(let i=0;i<3;i++){x.beginPath();x.moveTo(54,TH+12+i*14);x.lineTo(76,TH+12+i*14);x.stroke()}}
  x.restore();
 }
 function headwear(x,ch,p){
  const id=p.costume||ch.costume;if(!id||!wardrobes[id])return;
  const w=wardrobes[id];x.save();
  if(id==='mesopotamian_scribe'||id==='scholar'){
   x.fillStyle=w.head;x.beginPath();x.moveTo(-88,-56);x.quadraticCurveTo(-100,-145,0,-150);x.quadraticCurveTo(100,-145,88,-56);x.quadraticCurveTo(0,-28,-88,-56);x.fill();
   x.strokeStyle=w.trim;x.lineWidth=9;x.beginPath();x.moveTo(-86,-62);x.quadraticCurveTo(0,-35,86,-62);x.stroke();
  }else if(id==='prehistoric_hunter'){
   x.fillStyle=w.head;x.beginPath();x.ellipse(0,-66,108,34,0,Math.PI,Math.PI*2);x.lineTo(95,-45);x.quadraticCurveTo(0,-18,-95,-45);x.closePath();x.fill();
  }else{
   x.fillStyle=w.trim;x.fillRect(-92,-88,184,25);x.fillStyle=w.head;x.beginPath();x.ellipse(0,-96,94,30,0,Math.PI,Math.PI*2);x.fill();
  }
  x.restore();
 }
 const palettes={
  cave:'#241D1A',desert:'#C98C54',mesopotamia:'#B57B4C',well_site:'#A9784C',workshop:'#5D5145'
 };
 function drawEnvironment(x,kind,t=0,o={}){
  const sky=o.sky||({cave:'#24201F',desert:'#DDA96B',mesopotamia:'#D5A16B',well_site:'#C99A68',workshop:'#554B43'}[kind]||'#D5A16B');
  const ground=o.ground||({cave:'#514034',desert:'#A96F42',mesopotamia:'#8B5A3B',well_site:'#79553A',workshop:'#51483E'}[kind]||'#8B6547');
  const horizon=o.horizon??H*.68;
  x.save();const grad=x.createLinearGradient(0,0,0,H);grad.addColorStop(0,sky);grad.addColorStop(1,kind==='cave'?'#171514':'#F0C48B');x.fillStyle=grad;x.fillRect(0,0,W,H);
  if(kind==='cave'){
   x.fillStyle='#171514';x.beginPath();x.moveTo(0,0);x.lineTo(W,0);x.lineTo(W,260);for(let i=12;i>=0;i--)x.lineTo(i*W/12,180+Math.sin(i*2.4)*90);x.closePath();x.fill();
   x.fillStyle='#6D5140';for(let i=0;i<8;i++){const px=i*280-40;x.beginPath();x.moveTo(px,horizon);x.lineTo(px+55,240+(i%3)*35);x.lineTo(px+145,horizon);x.fill()}
   const glow=x.createRadialGradient(W*.72,H*.53,4,W*.72,H*.53,250);glow.addColorStop(0,'rgba(255,174,76,.34)');glow.addColorStop(1,'rgba(255,174,76,0)');x.fillStyle=glow;x.fillRect(0,0,W,H);
  }else if(kind==='mesopotamia'){
   x.fillStyle='#A66C45';for(let i=0;i<5;i++){const px=130+i*390,py=horizon-170-(i%2)*55;x.fillRect(px,py,250,170);x.fillStyle='#D8A56F';for(let j=0;j<4;j++)x.fillRect(px+18+j*55,py+30,32,25);x.fillStyle='#A66C45'}
   x.fillStyle='#E1B67E';x.beginPath();x.moveTo(0,horizon-10);x.lineTo(W*.5,horizon-110);x.lineTo(W,horizon-10);x.fill();
  }else if(kind==='well_site'){
   x.fillStyle='#8D6241';x.beginPath();x.moveTo(0,horizon);x.quadraticCurveTo(W*.5,horizon-70,W,horizon);x.lineTo(W,H);x.lineTo(0,H);x.fill();
   x.fillStyle='#A9825B';x.fillRect(W*.18,horizon-210,32,210);x.fillRect(W*.72,horizon-210,32,210);x.fillRect(W*.16,horizon-220,W*.58,24);
   x.strokeStyle='#5C3D2B';x.lineWidth=12;x.beginPath();x.moveTo(W*.45,horizon-220);x.lineTo(W*.45,horizon-65);x.stroke();
   x.fillStyle='#5D9EB0';x.beginPath();x.ellipse(W*.45,horizon-20,125,34,0,0,Math.PI*2);x.fill();
  }else if(kind==='workshop'){
   x.fillStyle='#41372F';x.fillRect(0,0,W,horizon);for(let i=0;i<4;i++){x.fillStyle='#80634B';x.fillRect(120+i*440,130,300,390);x.fillStyle='#2A2522';x.fillRect(170+i*440,190,200,270)}
   const fire=x.createRadialGradient(W*.5,horizon-40,4,W*.5,horizon-40,220);fire.addColorStop(0,'rgba(255,154,61,.45)');fire.addColorStop(1,'rgba(255,154,61,0)');x.fillStyle=fire;x.fillRect(0,0,W,H);
  }else{
   x.fillStyle='#E2B276';for(let i=0;i<5;i++){x.beginPath();x.ellipse(i*520-60,horizon+20,380,90,0,0,Math.PI*2);x.fill()}
   x.fillStyle='#9A6540';x.beginPath();x.moveTo(0,horizon+10);x.quadraticCurveTo(W*.45,horizon-55,W,horizon+8);x.lineTo(W,H);x.lineTo(0,H);x.fill();
  }
  x.fillStyle=ground;x.fillRect(0,horizon,W,H-horizon);
  if(o.grain!==false){x.globalAlpha=.08;x.fillStyle='#F5D9B0';for(let i=0;i<65;i++){const px=(i*197+Math.floor(t*3))%W,py=(i*83)%H;x.fillRect(px,py,2,2)}}
  x.restore();
 }
 g.StickmanHistoricalArt={wardrobes,drawCostume:costume,drawHeadwear:headwear,drawEnvironment,environmentKinds:Object.keys(palettes)};
})(window);
