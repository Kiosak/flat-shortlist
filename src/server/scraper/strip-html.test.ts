import assert from 'node:assert/strict';
import test from 'node:test';
import { stripHtmlNoise } from './strip-html.ts';

test('stripHtmlNoise removes scripts, styles, svgs, comments and collapses whitespace', () => {
  const raw = `
    <div>
      <!-- secret comment -->
      <script>alert("x")</script>
      <style>.a { color: red; }</style>
      <svg><path d="M0 0" /></svg>
      <noscript>Enable JS</noscript>
      <p>Nice   apartment   for rent</p>
    </div>
  `;
  const cleaned = stripHtmlNoise(raw);
  assert.equal(cleaned.includes('alert'), false);
  assert.equal(cleaned.includes('color: red'), false);
  assert.equal(cleaned.includes('<svg>'), false);
  assert.equal(cleaned.includes('secret comment'), false);
  assert.equal(cleaned.includes('Enable JS'), false);
  assert.equal(cleaned.includes('<p>Nice apartment for rent</p>'), true);
});
