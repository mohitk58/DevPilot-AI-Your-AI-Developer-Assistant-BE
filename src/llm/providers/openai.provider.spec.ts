import { ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const openAiMock = vi.hoisted(() => ({
  create: vi.fn(),
}));

vi.mock('openai', () => {
  class MockAPIError extends Error {
    status?: number;
    code?: string;
    type?: string;
    requestID?: string;
  }

  return {
    default: class {
      static APIError = MockAPIError;

      chat = {
        completions: {
          create: openAiMock.create,
        },
      };

      constructor() {}
    },
  };
});

import { OpenAiProvider } from './openai.provider.js';

describe('OpenAiProvider', () => {
  let provider: OpenAiProvider;

  const configServiceMock = {
    get: vi.fn((key: string, defaultValue?: string) => {
      const values: Record<string, string> = {
        OPENAI_API_KEY: 'test-api-key',
        OPENAI_MODEL: 'gpt-4.1-mini',
      };

      return values[key] ?? defaultValue;
    }),
  };

  beforeEach(() => {
    vi.clearAllMocks();

    provider = new OpenAiProvider(
      configServiceMock as unknown as ConfigService,
    );
  });

  it('should be defined', () => {
    expect(provider).toBeDefined();
  });

  it('should generate a response successfully', async () => {
    openAiMock.create.mockResolvedValue({
      model: 'gpt-4.1-mini',
      choices: [
        {
          message: {
            content: 'Implement authentication using JWT.',
          },
        },
      ],
      usage: {
        prompt_tokens: 100,
        completion_tokens: 50,
        total_tokens: 150,
      },
    });

    const result = await provider.generate([
      {
        role: 'user',
        content: 'Analyze this GitHub issue.',
      },
    ]);

    expect(result).toEqual({
      content: 'Implement authentication using JWT.',
      model: 'gpt-4.1-mini',
      usage: {
        promptTokens: 100,
        completionTokens: 50,
        totalTokens: 150,
      },
    });
  });

  it('should use the configured model and generation options', async () => {
    openAiMock.create.mockResolvedValue({
      model: 'gpt-4.1-mini',
      choices: [
        {
          message: {
            content: 'Analysis complete.',
          },
        },
      ],
      usage: {
        prompt_tokens: 10,
        completion_tokens: 20,
        total_tokens: 30,
      },
    });

    await provider.generate(
      [
        {
          role: 'user',
          content: 'Analyze this issue.',
        },
      ],
      {
        temperature: 0.5,
        maxTokens: 1000,
      },
    );

    expect(openAiMock.create).toHaveBeenCalledWith(
      expect.objectContaining({
        model: 'gpt-4.1-mini',
        temperature: 0.5,
        max_completion_tokens: 1000,
      }),
    );
  });

  it('should use default generation options when none are provided', async () => {
    openAiMock.create.mockResolvedValue({
      model: 'gpt-4.1-mini',
      choices: [
        {
          message: {
            content: 'Analysis complete.',
          },
        },
      ],
      usage: null,
    });

    await provider.generate([
      {
        role: 'user',
        content: 'Analyze this issue.',
      },
    ]);

    expect(openAiMock.create).toHaveBeenCalledWith(
      expect.objectContaining({
        temperature: 0.2,
        max_completion_tokens: 2000,
      }),
    );
  });

  it('should reject an empty AI response', async () => {
    openAiMock.create.mockResolvedValue({
      model: 'gpt-4.1-mini',
      choices: [
        {
          message: {
            content: null,
          },
        },
      ],
      usage: null,
    });

    await expect(
      provider.generate([
        {
          role: 'user',
          content: 'Analyze this issue.',
        },
      ]),
    ).rejects.toThrow(ServiceUnavailableException);
  });

  it('should return zero token usage when usage is unavailable', async () => {
    openAiMock.create.mockResolvedValue({
      model: 'gpt-4.1-mini',
      choices: [
        {
          message: {
            content: 'Analysis complete.',
          },
        },
      ],
      usage: null,
    });

    const result = await provider.generate([
      {
        role: 'user',
        content: 'Analyze this issue.',
      },
    ]);

    expect(result.usage).toEqual({
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
    });
  });

  it('should hide raw OpenAI errors from the caller', async () => {
    openAiMock.create.mockRejectedValue(
      new Error('Sensitive internal provider error'),
    );

    await expect(
      provider.generate([
        {
          role: 'user',
          content: 'Analyze this issue.',
        },
      ]),
    ).rejects.toThrow('AI provider request failed. Please try again later.');
  });

  it('should reject initialization when the API key is missing', () => {
    const configWithoutApiKey = {
      get: vi.fn((key: string, defaultValue?: string) => {
        if (key === 'OPENAI_API_KEY') return undefined;
        if (key === 'OPENAI_MODEL') return defaultValue;
        return undefined;
      }),
    };

    expect(
      () => new OpenAiProvider(configWithoutApiKey as unknown as ConfigService),
    ).toThrow('OPENAI_API_KEY is not configured.');
  });
});
