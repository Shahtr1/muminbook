import { suhufColors } from '@muminbook/suhuf';
import system from '@muminbook/web/ui/theme/system';

export const categories = [
  {
    id: 'components',
    label: 'Components',
    description: 'Try shared actions and display components.',
  },
  {
    id: 'patterns',
    label: 'Patterns',
    description: 'Try dialogs and popovers.',
  },
  {
    id: 'forms',
    label: 'Forms',
    description:
      'Try Muminbook’s customized inputs, selection controls and validation.',
  },
  {
    id: 'layout',
    label: 'Layout',
    description: 'Explore navigation, tab bars and responsive content layouts.',
  },
  {
    id: 'feedback',
    label: 'Feedback',
    description: 'Preview loading, empty, success and error states.',
  },
  {
    id: 'colors',
    label: 'Colors',
    description:
      'Compare semantic roles and copy values from the active theme.',
  },
  {
    id: 'typography',
    label: 'Typography',
    description: 'Inspect fonts, the type scale and text styles.',
  },
  {
    id: 'icons',
    label: 'Icons',
    description: 'Browse shared SVGs and change their display options.',
  },
] as const;

export type Category = (typeof categories)[number]['id'];

export function matchesSearch(query: string, ...fields: string[]) {
  const text = fields.join(' ').toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((term) => text.includes(term));
}

const typography = [
  'fonts',
  'fontSizes',
  'fontWeights',
  'lineHeights',
  'letterSpacings',
];
const chakraTokens = [...system.tokens.tokenMap.values()].flatMap((token) => {
  const { category, conditions, prop, virtual } = token.extensions;
  const isColor = category === 'colors' || category === 'gradients';
  if (virtual || (!isColor && !typography.includes(category))) return [];
  const section: Category = isColor ? 'colors' : 'typography';
  return [
    {
      name: token.name,
      prop,
      category,
      section,
      group:
        category === 'colors'
          ? conditions
            ? 'Semantic palette'
            : prop.split('.')[0]
          : category,
      value: String(token.originalValue),
      conditions,
    },
  ];
});

export type StudioToken = (typeof chakraTokens)[number];

const suhufTokens: StudioToken[] = Object.entries(suhufColors).map(
  ([role, colors]) => ({
    name: `suhuf.${role}`,
    prop: `suhuf.${role}`,
    category: 'colors',
    section: 'colors',
    group: 'Suhuf palette',
    value: colors.light,
    conditions: { _dark: colors.dark },
  })
);

export const studioTokens = [...chakraTokens, ...suhufTokens];

export function resolveThemeValue(
  value: string,
  mode: 'light' | 'dark'
): string {
  return value.replace(/\{([^{}]+)\}/g, (reference, name: string) => {
    const token = system.tokens.getByName(name);
    if (!token) return reference;
    return resolveThemeValue(readThemeValue(token, mode), mode);
  });
}

function readThemeValue(
  token: {
    originalValue: unknown;
    extensions: { conditions?: Record<string, unknown> };
  },
  mode: 'light' | 'dark'
) {
  const { conditions } = token.extensions;
  return String(
    conditions?.[mode === 'dark' ? '_dark' : '_light'] ?? token.originalValue
  );
}

export function resolveColorToken(value: string, mode: 'light' | 'dark') {
  const token = system.tokens.getByName(`colors.${value}`);
  return token ? resolveThemeValue(readThemeValue(token, mode), mode) : value;
}

export const groupLabels: Record<string, string> = {
  fontSizes: 'Font sizes',
  fonts: 'Font families',
  fontWeights: 'Font weights',
  letterSpacings: 'Letter spacing',
  lineHeights: 'Line heights',
};

export function findTokens(category: Category, query: string) {
  return studioTokens.filter(
    (token) =>
      token.section === category &&
      matchesSearch(
        query,
        token.name,
        token.group,
        token.value,
        groupLabels[token.group] ?? '',
        ...Object.values(token.conditions ?? {}).map(String)
      )
  );
}
