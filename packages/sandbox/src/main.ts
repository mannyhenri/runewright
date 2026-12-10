import { STAGE_W, STAGE_H, FONT, defs } from '@runewright/render';
import { SCREENS } from './screens/manifest';
import { RENDERERS } from './screens/registry';

const app = document.getElementById('app')!;

(window as any).__screens = SCREENS.filter((s) => RENDERERS[s.id]).map((s) => s.id);

function currentId(): string {
  const id = location.hash.replace(/^#\/?/, '');
  return RENDERERS[id] ? id : 'scene-select';
}

function show(): void {
  const id = currentId();
  const spec = SCREENS.find((s) => s.id === id)!;
  document.title = `Runewright · ${spec.title}`;
  app.innerHTML =
    `<svg id="stage" data-screen="${id}" xmlns="http://www.w3.org/2000/svg" ` +
    `viewBox="0 0 ${STAGE_W} ${STAGE_H}" preserveAspectRatio="xMidYMid meet" ` +
    `font-family="${FONT}">${defs()}${RENDERERS[id]()}</svg>`;
}

// Any element with data-nav="<screen-id>" navigates there.
app.addEventListener('click', (e) => {
  const target = (e.target as Element).closest('[data-nav]');
  if (target) location.hash = `#/${target.getAttribute('data-nav')}`;
});

// Escape returns to the scene select; the arrow keys step through every screen.
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') location.hash = '#/scene-select';
  if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
  const ids = SCREENS.map((s) => s.id);
  const step = e.key === 'ArrowRight' ? 1 : ids.length - 1;
  location.hash = `#/${ids[(ids.indexOf(currentId()) + step) % ids.length]}`;
});

window.addEventListener('hashchange', show);
show();
