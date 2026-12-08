import {
  Body,
  Controller,
  Post,
  Get,
  Patch,
  Param,
  Query,
} from '@nestjs/common';
import { AgentsService } from './agents.service.js';
import { AnalyzeIssueDto } from './dto/analyze-issue.dto.js';
import { ListAgentRunsDto } from './dto/list-agent-runs.dto.js';
import { UpdateAgentRunStatusDto } from './dto/update-agent-run-status.dto.js';

@Controller('agents')
export class AgentsController {
  constructor(private readonly agentsService: AgentsService) {}

  @Post('analyze')
  analyzeIssue(@Body() dto: AnalyzeIssueDto) {
    return this.agentsService.analyzeIssue(dto);
  }

  @Get('runs')
  getAgentRuns(@Query() query: ListAgentRunsDto) {
    return this.agentsService.getAgentRuns(query);
  }

  @Get('runs/:id')
  async getAgentRun(@Param('id') id: string) {
    return this.agentsService.getAgentRun(id);
  }

  @Patch('runs/:id/status')
  updateAgentRunStatus(
    @Param('id') id: string,
    @Body() dto: UpdateAgentRunStatusDto,
  ) {
    return this.agentsService.updateAgentRunStatus(id, dto);
  }
}
