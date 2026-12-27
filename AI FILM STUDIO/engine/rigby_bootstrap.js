/* Rigby2D runtime bootstrap. Upstream modules retain their MIT OR Apache-2.0 headers. */
import { readSkeletonJson } from './vendor/rigby2d/interop.js';
import { Pose } from './vendor/rigby2d/pose.js';
import { AnimationState } from './vendor/rigby2d/state.js';
import { parseAtlas } from './vendor/rigby2d/atlas.js';
import { atlasLookup, drawSkeletonGeometry, geometryCache } from './vendor/rigby2d/draw.js';

const api={readSkeletonJson,Pose,AnimationState,parseAtlas,atlasLookup,drawSkeletonGeometry,geometryCache};
window.RIGBY_READY=Promise.resolve().then(()=>window.StickmanRigby.setRuntime(api)).then(()=>{ if(typeof window.bootFilm==='function')window.bootFilm(); return true; }).catch(error=>{ window.bootFilm?.();
 window.RIGBY_ERROR=String(error); console.error('[Stickman-2] Rigby2D runtime unavailable:',error); return false;
});
