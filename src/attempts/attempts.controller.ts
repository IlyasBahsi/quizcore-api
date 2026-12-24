import {
  Body,
  Controller,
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
import { AttemptResponseDto } from './dto/attempt-response.dto.js';
import { GradeAttemptDto } from './dto/grade-attempt.dto.js';
import { SubmitAttemptDto } from './dto/submit-attempt.dto.js';
import { AttemptsService } from './attempts.service.js';

@ApiTags('attempts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class AttemptsController {
  constructor(private readonly attemptsService: AttemptsService) {}

  @Post('quizzes/:quizId/attempts')
  @Roles(UserRole.LEARNER)
  @ApiCreatedResponse({ type: AttemptResponseDto })
  async submit(
    @CurrentUser() learner: UserView,
    @Param('quizId') quizId: string,
    @Body() body: SubmitAttemptDto,
  ): Promise<AttemptResponseDto> {
    const attempt = await this.attemptsService.submit(quizId, learner.id, body);
    return AttemptResponseDto.fromAttempt(attempt);
  }

  @Patch('attempts/:id/grade')
  @Roles(UserRole.TRAINER)
  @ApiOkResponse({ type: AttemptResponseDto })
  async grade(
    @CurrentUser() trainer: UserView,
    @Param('id') attemptId: string,
    @Body() body: GradeAttemptDto,
  ): Promise<AttemptResponseDto> {
    const attempt = await this.attemptsService.grade(
      attemptId,
      trainer.id,
      body,
    );
    return AttemptResponseDto.fromAttempt(attempt);
  }
}
