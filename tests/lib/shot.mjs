// Screenshots one screen (or all) from the running dev server and prints how close it is to
// its design. Usage: npm run shot -- <screen-id> [more ids]
// Writes test-results/screens/<id>.png and <id>.design.png (the design at stage size).
import { chromium } from '@playwright/test';
import { PNG } from 'pngjs';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SCREENS } from '../../packages/sandbox/src/screens/manifest.ts';
import { similarity } from './similarity.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const OUT = join(ROOT, 'test-results', 'screens');
const W = 2000;
const H = 1131;

function crop(png, x0, y0, x1, y1) {
  const out = new PNG({ width: x1 - x0, height: y1 - y0 });
  PNG.bitblt(png, out, x0, y0, x1 - x0, y1 - y0, 0, 0);
  return PNG.sync.write(out);
}

const ids = process.argv.slice(2);
const specs = ids.length ? SCREENS.filter((s) => ids.includes(s.id)) : SCREENS;
if (!specs.length) {
  console.error(`unknown screen. Known: ${SCREENS.map((s) => s.id).join(', ')}`);
  process.exit(1);
}

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

for (const spec of specs) {
  errors.length = 0;
  await page.goto(`http://localhost:5317/#/${spec.id}`);
  await page.reload();
  const stage = page.locator(`#stage[data-screen="${spec.id}"]`);
  try {
    await stage.waitFor({ timeout: 5000 });
  } catch {
    console.log(`${spec.id}: NOT RENDERED ${errors.join(' | ')}`);
    continue;
  }
  const shot = await stage.screenshot({ animations: 'disabled' });
  writeFileSync(join(OUT, `${spec.id}.png`), shot);

  // The design, resized to the stage, so the two can be viewed at the same scale.
  const design = readFileSync(join(ROOT, 'designs', spec.design));
  const resized = await page.evaluate(async ({ b64, W, H }) => {
    const img = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
    const c = new OffscreenCanvas(W, H);
    c.getContext('2d').drawImage(img, 0, 0, W, H);
    const blob = await c.convertToBlob({ type: 'image/png' });
    // Chunked: spreading a multi-megabyte array into fromCharCode overflows the stack.
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }, { b64: design.toString('base64'), W, H }).catch(() => null);
  if (resized) writeFileSync(join(OUT, `${spec.id}.design.png`), Buffer.from(resized, 'base64'));

  const text = (await stage.evaluate((el) => el.textContent || '')).replace(/\s+/g, ' ');
  const missing = spec.texts.filter((t) => !text.includes(t));
  console.log(`${spec.id}: similarity ${similarity(shot, design).toFixed(4)} (needs >= 0.85)`);
  if (missing.length) console.log(`  missing labels: ${JSON.stringify(missing)}`);
  if (errors.length) console.log(`  console errors: ${errors.join(' | ')}`);

  // Per-region scores, 4 columns by 3 rows, to show where the screen is furthest off.
  if (resized) {
    const a = PNG.sync.read(shot);
    const b = PNG.sync.read(Buffer.from(resized, 'base64'));
    for (let r = 0; r < 3; r++) {
      const row = [];
      for (let c = 0; c < 4; c++) {
        const box = [Math.round((c * W) / 4), Math.round((r * H) / 3), Math.round(((c + 1) * W) / 4), Math.round(((r + 1) * H) / 3)];
        row.push(similarity(crop(a, ...box), crop(b, ...box)).toFixed(2));
      }
      console.log(`  region row ${r + 1}: ${row.join('  ')}`);
    }
  }
}
await browser.close();
