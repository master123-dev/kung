import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { color, rootCss, withWidths } from '../src/design.mjs';

function luminance(hex) {
  const rgb = hex.slice(1).match(/../g).map(h => parseInt(h, 16) / 255);
  const [r, g, b] = rgb.map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4);
  return .2126 * r + .7152 * g + .0722 * b;
}

for (const [name, fg, bg] of [
  ['시작 단추', '#ffffff', color.red],
  ['횟수', color.lamp, color.night],
  ['안내', color.ink, color.wall],
]) {
  const a = luminance(fg), b = luminance(bg);
  const ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
  test(name + ' 기본 명암비 ' + ratio.toFixed(2) + ':1', () => assert.ok(ratio >= 4.5));
}

test('첫 화면 CSS에 양쪽 안전 여백과 화면 크기 조건이 들어간다', () => {
  const css = rootCss + withWidths(readFileSync(new URL('../src/first.css', import.meta.url), 'utf8'));
  assert.doesNotMatch(css, /@media\(--/);
  for (const side of ['left', 'right']) assert.ok(css.includes('safe-area-inset-' + side));
  const margins = css.match(/--side:[^;}]+/g) ?? [];
  assert.ok(margins.length > 0);
  for (const margin of margins) assert.ok(margin.includes('var(--edge)'), margin);
});
