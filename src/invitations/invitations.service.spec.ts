import { ConflictException, NotFoundException } from '@nestjs/common';
import { getConnectionToken, getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { ClassesService } from '../classes/classes.service.js';
import { UserRole } from '../users/user.schema.js';
import { UsersService } from '../users/users.service.js';
import { Invitation, InvitationStatus } from './invitation.schema.js';
import { InvitationsService } from './invitations.service.js';

describe('InvitationsService', () => {
  let invitationsService: InvitationsService;
  const invitationModel = {
    findOne: vi.fn(),
    findOneAndUpdate: vi.fn(),
  };
  const connection = {
    transaction: vi.fn(),
  };
  const classesService = {
    findOwned: vi.fn(),
    addLearner: vi.fn(),
  };
  const usersService = {
    findPublicByEmail: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InvitationsService,
        {
          provide: getModelToken(Invitation.name),
          useValue: invitationModel,
        },
        { provide: getConnectionToken(), useValue: connection },
        { provide: ClassesService, useValue: classesService },
        { provide: UsersService, useValue: usersService },
      ],
    }).compile();

    invitationsService = module.get(InvitationsService);
  });

  it('returns 404 when the requested email is not a learner', async () => {
    classesService.findOwned.mockResolvedValue({
      id: '65f1a4c92692d8d85c5b7a10',
      learnerIds: [],
    });
    usersService.findPublicByEmail.mockResolvedValue(null);

    await expect(
      invitationsService.create(
        '65f1a4c92692d8d85c5b7a10',
        '65f1a4c92692d8d85c5b7a11',
        'missing@example.com',
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects invitations for learners already enrolled in the class', async () => {
    const learnerId = '65f1a4c92692d8d85c5b7a12';
    classesService.findOwned.mockResolvedValue({
      id: '65f1a4c92692d8d85c5b7a10',
      learnerIds: [learnerId],
    });
    usersService.findPublicByEmail.mockResolvedValue({
      id: learnerId,
      role: UserRole.LEARNER,
    });

    await expect(
      invitationsService.create(
        '65f1a4c92692d8d85c5b7a10',
        '65f1a4c92692d8d85c5b7a11',
        'learner@example.com',
      ),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(invitationModel.findOne).not.toHaveBeenCalled();
  });

  it('accepts a pending invitation and enrolls within a transaction', async () => {
    const session = {};
    const invitation = {
      id: '65f1a4c92692d8d85c5b7a13',
      classId: '65f1a4c92692d8d85c5b7a10',
      learnerId: '65f1a4c92692d8d85c5b7a12',
      status: InvitationStatus.ACCEPTED,
    };
    invitationModel.findOneAndUpdate.mockReturnValue({
      exec: vi.fn().mockResolvedValue(invitation),
    });
    connection.transaction.mockImplementation(
      (operation: (transactionSession: object) => Promise<unknown>) =>
        operation(session),
    );

    const result = await invitationsService.accept(
      invitation.id,
      invitation.learnerId,
    );

    expect(invitationModel.findOneAndUpdate).toHaveBeenCalledWith(
      {
        _id: invitation.id,
        learnerId: invitation.learnerId,
        status: InvitationStatus.PENDING,
      },
      { $set: { status: InvitationStatus.ACCEPTED } },
      { new: true, runValidators: true, session },
    );
    expect(classesService.addLearner).toHaveBeenCalledWith(
      invitation.classId,
      invitation.learnerId,
      session,
    );
    expect(result.status).toBe(InvitationStatus.ACCEPTED);
  });
});
