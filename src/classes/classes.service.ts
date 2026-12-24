import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { Class } from './class.schema.js';
import type {
  ClassView,
  CreateClassInput,
  UpdateClassInput,
} from './class.types.js';
import type { ClientSession, HydratedDocument, Model } from 'mongoose';

@Injectable()
export class ClassesService {
  constructor(
    @InjectModel(Class.name)
    private readonly classModel: Model<Class>,
  ) {}

  async create(trainerId: string, input: CreateClassInput): Promise<ClassView> {
    const created = await this.classModel.create({
      ...input,
      trainerId: new Types.ObjectId(trainerId),
      learnerIds: [],
    });
    return this.toClassView(created);
  }

  async updateOwned(
    classId: string,
    trainerId: string,
    input: UpdateClassInput,
  ): Promise<ClassView> {
    if (!Types.ObjectId.isValid(classId)) {
      throw new NotFoundException('Class not found');
    }

    const updated = await this.classModel
      .findOneAndUpdate(
        { _id: classId, trainerId },
        { $set: input },
        { new: true, runValidators: true },
      )
      .exec();
    if (!updated) {
      throw new NotFoundException('Class not found');
    }
    return this.toClassView(updated);
  }

  async findOwned(classId: string, trainerId: string): Promise<ClassView> {
    if (!Types.ObjectId.isValid(classId)) {
      throw new NotFoundException('Class not found');
    }

    const found = await this.classModel
      .findOne({ _id: classId, trainerId })
      .exec();
    if (!found) {
      throw new NotFoundException('Class not found');
    }
    return this.toClassView(found);
  }

  async findEnrolled(classId: string, learnerId: string): Promise<ClassView> {
    if (!Types.ObjectId.isValid(classId)) {
      throw new NotFoundException('Class not found');
    }

    const found = await this.classModel
      .findOne({ _id: classId, learnerIds: learnerId })
      .exec();
    if (!found) {
      throw new NotFoundException('Class not found');
    }
    return this.toClassView(found);
  }

  async addLearner(
    classId: string,
    learnerId: string,
    session?: ClientSession,
  ): Promise<void> {
    const result = await this.classModel
      .updateOne(
        { _id: classId },
        { $addToSet: { learnerIds: new Types.ObjectId(learnerId) } },
        { session },
      )
      .exec();
    if (result.matchedCount === 0) {
      throw new NotFoundException('Class not found');
    }
  }

  private toClassView(classDocument: HydratedDocument<Class>): ClassView {
    return {
      id: classDocument.id,
      title: classDocument.title,
      description: classDocument.description,
      trainerId: classDocument.trainerId.toString(),
      learnerIds: classDocument.learnerIds.map((id) => id.toString()),
    };
  }
}
