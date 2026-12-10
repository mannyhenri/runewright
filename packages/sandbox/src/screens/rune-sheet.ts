// Reference sheet: the forty runes as gold glyph tiles, five rows of eight.
import { UI, STAGE_W, STAGE_H, logo, text } from '@runewright/render';

const PAGE = '#1a1412';
const TILE_FILL = '#1f1814';
const TILE_EDGE = '#c9973f';
const GLYPH = '#fbc62f';
const TAG_FILL = '#2b2016';

// Glyphs are drawn in a box from -50 to 50 around their center, then scaled.
const GLYPH_SCALE = 1.1;
const GLYPH_STROKE = 7.6;

// Filter regions are given in glyph units: a percentage box collapses for a flat glyph (Line).
const FILTER_BOX = 'filterUnits="userSpaceOnUse" x="-110" y="-110" width="220" height="220"';

const TILE_W = 195;
const COLUMN_CX = [377, 592, 808, 1023.5, 1235.5, 1449, 1660.5, 1873];

interface Glyph {
  name: string;
  line?: string; // stroked
  solid?: string; // filled
}

interface Row {
  label: string;
  top: number;
  height: number;
  glyphCy: number;
  nameY: number;
  tagCy: number;
  glyphs: Glyph[];
}

const round = (n: number) => Math.round(n * 10) / 10;

function circle(cx: number, cy: number, r: number): string {
  return `M${cx + r},${cy} A${r},${r} 0 1 1 ${cx - r},${cy} A${r},${r} 0 1 1 ${cx + r},${cy}`;
}

// An arrowhead of two strokes meeting at (x, y), pointing along (dx, dy).
function head(x: number, y: number, dx: number, dy: number, size = 22): string {
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  const bx = x - ux * size;
  const by = y - uy * size;
  return `M${round(bx - uy * size)},${round(by + ux * size)} L${x},${y} L${round(bx + uy * size)},${round(by - ux * size)}`;
}

function spiral(): string {
  const turns = 2.2;
  const steps = 72;
  let d = '';
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = -0.35 - t * turns * Math.PI * 2;
    const r = 44 - 38 * t;
    d += `${i ? 'L' : 'M'}${round(Math.cos(a) * r + 2 * t)},${round(Math.sin(a) * r + 4 * t)} `;
  }
  return d;
}

function snowflake(): string {
  let d = '';
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 - Math.PI / 2;
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    d += `M0,0 L${round(ux * 50)},${round(uy * 50)} `;
    for (const side of [-1, 1]) {
      const b = a + side * 0.9;
      d += `M${round(ux * 27)},${round(uy * 27)} L${round(ux * 27 + Math.cos(b) * 17)},${round(uy * 27 + Math.sin(b) * 17)} `;
    }
  }
  return d;
}

const wave = (y: number) => `M-56,${y + 7} C-38,${y - 14} -20,${y - 14} 0,${y} S38,${y + 14} 56,${y - 9}`;

const ROWS: Row[] = [
  {
    label: 'Source', top: 111, height: 180, glyphCy: 187, nameY: 274, tagCy: 200,
    glyphs: [
      {
        name: 'Kindle',
        line:
          'M-4,-50 C-2,-30 20,-22 14,0 C24,-6 28,-16 26,-26 C40,-10 44,12 34,30 C28,40 18,46 8,48 ' +
          'C22,34 18,18 6,10 C6,22 0,28 -6,24 C-14,32 -12,42 -6,48 C-24,46 -40,32 -40,12 ' +
          'C-40,-4 -28,-10 -24,-24 C-18,-12 -14,-10 -10,-12 C-4,-24 -10,-36 -4,-50 Z',
      },
      { name: 'Quench', line: 'M0,-50 C12,-24 30,-6 30,16 A30,30 0 0 1 -30,16 C-30,-6 -12,-24 0,-50 Z' },
      {
        name: 'Gust',
        line:
          'M-48,-20 H22 A15,15 0 1 0 8,-36 A8,8 0 0 0 22,-32 ' +
          'M-48,2 C-28,-8 -6,8 18,2 A12,12 0 1 1 30,24 A6,6 0 0 1 24,14 ' +
          'M-38,34 A8,8 0 1 1 -30,22 C-10,22 4,38 30,34',
      },
      { name: 'Still', line: circle(0, 0, 40), solid: circle(0, 0, 9) },
      { name: 'Root', line: 'M0,-54 V22 M0,-6 L-44,28 M0,-6 L44,28 M0,22 L-22,46 M0,22 L22,46' },
      { name: 'Lift', line: 'M-40,-2 L0,-40 L40,-2 M-40,40 L0,2 L40,40' },
      { name: 'Draw', line: `M-64,0 H-12 ${head(-12, 0, 1, 0)} M64,0 H12 ${head(12, 0, -1, 0)}` },
      { name: 'Give', line: `M-12,0 H-64 ${head(-64, 0, -1, 0)} M12,0 H64 ${head(64, 0, 1, 0)}` },
    ],
  },
  {
    label: 'Transfer', top: 311, height: 179, glyphCy: 386, nameY: 470, tagCy: 396,
    glyphs: [
      { name: 'Ward', line: 'M0,-44 C-14,-36 -28,-34 -42,-34 V0 C-42,24 -22,40 0,48 C22,40 42,24 42,0 V-34 C28,-34 14,-36 0,-44 Z' },
      { name: 'Mirror', line: 'M-36,-44 C-4,-16 -4,16 -36,44 M36,-44 C4,-16 4,16 36,44' },
      { name: 'Bind', line: 'M-22,-38 L16,0 L-22,38 L-60,0 Z M22,-38 L60,0 L22,38 L-16,0 Z' },
      { name: 'Sever', line: 'M-42,42 L42,-42' },
      { name: 'Spiral', line: spiral() },
      { name: 'Line', line: 'M-60,0 H60' },
      { name: 'Ring', line: circle(0, 0, 42) },
      { name: 'Cone', line: 'M0,-48 L-46,32 Q0,58 46,32 Z M-28,2 Q0,18 28,2' },
    ],
  },
  {
    label: 'Shape', top: 509, height: 176, glyphCy: 580, nameY: 665, tagCy: 592,
    glyphs: [
      { name: 'Here', line: `${circle(0, 0, 34)} M0,-52 V-18 M0,18 V52 M-54,0 H-18 M18,0 H54` },
      { name: 'There', line: `${circle(-48, 0, 14)} ${circle(48, 0, 14)} M-30,0 H24 ${head(24, 0, 1, 0, 14)}` },
      { name: 'Self', line: `${circle(0, -24, 20)} M-42,46 A42,40 0 0 1 42,46` },
      { name: 'All', line: `${circle(0, -22, 22)} ${circle(-24, 18, 22)} ${circle(24, 18, 22)}` },
      { name: 'Hold', line: 'M-44,-16 V-44 H-16 M16,-44 H44 V-16 M44,16 V44 H16 M-16,44 H-44 V16' },
      {
        name: 'Release',
        line: [[1, 1], [1, -1], [-1, 1], [-1, -1]]
          .map(([sx, sy]) => `M${sx * 10},${sy * 10} L${sx * 40},${sy * 40} M${sx * 40},${sy * 16} V${sy * 40} H${sx * 16}`)
          .join(' '),
      },
      { name: 'Slow', line: 'M-32,-44 H32 C32,-14 -32,14 -32,44 H32 C32,14 -32,-14 -32,-44 Z' },
      { name: 'Quicken', solid: 'M16,-52 L-30,8 H-4 L-16,50 L32,-12 H7 Z' },
    ],
  },
  {
    label: 'Target', top: 704, height: 172, glyphCy: 773, nameY: 857, tagCy: 785,
    glyphs: [
      {
        name: 'Seed',
        line: 'M0,50 V-6 M0,-6 C-4,-30 -22,-38 -48,-38 C-48,-14 -32,-2 0,-6 Z M0,-6 C4,-30 22,-42 50,-48 C52,-20 32,-2 0,-6 Z',
      },
      { name: 'Wither', line: 'M-36,26 C-42,-8 -8,-40 36,-34 C42,0 8,36 -36,26 Z M-52,46 L52,-48' },
      { name: 'Frost', line: snowflake() },
      { name: 'Thaw', line: 'M0,-52 C10,-34 21,-22 21,-8 A21,21 0 0 1 -21,-8 C-21,-22 -10,-34 0,-52 Z M-52,16 Q0,58 52,16' },
      { name: 'Flow', line: `${wave(-26)} ${wave(0)} ${wave(26)}` },
      { name: 'Dam', line: 'M-40,-46 V44 M40,-46 V44 M-40,-18 H40 M-14,-18 V44 M14,-18 V44' },
      { name: 'Veil', line: 'M-60,32 A60,60 0 0 1 60,32 M-32,32 A32,32 0 0 1 32,32' },
      { name: 'Pierce', line: 'M0,-54 L20,-6 L0,26 L-20,-6 Z M0,26 V50' },
    ],
  },
  {
    label: 'Modifier', top: 895, height: 175, glyphCy: 965, nameY: 1047, tagCy: 977,
    glyphs: [
      { name: 'Echo', line: 'M-14,-22 A30,30 0 0 1 -14,22 M10,-44 A54,54 0 0 1 10,44', solid: circle(-44, 0, 11) },
      { name: 'Turn', line: 'M32,30 A42,42 0 1 1 30,-30', solid: 'M22,-22 L52,-38 L48,-4 Z' },
      { name: 'Join', line: `M-46,46 C-16,34 0,14 0,-18 M46,46 C16,34 0,14 0,-18 M0,-18 V-52 ${head(0, -52, 0, -1, 18)}` },
      {
        name: 'Split',
        line: 'M0,-52 V-14 C0,6 -22,22 -46,38 M0,-14 C0,6 22,22 46,38 M-48,10 V40 H-18 M48,10 V40 H18',
      },
      {
        name: 'Grow',
        line:
          `M0,52 V-52 ${head(0, -52, 0, -1, 16)} ` +
          'M-50,-24 C-28,-22 -6,-10 0,10 M50,-24 C28,-22 6,-10 0,10 M-48,8 C-28,10 -8,24 0,48 M48,8 C28,10 8,24 0,48',
      },
      { name: 'Ebb', line: 'M-64,6 C-52,-30 -22,-28 0,0 S52,30 64,-12' },
      { name: 'Mark', line: 'M0,-50 Q8,-8 54,0 Q8,8 0,50 Q-8,8 -54,0 Q-8,-8 0,-50 Z' },
      { name: 'Seal', line: 'M0,-48 L48,0 L0,48 L-48,0 Z', solid: circle(0, 0, 10) },
    ],
  },
];

function glyph(cx: number, cy: number, gl: Glyph): string {
  const line = gl.line
    ? `<path d="${gl.line}" fill="none" stroke="${GLYPH}" stroke-width="${GLYPH_STROKE}" stroke-linecap="butt" stroke-linejoin="miter" stroke-miterlimit="3"/>`
    : '';
  const solid = gl.solid ? `<path d="${gl.solid}" fill="${GLYPH}" stroke="${GLYPH}" stroke-width="2" stroke-linejoin="round"/>` : '';
  return (
    `<g transform="translate(${cx} ${cy}) scale(${GLYPH_SCALE})" data-glyph="${gl.name}">` +
    `<g filter="url(#rune-sheet-halo)" opacity="0.45">${line}${solid}</g>` +
    `<g filter="url(#rune-sheet-glow)">${line}${solid}</g>` +
    '</g>'
  );
}

function tile(cx: number, row: Row, gl: Glyph): string {
  return (
    `<rect x="${cx - TILE_W / 2}" y="${row.top}" width="${TILE_W}" height="${row.height}" rx="17" fill="${TILE_FILL}" stroke="${TILE_EDGE}" stroke-width="1.6"/>` +
    glyph(cx, row.glyphCy, gl) +
    text(cx, row.nameY, gl.name, { size: 33, anchor: 'middle', fill: UI.cream })
  );
}

// The row label: a plaque with notched left corners and a pointed right end.
function tag(cy: number, label: string): string {
  const x0 = 31;
  const x1 = 238;
  const tip = 256;
  const h = 36;
  const n = 9;
  const outline =
    `M${x0 + n},${cy - h} H${x1} L${tip},${cy} L${x1},${cy + h} H${x0 + n} ` +
    `L${x0 + n},${cy + h - n} L${x0},${cy + h - n} V${cy - h + n} L${x0 + n},${cy - h + n} Z`;
  return (
    `<path d="${outline}" fill="${TAG_FILL}" stroke="${UI.frame}" stroke-width="3" stroke-linejoin="round"/>` +
    `<path d="M${tip - 4},${cy - 11} L${tip + 9},${cy} L${tip - 4},${cy + 11} L${tip - 13},${cy} Z" fill="${UI.frame}"/>` +
    text((x0 + x1) / 2 + 8, cy + 13, label, { size: 41, anchor: 'middle', italic: true, fill: UI.cream })
  );
}

// A title rule: a tapering line ending in a four-point star toward the title.
function titleRule(xStar: number, xEnd: number, y: number): string {
  const dir = xEnd > xStar ? 1 : -1;
  return (
    `<path d="M${xStar + dir * 14},${y - 1.6} L${xEnd},${y} L${xStar + dir * 14},${y + 1.6} Z" fill="${UI.frame}"/>` +
    `<path d="M${xStar},${y - 12} Q${xStar + 2},${y - 2} ${xStar + 12},${y} Q${xStar + 2},${y + 2} ${xStar},${y + 12} ` +
    `Q${xStar - 2},${y + 2} ${xStar - 12},${y} Q${xStar - 2},${y - 2} ${xStar},${y - 12} Z" fill="${UI.frame}"/>`
  );
}

function frameDiamond(cx: number, cy: number): string {
  return (
    `<path d="M${cx},${cy - 13} L${cx + 13},${cy} L${cx},${cy + 13} L${cx - 13},${cy} Z" fill="${PAGE}" stroke="${UI.frame}" stroke-width="2.6"/>` +
    `<path d="M${cx},${cy - 5} L${cx + 5},${cy} L${cx},${cy + 5} L${cx - 5},${cy} Z" fill="none" stroke="${UI.frame}" stroke-width="2"/>`
  );
}

// A small knot where two frame edges meet. (sx, sy) point from the corner into the page.
function cornerKnot(x: number, y: number, sx: number, sy: number): string {
  return (
    `<g transform="translate(${x} ${y}) scale(${sx * 1.5} ${sy * 1.5})" fill="none" stroke="${UI.frame}" stroke-width="1.8" stroke-linecap="round">` +
    `<rect x="-6" y="-6" width="30" height="30" fill="${PAGE}" stroke="none"/>` +
    '<path d="M24,0 C12,0 12,10 20,10 C28,10 26,22 14,22 C4,22 0,14 0,4"/>' +
    '<path d="M0,24 C0,12 10,12 10,20 C10,28 22,26 22,14"/>' +
    '</g>'
  );
}

function frame(): string {
  const x0 = 11;
  const y0 = 13;
  const x1 = 1989;
  const y1 = 1111;
  return (
    `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="none" stroke="${UI.frame}" stroke-width="3.2"/>` +
    cornerKnot(x1, y0, -1, 1) + cornerKnot(x0, y1, 1, -1) + cornerKnot(x1, y1, -1, -1) +
    frameDiamond(1000, y0) + frameDiamond(1000, y1)
  );
}

export function runeSheet(): string {
  const tiles = ROWS.map((row) =>
    tag(row.tagCy, row.label) + row.glyphs.map((gl, i) => tile(COLUMN_CX[i], row, gl)).join('')).join('');
  return (
    '<defs>' +
    `<filter id="rune-sheet-halo" ${FILTER_BOX}><feGaussianBlur stdDeviation="11"/></filter>` +
    `<filter id="rune-sheet-glow" ${FILTER_BOX}><feGaussianBlur stdDeviation="3" result="b"/>` +
    '<feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
    '</defs>' +
    `<rect width="${STAGE_W}" height="${STAGE_H}" fill="${PAGE}"/>` +
    frame() +
    logo(27, 10, 0.98, { nav: 'scene-select' }) +
    titleRule(581, 458, 51) + titleRule(1420, 1546, 51) +
    text(1002, 67, 'THE 40 RUNES OF RUNEWRIGHT', {
      size: 44, anchor: 'middle', fill: UI.cream, attrs: 'textLength="756" lengthAdjust="spacing" stroke="#f8e8c6" stroke-width="0.6"',
    }) +
    tiles
  );
}
