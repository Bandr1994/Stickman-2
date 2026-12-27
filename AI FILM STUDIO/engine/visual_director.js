/* Stickman-2 Visual Director
 * Routes educational topics to an art direction and production plan.
 * This is deterministic, offline, and uses no external AI/API.
 */
(function(g){
 'use strict';
 const profiles={
  cinematic_historical:{
   id:'cinematic_historical',name:'Cinematic Historical Stickman',characterStyle:'cinematic_story',
   palette:{sky:'#D7A66A',earth:'#68442F',stone:'#9B8065',accent:'#E7B65F'},
   scene:{environment:'period_accurate_reconstruction',lighting:'warm_directional',camera:'cinematic_dolly_and_closeups',depth:'layered_parallax',props:'historical_tools_and_materials'},
   storytelling:'Show a human character discovering or experiencing the event; use close-ups of hands, faces, tools and decisive moments.'
  },
  educational_explainer:{
   id:'educational_explainer',name:'Educational Explainer',characterStyle:'whiteboard_explainer',
   palette:{background:'#F5F3EC',ink:'#20242B',accent:'#D84B45',secondary:'#397D9B'},
   scene:{environment:'clean_explainer_space',lighting:'even_clear',camera:'diagram_reframe_and_zoom',depth:'flat_layers',props:'labels_arrows_cutaways_and_numbered_steps'},
   storytelling:'Explain one mechanism at a time with clear labels, arrows, cross-sections and visual comparisons.'
  },
  ancient_civilization:{
   id:'ancient_civilization',name:'Ancient Civilization',characterStyle:'primitive_history',
   palette:{sky:'#C68C59',earth:'#A56B43',clay:'#B65C3D',accent:'#E1B96E'},
   scene:{environment:'historically_grounded_settlement',lighting:'sunlight_and_torchlight',camera:'establishing_shot_then_human_scale',depth:'architectural_layers',props:'period_clothing_tools_tablets_and_buildings'},
   storytelling:'Make the place and era legible through architecture, clothing, materials, writing surfaces and tools.'
  },
  technical_discovery:{
   id:'technical_discovery',name:'Technical Discovery',characterStyle:'whiteboard_explainer',
   palette:{background:'#E9EEF0',ink:'#28343A',accent:'#D45B43',water:'#388DB0'},
   scene:{environment:'demonstration_and_cutaway',lighting:'high_readability',camera:'macro_detail_and_sectional_view',depth:'exploded_layers',props:'mechanisms_measurements_flow_arrows_and_material_labels'},
   storytelling:'Show how it works: materials, tools, sequence, internal structure, cause and effect.'
  },
  scientific_documentary:{
   id:'scientific_documentary',name:'Scientific Documentary',characterStyle:'cinematic_story',
   palette:{sky:'#17364B',earth:'#49616B',water:'#3196B5',accent:'#E4C46B'},
   scene:{environment:'natural_world_or_scientific_cutaway',lighting:'atmospheric_but_legible',camera:'scale_reveal_and_smooth_tracking',depth:'realistic_layered_depth',props:'accurate_diagrams_particles_and_scale_cues'},
   storytelling:'Move between the real-world phenomenon and a simplified scientific cutaway; make scale and processes understandable.'
  }
 };
 const rules=[
  ['technical_discovery',/بئر|حفر|حفريات|آلة|عجلة|رافعة|مضخة|جسر|قوس|ساقية|ريّ|منشار|مسمار|كيف يعمل|كيف صنعت|mechanism|machine|well|drill|pump|wheel|bridge|engineering|how it works|invention process/],
  ['ancient_civilization',/الكتابة|الخط|المسمارية|الهيروغليفية|مصر القديمة|بلاد الرافدين|سومر|بابل|حضارة|الفراعنة|الطين|الألواح|ancient|civilization|cuneiform|hieroglyph|mesopotamia|sumer|babylon|pharaoh|first writing/],
  ['scientific_documentary',/المياه الجوفية|الزلازل|البراكين|الفضاء|الكواكب|النجوم|الأرض|المحيط|الطقس|المناخ|التطور|الجسم|الدماغ|كيف تتكون|groundwater|earth|geology|volcano|earthquake|space|planet|ocean|climate|evolution|human body|science/],
  ['educational_explainer',/شرح|مقارنة|الفرق بين|لماذا|كيف يحدث|خطوة بخطوة|رياضيات|فيزياء|كيمياء|how to|why|difference|explained|comparison|step by step|math|physics|chemistry/],
  ['cinematic_historical',/الإنسان الأول|العصور الحجرية|اكتشف الإنسان|اخترع الإنسان|أول مرة|كيف بدأ|تاريخ|معركة|رحلة|first humans|prehistoric|stone age|early humans|discovered|invented|history|historical/]
 ];
 function classify(topic){
  const s=String(topic||'').toLowerCase();
  if(!s.trim())return 'cinematic_historical';
  for(const [id,re] of rules)if(re.test(s))return id;
  return 'cinematic_historical';
 }
 function resolve(film){
  film=film||{};
  const topic=[film.topic,film.title,film.description,film.script,film.subject].filter(Boolean).join(' ');
  const id=profiles[film.visualStyle]?film.visualStyle:classify(topic);
  return Object.assign({topic,autoSelected:!profiles[film.visualStyle]},profiles[id]);
 }
 function apply(film){
  const plan=resolve(film);
  film.visualStyle=plan.id;
  film.characterStyle=film.characterStyle||plan.characterStyle;
  film.visualDirection=plan;
  return plan;
 }
 g.StickmanVisualDirector={profiles,classify,resolve,apply};
})(window);
