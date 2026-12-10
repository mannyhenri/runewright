// Drawing package. Floating point is allowed here; nothing in this package changes
// simulation state. For now it holds the interface kit used by the screen shell.
export const PACKAGE = '@runewright/render';
export const STAGE_W = 2000;
export const STAGE_H = 1131;
export const FONT =
  "'Iowan Old Style', 'Palatino Linotype', Palatino, 'Book Antiqua', 'URW Palladio L', Georgia, serif";

export * from './ui/tokens';
export * from './ui/svg';
export * from './ui/icons';
export * from './ui/chrome';
export * from './ui/scene';
