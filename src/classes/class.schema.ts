import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { User } from '../users/user.schema.js';

@Schema({ timestamps: true, collection: 'classes' })
export class Class {
  @Prop({ type: String, required: true, trim: true })
  title!: string;

  @Prop({ type: String, default: '', trim: true })
  description!: string;

  @Prop({ type: Types.ObjectId, ref: User.name, required: true })
  trainerId!: Types.ObjectId;

  @Prop({
    type: [{ type: Types.ObjectId, ref: User.name }],
    default: [],
  })
  learnerIds!: Types.ObjectId[];
}

export const ClassSchema = SchemaFactory.createForClass(Class);
