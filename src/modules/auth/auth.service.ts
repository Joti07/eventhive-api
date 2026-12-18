import bcrypt from 'bcrypt';
import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../../config/env';
import { AppError } from '../../utils/AppError';
import { authRepository } from './auth.repository';
import { LoginInput, SignupInput } from './auth.validation';

const SALT_ROUNDS = 10; // spec: between 8 and 12

// Used to keep login timing similar when the email does not exist
const DUMMY_HASH = bcrypt.hashSync('eventhive-dummy-password', SALT_ROUNDS);

export const authService = {
  async signup(input: SignupInput) {
    const existing = await authRepository.findByEmail(input.email);
    if (existing) {
      throw new AppError(409, 'Email is already registered');
    }

    const hashed = await bcrypt.hash(input.password, SALT_ROUNDS);
    // password is never returned: repository returns only public columns
    return authRepository.create({
      name: input.name,
      email: input.email,
      password: hashed,
      role: input.role,
    });
  },

  async login(input: LoginInput) {
    const user = await authRepository.findByEmail(input.email);
    const hash = user ? user.password : DUMMY_HASH;
    const matches = await bcrypt.compare(input.password, hash);

    if (!user || !matches) {
      throw new AppError(401, 'Invalid email or password');
    }

    const token = jwt.sign({ id: user.id, role: user.role }, env.JWT_SECRET, {
      expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
      algorithm: 'HS256',
    });

    return {
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    };
  },
};
