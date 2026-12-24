import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { UserRole } from '../users/user.schema.js';
import type { UserView } from '../users/user.types.js';
import { CreateInvitationDto } from './dto/create-invitation.dto.js';
import { InvitationResponseDto } from './dto/invitation-response.dto.js';
import { InvitationsService } from './invitations.service.js';

@ApiTags('invitations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.TRAINER)
@Controller('classes/:classId/invitations')
export class TrainerInvitationsController {
  constructor(private readonly invitationsService: InvitationsService) {}

  @Post()
  @ApiCreatedResponse({ type: InvitationResponseDto })
  async create(
    @CurrentUser() trainer: UserView,
    @Param('classId') classId: string,
    @Body() body: CreateInvitationDto,
  ): Promise<InvitationResponseDto> {
    const invitation = await this.invitationsService.create(
      classId,
      trainer.id,
      body.email,
    );
    return InvitationResponseDto.fromInvitation(invitation);
  }
}

@ApiTags('invitations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.LEARNER)
@Controller('invitations')
export class LearnerInvitationsController {
  constructor(private readonly invitationsService: InvitationsService) {}

  @Get('pending')
  @ApiOkResponse({ type: [InvitationResponseDto] })
  async findPending(
    @CurrentUser() learner: UserView,
  ): Promise<InvitationResponseDto[]> {
    const invitations = await this.invitationsService.findPendingForLearner(
      learner.id,
    );
    return invitations.map((invitation) =>
      InvitationResponseDto.fromInvitation(invitation),
    );
  }

  @Patch(':invitationId/accept')
  @ApiOkResponse({ type: InvitationResponseDto })
  async accept(
    @CurrentUser() learner: UserView,
    @Param('invitationId') invitationId: string,
  ): Promise<InvitationResponseDto> {
    const invitation = await this.invitationsService.accept(
      invitationId,
      learner.id,
    );
    return InvitationResponseDto.fromInvitation(invitation);
  }

  @Patch(':invitationId/reject')
  @ApiOkResponse({ type: InvitationResponseDto })
  async reject(
    @CurrentUser() learner: UserView,
    @Param('invitationId') invitationId: string,
  ): Promise<InvitationResponseDto> {
    const invitation = await this.invitationsService.reject(
      invitationId,
      learner.id,
    );
    return InvitationResponseDto.fromInvitation(invitation);
  }
}
