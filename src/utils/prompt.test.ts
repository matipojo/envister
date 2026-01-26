import { promptConfirmation } from './prompt';
import * as readline from 'readline';

jest.mock('readline');

describe('promptConfirmation', () => {
  let mockClose: jest.Mock;
  let mockQuestion: jest.Mock;

  beforeEach(() => {
    mockClose = jest.fn();
    mockQuestion = jest.fn();

    (readline.createInterface as jest.Mock).mockReturnValue({
      question: mockQuestion,
      close: mockClose,
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should return true when user answers "y"', async () => {
    mockQuestion.mockImplementation((_question: string, callback: (answer: string) => void) => {
      callback('y');
    });

    const result = await promptConfirmation();

    expect(result).toBe(true);
    expect(mockClose).toHaveBeenCalled();
  });

  it('should return true when user answers "yes"', async () => {
    mockQuestion.mockImplementation((_question: string, callback: (answer: string) => void) => {
      callback('yes');
    });

    const result = await promptConfirmation();

    expect(result).toBe(true);
  });

  it('should return true when user answers "YES" (case insensitive)', async () => {
    mockQuestion.mockImplementation((_question: string, callback: (answer: string) => void) => {
      callback('YES');
    });

    const result = await promptConfirmation();

    expect(result).toBe(true);
  });

  it('should return false when user answers "n"', async () => {
    mockQuestion.mockImplementation((_question: string, callback: (answer: string) => void) => {
      callback('n');
    });

    const result = await promptConfirmation();

    expect(result).toBe(false);
  });

  it('should return false when user answers "no"', async () => {
    mockQuestion.mockImplementation((_question: string, callback: (answer: string) => void) => {
      callback('no');
    });

    const result = await promptConfirmation();

    expect(result).toBe(false);
  });

  it('should return false when user presses enter without input', async () => {
    mockQuestion.mockImplementation((_question: string, callback: (answer: string) => void) => {
      callback('');
    });

    const result = await promptConfirmation();

    expect(result).toBe(false);
  });

  it('should use custom message when provided', async () => {
    mockQuestion.mockImplementation((question: string, callback: (answer: string) => void) => {
      expect(question).toContain('Custom message?');
      callback('y');
    });

    await promptConfirmation('Custom message?');

    expect(mockQuestion).toHaveBeenCalled();
  });

  it('should use default message when not provided', async () => {
    mockQuestion.mockImplementation((question: string, callback: (answer: string) => void) => {
      expect(question).toContain('Do you want to continue with these changes?');
      callback('y');
    });

    await promptConfirmation();

    expect(mockQuestion).toHaveBeenCalled();
  });
});

