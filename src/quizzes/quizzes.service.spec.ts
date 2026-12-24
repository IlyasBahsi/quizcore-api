import { BadRequestException, ConflictException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { Types } from 'mongoose';
import { ClassesService } from '../classes/classes.service.js';
import { UserRole } from '../users/user.schema.js';
import { Quiz, QuestionType, QuizStatus } from './quiz.schema.js';
import { QuizzesService } from './quizzes.service.js';

describe('QuizzesService', () => {
  let quizzesService: QuizzesService;
  const quizModel = {
    findById: vi.fn(),
    findOne: vi.fn(),
    findOneAndUpdate: vi.fn(),
  };
  const classesService = {
    findEnrolled: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        QuizzesService,
        { provide: getModelToken(Quiz.name), useValue: quizModel },
        { provide: ClassesService, useValue: classesService },
      ],
    }).compile();

    quizzesService = module.get(QuizzesService);
  });

  it('does not expose correct answers when a learner views a published quiz', async () => {
    const quiz = {
      id: '65f1a4c92692d8d85c5b7a10',
      title: 'Algebra Unit 1',
      classId: new Types.ObjectId('65f1a4c92692d8d85c5b7a11'),
      trainerId: new Types.ObjectId('65f1a4c92692d8d85c5b7a12'),
      status: QuizStatus.PUBLISHED,
      questions: [
        {
          _id: new Types.ObjectId('65f1a4c92692d8d85c5b7a20'),
          type: QuestionType.SINGLE_CHOICE,
          prompt: 'Which number is prime?',
          points: 2,
          options: ['4', '7', '9'],
          correctOptionIndexes: [1],
        },
      ],
    };
    quizModel.findById.mockReturnValue({
      exec: vi.fn().mockResolvedValue(quiz),
    });

    const result = await quizzesService.findAccessible(quiz.id, {
      id: '65f1a4c92692d8d85c5b7a13',
      name: 'Learner',
      email: 'learner@example.com',
      role: UserRole.LEARNER,
    });

    expect(result.audience).toBe('learner');
    if (result.audience !== 'learner') {
      throw new Error('Expected learner quiz view');
    }
    expect(result.quiz.questions[0]).not.toHaveProperty('correctOptionIndexes');
    expect(classesService.findEnrolled).toHaveBeenCalledWith(
      quiz.classId.toString(),
      '65f1a4c92692d8d85c5b7a13',
    );
  });

  it('requires at least one valid question before publishing', async () => {
    const draft = {
      id: '65f1a4c92692d8d85c5b7a10',
      status: QuizStatus.DRAFT,
      questions: [],
    };
    quizModel.findOne.mockReturnValue({
      exec: vi.fn().mockResolvedValue(draft),
    });

    await expect(
      quizzesService.publish(draft.id, '65f1a4c92692d8d85c5b7a12'),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(quizModel.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('prevents editing a published quiz', async () => {
    quizModel.findOneAndUpdate.mockReturnValue({
      exec: vi.fn().mockResolvedValue(null),
    });
    quizModel.findOne.mockReturnValue({
      exec: vi.fn().mockResolvedValue({
        id: '65f1a4c92692d8d85c5b7a10',
        status: QuizStatus.PUBLISHED,
      }),
    });

    await expect(
      quizzesService.updateDraft(
        '65f1a4c92692d8d85c5b7a10',
        '65f1a4c92692d8d85c5b7a12',
        { title: 'Changed title' },
      ),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
