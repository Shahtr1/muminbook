import { expect, it } from 'vitest';
import {
  bookAnnotationText,
  matchBookAnnotationText,
  tafsirBlocks,
} from '../bookAnnotationText.js';

it('extracts visible tafsir text and classifies headings and Arabic passages', () => {
  const html =
    'Intro<!-- metadata --><h2>Commentary</h2><p> نص </p><div>Arabic نص &amp; explanation<br>Continued</div><script>hidden</script><style>hidden</style><template>hidden</template><noscript>hidden</noscript>';
  expect(tafsirBlocks(html)).toEqual([
    { text: 'Intro' },
    { text: 'Commentary', presentation: 'heading' },
    { text: 'نص', presentation: 'arabic' },
    { text: 'Arabic نص & explanation' },
    { text: 'Continued' },
  ]);
  expect(bookAnnotationText(html, 'commentary')).toBe(
    'Intro\n\nCommentary\n\nنص\n\nArabic نص & explanation\n\nContinued'
  );
  expect(bookAnnotationText('Exact\nArabic نص', 'ayah')).toBe(
    'Exact\nArabic نص'
  );
});

it('maps normalized selections back to the original whitespace and offsets', () => {
  const source = '  first\n\tselected  words\r\nlast';
  const match = matchBookAnnotationText(source, 'selected words');
  expect(match).toEqual({ status: 'matched', offset: 9, end: 24 });
  expect(matchBookAnnotationText(source, 'lected\twords', 8)).toEqual({
    status: 'matched',
    offset: 11,
    end: 24,
  });
});

it('requires a verified occurrence when wording appears more than once', () => {
  expect(matchBookAnnotationText('echo echo', 'echo')).toEqual({
    status: 'ambiguous',
  });
  expect(matchBookAnnotationText('echo echo', 'echo', 5)).toEqual({
    status: 'matched',
    offset: 5,
    end: 9,
  });
  expect(matchBookAnnotationText('echo echo', 'echo', 1)).toEqual({
    status: 'missing',
  });
  expect(matchBookAnnotationText('echo echo', 'echo', -1)).toEqual({
    status: 'missing',
  });
  expect(matchBookAnnotationText('echo echo', 'changed')).toEqual({
    status: 'missing',
  });
  expect(matchBookAnnotationText('echo echo', ' \t\n')).toEqual({
    status: 'missing',
  });
});
