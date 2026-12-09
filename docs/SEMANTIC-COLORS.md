# Using `useSemanticColors`

`useSemanticColors()` is a frontend hook that picks colors by their job in the UI. For example, `surface.base` is the main background and `border.subtle` is a quiet divider. The same component can use those roles in light mode, dark mode, and pages displayed inside a window. [Hook source](../packages/frontend/src/ui/theme/hooks/useSemanticColors.ts)

## Use it in a component

```tsx
import { Box } from '@chakra-ui/react';
import { useSemanticColors } from '@/ui/theme/hooks/useSemanticColors';

export function LibraryPanel() {
  const { surface, text, border } = useSemanticColors();

  return (
    <Box
      bg={surface.content}
      color={text.primary}
      borderWidth="1px"
      borderColor={border.subtle}
    >
      My Files
    </Box>
  );
}
```

Most returned values are Chakra color token names, such as `gray.50` or `wn.bg.light`. Chakra resolves them when you use them in props like `bg` and `color`. The `overlay` group returns translucent CSS colors directly. [Theme system](../packages/frontend/src/ui/theme/system.ts)

## How the hook picks a color

1. It reads the current light or dark mode from `useColorMode()`.
2. It reads `windowMode` from the React Query cache. `AppContainer` sets that flag when the current URL matches a registered window route. Having a window open in the bottom bar while you browse Library is still normal page mode.
3. It returns groups for `surface`, `text`, `icon`, `border`, `state`, `overlay`, and `brand`, plus the current window flag as `isWin`. Window mode changes `surface.base`, `surface.content`, `icon.default`, and `icon.hover`. [App shell](../packages/frontend/src/app/AppContainer.tsx) · [Hook source](../packages/frontend/src/ui/theme/hooks/useSemanticColors.ts)

| `surface.base` | Light         | Dark         |
| -------------- | ------------- | ------------ |
| Normal page    | `gray.50`     | `gray.900`   |
| Window page    | `wn.bg.light` | `wn.bg.dark` |

Use the role directly for ordinary UI. For a component that deliberately needs a paired color, `invert(token)` swaps a registered light and dark pair. For example, `invert('text.primary')` returns `'whiteAlpha.900'`. `invertWin(token)` swaps a registered normal and window pair while keeping the same light or dark mode. For example, `invertWin('gray.50')` returns `'wn.bg.light'`. Both helpers return the input when it has no registered pair. [Hook source](../packages/frontend/src/ui/theme/hooks/useSemanticColors.ts)
