import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsString,
  Max,
  MaxLength,
  Min,
  Validate,
} from 'class-validator';
import { QuestionType } from '../quiz.schema.js';
import { isValidQuizQuestion } from '../quiz-validation.js';
import {
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';

@ValidatorConstraint({ name: 'validQuizQuestion', async: false })
export class ValidQuizQuestionConstraint implements ValidatorConstraintInterface {
  validate(_value: unknown, args: ValidationArguments): boolean {
    return isValidQuizQuestion(args.object);
  }

  defaultMessage(): string {
    return 'Question options and correctOptionIndexes do not match its type';
  }
}

export class QuizQuestionDto {
  @ApiProperty({ enum: QuestionType, example: QuestionType.SINGLE_CHOICE })
  @IsEnum(QuestionType)
  @Validate(ValidQuizQuestionConstraint)
  type!: QuestionType;

  @ApiProperty({ example: 'Which number is prime?', maxLength: 1000 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  prompt!: string;

  @ApiProperty({ example: 2, minimum: 1, maximum: 1000 })
  @IsInt()
  @Min(1)
  @Max(1000)
  points!: number;

  @ApiProperty({
    type: [String],
    example: ['4', '7', '9'],
  })
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  @MaxLength(300, { each: true })
  options!: string[];

  @ApiProperty({ type: [Number], example: [1] })
  @IsArray()
  @ArrayMaxSize(10)
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(0, { each: true })
  correctOptionIndexes!: number[];
}
