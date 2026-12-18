import { z } from 'zod';

const MAX_INT = 2147483647;

const text = (label: string, max: number) =>
  z
    .string({ required_error: `${label} is required`, invalid_type_error: `${label} must be a string` })
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} must be at most ${max} characters`);

const ISO_LIKE = /^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/;

const dateField = z
  .string({ required_error: 'Date is required', invalid_type_error: 'Date must be a string' })
  .trim()
  .refine((v) => ISO_LIKE.test(v) && !Number.isNaN(Date.parse(v)), 'Date must be a valid ISO 8601 date-time')
  .transform((v) => new Date(v).toISOString());

const totalSeats = z
  .number({ required_error: 'Total seats is required', invalid_type_error: 'Total seats must be a number' })
  .int('Total seats must be an integer')
  .min(1, 'Total seats must be greater than 0')
  .max(1_000_000, 'Total seats must be at most 1000000');

const price = z
  .number({ required_error: 'Price is required', invalid_type_error: 'Price must be a number' })
  .min(0, 'Price must be 0 or greater')
  .max(99_999_999.99, 'Price is too large')
  .refine((v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-6, 'Price can have at most 2 decimal places');

const eventShape = {
  title: text('Title', 255),
  description: text('Description', 10000),
  category: text('Category', 100),
  date: dateField,
  location: text('Location', 255),
  total_seats: totalSeats,
  price,
};

export const createEventSchema = z.object(eventShape);

export const updateEventSchema = z
  .object(eventShape)
  .partial()
  .refine((obj) => Object.keys(obj).length > 0, 'At least one field is required to update');

export const idParamSchema = z.object({
  id: z
    .string()
    .refine((v) => /^[1-9]\d*$/.test(v) && Number(v) <= MAX_INT, 'Id must be a positive integer'),
});

export const listEventsQuerySchema = z.object({
  search: z
    .string({ invalid_type_error: 'Search must be a single string' })
    .trim()
    .max(255, 'Search must be at most 255 characters')
    .optional(),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
