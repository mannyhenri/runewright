// The eight rune glyphs of the style guide, drawn as gold outlines in stage units around (0, 0).
import { UI } from '@runewright/render';

const GLYPH_STROKE = 3.6;

// A sprig leaf growing from (x, y) in the direction `deg`.
const leaf = (x: number, y: number, deg: number, k = 1) =>
  `<path d="M0,0 C4,-8 13,-10 19,-6 C15,2 6,5 0,0 Z" transform="translate(${x} ${y}) rotate(${deg}) scale(${k})"/>`;

const GLYPHS: string[] = [
  // 1 fire: a flame with an inner spiral curl
  '<path d="M-2,-28 C8,-18 20,-8 20,6 C20,18 11,27 0,27 C-12,27 -21,18 -21,6 C-21,-2 -17,-8 -12,-13 C-11,-7 -8,-4 -5,-4 C-8,-14 -6,-22 -2,-28 Z"/>' +
  '<path d="M-1,27 C-9,24 -11,15 -5,10 C1,5 10,9 9,16 C8,21 2,22 0,18"/>',
  // 2 wind: three lines ending in curls
  '<path d="M-24,-8 H6 C15,-8 19,-15 15,-20 C11,-25 3,-22 5,-16 M-24,2 H14 C22,2 25,9 21,14 C17,19 10,16 12,11 M-20,12 H-4 C3,12 5,18 2,22 C-1,25 -6,23 -5,19"/>',
  // 3 layers: three stacked diamonds
  '<path d="M0,-24 L24,-12 L0,0 L-24,-12 Z M-17,-5 L-24,-1 L0,11 L24,-1 L17,-5 M-17,6 L-24,10 L0,22 L24,10 L17,6"/>',
  // 4 water: a drop with an inner arc
  '<path d="M0,-26 C8,-14 19,-2 19,9 C19,20 10,27 0,27 C-10,27 -19,20 -19,9 C-19,-2 -8,-14 0,-26 Z M-10,10 C-10,16 -5,20 1,20"/>',
  // 5 earth: a twin-peak mountain line
  '<path d="M-28,20 L-10,-8 L-3,2 L6,-18 L28,20"/>',
  // 6 life: a leafy sprig
  '<path d="M-18,24 C-6,14 6,0 14,-14"/>' +
  leaf(-8, 15, 8) + leaf(-5, 11, -112) + leaf(3, 2, -6, 0.9) + leaf(5, -1, -122, 0.9) + leaf(11, -10, -62, 0.95),
  // 7 lightning: a bolt outline
  '<path d="M6,-28 L-14,2 L-2,2 L-8,28 L16,-6 L3,-6 L12,-28 Z"/>',
  // 8 mana: a compass star with a ring and four long points
  `<circle r="13"/><path d="M-12,-12 L-17,-17 M12,-12 L17,-17 M-12,12 L-17,17 M12,12 L17,17"/>` +
  `<path d="M0,-36 L3.2,-3.2 L38,0 L3.2,3.2 L0,36 L-3.2,3.2 L-38,0 L-3.2,-3.2 Z" fill="${UI.glowGold}"/><circle r="4.5" fill="#fff6dc" stroke="none"/>`,
];

// Glyph `index` (0 to 7) centered on (cx, cy).
export function runeGlyph(index: number, cx: number, cy: number, scale = 1, color: string = UI.glowGold): string {
  return (
    `<g transform="translate(${cx} ${cy}) scale(${scale})" fill="none" stroke="${color}" stroke-width="${GLYPH_STROKE}" ` +
    `stroke-linecap="round" stroke-linejoin="round" filter="url(#glow)">${GLYPHS[index]}</g>`
  );
}
