// The shared interface chrome: frames, logo, headings, buttons, ledger, hotbar, time controls.
// Positions are in stage units (the stage is 2000 by 1131).
import { UI, ENERGY, HOTBAR_RUNES, STROKE, type EnergyName } from './tokens';
import { text } from './svg';
import { icon, shade } from './icons';

// Filters and gradients every screen may use. main.ts puts this at the top of the stage.
export function defs(): string {
  const energyGradients = (Object.keys(ENERGY) as EnergyName[])
    .map((k) =>
      `<linearGradient id="bar-${k}" x1="0" x2="1" y1="0" y2="0">` +
      `<stop offset="0" stop-color="${ENERGY[k].from}"/><stop offset="1" stop-color="${ENERGY[k].to}"/></linearGradient>`)
    .join('');
  const slotGlows = HOTBAR_RUNES
    .map((r, i) =>
      `<radialGradient id="kit-slot-${i}" cx="0.5" cy="0.5" r="0.62">` +
      `<stop offset="0" stop-color="${r.color}" stop-opacity="0.34"/><stop offset="1" stop-color="${r.color}" stop-opacity="0.05"/></radialGradient>`)
    .join('');
  return (
    '<defs>' +
    '<filter id="glow" x="-50%" y="-50%" width="200%" height="200%">' +
    '<feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
    '<filter id="glow-wide" x="-50%" y="-50%" width="200%" height="200%">' +
    '<feGaussianBlur stdDeviation="9" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
    '<filter id="blur-soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14"/></filter>' +
    '<filter id="grey"><feColorMatrix type="saturate" values="0.12"/></filter>' +
    energyGradients +
    slotGlows +
    '</defs>'
  );
}

export interface PanelOpts {
  fill?: string;
  opacity?: number;
  radius?: number;
  inner?: boolean;
  stroke?: string;
}

// A dark panel with the thin double gold frame.
export function panel(x: number, y: number, w: number, h: number, o: PanelOpts = {}): string {
  const r = o.radius ?? 12;
  const stroke = o.stroke ?? UI.frame;
  let s =
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${o.fill ?? UI.panel}" ` +
    `fill-opacity="${o.opacity ?? 0.94}" stroke="${stroke}" stroke-width="2.2"/>`;
  if (o.inner !== false) {
    s +=
      `<rect x="${x + 6}" y="${y + 6}" width="${w - 12}" height="${h - 12}" rx="${Math.max(2, r - 4)}" ` +
      `fill="none" stroke="${stroke}" stroke-width="1" opacity="0.5"/>`;
  }
  return s;
}

// A small gold diamond ornament.
export function diamond(cx: number, cy: number, r = 8, color: string = UI.frame): string {
  return (
    `<path d="M${cx},${cy - r} L${cx + r},${cy} L${cx},${cy + r} L${cx - r},${cy} Z" fill="${UI.panel}" stroke="${color}" stroke-width="2"/>` +
    `<path d="M${cx},${cy - r / 2.4} L${cx + r / 2.4},${cy} L${cx},${cy + r / 2.4} L${cx - r / 2.4},${cy} Z" fill="${color}"/>`
  );
}

// The eight-point compass star from the logo.
export function compassStar(cx: number, cy: number, r: number, color: string = UI.frame): string {
  const long = `M0,${-r} L${r * 0.16},${-r * 0.16} L${r},0 L${r * 0.16},${r * 0.16} L0,${r} L${-r * 0.16},${r * 0.16} L${-r},0 L${-r * 0.16},${-r * 0.16} Z`;
  const k = r * 0.6;
  const short = `M0,${-k} L${k * 0.2},${-k * 0.2} L${k},0 L${k * 0.2},${k * 0.2} L0,${k} L${-k * 0.2},${k * 0.2} L${-k},0 L${-k * 0.2},${-k * 0.2} Z`;
  return (
    `<g transform="translate(${cx} ${cy})">` +
    `<path d="${short}" transform="rotate(45)" fill="none" stroke="${color}" stroke-width="1.6"/>` +
    `<path d="${long}" fill="${UI.panel}" stroke="${color}" stroke-width="1.8" stroke-linejoin="round"/>` +
    `<circle r="${r * 0.14}" fill="${color}"/>` +
    '</g>'
  );
}

// A box outline with its four corners cut off diagonally by c.
function chamfered(w: number, h: number, c: number): string {
  return `M${c},0 H${w - c} L${w},${c} V${h - c} L${w - c},${h} H${c} L0,${h - c} V${c} Z`;
}

// The same mark drawn in all four corners of a w by h box; `mark` is the top-left one.
function corners(w: number, h: number, mark: string): string {
  return (
    mark +
    `<g transform="translate(${w} 0) scale(-1 1)">${mark}</g>` +
    `<g transform="translate(0 ${h}) scale(1 -1)">${mark}</g>` +
    `<g transform="translate(${w} ${h}) scale(-1 -1)">${mark}</g>`
  );
}

const LOGO_FILL = '#3a2a15';
const LOGO_GOLD = '#f6d77c';
const LOGO_INK = '#fbe7a8';

// The logo's tall compass star: hollow long points, barbed diagonals, a center dot.
function logoStar(cx: number, cy: number): string {
  const points = (rv: number, rh: number, waist: number) =>
    `M0,${-rv} L${waist},${-waist} L${rh},0 L${waist},${waist} L0,${rv} L${-waist},${waist} L${-rh},0 L${-waist},${-waist} Z`;
  const barb = 'M0,-7 V-17.5 M-3.4,-12.6 L0,-16.6 L3.4,-12.6';
  return (
    `<g transform="translate(${cx} ${cy})">` +
    [45, 135, 225, 315]
      .map((a) => `<path d="${barb}" transform="rotate(${a})" fill="none" stroke="${LOGO_GOLD}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>`)
      .join('') +
    `<path d="${points(35, 29, 5.4)}" fill="${LOGO_GOLD}" stroke="${LOGO_FILL}" stroke-width="1.2" stroke-linejoin="round"/>` +
    `<path d="${points(21, 17, 1.9)}" fill="${LOGO_FILL}"/>` +
    `<circle r="2.6" fill="${LOGO_GOLD}"/>` +
    '</g>'
  );
}

// A thin rule from x1 to x2 with a small diamond on it at dx.
function flourish(x1: number, x2: number, y: number, dx: number): string {
  return (
    `<path d="M${x1},${y} H${x2}" stroke="${UI.frame}" stroke-width="1.2" opacity="0.85"/>` +
    `<path d="M${dx - 5},${y} L${dx},${y - 2.6} L${dx + 5},${y} L${dx},${y + 2.6} Z" fill="${LOGO_FILL}" stroke="${UI.frame}" stroke-width="1.1"/>`
  );
}

// The "Runewright" badge. (x, y) is its top-left; at scale 1 it is 284 by 62.
export function logo(x: number, y: number, scale = 1, o: { nav?: string } = {}): string {
  const nav = o.nav ? ` data-nav="${o.nav}"` : '';
  const notch = `<path d="M3.5,17 V12.5 L12.5,3.5 H17" fill="none" stroke="${UI.frame}" stroke-width="1.4" transform="translate(3 3)"/>`;
  return (
    `<g transform="translate(${x} ${y}) scale(${scale})"${nav}>` +
    `<path d="${chamfered(284, 62, 10)}" fill="${LOGO_FILL}" fill-opacity="0.96" stroke="${UI.frame}" stroke-width="2.4" stroke-linejoin="round"/>` +
    corners(284, 62, notch) +
    flourish(80, 262, 8.5, 154) +
    flourish(80, 262, 54, 158) +
    logoStar(41, 31) +
    text(74, 43, 'Runewright', { size: 37, fill: LOGO_INK }) +
    '</g>'
  );
}

// A heading with a small arrow rule on each side, centered on cx. y is the baseline.
export function heading(cx: number, y: number, label: string, o: { size?: number; rule?: number; fill?: string; spacing?: number } = {}): string {
  const size = o.size ?? 22;
  const rule = o.rule ?? 44;
  const half = (label.length * size * 0.62 + (o.spacing ?? 1) * label.length) / 2 + 16;
  const my = y - size * 0.33;
  const arrow = (x: number, dir: number) =>
    `<path d="M${x},${my} H${x + dir * rule}" stroke="${UI.frame}" stroke-width="1.6"/>` +
    `<path d="M${x + dir * 2},${my} l${dir * 9},-3.5 l${-dir * 2},3.5 l${dir * 2},3.5 Z" fill="${UI.frame}"/>` +
    `<circle cx="${x + dir * rule}" cy="${my}" r="2" fill="${UI.frame}"/>`;
  return (
    arrow(cx - half, -1) + arrow(cx + half, 1) +
    text(cx, y, label, { size, anchor: 'middle', fill: o.fill ?? UI.cream, spacing: o.spacing ?? 1 })
  );
}

export interface ButtonOpts {
  variant?: 'default' | 'primary' | 'selected' | 'disabled' | 'teal';
  size?: number;
  nav?: string;
  icon?: string;
  radius?: number;
}

// A framed button with a centered label.
export function button(x: number, y: number, w: number, h: number, label: string, o: ButtonOpts = {}): string {
  const v = o.variant ?? 'default';
  const fill = v === 'primary' ? '#2f6b45' : v === 'teal' ? '#1d5f63' : v === 'selected' ? '#4a3a22' : UI.panelSoft;
  const stroke = v === 'primary' ? '#7fe0a0' : v === 'teal' ? UI.glowTeal : v === 'disabled' ? '#6b5f58' : UI.frame;
  const ink = v === 'disabled' ? '#8a7d72' : UI.cream;
  const size = o.size ?? Math.round(h * 0.42);
  const nav = o.nav ? ` data-nav="${o.nav}"` : '';
  const iconW = o.icon ? size * 1.5 : 0;
  return (
    `<g${nav}${v === 'disabled' ? ' opacity="0.75"' : ''}>` +
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.radius ?? 10}" fill="${fill}" stroke="${stroke}" stroke-width="2.2"` +
    (v === 'primary' || v === 'teal' ? ' filter="url(#glow)"' : '') + '/>' +
    `<rect x="${x + 5}" y="${y + 5}" width="${w - 10}" height="${h - 10}" rx="${Math.max(2, (o.radius ?? 10) - 4)}" fill="none" stroke="${stroke}" stroke-width="1" opacity="0.5"/>` +
    (o.icon ? icon(o.icon, x + w / 2 - (label.length * size * 0.3) - iconW / 2 + 4, y + h / 2, size * 1.15, stroke) : '') +
    text(x + w / 2 + iconW / 2, y + h / 2 + size * 0.35, label, { size, anchor: 'middle', fill: ink, spacing: 0.5 }) +
    '</g>'
  );
}

// A horizontal value bar. value is 0 to 1; null draws an empty, greyed bar.
export function bar(x: number, y: number, w: number, h: number, value: number | null, gradientId: string): string {
  const fillW = value === null ? 0 : Math.max(h, w * value);
  return (
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${UI.barTrack}" stroke="#5d5058" stroke-width="1.2"/>` +
    (value === null ? '' : `<rect x="${x}" y="${y}" width="${fillW}" height="${h}" rx="${h / 2}" fill="url(#${gradientId})"/>`)
  );
}

export type LedgerValues = Record<EnergyName, number> | null;

export const MOCK_LEDGER: Record<EnergyName, number> = { heat: 28, pressure: 14, motion: 36, mana: 22 };

// The energy ledger panel. (x, y) is its top-left; it is 416 by 238.
// values in whole percent; null draws the greyed "no reading" state.
export function ledger(x: number, y: number, values: LedgerValues = MOCK_LEDGER): string {
  const off = values === null;
  const names = Object.keys(ENERGY) as EnergyName[];
  let rows = '';
  names.forEach((k, i) => {
    const e = ENERGY[k];
    const cy = 60 + i * 35.5;
    const color = off ? '#8d8078' : e.color;
    rows +=
      icon(e.icon, 36, cy, 32, color, { stroke: 1.8, glow: !off }) +
      text(66, cy + 6, e.label, { size: 18, fill: off ? UI.creamDim : UI.cream }) +
      bar(140, cy - 7, 208, 14, off ? null : values[k] / 100, `bar-${k}`) +
      text(400, cy + 7, off ? '—%' : `${values[k]}%`, { size: 20, anchor: 'end', fill: off ? UI.creamDim : UI.cream });
  });
  const total = off ? '—' : String(names.reduce((sum, k) => sum + values[k], 0));
  const okColor = off ? '#8d8078' : UI.ok;
  return (
    `<g transform="translate(${x} ${y})" data-part="ledger">` +
    panel(0, 0, 416, 238) +
    heading(208, 31, 'ENERGY LEDGER', { size: 21, rule: 34 }) +
    rows +
    `<path d="M44,192 H372" stroke="${UI.frame}" stroke-width="1" opacity="0.6"/>` +
    `<circle cx="88" cy="214" r="12" fill="none" stroke="${okColor}" stroke-width="2"/>` +
    (off ? '' : icon('check', 88, 214, 14, okColor, { stroke: 2.4 })) +
    text(114, 220, 'TOTAL CONSTANT', { size: 16.5, fill: off ? UI.creamDim : UI.cream, spacing: 0.4 }) +
    (off ? '' : icon('check', 288, 213, 14, UI.cream, { stroke: 2 })) +
    text(310, 220, `(${total}%)`, { size: 18, fill: off ? UI.creamDim : UI.cream }) +
    '</g>'
  );
}

const HOTBAR_FILL = '#2f291b';
const SLOT_FILL = '#2a2418';
const SLOT_FRAME = '#e9b550';

// The eight-slot hotbar. cx is its horizontal center, y its top; it is 816 by 124.
export function hotbar(cx: number, y: number, selected = 2): string {
  const w = 816;
  const h = 124;
  const x = cx - w / 2;
  let slots = '';
  HOTBAR_RUNES.forEach((r, i) => {
    const sx = 66 + i * 97.6;
    const on = i + 1 === selected;
    const size = on ? 88 : 78;
    const left = sx - size / 2;
    const top = 54 - size / 2;
    const box = `x="${left}" y="${top}" width="${size}" height="${size}" rx="13"`;
    const pale = shade(r.color, 0.72);
    // Short serifs where the selected frame's corners begin.
    const ticks = [top + 13, top + size - 13]
      .map((ty) => `M${left - 6},${ty} H${left + 2} M${left + size - 2},${ty} H${left + size + 6}`)
      .join(' ');
    slots +=
      `<g data-slot="${i + 1}">` +
      (on
        ? `<rect ${box} fill="${shade(r.color, -0.62, 0, 1.5)}"/>`
        : `<rect ${box} fill="${SLOT_FILL}"/><rect ${box} fill="url(#kit-slot-${i})"/>`) +
      (on
        ? `<rect ${box} fill="none" stroke="${r.color}" stroke-width="6" filter="url(#glow)"/>` +
          `<rect ${box} fill="none" stroke="${pale}" stroke-width="3.4"/>` +
          `<path d="${ticks}" stroke="${pale}" stroke-width="1.6" opacity="0.8"/>`
        : `<rect ${box} fill="none" stroke="${SLOT_FRAME}" stroke-width="1.8"/>`) +
      icon(r.icon, sx, 54, 50, on ? pale : r.color, { stroke: STROKE.medium, glow: true }) +
      text(sx, 115, String(i + 1), { size: 21, anchor: 'middle' }) +
      '</g>';
  });
  const bracket =
    `<path d="M-4,24 V7 L7,-4 H24" fill="none" stroke="${UI.frame}" stroke-width="1.5" stroke-linejoin="round"/>` +
    `<path d="M4,13 L13,4" stroke="${UI.frame}" stroke-width="1.2" opacity="0.7"/>`;
  const swash = (dir: number) =>
    `<path d="M${w / 2 + dir * 19},-1 C${w / 2 + dir * 28},-9 ${w / 2 + dir * 38},-6 ${w / 2 + dir * 48},0" fill="none" stroke="${UI.frame}" stroke-width="1.5" stroke-linecap="round"/>`;
  return (
    `<g transform="translate(${x} ${y})" data-part="hotbar">` +
    `<path d="${chamfered(w, h, 15)}" fill="${HOTBAR_FILL}" fill-opacity="0.96" stroke="${UI.frame}" stroke-width="3" stroke-linejoin="round"/>` +
    corners(w, h, bracket) +
    swash(-1) + swash(1) +
    diamond(w / 2, -2, 15) +
    `<path d="M${w / 2},-10.5 L${w / 2 + 8.5},-2 L${w / 2},6.5 L${w / 2 - 8.5},-2 Z" fill="${UI.glowGold}"/>` +
    diamond(w / 2, h, 5) +
    slots +
    '</g>'
  );
}

// Pause, play, fast, faster and the speed readout. (x, y) is the top-left; it is 332 by 52.
export function timeControls(x: number, y: number, speed = '×1.0'): string {
  const c = UI.cream;
  return (
    `<g transform="translate(${x} ${y})" data-part="time-controls">` +
    `<rect width="332" height="52" rx="16" fill="${UI.panel}" fill-opacity="0.94" stroke="${UI.frame}" stroke-width="2.2"/>` +
    `<path d="M31,15 V37 M45,15 V37" stroke="${c}" stroke-width="6"/>` +
    `<path d="M82,14 L102,26 L82,38 Z" fill="${c}"/>` +
    `<path d="M127,15 L143,26 L127,37 Z M144,15 L160,26 L144,37 Z" fill="${c}"/>` +
    `<path d="M178,15 L194,26 L178,37 Z M195,15 L211,26 L195,37 Z" fill="${c}"/>` +
    `<path d="M236,10 V42" stroke="${UI.frameDim}" stroke-width="1.5"/>` +
    text(258, 35, speed, { size: 26 }) +
    '</g>'
  );
}
