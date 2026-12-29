import type { ComponentType } from 'react';
import { categories, matchesSearch, type Category } from './catalog';
import { Buttons, DisplayComponents } from './Controls';
import { AlertsAndToasts, EmptyAndError, LoadingStates } from './Feedback';
import { TypeSamples } from './Foundations';
import { FormPattern, Inputs, SelectionControls } from './Forms';
import {
  NestedSidebarPreview,
  ResponsiveGridPreview,
  ScrollFadePreview,
  SidebarPreview,
  SidebarTabPreview,
  TabsPreview,
} from './Layouts';
import { Dialogs } from './Patterns';
import { TablePreview } from './TablePreview';

export interface Specimen {
  category: Category;
  name: string;
  variants: string;
  description: string;
  usage: string;
  Preview: ComponentType;
}

const specimens: Specimen[] = [
  {
    category: 'components',
    name: 'Button & IconButton',
    variants:
      'Variants · sizes · hover · active · focus · disabled · loading · selected',
    description:
      'Primary and secondary actions, plus an icon button with the shared tooltip. Focus or hover over Add to favorites to see its color in the current theme.',
    usage: '<Button variant="outline" size="sm">Edit</Button>',
    Preview: Buttons,
  },
  {
    category: 'forms',
    name: 'Input, PasswordInput & XSearch',
    variants: 'Default · invalid · disabled · clearable · suffix',
    description:
      'Edit a file name with a fixed suffix, correct an invalid address or toggle password visibility.',
    usage:
      '<Field.Root invalid><Input /><Field.ErrorText>Enter a value.</Field.ErrorText></Field.Root>',
    Preview: Inputs,
  },
  {
    category: 'forms',
    name: 'Checkbox, XRadioCard, XSlider, NativeSelect & XDate',
    variants: 'Checked · disabled · selected',
    description:
      'Try checkboxes, radio cards, sliders, dropdowns, and date fields.',
    usage:
      '<RadioCard.Root defaultValue="list"><XRadioCard value="list" label="List" /></RadioCard.Root>',
    Preview: SelectionControls,
  },
  {
    category: 'components',
    name: 'Card, Badge & Avatar',
    variants: 'Outline · solid · subtle · surface · initials',
    description: 'Group related information and actions in a card.',
    usage: '<Avatar.Root><Avatar.Fallback name="Amina Khan" /></Avatar.Root>',
    Preview: DisplayComponents,
  },
  {
    category: 'patterns',
    name: 'XModal, ConfirmationModal & Popover',
    variants: 'Confirmation · cancel · anchored popover',
    description:
      'Try a confirmation dialog or open the anchored tip. Use Escape to close the tip and see keyboard focus return to its button.',
    usage: 'await confirm({ title: "Save note?", yesLabel: "Save" })',
    Preview: Dialogs,
  },
  {
    category: 'layout',
    name: 'Sidebar',
    variants: 'Expanded · collapsed · horizontal on phones',
    description:
      'Switch views and collapse the sidebar to give content more room.',
    usage: '<Sidebar label="Library" items={libraryItems} />',
    Preview: SidebarPreview,
  },
  {
    category: 'layout',
    name: 'Multi-level sidebar',
    variants: 'Nested destinations · collapsed menu · horizontal on phones',
    description: 'Navigate nested destinations in the sidebar used by Admin.',
    usage:
      '<Sidebar label="Admin" items={[{ label: "Features", items: featureItems }]} />',
    Preview: NestedSidebarPreview,
  },
  {
    category: 'layout',
    name: 'Sidebar tab',
    variants: 'Current · default · sticky bar',
    description:
      'Horizontal navigation shared by the mobile sidebar and SuperBoard.',
    usage:
      '<SidebarTabBar sticky><SidebarTab active={selected}>Overview</SidebarTab></SidebarTabBar>',
    Preview: SidebarTabPreview,
  },
  {
    category: 'layout',
    name: 'Scroll fade',
    variants: 'Top, bottom, left, right',
    description: 'Scroll the schedule to see which edges have more content.',
    usage: '<ScrollFade h="132px" edges={["top", "bottom"]}>…</ScrollFade>',
    Preview: ScrollFadePreview,
  },
  {
    category: 'layout',
    name: 'Tabs',
    variants: 'Default · selected · disabled',
    description: 'Switch between panels with the same tabs UI Studio uses.',
    usage:
      '<SidebarTab asChild><Tabs.Trigger value="overview">Overview</Tabs.Trigger></SidebarTab>',
    Preview: TabsPreview,
  },
  {
    category: 'layout',
    name: 'Responsive grid & XDivider',
    variants: 'Auto-fitting columns · horizontal divider',
    description: 'Arrange cards in columns that adjust to the available width.',
    usage: '<SimpleGrid minChildWidth="8rem" gap={2}>…</SimpleGrid>',
    Preview: ResponsiveGridPreview,
  },
  {
    category: 'layout',
    name: 'Data table',
    variants:
      'Sticky column headings · sorting · column search · continuous scrolling',
    description:
      'Search or sort the book column. Turn off pagination to scroll continuously.',
    usage:
      '<XTable columns={columns} rows={rows} rowKey={getKey} scrollLabel="Books" />',
    Preview: TablePreview,
  },
  {
    category: 'forms',
    name: 'Validated form',
    variants: 'Required · invalid · submit · reset',
    description: 'Submit the form with and without a collection name.',
    usage: '<Field.Root required invalid={invalid}>…</Field.Root>',
    Preview: FormPattern,
  },
  {
    category: 'feedback',
    name: 'XAlert & Toast',
    variants: 'Success · info · warning · error · loading toast',
    description: 'Trigger inline or floating feedback and test dismissal.',
    usage: 'toast({ title: "Saved", status: "success", isClosable: true })',
    Preview: AlertsAndToasts,
  },
  {
    category: 'feedback',
    name: 'Loader, Skeleton & ProgressRing',
    variants: 'Loading · loaded · progress',
    description: 'Switch between pending and loaded content.',
    usage: '<Skeleton loading={isLoading}>{content}</Skeleton>',
    Preview: LoadingStates,
  },
  {
    category: 'feedback',
    name: 'NoMatchingResults & SomethingWentWrong',
    variants: 'Empty · error · refresh',
    description: 'Switch between the shared empty and error screens.',
    usage: '<NoMatchingResults title="No study notes found" />',
    Preview: EmptyAndError,
  },
  {
    category: 'typography',
    name: 'Headings & text',
    variants:
      'Nunito Sans · Quattrocento · ArabicFont · IndoPakQuranWBW · IndoPakNastaleeq · italic · bold',
    description:
      'Compare application and reading fonts, heading styles, and emphasis.',
    usage: '<Heading as="h2" size="lg">Study journal</Heading>',
    Preview: TypeSamples,
  },
];

export function findSpecimens(
  category: Category,
  query: string,
  contributions: readonly Specimen[] = []
) {
  const label = categories.find(({ id }) => id === category)?.label ?? '';
  return [...specimens, ...contributions].filter(
    (specimen) =>
      specimen.category === category &&
      matchesSearch(
        query,
        label,
        specimen.name,
        specimen.variants,
        specimen.description,
        specimen.usage
      )
  );
}
