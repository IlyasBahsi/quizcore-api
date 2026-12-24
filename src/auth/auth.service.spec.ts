import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { UnauthorizedException } from '@nestjs/common';
import bcrypt from 'bcrypt';
import { AuthService } from './auth.service.js';
import { UsersService } from '../users/users.service.js';
import { UserRole } from '../users/user.schema.js';

describe('AuthService', () => {
  let authService: AuthService;
  const usersService = {
    create: vi.fn(),
    findForAuthentication: vi.fn(),
  };
  const jwtService = {
    signAsync: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();

    authService = module.get(AuthService);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('hashes passwords, assigns new accounts LEARNER, and returns a safe user', async () => {
    const user = {
      id: '65f1a4c92692d8d85c5b7a10',
      name: 'Alex Morgan',
      email: 'alex@example.com',
      role: UserRole.LEARNER,
    };
    vi.spyOn(bcrypt, 'hash').mockResolvedValue('password-hash');
    usersService.create.mockResolvedValue(user);

    const result = await authService.register({
      name: user.name,
      email: user.email,
      password: 'correct-horse-battery-staple',
    });

    expect(bcrypt.hash).toHaveBeenCalledWith(
      'correct-horse-battery-staple',
      12,
    );
    expect(usersService.create).toHaveBeenCalledWith({
      name: user.name,
      email: user.email,
      password: 'password-hash',
      role: UserRole.LEARNER,
    });
    expect(result).toEqual(user);
    expect(result).not.toHaveProperty('password');
  });

  it('returns a JWT for valid credentials without exposing the password', async () => {
    const user = {
      id: '65f1a4c92692d8d85c5b7a10',
      name: 'Alex Morgan',
      email: 'alex@example.com',
      password: 'password-hash',
      role: UserRole.LEARNER,
    };
    vi.spyOn(bcrypt, 'compare').mockResolvedValue(true);
    usersService.findForAuthentication.mockResolvedValue(user);
    jwtService.signAsync.mockResolvedValue('signed-jwt');

    const result = await authService.login({
      email: user.email,
      password: 'correct-horse-battery-staple',
    });

    expect(result).toEqual({
      accessToken: 'signed-jwt',
      tokenType: 'Bearer',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
    expect(result.user).not.toHaveProperty('password');
  });

  it('checks a dummy password hash and rejects unknown accounts', async () => {
    vi.spyOn(bcrypt, 'compare').mockResolvedValue(false);
    usersService.findForAuthentication.mockResolvedValue(null);

    await expect(
      authService.login({
        email: 'unknown@example.com',
        password: 'correct-horse-battery-staple',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    expect(bcrypt.compare).toHaveBeenCalledWith(
      'correct-horse-battery-staple',
      expect.stringMatching(/^\$2b\$12\$/),
    );
  });
});
