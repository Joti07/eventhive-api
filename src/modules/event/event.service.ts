import { withTransaction } from '../../config/db';
import { AppError } from '../../utils/AppError';
import { bookingRepository } from '../booking/booking.repository';
import { eventRepository } from './event.repository';
import { EventUpdateFields } from './event.types';
import { CreateEventInput, UpdateEventInput } from './event.validation';

export const eventService = {
  create(organizerId: number, input: CreateEventInput) {
    return eventRepository.create({ ...input, organizer_id: organizerId });
  },

  list(search?: string) {
    return eventRepository.findAll(search);
  },

  async getById(id: number) {
    const row = await eventRepository.findByIdWithOrganizer(id);
    if (!row) {
      throw new AppError(404, 'Event not found');
    }
    return {
      id: row.id,
      title: row.title,
      description: row.description,
      category: row.category,
      date: row.date,
      location: row.location,
      total_seats: row.total_seats,
      available_seats: row.available_seats,
      price: row.price,
      organizer_id: row.organizer_id,
      organizer: {
        id: row.organizer_id,
        name: row.organizer_name,
        email: row.organizer_email,
      },
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  },

  update(id: number, userId: number, input: UpdateEventInput) {
    return withTransaction(async (client) => {
      const event = await eventRepository.findByIdForUpdate(id, client);
      if (!event) throw new AppError(404, 'Event not found');
      if (event.organizer_id !== userId) {
        throw new AppError(403, 'You can only update your own events');
      }

      const fields: EventUpdateFields = { ...input };

      if (input.total_seats !== undefined) {
        const sold = await bookingRepository.countConfirmedTickets(id, client);
        const available = input.total_seats - sold;
        if (available < 0) {
          throw new AppError(
            400,
            `Total seats cannot be lower than the number of tickets already sold (${sold})`,
          );
        }
        fields.available_seats = available;
      }

      return eventRepository.update(id, fields, client);
    });
  },

  remove(id: number, userId: number) {
    return withTransaction(async (client) => {
      const event = await eventRepository.findByIdForUpdate(id, client);
      if (!event) throw new AppError(404, 'Event not found');
      if (event.organizer_id !== userId) {
        throw new AppError(403, 'You can only delete your own events');
      }

      if (await bookingRepository.hasConfirmedBookings(id, client)) {
        throw new AppError(400, 'Cannot delete an event that has confirmed bookings');
      }

      await eventRepository.deleteById(id, client);
    });
  },
};
