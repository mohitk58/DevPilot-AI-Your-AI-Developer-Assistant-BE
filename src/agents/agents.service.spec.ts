import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AgentsService } from './agents.service.js';
import { DatabaseService } from '../database/database.service.js';
import { AgentRunStatus } from '../generated/prisma/client.js';

import { IssueAnalysisService } from './issue-analysis.service.js';

describe('AgentsService', () => {
  let service: AgentsService;

  const databaseServiceMock = {
    agentRun: {
      create: vi.fn(),
      findUnique: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      updateMany: vi.fn(),
    },
  };

  const issueAnalysisServiceMock = {
    analyzeIssue: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AgentsService,
        {
          provide: DatabaseService,
          useValue: databaseServiceMock,
        },
        {
          provide: IssueAnalysisService,
          useValue: issueAnalysisServiceMock,
        },
      ],
    }).compile();

    service = module.get<AgentsService>(AgentsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('analyzeIssue', () => {
    const dto = {
      repositoryUrl: 'https://github.com/octocat/Hello-World',
      issueTitle: 'Add authentication',
      issueDescription: 'Implement JWT authentication',
    };

    const analysis = {
      summary: 'Implement JWT authentication for users.',
      requirements: ['Add login endpoint', 'Generate JWT tokens'],
      technicalConsiderations: ['Use secure token storage'],
      acceptanceCriteria: ['Users can log in successfully'],
      potentialRisks: ['Token expiration handling'],
    };

    it('should successfully analyze an issue and complete the agent run', async () => {
      const createdRun = {
        id: 'test-run-id',
        ...dto,
        status: AgentRunStatus.PENDING,
      };

      const processingRun = {
        ...createdRun,
        status: AgentRunStatus.PROCESSING,
      };

      const completedRun = {
        ...processingRun,
        status: AgentRunStatus.COMPLETED,
        result: analysis,
        error: null,
      };

      databaseServiceMock.agentRun.create.mockResolvedValue(createdRun);

      databaseServiceMock.agentRun.findUnique
        .mockResolvedValueOnce(createdRun)
        .mockResolvedValueOnce(processingRun)
        .mockResolvedValueOnce(processingRun)
        .mockResolvedValueOnce(completedRun);

      databaseServiceMock.agentRun.updateMany.mockResolvedValue({
        count: 1,
      });

      issueAnalysisServiceMock.analyzeIssue.mockResolvedValue(analysis);

      const result = await service.analyzeIssue(dto);

      expect(databaseServiceMock.agentRun.create).toHaveBeenCalledWith({
        data: dto,
      });

      expect(issueAnalysisServiceMock.analyzeIssue).toHaveBeenCalledWith(
        dto.repositoryUrl,
        dto.issueTitle,
        dto.issueDescription,
      );

      expect(databaseServiceMock.agentRun.updateMany).toHaveBeenCalledTimes(2);

      expect(result).toEqual({
        message: 'Issue analyzed successfully',
        data: completedRun,
      });
    });

    it('should mark the agent run as FAILED when AI analysis fails', async () => {
      const createdRun = {
        id: 'test-run-id',
        ...dto,
        status: AgentRunStatus.PENDING,
      };

      const processingRun = {
        ...createdRun,
        status: AgentRunStatus.PROCESSING,
      };

      const failedRun = {
        ...processingRun,
        status: AgentRunStatus.FAILED,
        error: 'AI issue analysis failed. Please retry later.',
      };

      databaseServiceMock.agentRun.create.mockResolvedValue(createdRun);

      databaseServiceMock.agentRun.findUnique
        .mockResolvedValueOnce(createdRun)
        .mockResolvedValueOnce(processingRun)
        .mockResolvedValueOnce(processingRun)
        .mockResolvedValueOnce(failedRun);

      databaseServiceMock.agentRun.updateMany.mockResolvedValue({
        count: 1,
      });

      issueAnalysisServiceMock.analyzeIssue.mockRejectedValue(
        new Error('OpenAI API request failed'),
      );

      const result = await service.analyzeIssue(dto);

      expect(issueAnalysisServiceMock.analyzeIssue).toHaveBeenCalled();

      expect(databaseServiceMock.agentRun.updateMany).toHaveBeenCalledTimes(2);

      expect(result).toEqual({
        message: 'Issue analysis failed',
        data: failedRun,
      });

      expect(result.data.error).toBe(
        'AI issue analysis failed. Please retry later.',
      );

      expect(result.data.error).not.toContain('OpenAI');
    });
  });

  describe('getAgentRun', () => {
    it('should return an agent run by ID', async () => {
      const agentRun = {
        id: 'test-run-id',
        status: AgentRunStatus.PENDING,
      };

      databaseServiceMock.agentRun.findUnique.mockResolvedValue(agentRun);

      const result = await service.getAgentRun('test-run-id');

      expect(databaseServiceMock.agentRun.findUnique).toHaveBeenCalledWith({
        where: { id: 'test-run-id' },
      });

      expect(result.data).toEqual(agentRun);
    });

    it('should throw NotFoundException when agent run does not exist', async () => {
      databaseServiceMock.agentRun.findUnique.mockResolvedValue(null);

      await expect(service.getAgentRun('invalid-id')).rejects.toThrow(
        'Agent run not found',
      );
    });
  });

  describe('getAgentRuns', () => {
    it('should return paginated agent runs', async () => {
      const query = {
        page: 1,
        limit: 10,
      };

      const items = [
        { id: 'run-1', status: AgentRunStatus.PENDING },
        { id: 'run-2', status: AgentRunStatus.COMPLETED },
      ];

      databaseServiceMock.agentRun.findMany.mockResolvedValue(items);
      databaseServiceMock.agentRun.count.mockResolvedValue(2);

      const result = await service.getAgentRuns(query);

      expect(databaseServiceMock.agentRun.findMany).toHaveBeenCalledWith({
        where: {},
        skip: 0,
        take: 10,
        orderBy: { createdAt: 'desc' },
      });

      expect(result.data.items).toEqual(items);
      expect(result.data.pagination).toEqual({
        page: 1,
        limit: 10,
        totalRecords: 2,
        totalPages: 1,
      });
    });

    it('should filter agent runs by status', async () => {
      const query = {
        page: 2,
        limit: 5,
        status: AgentRunStatus.PENDING,
      };

      databaseServiceMock.agentRun.findMany.mockResolvedValue([]);
      databaseServiceMock.agentRun.count.mockResolvedValue(0);

      await service.getAgentRuns(query);

      expect(databaseServiceMock.agentRun.findMany).toHaveBeenCalledWith({
        where: { status: AgentRunStatus.PENDING },
        skip: 5,
        take: 5,
        orderBy: { createdAt: 'desc' },
      });

      expect(databaseServiceMock.agentRun.count).toHaveBeenCalledWith({
        where: { status: AgentRunStatus.PENDING },
      });
    });
  });

  describe('updateAgentRunStatus', () => {
    const agentRunId = 'test-run-id';

    it('should move PENDING to PROCESSING', async () => {
      const pendingRun = {
        id: agentRunId,
        status: AgentRunStatus.PENDING,
      };

      const processingRun = {
        ...pendingRun,
        status: AgentRunStatus.PROCESSING,
      };

      databaseServiceMock.agentRun.findUnique
        .mockResolvedValueOnce(pendingRun)
        .mockResolvedValueOnce(processingRun);

      databaseServiceMock.agentRun.updateMany.mockResolvedValue({
        count: 1,
      });

      const result = await service.updateAgentRunStatus(agentRunId, {
        status: AgentRunStatus.PROCESSING,
      });

      expect(databaseServiceMock.agentRun.updateMany).toHaveBeenCalledWith({
        where: {
          id: agentRunId,
          status: AgentRunStatus.PENDING,
        },
        data: {
          status: AgentRunStatus.PROCESSING,
        },
      });

      expect(result.data.status).toBe(AgentRunStatus.PROCESSING);
    });

    it('should complete PROCESSING run when result is provided', async () => {
      const processingRun = {
        id: agentRunId,
        status: AgentRunStatus.PROCESSING,
      };

      const completedRun = {
        ...processingRun,
        status: AgentRunStatus.COMPLETED,
        result: { summary: 'Analysis completed' },
        error: null,
      };

      databaseServiceMock.agentRun.findUnique
        .mockResolvedValueOnce(processingRun)
        .mockResolvedValueOnce(completedRun);

      databaseServiceMock.agentRun.updateMany.mockResolvedValue({
        count: 1,
      });

      const result = await service.updateAgentRunStatus(agentRunId, {
        status: AgentRunStatus.COMPLETED,
        result: { summary: 'Analysis completed' },
      });

      expect(result.data.status).toBe(AgentRunStatus.COMPLETED);
    });

    it('should fail PROCESSING run when error is provided', async () => {
      const processingRun = {
        id: agentRunId,
        status: AgentRunStatus.PROCESSING,
      };

      const failedRun = {
        ...processingRun,
        status: AgentRunStatus.FAILED,
        error: 'Repository analysis failed',
      };

      databaseServiceMock.agentRun.findUnique
        .mockResolvedValueOnce(processingRun)
        .mockResolvedValueOnce(failedRun);

      databaseServiceMock.agentRun.updateMany.mockResolvedValue({
        count: 1,
      });

      const result = await service.updateAgentRunStatus(agentRunId, {
        status: AgentRunStatus.FAILED,
        error: 'Repository analysis failed',
      });

      expect(result.data.status).toBe(AgentRunStatus.FAILED);
    });

    it('should reject COMPLETED transition without result', async () => {
      databaseServiceMock.agentRun.findUnique.mockResolvedValue({
        id: agentRunId,
        status: AgentRunStatus.PROCESSING,
      });

      await expect(
        service.updateAgentRunStatus(agentRunId, {
          status: AgentRunStatus.COMPLETED,
        }),
      ).rejects.toThrow('Result is required when completing an agent run');

      expect(databaseServiceMock.agentRun.updateMany).not.toHaveBeenCalled();
    });

    it('should reject FAILED transition without error', async () => {
      databaseServiceMock.agentRun.findUnique.mockResolvedValue({
        id: agentRunId,
        status: AgentRunStatus.PROCESSING,
      });

      await expect(
        service.updateAgentRunStatus(agentRunId, {
          status: AgentRunStatus.FAILED,
        }),
      ).rejects.toThrow('Error message is required when failing an agent run');

      expect(databaseServiceMock.agentRun.updateMany).not.toHaveBeenCalled();
    });

    it('should reject invalid status transitions', async () => {
      databaseServiceMock.agentRun.findUnique.mockResolvedValue({
        id: agentRunId,
        status: AgentRunStatus.COMPLETED,
      });

      await expect(
        service.updateAgentRunStatus(agentRunId, {
          status: AgentRunStatus.PROCESSING,
        }),
      ).rejects.toThrow('Invalid status transition');

      expect(databaseServiceMock.agentRun.updateMany).not.toHaveBeenCalled();
    });

    it('should reject update when another request changes the status', async () => {
      databaseServiceMock.agentRun.findUnique
        .mockResolvedValueOnce({
          id: agentRunId,
          status: AgentRunStatus.PENDING,
        })
        .mockResolvedValueOnce({
          id: agentRunId,
          status: AgentRunStatus.PROCESSING,
        });

      databaseServiceMock.agentRun.updateMany.mockResolvedValue({
        count: 0,
      });

      await expect(
        service.updateAgentRunStatus(agentRunId, {
          status: AgentRunStatus.PROCESSING,
        }),
      ).rejects.toThrow(
        'Agent run status has changed. Current status: PROCESSING',
      );
    });
  });
});
