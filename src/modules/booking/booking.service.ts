import { pool, withTransaction } from '../../config/db';
import { AppError } from '../../utils/AppError';
import { eventRepository } from '../event/event.repository';
import { bookingRepository } from './booking.repository';
import { CreateBookingInput } from './booking.validation';

const hasPassed = (date: Date): boolean => new Date(date).getTime() <= Date.now();

export const bookingService = {
  book(userId: number, input: CreateBookingInput) {
    return withTransaction(async (client) => {
      // Lock the event row so concurrent bookings can't oversell seats
      const event = await eventRepository.findByIdForUpdate(input.event_id, client);
      if (!event) throw new AppError(404, 'Event not found');

      if (event.organizer_id === userId) {
        throw new AppError(403, 'Organizers cannot book tickets for their own events');
      }
      if (hasPassed(event.date)) {
        throw new AppError(400, 'This event has already passed');
      }
      if (event.available_seats < input.tickets_booked) {
        throw new AppError(400, 'Insufficient available seats for this event');
      }

      const booking = await bookingRepository.create(
        { event_id: event.id, attendee_id: userId, tickets_booked: input.tickets_booked },
        client,
      );
      await eventRepository.adjustAvailableSeats(event.id, -input.tickets_booked, client);
      return booking;
    });
  },

  async listMine(userId: number) {
    const rows = await bookingRepository.findByAttendeeWithEvent(userId, pool);
    return rows.map((row) => ({
      id: row.id,
      event: {
        id: row.event_id,
        title: row.event_title,
        date: row.event_date,
        location: row.event_location,
      },
      tickets_booked: row.tickets_booked,
      total_price: row.total_price,
      status: row.status,
      created_at: row.created_at,
    }));
  },

  cancel(userId: number, bookingId: number) {
    return withTransaction(async (client) => {
      const booking = await bookingRepository.findByIdForUpdate(bookingId, client);
      if (!booking) throw new AppError(404, 'Booking not found');
      if (booking.attendee_id !== userId) {
        throw new AppError(403, 'You can only cancel your own bookings');
      }
      if (booking.status === 'cancelled') {
        throw new AppError(409, 'Booking is already cancelled');
      }

      const event = await eventRepository.findByIdForUpdate(booking.event_id, client);
      if (!event) throw new AppError(404, 'Event not found');
      if (hasPassed(event.date)) {
        throw new AppError(400, 'Cannot cancel a booking after the event has started');
      }

      const cancelled = await bookingRepository.markCancelled(booking.id, client);
      await eventRepository.adjustAvailableSeats(event.id, booking.tickets_booked, client);
      return cancelled;
    });
  },
};
