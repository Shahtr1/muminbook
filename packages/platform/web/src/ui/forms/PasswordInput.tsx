import { chakra, Input, type InputProps } from '@chakra-ui/react';
import { useState } from 'react';
import { InputGroup, InputRightElement } from './InputGroup';
import { PasswordVisibilityIcon } from './PasswordVisibilityIcon';

type PasswordInputProps = Omit<InputProps, 'type' | 'value'> & {
  value: string;
};

export const PasswordInput = ({ value, ...props }: PasswordInputProps) => {
  const [visible, setVisible] = useState(false);
  const toggleWidth = 10;

  return (
    <InputGroup>
      <Input
        {...props}
        type={visible ? 'text' : 'password'}
        value={value}
        css={{
          // Keep the end padding when the responsive input size changes.
          '&&': { paddingInlineEnd: value ? toggleWidth : undefined },
          '&::-ms-reveal': { display: 'none' },
        }}
      />
      {value && (
        <InputRightElement width={toggleWidth} height="100%">
          <chakra.button
            type="button"
            aria-label={visible ? 'Hide password' : 'Show password'}
            display="grid"
            placeItems="center"
            width="100%"
            height="100%"
            cursor="pointer"
            focusVisibleRing="inside"
            onClick={() => setVisible(!visible)}
          >
            <PasswordVisibilityIcon show={visible} />
          </chakra.button>
        </InputRightElement>
      )}
    </InputGroup>
  );
};
