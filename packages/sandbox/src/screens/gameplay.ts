// The main game screen: the River Valley scene under the logo, ledger, hotbar and time controls.
import { logo, ledger, hotbar, timeControls } from '@runewright/render';
import { riverValleyScene } from '../scenes/river-valley';

export function gameplay(): string {
  return (
    riverValleyScene() +
    logo(8, 8, 1, { nav: 'scene-select' }) + ledger(1575, 18) + hotbar(1000, 980) + timeControls(20, 1047)
  );
}
