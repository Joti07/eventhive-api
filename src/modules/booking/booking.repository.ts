import { Queryable, pool } from '../../config/db';
import { BookingRow, BookingWithEventRow } from './booking.types';

const COLUMNS = 'id, event_id, attendee_id, tickets_booked, total_price, status, created_at, updated_at';

export const bookingRepository = {
  /** total_price = event.price * tickets, computed in SQL with exact NUMERIC arithmetic. */
  async create(
    data: { event_id: number; attendee_id: number; tickets_booked: number },
    db: Queryable = pool,
  ): Promise<BookingRow> {
    const { rows } = await db.query<BookingRow>(
      `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price)
       SELECT e.id, $2::int, $3::int, e.price * $3::int
       FROM events e
       WHERE e.id = $1::int
       RETURNING ${COLUMNS}`,
      [data.event_id, data.attendee_id, data.tickets_booked],
    );
    return rows[0];
  },

  async findByAttendeeWithEvent(attendeeId: number, db: Queryable = pool): Promise<BookingWithEventRow[]> {
    const { rows } = await db.query<BookingWithEventRow>(
      `SELECT b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
              e.id AS event_id, e.title AS event_title, e.date AS event_date, e.location AS event_location
       FROM bookings b
       JOIN events e ON e.id = b.event_id
       WHERE b.attendee_id = $1
       ORDER BY b.created_at DESC, b.id DESC`,
      [attendeeId],
    );
    return rows;
  },

  async findByIdForUpdate(id: number, db: Queryable = pool): Promise<BookingRow | null> {
    const { rows } = await db.query<BookingRow>(
      `SELECT ${COLUMNS} FROM bookings WHERE id = $1 FOR UPDATE`,
      [id],
    );
    return rows[0] ?? null;
  },

  async markCancelled(id: number, db: Queryable = pool): Promise<BookingRow> {
    const { rows } = await db.query<BookingRow>(
      `UPDATE bookings SET status = 'cancelled', updated_at = NOW()
       WHERE id = $1
       RETURNING ${COLUMNS}`,
      [id],
    );
    return rows[0];
  },

  async countConfirmedTickets(eventId: number, db: Queryable = pool): Promise<number> {
    const { rows } = await db.query<{ sold: number }>(
      `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
       FROM bookings
       WHERE event_id = $1 AND status = 'confirmed'`,
      [eventId],
    );
    return rows[0].sold;
  },

  async hasConfirmedBookings(eventId: number, db: Queryable = pool): Promise<boolean> {
    const { rows } = await db.query<{ exists: boolean }>(
      `SELECT EXISTS (
         SELECT 1 FROM bookings WHERE event_id = $1 AND status = 'confirmed'
       ) AS exists`,
      [eventId],
    );
    return rows[0].exists;
  },
};
