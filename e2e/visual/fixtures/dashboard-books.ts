const favouriteBooks = [
  ['indopak', 'The Holy Quran', 'quran-cover.jpg', '#0d2019'],
  ['ibn-kathir', 'Ibn Kathir — Abridged', 'ibn-kathir-cover.png', '#9b773c'],
  ['sahih', 'Saheeh International', 'sahih-int-cover.jpg', '#112642'],
  ['sahih-bukhari', 'Sahih al-Bukhari', 'sahih-bukhari-cover.jpg', '#18271b'],
  ['sahih-muslim', 'Sahih Muslim', 'sahih-muslim-cover.jpg', '#093826'],
  [
    'jami-al-tirmidhi',
    'Jamiʿ al-Tirmidhi',
    'jami-al-tirmidhi-cover.jpg',
    '#873221',
  ],
].map(([uuid, label, image, coverColor]) => ({
  _id: uuid,
  uuid,
  label,
  image,
  coverColor,
  author: '',
  description: '',
}));

export const dashboardBooks = {
  '/books': favouriteBooks,
  '/books/favourites': favouriteBooks.map(({ uuid }) => uuid),
};
