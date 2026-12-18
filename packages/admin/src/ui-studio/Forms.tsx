import {
  InputGroup,
  InputRightAddon,
} from '@muminbook/web/ui/forms/InputGroup';
import { PasswordInput } from '@muminbook/web/ui/forms/PasswordInput';
import { XDate } from '@muminbook/web/ui/forms/XDate';
import { XNativeSelectIndicator } from '@muminbook/web/ui/forms/XNativeSelectIndicator';
import { XRadioCard } from '@muminbook/web/ui/forms/XRadioCard';
import { XSlider } from '@muminbook/web/ui/forms/XSlider';
import { XSearch } from '@muminbook/web/ui/XSearch';
import {
  Button,
  Checkbox,
  Field,
  Flex,
  Input,
  NativeSelect,
  RadioCard,
  Stack,
  Text,
} from '@chakra-ui/react';
import { useState } from 'react';

export function Inputs() {
  const [password, setPassword] = useState('muminbook');
  const [email, setEmail] = useState('reader');
  const invalid = !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
  return (
    <Stack gap={3} w="full">
      <Field.Root>
        <Field.Label>Study title</Field.Label>
        <Input placeholder="Enter a title" size="sm" />
      </Field.Root>
      <Field.Root>
        <Field.Label>File name</Field.Label>
        <InputGroup>
          <Input defaultValue="Study notes" />
          <InputRightAddon>.txt</InputRightAddon>
        </InputGroup>
      </Field.Root>
      <Field.Root invalid={invalid}>
        <Field.Label>Example email</Field.Label>
        <Input
          type="email"
          size="sm"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <Field.ErrorText>Enter a complete email address.</Field.ErrorText>
      </Field.Root>
      <Field.Root>
        <Field.Label>Example password</Field.Label>
        <PasswordInput
          size="sm"
          autoComplete="off"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </Field.Root>
      <Field.Root disabled>
        <Field.Label>Read-only ID</Field.Label>
        <Input size="sm" value="studio-demo" readOnly />
      </Field.Root>
      <XSearch size="sm" placeholder="Try the clearable search" closeOnMobile />
    </Stack>
  );
}

export function SelectionControls() {
  return (
    <Stack gap={4} w="full">
      <Flex wrap="wrap" gap={4}>
        <Checkbox.Root defaultChecked>
          <Checkbox.HiddenInput />
          <Checkbox.Control>
            <Checkbox.Indicator />
          </Checkbox.Control>
          <Checkbox.Label>Include notes</Checkbox.Label>
        </Checkbox.Root>
        <Checkbox.Root disabled>
          <Checkbox.HiddenInput />
          <Checkbox.Control>
            <Checkbox.Indicator />
          </Checkbox.Control>
          <Checkbox.Label>Disabled</Checkbox.Label>
        </Checkbox.Root>
      </Flex>
      <RadioCard.Root defaultValue="list" display="grid" gap={2}>
        <RadioCard.Label>Library layout</RadioCard.Label>
        <XRadioCard value="list" label="List" />
        <XRadioCard value="grid" label="Grid" />
      </RadioCard.Root>
      <Field.Root>
        <Field.Label>Reading progress</Field.Label>
        <XSlider
          aria-label={['Reading progress']}
          defaultValue={[40]}
          colorPalette="teal"
          size="sm"
          w="full"
        />
      </Field.Root>
      <Field.Root>
        <Field.Label>Sort by</Field.Label>
        <NativeSelect.Root size="sm">
          <NativeSelect.Field defaultValue="recent">
            <option value="recent">Recently opened</option>
            <option value="title">Title</option>
          </NativeSelect.Field>
          <XNativeSelectIndicator />
        </NativeSelect.Root>
      </Field.Root>
      <XDate label="Sample date" />
    </Stack>
  );
}

export function FormPattern() {
  const [title, setTitle] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [saved, setSaved] = useState('');
  const invalid = submitted && !title.trim();
  return (
    <Stack asChild w="full" gap={3}>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          setSubmitted(true);
          setSaved(title.trim());
        }}
      >
        <Field.Root required invalid={invalid}>
          <Field.Label>
            Collection name
            <Field.RequiredIndicator />
          </Field.Label>
          <Input
            size="sm"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
          <Field.ErrorText>Enter a collection name.</Field.ErrorText>
        </Field.Root>
        <Flex gap={2} wrap="wrap">
          <Button type="submit" size="sm">
            Save collection
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setTitle('');
              setSubmitted(false);
              setSaved('');
            }}
          >
            Reset
          </Button>
        </Flex>
        <Text role="status" fontSize="sm">
          {saved ? `Saved “${saved}”.` : ''}
        </Text>
      </form>
    </Stack>
  );
}
