import { NotFoundException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { Types } from 'mongoose';
import { Class } from './class.schema.js';
import { ClassesService } from './classes.service.js';

describe('ClassesService', () => {
  let classesService: ClassesService;
  const classModel = {
    updateOne: vi.fn(),
    findOneAndUpdate: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ClassesService,
        { provide: getModelToken(Class.name), useValue: classModel },
      ],
    }).compile();

    classesService = module.get(ClassesService);
  });

  it('uses an atomic add-to-set when enrolling a learner', async () => {
    classModel.updateOne.mockReturnValue({
      exec: vi.fn().mockResolvedValue({ matchedCount: 1 }),
    });
    await classesService.addLearner(
      '65f1a4c92692d8d85c5b7a10',
      '65f1a4c92692d8d85c5b7a11',
    );

    expect(classModel.updateOne).toHaveBeenCalledWith(
      { _id: '65f1a4c92692d8d85c5b7a10' },
      {
        $addToSet: {
          learnerIds: new Types.ObjectId('65f1a4c92692d8d85c5b7a11'),
        },
      },
      { session: undefined },
    );
  });

  it('scopes class updates to the requesting trainer', async () => {
    classModel.findOneAndUpdate.mockReturnValue({
      exec: vi.fn().mockResolvedValue(null),
    });

    await expect(
      classesService.updateOwned(
        '65f1a4c92692d8d85c5b7a10',
        '65f1a4c92692d8d85c5b7a11',
        { title: 'Updated title' },
      ),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(classModel.findOneAndUpdate).toHaveBeenCalledWith(
      {
        _id: '65f1a4c92692d8d85c5b7a10',
        trainerId: '65f1a4c92692d8d85c5b7a11',
      },
      { $set: { title: 'Updated title' } },
      { new: true, runValidators: true },
    );
  });
});
