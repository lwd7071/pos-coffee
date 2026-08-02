import { beforeEach, describe, expect, it, vi } from 'vitest';

const fakes = vi.hoisted(() => ({
  completionCreate: vi.fn(),
  groqOptions: null,
}));

vi.mock('groq-sdk', () => ({
  default: class GroqMock {
    constructor(options) {
      fakes.groqOptions = options;
      this.chat = { completions: { create: fakes.completionCreate } };
    }
  },
}));

import { generateReviewReport } from '../src/services/aiReviewService.js';

beforeEach(() => {
  vi.clearAllMocks();
  process.env.GROQ_API_KEY = 'test-groq-key';
});

describe('generateReviewReport', () => {
  const mockParams = {
    period: '01/08/2026 - 02/08/2026',
    totalReviews: 5,
    counts: { SATISFIED: 3, NEUTRAL: 1, UNSATISFIED: 1 },
    comments: [
      { rating: 'SATISFIED', comment: 'Cà phê rất ngon' },
      { rating: 'UNSATISFIED', comment: 'Phục vụ hơi chậm' }
    ]
  };

  it('should return the parsed report on success', async () => {
    fakes.completionCreate.mockResolvedValue({
      choices: [{
        message: {
          content: JSON.stringify({
            summary: 'Nhìn chung tích cực',
            strengths: ['Cà phê ngon'],
            weaknesses: ['Phục vụ chậm'],
            recommendation: 'Cải thiện tốc độ'
          }),
        },
      }],
    });

    const result = await generateReviewReport(mockParams);

    expect(fakes.groqOptions).toEqual({ apiKey: 'test-groq-key' });
    expect(fakes.completionCreate).toHaveBeenCalledWith({
      model: 'openai/gpt-oss-120b',
      messages: [
        {
          role: 'system',
          content: expect.stringContaining('Trả lời CHỈ bằng JSON thuần'),
        },
        {
          role: 'user',
          content: expect.stringContaining('01/08/2026 - 02/08/2026'),
        },
      ],
      response_format: { type: 'json_object' },
    }, expect.objectContaining({
      signal: expect.any(AbortSignal)
    }));
    
    // Test the abort controller is passed
    const callArgs = fakes.completionCreate.mock.calls[0][1];
    expect(callArgs.signal).toBeInstanceOf(AbortSignal);

    expect(result).toEqual({
      summary: 'Nhìn chung tích cực',
      strengths: ['Cà phê ngon'],
      weaknesses: ['Phục vụ chậm'],
      recommendation: 'Cải thiện tốc độ'
    });
  });

  it('should return null and log error when Groq fails', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    fakes.completionCreate.mockRejectedValue(new Error('rate limited'));

    const result = await generateReviewReport(mockParams);

    expect(result).toBeNull();
    expect(errorSpy).toHaveBeenCalledWith('AI generate review report failed:', expect.any(Error));
    errorSpy.mockRestore();
  });

  it('clears the timeout when Groq rejects before the deadline', async () => {
    vi.useFakeTimers();
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    fakes.completionCreate.mockRejectedValue(new Error('rate limited'));

    try {
      await expect(generateReviewReport(mockParams)).resolves.toBeNull();
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      errorSpy.mockRestore();
      vi.useRealTimers();
    }
  });
  it('aborts a Groq request after the 15 second deadline', async () => {
    vi.useFakeTimers();
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    fakes.completionCreate.mockImplementation((_request, { signal }) => (
      new Promise((_resolve, reject) => {
        signal.addEventListener('abort', () => reject(new Error('aborted')));
      })
    ));

    try {
      const request = generateReviewReport(mockParams);
      await vi.advanceTimersByTimeAsync(15000);
      await expect(request).resolves.toBeNull();
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      errorSpy.mockRestore();
      vi.useRealTimers();
    }
  });
  it('should return null and log error when JSON parsing fails', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    fakes.completionCreate.mockResolvedValue({
      choices: [{ message: { content: 'not-json' } }],
    });

    const result = await generateReviewReport(mockParams);

    expect(result).toBeNull();
    expect(errorSpy).toHaveBeenCalledWith('AI generate review report failed:', expect.any(Error));
    errorSpy.mockRestore();
  });
});