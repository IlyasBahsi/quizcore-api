import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../auth/auth.module.js';
import { ClassesModule } from '../classes/classes.module.js';
import { UsersModule } from '../users/users.module.js';
import { Invitation, InvitationSchema } from './invitation.schema.js';
import {
  LearnerInvitationsController,
  TrainerInvitationsController,
} from './invitations.controller.js';
import { InvitationsService } from './invitations.service.js';

@Module({
  imports: [
    AuthModule,
    ClassesModule,
    UsersModule,
    MongooseModule.forFeature([
      { name: Invitation.name, schema: InvitationSchema },
    ]),
  ],
  controllers: [TrainerInvitationsController, LearnerInvitationsController],
  providers: [InvitationsService],
})
export class InvitationsModule {}
