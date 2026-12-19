import { useXToast } from '@muminbook/web/ui/toast/useXToast';
import { Book } from '@muminbook/web/reading/catalog';
import { getBookCover } from './bookCovers';

export function BookPreview() {
  const toast = useXToast();
  return (
    <Book
      uuid="sahih"
      onOpen={() => toast.success('Opened this book in a new Suhuf (preview)')}
      captionTitle="Saheeh International"
      author="Saheeh International"
      description="An English translation of the meanings of the Quran."
      coverColor="#112642"
      imageSrc={getBookCover('sahih-int-cover.jpg')}
    />
  );
}
