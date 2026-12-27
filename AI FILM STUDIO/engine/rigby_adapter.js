/* Optional Rigby2D character runtime bridge.
 * Upstream runtime is injected through window.Rigby2D; Stickman remains fully functional without it.
 * SPDX-License-Identifier: MIT
 */
(function(g){
 'use strict';
 const W=1920,H=1080, FPS=30, STEP=1/60;
 const BLENDS={normal:'source-over',additive:'lighter',multiply:'multiply',screen:'screen'};
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function affine(src,dst){
  const [x0,y0,x1,y1,x2,y2]=src,[X0,Y0,X1,Y1,X2,Y2]=dst;
  const den=x0*(y1-y2)+x1*(y2-y0)+x2*(y0-y1);
  if(Math.abs(den)<1e-8)return null;
  const a=(X0*(y1-y2)+X1*(y2-y0)+X2*(y0-y1))/den;
  const c=(X0*(x2-x1)+X1*(x0-x2)+X2*(x1-x0))/den;
  const e=(X0*(x1*y2-x2*y1)+X1*(x2*y0-x0*y2)+X2*(x0*y1-x1*y0))/den;
  const b=(Y0*(y1-y2)+Y1*(y2-y0)+Y2*(y0-y1))/den;
  const d=(Y0*(x2-x1)+Y1*(x0-x2)+Y2*(x1-x0))/den;
  const f=(Y0*(x1*y2-x2*y1)+Y1*(x2*y0-x0*y2)+Y2*(x0*y1-x1*y0))/den;
  return {a,b,c,d,e,f};
 }
 function drawTriangle(ctx,img,uv,pos,alpha){
  const m=affine([uv[0]*img.width,uv[1]*img.height,uv[2]*img.width,uv[3]*img.height,uv[4]*img.width,uv[5]*img.height],pos);
  if(!m)return;
  ctx.save();ctx.globalAlpha*=alpha;
  ctx.beginPath();ctx.moveTo(pos[0],pos[1]);ctx.lineTo(pos[2],pos[3]);ctx.lineTo(pos[4],pos[5]);ctx.closePath();ctx.clip();
  ctx.transform(m.a,m.b,m.c,m.d,m.e,m.f);ctx.drawImage(img,0,0);ctx.restore();
 }
 function renderGeometry(ctx,sk,pose,lookup,draw,opts={}){
  const cache=draw.geometryCache();
  draw.drawSkeletonGeometry(sk,pose,lookup,(tex,blend,positions,uvs,triangles,light)=>{
   if(!tex||!positions||!uvs||!triangles)return;
   const img=tex.image||tex;
   if(!img||!img.width||!img.height)return;
   const alpha=clamp((light&&light[3]!==undefined?light[3]:1)*(opts.opacity??1),0,1);
   ctx.save();ctx.globalCompositeOperation=BLENDS[blend]||'source-over';
   // Preserve the artwork's per-slot RGB tint without mutating shared atlas images.
   if(light&&((light[0]??1)!==1||(light[1]??1)!==1||(light[2]??1)!==1)){
    // Tinting is handled by the runtime's geometry/light data in WebGL. Canvas keeps texture color;
    // alpha and blend mode are preserved here to avoid expensive full-page tint copies per frame.
   }
   for(let i=0;i<triangles.length;i+=3){
    const ids=[triangles[i],triangles[i+1],triangles[i+2]];
    const p=[],u=[];
    for(const id of ids){p.push(positions[id*2],-positions[id*2+1]);u.push(uvs[id*2],uvs[id*2+1]);}
    drawTriangle(ctx,img,u,p,alpha);
   }
   ctx.restore();
  },{cache});
 }
 function createBridge(){
  const assets=new Map(); let runtime=null, ready=false, lastError=null;
  function setRuntime(api){
   const required=['readSkeletonJson','Pose','AnimationState','parseAtlas','atlasLookup','drawSkeletonGeometry','geometryCache'];
   const missing=required.filter(k=>typeof api?.[k]!=='function');
   if(missing.length)throw new Error('Rigby2D runtime missing: '+missing.join(', '));
   runtime=api;ready=true;return true;
  }
  async function load(id,manifest){
   if(!runtime)throw new Error('Rigby2D runtime has not been registered');
   if(!manifest||!manifest.skeleton||!manifest.atlas||!Array.isArray(manifest.pages))throw new Error('Expected {skeleton, atlas, pages:[{name,src}]}');
   const parsed=runtime.readSkeletonJson(typeof manifest.skeleton==='string'?JSON.parse(manifest.skeleton):manifest.skeleton,manifest.name||id);
   const sk=parsed.skeleton||parsed;
   const atlas=runtime.parseAtlas(manifest.atlas);
   const images=new Map();
   await Promise.all(manifest.pages.map(p=>new Promise((resolve,reject)=>{
    const img=new Image();img.onload=()=>{images.set(p.name,img);resolve();};img.onerror=()=>reject(new Error('Could not load Rigby atlas page: '+p.name));img.src=p.src;
   })));
   const lookup=runtime.atlasLookup(atlas,page=>images.get(page.name)||null);
   assets.set(id,{sk,atlas,lookup,images,manifest});return {id,bones:sk.bones?.length||0,animations:(sk.animations||[]).map(a=>a.name)};
  }
  function poseAt(asset,animation,time,loop=true){
   const pose=new runtime.Pose(asset.sk),state=new runtime.AnimationState();
   if(animation&&!state.play(asset.sk,animation,loop,0))throw new Error('Unknown Rigby2D animation: '+animation);
   // Re-evaluate from the setup pose for every requested timestamp. Fixed substeps make seeking
   // independent of previous render calls and avoid cumulative drift in offline frame rendering.
   const steps=Math.max(0,Math.ceil(Math.max(0,time)/STEP));
   for(let i=0;i<steps;i++){
    const dt=Math.min(STEP,Math.max(0,time-i*STEP));
    if(dt<=0)continue;
    state.update(asset.sk,dt);
    state.physicsDelta=0; // deterministic baseline: physics constraints are intentionally disabled in v1 bridge
    state.apply(asset.sk,pose);
   }
   if(steps===0){state.apply(asset.sk,pose);}
   pose.physicsDelta=0;
   pose.updateWorld(asset.sk);
   return pose;
  }
  function render(ctx,t,cam){
   if(!runtime||!assets.size)return;
   for(const [id,a] of assets){
    const cfg=a.manifest.transform||{},pose=poseAt(a,a.manifest.animation,t-(a.manifest.start||0),a.manifest.loop!==false);
    ctx.save();
    const zoom=cam?.z??1,roll=cam?.roll??0,cx=cam?.x??W/2,cy=cam?.y??H/2;
    // First place the rig in Stickman's 1920x1080 world, then apply the exact same camera transform as camT().
    ctx.translate(W/2-cx,H/2-cy);ctx.translate(cx,cy);ctx.rotate(roll);ctx.scale(zoom,zoom);ctx.translate(-cx,-cy);
    ctx.translate(cfg.x??W/2,cfg.y??H/2);ctx.scale(cfg.scale??1,-(cfg.scale??1));
    renderGeometry(ctx,a.sk,pose,a.lookup,runtime,{opacity:cfg.opacity??1});
    ctx.restore();
   }
  }
  return {setRuntime,load,render,remove:id=>assets.delete(id),clear:()=>assets.clear(),has:id=>assets.has(id),get ready(){return ready;},get error(){return lastError;}};
 }
 const bridge=createBridge();
 g.StickmanRigby=bridge;
 g.Rigby2DCanvas={affine,drawTriangle,renderGeometry};
})(window);
