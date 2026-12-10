// The Busiest Scene's landscape: a sunset valley crowded with spell circles, wards, veils of
// mana, frost groves, herds, a forest fire and a vortex. Layers are drawn back to front.
import { sparkles } from '@runewright/render';
import { backdrop, ground, water, terraces, fallsAndRocks } from './busiest-scene-terrain';
import { smoke, fire, vortex, wind } from './busiest-scene-fire';
import { veils, mainCircle, spells, wardsAndDomes, frostMarks } from './busiest-scene-magic';
import { forests, herds, birches, foreground } from './busiest-scene-life';

const SEED = 20260;

export function busiestSceneWorld(): string {
  return (
    backdrop() + ground() + smoke() + water() + terraces() + fallsAndRocks() + fire() + forests() +
    veils() + wardsAndDomes() + spells() + mainCircle() +
    `<g filter="url(#glow)">${vortex()}${wind()}</g>` +
    herds() + frostMarks() +
    sparkles(120, 130, 1800, 900, 60, '#ffe680', SEED + 11) +
    birches() + foreground()
  );
}
