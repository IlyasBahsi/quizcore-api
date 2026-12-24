import { ApiProperty } from '@nestjs/swagger';
import { QuestionType, QuizStatus } from '../quiz.schema.js';
import type { TrainerQuizView } from '../quiz.types.js';

export class TrainerQuestionResponseDto {
  @ApiProperty({ example: '65f1a4c92692d8d85c5b7a20' })
  questionId!: string;

  @ApiProperty({ enum: QuestionType, example: QuestionType.SINGLE_CHOICE })
  type!: QuestionType;

  @ApiProperty({ example: 'Which number is prime?' })
  prompt!: string;

  @ApiProperty({ example: 2 })
  points!: number;

  @ApiProperty({ type: [String], example: ['4', '7', '9'] })
  options!: string[];

  @ApiProperty({ type: [Number], example: [1] })
  correctOptionIndexes!: number[];
}

export class TrainerQuizResponseDto {
  @ApiProperty({ example: '65f1a4c92692d8d85c5b7a10' })
  id!: string;

  @ApiProperty({ example: 'Algebra Unit 1' })
  title!: string;

  @ApiProperty({ example: '65f1a4c92692d8d85c5b7a11' })
  classId!: string;

  @ApiProperty({ example: '65f1a4c92692d8d85c5b7a12' })
  trainerId!: string;

  @ApiProperty({ enum: QuizStatus, example: QuizStatus.DRAFT })
  status!: QuizStatus;

  @ApiProperty({ type: [TrainerQuestionResponseDto] })
  questions!: TrainerQuestionResponseDto[];

  static fromQuiz(quiz: TrainerQuizView): TrainerQuizResponseDto {
    return Object.assign(new TrainerQuizResponseDto(), quiz);
  }
}
