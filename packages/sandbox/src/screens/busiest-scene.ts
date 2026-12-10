// The Busiest Scene: the stress-test view. A crowded valley with a frame-rate readout
// above the energy ledger. Every number shown is a placeholder from the design.
import {
  STAGE_W, STAGE_H, UI, rng, text, panel, diamond, compassStar, ledger, hotbar, timeControls,
} from '@runewright/render';
import { busiestSceneWorld } from './busiest-scene-world';

const SIDE_X = 1598;
const SIDE_W = 387;
const LEDGER_SCALE = SIDE_W / 416;

function titleBadge(): string {
  const rule = `<path d="M90,62 H374" stroke="${UI.frame}" stroke-width="1.2" opacity="0.8"/>`;
  const pips = [170, 292].map((x) => `<path d="M${x - 4},62 l4,-2.4 l4,2.4 l-4,2.4 Z" fill="${UI.frame}"/>`).join('');
  return (
    '<g data-nav="scene-select">' +
    panel(8, 8, 394, 62, { radius: 14 }) +
    `<path d="M210,5 l5,3 l-5,3 l-5,-3 Z" fill="${UI.frame}"/>` +
    compassStar(48, 39, 24) +
    text(88, 51, 'The Busiest Scene', { size: 37, fill: UI.cream }) +
    rule + pips +
    '</g>'
  );
}

// The frame-rate readout: a steady green trace and the scene's load.
function fpsPanel(): string {
  const r = rng(60);
  const x0 = 1730;
  const x1 = 1970;
  const steps = 60;
  let trace = '';
  let y = 47;
  for (let i = 0; i <= steps; i++) {
    y = Math.max(40, Math.min(53, y + (r() - 0.5) * 7 + (47 - y) * 0.25));
    trace += `${i ? 'L' : 'M'}${(x0 + ((x1 - x0) * i) / steps).toFixed(1)},${y.toFixed(1)} `;
  }
  const mid = SIDE_X + SIDE_W / 2;
  return (
    '<g data-part="fps">' +
    panel(SIDE_X, 13, SIDE_W, 106) +
    diamond(mid, 13, 5) + diamond(mid, 119, 5) +
    text(1622, 56, '60 fps', { size: 31 }) +
    `<rect x="1724" y="27" width="250" height="40" rx="3" fill="#1c1519" stroke="${UI.frameDim}" stroke-width="1.2"/>` +
    `<path d="M1726,37 H1972 M1726,57 H1972" stroke="${UI.frameDim}" stroke-width="0.8" opacity="0.5"/>` +
    `<path d="${trace}" fill="none" stroke="${UI.ok}" stroke-width="2.2" stroke-linejoin="round" filter="url(#glow)"/>` +
    `<path d="M1612,73 H1972" stroke="${UI.frame}" stroke-width="1" opacity="0.7"/>` +
    `<path d="M${mid - 5},73 l5,-2.5 l5,2.5 l-5,2.5 Z" fill="${UI.frame}"/>` +
    text(mid + 3, 102, '200 spells · 5,000 living things', { size: 23, anchor: 'middle' }) +
    '</g>'
  );
}

export function busiestScene(): string {
  return (
    `<rect width="${STAGE_W}" height="${STAGE_H}" fill="${UI.page}"/>` +
    busiestSceneWorld() +
    titleBadge() +
    fpsPanel() +
    `<g transform="translate(${SIDE_X} 128) scale(${LEDGER_SCALE})">${ledger(0, 0)}</g>` +
    hotbar(1000, 980) +
    timeControls(20, 1047)
  );
}
