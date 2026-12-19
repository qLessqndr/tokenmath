import { it, expect } from 'vitest';
import { htmlToText } from '../scripts/htmltext.js';
it('keeps table cells and text, drops scripts and tags', () => {
  const html = '<html><head><title>x</title></head><body><script>var a=1</script><h1>Pricing</h1><table><tr><td>Model A</td><td>$2 &amp; $10</td></tr></table><p>Batch&nbsp;50%</p></body></html>';
  expect(htmlToText(html)).toBe('Pricing\nModel A | $2 & $10 |\nBatch 50%\n');
});
it('does not confuse <header> with <head>', () => {
  expect(htmlToText('<head><title>t</title></head><body><header>Menu</header><p>$2.00</p></body>')).toBe('Menu\n$2.00\n');
});
