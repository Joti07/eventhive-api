import { z } from 'zod';

export const createBookingSchema = z.object({
  event_id: z
    .number({ required_error: 'Event id is required', invalid_type_error: 'Event id must be a number' })
    .int('Event id must be an integer')
    .min(1, 'Event id must be a positive integer')
    .max(2147483647, 'Event id is too large'),
  tickets_booked: z
    .number({
      required_error: 'Tickets booked is required',
      invalid_type_error: 'Tickets booked must be a number',
    })
    .int('Tickets booked must be an integer')
    .min(1, 'Must be at least 1')
    .max(1_000_000, 'Must be at most 1000000'),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
