import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { LlmService } from './llm.service.js';
import { LLM_PROVIDER } from './llm.provider.js';

import type { LlmGenerationResult, LlmMessage } from './llm.provider.js';

describe('LlmService', () => {
  let service: LlmService;

  const llmProviderMock = {
    generate: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LlmService,
        {
          provide: LLM_PROVIDER,
          useValue: llmProviderMock,
        },
      ],
    }).compile();

    service = module.get<LlmService>(LlmService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should delegate message generation to the configured provider', async () => {
    const messages: LlmMessage[] = [
      {
        role: 'system',
        content: 'You are a senior software engineer.',
      },
      {
        role: 'user',
        content: 'Analyze this GitHub issue.',
      },
    ];

    const expectedResult: LlmGenerationResult = {
      content: 'This issue requires authentication implementation.',
      model: 'gpt-4.1-mini',
      usage: {
        promptTokens: 100,
        completionTokens: 50,
        totalTokens: 150,
      },
    };

    llmProviderMock.generate.mockResolvedValue(expectedResult);

    await expect(service.generate(messages)).resolves.toEqual(expectedResult);

    expect(llmProviderMock.generate).toHaveBeenCalledWith(messages, undefined);
  });

  it('should forward generation options to the provider', async () => {
    const messages: LlmMessage[] = [
      {
        role: 'user',
        content: 'Explain this code.',
      },
    ];

    const options = {
      temperature: 0.3,
      maxTokens: 1000,
    };

    llmProviderMock.generate.mockResolvedValue({
      content: 'Code explanation',
      model: 'gpt-4.1-mini',
      usage: {
        promptTokens: 20,
        completionTokens: 30,
        totalTokens: 50,
      },
    });

    await service.generate(messages, options);

    expect(llmProviderMock.generate).toHaveBeenCalledWith(messages, options);
  });

  it('should propagate provider errors to the caller', async () => {
    const providerError = new Error('AI provider request failed');

    llmProviderMock.generate.mockRejectedValue(providerError);

    await expect(
      service.generate([
        {
          role: 'user',
          content: 'Analyze this issue.',
        },
      ]),
    ).rejects.toThrow('AI provider request failed');
  });
});
