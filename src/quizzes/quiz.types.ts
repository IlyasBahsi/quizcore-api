import type { QuestionType, QuizStatus } from './quiz.schema.js';

export interface QuizQuestionInput {
  type: QuestionType;
  prompt: string;
  points: number;
  options: string[];
  correctOptionIndexes: number[];
}

export interface CreateQuizInput {
  title: string;
  classId: string;
  questions?: QuizQuestionInput[];
}

export interface UpdateQuizInput {
  title?: string;
  questions?: QuizQuestionInput[];
}

export type TrainerQuizQuestionView = QuizQuestionInput;

export interface LearnerQuizQuestionView extends Omit<
  QuizQuestionInput,
  'correctOptionIndexes'
> {}

export interface TrainerQuizView {
  id: string;
  title: string;
  classId: string;
  trainerId: string;
  status: QuizStatus;
  questions: TrainerQuizQuestionView[];
}

export interface LearnerQuizView {
  id: string;
  title: string;
  classId: string;
  trainerId: string;
  status: QuizStatus;
  questions: LearnerQuizQuestionView[];
}

export type AccessibleQuizView =
  | { audience: 'trainer'; quiz: TrainerQuizView }
  | { audience: 'learner'; quiz: LearnerQuizView };
