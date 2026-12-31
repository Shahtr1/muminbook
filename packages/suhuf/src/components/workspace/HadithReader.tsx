import { Flex, Text } from '@chakra-ui/react';
import { Loader } from '@muminbook/web/ui/Loader';
import { SomethingWentWrong } from '@muminbook/web/ui/SomethingWentWrong';
import { useMemo } from 'react';
import { hadithArabicFont } from '../../fonts/hadithTypography';
import { HadithPageNavigation } from './hadith-reader/HadithPageNavigation';
import { HadithReaderSidebar } from './hadith-reader/HadithReaderSidebar';
import { HadithReaderTools } from './hadith-reader/HadithReaderTools';
import { HadithReadingPage } from './hadith-reader/HadithReadingPage';
import { hadithPageText } from './hadith-reader/hadithPageText';
import type { HadithReaderProps } from './hadith-reader/hadithReaderTypes';
import { useHadithNavigation } from './hadith-reader/hooks/useHadithNavigation';
import { useHadithReaderPreferences } from './hadith-reader/hooks/useHadithReaderPreferences';
import { useHadithReadingPosition } from './hadith-reader/hooks/useHadithReadingPosition';
import { tafsirReadingAppearance } from './tafsirReadingAppearance';

export function HadithReader(props: HadithReaderProps) {
  const {
    source,
    readOnly,
    drawerWidth,
    textScale,
    activeTool,
    onBookmark,
    onPassageSelect,
  } = props;
  const preferences = useHadithReaderPreferences(props);
  const { language, closeSidebarOnTouch, saveJumpSettings } = preferences;
  const navigation = useHadithNavigation({
    source,
    position: props.position,
    settings: props.settings,
    onSettingsChange: props.onSettingsChange,
    onChoose: closeSidebarOnTouch,
    showNavigation: !readOnly,
  });
  const { entry, loading, failed, retry, chooseSourceEntry } = navigation;
  const displayedLanguage = language === 'en' && entry?.en ? 'en' : 'ar';
  const pageScale = (textScale?.[displayedLanguage] ?? 100) / 100;
  const current = useMemo(
    () => entry && hadithPageText(entry, displayedLanguage),
    [entry, displayedLanguage]
  );
  const entryId = entry?.id;
  const activeSource = entry?.collections.some(
    (collection) => collection.source === source
  )
    ? source
    : undefined;
  const collectionNumber = entry?.collections.find(
    ({ source: collection }) => collection === source
  )?.number;
  const position = useHadithReadingPosition({
    position: props.position,
    annotationTarget: props.annotationTarget,
    preferPositionLanguage: props.preferPositionLanguage,
    onPositionChange: props.onPositionChange,
    entryId,
    activeSource,
    language: displayedLanguage,
    onSaveJumpSettings: saveJumpSettings,
  });

  function renderReadingPage() {
    if (loading) return <Loader flex="1" />;

    if (failed) {
      return (
        <SomethingWentWrong transparent={readOnly} flex="1" onRetry={retry} />
      );
    }

    if (!entry || !current) {
      return (
        <Flex flex="1" align="center" justify="center">
          <Text>No matching hadiths.</Text>
        </Flex>
      );
    }

    return (
      <HadithReadingPage
        entry={entry}
        current={current}
        collectionNumber={collectionNumber}
        displayedLanguage={displayedLanguage}
        preferences={preferences}
        position={position}
        pageScale={pageScale}
        activeTool={activeTool}
        onSelectSourceEntry={chooseSourceEntry}
        onPassageSelect={activeSource ? onPassageSelect : undefined}
      />
    );
  }

  return (
    <Flex flex="1" minH={0} minW={0} position="relative">
      {!readOnly && (
        <HadithReaderSidebar
          source={source}
          width={drawerWidth}
          showAnnotations={Boolean(onBookmark)}
          navigation={navigation}
          preferences={preferences}
          displayedLanguage={displayedLanguage}
        />
      )}
      <Flex
        flex="1"
        minH={0}
        minW={0}
        direction="column"
        css={[
          tafsirReadingAppearance.viewport,
          { '& [lang="ar"]': { fontFamily: hadithArabicFont } },
        ]}
      >
        {renderReadingPage()}
        {entry && !readOnly && (
          <HadithPageNavigation
            navigation={navigation}
            language={displayedLanguage}
            pageScale={pageScale}
          />
        )}
      </Flex>
      <HadithReaderTools
        entry={entry}
        entryIsInCollection={Boolean(activeSource)}
        displayedLanguage={displayedLanguage}
        activeTool={activeTool}
        readOnly={readOnly}
        onToolSelect={props.onToolSelect}
        textScale={textScale}
        onTextScaleChange={props.onTextScaleChange}
        onBookmark={onBookmark}
        bookmarked={props.bookmarked}
        bookmarkPending={props.bookmarkPending}
        renderConnectionTools={props.renderConnectionTools}
      />
    </Flex>
  );
}
