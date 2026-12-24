import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { Connection, Model } from 'mongoose';
import type { HydratedDocument } from 'mongoose';
import { QuestionType } from '../quizzes/quiz.schema.js';
import { QuizzesService } from '../quizzes/quizzes.service.js';
import { Attempt, AttemptStatus } from './attempt.schema.js';
import type {
  AttemptView,
  GradeAttemptInput,
  SubmitAttemptInput,
} from './attempt.types.js';

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 11000
  );
}

function selectionsMatch(selected: number[], correct: number[]): boolean {
  return (
    selected.length === correct.length &&
    selected.every((index) => correct.includes(index))
  );
}

@Injectable()
export class AttemptsService {
  constructor(
    @InjectModel(Attempt.name)
    private readonly attemptModel: Model<Attempt>,
    @InjectConnection()
    private readonly connection: Connection,
    private readonly quizzesService: QuizzesService,
  ) {}

  async submit(
    quizId: string,
    learnerId: string,
    input: SubmitAttemptInput,
  ): Promise<AttemptView> {
    const quiz = await this.quizzesService.getGradingDataForLearner(
      quizId,
      learnerId,
    );
    if (
      input.answers.length !== quiz.questions.length ||
      new Set(input.answers.map((answer) => answer.questionId)).size !==
        input.answers.length
    ) {
      throw new BadRequestException(
        'Submit exactly one answer for every quiz question',
      );
    }

    const questions = new Map(
      quiz.questions.map((question) => [question.questionId, question]),
    );
    const answers = input.answers.map((inputAnswer) => {
      const question = questions.get(inputAnswer.questionId);
      if (!question) {
        throw new BadRequestException('Answer references an unknown question');
      }

      const selectedIndexes = inputAnswer.selectedIndexes ?? [];
      if (
        selectedIndexes.some(
          (index) =>
            !Number.isInteger(index) ||
            index < 0 ||
            index >= question.options.length,
        )
      ) {
        throw new BadRequestException(
          'Selected option index is outside the question options',
        );
      }

      if (question.type === QuestionType.EXPLAIN) {
        if (selectedIndexes.length > 0) {
          throw new BadRequestException(
            'Explain answers cannot include selected options',
          );
        }
        return {
          questionId: new Types.ObjectId(question.questionId),
          ...(inputAnswer.textAnswer !== undefined
            ? { textAnswer: inputAnswer.textAnswer }
            : {}),
          graded: false,
        };
      }

      if (
        inputAnswer.textAnswer !== undefined ||
        (question.type === QuestionType.SINGLE_CHOICE &&
          selectedIndexes.length > 1)
      ) {
        throw new BadRequestException(
          'Choice answers must contain only valid selected options',
        );
      }

      const awardedPoints = selectionsMatch(
        selectedIndexes,
        question.correctOptionIndexes,
      )
        ? question.points
        : 0;
      return {
        questionId: new Types.ObjectId(question.questionId),
        selectedIndexes,
        awardedPoints,
        graded: true,
      };
    });

    const maxScore = quiz.questions.reduce(
      (total, question) => total + question.points,
      0,
    );
    const allGraded = answers.every((answer) => answer.graded);
    const score = allGraded
      ? answers.reduce(
          (total, answer) => total + (answer.awardedPoints ?? 0),
          0,
        )
      : undefined;

    try {
      const [attempt] = await this.attemptModel.create([
        {
          quizId: new Types.ObjectId(quiz.id),
          learnerId: new Types.ObjectId(learnerId),
          status: allGraded ? AttemptStatus.GRADED : AttemptStatus.SUBMITTED,
          answers,
          maxScore,
          ...(score !== undefined
            ? {
                score,
                percentage: this.toPercentage(score, maxScore),
              }
            : {}),
        },
      ]);
      return this.toAttemptView(attempt);
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw new ConflictException('An attempt already exists for this quiz');
      }
      throw error;
    }
  }

  async grade(
    attemptId: string,
    trainerId: string,
    input: GradeAttemptInput,
  ): Promise<AttemptView> {
    if (!Types.ObjectId.isValid(attemptId)) {
      throw new NotFoundException('Attempt not found');
    }
    if (
      input.grades.length === 0 ||
      new Set(input.grades.map((grade) => grade.questionId)).size !==
        input.grades.length
    ) {
      throw new BadRequestException('Provide one grade per question');
    }

    return this.connection.transaction(async (session) => {
      const attempt = await this.attemptModel
        .findById(attemptId)
        .session(session)
        .exec();
      if (!attempt) {
        throw new NotFoundException('Attempt not found');
      }
      if (attempt.status !== AttemptStatus.SUBMITTED) {
        throw new ConflictException('Attempt has already been fully graded');
      }

      const quiz = await this.quizzesService.getGradingDataForTrainer(
        attempt.quizId.toString(),
        trainerId,
      );
      const questions = new Map(
        quiz.questions.map((question) => [question.questionId, question]),
      );

      for (const grade of input.grades) {
        const question = questions.get(grade.questionId);
        const answer = attempt.answers.find(
          (candidate) => candidate.questionId.toString() === grade.questionId,
        );
        if (!question || !answer || question.type !== QuestionType.EXPLAIN) {
          throw new BadRequestException(
            'Only explain answers for this quiz can be graded',
          );
        }
        if (answer.graded) {
          throw new ConflictException('Answer has already been graded');
        }
        if (grade.awardedPoints < 0 || grade.awardedPoints > question.points) {
          throw new BadRequestException(
            'Awarded points must be within the question point range',
          );
        }

        answer.awardedPoints = grade.awardedPoints;
        answer.graded = true;
      }

      const allGraded = attempt.answers.every((answer) => answer.graded);
      if (allGraded) {
        const score = attempt.answers.reduce(
          (total, answer) => total + (answer.awardedPoints ?? 0),
          0,
        );
        attempt.status = AttemptStatus.GRADED;
        attempt.score = score;
        attempt.percentage = this.toPercentage(score, attempt.maxScore);
      } else {
        attempt.score = undefined;
        attempt.percentage = undefined;
      }

      await attempt.save({ session });
      return this.toAttemptView(attempt);
    });
  }

  private toPercentage(score: number, maxScore: number): number {
    return Math.round((score / maxScore) * 10000) / 100;
  }

  private toAttemptView(attempt: HydratedDocument<Attempt>): AttemptView {
    return {
      id: attempt.id,
      quizId: attempt.quizId.toString(),
      learnerId: attempt.learnerId.toString(),
      status: attempt.status,
      answers: attempt.answers.map((answer) => ({
        questionId: answer.questionId.toString(),
        ...(answer.selectedIndexes !== undefined
          ? { selectedIndexes: [...answer.selectedIndexes] }
          : {}),
        ...(answer.textAnswer !== undefined
          ? { textAnswer: answer.textAnswer }
          : {}),
        ...(answer.awardedPoints !== undefined
          ? { awardedPoints: answer.awardedPoints }
          : {}),
        graded: answer.graded,
      })),
      maxScore: attempt.maxScore,
      ...(attempt.score !== undefined ? { score: attempt.score } : {}),
      ...(attempt.percentage !== undefined
        ? { percentage: attempt.percentage }
        : {}),
    };
  }
}
