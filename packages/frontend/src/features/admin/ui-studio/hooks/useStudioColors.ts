import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { matchesSearch, resolveColorToken } from '../catalog';

export function useStudioColors(query: string) {
  const light = useSemanticColors('light');
  const dark = useSemanticColors('dark');
  const groups = [
    'surface',
    'text',
    'icon',
    'border',
    'state',
    'overlay',
    'brand',
  ] as const;
  return groups
    .flatMap((group) => {
      const darkTokens: Record<string, string> = dark[group];
      return Object.entries(light[group]).map(([role, lightToken]) => ({
        name: `${group}.${role}`,
        light: resolveColorToken(lightToken, 'light'),
        dark: resolveColorToken(darkTokens[role], 'dark'),
        lightToken,
        darkToken: darkTokens[role],
      }));
    })
    .filter((role) =>
      matchesSearch(
        query,
        'Colors semantic roles',
        role.name,
        role.light,
        role.dark,
        role.lightToken,
        role.darkToken
      )
    );
}
