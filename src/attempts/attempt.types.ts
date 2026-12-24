import type { AttemptStatus } from './attempt.schema.js';

export interface SubmitAttemptAnswerInput {
  questionId: string;
  selectedIndexes?: number[];
  textAnswer?: string;
}

export interface SubmitAttemptInput {
  answers: SubmitAttemptAnswerInput[];
}

export interface GradeAttemptAnswerInput {
  questionId: string;
  awardedPoints: number;
}

export interface GradeAttemptInput {
  grades: GradeAttemptAnswerInput[];
}

export interface AttemptAnswerView {
  questionId: string;
  selectedIndexes?: number[];
  textAnswer?: string;
  awardedPoints?: number;
  graded: boolean;
}

export interface AttemptView {
  id: string;
  quizId: string;
  learnerId: string;
  status: AttemptStatus;
  answers: AttemptAnswerView[];
  maxScore: number;
  score?: number;
  percentage?: number;
}
