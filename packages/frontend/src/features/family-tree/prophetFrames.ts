const standardCard = { width: 120, height: 54 };
export const muhammadCard = { width: 168, height: 68 };

export const prophetFrames = {
  gold: {
    label: 'Archprophet & Messenger',
    color: '#ac8437',
    width: 134,
    height: 62,
    members: ['nuh', 'ibrahim', 'musa', 'isa', 'muhammad'],
  },
  red: {
    label: 'Prophet & Messenger',
    color: '#98414c',
    ...standardCard,
    members: [
      'adam',
      'lut',
      'ismail',
      'yusuf',
      'shuayb',
      'harun',
      'dawud',
      'ilyas',
      'yunus',
    ],
  },
  green: {
    label: 'Prophet',
    color: '#69927b',
    ...standardCard,
    members: [
      'idris',
      'hud',
      'saleh',
      'ishaq',
      'yaqub',
      'ayyub',
      'dhulalkifl',
      'sulayman',
      'alyasa',
      'zakariya',
      'yahya',
    ],
  },
} as const;

export type ProphetFrameColor = keyof typeof prophetFrames;

const frameColors = Object.keys(prophetFrames) as ProphetFrameColor[];

export function prophetFrameColor(id: string): ProphetFrameColor {
  return (
    frameColors.find((color) =>
      prophetFrames[color].members.some((member) => member === id)
    ) ?? 'green'
  );
}
