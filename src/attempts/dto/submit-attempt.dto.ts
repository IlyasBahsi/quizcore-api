import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsInt,
  IsMongoId,
  IsString,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class SubmitAttemptAnswerDto {
  @ApiProperty({ example: '65f1a4c92692d8d85c5b7a20' })
  @IsMongoId()
  questionId!: string;

  @ApiProperty({ type: [Number], example: [1], required: false })
  @ValidateIf((_object, value) => value !== undefined)
  @IsArray()
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(0, { each: true })
  selectedIndexes?: number[];

  @ApiProperty({
    example: 'Because 7 is divisible only by 1 and itself.',
    maxLength: 10000,
    required: false,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @MaxLength(10000)
  textAnswer?: string;
}

export class SubmitAttemptDto {
  @ApiProperty({ type: [SubmitAttemptAnswerDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ArrayUnique((answer: SubmitAttemptAnswerDto) => answer.questionId)
  @ValidateNested({ each: true })
  @Type(() => SubmitAttemptAnswerDto)
  answers!: SubmitAttemptAnswerDto[];
}
