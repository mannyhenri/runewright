import { test, expect } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const PACKAGES = [
  'fixed', 'fields', 'ledger', 'elements', 'life', 'runes',
  'spells', 'fuzz', 'replay', 'render', 'canvas', 'sandbox',
];

for (const name of PACKAGES) {
  test(`package ${name} exists`, () => {
    const pkg = JSON.parse(readFileSync(join(ROOT, 'packages', name, 'package.json'), 'utf8'));
    expect(pkg.name).toBe(`@runewright/${name}`);
    expect(existsSync(join(ROOT, 'packages', name, pkg.main))).toBe(true);
  });
}

test('PROGRESS.md lists steps 0 to 37 in four sessions', () => {
  const progress = readFileSync(join(ROOT, 'PROGRESS.md'), 'utf8');
  for (let step = 0; step <= 37; step++) {
    expect(progress, `step ${step}`).toMatch(new RegExp(`Step ${step}\\. `));
  }
  for (let session = 1; session <= 4; session++) {
    expect(progress).toContain(`## Session ${session}:`);
  }
});

test('CLAUDE.md exists with the project rules', () => {
  const rules = readFileSync(join(ROOT, 'CLAUDE.md'), 'utf8');
  expect(rules).toContain('One step at a time');
  expect(rules).toContain('No floating-point arithmetic');
  expect(rules).toContain('No image files, no font files');
});

test('the test browser supports WebGL and background workers', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(async () => {
    const canvas = document.createElement('canvas');
    const webgl2 = !!canvas.getContext('webgl2');
    const webgl = webgl2 || !!document.createElement('canvas').getContext('webgl');
    const url = URL.createObjectURL(
      new Blob(['onmessage = (e) => postMessage(e.data * 2)'], { type: 'text/javascript' }),
    );
    const worker = await new Promise<number>((resolve, reject) => {
      const w = new Worker(url);
      w.onmessage = (e) => resolve(e.data);
      w.onerror = reject;
      w.postMessage(21);
    });
    return { webgl, webgl2, worker, cores: navigator.hardwareConcurrency };
  });
  console.log('browser capabilities', JSON.stringify(result));
  expect(result.webgl).toBe(true);
  expect(result.worker).toBe(42);
});
