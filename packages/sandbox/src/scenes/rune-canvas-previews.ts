// The two small LIVE PREVIEW scenes inside the rune canvas: the Gale of Embers cast
// in colour, and the paused grey preview shown when a spell cannot be cast.
import { pine, rock } from '@runewright/render';

function clipped(id: string, x: number, y: number, w: number, h: number, r: number, inner: string, attrs = ''): string {
  return (
    `<defs><clipPath id="${id}"><rect width="${w}" height="${h}" rx="${r}"/></clipPath></defs>` +
    `<g transform="translate(${x} ${y})" clip-path="url(#${id})" ${attrs}>${inner}</g>`
  );
}

const poly = (pts: string, fill: string, extra = '') => `<path d="M${pts} Z" fill="${fill}" ${extra}/>`;

// One layer of the wildfire: a single mass whose tongues curl right along the wind.
// k shrinks the layer toward the base line so that layers nest inside one another.
function fireLayer(fill: string, k: number): string {
  const base = 214;
  const tips: Array<[number, number, number]> = [
    // tip x, tip y, how far the tip curls to the right
    [50, 104, 10], [92, 140, 12], [128, 122, 14], [172, 138, 22], [236, 134, 30],
  ];
  const yk = (y: number) => (base - (base - y) * k).toFixed(1);
  let d = `M-10,${base} L-10,${yk(160)} C2,${yk(150)} 12,${yk(160)} 18,${yk(172)}`;
  let x = 18;
  for (const [tx, ty, curl] of tips) {
    const tipX = tx - (1 - k) * 10;
    const valley = tx + 22;
    d +=
      ` C${x + 6},${yk(ty + 44)} ${tipX - 22},${yk(ty + 30)} ${tipX + curl},${yk(ty)}` +
      ` C${tipX - 4},${yk(ty + 16)} ${tipX + 2},${yk(ty + 38)} ${valley},${yk(ty + 50)}`;
    x = valley;
  }
  return `<path d="${d} C${x - 20},${yk(196)} ${x - 60},${yk(206)} ${x - 96},${base + 14} L-10,${base + 14} Z" fill="${fill}"/>`;
}

// A tapering crescent of wind, drawn as the gap between two arcs.
function gust(x0: number, y0: number, x1: number, y1: number, bulge: number, thick: number, fill: string, opacity = 1): string {
  const mx = (x0 + x1) / 2;
  const my = (y0 + y1) / 2;
  return `<path d="M${x0},${y0} Q${mx},${my - bulge} ${x1},${y1} Q${mx},${my - bulge + thick} ${x0},${y0} Z" fill="${fill}" opacity="${opacity}"/>`;
}

// The valid spell's preview: fire on the left bank blown toward the river by a gale.
export function emberGalePreview(x: number, y: number, w: number, h: number): string {
  const sky =
    '<defs><linearGradient id="rune-canvas-preview-sky" x1="0" x2="0" y1="0" y2="1">' +
    '<stop offset="0" stop-color="#b85fb4"/><stop offset="0.45" stop-color="#e8707c"/><stop offset="1" stop-color="#f9a54e"/>' +
    `</linearGradient></defs><rect width="${w}" height="120" fill="url(#rune-canvas-preview-sky)"/>`;
  const clouds =
    '<path d="M0,16 q40,-10 92,2 q20,6 30,10 q-60,4 -122,-2 Z M232,32 q30,-8 66,-2 q-28,6 -66,2 Z M300,48 q30,-8 62,0 q-28,6 -62,0 Z M120,46 q24,-8 50,-2 q-22,6 -50,2 Z" fill="#f29a8e" opacity="0.7"/>';
  const sun =
    '<circle cx="185" cy="46" r="40" fill="#ffb84a" opacity="0.35" filter="url(#blur-soft)"/>' +
    '<circle cx="185" cy="46" r="26" fill="#ffd94a"/>' +
    '<path d="M163,50 H207 M168,58 H202" stroke="#f6a644" stroke-width="3" opacity="0.7"/>';
  const mountains =
    poly('0,64 40,54 92,44 150,70 196,80 240,62 276,46 330,70 420,58 420,130 0,130', '#8b5ea6') +
    poly('0,84 80,70 150,88 230,74 300,90 420,76 420,150 0,150', '#6a4f8c') +
    poly('90,104 200,84 300,96 420,88 420,170 90,170', '#3f5546') +
    poly('120,124 240,104 330,112 420,104 420,200 120,200', '#2c4a3a');
  const farPines =
    [272, 288, 304].map((px, i) => pine(px, 104 + i * 2, 26 + i * 4, '#2b4a34', '#35583a')).join('') +
    [338, 362, 390, 412].map((px, i) => pine(px, 92 + (i % 2) * 10, 74 + (i % 3) * 12, '#234028', '#2f5230')).join('');
  const leftPines =
    pine(8, 150, 114, '#2e4a28', '#3c5c2c') + pine(58, 168, 160, '#2a4526', '#3a592c') +
    pine(106, 160, 92, '#31502a', '#42642f') + pine(140, 178, 70, '#2e4a28', '#3c5c2c') + pine(30, 190, 84, '#263f24', '#35532a');
  const bank =
    poly('0,206 120,214 230,236 262,262 236,300 150,342 0,342', '#6f8a2c') +
    poly('0,242 100,236 200,254 240,276 190,304 0,296', '#93a332') +
    poly('0,296 120,286 200,310 160,342 0,342', '#7c9434') +
    poly('366,196 396,180 420,178 420,246 372,232', '#7c9434') + poly('384,196 420,186 420,214', '#9aaa3a');
  const water =
    poly('420,226 330,228 262,236 240,262 262,300 300,342 420,342', '#27a9b4') +
    poly('420,262 350,258 300,276 320,316 350,342 420,342', '#1f8f9f') +
    '<path d="M270,246 q20,-8 44,0 M286,268 q26,-10 52,2 M300,294 q30,-10 60,0 M262,318 q22,-10 44,0 M352,256 q20,-8 40,0 M330,326 q24,-8 48,0" fill="none" stroke="#e8fbf6" stroke-width="3.5" stroke-linecap="round" opacity="0.85"/>';
  const fire =
    '<ellipse cx="110" cy="170" rx="150" ry="70" fill="#ff8a2e" opacity="0.3" filter="url(#blur-soft)"/>' +
    fireLayer('#ee4f2a', 1) + fireLayer('#f98a2e', 0.76) + fireLayer('#ffc93a', 0.5) + fireLayer('#ffe98a', 0.26) +
    '<path d="M222,128 l8,-5 l-2,8 Z M240,172 l9,-3 l-5,7 Z M196,118 l5,-7 l2,8 Z M250,150 l7,-2 l-4,6 Z" fill="#f97b2e"/>';
  const charred =
    [2, 24, 48, 72, 98, 122, 146, 168].map((px, i) => pine(px, 228 + (i % 3) * 5, 34 + (i % 4) * 5, '#3a2118', '#4d2a1a')).join('') +
    [186, 206, 224, 240].map((px, i) => pine(px, 244 + i * 6, 40 + (i % 2) * 8, '#2a4a2a', '#3a6234')).join('');
  // the gale: bands wound round a dark eye, with a tail drawn out of the fire
  const wind =
    '<ellipse cx="312" cy="160" rx="78" ry="50" fill="#1d5560" opacity="0.6"/>' +
    '<g filter="url(#glow)">' +
    gust(150, 206, 336, 168, -34, 13, '#e6fbfa', 0.95) +
    gust(176, 216, 350, 186, -30, 12, '#4fc3d0', 0.9) +
    gust(190, 138, 300, 108, 22, 8, '#dff8f8', 0.9) +
    '<path d="M256,150 C286,112 350,104 380,128 C394,140 392,160 386,170 C382,146 362,128 330,128 C300,128 276,138 256,150 Z" fill="#f4feff"/>' +
    '<path d="M262,170 C290,140 340,136 364,152 C378,164 372,186 352,198 C362,178 350,160 326,156 C302,154 280,160 262,170 Z" fill="#9be6ee"/>' +
    '<path d="M286,186 C304,168 334,168 344,180 C348,190 336,202 318,204 C330,196 330,184 316,182 C304,180 294,182 286,186 Z" fill="#e6fbfa"/>' +
    '<path d="M322,100 C350,86 380,88 396,100 A7,7 0 1 1 388,108 C372,96 346,96 322,100 Z" fill="#f4feff"/>' +
    '<path d="M300,214 C330,212 362,200 378,180" fill="none" stroke="#7fdbe6" stroke-width="3" stroke-linecap="round"/>' +
    '</g>';
  const rocks =
    rock(326, 252, 74, 34, '#c99684', '#96708a', '#6f5a7c') + rock(380, 268, 60, 36, '#b98a86', '#8a6a86', '#6a5478') +
    rock(30, 348, 96, 46, '#b98a86', '#8a6a86', '#6a5478') + rock(86, 352, 196, 78, '#c99684', '#96708a', '#6f5a7c') +
    rock(196, 350, 110, 62, '#b98a86', '#8a6a86', '#6a5478') +
    pine(14, 342, 58, '#27503a', '#3b6b40');
  return clipped('rune-canvas-preview-clip', x, y, w, h, 12,
    `<rect width="${w}" height="${h}" fill="#4b6a40"/>` + sky + clouds + sun + mountains + farPines + leftPines +
    bank + water + fire + charred + wind + rocks);
}

// The robed caster from behind, staff raised, in flat greys. Feet at (x, y).
function greyMage(x: number, y: number, grey: (v: number) => string): string {
  return (
    `<g transform="translate(${x} ${y})">` +
    // staff with its looped head, held high to the right
    `<path d="M22,-2 L44,-78" stroke="${grey(96)}" stroke-width="3" stroke-linecap="round"/>` +
    `<path d="M44,-78 C36,-90 44,-104 50,-108 C58,-98 56,-86 46,-78 M47,-84 L50,-98" fill="none" stroke="${grey(150)}" stroke-width="2.4" stroke-linecap="round"/>` +
    `<path d="M54,-100 l9,-5 M56,-92 l10,1 M48,-110 l2,-9" stroke="${grey(130)}" stroke-width="1.4" stroke-linecap="round"/>` +
    // cape blown out to the left, then the robe, raised arm and hood
    `<path d="M-6,-58 C-26,-44 -40,-28 -60,-30 C-50,-22 -46,-12 -54,-4 C-36,-6 -20,-10 -6,-20 Z" fill="${grey(78)}"/>` +
    `<path d="M-8,-58 C-14,-36 -16,-16 -14,-2 L18,-2 C18,-22 14,-42 8,-58 Z" fill="${grey(108)}"/>` +
    `<path d="M4,-54 L30,-70 L34,-62 L10,-42 Z" fill="${grey(118)}"/>` +
    `<path d="M-10,-58 C-12,-74 2,-82 10,-72 C14,-64 10,-56 4,-52 Z" fill="${grey(92)}"/>` +
    `<path d="M-6,-36 l5,-7 l5,7 l-5,7 Z" fill="none" stroke="${grey(160)}" stroke-width="1.4"/>` +
    `<path d="M-12,0 h10 M6,0 h10" stroke="${grey(60)}" stroke-width="5" stroke-linecap="round"/>` +
    '</g>'
  );
}

// The error screen's preview: the same valley by night in greys, with the caster
// in a spell circle and a stalled whirlwind.
export function pausedPreview(x: number, y: number, w: number, h: number): string {
  const grey = (v: number) => `rgb(${v},${v},${v + 3})`;
  const land =
    `<circle cx="172" cy="35" r="20" fill="${grey(64)}"/>` +
    `<path d="M154,30 H190 M158,40 H186" stroke="${grey(52)}" stroke-width="2.4"/>` +
    poly('120,90 200,62 256,40 300,66 360,84 475,60 475,200 120,200', grey(46)) +
    poly('340,0 475,0 475,70 400,60', grey(30)) +
    // the ridge with the ruined arches on it
    poly('0,78 60,66 140,70 200,82 260,92 475,110 475,240 0,240', grey(38)) +
    `<path d="M60,68 V44 H66 V38 H72 V34 H112 V40 H106 V68 H98 V50 Q93,40 88,50 V68 H82 V50 Q77,40 72,50 V68 Z" fill="${grey(58)}"/>` +
    `<path d="M106,68 V58 H116 V62 H124 V56 H132 V70 Z" fill="${grey(56)}"/>` +
    poly('0,160 120,150 240,170 360,196 475,186 475,350 0,350', grey(36)) +
    poly('0,236 200,222 330,236 475,262 475,350 0,350', grey(31)) +
    poly('288,264 300,246 330,238 352,250 376,268', grey(52)) + poly('330,276 344,262 372,260 384,276', grey(46));
  const trees =
    [[18, 80, 70], [40, 74, 56], [30, 196, 92], [76, 162, 62], [48, 268, 36], [66, 272, 24]]
      .map(([px, py, ph]) => pine(px, py, ph, grey(52), grey(60)))
      .join('') +
    [128, 140, 152, 164, 176].map((px, i) => pine(px, 88 + i * 2, 20, grey(50), grey(56))).join('') +
    [[430, 216, 60], [458, 210, 76]].map(([px, py, ph]) => pine(px, py, ph, grey(46), grey(52))).join('') +
    [[410, 360, 120], [448, 350, 150], [474, 340, 100], [16, 362, 40]].map(([px, py, ph]) => pine(px, py, ph, grey(26), grey(30))).join('');
  // the stalled whirlwind: wound bands, a tail trailing down to the left and grey flame behind
  const whirl =
    `<path d="M392,62 C410,30 440,40 446,22 C456,40 450,56 466,60 C462,80 470,100 456,120 C452,90 430,70 392,62 Z" fill="${grey(62)}"/>` +
    `<path d="M312,74 C316,46 362,34 398,48 C420,58 432,76 432,90 C416,66 384,56 356,62 C336,66 322,78 318,92 Z" fill="${grey(88)}"/>` +
    `<path d="M334,96 C342,72 386,66 408,84 C426,100 420,124 398,134 C410,116 404,98 384,92 C364,88 346,94 338,108 Z" fill="${grey(76)}"/>` +
    `<path d="M362,108 C372,98 394,100 398,112 C400,124 388,132 372,130 C384,126 388,116 378,112 C372,110 366,110 362,108 Z" fill="${grey(92)}"/>` +
    `<path d="M440,96 C452,128 426,158 372,162 C340,166 306,160 284,160 C320,150 372,150 400,136 C420,126 434,112 440,96 Z" fill="${grey(70)}"/>` +
    `<path d="M236,182 C262,168 300,160 340,160" fill="none" stroke="${grey(78)}" stroke-width="3" stroke-linecap="round"/>`;
  const ellipse = (rx: number, ry: number, sw: number, v: number) =>
    `<ellipse cx="168" cy="305" rx="${rx}" ry="${ry}" fill="none" stroke="${grey(v)}" stroke-width="${sw}"/>`;
  const ticks = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2 + 0.2;
    const px = (168 + Math.cos(a) * 130).toFixed(1);
    const py = (305 + Math.sin(a) * 38).toFixed(1);
    return `M${px},${py} l5,-3 M${px},${py} l-2,4`;
  }).join(' ');
  const circle =
    ellipse(142, 42, 1.8, 96) + ellipse(120, 35, 1.2, 80) + ellipse(90, 27, 1.6, 90) +
    `<path d="${ticks}" stroke="${grey(100)}" stroke-width="1.4" stroke-linecap="round"/>`;
  return clipped('rune-canvas-error-preview-clip', x, y, w, h, 12,
    `<rect width="${w}" height="${h}" fill="${grey(42)}"/>` + land + trees + whirl + circle + greyMage(164, 318, grey));
}
