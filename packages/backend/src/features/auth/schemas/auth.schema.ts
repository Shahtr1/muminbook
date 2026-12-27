import { z } from 'zod';
import { validateUserText } from '@muminbook/core';
import GenderType from '../../account/genderType.js';

export const emailSchema = z.string().email().min(1).max(255);
const passwordSchema = z.string().min(6).max(255);
const newPasswordSchema = passwordSchema.refine(
  (value) => Buffer.byteLength(value, 'utf8') <= 72,
  'Use a password no longer than 72 UTF-8 bytes'
);
export const genderSchema = z.enum(GenderType, {
  message: "Gender must be 'Male' or 'Female'",
});

export const accountNameSchema = (label: string) =>
  z
    .string()
    .superRefine((value, context) => {
      const message = validateUserText(value, { label, maxLength: 50 });
      if (message) context.addIssue({ code: 'custom', message });
    })
    .transform((value) => value.trim())
    .pipe(z.string().min(2, `${label} must be at least 2 characters long.`));

export const loginSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  userAgent: z
    .string()
    .transform(
      (value) =>
        value
          .slice(0, 512)
          .replace(/[\p{Cc}\p{Cf}]/gu, '')
          .trim() || undefined
    )
    .optional(),
});

export const registerSchema = loginSchema
  .extend({
    password: newPasswordSchema,
    invitationCode: z
      .string()
      .regex(/^[a-f0-9]{64}$/)
      .optional(),
    confirmPassword: z
      .string()
      .min(6, { message: 'Password must be at least 6 characters long' })
      .max(255, { message: 'Password cannot exceed 255 characters' }),

    firstname: accountNameSchema('First name'),
    lastname: accountNameSchema('Last name'),

    dateOfBirth: z
      .number()
      .refine(
        (value) =>
          Number.isFinite(new Date(value).getTime()) && value < Date.now(),
        'Enter a valid date in the past'
      )
      .transform((val) => new Date(val)),

    gender: genderSchema,
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const verificationCodeSchema = z.string().regex(/^[a-f0-9]{64}$/);

export const resetPasswordSchema = z.object({
  password: newPasswordSchema,
  verificationCode: verificationCodeSchema,
});
