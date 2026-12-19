import { expect, it } from 'vitest';
import { tafsirParagraphs } from './TafsirContent';

it('preserves the supplied wording and paragraph boundaries as inert text', () => {
  expect(
    tafsirParagraphs(
      '<h2>Commentary</h2><div><p>English &amp; <strong>العربية</strong></p><p>Second paragraph.</p></div><script>ignore me</script>'
    )
  ).toEqual(['Commentary', 'English & العربية', 'Second paragraph.']);
});
