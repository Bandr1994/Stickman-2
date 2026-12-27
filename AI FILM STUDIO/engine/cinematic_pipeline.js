/* Documentary cinematic defaults. Existing film-authored callbacks always win. */
(function(g){
 'use strict';
 const defaults={
  cinematic_historical:{warmth:.72,haze:.075,dust:.42,ambient:.22,tint:'255,194,137',glow:'255,166,92'},
  educational_explainer:{warmth:.08,haze:0,dust:0,ambient:.08,tint:'238,245,255',glow:'255,255,255'},
  ancient_civilization:{warmth:.82,haze:.09,dust:.5,ambient:.2,tint:'255,188,122',glow:'255,157,79'},
  technical_discovery:{warmth:.18,haze:.025,dust:.06,ambient:.12,tint:'210,231,245',glow:'255,190,115'},
  scientific_documentary:{warmth:.12,haze:.11,dust:.2,ambient:.17,tint:'164,210,238',glow:'110,190,255'}
 };
 function apply(film){
  if(!film||!g.StickmanVisualDirector)return null;
  let plan=g.StickmanVisualDirector.apply(film);
  const requestedStyle=g.StickmanStyleRegistry && g.StickmanStyleRegistry.resolve(film.styleId||g.StickmanStyleRegistry.defaultStyleId);
  if(requestedStyle && requestedStyle.visualProfileId && g.StickmanVisualDirector.profiles[requestedStyle.visualProfileId]){
   film.visualStyle=requestedStyle.visualProfileId;
   film.characterStyle=g.StickmanVisualDirector.profiles[requestedStyle.visualProfileId].characterStyle;
   plan=g.StickmanVisualDirector.apply(film);
  }
  if(!g.StickmanStyleRegistry)throw new Error('StickmanStyleRegistry must load before the cinematic pipeline');
  const style=g.StickmanStyleRegistry.applyFilm(film,film.styleId||g.StickmanStyleRegistry.defaultStyleId);
  const d=style.lightingDefaults||defaults[plan.id]||defaults.cinematic_historical;
  if(!film.camera)film.camera=(shot,u,t)=>({mode:shot%2?'pull':'push',progress:u,amount:.055,shake:0.0});
  if(!film.lighting)film.lighting=(t)=>({ambient:d.ambient,tint:d.tint,vignette:.25,glow:[{x:W*.72,y:H*.24,radius:W*.32,alpha:.16,color:d.glow}],beam:plan.id==='cinematic_historical'||plan.id==='ancient_civilization'?[{x:W*.68,y:0,width:W*.16,height:H*.8,alpha:.055,color:'255,220,174'}]:[]});
  if(!film.environment)film.environment=(t)=>({warmth:d.warmth,haze:d.haze,dust:d.dust,light:{x:W*.72,y:H*.2,spread:.3,alpha:.08}});
  film.documentaryArt=g.StickmanHistoricalArt;
  film.documentaryPlan=plan;
  film.styleProfile=style;
  return plan;
 }
 g.StickmanCinematicPipeline={apply,defaults};
})(window);
