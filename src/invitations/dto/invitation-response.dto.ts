import { ApiProperty } from '@nestjs/swagger';
import { InvitationStatus } from '../invitation.schema.js';
import type { InvitationView } from '../invitation.types.js';

export class InvitationResponseDto {
  @ApiProperty({ example: '65f1a4c92692d8d85c5b7a12' })
  id!: string;

  @ApiProperty({ example: '65f1a4c92692d8d85c5b7a10' })
  classId!: string;

  @ApiProperty({ example: '65f1a4c92692d8d85c5b7a11' })
  learnerId!: string;

  @ApiProperty({ enum: InvitationStatus, example: InvitationStatus.PENDING })
  status!: InvitationStatus;

  static fromInvitation(invitation: InvitationView): InvitationResponseDto {
    return Object.assign(new InvitationResponseDto(), invitation);
  }
}
