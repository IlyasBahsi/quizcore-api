import { ConflictException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { User, UserRole } from './user.schema.js';
import type { UserDocument } from './user.schema.js';
import type { UserView } from './user.types.js';

export interface CreateUserInput {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 11000
  );
}

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name)
    private readonly userModel: Model<User>,
  ) {}

  async create(input: CreateUserInput): Promise<UserView> {
    try {
      const user = await this.userModel.create(input);
      return this.toUserView(user);
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw new ConflictException('Email is already registered');
      }
      throw error;
    }
  }

  findForAuthentication(email: string): Promise<UserDocument | null> {
    return this.userModel
      .findOne({ email: email.trim().toLowerCase() })
      .select('+password')
      .exec();
  }

  async findPublicByEmail(email: string): Promise<UserView | null> {
    const user = await this.userModel
      .findOne({ email: email.trim().toLowerCase() })
      .exec();
    return user ? this.toUserView(user) : null;
  }

  async findPublicById(id: string): Promise<UserView | null> {
    if (!Types.ObjectId.isValid(id)) {
      return null;
    }

    const user = await this.userModel.findById(id).exec();
    return user ? this.toUserView(user) : null;
  }

  private toUserView(user: UserDocument): UserView {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    };
  }
}
