import { z } from 'zod';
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

export const loginSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  userAgent: z.string().optional(),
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

    firstname: z
      .string()
      .min(2, { message: 'First name must be at least 2 characters long' })
      .max(50, { message: 'First name cannot exceed 50 characters' }),

    lastname: z
      .string()
      .min(2, { message: 'Last name must be at least 2 characters long' })
      .max(50, { message: 'Last name cannot exceed 50 characters' }),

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
