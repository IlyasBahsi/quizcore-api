import { QuestionType } from './quiz.schema.js';
import { isValidQuizQuestion } from './quiz-validation.js';

describe('isValidQuizQuestion', () => {
  const choiceQuestion = {
    type: QuestionType.SINGLE_CHOICE,
    prompt: 'Which answer is correct?',
    points: 2,
    options: ['First', 'Second'],
    correctOptionIndexes: [1],
  };

  it('accepts a valid single-choice question', () => {
    expect(isValidQuizQuestion(choiceQuestion)).toBe(true);
  });

  it('rejects duplicate or out-of-range correct option indexes', () => {
    expect(
      isValidQuizQuestion({
        ...choiceQuestion,
        correctOptionIndexes: [1, 1],
      }),
    ).toBe(false);
    expect(
      isValidQuizQuestion({
        ...choiceQuestion,
        correctOptionIndexes: [2],
      }),
    ).toBe(false);
  });

  it('requires explain questions to omit options and answer indexes', () => {
    expect(
      isValidQuizQuestion({
        type: QuestionType.EXPLAIN,
        prompt: 'Explain your reasoning.',
        points: 3,
        options: [],
        correctOptionIndexes: [],
      }),
    ).toBe(true);
    expect(
      isValidQuizQuestion({
        type: QuestionType.EXPLAIN,
        prompt: 'Explain your reasoning.',
        points: 3,
        options: [],
        correctOptionIndexes: [0],
      }),
    ).toBe(false);
  });
});
