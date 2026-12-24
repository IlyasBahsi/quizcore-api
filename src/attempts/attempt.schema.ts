import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { Quiz } from '../quizzes/quiz.schema.js';
import { User } from '../users/user.schema.js';

export enum AttemptStatus {
  SUBMITTED = 'SUBMITTED',
  GRADED = 'GRADED',
}

@Schema({ _id: false })
export class AttemptAnswer {
  @Prop({ type: Types.ObjectId, required: true })
  questionId!: Types.ObjectId;

  @Prop({ type: [Number] })
  selectedIndexes?: number[];

  @Prop({ type: String })
  textAnswer?: string;

  @Prop({ type: Number, min: 0 })
  awardedPoints?: number;

  @Prop({ type: Boolean, required: true })
  graded!: boolean;
}

export const AttemptAnswerSchema = SchemaFactory.createForClass(AttemptAnswer);

@Schema({ timestamps: true, optimisticConcurrency: true })
export class Attempt {
  @Prop({ type: Types.ObjectId, ref: Quiz.name, required: true })
  quizId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: User.name, required: true })
  learnerId!: Types.ObjectId;

  @Prop({
    type: String,
    enum: AttemptStatus,
    default: AttemptStatus.SUBMITTED,
    required: true,
  })
  status!: AttemptStatus;

  @Prop({ type: [AttemptAnswerSchema], required: true })
  answers!: AttemptAnswer[];

  @Prop({ type: Number, required: true, min: 0 })
  maxScore!: number;

  @Prop({ type: Number, min: 0 })
  score?: number;

  @Prop({ type: Number, min: 0, max: 100 })
  percentage?: number;
}

export const AttemptSchema = SchemaFactory.createForClass(Attempt);
AttemptSchema.index({ quizId: 1, learnerId: 1 }, { unique: true });
