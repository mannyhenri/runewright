// The LIVING THINGS grid of the style guide: five kinds by five states, 25 small drawings.
// Every drawing is in local units with its ground line at y = 0, facing right.
import { at } from '@runewright/render';
import { fire, FLAME } from './style-guide-flame';

export type LivingKind = 'tree' | 'grass' | 'deer' | 'rabbit' | 'bird';
export type LivingState = 'thriving' | 'wilting' | 'burning' | 'frozen' | 'fleeing';

const ICE = { deep: '#7fb4e6', mid: '#a8d4f0', pale: '#cfeafc', white: '#f4fbff' };
const BARK = { pale: '#f3e6d0', shade: '#d3bda8', tick: '#4a3a40', branch: '#5a3d2c' };

const fill = (d: string, color: string, extra = '') => `<path d="${d}" fill="${color}" ${extra}/>`;
const stroke = (d: string, color: string, w: number, extra = '') =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const dot = (x: number, y: number, r: number, color: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;

// A snow drift centered on x with its base on y = 0.
function snow(x: number, w: number, h = 9): string {
  const l = x - w / 2;
  return (
    fill(`M${l},0 C${l + w * 0.05},${-h * 0.9} ${l + w * 0.25},${-h * 1.1} ${l + w * 0.36},${-h * 0.6} C${l + w * 0.45},${-h * 1.5} ${l + w * 0.7},${-h * 1.4} ${l + w * 0.76},${-h * 0.6} C${l + w * 0.88},${-h * 1.0} ${l + w * 0.98},${-h * 0.5} ${l + w},0 Z`, ICE.white) +
    fill(`M${l},0 C${l + w * 0.3},${-h * 0.45} ${l + w * 0.7},${-h * 0.45} ${l + w},0 Z`, ICE.mid)
  );
}

// Icicles hanging from the points [x, y, length].
function icicles(points: Array<[number, number, number]>, color = ICE.pale): string {
  return fill(points.map(([x, y, len]) => `M${x - 2.2},${y} L${x + 2.2},${y} L${x},${y + len} Z`).join(' '), color);
}

// Wind streaks: [x, y, length] each drawn leftwards from x.
function streaks(lines: Array<[number, number, number]>): string {
  return lines
    .map(([x, y, len], i) => stroke(`M${x},${y} h${-len}`, i % 2 ? '#8fdcf0' : '#b9c6cf', 1.8, 'opacity="0.85"'))
    .join('');
}

// A grass tuft from blades [rootX, width, tipX, tipY].
type Blade = [number, number, number, number];
function blades(list: Blade[], colors: string[]): string {
  return list
    .map(([x0, w, tx, ty], i) =>
      fill(`M${x0 - w / 2},0 Q${x0 - w / 2 + (tx - x0) * 0.15},${ty * 0.6} ${tx},${ty} Q${x0 + w / 2 + (tx - x0) * 0.35},${ty * 0.45} ${x0 + w / 2},0 Z`, colors[i % colors.length]))
    .join('');
}

const TUFT: Blade[] = [[-14, 6, -20, -8], [-7, 6, -9, -12], [0, 6, 2, -10], [8, 6, 13, -11], [15, 6, 22, -7]];

// --- Tree -------------------------------------------------------------------------------

// A scalloped blob: n round lobes around the ellipse (cx, cy, rx, ry).
function scallop(cx: number, cy: number, rx: number, ry: number, n: number, turn = 0): string {
  const pts = Array.from({ length: n }, (_, i) => {
    const a = ((i + turn) / n) * Math.PI * 2;
    return `${(cx + Math.cos(a) * rx).toFixed(1)},${(cy + Math.sin(a) * ry).toFixed(1)}`;
  });
  const r = ((Math.PI * (rx + ry)) / n * 0.62).toFixed(1);
  return `M${pts[0]} ` + pts.map((_, i) => `A${r},${r} 0 0 1 ${pts[(i + 1) % n]}`).join(' ') + ' Z';
}

// The foliage silhouette: two low side lobes, the main dome and a lighter crown.
function canopy(back: string, main: string, light: string): string {
  return (
    fill(scallop(-38, -58, 24, 16, 8), back) + fill(scallop(38, -58, 24, 16, 8, 0.5), back) +
    fill(scallop(0, -72, 54, 30, 13), main) + fill(scallop(-10, -82, 34, 17, 9, 0.3), light)
  );
}

const BRANCHES = 'M0,-38 L-28,-64 M0,-32 L28,-60 M0,-56 L-10,-84 M0,-52 L12,-86 M-15,-52 L-22,-76 M16,-49 L26,-74';
const TRUNK = 'M-10,0 C-6,-10 -4.5,-30 -4,-70 L4,-70 C4.5,-30 6,-10 10,0 Z';
const TRUNK_SHADE = 'M1.5,0 L1.5,-70 L4,-70 C4.5,-30 6,-10 10,0 Z';

function trunk(pale: string, shade: string, tick: string, branch: string): string {
  return (
    stroke(BRANCHES, branch, 3.6) +
    fill(TRUNK, pale) +
    fill(TRUNK_SHADE, shade) +
    stroke('M-5,-9 h5 M-1,-21 h5 M-4,-33 h4 M0,-45 h3.5 M-3.5,-57 h3.5', tick, 1.8)
  );
}

// The burning canopy: one flame silhouette, repeated smaller toward its base in hotter colors.
const CANOPY_FLAME =
  'M-50,-44 C-64,-54 -62,-72 -52,-84 C-50,-76 -46,-72 -42,-72 C-44,-88 -36,-100 -24,-106 C-24,-98 -20,-94 -14,-94 ' +
  'C-12,-104 -2,-112 10,-114 C6,-106 10,-100 18,-98 C26,-104 34,-104 40,-110 C40,-98 46,-92 50,-84 C56,-86 60,-90 60,-96 ' +
  'C68,-80 66,-60 52,-46 C30,-36 -30,-36 -50,-44 Z';
const canopyFlame = (k: number, color: string) =>
  `<path d="${CANOPY_FLAME}" transform="translate(0 ${-46 * (1 - k)}) scale(${k})" fill="${color}"/>`;

// A windblown leaf tuft growing from (x, y) toward `deg`.
const tuft = (x: number, y: number, len: number, h: number, deg: number, color: string) =>
  `<path d="M0,0 C${len * 0.2},${-h} ${len * 0.7},${-h * 0.9} ${len},${-h * 0.1} C${len * 0.75},${h * 0.2} ${len * 0.3},${h * 0.7} 0,${h * 0.35} Z" ` +
  `transform="translate(${x} ${y}) rotate(${deg})" fill="${color}"/>`;

const LOOSE_LEAVES: Array<[number, number, number]> = [[58, -92, -14], [70, -74, 6], [56, -58, 18], [76, -96, -20], [80, -82, 0], [66, -44, 24], [48, -104, -24]];

function tree(state: LivingState): string {
  switch (state) {
    case 'thriving':
      return (
        canopy('#d9981c', '#f2b31f', '#f9c935') +
        trunk(BARK.pale, BARK.shade, BARK.tick, BARK.branch) +
        blades(TUFT.map(([a, b, c, d]) => [a * 2, b * 1.6, c * 2, d] as Blade), ['#7a9a2b', '#8eb32e', '#5f8a24'])
      );
    case 'wilting':
      return (
        at(0, 6, canopy('#6f7426', '#8c8f2a', '#a39c2e'), 0.9) +
        trunk('#e6d6bd', '#bfa890', BARK.tick, BARK.branch) +
        fill('M30,-34 q8,-4 9,5 q-8,3 -9,-5 Z M38,-14 q7,-6 10,2 q-7,5 -10,-2 Z M-34,-26 q6,-6 10,1 q-6,5 -10,-1 Z', '#bfa12d') +
        blades(TUFT.map(([a, b, c, d]) => [a * 2, b * 1.4, c * 2.3, d * 0.8] as Blade), ['#8a7a2a', '#a8872d', '#6f6424'])
      );
    case 'burning':
      return (
        canopyFlame(0.94, FLAME.red) + canopyFlame(0.74, FLAME.orange) + canopyFlame(0.52, FLAME.gold) +
        stroke(BRANCHES, '#5a2a1c', 3.4) +
        fill(TRUNK, '#7a3a1f') + fill(TRUNK_SHADE, '#5a2a1c') +
        fire([[-26, 0, 20, 22, -5], [-6, 0, 22, 30, -2], [14, 0, 22, 26, 5], [32, 0, 16, 16, 6]]) +
        fill('M52,-30 l3,7 l-5,-1 Z M-56,-26 l2,6 l-5,-2 Z', FLAME.orange)
      );
    case 'frozen':
      return (
        icicles([[-50, -47, 16], [-36, -44, 22], [-22, -42, 15], [22, -42, 18], [36, -44, 24], [50, -47, 14]]) +
        canopy(ICE.deep, ICE.mid, ICE.pale) + fill(scallop(-8, -90, 24, 9, 7), ICE.white) +
        trunk(ICE.white, ICE.pale, ICE.deep, '#5f8fc4') +
        snow(0, 92, 10)
      );
    case 'fleeing':
      return (
        tuft(-6, -62, 50, 18, -8, '#d9981c') + tuft(-10, -50, 56, 18, 4, '#d9981c') + tuft(-4, -74, 48, 18, -22, '#e9a21f') +
        stroke('M-8,-56 L20,-70 M-14,-46 L26,-52 M-2,-62 L14,-90', BARK.branch, 3.2) +
        fill('M-42,0 C-36,-22 -24,-46 -2,-66 L5,-61 C-12,-44 -22,-22 -24,0 Z', BARK.pale) +
        stroke('M-36,-10 h6 M-30,-24 h6 M-22,-38 h5', BARK.tick, 1.6) +
        tuft(4, -66, 52, 16, -12, '#f5b722') + tuft(0, -54, 50, 14, 2, '#f5b722') + tuft(-2, -82, 38, 14, -34, '#fac63a') +
        fill(
          LOOSE_LEAVES.map(([x, y, a]) => `M${x - 7},${y} Q${x},${y - 6 + a * 0.05} ${x + 7},${y + a * 0.1} Q${x},${y + 5} ${x - 7},${y} Z`).join(' '),
          '#f3b02a') +
        at(-34, 0, blades(TUFT.map(([a, b, c, d]) => [a * 1.6, b * 1.5, c * 1.6 + 8, d] as Blade), ['#7a9a2b', '#8eb32e', '#5f8a24']))
      );
  }
}

// --- Grass ------------------------------------------------------------------------------

const GRASS_UP: Blade[] = [[-40, 15, -56, -18], [-28, 17, -38, -32], [-14, 17, -12, -41], [0, 17, 12, -36], [14, 17, 30, -32], [27, 15, 46, -21], [38, 13, 58, -12], [-6, 12, -22, -24], [8, 12, 20, -22]];

function grass(state: LivingState): string {
  switch (state) {
    case 'thriving':
      return blades(GRASS_UP, ['#5f8a24', '#8eb32e', '#74a02a']);
    case 'wilting':
      return blades(
        [[-30, 10, -48, -14], [-20, 10, -32, -30], [-9, 10, -14, -38], [1, 10, 7, -32], [11, 10, 24, -37], [20, 10, 38, -22], [28, 9, 46, -9]],
        ['#8a6f2a', '#a8872d', '#bfa12d']);
    case 'burning':
      return fire([[-32, 0, 28, 24, -8], [-12, 0, 30, 36, 14], [10, 0, 30, 42, 26], [30, 0, 24, 26, 20], [44, 0, 14, 14, 8]]);
    case 'frozen':
      return (
        blades(
          [[-34, 11, -48, -24], [-22, 12, -30, -37], [-10, 12, -6, -42], [2, 12, 18, -35], [12, 12, 34, -27], [-28, 9, -44, -11]],
          [ICE.mid, ICE.white, ICE.pale]) +
        `<g transform="translate(18 0)">${snow(0, 62, 8)}</g>`
      );
    case 'fleeing':
      return (
        blades(
          [[-40, 15, -16, -21], [-30, 17, 4, -31], [-16, 17, 28, -33], [-2, 17, 48, -27], [12, 15, 60, -17], [24, 13, 64, -8]],
          ['#5f8a24', '#8eb32e', '#74a02a']) +
        streaks([[72, -36, 34], [78, -28, 46], [70, -20, 30], [78, -13, 24]])
      );
  }
}

// --- Deer -------------------------------------------------------------------------------

const DEER_BODY =
  'M-34,-50 C-30,-57 -14,-58 4,-56 C12,-55 18,-58 22,-64 C25,-70 28,-78 33,-81 C38,-84 44,-82 48,-78 L57,-70 C58,-67 56,-65 53,-65 L43,-66 ' +
  'C40,-58 38,-48 32,-40 C26,-32 14,-30 0,-30 L-22,-31 C-32,-32 -38,-40 -34,-50 Z';
const DEER_BELLY = 'M-26,-33 C-8,-34 10,-34 24,-40 C30,-46 34,-56 38,-64 L43,-66 C40,-58 38,-48 32,-40 C26,-32 14,-30 0,-30 L-22,-31 Z';
// Head down to graze: the neck droops forward from the shoulder.
const DEER_GRAZE =
  'M-34,-50 C-30,-58 -14,-60 2,-57 C14,-55 22,-50 28,-42 C34,-34 40,-26 46,-20 C50,-17 52,-12 50,-8 C48,-5 44,-6 42,-9 ' +
  'C36,-14 30,-22 24,-28 C18,-30 8,-30 0,-30 L-22,-31 C-32,-32 -38,-40 -34,-50 Z';
const DEER_LEGS_FAR = 'M-24,-38 L-22,-20 L-25,-3 L-21,-3 L-17,-20 L-14,-36 Z M12,-36 L13,-20 L10,-3 L14,-3 L18,-20 L22,-36 Z';
const DEER_LEGS_NEAR =
  'M-36,-46 C-38,-36 -32,-28 -31,-20 L-34,-3 L-30,-3 L-26,-20 C-22,-28 -20,-36 -20,-42 Z M20,-40 L22,-20 L20,-3 L24,-3 L27,-20 L30,-40 Z';
const DEER_HOOVES = 'M-26,-3 h5.5 v3 h-5.5 Z M9,-3 h5.5 v3 h-5.5 Z M-35,-3 h5.5 v3 h-5.5 Z M19.5,-3 h5.5 v3 h-5.5 Z';
const DEER_ANTLERS =
  'M33,-82 C28,-87 24,-90 24,-96 M28,-87 L21,-89 M25,-92 L30,-97 M37,-82 C42,-86 48,-89 49,-96 M43,-86 L40,-93 M47,-91 L54,-93';
const DEER_SPOTS: Array<[number, number]> = [[-20, -48], [-10, -51], [0, -47], [10, -50], [-27, -44]];

interface DeerColors { body: string; far: string; belly: string; antler: string; hoof: string }
const DEER_WARM: DeerColors = { body: '#b8763a', far: '#96592a', belly: '#f0d8a8', antler: '#f0d8a8', hoof: '#3b2a22' };
const DEER_DULL: DeerColors = { body: '#9c6a34', far: '#7c5228', belly: '#d9bd8a', antler: '#d9bd8a', hoof: '#3b2a22' };
const DEER_SCORCHED: DeerColors = { body: '#a8602a', far: '#7c4420', belly: '#e8b878', antler: '#f0d8a8', hoof: '#3b2a22' };
const DEER_ICE: DeerColors = { body: ICE.mid, far: ICE.deep, belly: ICE.white, antler: ICE.white, hoof: ICE.deep };

// Body, neck, head and antlers, without legs.
function deerTorso(c: DeerColors): string {
  return (
    fill(DEER_BODY, c.body) + fill(DEER_BELLY, c.belly) +
    fill('M-34,-51 l-6,6 l5,3 Z', c.belly) +
    fill('M31,-80 l-9,-5 l5,9 Z', c.body) +
    DEER_SPOTS.map(([x, y]) => dot(x, y, 1.4, c.belly)).join('') +
    stroke(DEER_ANTLERS, c.antler, 2.4) +
    dot(44, -75, 1.5, c.hoof) + dot(55.5, -68, 1.6, c.hoof)
  );
}

function deerStanding(c: DeerColors): string {
  return fill(DEER_LEGS_FAR, c.far) + deerTorso(c) + fill(DEER_LEGS_NEAR, c.body) + fill(DEER_HOOVES, c.hoof);
}

function deer(state: LivingState): string {
  switch (state) {
    case 'thriving':
      return fill('M-48,0 q46,-5 92,0 q-46,4 -92,0 Z', '#7a9a2b') + deerStanding(DEER_WARM);
    case 'wilting':
      return (
        fill(DEER_LEGS_FAR, DEER_DULL.far) +
        fill(DEER_GRAZE, DEER_DULL.body) +
        fill('M44,-20 l9,-5 l-3,9 Z', DEER_DULL.far) +
        DEER_SPOTS.map(([x, y]) => dot(x, y - 1, 1.3, DEER_DULL.belly)).join('') +
        fill(DEER_LEGS_NEAR, DEER_DULL.body) + fill(DEER_HOOVES, DEER_DULL.hoof) +
        dot(46, -14, 1.4, DEER_DULL.hoof) +
        stroke('M-40,1 h30 M2,1 h44', '#5a4a2a', 1.6)
      );
    case 'burning':
      return (
        fire([[-30, -48, 18, 30, -12], [-18, -53, 20, 40, -12], [-4, -54, 20, 34, -10], [10, -54, 14, 20, -6]]) +
        deerStanding(DEER_SCORCHED) +
        fire([[-24, -50, 12, 14, -6], [-10, -53, 12, 16, -5], [2, -53, 10, 10, -3]]) +
        fire([[-40, 0, 10, 9, -3], [4, 0, 10, 8, 2], [32, 0, 10, 9, 3]])
      );
    case 'frozen':
      return (
        deerStanding(DEER_ICE) +
        icicles([[-18, -31, 12], [-6, -30, 17], [6, -30, 11], [50, -65, 10], [54, -65, 7], [-37, -44, 10]], ICE.white) +
        snow(-4, 88, 7)
      );
    case 'fleeing':
      return (
        streaks([[-46, -62, 36], [-54, -52, 28], [-44, -42, 40], [-56, -32, 24], [-46, -22, 28]]) +
        `<g transform="translate(0 12) rotate(-8 0 -44)">` +
        stroke('M-20,-38 L-40,-30 L-56,-32 M16,-38 L36,-30 L50,-34', DEER_WARM.far, 4.6) +
        deerTorso(DEER_WARM) +
        stroke('M-28,-40 L-44,-22 L-60,-16 M24,-38 L42,-22 L58,-20', DEER_WARM.body, 5) +
        stroke('M-60,-16 l-3,1 M58,-20 l3,1 M-56,-32 l-3,0 M50,-34 l3,-1', DEER_WARM.hoof, 3) +
        '</g>'
      );
  }
}

// --- Rabbit -----------------------------------------------------------------------------

interface RabbitColors { body: string; shade: string; ear: string; tail: string; eye: string }
const RABBIT_WARM: RabbitColors = { body: '#e8cfa0', shade: '#cfae7a', ear: '#e3a48c', tail: '#fff6e0', eye: '#3b2a22' };
const RABBIT_ICE: RabbitColors = { body: ICE.pale, shade: ICE.mid, ear: ICE.white, tail: ICE.white, eye: '#4a78b0' };

function rabbitSitting(c: RabbitColors): string {
  return (
    fill('M5,-44 C-3,-54 -3,-63 0,-67 C8,-62 12,-54 12,-45 Z', c.shade) +
    fill('M-28,-4 C-36,-24 -20,-40 -2,-38 C8,-37 15,-32 18,-24 L20,-3 C10,1 -18,1 -28,-4 Z', c.body) +
    dot(-30, -9, 6, c.tail) +
    fill('M5,-42 C5,-50 12,-54 20,-50 C27,-46 31,-39 28,-34 C24,-28 10,-28 6,-34 Z', c.body) +
    fill('M12,-48 C7,-58 9,-66 13,-70 C20,-65 22,-56 20,-48 Z', c.body) +
    fill('M14.5,-51 C12.5,-57 13,-62 14.5,-65 C18,-61 19,-56 18,-51 Z', c.ear) +
    fill('M-14,1 h24 a5,5 0 0 0 0,-10 h-16 a9,9 0 0 0 -8,10 Z', c.shade) +
    stroke('M15,-20 L18,-2 h5', c.shade, 4.2) +
    dot(21, -42, 1.7, c.eye)
  );
}

function rabbit(state: LivingState): string {
  switch (state) {
    case 'thriving':
      return rabbitSitting(RABBIT_WARM);
    case 'wilting':
      return (
        fill('M-30,-2 C-38,-26 -16,-38 4,-34 C16,-31 25,-22 27,-12 L28,-1 C12,1 -16,1 -30,-2 Z', '#a9834a') +
        fill('M12,-26 C20,-32 32,-28 35,-18 C37,-10 34,-4 30,-2 C22,-4 12,-12 12,-26 Z', '#b48e52') +
        fill('M22,-24 C10,-36 -6,-36 -14,-31 C-4,-23 10,-19 21,-19 Z', '#8f6c3a') +
        dot(-31, -8, 5, '#d9c39a') +
        fill('M-12,1 h22 a4.5,4.5 0 0 0 0,-9 h-14 a8,8 0 0 0 -8,9 Z', '#8f6c3a') +
        stroke('M30,-13 l3,1', '#3b2a22', 1.8) + stroke('M33,-3 l1,5', '#8f6c3a', 3)
      );
    case 'burning':
      return (
        fire([[-30, 0, 22, 34, -8], [-16, -6, 26, 50, -4], [4, -22, 22, 44, 6], [24, 0, 18, 22, 8]]) +
        rabbitSitting({ ...RABBIT_WARM, body: '#eebf86', shade: '#d99a5a' }) +
        fire([[-24, 0, 16, 18, -5], [-6, 0, 14, 12, 2], [20, 0, 16, 16, 5], [34, 0, 10, 10, 3]])
      );
    case 'frozen':
      return rabbitSitting(RABBIT_ICE) + icicles([[24, -32, 9], [-22, -6, 6]], ICE.white) + snow(-4, 78, 9);
    case 'fleeing':
      return (
        streaks([[-44, -44, 36], [-52, -35, 26], [-42, -26, 40], [-52, -17, 22]]) +
        `<g transform="translate(0 -6) rotate(-8)">` +
        stroke('M-20,-18 L-38,-8 L-50,-10 M14,-16 L30,-6 L40,-8', RABBIT_WARM.shade, 5) +
        fill('M-32,-24 C-22,-40 10,-40 22,-30 C30,-24 28,-14 18,-12 C0,-8 -22,-10 -32,-24 Z', RABBIT_WARM.body) +
        dot(-33, -26, 5, RABBIT_WARM.tail) +
        fill('M14,-32 C16,-42 28,-44 34,-38 C40,-32 38,-26 32,-24 C24,-22 14,-24 14,-32 Z', RABBIT_WARM.body) +
        fill('M22,-40 C10,-54 -2,-54 -8,-51 C0,-42 10,-37 20,-35 Z', RABBIT_WARM.body) +
        fill('M18,-41 C10,-49 2,-50 -3,-49 C4,-43 10,-40 17,-38 Z', RABBIT_WARM.ear) +
        dot(30, -35, 1.6, RABBIT_WARM.eye) +
        '</g>'
      );
  }
}

// --- Bird -------------------------------------------------------------------------------

interface BirdColors { back: string; wing: string; belly: string; beak: string; leg: string; eye: string }
const KINGFISHER: BirdColors = { back: '#2a7fd0', wing: '#1f5fa8', belly: '#f08a2c', beak: '#c0607a', leg: '#e0703a', eye: '#1f181c' };
const BIRD_ICE: BirdColors = { back: ICE.mid, wing: ICE.deep, belly: ICE.white, beak: ICE.deep, leg: ICE.deep, eye: '#3f6ea8' };

function birdPerched(c: BirdColors): string {
  return (
    stroke('M-2,-10 L0,0 l4,1 M-8,-9 L-8,0 l4,1', c.leg, 1.8) +
    fill('M4,-60 C14,-66 26,-60 26,-50 C24,-40 14,-28 4,-20 C-8,-10 -24,-4 -42,2 C-30,-14 -16,-34 -6,-48 C-2,-54 0,-58 4,-60 Z', c.back) +
    fill('M25,-47 C27,-32 18,-16 2,-12 C-4,-10 -10,-10 -16,-10 C0,-20 14,-32 25,-47 Z', c.belly) +
    fill('M-2,-44 C5,-34 1,-22 -10,-14 C-18,-8 -30,-3 -42,2 C-28,-14 -14,-30 -2,-44 Z', c.wing) +
    fill('M14,-50 q6,-1 9,3 q-6,3 -9,-3 Z', c.belly) +
    fill('M23,-57 L52,-58 L24,-51 Z', c.beak) +
    dot(17, -56, 2, c.eye)
  );
}

function bird(state: LivingState): string {
  switch (state) {
    case 'thriving':
      return birdPerched(KINGFISHER) + dot(17.6, -56.6, 0.7, '#ffffff');
    case 'wilting':
      return (
        stroke('M0,-9 L2,0 l4,1 M-7,-8 L-7,0 l4,1', '#6b4a34', 1.8) +
        fill('M-40,2 C-28,-14 -14,-34 0,-42 C10,-48 26,-46 29,-36 C30,-26 21,-15 8,-9 C-4,-4 -24,-1 -40,2 Z', '#8a5a3c') +
        fill('M28,-33 C26,-22 16,-12 2,-8 C-4,-6 -8,-6 -12,-6 C4,-14 18,-22 28,-33 Z', '#c9a070') +
        fill('M-6,-36 C2,-28 -2,-18 -12,-11 C-20,-6 -30,-2 -40,2 C-28,-12 -16,-26 -6,-36 Z', '#6f4530') +
        fill('M27,-41 L50,-35 L27,-35 Z', '#3b2a22') +
        dot(21, -40, 1.8, '#1f181c') +
        stroke('M15,-44 q5,-2 9,1', '#6f4530', 1.4)
      );
    case 'burning':
      return (
        fill('M10,-50 C0,-62 -14,-66 -22,-78 C-24,-64 -30,-56 -40,-52 C-36,-44 -40,-36 -52,-30 C-44,-26 -46,-16 -60,-8 C-46,-8 -40,-2 -52,6 C-30,6 -8,-4 6,-20 Z', FLAME.red) +
        fill('M6,-46 C-2,-54 -12,-58 -18,-66 C-20,-54 -26,-48 -34,-44 C-30,-38 -34,-30 -44,-24 C-38,-20 -40,-12 -50,-4 C-32,-4 -12,-10 2,-24 Z', FLAME.orange) +
        fill('M2,-40 C-6,-46 -12,-48 -16,-54 C-18,-44 -22,-40 -28,-36 C-26,-30 -30,-24 -38,-16 C-24,-16 -10,-20 0,-28 Z', FLAME.gold) +
        `<g transform="translate(6 -4) scale(0.86)">${birdPerched({ back: '#e8962c', wing: '#c9661f', belly: '#f8bf2c', beak: '#8a3a1f', leg: '#b3361f', eye: '#3b1a12' })}</g>`
      );
    case 'frozen':
      return (
        birdPerched(BIRD_ICE) +
        icicles([[-30, -4, 9], [-18, -10, 8], [40, -55, 8], [8, -14, 7]], ICE.white) +
        snow(-6, 84, 9)
      );
    case 'fleeing':
      return (
        streaks([[-40, -40, 32], [-48, -31, 24], [-38, -22, 36], [-50, -13, 20]]) +
        fill('M6,-28 C0,-48 8,-64 20,-72 C22,-56 24,-42 24,-28 Z', KINGFISHER.wing) +
        fill('M-30,-12 L-56,8 L-22,-6 Z', KINGFISHER.wing) +
        fill('M-32,-10 C-16,-24 8,-28 22,-30 C30,-32 37,-28 37,-24 C30,-16 12,-10 -4,-8 C-14,-6 -26,-6 -32,-10 Z', KINGFISHER.belly) +
        fill('M-8,-26 C6,-34 22,-36 31,-32 C37,-30 38,-26 37,-24 C24,-28 8,-26 -8,-26 Z', KINGFISHER.back) +
        fill('M-6,-26 C-18,-46 -20,-66 -8,-82 C2,-66 12,-48 18,-28 Z', KINGFISHER.back) +
        fill('M-2,-34 C-10,-50 -11,-62 -7,-72 C0,-60 6,-48 10,-34 Z', '#57a6e8') +
        fill('M36,-30 L60,-25 L36,-22 Z', '#3b2a22') +
        dot(31, -29, 1.8, KINGFISHER.eye)
      );
  }
}

const DRAW: Record<LivingKind, (state: LivingState) => string> = { tree, grass, deer, rabbit, bird };

const SCALE: Record<LivingKind, number> = { tree: 1, grass: 1, deer: 1, rabbit: 0.9, bird: 0.92 };

// One cell of the grid, with its ground line centered on (x, y).
export function livingThing(kind: LivingKind, state: LivingState, x: number, y: number): string {
  return at(x, y, DRAW[kind](state), SCALE[kind], `data-living="${kind}-${state}"`);
}
