import { type HadithCollection, type HadithLanguage } from '@muminbook/core';
import { BookAnnotationsList } from '../../sidebar/BookAnnotationsList';
import { HadithSidebarList } from '../../sidebar/HadithSidebarList';
import { ReadingSidebar } from '../../sidebar/ReadingSidebarPanel';
import type { useHadithNavigation } from './hooks/useHadithNavigation';
import type { useHadithReaderPreferences } from './hooks/useHadithReaderPreferences';

export function HadithReaderSidebar({
  source,
  width,
  showAnnotations,
  navigation,
  preferences,
  displayedLanguage,
}: {
  source: HadithCollection;
  width?: number;
  showAnnotations: boolean;
  navigation: ReturnType<typeof useHadithNavigation>;
  preferences: ReturnType<typeof useHadithReaderPreferences>;
  displayedLanguage: HadithLanguage;
}) {
  const {
    entry,
    passages,
    items,
    activeRowId,
    grade,
    order,
    searchInput,
    setSearchInput,
    updateSearch,
    changeGrade,
    changeOrder,
    chooseRow,
  } = navigation;
  const { tab, showTab } = preferences;

  return (
    <ReadingSidebar
      activeTab={tab ?? undefined}
      width={width}
      drawerBottomInset={entry ? '14' : undefined}
      sections={showAnnotations ? undefined : ['list']}
      listLabel="Hadiths"
      panelLabel="Hadith sidebar"
      onSelect={(next) => showTab(tab === next ? null : next)}
      onTopicsSelect={() => showTab(tab === 'topics' ? null : 'topics')}
    >
      {tab === 'list' ? (
        <HadithSidebarList
          rows={{
            items,
            source,
            language: displayedLanguage,
            activeId: activeRowId,
            onSelect: chooseRow,
            nextPageError: passages.isFetchNextPageError,
            onLoadNext: () =>
              void passages.fetchNextPage({ cancelRefetch: false }),
          }}
          current={entry}
          grade={grade}
          order={order}
          search={searchInput}
          onSearchChange={setSearchInput}
          onSearch={updateSearch}
          onGradeChange={changeGrade}
          onOrderChange={changeOrder}
          loading={passages.isPending}
          failed={passages.isError}
          hasNext={passages.hasNextPage}
          fetching={passages.isFetching}
          onRetry={() => void passages.refetch()}
        />
      ) : tab && tab !== 'topics' ? (
        <BookAnnotationsList key={tab} mode={tab} source={source} />
      ) : null}
    </ReadingSidebar>
  );
}
