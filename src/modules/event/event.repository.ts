import { Queryable, pool } from '../../config/db';
import { CreateEventData, EventRow, EventUpdateFields, EventWithOrganizerRow } from './event.types';

const COLUMNS =
  'id, title, description, category, date, location, total_seats, available_seats, price, organizer_id, created_at, updated_at';

// Whitelist of columns that may appear in a dynamic UPDATE (values are always parameterized)
const UPDATABLE_COLUMNS = [
  'title',
  'description',
  'category',
  'date',
  'location',
  'total_seats',
  'available_seats',
  'price',
] as const;

const escapeLike = (value: string): string => value.replace(/[\\%_]/g, (c) => `\\${c}`);

export const eventRepository = {
  async create(data: CreateEventData, db: Queryable = pool): Promise<EventRow> {
    const { rows } = await db.query<EventRow>(
      `INSERT INTO events
         (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
       VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
       RETURNING ${COLUMNS}`,
      [
        data.title,
        data.description,
        data.category,
        data.date,
        data.location,
        data.total_seats,
        data.price,
        data.organizer_id,
      ],
    );
    return rows[0];
  },

  async findAll(search?: string, db: Queryable = pool): Promise<EventRow[]> {
    if (search) {
      const { rows } = await db.query<EventRow>(
        `SELECT ${COLUMNS} FROM events
         WHERE title ILIKE $1 OR description ILIKE $1
         ORDER BY created_at DESC, id DESC`,
        [`%${escapeLike(search)}%`],
      );
      return rows;
    }
    const { rows } = await db.query<EventRow>(
      `SELECT ${COLUMNS} FROM events ORDER BY created_at DESC, id DESC`,
    );
    return rows;
  },

  async findByIdWithOrganizer(id: number, db: Queryable = pool): Promise<EventWithOrganizerRow | null> {
    const { rows } = await db.query<EventWithOrganizerRow>(
      `SELECT e.id, e.title, e.description, e.category, e.date, e.location, e.total_seats,
              e.available_seats, e.price, e.organizer_id, e.created_at, e.updated_at,
              u.name AS organizer_name, u.email AS organizer_email
       FROM events e
       JOIN users u ON u.id = e.organizer_id
       WHERE e.id = $1`,
      [id],
    );
    return rows[0] ?? null;
  },

  /** Row-locks the event; use inside a transaction to prevent overselling / races. */
  async findByIdForUpdate(id: number, db: Queryable = pool): Promise<EventRow | null> {
    const { rows } = await db.query<EventRow>(
      `SELECT ${COLUMNS} FROM events WHERE id = $1 FOR UPDATE`,
      [id],
    );
    return rows[0] ?? null;
  },

  async update(id: number, fields: EventUpdateFields, db: Queryable = pool): Promise<EventRow> {
    const keys = UPDATABLE_COLUMNS.filter((key) => fields[key] !== undefined);
    const setClauses = keys.map((key, index) => `${key} = $${index + 1}`);
    const values: unknown[] = keys.map((key) => fields[key]);
    values.push(id);

    const { rows } = await db.query<EventRow>(
      `UPDATE events
       SET ${setClauses.join(', ')}, updated_at = NOW()
       WHERE id = $${values.length}
       RETURNING ${COLUMNS}`,
      values,
    );
    return rows[0];
  },

  /** Adds `delta` (may be negative) to available_seats. */
  async adjustAvailableSeats(id: number, delta: number, db: Queryable = pool): Promise<EventRow> {
    const { rows } = await db.query<EventRow>(
      `UPDATE events
       SET available_seats = available_seats + $2::int, updated_at = NOW()
       WHERE id = $1
       RETURNING ${COLUMNS}`,
      [id, delta],
    );
    return rows[0];
  },

  async deleteById(id: number, db: Queryable = pool): Promise<void> {
    await db.query('DELETE FROM events WHERE id = $1', [id]);
  },
};
