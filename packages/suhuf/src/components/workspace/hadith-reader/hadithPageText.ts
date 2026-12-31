import type { HadithEntry, HadithLanguage, HadithText } from '@muminbook/core';

const arabicScript = /\p{Script_Extensions=Arabic}/u;

export function hadithEnglishText(text?: string) {
  return text?.trim() && !arabicScript.test(text) ? text : undefined;
}

export function hadithPageText(
  entry: HadithEntry,
  language: HadithLanguage
): HadithText | undefined {
  if (language === 'ar') return entry.ar;
  if (!entry.en) return;

  const english = entry.en;
  return {
    title:
      hadithEnglishText(english.title) ?? 'Hadith title unavailable in English',
    text: hadithEnglishText(english.text) ?? '',
    grade: hadithEnglishText(english.grade) ?? '',
    attribution:
      hadithEnglishText(english.attribution) ??
      (english.attribution || entry.ar.attribution
        ? 'Attribution unavailable in English.'
        : ''),
    explanation: hadithEnglishText(english.explanation) ?? '',
    lessons: english.lessons.every((lesson) => hadithEnglishText(lesson))
      ? english.lessons
      : [],
  };
}
