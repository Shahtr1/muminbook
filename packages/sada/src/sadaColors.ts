export const sadaPalette = {
  frame: { light: '#f7f8f5', dark: '#101112' },
  content: { light: '#ffffff', dark: '#1b1d1f' },
  divider: { light: '#d9ded5', dark: '#343739' },
  icon: { light: '#485146', dark: '#bdbfbb' },
  iconHover: { light: '#e5ecdf', dark: '#303332' },
  iconActive: { light: '#20271e', dark: '#f5f5ef' },
  accent: { light: '#45682c', dark: '#d5edb3' },
  downloadReady: { light: '#267043', dark: '#7bd5a0' },
  control: { light: '#d5edb3', dark: '#d5edb3' },
  controlText: { light: '#1b2416', dark: '#1b2416' },
  muted: { light: '#4f5b4c', dark: '#aeb3ad' },
  focus: { light: '#496a31', dark: '#9ab977' },
  glow: { light: '#dcebd0', dark: '#2d392d' },
  libraryTint: { light: 'rgb(255 255 255 / 85%)', dark: 'rgb(51 54 52 / 58%)' },
  libraryBase: { light: 'rgb(255 255 255 / 96%)', dark: 'rgb(26 28 29 / 90%)' },
  rowDivider: { light: 'rgb(32 39 30 / 8%)', dark: 'rgb(255 255 255 / 5%)' },
  scrollbarThumb: { light: '#84927d', dark: '#687466' },
  nowGlow: { light: '#e1eed9', dark: '#2b352b' },
  nowBase: { light: '#fafbf8', dark: '#131415' },
  markTop: { light: '#edf5e4', dark: '#383e34' },
  markBase: { light: '#d8e6cd', dark: '#1a1d1b' },
  markBorder: { light: '#b6c7aa', dark: '#53594e' },
  markText: { light: '#354c2a', dark: '#d5edb3' },
  dockTop: { light: '#ffffffed', dark: '#3d4240e8' },
  dockBase: { light: '#f9fbf7ed', dark: '#232626ed' },
  dockEnd: { light: '#edf2e9eb', dark: '#2b302deb' },
  dockBorder: { light: '#ccd6c7', dark: '#474b49' },
  dockReflection: { light: '#e4f3cdde', dark: '#94b46b42' },
  dockTrack: { light: '#93a58b51', dark: '#b9c6b836' },
  rim: { light: 'rgb(255 255 255 / 82%)', dark: 'rgb(255 255 255 / 11%)' },
  shadow: { light: 'rgb(41 55 32 / 16%)', dark: '#0006' },
  backdrop: { light: 'rgb(31 42 28 / 21%)', dark: '#0004' },
};

export function sadaColor(role: keyof typeof sadaPalette) {
  const { light, dark } = sadaPalette[role];
  return { base: light, _dark: dark };
}

export function sadaGlassBackground(mode: 'light' | 'dark', opacity?: number) {
  const { dockReflection, dockTop, dockBase, dockEnd } = sadaPalette;
  const glass = (color: string) =>
    opacity === undefined
      ? color
      : `color-mix(in srgb, ${color} ${opacity}%, transparent)`;
  return `radial-gradient(ellipse at 4% -35%, ${glass(dockReflection[mode])}, transparent 60%), linear-gradient(115deg, ${glass(dockTop[mode])}, ${glass(dockBase[mode])} 48%, ${glass(dockEnd[mode])})`;
}

export const sadaMarkReflection = {
  light:
    'linear-gradient(145deg, rgb(255 255 255 / 65%), rgb(255 255 255 / 16%) 46%, transparent 47%, rgb(26 39 17 / 15%))',
  dark: 'linear-gradient(145deg, rgb(255 255 255 / 24%), rgb(255 255 255 / 7%) 46%, transparent 47%, rgb(0 0 0 / 24%))',
};

export const sadaMarkGlass = {
  borderRadius: '24%',
  borderWidth: '1px',
  boxShadow: 'inset 0 1px 0 rgb(255 255 255 / 32%), 0 2px 4px rgb(0 0 0 / 16%)',
} as const;
