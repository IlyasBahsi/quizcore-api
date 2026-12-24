import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsInt,
  IsMongoId,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export class GradeAttemptAnswerDto {
  @ApiProperty({ example: '65f1a4c92692d8d85c5b7a20' })
  @IsMongoId()
  questionId!: string;

  @ApiProperty({ example: 3, minimum: 0, maximum: 1000 })
  @IsInt()
  @Min(0)
  @Max(1000)
  awardedPoints!: number;
}

export class GradeAttemptDto {
  @ApiProperty({ type: [GradeAttemptAnswerDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ArrayUnique((grade: GradeAttemptAnswerDto) => grade.questionId)
  @ValidateNested({ each: true })
  @Type(() => GradeAttemptAnswerDto)
  grades!: GradeAttemptAnswerDto[];
}
