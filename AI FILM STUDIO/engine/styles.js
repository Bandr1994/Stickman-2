/* STICKMAN-2 style library: original, audience-oriented character looks.
 * Presets alter character palettes and presentation hints without replacing the core rig.
 * No third-party character artwork is bundled.
 */
(function(g){
 'use strict';
 const catalog={
  classic_ink:{name:'Classic Ink',group:'evergreen',palette:{skin:'#F8E9CC',cloth:'#FF6B5E',hood:'#E4493F',hand:'#F8E9CC',face:'#1C1A2B',leg:'#2C2A49',shoe:'#17141F',finger:'#1C1A2B'},look:{outline:7,contrast:1,accent:'#FF6B5E'},use:'Everyday comedy, relatable POV, fast Shorts'},
  cinematic_story:{name:'Cinematic Story',group:'story',palette:{skin:'#F4D8B8',cloth:'#287C83',hood:'#174C59',hand:'#F4D8B8',face:'#171B28',leg:'#253044',shoe:'#111722',finger:'#171B28'},look:{outline:8,contrast:1.18,accent:'#F2A65A',rim:'#FFC58B'},use:'Narrated stories, history, emotional twists'},
  neon_action:{name:'Neon Action',group:'action',palette:{skin:'#DCEBFF',cloth:'#16C7D9',hood:'#087C9B',hand:'#DCEBFF',face:'#101A30',leg:'#222D49',shoe:'#090F20',finger:'#101A30'},look:{outline:9,contrast:1.35,accent:'#FF3F81',rim:'#50E9FF'},use:'Fights, parkour, game-like action'},
  doodle_comedy:{name:'Doodle Comedy',group:'comedy',palette:{skin:'#FFF4D8',cloth:'#F6C945',hood:'#D99D20',hand:'#FFF4D8',face:'#29251E',leg:'#4A4438',shoe:'#29251E',finger:'#29251E'},look:{outline:6,contrast:1.05,accent:'#F06B55'},use:'Funny facts, reactions, school and work skits'},
  whiteboard_explainer:{name:'Whiteboard Explainer',group:'explainer',palette:{skin:'#FFFFFF',cloth:'#F4F4F4',hood:'#D9D9D9',hand:'#FFFFFF',face:'#161616',leg:'#252525',shoe:'#111111',finger:'#161616'},look:{outline:5,contrast:1.12,accent:'#E34D4D'},use:'Science, how-to, comparisons and finance'},
  noir_mystery:{name:'Noir Mystery',group:'suspense',palette:{skin:'#D8D8D8',cloth:'#30343D',hood:'#171A21',hand:'#D8D8D8',face:'#111318',leg:'#20232A',shoe:'#08090C',finger:'#111318',coat:true},look:{outline:8,contrast:1.3,accent:'#D43B42',rim:'#C6D4E8'},use:'Mystery, suspense and dark comedy'},
  primitive_history:{name:'Primitive History',group:'history',palette:{skin:'#D9A879',cloth:'#9A603D',hood:'#67402E',hand:'#D9A879',face:'#281B16',leg:'#69452F',shoe:'#38261D',finger:'#281B16'},look:{outline:8,contrast:1.08,accent:'#E5B95C'},use:'Ancient humans, survival and historical comedy'},
  pastel_storytime:{name:'Pastel Storytime',group:'story',palette:{skin:'#F8DDCF',cloth:'#A7B9E8',hood:'#758BC4',hand:'#F8DDCF',face:'#34334A',leg:'#59627E',shoe:'#303448',finger:'#34334A'},look:{outline:6,contrast:.96,accent:'#F19C9A'},use:'Personal stories, friendship and light comedy'}
 };
 const aliases={classic:'classic_ink',cinematic:'cinematic_story',action:'neon_action',doodle:'doodle_comedy',whiteboard:'whiteboard_explainer',noir:'noir_mystery',history:'primitive_history',pastel:'pastel_storytime'};
 function get(id){return catalog[aliases[id]||id]||catalog.classic_ink}
 function apply(base,id){
  const preset=get(id),p=Object.assign({},base||{});
  for(const k of Object.keys(preset.palette))p[k]=preset.palette[k];
  p._styleId=Object.keys(catalog).find(k=>catalog[k]===preset)||'classic_ink';
  p._styleLook=preset.look;
  return p;
 }
 function list(){return Object.entries(catalog).map(([id,v])=>({id,name:v.name,group:v.group,use:v.use,accent:v.look.accent}))}
 g.StickmanStyles={catalog,get,apply,list,defaultStyle:'classic_ink'};
})(window);
