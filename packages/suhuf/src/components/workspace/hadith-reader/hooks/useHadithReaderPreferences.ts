import { type HadithLanguage, type HadithSection } from '@muminbook/core';
import { useState } from 'react';
import type { HadithReaderSettings } from '../../../../types';
import type { HadithReaderProps } from '../hadithReaderTypes';

export function useHadithReaderPreferences({
  initialListOpen,
  settings,
  preferPositionLanguage,
  readOnly,
  annotationTarget,
  position,
  onSettingsChange,
}: Pick<
  HadithReaderProps,
  | 'initialListOpen'
  | 'settings'
  | 'preferPositionLanguage'
  | 'readOnly'
  | 'annotationTarget'
  | 'position'
  | 'onSettingsChange'
>) {
  const [tab, setTab] = useState<HadithReaderSettings['sidebar']>(() => {
    if (preferPositionLanguage && !readOnly) return null;
    if (settings?.sidebar !== undefined) return settings.sidebar;
    return initialListOpen ? 'list' : null;
  });
  const [sections, setSections] = useState(() => ({
    ...settings?.sections,
    ...(annotationTarget?.section && { [annotationTarget.section]: true }),
  }));
  const [jumpSection] = useState(annotationTarget?.section);
  const [language, setLanguage] = useState<HadithLanguage>(() => {
    if (preferPositionLanguage) {
      if (position?.id.startsWith('hadith-ar-')) return 'ar';
      if (position?.id.startsWith('hadith-en-')) return 'en';
    }
    return (
      settings?.language ??
      (position?.id.startsWith('hadith-ar-') ? 'ar' : 'en')
    );
  });

  function showTab(next: typeof tab) {
    if (tab === next) return;
    setTab(next);
    onSettingsChange?.((saved) => ({ ...saved, sidebar: next }));
  }

  function changeSection(section: HadithSection, open: boolean) {
    setSections({ ...sections, [section]: open });
    onSettingsChange?.((saved) => ({
      ...saved,
      sections: { ...saved.sections, [section]: open },
    }));
  }

  function switchLanguage() {
    const nextLanguage = language === 'en' ? 'ar' : 'en';
    setLanguage(nextLanguage);
    onSettingsChange?.((saved) => ({ ...saved, language: nextLanguage }));
  }

  function closeSidebarOnTouch() {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches)
      showTab(null);
  }

  function saveJumpSettings() {
    onSettingsChange?.((saved) => ({
      ...saved,
      language,
      ...(jumpSection && {
        sections: { ...saved.sections, [jumpSection]: true },
      }),
    }));
  }

  return {
    tab,
    showTab,
    language,
    switchLanguage,
    sections,
    jumpSection,
    changeSection,
    closeSidebarOnTouch,
    saveJumpSettings,
  };
}
