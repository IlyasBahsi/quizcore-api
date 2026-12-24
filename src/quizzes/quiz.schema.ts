import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { Class } from '../classes/class.schema.js';
import { User } from '../users/user.schema.js';

export enum QuizStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  CLOSED = 'CLOSED',
}

export enum QuestionType {
  SINGLE_CHOICE = 'SINGLE_CHOICE',
  MULTIPLE_CHOICE = 'MULTIPLE_CHOICE',
  EXPLAIN = 'EXPLAIN',
}

@Schema()
export class QuizQuestion {
  _id!: Types.ObjectId;

  @Prop({ type: String, enum: QuestionType, required: true })
  type!: QuestionType;

  @Prop({ type: String, required: true, trim: true })
  prompt!: string;

  @Prop({ type: Number, required: true, min: 1 })
  points!: number;

  @Prop({ type: [String], default: [] })
  options!: string[];

  @Prop({ type: [Number], default: [] })
  correctOptionIndexes!: number[];
}

export const QuizQuestionSchema = SchemaFactory.createForClass(QuizQuestion);

@Schema({ timestamps: true })
export class Quiz {
  @Prop({ type: String, required: true, trim: true })
  title!: string;

  @Prop({ type: Types.ObjectId, ref: Class.name, required: true })
  classId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: User.name, required: true })
  trainerId!: Types.ObjectId;

  @Prop({
    type: String,
    enum: QuizStatus,
    default: QuizStatus.DRAFT,
    required: true,
  })
  status!: QuizStatus;

  @Prop({ type: [QuizQuestionSchema], default: [] })
  questions!: QuizQuestion[];
}

export const QuizSchema = SchemaFactory.createForClass(Quiz);
