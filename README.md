# 🎉 EventHive API

Event & ticket booking backend: organizers publish events, attendees book tickets against a seat-count inventory.

- **Live URL:** [`https://eventhive-api-ib9n.onrender.com`](https://eventhive-api-ib9n.onrender.com)
- **Interview video:** `<your Google Drive / YouTube (unlisted) link>`

## Tech stack

Node.js 22 · TypeScript (strict) · Express 5 · PostgreSQL (`pg` Pool, raw parameterized SQL, no ORM) · bcrypt · jsonwebtoken · Zod

## Architecture

Feature-based layered modules: `route → controller → service → repository`. Only repositories run SQL.
Multi-step operations (booking, cancelling, updating seats, deleting) run in a transaction (`withTransaction`) with `SELECT ... FOR UPDATE` row locks on the event, so concurrent requests can't oversell seats.

```
src/
├── app.ts / server.ts
├── config/        env.ts, db.ts (Pool + withTransaction)
├── middleware/    auth (authenticate, authorize), validate (Zod), error (central handler)
├── utils/         AppError, response helper, getUser
├── types/         express.d.ts (req.user)
└── modules/
    ├── auth/      route, controller, service, repository, validation, types
    ├── event/
    └── booking/
schema.sql
```

## Setup

```bash
npm install
cp .env.example .env            # fill in DATABASE_URL and JWT_SECRET
psql "$DATABASE_URL" -f schema.sql
npm run dev                     # development (tsx watch)
npm run build && npm start      # production
```

### Environment variables (`.env.example`)

| Name | Example |
| --- | --- |
| `PORT` | `5000` |
| `DATABASE_URL` | `postgresql://user:password@host:5432/eventhive?sslmode=require` |
| `JWT_SECRET` | long random string |
| `JWT_EXPIRES_IN` | `7d` |

### Deployment (Render + Neon)

1. Create a Neon (or Supabase/Aiven) database and run `schema.sql` against it.
2. On Render create a Web Service from the repo: build `npm install && npm run build`, start `npm start`.
3. Add the four environment variables above.

## Authentication

JWT payload `{ id, role }`. Send `Authorization: Bearer <token>` or `Authorization: <token>`.
Missing/invalid/expired token → `401`; wrong role → `403`.

## Endpoints

All responses: `{ success, message, data }`. Errors: `{ success: false, message, errors? }`.

| # | Method & path | Access | Notes |
| - | --- | --- | --- |
| 1 | `POST /api/v1/auth/signup` | Public | `name, email, password, role?` (default `attendee`) → 201 / 400 / 409 |
| 2 | `POST /api/v1/auth/login` | Public | → `{ token, user }` / 400 / 401 |
| 3 | `POST /api/v1/events` | organizer | `title, description, category, date, location, total_seats, price` → 201 |
| 4 | `GET /api/v1/events?search=` | Public | `ILIKE` on title/description, newest first |
| 5 | `GET /api/v1/events/:id` | Public | includes `organizer { id, name, email }` |
| 6 | `PATCH /api/v1/events/:id` | owner organizer | partial update; `available_seats = total_seats - sold`; 400 if negative |
| 7 | `DELETE /api/v1/events/:id` | owner organizer | 400 if confirmed bookings exist |
| 8 | `POST /api/v1/bookings` | any authenticated | `event_id, tickets_booked`; organizer on own event → 403; past event / not enough seats → 400 |
| 9 | `GET /api/v1/bookings` | any authenticated | own bookings, newest first, nested `event` |
| 10 | `PATCH /api/v1/bookings/:id/cancel` | booking owner | 404 → 403 → 409 (already cancelled) → 400 (event passed) |

### Business rules

- `total_price = tickets_booked × event.price` (exact `NUMERIC` math in SQL).
- Booking decrements `available_seats`; cancelling returns the seats.
- Changing `price` affects only future bookings.
- `:id` routes check existence (`404`) before ownership (`403`).
- Passwords are bcrypt-hashed (10 rounds) and never returned.
