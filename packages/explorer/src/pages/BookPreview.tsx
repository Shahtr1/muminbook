import { Book } from '@muminbook/web/reading/catalog';
import { getBookCover } from './bookCovers';

export function BookPreview() {
  return (
    <Book
      uuid="sahih"
      captionTitle="Saheeh International"
      author="Saheeh International"
      description="An English translation of the meanings of the Quran."
      coverColor="#112642"
      imageSrc={getBookCover('sahih-int-cover.jpg')}
    />
  );
}
