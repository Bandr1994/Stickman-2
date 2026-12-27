# Stickman-2 Historical Character Wardrobe System

## Approved base design

The approved character direction is **Style 4: dressed Stickman**. Keep the established lightweight Stickman rig and recognizable round head, while treating clothing, headwear, carried props and period accessories as separate visual layers. The costume must not change the underlying joint proportions or IK lengths.

## Implemented procedural wardrobe presets

| Costume ID | Visual direction | Garment construction |
|---|---|---|
| `prehistoric_hunter` | Early human / survival | Hide tunic and primitive head covering |
| `mesopotamian_scribe` | Mesopotamian record keeper | Long robe, trim and tablet |
| `ancient_builder` | Ancient construction worker | Tunic, belt and work accessory |
| `egyptian_worker` | Ancient Egyptian worker | Kilt, pleated lines and headcloth |
| `scholar` | Historical scholar | Long robe and scroll |
| `roman_worker` | Roman-era laborer | Tunic, belt and utility pouch |
| `medieval_craftsman` | Medieval artisan | Work apron, belt and pouch |
| `arabian_traveler` | Historical desert traveler | Wrapped garment and sash |
| `greek_scholar` | Ancient Greek scholar | Mantle with contrasting trim |
| `indus_trader` | Indus-era trader | Earth-toned tunic and pouch |

## Runtime use

Set a costume on the character or an individual pose:

```js
const BUILDER = Object.assign({}, HERO, { costume: 'ancient_builder' });
// or
const pose = { x: 850, y: 432, s: 0.9, costume: 'egyptian_worker' };
```

The renderer reads the costume from `p.costume` first, then `ch.costume`. The wardrobe registry is exposed as `StickmanHistoricalArt.wardrobes`.

## Animation and production rules

- Clothing follows the torso transform; hands and arms remain independently rigged and render above the torso garment.
- Keep headwear on the head layer and props on their own animation layer whenever they need independent motion.
- Preserve the existing IK segment lengths and hand reach; costumes must never alter the skeleton.
- Use period-appropriate colors and silhouettes, but avoid claiming exact archaeological accuracy without a source.
- Add new garments as procedural vector paths so the project remains offline-capable and does not depend on paid APIs or remote assets.
- Validate every new costume in a short 10-second portrait render before treating it as production-ready.

## Channel language

English is the default production language for the international YouTube and Instagram channels. Write episode topics, scripts, narration, on-screen titles, captions, metadata and audience-facing UI copy in English. Keep developer identifiers and code comments in English as well. User-facing progress explanations in ChatGPT may remain Arabic.

## Current scope

This is the first wardrobe-system implementation, not a final historically validated costume library. Footwear variants, independently animated sleeves/cloaks, detailed props and visual preview sheets remain follow-up work.
