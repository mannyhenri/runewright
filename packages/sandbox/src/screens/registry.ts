// Maps each screen id in manifest.ts to the function that draws it.
// A renderer returns SVG markup for the 2000 by 1131 stage.
import { gameplay } from './gameplay';
import { sceneSelect } from './scene-select';
import { runeCanvas } from './rune-canvas';
import { runeCanvasError } from './rune-canvas-error';
import { busiestScene } from './busiest-scene';
import { spellBook } from './spell-book';
import { replayViewer } from './replay-viewer';
import { styleGuide } from './style-guide';
import { runeSheet } from './rune-sheet';
import { sixSpells } from './six-spells';
import { fourForces } from './four-forces';

export const RENDERERS: Record<string, () => string> = {
  'gameplay': gameplay,
  'scene-select': sceneSelect,
  'rune-canvas': runeCanvas,
  'rune-canvas-error': runeCanvasError,
  'busiest-scene': busiestScene,
  'spell-book': spellBook,
  'replay-viewer': replayViewer,
  'style-guide': styleGuide,
  'rune-sheet': runeSheet,
  'six-spells': sixSpells,
  'four-forces': fourForces,
};
