import { Tooltip } from '@muminbook/web/ui/tooltip';
import { XNativeSelectIndicator } from '@muminbook/web/ui/forms/XNativeSelectIndicator';
import { StarIcon } from '@muminbook/web/ui/icons/chakraIcons';
import system from '@muminbook/web/ui/theme/system';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Flex,
  IconButton,
  NativeSelect,
  Stack,
  Text,
  type ButtonProps,
} from '@chakra-ui/react';
import { useState } from 'react';

const buttonVariants = Object.keys(
  system.getRecipe('button').variants.variant
) as ButtonProps['variant'][];
const buttonSizes = Object.keys(
  system.getRecipe('button').variants.size
) as ButtonProps['size'][];

export function Buttons() {
  const [size, setSize] = useState<ButtonProps['size']>('sm');
  const [selected, setSelected] = useState(false);
  const [lastClicked, setLastClicked] = useState('');
  return (
    <Stack gap={4} w="full">
      <NativeSelect.Root size="sm" w="auto" alignSelf="start">
        <NativeSelect.Field
          aria-label="Button size"
          value={String(size)}
          onChange={(event) =>
            setSize(event.target.value as ButtonProps['size'])
          }
        >
          {buttonSizes.map((size) => (
            <option key={String(size)} value={String(size)}>
              {String(size)}
            </option>
          ))}
        </NativeSelect.Field>
        <XNativeSelectIndicator />
      </NativeSelect.Root>
      <Flex wrap="wrap" align="center" gap={2}>
        {buttonVariants.map((variant) => (
          <Button
            key={String(variant)}
            variant={variant}
            size={size}
            textTransform="capitalize"
            onClick={() => setLastClicked(String(variant))}
          >
            {String(variant)}
          </Button>
        ))}
      </Flex>
      <Flex wrap="wrap" align="center" gap={2}>
        <Button size="sm" disabled>
          Disabled
        </Button>
        <Button size="sm" loading loadingText="Loading">
          Loading
        </Button>
        <Button
          size="sm"
          variant={selected ? 'solid' : 'outline'}
          aria-pressed={selected}
          onClick={() => setSelected(!selected)}
        >
          {selected ? 'Selected' : 'Select'}
        </Button>
        <Tooltip content="Add to favorites" showArrow>
          <IconButton
            aria-label="Add to favorites"
            variant="ghost"
            size="sm"
            onClick={() => setLastClicked('favorite')}
          >
            <StarIcon />
          </IconButton>
        </Tooltip>
      </Flex>
      <Text fontSize="sm" role="status">
        {lastClicked
          ? `Activated ${lastClicked}.`
          : 'Hover, press or tab to a button to explore its states.'}
      </Text>
    </Stack>
  );
}

export function DisplayComponents() {
  const [saved, setSaved] = useState(false);
  return (
    <Stack gap={3} w="full">
      <Flex gap={2} wrap="wrap">
        {(['solid', 'subtle', 'outline', 'surface'] as const).map((variant) => (
          <Badge key={variant} variant={variant} colorPalette="teal">
            {variant}
          </Badge>
        ))}
      </Flex>
      <Card.Root size="sm" variant="outline">
        <Card.Body gap={3}>
          <Flex gap={3} align="center">
            <Avatar.Root size="sm">
              <Avatar.Fallback name="Amina Khan" />
            </Avatar.Root>
            <Stack gap={0}>
              <Card.Title fontSize="md">Study journal</Card.Title>
              <Card.Description>Amina Khan</Card.Description>
            </Stack>
          </Flex>
          <Text fontSize="sm">
            A space for reading reflections and saved references.
          </Text>
        </Card.Body>
        <Card.Footer>
          <Button
            size="sm"
            variant="outline"
            aria-pressed={saved}
            onClick={() => setSaved(!saved)}
          >
            {saved ? 'Saved' : 'Save journal'}
          </Button>
        </Card.Footer>
      </Card.Root>
    </Stack>
  );
}
