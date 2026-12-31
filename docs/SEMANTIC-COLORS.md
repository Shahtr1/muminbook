# Using `useSemanticColors`

`useSemanticColors()` is a frontend hook that picks colors by their job in the UI. For example, `surface.base` is the main background and `border.default` is the neutral gray outline. The shared `border` theme token uses the same gray as the neutral border roles and pane gutters in each mode. Use the focus, active, and error roles for borders that convey those states. [Hook source](../packages/platform/web/src/ui/theme/hooks/useSemanticColors.ts)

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

Returned values can be Chakra token names such as `gray.50` or CSS colors from an app's own palette. Pass either form to props such as `bg` and `color`. [Theme system](../packages/platform/web/src/ui/theme/system.ts)

## How the hook picks a color

1. It reads the current light or dark mode from `useColorMode()`.
2. It reads the active window app's appearance from React context. The app router selects that appearance using the current URL and the window app registrations. Having a window open in the bottom bar while you browse Library is still normal page mode. [Routes](../packages/frontend/src/app/routes.tsx) · [Window app composition](../packages/frontend/src/app/bootstrap/AppRouteComposition.tsx)
3. It returns groups for `surface`, `text`, `icon`, `border`, `state`, `overlay`, and `brand`, plus the current window flag as `isWin`. A window app can supply colors for the frame, content area, icons, divider, and gutter. Any omitted role uses the regular theme. [Hook source](../packages/platform/web/src/ui/theme/hooks/useSemanticColors.ts)

| `surface.base` | Light     | Dark       |
| -------------- | --------- | ---------- |
| Normal page    | `gray.50` | `gray.900` |
| Suhuf          | `#e5e5e5` | `#181818`  |

Use the role directly for ordinary UI. For a component that deliberately needs a paired color, `invert(color)` swaps a registered light and dark pair. For example, `invert('text.primary')` returns `'whiteAlpha.900'`. `invertWin(color)` swaps between the active app's color and the regular-page color within the same light or dark mode. For example, in Suhuf `invertWin('gray.50')` returns `'#e5e5e5'`. Both helpers return the input when it has no registered pair. [Hook source](../packages/platform/web/src/ui/theme/hooks/useSemanticColors.ts)

Suhuf keeps its palette in its feature and supplies the shell colors, input styles, and menu styles through its appearance registration. Its editor and scrollbars read the same palette. [Suhuf palette](../packages/suhuf/src/suhufColors.ts) · [Suhuf appearance](../packages/suhuf/src/suhufIdentity.ts)
