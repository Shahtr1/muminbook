import { Button, Flex } from '@chakra-ui/react';
import { ScrollFade } from '@muminbook/web/ui/ScrollFade';
import { useLayoutEffect, useRef } from 'react';

const ages = [
  { label: '4–6', name: 'Ages 4–6', color: 'teal' },
  { label: '7–9', name: 'Ages 7–9', color: 'blue' },
  { label: '10–12', name: 'Ages 10–12', color: 'purple' },
  { label: '13–17', name: 'Ages 13–17', color: 'pink' },
  { label: 'Adults', name: 'Adults', color: 'orange' },
] as const;

type Age = (typeof ages)[number];
export type GameAge = Age['name'];

export function GameAgeFilters({
  selected,
  onChange,
}: {
  selected?: GameAge;
  onChange: (age: GameAge | undefined) => void;
}) {
  const group = useRef<HTMLDivElement>(null);
  const focusAfterMove = useRef<GameAge>(undefined);

  useLayoutEffect(() => {
    if (!focusAfterMove.current) return;
    const pill = Array.from(
      group.current?.querySelectorAll('button') ?? []
    ).find(
      (button) => button.getAttribute('aria-label') === focusAfterMove.current
    );
    pill?.focus({ preventScroll: true });
    if (!selected)
      pill?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    focusAfterMove.current = undefined;
  }, [selected]);

  const active = ages.find(({ name }) => name === selected);

  function pill(age: Age, pressed = false) {
    return (
      <Button
        key={age.name}
        dir="ltr"
        aria-label={age.name}
        aria-pressed={pressed}
        size="sm"
        variant="subtle"
        colorPalette={age.color}
        bg={pressed ? 'colorPalette.solid' : 'colorPalette.subtle'}
        color={pressed ? 'colorPalette.contrast' : 'colorPalette.fg'}
        borderWidth="1px"
        borderColor={pressed ? 'colorPalette.focusRing' : 'colorPalette.muted'}
        borderRadius="full"
        flexShrink={0}
        minW={0}
        px="2.5"
        focusVisibleRing="inside"
        data-overlay-trigger=""
        _hover={pressed ? { bg: 'colorPalette.solid' } : undefined}
        onClick={() => {
          focusAfterMove.current = age.name;
          onChange(pressed ? undefined : age.name);
        }}
      >
        {age.label}
      </Button>
    );
  }

  return (
    <Flex
      ref={group}
      role="group"
      aria-label="Filter games by age"
      dir="rtl"
      align="center"
      gap="1.5"
      minW={0}
    >
      {active && pill(active, true)}
      <ScrollFade
        edges={['left', 'right']}
        fadeSize={14}
        flex="1"
        viewportProps={{
          overflowX: 'auto',
          overflowY: 'hidden',
          scrollbarWidth: 'none',
          css: { scrollPaddingInline: '14px' },
        }}
      >
        <Flex gap="1.5" justify="flex-start">
          {ages.filter((age) => age !== active).map((age) => pill(age))}
        </Flex>
      </ScrollFade>
    </Flex>
  );
}
