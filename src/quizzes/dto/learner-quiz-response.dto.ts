import { ApiProperty } from '@nestjs/swagger';
import { QuestionType, QuizStatus } from '../quiz.schema.js';
import type { LearnerQuizView } from '../quiz.types.js';

export class LearnerQuestionResponseDto {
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
}

export class LearnerQuizResponseDto {
  @ApiProperty({ example: '65f1a4c92692d8d85c5b7a10' })
  id!: string;

  @ApiProperty({ example: 'Algebra Unit 1' })
  title!: string;

  @ApiProperty({ example: '65f1a4c92692d8d85c5b7a11' })
  classId!: string;

  @ApiProperty({ example: '65f1a4c92692d8d85c5b7a12' })
  trainerId!: string;

  @ApiProperty({ enum: QuizStatus, example: QuizStatus.PUBLISHED })
  status!: QuizStatus;

  @ApiProperty({ type: [LearnerQuestionResponseDto] })
  questions!: LearnerQuestionResponseDto[];

  static fromQuiz(quiz: LearnerQuizView): LearnerQuizResponseDto {
    return Object.assign(new LearnerQuizResponseDto(), quiz);
  }
}
