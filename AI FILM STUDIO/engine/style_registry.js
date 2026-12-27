/* Stickman-2 Style Registry: immutable appearance data and renderer adapter.
 * Style selection is deliberately isolated from actor rigs, pose evaluation and RNG.
 */
(function (g) {
  'use strict';

  const DEFAULT_STYLE_ID = 'cinematic_historical_stickman';
  const definitions = {
    cinematic_historical_stickman: {
      id: DEFAULT_STYLE_ID,
      name: 'Cinematic Historical Stickman',
      characterPresetId: 'cinematic_story',
      appearance: {
        palette: {
          skin: '#F4D8B8', cloth: '#287C83', hood: '#174C59',
          hand: '#F4D8B8', face: '#171B28', leg: '#253044',
          shoe: '#111722', finger: '#171B28'
        },
        line: { width: 8, contrast: 1.18, accent: '#F2A65A', rim: '#FFC58B' },
        finish: { warmth: 0.72, vignette: 0.25, atmosphericDepth: true }
      },
      rendering: {
        silhouette: 'clean-rounded-stickman',
        costumeLayer: 'period-costume-overlay',
        accessoriesLayer: 'historical-accessories',
        lighting: 'warm-directional-cinematic'
      }
    },
    expressive_comic: {
      id: 'expressive_comic',
      name: 'Expressive Comic',
      characterPresetId: 'cinematic_story',
      appearance: {
        palette: {
          skin: '#FFE6B8', cloth: '#F4C542', hood: '#24212B',
          hand: '#FFE6B8', face: '#17131C', leg: '#292536',
          shoe: '#111018', finger: '#17131C'
        },
        line: {
          width: 10, contrast: 1.38, accent: '#F04B35',
          rim: '#FFF0A8', expressiveMarks: true,
          propOutline: '#211B27', propHighlight: '#FFF0A8'
        },
        finish: {
          warmth: 0.12, vignette: 0.08, atmosphericDepth: false,
          saturation: 1.18, halftone: false
        }
      },
      rendering: {
        silhouette: 'bold-ink-comic-stickman',
        costumeLayer: 'high-contrast-costume-overlay',
        accessoriesLayer: 'comic-historical-accessories',
        lighting: 'graphic-high-contrast',
        tools: 'bold-outline-with-accent-highlights',
        hat: 'outlined-brim-with-accent-band-and-stitch'
      }
    },
    educational_explainer: {
      id: 'educational_explainer', name: 'Educational Explainer', characterPresetId: 'cinematic_story',
      visualProfileId: 'educational_explainer',
      lightingDefaults: { warmth:0.08, haze:0, dust:0, ambient:0.08, tint:'238,245,255', glow:'255,255,255' },
      appearance: {
        palette: { skin:'#FFFFFF', cloth:'#F4F4F4', hood:'#D9D9D9', hand:'#FFFFFF', face:'#20242B', leg:'#252525', shoe:'#20242B', finger:'#20242B' },
        line: { width:7, contrast:1.14, accent:'#E34D4D', rim:'#D2E7F5' },
        finish: { warmth:0.08, vignette:0.18, atmosphericDepth:0 > 0 }
      },
      rendering: { silhouette:'clean-explainer-stickman', costumeLayer:'period-costume-overlay', accessoriesLayer:'educational-icons', lighting:'even-clear' }
    },
    ancient_civilization: {
      id: 'ancient_civilization', name: 'Ancient Civilization', characterPresetId: 'cinematic_story',
      visualProfileId: 'ancient_civilization',
      lightingDefaults: { warmth:0.82, haze:0.09, dust:0.5, ambient:0.2, tint:'255,188,122', glow:'255,157,79' },
      appearance: {
        palette: { skin:'#D9A879', cloth:'#9A603D', hood:'#67402E', hand:'#D9A879', face:'#281B16', leg:'#69452F', shoe:'#281B16', finger:'#281B16' },
        line: { width:7, contrast:1.14, accent:'#E5B95C', rim:'#D2E7F5' },
        finish: { warmth:0.82, vignette:0.18, atmosphericDepth:0.09 > 0 }
      },
      rendering: { silhouette:'historical-stickman', costumeLayer:'period-costume-overlay', accessoriesLayer:'ancient-tools-and-artifacts', lighting:'sunlight-and-torchlight' }
    },
    technical_discovery: {
      id: 'technical_discovery', name: 'Technical Discovery', characterPresetId: 'cinematic_story',
      visualProfileId: 'technical_discovery',
      lightingDefaults: { warmth:0.18, haze:0.025, dust:0.06, ambient:0.12, tint:'210,231,245', glow:'255,190,115' },
      appearance: {
        palette: { skin:'#F2E3D0', cloth:'#536B78', hood:'#344B58', hand:'#F2E3D0', face:'#202B32', leg:'#35434B', shoe:'#202B32', finger:'#202B32' },
        line: { width:7, contrast:1.14, accent:'#D45B43', rim:'#D2E7F5' },
        finish: { warmth:0.18, vignette:0.18, atmosphericDepth:0.025 > 0 }
      },
      rendering: { silhouette:'technical-demonstrator-stickman', costumeLayer:'period-costume-overlay', accessoriesLayer:'tools-and-measurements', lighting:'high-readability' }
    },
    scientific_documentary: {
      id: 'scientific_documentary', name: 'Scientific Documentary', characterPresetId: 'cinematic_story',
      visualProfileId: 'scientific_documentary',
      lightingDefaults: { warmth:0.12, haze:0.11, dust:0.2, ambient:0.17, tint:'164,210,238', glow:'110,190,255' },
      appearance: {
        palette: { skin:'#DDE8ED', cloth:'#39788E', hood:'#214B60', hand:'#DDE8ED', face:'#172D3A', leg:'#294653', shoe:'#172D3A', finger:'#172D3A' },
        line: { width:7, contrast:1.14, accent:'#66B9D8', rim:'#D2E7F5' },
        finish: { warmth:0.12, vignette:0.18, atmosphericDepth:0.11 > 0 }
      },
      rendering: { silhouette:'documentary-stickman', costumeLayer:'period-costume-overlay', accessoriesLayer:'scientific-instruments-and-scale-cues', lighting:'atmospheric-scientific' }
    },
  };

  function clone(value) {
    if (Array.isArray(value)) return value.map(clone);
    if (value && typeof value === 'object') {
      const out = {};
      Object.keys(value).forEach(key => { out[key] = clone(value[key]); });
      return out;
    }
    return value;
  }

  function has(id) {
    return Object.prototype.hasOwnProperty.call(definitions, id);
  }

  function resolve(id) {
    const key = id || DEFAULT_STYLE_ID;
    if (!has(key)) throw new Error('Unknown Stickman style: ' + key);
    return clone(definitions[key]);
  }

  function list() {
    return Object.keys(definitions).map(id => {
      const item = definitions[id];
      return { id: item.id, name: item.name };
    });
  }

  // Renderer adapter: returns a new appearance object; never mutates the rig or pose.
  function applyCharacterAppearance(baseAppearance, styleId) {
    const style = resolve(styleId);
    const base = clone(baseAppearance || {});
    const preset = style.appearance.palette;
    Object.keys(preset).forEach(key => { base[key] = preset[key]; });
    base._styleId = style.id;
    base._styleLook = clone(style.appearance.line);
    return base;
  }

  function applyFilm(film, styleId) {
    if (!film || typeof film !== 'object') throw new TypeError('A film object is required');
    const style = resolve(styleId || film.styleId);
    film.styleId = style.id;
    film.styleProfile = style;
    if (!film.characterStyle) film.characterStyle = style.characterPresetId;
    return style;
  }

  g.StickmanStyleRegistry = Object.freeze({
    defaultStyleId: DEFAULT_STYLE_ID,
    has,
    list,
    resolve,
    applyCharacterAppearance,
    applyFilm
  });
})(window);
