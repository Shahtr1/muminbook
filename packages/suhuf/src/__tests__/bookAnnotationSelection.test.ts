import { afterEach, expect, it } from 'vitest';
import { selectedBookAnnotationText } from '../bookAnnotationSelection';

function reader(content: string) {
  const viewport = document.createElement('div');
  viewport.setAttribute('aria-label', 'Book text');
  viewport.innerHTML = content;
  document.body.append(viewport);
  return Array.from(viewport.querySelectorAll('[data-reading-text]'));
}

function select(
  start: Node,
  startOffset: number,
  end: Node,
  endOffset: number
) {
  const range = document.createRange();
  range.setStart(start, startOffset);
  range.setEnd(end, endOffset);
  const selection = window.getSelection()!;
  selection.removeAllRanges();
  selection.addRange(range);
}

afterEach(() => {
  window.getSelection()?.removeAllRanges();
  document.body.replaceChildren();
});

it('keeps the passage offset and excludes the rendered ayah marker from a quote', () => {
  const [first, second] = reader(`
    <div data-reading-passage-uuid="12" data-reading-text-offset="20"><span data-reading-text>Prior <span data-reading-ayah-marker>١٢</span>words</span></div>
    <div data-reading-passage-uuid="12" data-reading-text-offset="31"><span data-reading-text>continue here</span></div>
  `);
  select(first.firstChild!, 5, second.firstChild!, 8);
  expect(selectedBookAnnotationText(12)).toEqual({
    text: 'words continue',
    textOffset: 26,
  });
});

it('counts preceding Hadith text in the same section and collapses whitespace for its offset', () => {
  const [first, second] = reader(`
    <section data-reading-passage-uuid="12" data-reading-text-offset="0" data-reading-hadith-section="explanation">
      <p data-reading-text>Earlier     sentence.</p>
      <p data-reading-text>   Next words.</p>
    </section>
  `);
  select(second.firstChild!, 0, second.firstChild!, 7);
  expect(selectedBookAnnotationText(12)).toEqual({
    text: 'Next',
    textOffset: 'Earlier sentence. '.length,
    section: 'explanation',
  });
  select(first.firstChild!, 0, second.firstChild!, 7);
  expect(selectedBookAnnotationText(12)?.section).toBe('explanation');
});

it('rejects ranges spanning different passages, reader panes, or Hadith sections', () => {
  const [first, next, reference] = reader(`
    <div data-reading-passage-uuid="12" data-reading-text-offset="0"><span data-reading-text>First</span></div>
    <section data-reading-passage-uuid="13" data-reading-text-offset="0" data-reading-hadith-section="explanation"><p data-reading-text>Next</p></section>
    <section data-reading-passage-uuid="13" data-reading-text-offset="0" data-reading-hadith-section="references"><p data-reading-text>Reference</p></section>
  `);
  const [otherPane] = reader(`
    <div data-reading-passage-uuid="12" data-reading-text-offset="0"><span data-reading-text>Other pane</span></div>
  `);
  select(first.firstChild!, 0, next.firstChild!, 2);
  expect(selectedBookAnnotationText(12)).toBeUndefined();
  select(next.firstChild!, 0, reference.firstChild!, 2);
  expect(selectedBookAnnotationText(13)).toBeUndefined();
  select(first.firstChild!, 0, otherPane.firstChild!, 2);
  expect(selectedBookAnnotationText(12)).toBeUndefined();
});

it('rejects empty selections and selections with no stored text offset', () => {
  const [unanchored] = reader(
    '<div data-reading-passage-uuid="12"><p data-reading-text>Text</p></div>'
  );
  expect(selectedBookAnnotationText(12)).toBeUndefined();
  select(unanchored.firstChild!, 1, unanchored.firstChild!, 1);
  expect(selectedBookAnnotationText(12)).toBeUndefined();
  select(unanchored.firstChild!, 0, unanchored.firstChild!, 4);
  expect(selectedBookAnnotationText(12)).toBeUndefined();
});
