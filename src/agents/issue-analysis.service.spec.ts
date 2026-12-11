import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IssueAnalysisService } from './issue-analysis.service.js';
import { LlmService } from '../llm/llm.service.js';

describe('IssueAnalysisService', () => {
  let service: IssueAnalysisService;

  const llmServiceMock = {
    generate: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IssueAnalysisService,
        {
          provide: LlmService,
          useValue: llmServiceMock,
        },
      ],
    }).compile();

    service = module.get<IssueAnalysisService>(IssueAnalysisService);
  });

  const validAnalysis = {
    summary: 'Implement JWT authentication',
    requirements: ['Implement login', 'Generate JWT tokens'],
    technicalConsiderations: ['Use NestJS guards'],
    acceptanceCriteria: ['Valid login returns a token'],
    potentialRisks: ['Token expiration must be handled'],
  };

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should generate a valid issue analysis', async () => {
    llmServiceMock.generate.mockResolvedValue({
      content: JSON.stringify(validAnalysis),
      model: 'gpt-4.1-mini',
      usage: {
        promptTokens: 100,
        completionTokens: 150,
        totalTokens: 250,
      },
    });

    const result = await service.analyzeIssue(
      'https://github.com/octocat/Hello-World',
      'Add authentication',
      'Implement JWT authentication for users.',
    );

    expect(result).toEqual(validAnalysis);

    expect(llmServiceMock.generate).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ role: 'system' }),
        expect.objectContaining({ role: 'user' }),
      ]),
      {
        temperature: 0.2,
        maxTokens: 2000,
      },
    );
  });

  it('should reject invalid JSON from the AI provider', async () => {
    llmServiceMock.generate.mockResolvedValue({
      content: 'This is not valid JSON',
      model: 'gpt-4.1-mini',
      usage: {
        promptTokens: 10,
        completionTokens: 10,
        totalTokens: 20,
      },
    });

    await expect(
      service.analyzeIssue(
        'https://github.com/octocat/Hello-World',
        'Add authentication',
        'Implement JWT authentication.',
      ),
    ).rejects.toThrow('AI provider returned an invalid JSON response.');
  });

  it('should reject an invalid analysis structure', async () => {
    llmServiceMock.generate.mockResolvedValue({
      content: JSON.stringify({
        summary: 'Authentication',
      }),
      model: 'gpt-4.1-mini',
      usage: {
        promptTokens: 10,
        completionTokens: 10,
        totalTokens: 20,
      },
    });

    await expect(
      service.analyzeIssue(
        'https://github.com/octocat/Hello-World',
        'Add authentication',
        'Implement JWT authentication.',
      ),
    ).rejects.toThrow(
      'AI analysis field "requirements" must be an array of non-empty strings.',
    );
  });

  it('should reject an empty summary', async () => {
    llmServiceMock.generate.mockResolvedValue({
      content: JSON.stringify({
        ...validAnalysis,
        summary: ' ',
      }),
      model: 'gpt-4.1-mini',
      usage: {
        promptTokens: 10,
        completionTokens: 10,
        totalTokens: 20,
      },
    });

    await expect(
      service.analyzeIssue(
        'https://github.com/octocat/Hello-World',
        'Add authentication',
        'Implement JWT authentication.',
      ),
    ).rejects.toThrow(
      'AI analysis field "summary" must be a non-empty string.',
    );
  });

  it('should reject non-string array items', async () => {
    llmServiceMock.generate.mockResolvedValue({
      content: JSON.stringify({
        ...validAnalysis,
        requirements: ['Implement login', 123],
      }),
      model: 'gpt-4.1-mini',
      usage: {
        promptTokens: 10,
        completionTokens: 10,
        totalTokens: 20,
      },
    });

    await expect(
      service.analyzeIssue(
        'https://github.com/octocat/Hello-World',
        'Add authentication',
        'Implement JWT authentication.',
      ),
    ).rejects.toThrow(
      'AI analysis field "requirements" must be an array of non-empty strings.',
    );
  });

  it('should reject an array instead of an analysis object', async () => {
    llmServiceMock.generate.mockResolvedValue({
      content: JSON.stringify([validAnalysis]),
      model: 'gpt-4.1-mini',
      usage: {
        promptTokens: 10,
        completionTokens: 10,
        totalTokens: 20,
      },
    });

    await expect(
      service.analyzeIssue(
        'https://github.com/octocat/Hello-World',
        'Add authentication',
        'Implement JWT authentication.',
      ),
    ).rejects.toThrow('AI provider returned an invalid analysis structure.');
  });
});
