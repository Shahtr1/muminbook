import type { Suhuf, SuhufConfig } from '../types';
import API from '@muminbook/web/transport';
import type { QuranDivisionSelection } from '@muminbook/web/reading/types';
import type {
  DocumentCitation,
  HadithLanguage,
  HadithSection,
  QuranDivisionColors,
  QuranRecordingSetId,
} from '@muminbook/core';

export interface CitationBacklink {
  id: string;
  name: string;
  blockId: string;
  excerpt?: string;
}

export const citationQueryKey = ['suhuf-citations'] as const;
export const annotationQueryKey = (workspaceId?: string) =>
  ['suhuf', workspaceId, 'annotations'] as const;
export interface BookAnnotation {
  _id: string;
  source: string;
  edition: string;
  kind: string;
  passage: string;
  uuid: number;
  label: string;
  selectedText: string;
  offset: number;
  textOffset?: number;
  section?: HadithSection;
  color: 'yellow';
  comment: string;
  createdAt: string;
  updatedAt: string;
  status: 'current' | 'changed';
  type?: 'annotation' | 'bookmark';
}

export const getBookAnnotations = (
  workspaceId: string,
  source?: string,
  cursor?: string,
  signal?: AbortSignal,
  filters?: { passage?: number; type: 'bookmark' }
) =>
  API.get<{ items: BookAnnotation[]; nextCursor: string | null }>(
    `/suhuf/annotations?${new URLSearchParams({
      workspaceId,
      ...(source && { source }),
      ...(cursor && { cursor }),
      ...(filters && { type: filters.type }),
      ...(filters?.passage !== undefined && {
        passage: String(filters.passage),
      }),
    })}`,
    { signal }
  );
export const createBookAnnotation = (
  workspaceId: string,
  data: {
    source: string;
    passage: number;
    language?: HadithLanguage;
    selectedText: string;
    textOffset?: number;
    section?: HadithSection;
    color: BookAnnotation['color'];
    comment: string;
    requestId?: string;
  }
) =>
  API.post<BookAnnotation>(
    `/suhuf/annotations?workspaceId=${encodeURIComponent(workspaceId)}`,
    data
  );
export const updateBookAnnotation = (
  workspaceId: string,
  id: string,
  data: { color?: BookAnnotation['color']; comment?: string }
) =>
  API.patch<BookAnnotation>(
    `/suhuf/annotations/${id}?workspaceId=${encodeURIComponent(workspaceId)}`,
    data
  );
export const deleteBookAnnotation = (workspaceId: string, id: string) =>
  API.delete(
    `/suhuf/annotations/${id}?workspaceId=${encodeURIComponent(workspaceId)}`
  );
export const createBookBookmark = (
  workspaceId: string,
  source: string,
  passage: number,
  language?: HadithLanguage
) =>
  API.post<BookAnnotation>(
    `/suhuf/annotations/bookmarks?workspaceId=${encodeURIComponent(workspaceId)}`,
    {
      source,
      passage,
      language,
    }
  );

export async function getSourceBookmarks(
  workspaceId: string,
  source: string,
  signal?: AbortSignal
) {
  const items: BookAnnotation[] = [];
  let cursor: string | undefined;
  do {
    const page = await getBookAnnotations(workspaceId, source, cursor, signal, {
      type: 'bookmark',
    });
    items.push(...page.items);
    cursor = page.nextCursor ?? undefined;
  } while (cursor);
  return { items };
}
export const getPassageCitation = (
  source: string,
  uuid: number,
  signal?: AbortSignal,
  language?: HadithLanguage,
  workspaceId?: string
) =>
  API.get<{
    citation: DocumentCitation;
    uuid: number;
    title: string;
    quotationText?: string;
    annotationSections?: Partial<Record<HadithSection, string>>;
    files: CitationBacklink[];
    matchesTruncated?: boolean;
  }>(
    `/suhuf/citations?source=${encodeURIComponent(source)}&uuid=${uuid}${language ? `&language=${language}` : ''}${workspaceId ? `&workspaceId=${encodeURIComponent(workspaceId)}` : ''}`,
    {
      signal,
    }
  );

export type QuranReadingPreferences = Partial<QuranDivisionColors> & {
  recordingSetId?: QuranRecordingSetId;
  readingTextScale?: Partial<Record<'ar' | 'en', number>>;
  connectionTextScale?: QuranReadingPreferences['readingTextScale'];
};

export const createSuhuf = (data?: { title?: string }) =>
  API.post<{ suhufId: string; windowId: string }>('/suhuf', data);
export const getSuhuf = (id: string, signal?: AbortSignal) =>
  signal
    ? API.get<Suhuf>(`/suhuf/${id}`, { signal })
    : API.get<Suhuf>(`/suhuf/${id}`);
export const openSuhufSource = (data: {
  kind: 'book' | 'file';
  source: string;
  name?: string;
  division?: QuranDivisionSelection;
  ayahUuid?: number;
}) => API.post<{ suhufId: string; existing: boolean }>('/suhuf/open', data);
export const getFileWorkspace = (fileId: string, signal?: AbortSignal) =>
  API.get<{ suhufId: string; title: string } | null>(
    `/suhuf/files/${fileId}/workspace`,
    { signal }
  );
export const getBookWorkspaces = (source: string, signal?: AbortSignal) =>
  API.get<{ id: string; title: string }[]>(
    `/suhuf/books/${encodeURIComponent(source)}/workspaces`,
    { signal }
  );
export const renameSuhuf = (data: { id: string; title: string }) =>
  API.patch(`/suhuf/${data.id}/rename`, data);
export const updateSuhufConfig = (
  id: string,
  data: SuhufConfig & { tabsRevision?: number }
) => API.patch<Suhuf>(`/suhuf/${id}/config`, data);
export const getQuranReadingPreferences = (workspaceId: string) =>
  API.get<QuranReadingPreferences>(
    `/suhuf/quran-reading-preferences?workspaceId=${encodeURIComponent(workspaceId)}`
  );
export const saveQuranReadingPreferences = (
  workspaceId: string,
  preferences: QuranReadingPreferences
) =>
  API.patch<QuranReadingPreferences>(
    `/suhuf/quran-reading-preferences?workspaceId=${encodeURIComponent(workspaceId)}`,
    preferences
  );
