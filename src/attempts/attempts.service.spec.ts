import { ConflictException } from '@nestjs/common';
import { getConnectionToken, getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { Types } from 'mongoose';
import { QuestionType, QuizStatus } from '../quizzes/quiz.schema.js';
import { QuizzesService } from '../quizzes/quizzes.service.js';
import { Attempt, AttemptStatus } from './attempt.schema.js';
import { AttemptsService } from './attempts.service.js';

describe('AttemptsService', () => {
  let attemptsService: AttemptsService;
  const attemptModel = {
    create: vi.fn(),
    findById: vi.fn(),
  };
  const connection = {
    transaction: vi.fn(),
  };
  const quizzesService = {
    getGradingDataForLearner: vi.fn(),
    getGradingDataForTrainer: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AttemptsService,
        { provide: getModelToken(Attempt.name), useValue: attemptModel },
        { provide: getConnectionToken(), useValue: connection },
        { provide: QuizzesService, useValue: quizzesService },
      ],
    }).compile();

    attemptsService = module.get(AttemptsService);
  });

  it('auto-grades choices but withholds final score while an explain answer is pending', async () => {
    const quizId = '65f1a4c92692d8d85c5b7a10';
    const learnerId = '65f1a4c92692d8d85c5b7a11';
    const choiceQuestionId = '65f1a4c92692d8d85c5b7a20';
    const explainQuestionId = '65f1a4c92692d8d85c5b7a21';
    quizzesService.getGradingDataForLearner.mockResolvedValue({
      id: quizId,
      classId: '65f1a4c92692d8d85c5b7a12',
      trainerId: '65f1a4c92692d8d85c5b7a13',
      status: QuizStatus.PUBLISHED,
      questions: [
        {
          questionId: choiceQuestionId,
          type: QuestionType.SINGLE_CHOICE,
          points: 2,
          options: ['No', 'Yes'],
          correctOptionIndexes: [1],
        },
        {
          questionId: explainQuestionId,
          type: QuestionType.EXPLAIN,
          points: 3,
          options: [],
          correctOptionIndexes: [],
        },
      ],
    });
    const createdAttempt = {
      id: '65f1a4c92692d8d85c5b7a30',
      quizId: new Types.ObjectId(quizId),
      learnerId: new Types.ObjectId(learnerId),
      status: AttemptStatus.SUBMITTED,
      answers: [
        {
          questionId: new Types.ObjectId(choiceQuestionId),
          selectedIndexes: [1],
          awardedPoints: 2,
          graded: true,
        },
        {
          questionId: new Types.ObjectId(explainQuestionId),
          textAnswer: 'Explanation',
          graded: false,
        },
      ],
      maxScore: 5,
    };
    attemptModel.create.mockResolvedValue([createdAttempt]);

    const result = await attemptsService.submit(quizId, learnerId, {
      answers: [
        { questionId: choiceQuestionId, selectedIndexes: [1] },
        { questionId: explainQuestionId, textAnswer: 'Explanation' },
      ],
    });

    expect(attemptModel.create).toHaveBeenCalledWith([
      expect.objectContaining({
        status: AttemptStatus.SUBMITTED,
        maxScore: 5,
        answers: [
          expect.objectContaining({
            awardedPoints: 2,
            graded: true,
          }),
          expect.objectContaining({ graded: false }),
        ],
      }),
    ]);
    expect(result).not.toHaveProperty('score');
    expect(result).not.toHaveProperty('percentage');
  });

  it('returns 409 when the unique quiz and learner attempt already exists', async () => {
    quizzesService.getGradingDataForLearner.mockResolvedValue({
      id: '65f1a4c92692d8d85c5b7a10',
      classId: '65f1a4c92692d8d85c5b7a12',
      trainerId: '65f1a4c92692d8d85c5b7a13',
      status: QuizStatus.PUBLISHED,
      questions: [
        {
          questionId: '65f1a4c92692d8d85c5b7a20',
          type: QuestionType.SINGLE_CHOICE,
          points: 1,
          options: ['A', 'B'],
          correctOptionIndexes: [0],
        },
      ],
    });
    attemptModel.create.mockRejectedValue({ code: 11000 });

    await expect(
      attemptsService.submit(
        '65f1a4c92692d8d85c5b7a10',
        '65f1a4c92692d8d85c5b7a11',
        {
          answers: [
            {
              questionId: '65f1a4c92692d8d85c5b7a20',
              selectedIndexes: [0],
            },
          ],
        },
      ),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('publishes the final score only after every explain answer is graded', async () => {
    const attemptId = '65f1a4c92692d8d85c5b7a30';
    const quizId = '65f1a4c92692d8d85c5b7a10';
    const learnerId = '65f1a4c92692d8d85c5b7a11';
    const trainerId = '65f1a4c92692d8d85c5b7a13';
    const questionIds = [
      '65f1a4c92692d8d85c5b7a20',
      '65f1a4c92692d8d85c5b7a21',
      '65f1a4c92692d8d85c5b7a22',
    ];
    const attempt = {
      id: attemptId,
      quizId: new Types.ObjectId(quizId),
      learnerId: new Types.ObjectId(learnerId),
      status: AttemptStatus.SUBMITTED,
      answers: [
        {
          questionId: new Types.ObjectId(questionIds[0]),
          selectedIndexes: [0],
          awardedPoints: 2,
          graded: true,
        },
        {
          questionId: new Types.ObjectId(questionIds[1]),
          textAnswer: 'First explanation',
          graded: false,
        },
        {
          questionId: new Types.ObjectId(questionIds[2]),
          textAnswer: 'Second explanation',
          graded: false,
        },
      ],
      maxScore: 10,
      save: vi.fn().mockResolvedValue(undefined),
    };
    const quiz = {
      id: quizId,
      classId: '65f1a4c92692d8d85c5b7a12',
      trainerId,
      status: QuizStatus.PUBLISHED,
      questions: [
        {
          questionId: questionIds[0],
          type: QuestionType.SINGLE_CHOICE,
          points: 2,
          options: ['A', 'B'],
          correctOptionIndexes: [0],
        },
        {
          questionId: questionIds[1],
          type: QuestionType.EXPLAIN,
          points: 3,
          options: [],
          correctOptionIndexes: [],
        },
        {
          questionId: questionIds[2],
          type: QuestionType.EXPLAIN,
          points: 5,
          options: [],
          correctOptionIndexes: [],
        },
      ],
    };
    const session = {};
    const query = {
      session: vi.fn().mockReturnThis(),
      exec: vi.fn().mockResolvedValue(attempt),
    };
    attemptModel.findById.mockReturnValue(query);
    quizzesService.getGradingDataForTrainer.mockResolvedValue(quiz);
    connection.transaction.mockImplementation(
      (operation: (transactionSession: object) => Promise<unknown>) =>
        operation(session),
    );

    const partial = await attemptsService.grade(attemptId, trainerId, {
      grades: [{ questionId: questionIds[1], awardedPoints: 2 }],
    });

    expect(partial.status).toBe(AttemptStatus.SUBMITTED);
    expect(partial).not.toHaveProperty('score');
    expect(partial).not.toHaveProperty('percentage');

    const final = await attemptsService.grade(attemptId, trainerId, {
      grades: [{ questionId: questionIds[2], awardedPoints: 4 }],
    });

    expect(final.status).toBe(AttemptStatus.GRADED);
    expect(final.score).toBe(8);
    expect(final.percentage).toBe(80);
  });
});
