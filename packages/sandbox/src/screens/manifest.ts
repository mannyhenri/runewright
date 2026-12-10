// The screen registry. One entry per file in designs/. Pure data, so tests can import it.
// `texts` is every label the design shows that the built screen must also show.

export type ScreenKind = 'app' | 'sheet';

export interface ScreenSpec {
  id: string;
  title: string;
  kind: ScreenKind;
  design: string;
  texts: string[];
}

const LEDGER = ['ENERGY LEDGER', 'Heat', 'Pressure', 'Motion', 'Mana', 'TOTAL CONSTANT'];
const LEDGER_VALUES = ['28%', '14%', '36%', '22%', '(100%)'];
const HOTBAR = ['1', '2', '3', '4', '5', '6', '7', '8'];

export const SCREENS: ScreenSpec[] = [
  {
    id: 'gameplay',
    title: 'Gameplay',
    kind: 'app',
    design: 'Redraw-the-reference-gameplay-screen-of.png',
    texts: ['Runewright', ...LEDGER, ...LEDGER_VALUES, ...HOTBAR, '×1.0'],
  },
  {
    id: 'scene-select',
    title: 'Sandbox Scene Select',
    kind: 'app',
    design: 'Same-flat-vector-art-style-palette-and.png',
    texts: [
      'Runewright', 'SANDBOX SCENE SELECT',
      'Dry Forest', 'River Valley', 'Storm Coast', 'Frozen Lake',
      'Mana Spring', 'Crowded Meadow', 'Volcanic Ridge', 'Marsh Delta',
      'Windswept Hills', 'Desert Oasis', 'Ancient Grove', 'The Busiest Scene',
      '200 spells · 5,000 creatures',
      'Spell Book', 'Rune Canvas', 'Replays', 'Debug View',
    ],
  },
  {
    id: 'rune-canvas',
    title: 'Rune Canvas (modal, valid spell)',
    kind: 'app',
    design: 'Same-flat-vector-art-style-palette-and2.png',
    texts: [
      'Runewright', 'THE RUNE CANVAS', 'SPELL COMPOSER',
      'RUNE PALETTE', 'SOURCE', 'TRANSFER', 'SHAPE', 'TARGET', 'WARD',
      'VALID SPELL', 'Greatest energy moved', '2,400', 'Flow', 'Heat', 'Motion',
      'Duration', '6.0 s', 'LIVE PREVIEW',
      'Name', 'Gale of Embers', 'SAVE TO SPELL BOOK', 'CAST', 'CLEAR',
      'ENERGY LEDGER', ...HOTBAR, '×1.0',
    ],
  },
  {
    id: 'rune-canvas-error',
    title: 'Rune Canvas (full screen, not castable)',
    kind: 'app',
    design: 'Same-flat-vector-art-style-palette-and3.png',
    texts: [
      'Runewright', 'THE RUNE CANVAS', 'RUNE PALETTE',
      'Heat', 'Motion', 'Pressure', 'Flow', 'Earth', 'Growth', 'Spark', 'Ward',
      'SOURCE', 'TRANSFER', 'HOLD',
      'Not castable — 1 problem',
      'A Ward can’t take energy', 'from a Transfer — it only',
      'holds what a Source gives it.', 'Join it to a Source.',
      ...LEDGER, '—%', '(—%)',
      'LIVE PREVIEW', 'Preview paused',
      'CLEAR', 'SHUFFLE', 'CAST',
    ],
  },
  {
    id: 'busiest-scene',
    title: 'The Busiest Scene',
    kind: 'app',
    design: 'Same-flat-vector-art-style-palette-and5.png',
    texts: [
      'The Busiest Scene', '60 fps', '200 spells · 5,000 living things',
      ...LEDGER, ...LEDGER_VALUES, ...HOTBAR, '×1.0',
    ],
  },
  {
    id: 'spell-book',
    title: 'The Spell Book',
    kind: 'app',
    design: 'Same-flat-vector-art-style-and-palette-a.png',
    texts: [
      'Runewright', 'THE SPELL BOOK',
      'All', 'Fire', 'Water', 'Wind', 'Earth', 'Mana',
      'SAVED SPELLS',
      'Gale of Embers', '58', '10 s',
      'Rain Bringer', '72', '12 s',
      'Frost Ward', '48', '15 s',
      'Mana Wellspring', '60', '18 s',
      'Earthen Mirror', '64', '14 s',
      'Quench', '40', '8 s',
      'Wildfire Lure', '88', '16 s',
      'Still Air', '36',
      'Draws heat from the air, converts it to water,',
      'and releases it as a steady, cooling rain.',
      'Greatest energy moved', '1,800', 'Heat', 'Water', 'Duration', 'Waste heat', '3%',
      'Edit on', 'Canvas', 'Assign to', 'slot 3', 'Cast',
      ...LEDGER, ...LEDGER_VALUES, ...HOTBAR, '×1.0',
    ],
  },
  {
    id: 'replay-viewer',
    title: 'Replay Viewer',
    kind: 'app',
    design: 'Same-flat-vector-art-style-palette-and2.png4',
    texts: [
      'Runewright', 'REPLAY VIEWER', 'REPLAY',
      'Storm Coast · Seed 9031 · 37 spells',
      'Checkpoint (Tick)', 'State Hash (64-bit)',
      'Tick 0', '0x7F3D2A4C9E118B27',
      'Tick 3,000', '0x9A6E7D01B33458FE',
      'Tick 6,000', '0xD2F0B2874C1E9A73',
      'Tick 9,000', '0x58C4E09D7A02F311',
      'Tick 12,000', '0xA8F1C64E9B7D2206',
      'Tick 15,000', '0x0C3E91BA6D4F8E77',
      'Tick 18,000', '0xE7180D9C4AA530DF',
      'Tick 21,000', '0x5B6A7F0E389CD124',
      'Tick 24,000', '0xF907C5B21E66A4C8',
      'Tick 27,000', '0x3D8F21E0B1729C6A',
      'Tick 30,000', '0x91E4B0C7325D8F19',
      'Tick 33,000', '0xC4A6D8F09E207B5E',
      'Tick 36,000', '0x206FBE4D9A731C0E',
      'Tick 39,000', '0x7A1D3C8E5F6B90A1',
      'Tick 42,000', '0xE09B6A2C4F8D17E3',
      'match', 'Replay identical — all hashes match',
      '1×', '4×', '16×',
    ],
  },
  {
    id: 'style-guide',
    title: 'Visual Style Guide',
    kind: 'sheet',
    design: 'Visual-style-guide-sheet-for-Runewright.png',
    texts: [
      'Runewright', 'VISUAL STYLE GUIDE',
      'EARTH', 'WATER', 'WIND', 'FIRE', 'MANA',
      'Stacked contour terraces', 'in warm greens and ochres', 'with flat long shadows.',
      'Layered translucent blue shapes', 'with white ripple strokes.',
      'Smooth curved strokes', 'of three weights', '(thick, medium, thin).',
      'Overlapping flat flame tongues', 'in red, orange, and gold', 'with pale-yellow core.',
      'Translucent violet veil shapes', 'with circle motes.',
      'LIVING THINGS', 'THRIVING', 'WILTING', 'BURNING', 'FROZEN', 'FLEEING',
      'TREE', 'GRASS', 'DEER', 'RABBIT', 'BIRD',
      'RUNES', 'SPELL SHAPES', 'UI', 'CAST', '72%',
      'PALETTE (16)',
      'INK', 'PLUM', 'MAUVE', 'ROSE', 'SUNSET', 'APRICOT', 'GOLD', 'PALE', 'YELLOW',
      'OCHRE', 'MEADOW', 'OLIVE', 'PINE', 'TEAL', 'CYAN', 'SKY', 'LILAC',
      'STROKE WEIGHTS', 'THICK (6 px)', 'MEDIUM (3 px)', 'THIN (1.5 px)',
      'TYPE (SERIF)', 'Aa', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', '0123456789',
    ],
  },
  {
    id: 'rune-sheet',
    title: 'The 40 Runes of Runewright',
    kind: 'sheet',
    design: 'Reference-sheet-in-the-same-flat-vector6.png',
    texts: [
      'Runewright', 'THE 40 RUNES OF RUNEWRIGHT',
      'Source', 'Transfer', 'Shape', 'Target', 'Modifier',
      'Kindle', 'Quench', 'Gust', 'Still', 'Root', 'Lift', 'Draw', 'Give',
      'Ward', 'Mirror', 'Bind', 'Sever', 'Spiral', 'Line', 'Ring', 'Cone',
      'Here', 'There', 'Self', 'All', 'Hold', 'Release', 'Slow', 'Quicken',
      'Seed', 'Wither', 'Frost', 'Thaw', 'Flow', 'Dam', 'Veil', 'Pierce',
      'Echo', 'Turn', 'Join', 'Split', 'Grow', 'Ebb', 'Mark', 'Seal',
    ],
  },
  {
    id: 'six-spells',
    title: 'Six Spells in Action',
    kind: 'sheet',
    design: 'Presentation-sheet-in-the-same-flat-vect.png',
    texts: [
      'Runewright', 'SIX SPELLS IN ACTION',
      'Gale of Embers', 'Rain Bringer', 'Frost Ward',
      'Earthen Mirror', 'Mana Wellspring', 'Quench',
    ],
  },
  {
    id: 'four-forces',
    title: 'The Four Forces',
    kind: 'sheet',
    design: 'Presentation-sheet-in-the-same-flat-vect7.png',
    texts: ['THE FOUR FORCES', 'Fire', 'Flood', 'Storm', 'Mana Current'],
  },
];
