import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiExtraModels,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiQuery,
  ApiTags,
  getSchemaPath,
} from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { UserRole } from '../users/user.schema.js';
import type { UserView } from '../users/user.types.js';
import { CreateQuizDto } from './dto/create-quiz.dto.js';
import { LearnerQuizResponseDto } from './dto/learner-quiz-response.dto.js';
import { TrainerQuizResponseDto } from './dto/trainer-quiz-response.dto.js';
import { UpdateQuizDto } from './dto/update-quiz.dto.js';
import { QuizzesService } from './quizzes.service.js';

@ApiTags('quizzes')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('quizzes')
export class QuizzesController {
  constructor(private readonly quizzesService: QuizzesService) {}

  @Post()
  @Roles(UserRole.TRAINER)
  @ApiCreatedResponse({ type: TrainerQuizResponseDto })
  async create(
    @CurrentUser() trainer: UserView,
    @Body() body: CreateQuizDto,
  ): Promise<TrainerQuizResponseDto> {
    const quiz = await this.quizzesService.create(trainer.id, body);
    return TrainerQuizResponseDto.fromQuiz(quiz);
  }

  @Get()
  @Roles(UserRole.TRAINER)
  @ApiQuery({ name: 'classId', required: false })
  @ApiOkResponse({ type: [TrainerQuizResponseDto] })
  async listOwned(
    @CurrentUser() trainer: UserView,
    @Query('classId') classId?: string,
  ): Promise<TrainerQuizResponseDto[]> {
    const quizzes = await this.quizzesService.listOwned(trainer.id, classId);
    return quizzes.map((quiz) => TrainerQuizResponseDto.fromQuiz(quiz));
  }

  @Get(':id')
  @Roles(UserRole.TRAINER, UserRole.LEARNER)
  @ApiExtraModels(TrainerQuizResponseDto, LearnerQuizResponseDto)
  @ApiOkResponse({
    schema: {
      oneOf: [
        { $ref: getSchemaPath(TrainerQuizResponseDto) },
        { $ref: getSchemaPath(LearnerQuizResponseDto) },
      ],
    },
  })
  async findAccessible(
    @CurrentUser() user: UserView,
    @Param('id') quizId: string,
  ): Promise<TrainerQuizResponseDto | LearnerQuizResponseDto> {
    const result = await this.quizzesService.findAccessible(quizId, user);
    if (result.audience === 'trainer') {
      return TrainerQuizResponseDto.fromQuiz(result.quiz);
    }
    return LearnerQuizResponseDto.fromQuiz(result.quiz);
  }

  @Patch(':id')
  @Roles(UserRole.TRAINER)
  @ApiOkResponse({ type: TrainerQuizResponseDto })
  async updateDraft(
    @CurrentUser() trainer: UserView,
    @Param('id') quizId: string,
    @Body() body: UpdateQuizDto,
  ): Promise<TrainerQuizResponseDto> {
    const quiz = await this.quizzesService.updateDraft(
      quizId,
      trainer.id,
      body,
    );
    return TrainerQuizResponseDto.fromQuiz(quiz);
  }

  @Delete(':id')
  @Roles(UserRole.TRAINER)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  async deleteDraft(
    @CurrentUser() trainer: UserView,
    @Param('id') quizId: string,
  ): Promise<void> {
    await this.quizzesService.deleteDraft(quizId, trainer.id);
  }

  @Patch(':id/publish')
  @Roles(UserRole.TRAINER)
  @ApiOkResponse({ type: TrainerQuizResponseDto })
  async publish(
    @CurrentUser() trainer: UserView,
    @Param('id') quizId: string,
  ): Promise<TrainerQuizResponseDto> {
    const quiz = await this.quizzesService.publish(quizId, trainer.id);
    return TrainerQuizResponseDto.fromQuiz(quiz);
  }

  @Patch(':id/close')
  @Roles(UserRole.TRAINER)
  @ApiOkResponse({ type: TrainerQuizResponseDto })
  async close(
    @CurrentUser() trainer: UserView,
    @Param('id') quizId: string,
  ): Promise<TrainerQuizResponseDto> {
    const quiz = await this.quizzesService.close(quizId, trainer.id);
    return TrainerQuizResponseDto.fromQuiz(quiz);
  }
}

@ApiTags('quizzes')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.LEARNER)
@Controller('classes/:classId/quizzes')
export class LearnerQuizzesController {
  constructor(private readonly quizzesService: QuizzesService) {}

  @Get()
  @ApiOkResponse({ type: [LearnerQuizResponseDto] })
  async listPublished(
    @CurrentUser() learner: UserView,
    @Param('classId') classId: string,
  ): Promise<LearnerQuizResponseDto[]> {
    const quizzes = await this.quizzesService.listPublishedForLearner(
      classId,
      learner.id,
    );
    return quizzes.map((quiz) => LearnerQuizResponseDto.fromQuiz(quiz));
  }
}
