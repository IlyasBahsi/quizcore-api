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

export interface TrainerQuizQuestionView extends QuizQuestionInput {
  questionId: string;
}

export interface LearnerQuizQuestionView extends Omit<
  QuizQuestionInput,
  'correctOptionIndexes'
> {
  questionId: string;
}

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

export interface QuizGradingQuestion {
  questionId: string;
  type: QuestionType;
  points: number;
  options: string[];
  correctOptionIndexes: number[];
}

export interface QuizGradingData {
  id: string;
  classId: string;
  trainerId: string;
  status: QuizStatus;
  questions: QuizGradingQuestion[];
}

export type AccessibleQuizView =
  | { audience: 'trainer'; quiz: TrainerQuizView }
  | { audience: 'learner'; quiz: LearnerQuizView };
