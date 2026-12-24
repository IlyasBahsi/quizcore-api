import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service.js';
import { UserRole } from '../users/user.schema.js';
import type { UserView } from '../users/user.types.js';

const BCRYPT_ROUNDS = 12;
const DUMMY_PASSWORD_HASH =
  '$2b$12$j/qZBcffwFlDMOAcjHdn4ubMldKtSwCVdCKdRL/JC/3aERIOJ65yC';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface LoginResult {
  accessToken: string;
  tokenType: 'Bearer';
  user: UserView;
}

function assertBcryptPasswordLength(password: string): void {
  if (Buffer.byteLength(password, 'utf8') > 72) {
    throw new BadRequestException('Password must not exceed 72 bytes');
  }
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async register(input: RegisterInput): Promise<UserView> {
    assertBcryptPasswordLength(input.password);
    const password = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

    return this.usersService.create({
      ...input,
      password,
      role: UserRole.LEARNER,
    });
  }

  async login(input: LoginInput): Promise<LoginResult> {
    assertBcryptPasswordLength(input.password);
    const user = await this.usersService.findForAuthentication(input.email);
    const passwordMatches = await bcrypt.compare(
      input.password,
      user?.password ?? DUMMY_PASSWORD_HASH,
    );

    if (!user || !passwordMatches) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return {
      accessToken: await this.jwtService.signAsync({ sub: user.id }),
      tokenType: 'Bearer',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  }
}
