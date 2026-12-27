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
    }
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
