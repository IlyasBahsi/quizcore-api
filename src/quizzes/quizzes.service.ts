import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import type { HydratedDocument } from 'mongoose';
import { ClassesService } from '../classes/classes.service.js';
import { UserRole } from '../users/user.schema.js';
import type { UserView } from '../users/user.types.js';
import { Quiz, QuizStatus } from './quiz.schema.js';
import type {
  AccessibleQuizView,
  CreateQuizInput,
  LearnerQuizView,
  QuizGradingData,
  TrainerQuizView,
  UpdateQuizInput,
} from './quiz.types.js';
import { isValidQuizQuestion } from './quiz-validation.js';

function hasValidQuestions(questions: unknown): boolean {
  return (
    Array.isArray(questions) &&
    questions.length > 0 &&
    questions.every(isValidQuizQuestion)
  );
}

@Injectable()
export class QuizzesService {
  constructor(
    @InjectModel(Quiz.name)
    private readonly quizModel: Model<Quiz>,
    private readonly classesService: ClassesService,
  ) {}

  async create(
    trainerId: string,
    input: CreateQuizInput,
  ): Promise<TrainerQuizView> {
    await this.classesService.findOwned(input.classId, trainerId);
    const quiz = await this.quizModel.create({
      ...input,
      classId: new Types.ObjectId(input.classId),
      trainerId: new Types.ObjectId(trainerId),
      status: QuizStatus.DRAFT,
      questions: input.questions ?? [],
    });
    return this.toTrainerView(quiz);
  }

  async listOwned(
    trainerId: string,
    classId?: string,
  ): Promise<TrainerQuizView[]> {
    if (classId) {
      await this.classesService.findOwned(classId, trainerId);
    }

    const quizzes = await this.quizModel
      .find({
        trainerId,
        ...(classId ? { classId } : {}),
      })
      .sort({ createdAt: -1 })
      .exec();
    return quizzes.map((quiz) => this.toTrainerView(quiz));
  }

  async listPublishedForLearner(
    classId: string,
    learnerId: string,
  ): Promise<LearnerQuizView[]> {
    await this.classesService.findEnrolled(classId, learnerId);
    const quizzes = await this.quizModel
      .find({ classId, status: QuizStatus.PUBLISHED })
      .sort({ createdAt: -1 })
      .exec();
    return quizzes.map((quiz) => this.toLearnerView(quiz));
  }

  async getGradingDataForLearner(
    quizId: string,
    learnerId: string,
  ): Promise<QuizGradingData> {
    const quiz = await this.findById(quizId);
    if (quiz.status !== QuizStatus.PUBLISHED) {
      throw new NotFoundException('Quiz not found');
    }
    await this.classesService.findEnrolled(quiz.classId.toString(), learnerId);
    return this.toGradingData(quiz);
  }

  async getGradingDataForTrainer(
    quizId: string,
    trainerId: string,
  ): Promise<QuizGradingData> {
    const quiz = await this.findOwned(quizId, trainerId);
    return this.toGradingData(quiz);
  }

  async findAccessible(
    quizId: string,
    user: UserView,
  ): Promise<AccessibleQuizView> {
    const quiz = await this.findById(quizId);

    if (user.role === UserRole.TRAINER) {
      if (quiz.trainerId.toString() !== user.id) {
        throw new NotFoundException('Quiz not found');
      }
      return { audience: 'trainer', quiz: this.toTrainerView(quiz) };
    }

    if (
      user.role !== UserRole.LEARNER ||
      quiz.status !== QuizStatus.PUBLISHED
    ) {
      throw new NotFoundException('Quiz not found');
    }
    await this.classesService.findEnrolled(quiz.classId.toString(), user.id);
    return { audience: 'learner', quiz: this.toLearnerView(quiz) };
  }

  async updateDraft(
    quizId: string,
    trainerId: string,
    input: UpdateQuizInput,
  ): Promise<TrainerQuizView> {
    this.assertValidId(quizId);
    const quiz = await this.quizModel
      .findOneAndUpdate(
        { _id: quizId, trainerId, status: QuizStatus.DRAFT },
        { $set: input },
        { new: true, runValidators: true },
      )
      .exec();
    if (!quiz) {
      const current = await this.findOwned(quizId, trainerId);
      if (current.status !== QuizStatus.DRAFT) {
        throw new ConflictException('Only draft quizzes can be edited');
      }
      throw new ConflictException('Quiz changed while being updated');
    }
    return this.toTrainerView(quiz);
  }

  async deleteDraft(quizId: string, trainerId: string): Promise<void> {
    this.assertValidId(quizId);
    const deleted = await this.quizModel
      .findOneAndDelete({
        _id: quizId,
        trainerId,
        status: QuizStatus.DRAFT,
      })
      .exec();
    if (!deleted) {
      const current = await this.findOwned(quizId, trainerId);
      if (current.status !== QuizStatus.DRAFT) {
        throw new ConflictException('Only draft quizzes can be deleted');
      }
      throw new ConflictException('Quiz changed while being deleted');
    }
  }

  async publish(quizId: string, trainerId: string): Promise<TrainerQuizView> {
    const current = await this.findOwned(quizId, trainerId);
    if (current.status !== QuizStatus.DRAFT) {
      throw new ConflictException('Only draft quizzes can be published');
    }
    if (!hasValidQuestions(current.questions)) {
      throw new BadRequestException(
        'Publishing requires at least one valid question',
      );
    }

    const published = await this.quizModel
      .findOneAndUpdate(
        {
          _id: quizId,
          trainerId,
          status: QuizStatus.DRAFT,
          'questions.0': { $exists: true },
        },
        { $set: { status: QuizStatus.PUBLISHED } },
        { new: true, runValidators: true },
      )
      .exec();
    if (!published) {
      const latest = await this.findOwned(quizId, trainerId);
      if (latest.status !== QuizStatus.DRAFT) {
        throw new ConflictException('Only draft quizzes can be published');
      }
      if (!hasValidQuestions(latest.questions)) {
        throw new BadRequestException(
          'Publishing requires at least one valid question',
        );
      }
      throw new ConflictException('Quiz changed while being published');
    }
    return this.toTrainerView(published);
  }

  async close(quizId: string, trainerId: string): Promise<TrainerQuizView> {
    const current = await this.findOwned(quizId, trainerId);
    if (current.status !== QuizStatus.PUBLISHED) {
      throw new ConflictException('Only published quizzes can be closed');
    }

    const closed = await this.quizModel
      .findOneAndUpdate(
        { _id: quizId, trainerId, status: QuizStatus.PUBLISHED },
        { $set: { status: QuizStatus.CLOSED } },
        { new: true, runValidators: true },
      )
      .exec();
    if (!closed) {
      throw new ConflictException('Quiz status changed while being closed');
    }
    return this.toTrainerView(closed);
  }

  private async findById(quizId: string): Promise<HydratedDocument<Quiz>> {
    this.assertValidId(quizId);
    const quiz = await this.quizModel.findById(quizId).exec();
    if (!quiz) {
      throw new NotFoundException('Quiz not found');
    }
    return quiz;
  }

  private async findOwned(
    quizId: string,
    trainerId: string,
  ): Promise<HydratedDocument<Quiz>> {
    this.assertValidId(quizId);
    const quiz = await this.quizModel
      .findOne({ _id: quizId, trainerId })
      .exec();
    if (!quiz) {
      throw new NotFoundException('Quiz not found');
    }
    return quiz;
  }

  private assertValidId(id: string): void {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException('Quiz not found');
    }
  }

  private toTrainerView(quiz: HydratedDocument<Quiz>): TrainerQuizView {
    return {
      id: quiz.id,
      title: quiz.title,
      classId: quiz.classId.toString(),
      trainerId: quiz.trainerId.toString(),
      status: quiz.status,
      questions: quiz.questions.map((question) => ({
        questionId: question._id.toString(),
        type: question.type,
        prompt: question.prompt,
        points: question.points,
        options: [...question.options],
        correctOptionIndexes: [...question.correctOptionIndexes],
      })),
    };
  }

  private toLearnerView(quiz: HydratedDocument<Quiz>): LearnerQuizView {
    return {
      id: quiz.id,
      title: quiz.title,
      classId: quiz.classId.toString(),
      trainerId: quiz.trainerId.toString(),
      status: quiz.status,
      questions: quiz.questions.map((question) => ({
        questionId: question._id.toString(),
        type: question.type,
        prompt: question.prompt,
        points: question.points,
        options: [...question.options],
      })),
    };
  }

  private toGradingData(quiz: HydratedDocument<Quiz>): QuizGradingData {
    return {
      id: quiz.id,
      classId: quiz.classId.toString(),
      trainerId: quiz.trainerId.toString(),
      status: quiz.status,
      questions: quiz.questions.map((question) => ({
        questionId: question._id.toString(),
        type: question.type,
        points: question.points,
        options: [...question.options],
        correctOptionIndexes: [...question.correctOptionIndexes],
      })),
    };
  }
}
