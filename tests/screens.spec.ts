import { test, expect } from '@playwright/test';
import { readdirSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SCREENS } from '../packages/sandbox/src/screens/manifest';
import { similarity } from './lib/similarity';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DESIGNS = join(ROOT, 'designs');
const OUT = join(ROOT, 'test-results', 'screens');

// Fixed before any screen was built. Do not lower it to make a screen pass.
const MIN_SIMILARITY = 0.85;

// The set under test is the designs folder itself, not a hand-kept list.
const designFiles = readdirSync(DESIGNS).filter((f) => /\.png\d*$/i.test(f)).sort();

test('every design file has exactly one screen, and every screen has a design', () => {
  expect(designFiles.length).toBeGreaterThan(0);
  const claimed = SCREENS.map((s) => s.design).sort();
  expect(claimed).toEqual(designFiles);
  expect(new Set(SCREENS.map((s) => s.id)).size).toBe(SCREENS.length);
});

for (const file of designFiles) {
  const spec = SCREENS.find((s) => s.design === file);
  const name = spec ? spec.id : file;

  test(`screen for ${file} (${name}) is built to its design`, async ({ page }) => {
    expect(spec, `no screen registered for designs/${file}`).toBeTruthy();
    if (!spec) return;

    const errors: string[] = [];
    const forbidden: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('request', (r) => {
      if (['image', 'font', 'media'].includes(r.resourceType())) forbidden.push(r.url());
    });

    await page.goto(`/#/${spec.id}`);
    const stage = page.locator(`#stage[data-screen="${spec.id}"]`);
    await expect(stage).toBeVisible();

    // The app's own registry must contain this screen.
    const ids = await page.evaluate(() => (window as any).__screens as string[]);
    expect(ids).toContain(spec.id);

    // Every label in the design is on the screen.
    const text = (await stage.evaluate((el) => el.textContent || '')).replace(/\s+/g, ' ');
    const missing = spec.texts.filter((t) => !text.includes(t));
    expect(missing, `labels missing from ${spec.id}`).toEqual([]);

    // Drawn by code: no image elements, no image or font downloads.
    expect(await stage.locator('img, image, video, audio').count()).toBe(0);
    expect(forbidden, 'image/font/media requests').toEqual([]);
    expect(errors, 'console errors').toEqual([]);

    // Layout and color placement match the design image.
    const shot = await stage.screenshot({ animations: 'disabled' });
    mkdirSync(OUT, { recursive: true });
    writeFileSync(join(OUT, `${spec.id}.png`), shot);
    const score = similarity(shot, readFileSync(join(DESIGNS, file)));
    test.info().annotations.push({ type: 'similarity', description: score.toFixed(4) });
    console.log(`similarity ${spec.id} ${score.toFixed(4)}`);
    expect(score, `similarity of ${spec.id} to designs/${file}`).toBeGreaterThanOrEqual(MIN_SIMILARITY);
  });
}
