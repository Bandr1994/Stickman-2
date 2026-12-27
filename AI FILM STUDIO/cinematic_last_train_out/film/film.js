const ARTHUR={skin:'#E9C6A0',cloth:'#24374A',hood:'#172737',hand:'#E9C6A0',face:INK,leg:'#1A2532',shoe:'#11151B',finger:INK,hair:'#3A2418'};
const VICTOR={skin:'#D9CDD4',cloth:'#17171D',hood:'#0E0E13',hand:'#D9CDD4',face:'#17171D',leg:'#111116',shoe:'#08080B',finger:'#17171D',coat:true,hair:'#17171D'};
const EMILY={skin:'#E9C6A0',cloth:'#D9C7A8',hood:'#AEB3A6',hand:'#E9C6A0',face:INK,leg:'#6F5B46',shoe:'#4A3628',finger:INK,hair:'#A36A42'};
const CONDUCTOR={skin:'#D4B493',cloth:'#263D62',hood:'#172A48',hand:'#D4B493',face:INK,leg:'#172A48',shoe:'#11151B',finger:INK,hair:'#3A302A'};

function stationSky(x,t,flash=0){
 let g=x.createLinearGradient(0,0,0,850);
 g.addColorStop(0,flash>.5?'#E8E7F2':'#252F63');g.addColorStop(.55,'#4A477A');g.addColorStop(1,'#A66E74');x.fillStyle=g;x.fillRect(-500,-500,2920,1700);
 x.fillStyle='rgba(15,18,43,.78)';
 for(const b of [[-320,240,500,510],[230,310,420,440],[680,230,430,520],[1150,290,520,460],[1690,210,560,540],[2220,330,450,420]]){x.fillStyle='#242847';x.fillRect(b[0],b[1],b[2],b[3]);x.fillStyle='#4C5272';for(let yy=b[1]+70;yy<b[1]+b[3]-40;yy+=150)for(let xx=b[0]+55;xx<b[0]+b[2]-30;xx+=130)x.fillRect(xx,yy,50,68)}
 x.fillStyle='#15182B';x.fillRect(-500,690,2920,240);
 x.fillStyle='#5B5F78';for(let i=-6;i<18;i+=2)x.fillRect(i*180,700,5,220);
 x.fillStyle='#777A8C';x.fillRect(-500,735,2920,22);x.fillRect(-500,910,2920,28);
 if(flash>.15){x.fillStyle=`rgba(220,232,255,${flash*.42})`;x.fillRect(-500,-500,2920,1700)}
}
function drawTrain(x,trainX=560,withSmoke=true){
 x.fillStyle='#17202A';x.beginPath();x.roundRect(trainX,470,1320,330,[28,28,20,20]);x.fill();
 x.fillStyle='#26354A';x.fillRect(trainX+20,500,1280,250);
 x.fillStyle='#A8483D';x.fillRect(trainX+20,610,1280,140);
 x.fillStyle='#C9B58C';for(let i=0;i<7;i++)x.fillRect(trainX+90+i*170,525,112,74);
 x.fillStyle='#253A50';for(let i=0;i<7;i++)x.fillRect(trainX+98+i*170,533,96,58);
 x.fillStyle='#E6CFA1';for(let i=0;i<7;i++){x.beginPath();x.arc(trainX+146+i*170,562,8,0,7);x.fill()}
 x.fillStyle='#10131A';for(const wx of [trainX+170,trainX+1140]){x.beginPath();x.arc(wx,790,62,0,7);x.fill();x.fillStyle='#4D5563';x.beginPath();x.arc(wx,790,28,0,7);x.fill();x.fillStyle='#10131A'}
 x.fillStyle='#2E3B49';x.fillRect(trainX+1120,420,180,90);x.fillRect(trainX+1160,350,100,74);
 x.fillStyle='#D8D1B8';x.beginPath();x.arc(trainX+1190,510,54,0,7);x.fill();
 if(withSmoke){x.fillStyle='rgba(210,213,210,.38)';for(let i=0;i<5;i++){x.beginPath();x.ellipse(trainX+1210+i*24,300-i*38,52+i*12,34+i*8,0,0,7);x.fill()}}
}
function clockTower(x){
 x.fillStyle='#24233A';x.fillRect(1680,170,190,520);x.fillStyle='#343555';x.fillRect(1660,150,230,70);
 x.fillStyle='#CDBD91';x.beginPath();x.arc(1775,330,74,0,7);x.fill();x.strokeStyle='#26243A';x.lineWidth=12;x.beginPath();x.arc(1775,330,62,0,7);x.stroke();
 x.strokeStyle='#26243A';x.lineWidth=8;x.beginPath();x.moveTo(1775,330);x.lineTo(1775,282);x.moveTo(1775,330);x.lineTo(1818,348);x.stroke();
}
function rain(x,t,active=true){
 if(!active)return;const r=rng(71);
 x.strokeStyle='rgba(195,213,235,.42)';x.lineWidth=3;x.beginPath();
 for(let i=0;i<170;i++){const x0=r()*2100-100+(t*290)%500,y0=r()*1000+(t*430)%900;x.moveTo(x0,y0);x.lineTo(x0-18,y0+44)}
 x.stroke();
}
function timerDevice(x,tx,ty,sec=10){
 x.fillStyle='#30323A';x.roundRect(tx-80,ty-54,160,108,12);x.fill();x.fillStyle='#15171D';x.fillRect(tx-64,ty-38,128,76);
 x.fillStyle='#D74B45';x.font='700 56px monospace';x.textAlign='center';x.textBaseline='middle';x.fillText(String(sec).padStart(2,'0'),tx,ty);
 x.fillStyle='#C79B66';x.fillRect(tx-72,ty-62,18,42);x.fillRect(tx+54,ty-62,18,42);
}
function keyProp(x,kx,ky){
 x.fillStyle='#CDB675';x.beginPath();x.arc(kx,ky,18,0,7);x.fill();x.fillStyle='#6E5B35';x.beginPath();x.arc(kx,ky,7,0,7);x.fill();
 x.fillRect(kx-6,ky+14,12,64);x.fillRect(kx-6,ky+55,35,10);
}

const cuts=[0,90,150,240,330,450,540,600,690,780,870,960,1050,1140,1230,1320,1410,1470,1560,1650,1710,1800];
function camera(s,u,t){
 const c=[
  {x:960,y:540,z:.78,b:[12,5,0]},
  {x:1775,y:330,z:2.15,b:[16,10,0]},
  {x:860,y:760,z:1.45,b:[12,6,0]},
  {x:790,y:850,z:2.75,b:[20,14,0]},
  {x:1320,y:620,z:1.18,b:[10,5,0]},
  {x:670,y:700,z:1.18,b:[8,5,0]},
  {x:1770,y:650,z:1.45,b:[12,7,0]},
  {x:1120,y:690,z:1.12,b:[8,4,0]},
  {x:1250,y:700,z:.9,b:[8,4,0]},
  {x:1180,y:720,z:1.05,b:[8,4,0]},
  {x:1470,y:620,z:1.16,b:[8,4,0]},
  {x:1340,y:500,z:1.08,b:[10,5,0]},
  {x:1120,y:360,z:1.18,b:[10,5,0]},
  {x:1460,y:620,z:1.25,b:[12,6,0]},
  {x:1060,y:820,z:1.2,b:[10,5,0]},
  {x:1060,y:820,z:1.35,b:[12,6,0]},
  {x:1460,y:700,z:1.3,b:[10,5,0]},
  {x:1380,y:820,z:1.48,b:[14,7,0]},
  {x:1060,y:820,z:1.1,b:[8,4,0]},
  {x:1580,y:610,z:1.32,b:[12,6,0]},
  {x:1580,y:610,z:2.25,b:[18,10,0]}
 ][s];
 return {x:c.x+(s%2?.0:lerp(-18,18,ease(u))),y:c.y,z:c.z,b:c.b};
}

FILM={dur:60,cuts,fadeIn:.5,fadeOut:.8,
 cam:camera,
 draw(t,cam,shot,u){
  const flash=Math.pow(Math.max(0,Math.sin(t*2.35)),18);
  let x=layer('sky',cam,.55);stationSky(x,t,flash);clockTower(x);rain(x,t);
  x=layer('train',cam,.8);drawTrain(x,560-(shot>=11?ease(u)*120:0),true);
  x=layer('people',cam);
  const arthur={x:shot<3?720+ease(u)*230:shot<12?820:t>37?1180:1080,y:830,s:.82,face:1,breath:t*2.5,brow:kf(t,[[0,-.2],[8,.3],[20,.5],[48,.1]]),sad:kf(t,[[8,-.2],[20,.2],[42,-.4]]),mouth:kf(t,[[0,.2],[5,.6],[20,.4],[42,.8],[50,.2]]),look:kf(t,[[3,.7],[8,.9],[20,-.1],[44,.4]]),lookY:.1,blink:blinkAt(t,[4.2,18.6,33.4,49.8]),hands:{},tuck:{l:true,r:true}};
  if(shot===3||shot===15||shot===17)arthur.hands={l:[-80,170],r:[80,170]};
  actor(x,'arthur',ARTHUR,arthur,cam,'rgba(220,210,190,.8)',1);
  if(shot>=6&&shot<=11){
   const vx=shot===7?1650:shot>=8?1500-ease(u)*380:1420;
   const victor={x:vx,y:810,s:.72,face:-1,breath:t*1.8,brow:-.2,sad:-.15,mouth:.12,look:.2,flut:.8,time:t,hat:true,glasses:false,hands:{}};
   actor(x,'victor',VICTOR,victor,cam,'rgba(205,195,210,.55)',-1);
  }
  if(shot===5||shot===13){const cp={x:640,y:830,s:.75,face:1,breath:t*2,brow:-.1,mouth:.1,glasses:false,hat:true};actor(x,'conductor',CONDUCTOR,cp,cam)}
  if(shot===4){const em={x:1460,y:800,s:.68,face:-1,breath:t*2.6,brow:.2,mouth:.7,open:.15,hat:false,look:.4};actor(x,'emily',EMILY,em,cam,'rgba(255,220,170,.7)',-1)}
  if(shot===13){const em={x:1310,y:790,s:.62,face:-1,breath:t*2.4,look:-.2,mouth:.3,open:.1};actor(x,'emily',EMILY,em,cam)}
  if(shot===16){const em={x:1380,y:820,s:.62,face:1,breath:t*2.7,look:.6,mouth:.45,open:.1};actor(x,'emily',EMILY,em,cam)}
  if(shot===19||shot===20){
   const victor={x:1580,y:820,s:.76,face:-1,breath:t*1.7,brow:-.2,sad:-.2,mouth:0.35,time:t,flut:.8,hat:shot===19,hands:{}};
   actor(x,'victor',VICTOR,victor,cam,'rgba(205,195,210,.55)',-1);
  }
  x=layer('clock',cam);if(shot===1){clockTower(x)}
  x=layer('fx',cam);
  if(shot===2||shot===14||shot===15||shot===17||shot===20)timerDevice(x,1020,750,shot===14?10:shot===20?1:shot===2?60:0);
  if(shot===16)keyProp(x,1350,760);
  if(shot===10){x.strokeStyle='#E8D58A';x.lineWidth=18;x.beginPath();x.moveTo(700,720);x.lineTo(820,720);x.stroke()}
  x=layer('fg',cam,1.45);rain(x,t,true);
  comp([['sky',cam.b[0]],['train',cam.b[1]],['clock',cam.b[1]*.5],['people',0],['fx',0],['fg',cam.b[2],.35]]);
 },
 warm(t){return clamp(.12+ease(seg(t,41,52))*0.16)},
 plants(){return {arthur:[1.2,5.2,8.7,16.4,24.2,33.2,41.5,48.8],victor:[18.4,23.6,27.2,31.2],emily:[38.8,47.8]}}
};

say(.2,'thunder');say(3,'whistle');say(8.2,'tick');say(15.4,'metal');
say(18.1,'footstep');say(23.6,'footstep');say(26.8,'footstep');say(29.8,'metal');
say(35.4,'wind');say(41.4,'tick');say(44.7,'metal');say(49.2,'metal');say(52.1,'thunder');
say(57.2,'tick');
