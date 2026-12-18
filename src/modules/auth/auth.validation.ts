import { z } from 'zod';

const email = z
  .string({ required_error: 'Email is required', invalid_type_error: 'Email must be a string' })
  .trim()
  .toLowerCase()
  .email('Invalid email address')
  .max(255, 'Email must be at most 255 characters');

export const signupSchema = z.object({
  name: z
    .string({ required_error: 'Name is required', invalid_type_error: 'Name must be a string' })
    .trim()
    .min(1, 'Name is required')
    .max(255, 'Name must be at most 255 characters'),
  email,
  password: z
    .string({ required_error: 'Password is required', invalid_type_error: 'Password must be a string' })
    .min(6, 'Password must be at least 6 characters')
    .max(72, 'Password must be at most 72 characters'),
  role: z
    .enum(['attendee', 'organizer'], {
      errorMap: () => ({ message: "Role must be either 'attendee' or 'organizer'" }),
    })
    .default('attendee'),
});

export const loginSchema = z.object({
  email,
  password: z
    .string({ required_error: 'Password is required', invalid_type_error: 'Password must be a string' })
    .min(1, 'Password is required'),
});

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
