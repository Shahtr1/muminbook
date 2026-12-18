import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import {
  Box,
  Button,
  Flex,
  HStack,
  Image,
  Input,
  Link as ChakraLink,
  RadioCard,
  Stack,
  Text,
  Field,
} from '@chakra-ui/react';
import { PasswordInput } from '@muminbook/web/ui/forms/PasswordInput';

import { DarkModeToggle } from '@/app/platform/DarkModeToggle';
import { XDate } from '@muminbook/web/ui/forms/XDate';
import { XRadioCard } from '@muminbook/web/ui/forms/XRadioCard';
import { XAlert } from '@muminbook/web/ui/XAlert';
import { register } from '@/features/auth/auth.service';
import { useSemanticColors } from '@muminbook/web/ui/theme/hooks/useSemanticColors';
import { BackendWaitMessage } from '@/app/BackendWaitMessage';

const Register = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const invitationCode = params.get('invite') ?? undefined;
  const [firstname, setFirstname] = useState('');
  const [lastname, setLastname] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState('');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [errorMessage, setErrorMessage] = useState('');

  const { surface, border, text, brand } = useSemanticColors();

  const { mutate: createAccount, isPending } = useMutation({
    mutationFn: register,
    onSuccess: () => {
      navigate('/', { replace: true });
    },
    onError: ({ errors, message }) => {
      if (errors && errors.length > 0) {
        const errorMap = {};
        errors.forEach((err) => {
          errorMap[err.path] = err.message;
        });
        setErrors(errorMap);
        if (errorMap['invitationCode'])
          setErrorMessage(
            'This invitation link is invalid. Ask for a new invitation.'
          );
      } else if (message) {
        setErrorMessage(message);
      }
    },
  });

  const processAndRegister = () => {
    setErrors({});
    setErrorMessage('');

    createAccount({
      firstname,
      lastname,
      email,
      password,
      confirmPassword,
      dateOfBirth,
      gender,
      invitationCode,
    });
  };

  const handleDateChange = (timestamp) => {
    if (timestamp) {
      setDateOfBirth(timestamp);
      removeError('dateOfBirth');
    }
  };

  const removeError = (field) => {
    if (field) {
      setErrors((error) => {
        if (!error[field]) return error;
        delete error[field];
        return error;
      });
    }
  };

  const isDisabled =
    !firstname ||
    !lastname ||
    !dateOfBirth ||
    !email ||
    !gender ||
    gender === 'custom' ||
    password.length < 6 ||
    password !== confirmPassword;

  return (
    <>
      <DarkModeToggle position="absolute" inset="10px 20px auto auto" />
      <Flex
        minH="100dvh"
        align="center"
        justify="center"
        py={{ base: 4, md: 6 }}
      >
        <Stack gap={8} align="center">
          <Image
            fit="fill"
            cursor="pointer"
            w={{ base: 150, md: 200 }}
            src="/images/logos/logo-text.png"
            alt="Muminbook Logo"
            onClick={() => navigate('/')}
          />

          <Stack
            rounded="sm"
            bg={surface.elevated}
            boxShadow="md"
            p={3}
            minW={{ base: 300, sm: 400 }}
            maxW={{ base: 300, sm: 400 }}
            gap={2}
          >
            {errorMessage && (
              <XAlert status="error" message={errorMessage}></XAlert>
            )}
            {invitationCode && (
              <Text fontSize="sm">
                Use the email address that received your Muminbook invitation.
              </Text>
            )}
            <Flex gap={1}>
              <Field.Root id="firstname" invalid={!!errors?.firstname}>
                <Input
                  autoFocus
                  value={firstname}
                  onChange={(e) => {
                    setFirstname(e.target.value);
                    removeError('firstname');
                  }}
                  placeholder="Firstname"
                  size={{ base: 'sm', md: 'md' }}
                />
                <Field.ErrorText>{errors?.firstname}</Field.ErrorText>
              </Field.Root>
              <Field.Root id="lastname" invalid={!!errors?.lastname}>
                <Input
                  value={lastname}
                  onChange={(e) => {
                    setLastname(e.target.value);
                    removeError('lastname');
                  }}
                  placeholder="Lastname"
                  size={{ base: 'sm', md: 'md' }}
                />
                <Field.ErrorText>{errors?.lastname}</Field.ErrorText>
              </Field.Root>
            </Flex>

            <XDate
              onDateChange={handleDateChange}
              errorMessage={errors?.dateOfBirth}
              label="Date of birth"
            />

            <Field.Root id="gender" invalid={!!errors?.gender}>
              <Field.Label
                id="gender-label"
                fontSize={{ base: 'xs', md: 'sm' }}
              >
                Gender
              </Field.Label>
              <RadioCard.Root
                aria-labelledby="gender-label"
                invalid={!!errors?.gender}
                onValueChange={({ value }) => {
                  setGender(value ?? '');
                  if (value !== 'custom') removeError('gender');
                }}
                w="100%"
              >
                <HStack gap="1" justifyContent="space-between">
                  <XRadioCard
                    hasError={!!errors?.gender}
                    value="male"
                    label="Male"
                  />
                  <XRadioCard
                    hasError={!!errors?.gender}
                    value="female"
                    label="Female"
                  />
                  <XRadioCard
                    hasError={!!errors?.gender}
                    value="custom"
                    label="Custom"
                  />
                </HStack>
              </RadioCard.Root>
              <Field.ErrorText>{errors?.gender}</Field.ErrorText>
            </Field.Root>
            {gender === 'custom' && (
              <Stack
                role="status"
                gap={2}
                p={3}
                bg={surface.base}
                color={text.primary}
                borderWidth="1px"
                borderColor={border.default}
                borderInlineStartWidth="3px"
                borderInlineStartColor={brand.primary}
                rounded="md"
                fontSize="xs"
              >
                <Box>
                  <Text fontWeight="semibold" fontSize="sm">
                    A reminder from the Qur’an
                  </Text>
                  <Text opacity={0.85} mt={1}>
                    Please select Male or Female to continue.
                  </Text>
                </Box>
                <Box as="blockquote">
                  <Text fontWeight="medium" lineHeight="tall">
                    “He creates the two mates - the male and female”
                  </Text>
                  <ChakraLink
                    href="https://quran.com/an-najm/45/translations/en-sahih-international"
                    target="_blank"
                    rel="noopener noreferrer"
                    fontWeight="semibold"
                    color={brand.dark}
                    mt={1}
                  >
                    An-Najm 53:45
                  </ChakraLink>
                </Box>
                <Box borderTopWidth="1px" borderColor={border.default} pt={2}>
                  <Text opacity={0.85} mb={1}>
                    The Qur’an relates Satan’s words:
                  </Text>
                  <Box as="blockquote">
                    <Text fontWeight="medium" lineHeight="tall">
                      “I will command them so they will change the creation of
                      Allāh.”
                    </Text>
                    <ChakraLink
                      href="https://quran.com/an-nisa/119?translations=20"
                      target="_blank"
                      rel="noopener noreferrer"
                      fontWeight="semibold"
                      color={brand.dark}
                      mt={1}
                    >
                      An-Nisa 4:119
                    </ChakraLink>
                  </Box>
                </Box>
                <Text opacity={0.85}>Saheeh International translation</Text>
              </Stack>
            )}

            <Field.Root id="email" invalid={!!errors?.email}>
              <Input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  removeError('email');
                }}
                placeholder="Email address"
                size={{ base: 'sm', md: 'md' }}
              />
              <Field.ErrorText>{errors?.email}</Field.ErrorText>
            </Field.Root>

            <Field.Root id="password" invalid={!!errors?.password}>
              <PasswordInput
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  removeError('password');
                }}
                placeholder="New password"
                size={{ base: 'sm', md: 'md' }}
              />
              <Field.ErrorText>{errors?.password}</Field.ErrorText>
            </Field.Root>

            <Field.Root
              id="confirmPassword"
              invalid={!!errors?.confirmPassword}
            >
              <PasswordInput
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  removeError('confirmPassword');
                }}
                placeholder="Confirm password"
                size={{ base: 'sm', md: 'md' }}
                onKeyDown={(e) => e.key === 'Enter' && processAndRegister()}
              />
              <Field.ErrorText>{errors?.confirmPassword}</Field.ErrorText>
            </Field.Root>
            <Text fontSize="xs" color="text.secondary">
              Authorized administrators can access your account information and
              may review stored content, including content you haven’t shared.
            </Text>
            <Text fontSize="xs" mx="auto">
              By clicking Sign Up, you agree to our{' '}
              <ChakraLink fontWeight="semibold" asChild>
                <Link to="/terms">Terms & Acceptable Use</Link>
              </ChakraLink>
              ,{' '}
              <ChakraLink fontWeight="semibold" asChild>
                <Link to="/privacy-policy">Privacy Policy</Link>
              </ChakraLink>
              , and{' '}
              <ChakraLink fontWeight="semibold" asChild>
                <Link to="/cookies">Cookies & Browser Storage</Link>
              </ChakraLink>
              .
            </Text>

            <Button
              my={2}
              disabled={isDisabled}
              loading={isPending}
              onClick={processAndRegister}
              size={{ base: 'sm', md: 'md' }}
              width={150}
              mx="auto"
            >
              Sign Up
            </Button>
            {isPending && <BackendWaitMessage />}

            <Text textAlign="center" fontSize="sm">
              Already have an account?{' '}
              <ChakraLink asChild>
                <Link to="/login">Sign in</Link>
              </ChakraLink>
            </Text>
          </Stack>
        </Stack>
      </Flex>
    </>
  );
};

export default Register;
