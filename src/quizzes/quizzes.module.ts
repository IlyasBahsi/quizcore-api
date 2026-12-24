import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../auth/auth.module.js';
import { ClassesModule } from '../classes/classes.module.js';
import { Quiz, QuizSchema } from './quiz.schema.js';
import {
  LearnerQuizzesController,
  QuizzesController,
} from './quizzes.controller.js';
import { QuizzesService } from './quizzes.service.js';

@Module({
  imports: [
    AuthModule,
    ClassesModule,
    MongooseModule.forFeature([{ name: Quiz.name, schema: QuizSchema }]),
  ],
  controllers: [QuizzesController, LearnerQuizzesController],
  providers: [QuizzesService],
  exports: [QuizzesService],
})
export class QuizzesModule {}
