import colors from '@/ui/theme/colors';

export const defineMbTheme = (monaco, colorMode = 'light') => {
  if (!monaco) return;

  const lightThemeName = 'mb-theme-light';
  const darkThemeName = 'mb-theme-dark';

  if (colorMode === 'dark') {
    monaco.editor.defineTheme(darkThemeName, {
      base: 'vs-dark',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': colors.wn.bg_content.dark,
        'editorLineNumber.foreground': colors.wn.bg_content.light,
        'editorLineNumber.activeForeground': colors.wn.bg_content.light,
        'scrollbarSlider.background': colors.wn.scrollbar.thumb.dark,
        'scrollbarSlider.hoverBackground': colors.wn.scrollbar.hover.dark,
        'scrollbarSlider.activeBackground': colors.wn.scrollbar.active.dark,
      },
    });
  } else {
    monaco.editor.defineTheme(lightThemeName, {
      base: 'vs',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': colors.wn.bg_content.light,
        'editorLineNumber.foreground': colors.wn.bg_content.dark,
        'editorLineNumber.activeForeground': colors.wn.bg_content.dark,
        'scrollbarSlider.background': colors.wn.scrollbar.thumb.light,
        'scrollbarSlider.hoverBackground': colors.wn.scrollbar.hover.light,
        'scrollbarSlider.activeBackground': colors.wn.scrollbar.active.light,
      },
    });
  }
};
