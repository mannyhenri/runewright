// The five element samples and the four spell shapes of the style guide, in stage units.
import { PALETTE, UI } from '@runewright/render';
import { FLAME } from './style-guide-flame';

const fill = (d: string, color: string, extra = '') => `<path d="${d}" fill="${color}" ${extra}/>`;
const stroke = (d: string, color: string, w: number, extra = '') =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const ring = (cx: number, cy: number, r: number, color: string, w: number, extra = '') =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="${w}" ${extra}/>`;
const dot = (cx: number, cy: number, r: number, color: string, extra = '') =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}" ${extra}/>`;

// The samples are measured on the design image at its native size; this maps those
// measurements onto the stage from the stage point (x, y).
const DESIGN_SCALE = 0.744;
const TOP_ROW_Y = 95;
const measured = (x: number, inner: string, y = TOP_ROW_Y) => `<g transform="translate(${x} ${y}) scale(${DESIGN_SCALE})">${inner}</g>`;

const EARTH = {
  shade: '#565a26', shadow: '#6f7c26', top: '#8f9a2a', ochre: '#b9a82e',
  dusk: '#5f4d5c', cliff: '#7d5c6c', facet: '#6c5068', rise: '#94697a', lit: '#c48c6e',
  bush: '#4f6a22', leaf: '#6f8a26', tip: '#8fa42c',
};

// A lumpy clump of bushes sitting on the line y, about w wide.
function bush(x: number, y: number, w: number): string {
  const r = w / 5;
  return (
    dot(x - w * 0.32, y - r * 0.8, r, EARTH.bush) + dot(x + w * 0.34, y - r * 0.7, r * 0.9, EARTH.bush) +
    dot(x - w * 0.08, y - r * 1.3, r * 1.25, EARTH.leaf) + dot(x + w * 0.16, y - r * 1.0, r, EARTH.leaf) +
    dot(x - w * 0.14, y - r * 1.7, r * 0.6, EARTH.tip) +
    `<rect x="${x - w / 2}" y="${y - r * 0.9}" width="${w}" height="${r * 0.9}" fill="${EARTH.bush}"/>`
  );
}

interface Terrace { body: string; dusk: string; cliff: string; facets: string; rise: string; lit: string; top: string; shadow: string; ochre: string }

// One terrace: a cut face running from olive shadow on the left through mauve facets to a lit
// end on the right, under a green top with a long flat shadow and an ochre patch.
function terrace(t: Terrace): string {
  return (
    fill(t.body, EARTH.shade) + fill(t.dusk, EARTH.dusk) + fill(t.cliff, EARTH.cliff) + fill(t.facets, EARTH.facet) +
    fill(t.rise, EARTH.rise) + fill(t.lit, EARTH.lit) + fill(t.top, EARTH.top) + fill(t.shadow, EARTH.shadow) + fill(t.ochre, EARTH.ochre)
  );
}

// EARTH: three stacked terraces stepping down to the right.
export function earthSample(): string {
  return measured(
    20,
    terrace({
      body: 'M18,152 C120,140 330,128 440,112 C480,108 500,112 502,118 L528,176 C400,186 150,186 14,182 Z',
      dusk: 'M190,156 C240,154 280,152 310,150 L326,184 L204,185 Z',
      cliff: 'M300,150 C380,146 460,132 502,118 L528,176 C460,182 380,184 318,184 Z',
      facets: 'M300,150 C330,149 350,147 368,145 L378,184 L318,184 Z M404,141 L420,138 L436,183 L416,184 Z',
      rise: 'M420,138 C440,134 456,130 470,127 L490,180 L436,183 Z',
      lit: 'M470,127 L502,118 L528,176 L490,180 Z',
      top: 'M18,152 C120,138 300,124 420,106 C470,100 500,108 502,118 C460,136 360,148 260,152 C180,156 90,160 18,152 Z',
      shadow: 'M18,152 C100,142 220,134 330,122 C280,138 200,148 120,154 C80,156 44,156 18,152 Z',
      ochre: 'M200,146 C300,128 440,104 500,116 C450,134 330,150 200,146 Z',
    }) +
    bush(462, 108, 46) +
    terrace({
      body: 'M22,100 C120,86 250,72 340,66 C380,64 404,70 408,80 L400,122 C300,140 140,148 30,150 Z',
      dusk: 'M160,112 C200,112 230,112 256,111 L266,140 L170,145 Z',
      cliff: 'M250,112 C310,108 370,96 408,80 L400,122 C350,132 300,138 262,140 Z',
      facets: 'M250,112 C270,111 286,109 300,107 L308,136 L262,140 Z M326,103 L340,99 L346,132 L330,134 Z',
      rise: 'M340,99 C356,95 370,91 382,87 L380,127 L346,132 Z',
      lit: 'M382,87 L408,80 L400,122 L380,127 Z',
      top: 'M22,100 C120,86 250,70 340,64 C385,62 406,70 408,80 C370,98 290,108 200,110 C130,112 70,108 22,100 Z',
      shadow: 'M22,100 C90,92 180,82 270,72 C230,90 160,102 100,106 C70,107 44,105 22,100 Z',
      ochre: 'M150,104 C230,84 350,62 404,78 C360,96 260,110 150,104 Z',
    }) +
    bush(86, 142, 92) +
    bush(80, 40, 44) + bush(160, 28, 54) +
    terrace({
      body: 'M48,44 C90,24 220,18 262,34 L280,74 C200,96 100,100 20,98 Z',
      dusk: 'M90,62 C114,66 134,67 154,66 L164,93 L84,98 Z',
      cliff: 'M150,66 C200,62 240,50 262,34 L280,74 C240,84 200,90 160,94 Z',
      facets: 'M150,66 C166,65 180,63 192,60 L200,89 L160,94 Z M214,55 L226,51 L236,83 L222,86 Z',
      rise: 'M226,51 C234,48 240,45 244,43 L256,79 L236,83 Z',
      lit: 'M244,43 L262,34 L280,74 L256,79 Z',
      top: 'M48,44 C90,22 220,16 262,34 C240,52 180,60 130,60 C95,60 62,54 48,44 Z',
      shadow: 'M48,44 C66,34 90,28 116,25 C98,34 92,44 104,56 C82,54 62,50 48,44 Z',
      ochre: 'M92,40 C130,26 220,22 256,34 C230,48 150,52 92,40 Z',
    }),
    140,
  );
}

const STONE = { body: '#8d6478', lit: '#cf9478', dark: '#6c5270' };

// A faceted boulder filling the box whose top-left corner is (x, y).
function boulder(x: number, y: number, w: number, h: number): string {
  const poly = (pts: Array<[number, number]>, color: string) =>
    `<polygon points="${pts.map(([u, v]) => `${(x + u * w).toFixed(1)},${(y + v * h).toFixed(1)}`).join(' ')}" fill="${color}"/>`;
  return (
    poly([[0, 0.8], [0.2, 0.3], [0.45, 0], [0.75, 0.1], [1, 0.6], [1, 1], [0.05, 1]], STONE.body) +
    poly([[0.2, 0.3], [0.45, 0], [0.75, 0.1], [0.6, 0.45], [0.32, 0.5]], STONE.lit) +
    poly([[0.6, 0.45], [0.75, 0.1], [1, 0.6], [1, 1], [0.7, 1]], STONE.dark)
  );
}

// WATER: an S-shaped river in layered blues with white ripple strokes and two rock groups.
export function waterSample(): string {
  const ripples =
    'M690,104 C740,98 790,96 830,98 M760,141 C820,151 900,150 950,158 M820,177 C870,170 930,176 960,190 ' +
    'M770,200 C800,207 830,208 850,204 M730,213 C770,215 800,219 824,216 M900,207 C950,211 1000,205 1030,192 M920,140 C940,146 960,148 975,146';
  return measured(
    0,
    fill('M604,112 C660,92 800,84 885,94 C830,100 760,108 722,124 C760,150 900,140 1000,152 C1060,160 1100,180 1106,204 C1100,224 1060,236 1000,236 C860,240 700,236 600,232 C680,224 800,210 812,188 C790,160 660,150 604,112 Z', '#1b7ea6') +
    fill('M650,110 C700,98 800,92 860,96 C800,104 730,112 700,126 C740,158 900,150 990,160 C1040,168 1076,184 1080,204 C1070,220 1040,228 990,228 C880,232 760,230 680,228 C760,218 836,208 838,186 C812,160 700,146 650,110 Z', PALETTE.teal, 'opacity="0.85"') +
    fill('M700,106 C750,100 810,96 850,98 C800,106 740,114 716,128 C760,164 900,158 980,170 C900,166 780,172 740,150 C716,136 690,122 700,106 Z', PALETTE.cyan, 'opacity="0.85"') +
    fill('M850,196 C900,188 980,190 1040,206 C980,204 910,206 850,196 Z', PALETTE.sky, 'opacity="0.6"') +
    stroke(ripples, '#ffffff', 3.4, 'opacity="0.92"') +
    boulder(938, 102, 104, 50) + boulder(1018, 125, 88, 44) +
    stroke('M930,150 C960,158 1000,160 1030,166', '#ffffff', 3, 'opacity="0.9"') +
    boulder(660, 171, 100, 46) + boulder(605, 188, 86, 38) +
    stroke('M690,218 C730,224 770,220 800,212', '#ffffff', 3, 'opacity="0.9"'),
  );
}

// WIND: three tapered sweeps, thick, medium and thin.
export function windSample(): string {
  return (
    '<defs><linearGradient id="style-guide-wind" x1="0" x2="1" y1="0" y2="0">' +
    `<stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="${PALETTE.sky}"/></linearGradient></defs>` +
    fill('M866,240 C858,180 930,146 1012,166 C1072,182 1132,206 1190,174 C1142,220 1070,204 1006,186 C940,170 884,190 866,240 Z', 'url(#style-guide-wind)') +
    fill('M912,254 C922,204 990,192 1052,210 C1112,228 1172,224 1212,174 C1184,238 1112,244 1050,224 C990,206 940,216 912,254 Z', '#a6e8f0') +
    fill('M992,268 C1008,238 1060,230 1102,244 C1140,256 1172,250 1194,228 C1174,260 1136,266 1100,253 C1060,240 1020,246 992,268 Z', '#7fd8e6')
  );
}

// FIRE: overlapping flat tongues with hooked tips, red behind orange behind gold, with a pale core.
export function fireSample(): string {
  return measured(
    1000,
    fill('M300,236 C350,226 385,205 395,172 C400,165 408,158 418,152 C412,170 420,186 440,180 C470,160 505,135 520,100 C528,112 530,128 545,130 C575,120 605,104 615,80 C625,95 628,108 640,110 C680,100 725,80 735,48 C750,75 745,110 715,135 C735,140 750,138 758,130 C765,150 755,165 735,172 C752,178 765,176 772,168 C775,195 765,215 768,236 Z', FLAME.red) +
    fill('M350,236 C400,226 430,210 445,188 C470,180 495,150 508,120 C518,135 520,150 535,152 C565,140 592,120 602,96 C612,115 612,130 625,132 C655,120 682,104 692,80 C705,105 700,135 680,150 C700,150 715,145 722,138 C728,160 715,180 700,188 C715,195 728,190 735,185 C738,205 728,222 730,236 Z', FLAME.orange) +
    fill('M410,236 C450,228 480,210 495,190 C505,180 515,165 520,150 C530,165 532,178 545,178 C560,170 575,155 582,138 C592,155 592,170 605,170 C620,165 636,152 642,136 C655,160 650,180 638,196 C655,196 668,190 675,180 C682,200 676,220 680,236 Z', PALETTE.gold) +
    fill('M462,236 C500,230 525,215 540,196 C548,188 555,180 560,172 C566,186 570,196 580,196 C600,188 620,172 628,156 C640,180 634,200 640,214 C645,224 650,230 655,236 Z', FLAME.core),
  );
}

const VEIL = { deep: '#6a4a96', mid: '#8a63c4', low: '#a47ad8', shine: '#dcc4fa' };

// MANA: wavy translucent violet ribbons crossing each other, with round motes.
export function manaSample(): string {
  const mote = (x: number, y: number, r: number) => dot(x, y, r, PALETTE.lilac, 'filter="url(#glow)"');
  return measured(
    1000,
    fill('M835,165 C900,136 960,112 1020,122 C1080,132 1110,146 1150,124 C1190,100 1210,74 1250,76 C1288,80 1304,125 1298,168 C1280,150 1250,140 1215,150 C1170,166 1120,196 1060,190 C990,182 930,156 835,165 Z', VEIL.deep, 'opacity="0.85"') +
    fill('M930,238 C990,200 1040,208 1100,186 C1160,164 1220,132 1296,146 C1292,178 1262,196 1220,202 C1160,210 1120,230 1060,232 C1010,234 970,224 930,238 Z', VEIL.mid, 'opacity="0.75"') +
    fill('M870,152 C940,144 1000,160 1060,176 C1130,194 1200,190 1288,172 C1244,214 1170,230 1100,218 C1030,204 960,170 870,152 Z', PALETTE.lilac, 'opacity="0.6"') +
    fill('M1000,134 C1060,146 1110,134 1150,108 C1185,86 1215,80 1250,90 C1220,100 1195,124 1165,150 C1120,180 1060,168 1000,134 Z', VEIL.low, 'opacity="0.7"') +
    stroke('M900,152 C980,150 1040,176 1110,196 M1160,122 C1190,100 1220,92 1250,98 M1000,226 C1060,222 1110,206 1170,188', VEIL.shine, 2.6, 'opacity="0.55"') +
    mote(985, 110, 9) + mote(1060, 127, 8) + mote(897, 197, 12) + mote(1252, 191, 9) + mote(1195, 223, 10),
  );
}

// A four-point sparkle.
export function sparkle(x: number, y: number, r: number, color: string = UI.glowGold): string {
  const k = r * 0.22;
  return fill(`M${x},${y - r} L${x + k},${y - k} L${x + r},${y} L${x + k},${y + k} L${x},${y + r} L${x - k},${y + k} L${x - r},${y} L${x - k},${y - k} Z`, color);
}

const GOLD = UI.glowGold;
const TEAL = UI.glowTeal;
const glow = (inner: string) => `<g filter="url(#glow)">${inner}</g>`;

// Spell shape 1: a gold rune circle with four diamond markers around teal inner rings.
function runeRing(cx: number, cy: number): string {
  let ticks = '';
  for (let i = 0; i < 24; i++) {
    if (i % 6 === 0) continue;
    const a = (i / 24) * Math.PI * 2 - Math.PI / 2;
    const x = cx + Math.cos(a) * 67;
    const y = cy + Math.sin(a) * 67;
    const shape = ['M-3,-4 V4 M-3,0 H3', 'M-3,4 L0,-4 L3,4', 'M-3,-3 H3 V3', 'M0,-4 V4 M-3,-1 L3,1'][i % 4];
    ticks += `<path d="${shape}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${((a * 180) / Math.PI + 90).toFixed(0)})" fill="none" stroke="${GOLD}" stroke-width="1.6"/>`;
  }
  const marker = (deg: number) =>
    `<g transform="translate(${cx} ${cy}) rotate(${deg})">` +
    fill('M0,-100 L12,-80 L0,-60 L-12,-80 Z', '#4a3a22', `stroke="${GOLD}" stroke-width="2.6" stroke-linejoin="round"`) +
    fill('M0,-91 L6,-80 L0,-69 L-6,-80 Z', GOLD) +
    '</g>';
  return glow(
    ring(cx, cy, 78, GOLD, 3.2) + ring(cx, cy, 57, GOLD, 2.2) + ticks +
    ring(cx, cy, 44, TEAL, 3.6) + ring(cx, cy, 35, TEAL, 1.6, 'opacity="0.85"') +
    stroke(`M${cx - 24},${cy + 14} A28,28 0 0 0 ${cx + 24},${cy + 14}`, TEAL, 2.4) +
    [[0, -44], [0, 44], [-44, 0], [44, 0]].map(([dx, dy]) => dot(cx + dx, cy + dy, 3.6, '#d8fff8')).join('') +
    [0, 90, 180, 270].map(marker).join(''),
  );
}

// Spell shape 2: a thin teal ring with nodes around a crescent.
function crescentRing(cx: number, cy: number): string {
  const node = (dx: number, dy: number) => dot(cx + dx, cy + dy, 7, UI.page, `stroke="${TEAL}" stroke-width="3"`);
  return glow(
    ring(cx, cy, 76, TEAL, 2.6) +
    fill(`M${cx - 54},${cy - 6} A54,54 0 1 0 ${cx + 30},${cy - 46} A56,56 0 0 1 ${cx + 20},${cy + 44} A50,50 0 0 1 ${cx - 54},${cy - 6} Z`, TEAL) +
    ring(cx, cy, 56, TEAL, 2.4) +
    node(4, -76) + node(-76, 2) + node(4, 76) +
    dot(cx + 76, cy, 3.4, '#d8fff8') + dot(cx - 50, cy + 57, 3.4, '#d8fff8') + dot(cx + 58, cy + 49, 3.4, '#d8fff8'),
  );
}

// Spell shape 3: teal spikes rising from a gold ground ring.
function spikeRing(cx: number, cy: number): string {
  const spikes: Array<[number, number, number]> = [[-52, 641, 3], [-30, 603, 3.4], [-1, 573, 4.4], [31, 588, 3.6], [55, 656, 3]];
  return glow(
    `<ellipse cx="${cx}" cy="${cy}" rx="78" ry="19" fill="none" stroke="${GOLD}" stroke-width="4"/>` +
    `<ellipse cx="${cx}" cy="${cy}" rx="52" ry="12" fill="none" stroke="${TEAL}" stroke-width="2.6"/>` +
    `<ellipse cx="${cx}" cy="${cy}" rx="27" ry="6" fill="${TEAL}" opacity="0.8"/>` +
    spikes.map(([dx, top, w]) => fill(`M${cx + dx - w},${cy - 4} L${cx + dx},${top} L${cx + dx + w},${cy - 4} Z`, TEAL)).join('') +
    dot(cx, cy + 21, 5, TEAL),
  );
}

// Spell shape 4: a gold hexagon with ringed corners around a teal hexagon and star.
function hexWard(cx: number, cy: number): string {
  const corner = (r: number, i: number): [number, number] => {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  };
  const hex = (r: number) => `M${[0, 1, 2, 3, 4, 5].map((i) => corner(r, i).map((v) => v.toFixed(1)).join(',')).join(' L')} Z`;
  let spokes = '';
  let nodes = '';
  for (let i = 0; i < 6; i++) {
    const [ox, oy] = corner(80, i);
    const [ix, iy] = corner(44, i);
    spokes += `M${ix.toFixed(1)},${iy.toFixed(1)} L${ox.toFixed(1)},${oy.toFixed(1)} M${cx},${cy} L${ix.toFixed(1)},${iy.toFixed(1)} `;
    nodes += dot(ox, oy, 7.5, UI.page, `stroke="#fff6dc" stroke-width="4"`) + dot(ox, oy, 2.6, GOLD) + dot(ix, iy, 5, UI.page, `stroke="${TEAL}" stroke-width="2.6"`);
  }
  return glow(
    stroke(hex(80), GOLD, 3.6) + stroke(spokes, TEAL, 1.8, 'opacity="0.9"') + stroke(hex(44), TEAL, 2.6) +
    sparkle(cx, cy, 30, TEAL) + `<g transform="rotate(45 ${cx} ${cy})">${sparkle(cx, cy, 17, '#d8fff8')}</g>` +
    nodes,
  );
}

export function spellShapes(): string {
  const stars: Array<[number, number, number]> = [
    [1147, 621, 9], [1352, 621, 10], [1144, 702, 9], [1340, 707, 8], [1583, 663, 10],
    [1742, 618, 9], [1937, 590, 9], [1783, 731, 8], [1949, 726, 7],
  ];
  return (
    runeRing(1249, 662) + crescentRing(1470, 662) + spikeRing(1665, 722) + hexWard(1855, 659) +
    stars.map(([x, y, r]) => sparkle(x, y, r)).join('')
  );
}
