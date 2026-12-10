// Every color and line weight the interface uses is named here.
// The sixteen palette colors and three stroke weights come from the style guide sheet.

export const PALETTE = {
  ink: '#33283d',
  plum: '#5b3f70',
  mauve: '#85579b',
  rose: '#bf609c',
  sunset: '#ee6464',
  apricot: '#f9935b',
  gold: '#f8bf2c',
  paleYellow: '#fde6b6',
  ochre: '#bfa12d',
  meadow: '#8e9e2b',
  olive: '#5f6f24',
  pine: '#1f4027',
  teal: '#1f8f8d',
  cyan: '#30b8cd',
  sky: '#80d1e7',
  lilac: '#c18df1',
} as const;

export type PaletteName = keyof typeof PALETTE;

export const PALETTE_ORDER: PaletteName[] = [
  'ink', 'plum', 'mauve', 'rose', 'sunset', 'apricot', 'gold', 'paleYellow',
  'ochre', 'meadow', 'olive', 'pine', 'teal', 'cyan', 'sky', 'lilac',
];

export const STROKE = { thick: 6, medium: 3, thin: 1.5 } as const;

// Interface chrome.
export const UI = {
  page: '#1f181c',
  panel: '#251c21',
  panelSoft: '#2e2429',
  frame: '#e2a94b',
  frameDim: '#a87a35',
  cream: '#f8e8c6',
  creamDim: '#cdbb98',
  glowTeal: '#5fe6dc',
  glowGold: '#ffd75a',
  ok: '#4fd08a',
  bad: '#ef5b5b',
  barTrack: '#3a3036',
  parchment: '#f1dfb8',
  parchmentDark: '#dcc594',
  inkText: '#3b2a22',
} as const;

// The four energy forms, as the ledger colors them.
export const ENERGY = {
  heat: { label: 'Heat', icon: 'fire', color: PALETTE.apricot, from: '#f26a3c', to: '#f8bf2c' },
  pressure: { label: 'Pressure', icon: 'layers', color: PALETTE.lilac, from: '#b07cf0', to: '#d2a8f8' },
  motion: { label: 'Motion', icon: 'wind', color: PALETTE.sky, from: '#5cc8ee', to: '#8fe0f0' },
  mana: { label: 'Mana', icon: 'mana', color: PALETTE.lilac, from: '#a878f0', to: '#d6a6f6' },
} as const;

export type EnergyName = keyof typeof ENERGY;

// The eight hotbar runes, in slot order.
export const HOTBAR_RUNES = [
  { icon: 'fire', color: '#fb8a3c' },
  { icon: 'wind', color: '#63e6dc' },
  { icon: 'layers', color: '#b78cf4' },
  { icon: 'drop', color: '#4fa9f2' },
  { icon: 'mountain', color: '#e0b469' },
  { icon: 'leaf', color: '#7fc74c' },
  { icon: 'bolt', color: '#f8c22e' },
  { icon: 'star', color: '#c9a2f6' },
] as const;
