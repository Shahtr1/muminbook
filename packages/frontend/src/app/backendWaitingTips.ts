const sharedTips = [
  'Compare translations in Suhuf.',
  'Find books by title or author.',
  'Organize your study files in folders.',
];

export const backendWaitingTips = {
  web: sharedTips,
  android: ['Check prayer times offline.', ...sharedTips],
};
