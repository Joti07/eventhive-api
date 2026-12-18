import { Queryable, pool } from '../../config/db';
import { Role, User, UserWithPassword } from './auth.types';

const PUBLIC_COLUMNS = 'id, name, email, role, created_at, updated_at';

export const authRepository = {
  async findByEmail(email: string, db: Queryable = pool): Promise<UserWithPassword | null> {
    const { rows } = await db.query<UserWithPassword>(
      `SELECT ${PUBLIC_COLUMNS}, password FROM users WHERE email = $1`,
      [email],
    );
    return rows[0] ?? null;
  },

  async create(
    input: { name: string; email: string; password: string; role: Role },
    db: Queryable = pool,
  ): Promise<User> {
    const { rows } = await db.query<User>(
      `INSERT INTO users (name, email, password, role)
       VALUES ($1, $2, $3, $4)
       RETURNING ${PUBLIC_COLUMNS}`,
      [input.name, input.email, input.password, input.role],
    );
    return rows[0];
  },
};
