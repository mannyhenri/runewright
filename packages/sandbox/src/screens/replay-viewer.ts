// The replay viewer: the Storm Coast replay on the left, the checkpoint hash table on the right,
// and the timeline with its transport controls along the bottom.
import {
  UI, HOTBAR_RUNES, STAGE_W, STAGE_H, text, icon, panel, compassStar, type TextOpts,
} from '@runewright/render';
import { stormCoastScene } from '../scenes/replay-viewer-storm-coast';

// Placeholder checkpoints from the design, until the replay package produces real ones.
const CHECKPOINTS: Array<{ tick: string; hash: string }> = [
  { tick: 'Tick 0', hash: '0x7F3D2A4C9E118B27' },
  { tick: 'Tick 3,000', hash: '0x9A6E7D01B33458FE' },
  { tick: 'Tick 6,000', hash: '0xD2F0B2874C1E9A73' },
  { tick: 'Tick 9,000', hash: '0x58C4E09D7A02F311' },
  { tick: 'Tick 12,000', hash: '0xA8F1C64E9B7D2206' },
  { tick: 'Tick 15,000', hash: '0x0C3E91BA6D4F8E77' },
  { tick: 'Tick 18,000', hash: '0xE7180D9C4AA530DF' },
  { tick: 'Tick 21,000', hash: '0x5B6A7F0E389CD124' },
  { tick: 'Tick 24,000', hash: '0xF907C5B21E66A4C8' },
  { tick: 'Tick 27,000', hash: '0x3D8F21E0B1729C6A' },
  { tick: 'Tick 30,000', hash: '0x91E4B0C7325D8F19' },
  { tick: 'Tick 33,000', hash: '0xC4A6D8F09E207B5E' },
  { tick: 'Tick 36,000', hash: '0x206FBE4D9A731C0E' },
  { tick: 'Tick 39,000', hash: '0x7A1D3C8E5F6B90A1' },
  { tick: 'Tick 42,000', hash: '0xE09B6A2C4F8D17E3' },
];

const MATCH_GREEN = '#58d27c';

// Timeline labels and where the design puts each one along the track.
const TIMELINE_Y = 968;
const TIMELINE_LABELS: Array<{ label: string; x: number; tickX: number }> = [
  { label: 'Tick 0', x: 85, tickX: 82 },
  { label: 'Tick 6,000', x: 323, tickX: 325 },
  { label: 'Tick 12,000', x: 565, tickX: 562 },
  { label: 'Tick 18,000', x: 806, tickX: 803 },
  { label: 'Tick 24,000', x: 1052, tickX: 1052 },
  { label: 'Tick 30,000', x: 1318, tickX: 1322 },
  { label: 'Tick 36,000', x: 1587, tickX: 1605 },
  { label: 'Tick 42,000', x: 1898, tickX: 1903 },
];
const RUNE_MARKER_XS = [183, 398, 590, 803, 1052, 1259, 1468, 1703];
const PLAYHEAD_X = 1178;

// The design's serif is narrower than the system one: draw text squeezed to 88% width.
const NARROW = 0.88;
function narrow(x: number, y: number, s: string, o: TextOpts = {}): string {
  return text(Math.round((x / NARROW) * 10) / 10, y, s, { ...o, attrs: `transform="scale(${NARROW} 1)"` });
}

// The design's large panels: one bright gold border with cut corners, each corner carrying a
// small lozenge. The kit panel has rounded corners and a double line, so these are drawn here.
const FRAME_GOLD = '#ecb65a';
const CORNER_CUT = 13;
function cornerLozenge(cx: number, cy: number, deg: number): string {
  return (
    `<g transform="translate(${cx} ${cy}) rotate(${deg})">` +
    `<path d="M-10,0 Q-3,-4 0,-6 Q3,-4 10,0 Q3,4 0,6 Q-3,4 -10,0 Z" fill="${UI.panel}" stroke="${FRAME_GOLD}" stroke-width="2.6" stroke-linejoin="round"/>` +
    `<circle r="1.6" fill="${FRAME_GOLD}"/>` +
    '</g>'
  );
}
function framedPanel(x: number, y: number, w: number, h: number): string {
  const c = CORNER_CUT;
  const x1 = x + w;
  const y1 = y + h;
  const inset = 15;
  return (
    `<path d="M${x + c},${y} H${x1 - c} L${x1},${y + c} V${y1 - c} L${x1 - c},${y1} H${x + c} L${x},${y1 - c} V${y + c} Z" ` +
    `fill="${UI.panel}" stroke="${FRAME_GOLD}" stroke-width="3.6" stroke-linejoin="round"/>` +
    cornerLozenge(x + inset, y + inset, 45) + cornerLozenge(x1 - inset, y + inset, -45) +
    cornerLozenge(x1 - inset, y1 - inset, 45) + cornerLozenge(x + inset, y1 - inset, -45)
  );
}

// The rule under the panel title: a line tapering to both ends with three linked diamonds.
function titleRule(cx: number, y: number, half: number): string {
  const lozenge = (dx: number, rx: number, ry: number) =>
    `<path d="M${cx + dx - rx},${y} L${cx + dx},${y - ry} L${cx + dx + rx},${y} L${cx + dx},${y + ry} Z" fill="${UI.panel}" stroke="${FRAME_GOLD}" stroke-width="2.6" stroke-linejoin="round"/>`;
  return (
    `<path d="M${cx - half},${y} L${cx - 26},${y - 2.2} V${y + 2.2} Z M${cx + half},${y} L${cx + 26},${y - 2.2} V${y + 2.2} Z" fill="${FRAME_GOLD}"/>` +
    lozenge(-16, 10, 5) + lozenge(16, 10, 5) + lozenge(0, 11, 11)
  );
}

function checkCircle(cx: number, cy: number, r: number, color: string): string {
  return (
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="2.4"/>` +
    icon('check', cx, cy, r * 1.15, color, { stroke: 2.6 })
  );
}

function header(): string {
  return (
    '<g data-nav="scene-select">' +
    panel(10, 12, 550, 58, { radius: 14 }) +
    compassStar(48, 41, 22) +
    narrow(85, 52, 'Runewright', { size: 35 }) +
    '</g>' +
    `<path d="M275,26 V56" stroke="${UI.frame}" stroke-width="1.6"/>` +
    text(308, 51, 'REPLAY VIEWER', { size: 27, spacing: 1 })
  );
}

function replayButton(): string {
  return (
    panel(893, 16, 191, 51, { radius: 12 }) +
    `<circle cx="931" cy="41" r="15" fill="${UI.frame}"/>` +
    `<path d="M926,33 L940,41 L926,49 Z" fill="${UI.panel}"/>` +
    text(960, 51, 'REPLAY', { size: 27, spacing: 1 })
  );
}

function hashPanel(): string {
  const x = 1458;
  const rowStep = 42;
  let rows = '';
  CHECKPOINTS.forEach((c, i) => {
    const y = 178 + i * rowStep - i * 0.1;
    rows +=
      narrow(1488, y, c.tick, { size: 24 }) +
      narrow(1636, y, c.hash, { size: 22.5 }) +
      checkCircle(1888, y - 8, 13, MATCH_GREEN) +
      narrow(1915, y, 'match', { size: 24, fill: MATCH_GREEN }) +
      (i < CHECKPOINTS.length - 1 ? `<path d="M1484,${y + 14} H1972" stroke="${UI.frame}" stroke-width="0.8" opacity="0.28"/>` : '');
  });
  return (
    framedPanel(x + 0.5, 12.2, 534, 853.3) +
    narrow(1727, 56, 'Storm Coast · Seed 9031 · 37 spells', { size: 30, anchor: 'middle' }) +
    titleRule(1727, 81, 244) +
    narrow(1486, 128, 'Checkpoint (Tick)', { size: 21 }) +
    narrow(1670, 128, 'State Hash (64-bit)', { size: 21 }) +
    `<path d="M1484,145 H1972" stroke="${UI.frame}" stroke-width="1.2" opacity="0.6"/>` +
    rows +
    `<rect x="1476" y="793" width="504" height="57" rx="10" fill="#3f8a3a" stroke="#8fe07a" stroke-width="2.2"/>` +
    `<rect x="1481" y="798" width="494" height="47" rx="7" fill="none" stroke="#8fe07a" stroke-width="1" opacity="0.5"/>` +
    checkCircle(1520, 821, 18, '#ffffff') +
    narrow(1557, 831, 'Replay identical — all hashes match', { size: 28, fill: '#ffffff' })
  );
}

// A rune marker pinned to the timeline at x.
function runeMarker(x: number, rune: { icon: string; color: string }): string {
  const cy = 917;
  const half = 30;
  return (
    `<path d="M${x - 9},${cy + half - 2} L${x},${TIMELINE_Y - 8} L${x + 9},${cy + half - 2} Z" fill="${rune.color}"/>` +
    `<circle cx="${x}" cy="${TIMELINE_Y}" r="4.5" fill="${rune.color}"/>` +
    `<rect x="${x - half}" y="${cy - half + 4}" width="${half * 2}" height="${half * 2 - 10}" rx="11" fill="${UI.panel}"/>` +
    `<rect x="${x - half}" y="${cy - half + 4}" width="${half * 2}" height="${half * 2 - 10}" rx="11" fill="${rune.color}" fill-opacity="0.32" stroke="${rune.color}" stroke-width="2.4"/>` +
    icon(rune.icon, x, cy, 38, rune.color, { stroke: 2.8, glow: true })
  );
}

function timeline(): string {
  const gold = '#e8c46a';
  const x0 = TIMELINE_LABELS[0].tickX;
  const x1 = TIMELINE_LABELS[TIMELINE_LABELS.length - 1].tickX;
  let ticks = '';
  let labels = '';
  TIMELINE_LABELS.forEach((t, i) => {
    ticks += `M${t.tickX},${TIMELINE_Y - 12} V${TIMELINE_Y + 12} `;
    const next = TIMELINE_LABELS[i + 1];
    if (next) {
      for (let k = 1; k < 4; k++) ticks += `M${t.tickX + ((next.tickX - t.tickX) * k) / 4},${TIMELINE_Y - 7} V${TIMELINE_Y + 7} `;
    }
    labels += narrow(t.x, 1008, t.label, { size: 26, anchor: 'middle' });
  });
  return (
    `<path d="M${x0},${TIMELINE_Y} H${x1}" stroke="${gold}" stroke-width="3"/>` +
    `<path d="M${x0},${TIMELINE_Y} H${PLAYHEAD_X}" stroke="${UI.glowGold}" stroke-width="4" opacity="0.6" filter="url(#glow)"/>` +
    `<path d="${ticks}" stroke="${gold}" stroke-width="2.2"/>` +
    RUNE_MARKER_XS.map((x, i) => runeMarker(x, HOTBAR_RUNES[i])).join('') +
    `<circle cx="${PLAYHEAD_X}" cy="${TIMELINE_Y}" r="15" fill="${UI.glowGold}" stroke="#fff3c0" stroke-width="2.5" filter="url(#glow-wide)"/>` +
    labels
  );
}

type Tone = 'plain' | 'selected' | 'teal';

function frame(x: number, y: number, w: number, h: number, tone: Tone): string {
  const stroke = tone === 'teal' ? UI.glowTeal : tone === 'selected' ? UI.glowGold : UI.frame;
  const fill = tone === 'teal' ? '#1d5f63' : tone === 'selected' ? '#3a2d1c' : UI.panelSoft;
  return (
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${fill}" stroke="${stroke}" stroke-width="${tone === 'plain' ? 2 : 3}"` +
    (tone === 'plain' ? '' : ' filter="url(#glow)"') + '/>'
  );
}

// A right-pointing triangle centered on (cx, cy); dir -1 points it left.
function triangle(cx: number, cy: number, size: number, dir = 1): string {
  return `M${cx - dir * size * 0.45},${cy - size * 0.55} L${cx + dir * size * 0.5},${cy} L${cx - dir * size * 0.45},${cy + size * 0.55} Z`;
}

function transport(): string {
  const cy = 1064;
  const glyph = (d: string) => `<path d="${d}" fill="${UI.cream}"/>`;
  return (
    frame(403, 1040, 100, 48, 'plain') + glyph(triangle(444, cy, 20, -1) + triangle(462, cy, 20, -1)) +
    frame(529, 1040, 100, 48, 'plain') + glyph(triangle(578, cy, 20, -1)) +
    frame(652, 1036, 109, 56, 'selected') + glyph(triangle(708, cy, 28)) +
    frame(786, 1040, 101, 48, 'plain') + glyph(triangle(838, cy, 20)) +
    frame(913, 1040, 101, 48, 'plain') + glyph(triangle(955, cy, 20) + triangle(973, cy, 20)) +
    `<path d="M1067,1040 V1088" stroke="${UI.frame}" stroke-width="1.8"/>` +
    frame(1122, 1040, 119, 48, 'teal') + text(1182, 1074, '1×', { size: 29, anchor: 'middle' }) +
    frame(1266, 1040, 119, 48, 'plain') + text(1326, 1074, '4×', { size: 29, anchor: 'middle' }) +
    frame(1411, 1040, 124, 48, 'plain') + text(1473, 1074, '16×', { size: 29, anchor: 'middle' })
  );
}

export function replayViewer(): string {
  return (
    `<rect width="${STAGE_W}" height="${STAGE_H}" fill="${UI.page}"/>` +
    stormCoastScene() +
    header() + replayButton() + hashPanel() +
    framedPanel(11, 877.3, 1977.5, 237.2) +
    `<path d="M1000,859 L1018,877 L1000,895 L982,877 Z" fill="${UI.panel}" stroke="${FRAME_GOLD}" stroke-width="3"/>` +
    `<path d="M1000,868 L1009,877 L1000,886 L991,877 Z" fill="${FRAME_GOLD}"/>` +
    timeline() + transport()
  );
}
