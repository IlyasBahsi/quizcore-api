import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { Class } from '../classes/class.schema.js';
import { User } from '../users/user.schema.js';

export enum InvitationStatus {
  PENDING = 'PENDING',
  ACCEPTED = 'ACCEPTED',
  REJECTED = 'REJECTED',
}

@Schema({ timestamps: true })
export class Invitation {
  @Prop({ type: Types.ObjectId, ref: Class.name, required: true })
  classId!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: User.name, required: true })
  learnerId!: Types.ObjectId;

  @Prop({
    type: String,
    enum: InvitationStatus,
    default: InvitationStatus.PENDING,
    required: true,
  })
  status!: InvitationStatus;
}

export const InvitationSchema = SchemaFactory.createForClass(Invitation);
InvitationSchema.index({ classId: 1, learnerId: 1 }, { unique: true });
