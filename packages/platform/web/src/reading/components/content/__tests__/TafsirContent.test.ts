import { expect, it } from 'vitest';
import { tafsirBlocks, tafsirParagraphs } from '../TafsirContent';

it('preserves the supplied wording and paragraph boundaries as inert text', () => {
  expect(
    tafsirParagraphs(
      '<h2>Commentary</h2><div><p>English &amp; <strong>العربية</strong></p><p>Second paragraph.</p></div><script>ignore me</script>'
    )
  ).toEqual(['Commentary', 'English & العربية', 'Second paragraph.']);
});

it('keeps headings and Arabic quotations identifiable without altering wording', () => {
  expect(
    tafsirBlocks(
      '<h2>Ayat al-Kursi</h2><p>اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ</p><p>English explanation.</p>'
    )
  ).toEqual([
    { text: 'Ayat al-Kursi', presentation: 'heading' },
    { text: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ', presentation: 'arabic' },
    { text: 'English explanation.', presentation: undefined },
  ]);
});
