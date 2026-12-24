import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import type { Connection, HydratedDocument, Model } from 'mongoose';
import { ClassesService } from '../classes/classes.service.js';
import { UserRole } from '../users/user.schema.js';
import { UsersService } from '../users/users.service.js';
import { Invitation, InvitationStatus } from './invitation.schema.js';
import type { InvitationView } from './invitation.types.js';

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 11000
  );
}

@Injectable()
export class InvitationsService {
  constructor(
    @InjectModel(Invitation.name)
    private readonly invitationModel: Model<Invitation>,
    @InjectConnection()
    private readonly connection: Connection,
    private readonly classesService: ClassesService,
    private readonly usersService: UsersService,
  ) {}

  async create(
    classId: string,
    trainerId: string,
    email: string,
  ): Promise<InvitationView> {
    const classView = await this.classesService.findOwned(classId, trainerId);
    const learner = await this.usersService.findPublicByEmail(email);
    if (!learner || learner.role !== UserRole.LEARNER) {
      throw new NotFoundException('Learner not found');
    }
    if (classView.learnerIds.includes(learner.id)) {
      throw new ConflictException('Learner is already enrolled');
    }

    const classObjectId = new Types.ObjectId(classId);
    const learnerObjectId = new Types.ObjectId(learner.id);
    const existing = await this.invitationModel
      .findOne({ classId: classObjectId, learnerId: learnerObjectId })
      .select('_id')
      .exec();
    if (existing) {
      throw new ConflictException('Learner has already been invited');
    }

    try {
      const [invitation] = await this.invitationModel.create([
        {
          classId: classObjectId,
          learnerId: learnerObjectId,
          status: InvitationStatus.PENDING,
        },
      ]);
      return this.toInvitationView(invitation);
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw new ConflictException('Learner has already been invited');
      }
      throw error;
    }
  }

  async findPendingForLearner(learnerId: string): Promise<InvitationView[]> {
    const invitations = await this.invitationModel
      .find({ learnerId, status: InvitationStatus.PENDING })
      .sort({ createdAt: -1 })
      .exec();
    return invitations.map((invitation) => this.toInvitationView(invitation));
  }

  async accept(
    invitationId: string,
    learnerId: string,
  ): Promise<InvitationView> {
    if (!Types.ObjectId.isValid(invitationId)) {
      throw new NotFoundException('Pending invitation not found');
    }

    return this.connection.transaction(async (session) => {
      const invitation = await this.invitationModel
        .findOneAndUpdate(
          {
            _id: invitationId,
            learnerId,
            status: InvitationStatus.PENDING,
          },
          { $set: { status: InvitationStatus.ACCEPTED } },
          { new: true, runValidators: true, session },
        )
        .exec();
      if (!invitation) {
        throw new NotFoundException('Pending invitation not found');
      }

      await this.classesService.addLearner(
        invitation.classId.toString(),
        learnerId,
        session,
      );
      return this.toInvitationView(invitation);
    });
  }

  async reject(
    invitationId: string,
    learnerId: string,
  ): Promise<InvitationView> {
    if (!Types.ObjectId.isValid(invitationId)) {
      throw new NotFoundException('Pending invitation not found');
    }

    const invitation = await this.invitationModel
      .findOneAndUpdate(
        {
          _id: invitationId,
          learnerId,
          status: InvitationStatus.PENDING,
        },
        { $set: { status: InvitationStatus.REJECTED } },
        { new: true, runValidators: true },
      )
      .exec();
    if (!invitation) {
      throw new NotFoundException('Pending invitation not found');
    }
    return this.toInvitationView(invitation);
  }

  private toInvitationView(
    invitation: HydratedDocument<Invitation>,
  ): InvitationView {
    return {
      id: invitation.id,
      classId: invitation.classId.toString(),
      learnerId: invitation.learnerId.toString(),
      status: invitation.status,
    };
  }
}
