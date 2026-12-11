import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AgentsController } from './agents.controller.js';
import { AgentsService } from './agents.service.js';

describe('AgentsController', () => {
  let controller: AgentsController;

  const agentsServiceMock = {
    analyzeIssue: vi.fn(),
    getAgentRuns: vi.fn(),
    getAgentRun: vi.fn(),
    updateAgentRunStatus: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AgentsController],
      providers: [
        {
          provide: AgentsService,
          useValue: agentsServiceMock,
        },
      ],
    }).compile();

    controller = module.get<AgentsController>(AgentsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should delegate analyzeIssue to AgentsService', async () => {
    const dto = {
      repositoryUrl: 'https://github.com/octocat/Hello-World',
      issueTitle: 'Add authentication',
      issueDescription: 'Implement JWT authentication',
    };

    const expectedResponse = {
      message: 'Agent run created successfully',
      data: { id: 'test-run-id' },
    };

    agentsServiceMock.analyzeIssue.mockResolvedValue(expectedResponse);

    await expect(controller.analyzeIssue(dto)).resolves.toEqual(
      expectedResponse,
    );

    expect(agentsServiceMock.analyzeIssue).toHaveBeenCalledWith(dto);
  });

  it('should delegate getAgentRuns to AgentsService', async () => {
    const query = { page: 1, limit: 10 };

    agentsServiceMock.getAgentRuns.mockResolvedValue({
      message: 'Agent runs retrieved successfully',
      data: { items: [], pagination: {} },
    });

    await controller.getAgentRuns(query);

    expect(agentsServiceMock.getAgentRuns).toHaveBeenCalledWith(query);
  });

  it('should delegate getAgentRun to AgentsService', async () => {
    agentsServiceMock.getAgentRun.mockResolvedValue({
      message: 'Agent run retrieved successfully',
      data: { id: 'test-run-id' },
    });

    await controller.getAgentRun('test-run-id');

    expect(agentsServiceMock.getAgentRun).toHaveBeenCalledWith('test-run-id');
  });

  it('should delegate updateAgentRunStatus to AgentsService', async () => {
    const dto = { status: 'PROCESSING' as const };

    agentsServiceMock.updateAgentRunStatus.mockResolvedValue({
      message: 'Agent run status updated successfully',
      data: { id: 'test-run-id', status: 'PROCESSING' },
    });

    await controller.updateAgentRunStatus('test-run-id', dto);

    expect(agentsServiceMock.updateAgentRunStatus).toHaveBeenCalledWith(
      'test-run-id',
      dto,
    );
  });
});
