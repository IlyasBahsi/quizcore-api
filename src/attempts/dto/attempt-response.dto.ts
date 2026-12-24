import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AttemptStatus } from '../attempt.schema.js';
import type { AttemptView } from '../attempt.types.js';

export class AttemptAnswerResponseDto {
  @ApiProperty({ example: '65f1a4c92692d8d85c5b7a20' })
  questionId!: string;

  @ApiProperty({ type: [Number], example: [1], required: false })
  selectedIndexes?: number[];

  @ApiProperty({
    example: 'Because 7 is divisible only by 1 and itself.',
    required: false,
  })
  textAnswer?: string;

  @ApiProperty({ example: 3, required: false })
  awardedPoints?: number;

  @ApiProperty({ example: false })
  graded!: boolean;
}

export class AttemptResponseDto {
  @ApiProperty({ example: '65f1a4c92692d8d85c5b7a30' })
  id!: string;

  @ApiProperty({ example: '65f1a4c92692d8d85c5b7a10' })
  quizId!: string;

  @ApiProperty({ example: '65f1a4c92692d8d85c5b7a11' })
  learnerId!: string;

  @ApiProperty({ enum: AttemptStatus, example: AttemptStatus.SUBMITTED })
  status!: AttemptStatus;

  @ApiProperty({ type: [AttemptAnswerResponseDto] })
  answers!: AttemptAnswerResponseDto[];

  @ApiProperty({ example: 10 })
  maxScore!: number;

  @ApiPropertyOptional({ example: 8 })
  score?: number;

  @ApiPropertyOptional({ example: 80 })
  percentage?: number;

  static fromAttempt(attempt: AttemptView): AttemptResponseDto {
    return Object.assign(new AttemptResponseDto(), attempt);
  }
}
