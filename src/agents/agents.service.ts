import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';

import { DatabaseService } from '../database/database.service.js';
import { AnalyzeIssueDto } from './dto/analyze-issue.dto.js';
import { ListAgentRunsDto } from './dto/list-agent-runs.dto.js';
import { AgentRunStatus } from '../generated/prisma/client.js';
import { UpdateAgentRunStatusDto } from './dto/update-agent-run-status.dto.js';

import { IssueAnalysisService } from './issue-analysis.service.js';
import type { Prisma } from '../generated/prisma/client.js';

@Injectable()
export class AgentsService {
  constructor(
    private readonly databaseService: DatabaseService,
    private readonly issueAnalysisService: IssueAnalysisService,
  ) {}

  async analyzeIssue(dto: AnalyzeIssueDto) {
    // Step 1: Create the agent run.
    const agentRun = await this.databaseService.agentRun.create({
      data: {
        repositoryUrl: dto.repositoryUrl,
        issueTitle: dto.issueTitle,
        issueDescription: dto.issueDescription,
      },
    });

    // Step 2: Mark the agent run as PROCESSING.
    await this.updateAgentRunStatus(agentRun.id, {
      status: AgentRunStatus.PROCESSING,
    });

    try {
      // Step 3: Perform AI-powered issue analysis.
      const analysis = await this.issueAnalysisService.analyzeIssue(
        dto.repositoryUrl,
        dto.issueTitle,
        dto.issueDescription,
      );

      // Step 4: Save the result and mark the run as COMPLETED.
      const completedRun = await this.updateAgentRunStatus(agentRun.id, {
        status: AgentRunStatus.COMPLETED,
        result: { ...analysis } as Prisma.InputJsonObject,
      });

      return {
        message: 'Issue analyzed successfully',
        data: completedRun.data,
      };
    } catch {
      // Step 5: Preserve the run and record a sanitized failure.
      const failedRun = await this.updateAgentRunStatus(agentRun.id, {
        status: AgentRunStatus.FAILED,
        error: 'AI issue analysis failed. Please retry later.',
      });

      return {
        message: 'Issue analysis failed',
        data: failedRun.data,
      };
    }
  }

  async getAgentRun(id: string) {
    const agentRun = await this.databaseService.agentRun.findUnique({
      where: { id },
    });

    if (!agentRun) {
      throw new NotFoundException('Agent run not found');
    }

    return {
      message: 'Agent run retrieved successfully',
      data: agentRun,
    };
  }

  async getAgentRuns(query: ListAgentRunsDto) {
    const { page, limit, status } = query;

    const where = status ? { status } : {};

    const skip = (page - 1) * limit;

    const [items, totalRecords] = await Promise.all([
      this.databaseService.agentRun.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          createdAt: 'desc',
        },
      }),

      this.databaseService.agentRun.count({
        where,
      }),
    ]);

    return {
      message: 'Agent runs retrieved successfully',
      data: {
        items,
        pagination: {
          page,
          limit,
          totalRecords,
          totalPages: Math.ceil(totalRecords / limit),
        },
      },
    };
  }

  async updateAgentRunStatus(id: string, dto: UpdateAgentRunStatusDto) {
    const agentRun = await this.databaseService.agentRun.findUnique({
      where: { id },
    });

    if (!agentRun) {
      throw new NotFoundException('Agent run not found');
    }

    const allowedTransitions: Record<AgentRunStatus, AgentRunStatus[]> = {
      [AgentRunStatus.PENDING]: [AgentRunStatus.PROCESSING],
      [AgentRunStatus.PROCESSING]: [
        AgentRunStatus.COMPLETED,
        AgentRunStatus.FAILED,
      ],
      [AgentRunStatus.COMPLETED]: [],
      [AgentRunStatus.FAILED]: [],
    };

    const allowedStatuses = allowedTransitions[agentRun.status];

    if (!allowedStatuses.includes(dto.status)) {
      throw new BadRequestException(
        `Invalid status transition: ${agentRun.status} -> ${dto.status}`,
      );
    }

    if (dto.status === AgentRunStatus.COMPLETED && !dto.result) {
      throw new BadRequestException(
        'Result is required when completing an agent run',
      );
    }

    if (dto.status === AgentRunStatus.FAILED && !dto.error) {
      throw new BadRequestException(
        'Error message is required when failing an agent run',
      );
    }

    // Atomic conditional update: only update if status has not changed.
    const updateResult = await this.databaseService.agentRun.updateMany({
      where: {
        id,
        status: agentRun.status,
      },
      data: {
        status: dto.status,
        ...(dto.status === AgentRunStatus.COMPLETED && {
          result: dto.result,
          error: null,
        }),
        ...(dto.status === AgentRunStatus.FAILED && {
          error: dto.error,
        }),
      },
    });

    // Zero updated records means another request changed the status,
    // or the record no longer exists.
    if (updateResult.count === 0) {
      const latestAgentRun = await this.databaseService.agentRun.findUnique({
        where: { id },
      });

      if (!latestAgentRun) {
        throw new NotFoundException('Agent run not found');
      }

      throw new BadRequestException(
        `Agent run status has changed. Current status: ${latestAgentRun.status}`,
      );
    }

    const updatedAgentRun = await this.databaseService.agentRun.findUnique({
      where: { id },
    });

    if (!updatedAgentRun) {
      throw new NotFoundException('Agent run not found');
    }

    return {
      message: 'Agent run status updated successfully',
      data: updatedAgentRun,
    };
  }
}
