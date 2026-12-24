import { QuestionType } from './quiz.schema.js';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every((item) => typeof item === 'string' && item.trim().length > 0)
  );
}

function isNumberArray(value: unknown): value is number[] {
  return (
    Array.isArray(value) &&
    value.every((item) => typeof item === 'number' && Number.isInteger(item))
  );
}

export function isValidQuizQuestion(value: unknown): boolean {
  if (!isRecord(value)) {
    return false;
  }

  const { type, prompt, points } = value;
  const options = value.options;
  const correctOptionIndexes = value.correctOptionIndexes;
  if (
    (type !== QuestionType.SINGLE_CHOICE &&
      type !== QuestionType.MULTIPLE_CHOICE &&
      type !== QuestionType.EXPLAIN) ||
    typeof prompt !== 'string' ||
    prompt.trim().length === 0 ||
    typeof points !== 'number' ||
    !Number.isInteger(points) ||
    points < 1 ||
    !Array.isArray(options) ||
    !isNumberArray(correctOptionIndexes)
  ) {
    return false;
  }

  if (type === QuestionType.EXPLAIN) {
    return options.length === 0 && correctOptionIndexes.length === 0;
  }

  if (!isStringArray(options) || options.length < 2) {
    return false;
  }
  if (
    correctOptionIndexes.length === 0 ||
    new Set(correctOptionIndexes).size !== correctOptionIndexes.length ||
    correctOptionIndexes.some((index) => index < 0 || index >= options.length)
  ) {
    return false;
  }

  return (
    type !== QuestionType.SINGLE_CHOICE || correctOptionIndexes.length === 1
  );
}
