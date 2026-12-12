import type { ComponentType } from 'react';
import { categories, matchesSearch, type Category } from './catalog';
import { Buttons, DisplayComponents } from './Controls';
import { AlertsAndToasts, EmptyAndError, LoadingStates } from './Feedback';
import { ImageLoadingPreview } from './ImageLoadingPreview';
import { TypeSamples } from './Foundations';
import { FormPattern, Inputs, SelectionControls } from './Forms';
import {
  NestedSidebarPreview,
  ResponsiveGridPreview,
  SidebarPreview,
  TabsPreview,
  WindowTabBarPreview,
} from './Layouts';
import { Dialogs, FileTreePreview, PrayerShortcutPreview } from './Patterns';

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
      'Primary and secondary actions, and icon actions with a tooltip.',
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
    name: 'Checkbox, XRadio, NativeSelect & XDate',
    variants: 'Checked · disabled · selected',
    description: 'Try checkboxes, radio buttons, dropdowns, and date fields.',
    usage:
      '<RadioGroup.Root defaultValue="list"><XRadio value="list" label="List" hasError={false} /></RadioGroup.Root>',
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
    name: 'Adhan Time',
    variants: 'Compact sign-in shortcut · dashboard tile',
    description:
      'Preview the labeled dashboard tile and the sign-in shortcut with its label below the lantern.',
    usage: '<PrayerShortcutLink layout="tile" nextPrayer={nextPrayer} />',
    Preview: PrayerShortcutPreview,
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
    name: 'File tree',
    variants: 'Explorer folders · Suhuf compact files',
    description:
      'Browse sample folders and select a file using each app’s tree styling.',
    usage:
      '<FileTree FolderContents={ResourceFolderContents} onSelectFile={openFile} />',
    Preview: FileTreePreview,
  },
  {
    category: 'layout',
    name: 'Tabs',
    variants: 'Line · selected · disabled',
    description: 'Switch between panels with the same tabs UI Studio uses.',
    usage: '<Tabs.Root defaultValue="overview" variant="line">…</Tabs.Root>',
    Preview: TabsPreview,
  },
  {
    category: 'layout',
    name: 'WindowTabBar',
    variants: 'Active · inactive · rename · delete',
    description:
      'Switch, rename, or close sample windows. Closing the active window returns to the current page.',
    usage:
      '<WindowTabBar tabs={tabs} activeWindowId={id} onOpen={open} onClose={close} />',
    Preview: WindowTabBarPreview,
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
    name: 'ProgressiveImage',
    variants: 'Pending cover · decoded cover · web and Android loading marks',
    description:
      'Compare book covers during a simulated slow download and preview the loading marks.',
    usage: '<ProgressiveImage src={cover} alt={title} bg={coverColor} />',
    Preview: ImageLoadingPreview,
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
      'Nunito Sans · Quattrocento · ArabicFont · IndoPakQuranWBW · italic · bold',
    description:
      'Compare application and reading fonts, heading styles, and emphasis.',
    usage: '<Heading as="h2" size="lg">Study journal</Heading>',
    Preview: TypeSamples,
  },
];

export function findSpecimens(category: Category, query: string) {
  const label = categories.find(({ id }) => id === category)?.label ?? '';
  return specimens.filter(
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
