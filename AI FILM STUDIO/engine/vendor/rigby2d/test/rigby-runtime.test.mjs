import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { readSkeletonJson } from '../vendor/rigby2d/interop.js';
import { Pose } from '../vendor/rigby2d/pose.js';
import { AnimationState } from '../vendor/rigby2d/state.js';

const fixture=JSON.parse(await readFile(new URL('./fixtures/first-key.json',import.meta.url),'utf8'));
function sampleAt(seconds){
 const {skeleton}=readSkeletonJson(fixture,'rigby-smoke');
 const pose=new Pose(skeleton),state=new AnimationState();
 assert.equal(state.play(skeleton,'late',false,0),true);
 const step=1/60,steps=Math.ceil(seconds/step);
 for(let i=0;i<steps;i++){
  const dt=Math.min(step,seconds-i*step);
  if(dt<=0)continue;
  state.update(skeleton,dt);
  state.physicsDelta=0;
  state.apply(skeleton,pose);
 }
 if(steps===0)state.apply(skeleton,pose);
 pose.physicsDelta=0;
 return pose.world.map(m=>[m.a,m.b,m.c,m.d,m.tx,m.ty]);
}

test('Rigby2D vendored runtime loads the fixture and evaluates a pose',()=>{
 const {skeleton,warnings}=readSkeletonJson(fixture,'rigby-smoke');
 assert.ok(skeleton.bones.length>=6);
 assert.ok(skeleton.animations.some(a=>a.name==='late'));
 assert.ok(Array.isArray(warnings));
});

test('Rigby2D pose evaluation is deterministic when timestamps are requested out of order',()=>{
 const expected=sampleAt(.75);
 sampleAt(.2); sampleAt(1.1); sampleAt(.45);
 assert.deepEqual(sampleAt(.75),expected);
});
