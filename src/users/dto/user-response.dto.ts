import { ApiProperty } from '@nestjs/swagger';
import { UserRole } from '../user.schema.js';
import type { UserView } from '../user.types.js';

export class UserResponseDto {
  @ApiProperty({ example: '65f1a4c92692d8d85c5b7a10' })
  id!: string;

  @ApiProperty({ example: 'Alex Morgan' })
  name!: string;

  @ApiProperty({ example: 'alex@example.com' })
  email!: string;

  @ApiProperty({ enum: UserRole, example: UserRole.LEARNER })
  role!: UserRole;

  static fromUser(user: UserView): UserResponseDto {
    return Object.assign(new UserResponseDto(), user);
  }
}
